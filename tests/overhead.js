const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { spawn } = require("node:child_process"),
  { once } = require("node:events");
const assert = require("node:assert/strict");
const { sample } = require("../apps/desktop/bridge");
const stats = require("../apps/desktop/node_modules/pidusage");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const summarise = (xs) => {
  const s = xs.slice().sort((a, b) => a - b);
  return {
    n: xs.length,
    average: xs.reduce((a, b) => a + b) / xs.length,
    p95: s[Math.ceil(xs.length * 0.95) - 1],
    max: s.at(-1),
  };
};
async function bench() {
  const [php, pmmp, agent, seconds = "60"] = process.argv.slice(2);
  assert(+seconds >= 10 && +seconds <= 259200);
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "pocket-load-"));
  const access = path.join(cwd, "plugin_data", "PocketMonitorAgent");
  fs.mkdirSync(access, { recursive: true });
  fs.writeFileSync(path.join(access, "allow-control"), "");
  fs.mkdirSync(path.join(cwd, "plugins"));
  fs.writeFileSync(
    path.join(cwd, "server.properties"),
    "server-ip=127.0.0.1\nserver-port=19242\nenable-ipv6=off\nlevel-type=FLAT\nmotd=Local measurement\n",
  );
  for (const mode of ["warmup", "baseline", "agent"]) {
    if (mode === "agent")
      fs.copyFileSync(
        agent,
        path.join(cwd, "plugins", "PocketMonitorAgent.phar"),
      );
    const start = performance.now();
    const proc = spawn(
      path.resolve(php),
      [path.resolve(pmmp), "--no-wizard", "--disable-ansi"],
      { cwd, stdio: "pipe" },
    );
    const exit = once(proc, "exit");
    let ready = false;
    proc.stdout.on("data", (d) => {
      if (/Done \(/.test(d.toString())) ready = true;
    });
    proc.stderr.on("data", (d) => process.stderr.write(d));
    try {
      for (let i = 0; i < 300 && !ready && proc.exitCode === null; i++)
        await wait(100);
      assert(ready, "PMMP did not start");
      const bootMs = performance.now() - start;
      if (mode === "warmup") continue;
      await wait(3500);
      const cpu = [],
        rss = [],
        latency = [],
        tps = [],
        mspt = [];
      await stats(proc.pid);
      let survey = false;
      const startSamples = performance.now();
      while (performance.now() - startSamples < seconds * 1000) {
        const t = performance.now();
        if (mode === "agent") {
          const state = await sample(cwd);
          assert(
            state.control &&
              typeof state.atlas.seed === "string" &&
              Array.isArray(state.queries),
          );
          latency.push(performance.now() - t);
          if (!survey) {
            const scheduled = await sample(cwd, state.instance, "manage", {
              op: "seed",
            });
            assert.equal(scheduled.result[1], true);
            survey = true;
          }
          if (state.atlas.status === "ready")
            assert.equal(state.atlas.preview.length, 256);
          if (state.atlas.status === "failed")
            throw Error("Seed preview failed");
          tps.push(state.tps);
          mspt.push(state.mspt);
        }
        await wait(Math.max(0, 2000 - (performance.now() - t)));
        const processStat = await stats(proc.pid);
        cpu.push(processStat.cpu);
        rss.push(processStat.memory);
      }
      console.log(
        JSON.stringify({
          mode,
          bootMs,
          durationMs: performance.now() - startSamples,
          cpu: summarise(cpu),
          rssBytes: summarise(rss),
          ...(latency.length
            ? {
                latencyMs: summarise(latency),
                tps: summarise(tps),
                estimatedMspt: summarise(mspt),
              }
            : {}),
        }),
      );
    } finally {
      if (proc.exitCode === null) proc.stdin.end("stop\n");
      const timer = setTimeout(() => proc.kill(), 10000);
      await exit;
      clearTimeout(timer);
    }
  }
  fs.rmSync(cwd, { force: true, recursive: true });
}
bench().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
