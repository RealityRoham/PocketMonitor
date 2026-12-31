const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { chat, attachment } = require("../apps/desktop/assistant"),
  { fields, project, lint } = require("../apps/desktop/studio"),
  { Controller } = require("../apps/desktop/controller"),
  insight = require("../apps/desktop/insights");
function lab(t) {
  const base = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "monitor-")),
  );
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  return base;
}
test("local provider receives only confirmed messages and selected text", async (t) => {
  const root = lab(t),
    file = path.join(root, "log.txt");
  fs.writeFileSync(file, "token=remove");
  assert.throws(() => attachment(file));
  fs.writeFileSync(file, "سلام");
  const a = {
    endpoint: "http://localhost:9000/v1/chat/completions",
    model: "test",
    messages: [{ role: "user", content: attachment(file) }],
  };
  const send = async (url, o) => {
    assert.equal(JSON.parse(o.body).messages[0].content, "log.txt\nسلام");
    return Response.json({ choices: [{ message: { content: "ok" } }] });
  };
  assert.equal(await chat(a, () => true, send), "ok");
  await assert.rejects(chat(a, () => false, send));
  await assert.rejects(
    chat({ ...a, endpoint: "http://example.org" }, () => true, send),
  );
  assert.equal(
    await chat(
      { ...a, provider: "anthropic" },
      () => true,
      async () => Response.json({ content: [{ text: "ok" }] }),
    ),
    "ok",
  );
});
test("fields preserve scalar types, nesting and property comments", () => {
  for (const [ext, text] of [
    ["json", '{"a":[true]}'],
    ["yaml", "a: [true]"],
    ["properties", "#note\nflag=true"],
  ]) {
    const result = fields({
      ext,
      text,
      values: { [fields({ ext, text })[0][0]]: "false" },
    });
    assert.match(result, /false/);
    if (ext === "properties") assert.match(result, /#note/);
  }
  assert.throws(() => lint("<?php function () {"));
});
test("studio generates a PHAR and refuses traversal", (t) => {
  const root = lab(t);
  project(root, "Demo", true);
  const b = project(root, "Demo", false);
  assert.equal(b.subarray(-4).toString(), "GBMB");
  assert.throws(() => project(root, "../X", true));
});
test("health score explains latency, ticks and sustained memory growth", () => {
  const r = insight(
    Array.from({ length: 90 }, (_, i) => [
      i * 2000,
      0,
      0,
      100000000 + i * 1000000,
    ]),
    { players: [["a", "b", 260]], load: 92, tps: 17 },
  );
  assert.equal(r.score, 35);
  assert(r.growth);
});
test("offline ZIP roundtrip and resource pack enable/disable", async (t) => {
  const base = lab(t),
    root = path.join(base, "root"),
    zip = path.join(base, "zip");
  fs.mkdirSync(root);
  fs.mkdirSync(zip);
  fs.writeFileSync(path.join(root, "server.properties"), "motd=test");
  const c = new Controller({ id: "lab", root, admin: true, zip }, base);
  try {
    await c.run("backup", { level: 4 });
  } finally {
    c.close();
  }
  const archive = path.join(zip, fs.readdirSync(zip)[0]);
  assert.equal(
    require("node:child_process")
      .execFileSync("unzip", ["-p", archive, "server.properties"])
      .toString(),
    "motd=test",
  );
  const p = path.join(root, "resource_packs");
  fs.mkdirSync(p);
  fs.writeFileSync(path.join(p, "resource_packs.yml"), "resource_stack:\n");
  fs.writeFileSync(
    path.join(base, "manifest.json"),
    JSON.stringify({
      header: { uuid: crypto.randomUUID(), name: "Demo", version: [1, 0, 0] },
      modules: [{ type: "resources", uuid: crypto.randomUUID() }],
    }),
  );
  require("node:child_process").execFileSync(
    "zip",
    ["-q", path.join(p, "test.zip"), "manifest.json"],
    { cwd: base },
  );
  const { packs } = require("../apps/desktop/services");
  assert.equal((await packs(root, "test.zip"))[0].enabled, true);
  assert.equal((await packs(root, "test.zip"))[0].enabled, false);
});
