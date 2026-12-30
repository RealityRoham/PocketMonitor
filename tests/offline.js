const { Controller } = require("../apps/desktop/controller");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { spawn } = require("node:child_process"),
  { once } = require("node:events");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function test() {
  const [php, pmmp] = process.argv.slice(2);
  assert(php && pmmp);
  const home = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), "monitor-offline-")),
    ),
    root = path.join(home, "test root");
  fs.mkdirSync(root);
  fs.writeFileSync(
    path.join(root, "server.properties"),
    "server-ip=127.0.0.1\nserver-port=19244\nenable-ipv6=off\nlevel-type=FLAT\nmotd=No Agent\n",
  );
  const c = new Controller(
    { id: "lab", root, admin: true, script: "start.sh" },
    home,
  );
  const first = await c.run("backup", { scope: "config", level: 3 });
  const proc = spawn(
    path.resolve(php),
    [path.resolve(pmmp), "--no-wizard", "--disable-ansi"],
    { cwd: root, stdio: "pipe" },
  );
  const exit = once(proc, "exit");
  let ready = false;
  proc.stdout.on("data", (d) => {
    if (/Done \(/.test(d.toString())) ready = true;
  });
  proc.stderr.on("data", (d) => process.stderr.write(d));
  try {
    for (let i = 0; i < 300 && !ready && proc.exitCode === null; i++)
      await sleep(100);
    assert(ready, "PMMP did not start");
    await c.tick();
    assert.equal(c.state, null);
    assert.match(c.status, /missing/i);
    console.log("External PMMP active, no Agent, no owned child");
    for (const action of ["start", "backup", "restore", "install"]) {
      await assert.rejects(c.run(action, { id: first }), /server\.lock/);
      console.log("Blocked while active:", action);
    }
    assert.deepEqual(await c.run("preview", { id: first }), [
      "server.properties",
    ]);
    console.log("Read-only manifest verified while active");
  } finally {
    if (proc.exitCode === null) proc.stdin.end("stop\n");
    const timer = setTimeout(() => proc.kill(), 12000);
    await exit;
    clearTimeout(timer);
  }
  assert(!fs.existsSync(path.join(root, "server.lock")));
  const full = await c.run("backup", { level: 6 });
  const entries = await c.run("preview", { id: full });
  assert(entries.some((n) => n.startsWith("worlds/")));
  const prior = await c.run("restore", {
    id: first,
    selection: "server.properties",
  });
  assert(fs.existsSync(path.join(c.data, "backups", prior)));
  assert(
    fs
      .readFileSync(path.join(root, "server.properties"), "utf8")
      .includes("motd=No Agent"),
  );
  console.log(
    "After clean stop, full snapshot and selective recovery passed. Entries:",
    entries.length,
  );
  c.close();
  fs.rmSync(home, { recursive: true, force: true });
}
test().catch((err) => {
  console.error(err);
  process.exit(1);
});
