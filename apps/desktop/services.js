const fs = require("node:fs"),
  path = require("node:path");
const { safe, assert, read, atomic, stopped } = require("./files");
function inspect(file) {
  return new Promise((resolve, reject) => {
    require("yauzl").open(file, { lazyEntries: true }, (error, zip) => {
      if (error) return reject(error);
      const fail = (e) => {
        zip.close();
        reject(e);
      };
      zip.on("error", fail);
      zip.once("end", () => reject(Error("Missing root manifest.json")));
      let n = 0;
      zip.on("entry", (e) => {
        if (++n > 30000) return fail(Error("Too many files"));
        if (e.fileName !== "manifest.json") return zip.readEntry();
        if (e.uncompressedSize > 131072) return fail(Error("Large manifest"));
        zip.openReadStream(e, (error, s) => {
          if (error) return fail(error);
          const chunks = [];
          s.on("data", (x) => chunks.push(x))
            .on("error", fail)
            .on("end", () => {
              try {
                const m = JSON.parse(
                    Buffer.concat(chunks)
                      .toString()
                      .replace(/^\uFEFF/, ""),
                  ),
                  h = m.header;
                const ids = [h, ...m.modules].map((o) =>
                  String(o.uuid).toLowerCase(),
                );
                assert(
                  ids.every((v) =>
                    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v),
                  ) &&
                    new Set(ids).size === ids.length &&
                    m.modules.some((o) => o.type === "resources") &&
                    h.version?.length === 3,
                  "Invalid resource header or UUID",
                );
                resolve({
                  name: h.name,
                  uuid: h.uuid,
                  ids,
                  version: h.version.join("."),
                });
                zip.close();
              } catch (err) {
                fail(err);
              }
            });
        });
      });
      zip.readEntry();
    });
  });
}
async function packs(root, toggle) {
  const dir = safe(root, "resource_packs"),
    key = "resource_packs/resource_packs.yml";
  const yaml = require("yaml"),
    initial = read(root, key),
    doc = yaml.parseDocument(initial.text);
  assert(!doc.errors.length);
  const stack = doc.toJS()?.resource_stack ?? [];
  assert(Array.isArray(stack));
  const all = [];
  for (const file of fs
    .readdirSync(dir)
    .filter((n) => /\.(zip|mcpack)$/i.test(n))
    .slice(0, 128)) {
    const item = { file, enabled: stack.includes(file) };
    try {
      Object.assign(item, await inspect(safe(dir, file)));
    } catch (e) {
      item.error = e.message;
    }
    all.push(item);
  }
  const seen = new Map();
  for (const p of all)
    for (const uuid of p.ids || []) {
      if (seen.has(uuid)) {
        p.error = "Duplicate UUID";
        seen.get(uuid).error = p.error;
      }
      seen.set(uuid, p);
    }
  if (toggle) {
    stopped(root);
    const p = all.find((p) => p.file === toggle);
    assert(p && (p.enabled || !p.error));
    doc.set(
      "resource_stack",
      p.enabled ? stack.filter((k) => k !== toggle) : stack.concat(toggle),
    );
    assert(read(root, key).hash === initial.hash);
    atomic(safe(root, key), String(doc));
    return packs(root);
  }
  return all;
}
async function docker(op, id) {
  const cmd =
    process.platform === "win32"
      ? path.join(
          process.env.ProgramFiles,
          "Docker",
          "Docker",
          "resources",
          "bin",
          "docker.exe",
        )
      : "/usr/bin/docker";
  const exec = require("node:util").promisify(
    require("node:child_process").execFile,
  );
  const list = async () =>
    (
      await exec(cmd, ["ps", "-a", "--format", "{{json .}}"], {
        windowsHide: true,
        timeout: 10000,
      })
    ).stdout
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => JSON.parse(line))
      .map((x) => [x.ID, x.Names, x.Image, x.Status]);
  if (op) {
    assert(
      ["start", "stop", "restart"].includes(op) &&
        /^[a-f0-9]{12}$/.test(id) &&
        (await list()).some((x) => x[0] === id),
    );
    await exec(cmd, [op, id], { timeout: 40000, windowsHide: true });
  }
  return list();
}
module.exports = { packs, docker, inspect };
