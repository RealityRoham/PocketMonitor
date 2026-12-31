const { agentDir } = require("../apps/desktop/bridge");
const { Controller } = require("../apps/desktop/controller");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn) {
  for (let i = 0; i < 100; i++) {
    if (fn()) return;
    await wait(500);
  }
  throw Error("timeout");
}
async function live() {
  const [first, second] = process.argv.slice(2);
  assert(first && second && first !== second);
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "monitor-live-"));
  const one = new Controller({ id: "a", root: first }, home),
    two = new Controller(
      { id: "b", root: second, admin: true, script: "start.sh" },
      home,
    );
  try {
    const start = Date.now();
    two.start();
    one.tick();
    two.tick();
    await until(() => one.state && two.state);
    assert.notEqual(one.state.instance, two.state.instance);
    console.log(
      "Both online ms",
      Date.now() - start,
      one.state.info.MOTD,
      two.state.info.MOTD,
    );
    assert.throws(() => two.start());
    two.command("status");
    await until(() =>
      two.logs.some((x) => /TPS|Server status|tick rate/i.test(x)),
    );
    for (const name of ["allow-control", "test-only"]) {
      const f = path.join(second, agentDir(second), name);
      if (!fs.existsSync(f)) await two.run("permission", { name });
    }
    await until(() => two.state?.control);
    await two.run("profile");
    await until(() => two.state?.profiling);
    await two.run("bench");
    await until(() => two.state?.samples.length >= 4);
    await two.run("abort");
    await until(() => two.state && !two.state.bench);
    await two.run("finish");
    await until(() => two.state && !two.state.profiling);
    const ss = two.state;
    console.log(
      JSON.stringify({
        version: ss.info.Version,
        php: ss.info.PHP,
        tps: ss.tps,
        process: two.proc,
        records: ss.records.length,
        agent: ss.records.filter((r) => r[0].includes("PocketMonitor")),
        samples: ss.samples,
        stats: two.history(1, "mspt").stats,
      }),
    );
    assert(ss.records.length > 0 && ss.samples.length > 0);
    two.command("stop");
    await until(() => !two.child);
    assert(one.state);
    console.log("Graceful exit, peer live", two.process, one.state.tps);
  } finally {
    if (two.child && !two.stopWanted) two.command("stop");
    one.close();
    two.close();
  }
}
live().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
