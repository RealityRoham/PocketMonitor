const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto"),
  z = require("node:zlib");
const hash = (b) => crypto.createHash("sha256").update(b).digest("hex");
const assert = (ok, msg = "Access denied / دسترسی مجاز نیست") => {
  if (!ok) throw Error(msg);
};
function safe(root, name, internal = false) {
  assert(
    typeof name === "string" &&
      name.length > 0 &&
      name.length <= 2048 &&
      fs.realpathSync(root) === root,
  );
  const parts = name.split(/[\\/]/);
  assert(
    internal ||
      !parts.some((part) =>
        /^(?:pocketmonitoragent|\.git|pair\.key)$/i.test(part),
      ),
  );
  let p = root;
  for (const part of parts) {
    assert(
      part &&
        !/[. ]$|[<>:"|?*\x00-\x1f]|^(?:con|nul|prn|aux|com[0-9]|lpt[0-9])(?:\.|$)/i.test(
          part,
        ),
    );
    p = path.join(p, part);
    const st = fs.lstatSync(p, { throwIfNoEntry: false });
    if (st)
      assert(
        !st.isSymbolicLink() &&
          (st.isDirectory() || (st.isFile() && st.nlink === 1)) &&
          fs.realpathSync(p) === p,
      );
  }
  return p;
}
function atomic(p, b) {
  const tmp = path.join(path.dirname(p), "." + crypto.randomUUID() + ".tmp");
  try {
    fs.writeFileSync(tmp, b, {
      flag: "wx",
      mode: fs.statSync(p, { throwIfNoEntry: false })?.mode ?? 0o600,
      flush: true,
    });
    fs.renameSync(tmp, p);
  } finally {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
}
function read(root, name) {
  const p = safe(root, name);
  assert(
    fs.statSync(p).size <= 2 ** 21,
    "File exceeds 2 MiB / فایل بزرگ‌تر از ۲ مگابایت است",
  );
  const b = fs.readFileSync(p);
  assert(
    !b.includes(0) && require("node:buffer").isUtf8(b),
    "Binary or invalid UTF-8 / فایل باینری یا کدگذاری نامعتبر",
  );
  return { name, text: b.toString(), hash: hash(b) };
}
function files(root, data, op, { name, to, text, base }) {
  if (op === "list") {
    return fs
      .readdirSync(name ? safe(root, name) : root, { withFileTypes: true })
      .filter(
        (x) =>
          !x.isSymbolicLink() &&
          !/^(pocketmonitoragent|\.git|pair\.key)$/i.test(x.name),
      )
      .map((x) => [x.name, x.isDirectory()])
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }
  if (op === "open") return read(root, name);
  const p = safe(root, name);
  if (op === "mkdir") return fs.mkdirSync(p);
  if (op === "new") {
    fs.writeFileSync(p, "", { flag: "wx" });
    return read(root, name);
  }
  const old = read(root, name);
  assert(
    old.hash === base,
    "Conflict, reopen the file / فایل تغییر کرده، دوباره باز کنید",
  );
  const dir = path.join(data, "revisions", hash(name));
  fs.mkdirSync(dir, { recursive: true });
  if (op === "versions") return fs.readdirSync(dir).sort().reverse();
  if (op === "revision") {
    assert(/^\d+-[a-f0-9]{64}$/.test(to));
    return fs.readFileSync(path.join(dir, to), "utf8");
  }
  atomic(path.join(dir, Date.now() + "-" + old.hash), old.text);
  if (op === "delete") return fs.unlinkSync(p);
  if (["copy", "move"].includes(op)) {
    const dest = safe(root, to);
    fs.copyFileSync(p, dest, fs.constants.COPYFILE_EXCL);
    assert(read(root, to).hash === old.hash);
    if (op === "move") fs.unlinkSync(p);
    return read(root, to);
  }
  assert(
    op === "save" &&
      typeof text === "string" &&
      Buffer.byteLength(text) <= 2 ** 21 &&
      !text.includes("\0"),
  );
  if (/\.json$/i.test(name)) JSON.parse(text.replace(/^\uFEFF/, ""));
  if (/\.ya?ml$/i.test(name))
    require("yaml").parse(text, { maxAliasCount: 50 });
  assert(read(root, name).hash === base);
  atomic(p, text);
  const r = read(root, name);
  assert(r.hash === hash(text));
  return r;
}
function backup(root, data, scope = "") {
  assert(["", "worlds", "plugins", "config"].includes(scope));
  const objects = path.join(data, "objects"),
    out = path.join(data, "backups");
  for (const d of [objects, out]) fs.mkdirSync(d, { recursive: true });
  const entries = [];
  function walk(rel) {
    const dir = rel ? safe(root, rel) : root;
    for (const x of fs.readdirSync(dir, { withFileTypes: true })) {
      if (/^(?:PocketMonitorAgent|\.git)$/i.test(x.name)) continue;
      const name = rel ? rel + "/" + x.name : x.name;
      if (
        !rel &&
        scope &&
        (scope === "config"
          ? !/\.(?:ya?ml|properties|json|txt)$/i.test(name)
          : scope !== name)
      )
        continue;
      const p = safe(root, name);
      if (x.isDirectory()) {
        entries.push({ name, dir: true });
        walk(name);
        continue;
      }
      const st = fs.statSync(p);
      assert(st.size <= 256 * 1024 ** 2, "Single file > 256 MiB");
      const b = fs.readFileSync(p),
        h = hash(b),
        obj = path.join(objects, h);
      assert(
        fs.statSync(p).mtimeMs === st.mtimeMs,
        "File changed during backup",
      );
      if (!fs.existsSync(obj)) atomic(obj, z.gzipSync(b, { level: 4 }));
      assert(
        hash(
          z.gunzipSync(fs.readFileSync(obj), {
            maxOutputLength: Math.max(1, b.length),
          }),
        ) === h,
        "Corrupt object",
      );
      entries.push({ name, h, size: b.length });
    }
  }
  walk("");
  let stamp = Date.now();
  while (fs.existsSync(path.join(out, stamp + ".json"))) stamp++;
  const id = stamp + ".json";
  atomic(
    path.join(out, id),
    JSON.stringify({ entries, scope, owner: hash(root) }),
  );
  return id;
}
function restore(root, data, id, write = false) {
  assert(/^\d+\.json$/.test(id));
  const m = JSON.parse(fs.readFileSync(path.join(data, "backups", id)));
  assert(m.owner === hash(root));
  const unpack = (e) => {
    assert(/^[a-f0-9]{64}$/.test(e.h) && e.size <= 256 * 1024 ** 2);
    const b = z.gunzipSync(fs.readFileSync(path.join(data, "objects", e.h)), {
      maxOutputLength: Math.max(1, e.size),
    });
    assert(
      hash(b) === e.h && b.length === e.size,
      "Corrupt object / نسخه آسیب دیده",
    );
    return b;
  };
  for (const e of m.entries) {
    safe(root, e.name);
    if (!e.dir) unpack(e);
  }
  if (write) {
    const before = backup(root, data);
    for (const e of m.entries) {
      const p = safe(root, e.name);
      if (e.dir) fs.mkdirSync(p, { recursive: true });
      else {
        atomic(p, unpack(e));
        assert(hash(fs.readFileSync(p)) === e.h);
      }
    }
    return before;
  }
  return m.entries.map((e) => e.name);
}
module.exports = { hash, assert, safe, atomic, read, files, backup, restore };
