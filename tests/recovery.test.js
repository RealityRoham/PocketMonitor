const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { Controller } = require("../apps/desktop/controller");
const { backup, restore, read, files } = require("../apps/desktop/files");
function fixture(t) {
  const home = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "monitor-restore-")),
  );
  const root = path.join(home, "سرور دو");
  fs.mkdirSync(root);
  fs.mkdirSync(path.join(root, "worlds"));
  fs.writeFileSync(path.join(root, "server.properties"), "motd=شب");
  fs.writeFileSync(path.join(root, "worlds", "a"), "first");
  fs.writeFileSync(path.join(root, "worlds", "b"), "second");
  t.after(() => fs.rmSync(home, { force: true, recursive: true }));
  return { home, root };
}
test("recover a deleted UTF-8 file and reject overwrites", (t) => {
  const { home, root } = fixture(t),
    name = "server.properties",
    old = read(root, name);
  files(root, home, "delete", { name, base: old.hash });
  const [entry] = files(root, home, "trash", {});
  const p = path.join(root, name);
  fs.writeFileSync(p, "different");
  assert.throws(
    () => files(root, home, "recover", { id: entry.file }),
    /EEXIST/,
  );
  assert.equal(fs.readFileSync(p, "utf8"), "different");
  fs.unlinkSync(p);
  assert.equal(files(root, home, "recover", { id: entry.file }).hash, old.hash);
  assert.deepEqual(files(root, home, "trash", {}), []);
});
test("restoring selected file retains changes elsewhere, preserves pre-restore snapshot", (t) => {
  const { home, root } = fixture(t);
  const initial = backup(root, home, "", 9);
  for (const x of ["a", "b"])
    fs.writeFileSync(path.join(root, "worlds", x), "latest");
  const previous = restore(root, home, initial, true, "worlds/a");
  assert.equal(read(root, "worlds/a").text, "first");
  assert.equal(read(root, "worlds/b").text, "latest");
  assert(!fs.existsSync(path.join(home, "restore-pending.json")));
  restore(root, home, previous, true, "worlds");
  assert.equal(read(root, "worlds/a").text, "latest");
  assert.throws(() => restore(root, home, initial, true, "worlds/missing"));
  assert.throws(() => backup(root, home, "", 17));
});
test("server.lock stops install, start and disk changes even before any Agent connection", async (t) => {
  const { home, root } = fixture(t);
  const c = new Controller({ admin: true, id: "abc", root }, home);
  t.after(() => c.close());
  const id = await c.run("backup", { scope: "config" });
  fs.writeFileSync(path.join(root, "server.lock"), "123");
  for (const op of ["install", "start", "backup", "restore"])
    await assert.rejects(c.run(op, { id }), /server.lock/);
  assert.deepEqual(await c.run("preview", { id }), ["server.properties"]);
  assert.throws(() => read(root, "server.lock"));
  assert.equal(fs.readFileSync(path.join(root, "server.lock"), "utf8"), "123");
});
test("rejects duplicate paths, conflicting entry types, invalid revisions and tampered original", (t) => {
  const { root, home } = fixture(t);
  const id = backup(root, home);
  const p = path.join(home, "backups", id),
    manifest = JSON.parse(fs.readFileSync(p));
  manifest.entries.push(manifest.entries[0]);
  fs.writeFileSync(p, JSON.stringify(manifest));
  assert.throws(() => restore(root, home, id, true), /Duplicate/);
  manifest.entries.pop();
  fs.writeFileSync(p, JSON.stringify(manifest));
  const name = "server.properties",
    original = read(root, name);
  files(root, home, "delete", { name, base: original.hash });
  fs.mkdirSync(path.join(root, name));
  assert.throws(() => restore(root, home, id, true), /conflict/);
  const rec = files(root, home, "trash", {})[0];
  assert.throws(() => files(root, home, "recover", { id: "../test" }));
  const dir = path.join(
    home,
    "revisions",
    fs.readdirSync(path.join(home, "revisions"))[0],
  );
  fs.writeFileSync(path.join(dir, rec.revision), "corrupt");
  assert.throws(
    () => files(root, home, "recover", { id: rec.file }),
    /damaged/,
  );
});
test("interruption leaves a pre-restore journal, safe re-run removes it", (t) => {
  const { root, home } = fixture(t);
  const id = backup(root, home);
  fs.writeFileSync(path.join(root, "server.properties"), "motd=prior");
  const rename = fs.renameSync;
  try {
    fs.renameSync = (a, b) => {
      if (b.endsWith("server.properties"))
        throw new Error("injected I/O interruption");
      return rename(a, b);
    };
    assert.throws(() => restore(root, home, id, true), /interruption/);
  } finally {
    fs.renameSync = rename;
  }
  const journal = path.join(home, "restore-pending.json");
  const m = JSON.parse(fs.readFileSync(journal));
  assert.equal(m.id, id);
  restore(root, home, m.before, true);
  assert.equal(read(root, "server.properties").text, "motd=prior");
  assert(!fs.existsSync(journal));
});
