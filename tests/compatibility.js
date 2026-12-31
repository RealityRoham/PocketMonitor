// Exercise the shipped plugin against an official PMMP archive on loopback.
const { sample, agentDir } = require("../apps/desktop/bridge");
const { version } = require("../apps/desktop/package.json");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { setTimeout: wait } = require("node:timers/promises");
const { createHash } = require("node:crypto");

async function smoke(php, archive, expected, port) {
  const agent = path.resolve("build/PocketMonitorAgent.phar");
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "pmmp-check-"));

  fs.mkdirSync(path.join(cwd, "plugins"));
  fs.copyFileSync(agent, path.join(cwd, "plugins", "PocketMonitorAgent.phar"));

  fs.writeFileSync(
    path.join(cwd, "server.properties"),
    "server-ip=127.0.0.1\nserver-port=" +
      port +
      "\nenable-ipv6=off\nenable-query=off\nlevel-type=FLAT\nmotd=PM check\n",
  );
  fs.writeFileSync(
    path.join(cwd, "pocketmine.yml"),
    `settings:\n  language: eng\n  async-workers: 2\nplugins:\n  legacy-data-dir: ${process.env.PM_LEGACY === "1"}\nauto-report:\n  enabled: false\n`,
  );
  const proc = spawn(
    path.resolve(php),
    [path.resolve(archive), "--no-wizard", "--disable-ansi"],
    { cwd, stdio: "pipe" },
  );
  const exit = once(proc, "exit");
  let log = "";
  for (const stream of [proc.stdout, proc.stderr])
    stream.on("data", (b) => {
      log += b.toString();
    });
  proc.stdin.on("error", () => {});
  const timer = setTimeout(() => proc.kill("SIGKILL"), 165000);
  try {
    for (
      let i = 0;
      i < 300 &&
      !log.includes("Done (") &&
      !log.includes("CRITICAL") &&
      proc.exitCode === null;
      i++
    )
      await wait(100);
    assert(log.includes("Done ("), "Server startup failed");
    const data = path.join(cwd, agentDir(cwd));
    assert.equal(
      agentDir(cwd),
      process.env.PM_LEGACY === "1"
        ? "plugins/PocketMonitorAgent/"
        : "plugin_data/PocketMonitorAgent/",
    );
    const first = await sample(cwd);
    assert.equal(first.info.Version, expected);
    assert.equal(first.agent, version);
    assert.equal(first.control, false);
    assert(
      first.plugins.some(
        (p) => p[0] === "PocketMonitorAgent" && p[1] === version && p[2],
      ),
    );
    assert(
      first.worlds.length &&
        [first.rx, first.tx, first.tps, first.mspt, first.php].every(
          Number.isFinite,
        ),
    );
    fs.writeFileSync(path.join(data, "allow-control"), "");
    const action = async (op, body) => {
      const state = await sample(cwd, first.instance, op, body);
      assert.deepEqual(state.result.slice(0, 2), [op, true]);
      assert(
        state.control &&
          state.seq > first.seq &&
          state.instance === first.instance,
      );
      return state;
    };
    const start = await action("profile");
    assert(start.profiling > 0 && typeof start.atlas.seed === "string");
    const chat = await action("manage", {
      op: "announce",
      text: "Compatibility check",
    });
    assert(chat.feed.some((r) => r[1] === "announce"));
    const end = await action("finish");
    assert(
      end.records.length > 0 && !end.profiling && end.atlas.tiles.length > 0,
    );
    let preview = null;
    if (process.env.PM_CHECK_SEED === "1") {
      let state = await action("manage", { op: "seed" });
      const deadline = Date.now() + 120000;
      while (Date.now() < deadline && state.atlas.status === "working")
        state = await sample(cwd);
      assert.equal(state.atlas.status, "ready");
      preview = state.atlas.preview.length;
      assert.equal(preview, 256);
    }
    proc.stdin.end("stop\n");
    const [code] = await exit;
    assert.equal(code, 0);
    assert(!/CRITICAL|EMERGENCY|Monitor I\/O or sampling failed/.test(log));
    console.log(
      JSON.stringify({
        version: expected,
        layout: agentDir(cwd).split("/")[0],
        api: first.info.API,
        agent: first.agent,
        pharSHA256: createHash("sha256")
          .update(fs.readFileSync(archive))
          .digest("hex"),
        timers: end.records.length,
        tiles: end.atlas.tiles.length,
        preview,
        passed: true,
      }),
    );
  } catch (e) {
    console.error(
      expected,
      e.message,
      log
        .split("\n")
        .filter((x) => /CRITICAL|EMERGENCY|ERROR|WARNING|Agent/.test(x))
        .slice(0, 8)
        .join("\n"),
    );
    process.exitCode = 1;
  } finally {
    clearTimeout(timer);
    if (proc.exitCode === null && proc.signalCode === null) {
      proc.kill("SIGKILL");
      await exit;
    }
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}
const [php, archive, expected, port = "19251"] = process.argv.slice(2);
assert(php && archive && /^5\.\d+\.\d+$/.test(expected));
smoke(php, archive, expected, Number(port)).catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
