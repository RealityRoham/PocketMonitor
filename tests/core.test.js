const { test } = require("node:test"),
  assert = require("node:assert/strict");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  crypto = require("node:crypto");
const {
  safe,
  files,
  read,
  backup,
  restore,
  hash,
} = require("../apps/desktop/files");
const { verify } = require("../apps/desktop/bridge");
const {
  Controller,
  nextRelease,
  clean,
} = require("../apps/desktop/controller");
function fixture(t) {
  const home = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), "pocket-")),
    ),
    root = path.join(home, "دنیا one");
  fs.mkdirSync(root);
  fs.writeFileSync(path.join(root, "server.properties"), "motd=سلام\r\n");
  t.after(() => fs.rmSync(home, { force: true, recursive: true }));
  return { root, home };
}
test("real UTF-8 atomic save, external conflict, revision, copy, move, delete", (t) => {
  const { root, home } = fixture(t),
    name = "server.properties",
    r = read(root, name);
  const run = (op, args) => files(root, home, op, args);
  const changed = run("save", { name, base: r.hash, text: "motd=شب" });
  assert.equal(fs.readFileSync(path.join(root, name), "utf8"), "motd=شب");
  assert.throws(
    () => run("save", { name, base: r.hash, text: "lost" }),
    /Conflict/,
  );
  const to = run("versions", { name, base: changed.hash })[0];
  assert.equal(run("revision", { name, base: changed.hash, to }), r.text);
  run("copy", { name, base: changed.hash, to: "second" });
  run("move", { name: "second", base: changed.hash, to: "third" });
  run("delete", { name: "third", base: changed.hash });
  assert(!fs.existsSync(path.join(root, "third")));
});
test("denies path escapes, links, ADS, key, device and binary", (t) => {
  const { home, root } = fixture(t);
  for (const x of [
    "../test",
    "..\\test",
    "/tmp",
    "a:b",
    "CON.txt",
    "a.",
    "plugin_data/PocketMonitorAgent/pair.key",
  ])
    assert.throws(() => safe(root, x));
  fs.symlinkSync(home, path.join(root, "out"), "junction");
  assert.throws(() => safe(root, "out/secret"));
  fs.writeFileSync(path.join(root, "bin"), Buffer.from([0, 2]));
  assert.throws(() => read(root, "bin"));
});
test("deduplication, verification, corruption rejection and restore rollback copy", (t) => {
  const { home, root } = fixture(t),
    name = "server.properties",
    r = read(root, name),
    id = backup(root, home);
  fs.writeFileSync(path.join(root, name), "changed");
  assert.deepEqual(restore(root, home, id), [name]);
  restore(root, home, id, true);
  assert.equal(read(root, name).hash, r.hash);
  backup(root, home);
  assert.equal(fs.readdirSync(path.join(home, "objects")).length, 2);
  fs.writeFileSync(path.join(home, "objects", r.hash), "corrupt");
  assert.throws(() => restore(root, home, id, true));
  assert.equal(read(root, name).hash, r.hash);
});
test("rejects forged archive paths and wrong owner", (t) => {
  const { home, root } = fixture(t),
    id = backup(root, home);
  for (const owner of [hash(root), "other"]) {
    fs.writeFileSync(
      path.join(home, "backups", id),
      JSON.stringify({ owner, entries: [{ name: "../out", dir: true }] }),
    );
    assert.throws(() => restore(root, home, id, true));
  }
});
test("signed handshake and negative checks", () => {
  const key = crypto.randomBytes(32).toString("hex"),
    nonce = "n";
  function signed(v, time = Date.now() / 1000) {
    const body = JSON.stringify({ agent: "0.1.0-alpha.1", v, nonce, time });
    return JSON.stringify({
      body,
      mac: crypto
        .createHmac("sha256", key)
        .update("snapshot:" + body)
        .digest("hex"),
    });
  }
  assert.equal(verify({ key, nonce }, signed(1)).v, 1);
  for (const [q, b] of [
    [{ key: "wrong", nonce }, signed(1)],
    [{ key, nonce: "old" }, signed(1)],
    [{ key, nonce }, signed(2)],
    [{ key, nonce }, signed(1, 1)],
  ])
    assert.throws(() => verify(q, b));
});
test("observer denies writes, control, Git and benchmark, persists history", async (t) => {
  const { home, root } = fixture(t),
    p = { id: "observer", root },
    c = new Controller(p, home);
  for (const op of [
    "start",
    "save",
    "backup",
    "install",
    "permission",
    "bench",
    "command",
    "git",
  ])
    await assert.rejects(c.run(op));
  await c.tick();
  c.close();
  const again = new Controller(p, home);
  assert.equal(again.history().rows[0].y, null);
  again.close();
});
test("stable and prerelease filtering, downgrade prevention, log masking", () => {
  const list = [
    { tag_name: "v1.0.0" },
    { tag_name: "v2.0.0-beta.1", prerelease: true },
    { tag_name: "v9.0.0", draft: true },
  ];
  assert.equal(nextRelease(list), "v1.0.0");
  assert.equal(nextRelease(list, "beta"), "v2.0.0-beta.1");
  assert.equal(nextRelease([{ tag_name: "0.0.9" }]), null);
  assert(!clean("password example").includes("example"));
});

test("modern and legacy PMMP keys are resolved per server without mixing mailboxes", async (t) => {
  const { root, home } = fixture(t);
  const { agentDir, request } = require("../apps/desktop/bridge");
  const modern = "plugin_data/PocketMonitorAgent/",
    legacy = "plugins/PocketMonitorAgent/";
  const put = (dir, key) => {
    fs.mkdirSync(path.join(root, dir), { recursive: true });
    fs.writeFileSync(path.join(root, dir, "pair.key"), key);
  };
  const a = crypto.randomBytes(32).toString("hex"),
    b = crypto.randomBytes(32).toString("hex");
  put(legacy, a);
  assert.equal(agentDir(root), legacy);
  assert.equal(request(root).key, a);
  assert(fs.existsSync(path.join(root, legacy, "request.json")));
  const c = new Controller({ id: "check", root, admin: true }, home);
  try {
    await c.run("permission", { name: "allow-control" });
    assert(fs.existsSync(path.join(root, legacy, "allow-control")));
    put(modern, b);
    assert.throws(() => agentDir(root), /Multiple Agent keys/);
    for (const flag of [false, true]) {
      fs.writeFileSync(
        path.join(root, "pocketmine.yml"),
        "plugins:\n  legacy-data-dir: " + flag + "\n",
      );
      const q = request(root);
      assert.equal(q.key, flag ? a : b);
      assert.equal(q.dir, flag ? legacy : modern);
      assert.equal(
        JSON.parse(
          JSON.parse(fs.readFileSync(path.join(root, q.dir, "request.json")))
            .body,
        ).nonce,
        q.nonce,
      );
    }
    for (const dir of [modern, legacy])
      assert.throws(() => read(root, dir + "pair.key"));
  } finally {
    c.close();
  }
});
