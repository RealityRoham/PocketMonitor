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
        /^(?:pocketmonitoragent|\.git|pair\.key|server\.lock)$/i.test(part),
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
function stopped(root) {
  const lock = safe(root, "server.lock", true);
  assert(
    !fs.existsSync(lock),
    "server.lock present. Confirm PMMP has stopped before proceeding. / فایل قفل سرور وجود دارد. توقف کامل پاکت‌ماین را بررسی کنید.",
  );
}
function rememberDeleted(data, name, revision) {
  const dir = path.join(data, "deleted");
  fs.mkdirSync(dir, { recursive: true });
  atomic(
    path.join(dir, crypto.randomUUID() + ".json"),
    JSON.stringify({ name, revision }),
  );
}
function trash(root, data, id) {
  const dir = path.join(data, "deleted");
  const pattern = /^[0-9a-f-]{36}\.json$/;
  const entry = (file) => {
    assert(pattern.test(file));
    const rec = JSON.parse(fs.readFileSync(safe(dir, file)));
    assert(/^\d+-[a-f0-9]{64}$/.test(rec.revision));
    return { ...rec, file, time: +rec.revision.split("-")[0] };
  };
  if (id === undefined) {
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir)
      .filter((x) => pattern.test(x))
      .map(entry)
      .sort((a, b) => b.time - a.time);
  }
  const rec = entry(id);
  const dest = safe(root, rec.name);
  const source = safe(data, "revisions/" + hash(rec.name) + "/" + rec.revision);
  assert(
    hash(fs.readFileSync(source)) === rec.revision.split("-")[1],
    "Revision damaged / نسخهٔ قبلی آسیب دیده است",
  );
  fs.copyFileSync(source, dest, fs.constants.COPYFILE_EXCL);
  const restored = read(root, rec.name);
  assert(restored.hash === rec.revision.split("-")[1]);
  fs.unlinkSync(safe(dir, id));
  return restored;
}
function files(root, data, op, { name, to, text, base, id }) {
  if (op === "trash") return trash(root, data);
  if (op === "recover") {
    assert(typeof id === "string");
    return trash(root, data, id);
  }
  if (op === "list") {
    return fs
      .readdirSync(name ? safe(root, name) : root, { withFileTypes: true })
      .filter(
        (x) =>
          !x.isSymbolicLink() &&
          !/^(pocketmonitoragent|\.git|pair\.key|server\.lock)$/i.test(x.name),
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
  const revision = Date.now() + "-" + old.hash;
  atomic(path.join(dir, revision), old.text);
  if (op === "delete") {
    assert(read(root, name).hash === base);
    rememberDeleted(data, name, revision);
    fs.unlinkSync(p);
    return;
  }
  if (["copy", "move"].includes(op)) {
    const dest = safe(root, to);
    fs.copyFileSync(p, dest, fs.constants.COPYFILE_EXCL);
    assert(read(root, to).hash === old.hash);
    if (op === "move") {
      assert(read(root, name).hash === base);
      rememberDeleted(data, name, revision);
      fs.unlinkSync(p);
    }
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
function backup(root, data, scope = "", level = 4) {
  stopped(root);
  assert(Number.isInteger(level) && level >= 1 && level <= 9);
  const fingerprint = (p) => {
    const st = fs.statSync(p, { bigint: true });
    return [st.ino, st.size, st.mtimeNs, st.ctimeNs].join(":");
  };
  const seen = new Map();
  const track = (p) => seen.set(p, fingerprint(p));
  assert(["", "worlds", "plugins", "config"].includes(scope));
  const objects = path.join(data, "objects"),
    out = path.join(data, "backups");
  for (const d of [objects, out]) fs.mkdirSync(d, { recursive: true });
  const entries = [];
  function walk(rel) {
    const dir = rel ? safe(root, rel) : root;
    track(dir);
    for (const x of fs.readdirSync(dir, { withFileTypes: true })) {
      if (/^(?:PocketMonitorAgent|\.git|server\.lock)$/i.test(x.name)) continue;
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
      track(p);
      const st = fs.statSync(p);
      assert(st.size <= 256 * 1024 ** 2, "Single file > 256 MiB");
      const b = fs.readFileSync(p),
        h = hash(b),
        obj = path.join(objects, h);
      assert(
        fs.statSync(p).mtimeMs === st.mtimeMs,
        "File changed during backup",
      );
      if (!fs.existsSync(obj)) atomic(obj, z.gzipSync(b, { level }));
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
  stopped(root);
  for (const [p, initial] of seen)
    assert(
      fingerprint(p) === initial,
      "Server changed during backup / فایل‌های سرور حین پشتیبان‌گیری تغییر کردند",
    );
  let stamp = Date.now();
  while (fs.existsSync(path.join(out, stamp + ".json"))) stamp++;
  const id = stamp + ".json";
  atomic(
    path.join(out, id),
    JSON.stringify({
      entries,
      scope,
      level,
      bytes: entries.reduce((sum, e) => sum + (e.size || 0), 0),
      owner: hash(root),
    }),
  );
  return id;
}
function restore(root, data, id, write = false, selection = "") {
  if (write) stopped(root);
  assert(typeof selection === "string");
  assert(/^\d+\.json$/.test(id));
  const m = JSON.parse(fs.readFileSync(safe(data, "backups/" + id)));
  assert(m.owner === hash(root) && Array.isArray(m.entries));
  const present = new Map();
  for (const e of m.entries) {
    assert(typeof e.name === "string" && !e.name.includes("\\"));
    const canon = process.platform === "win32" ? e.name.toLowerCase() : e.name;
    assert(!present.has(canon), "Duplicate backup entry");
    const parent = path.posix.dirname(canon);
    assert(
      parent === "." || present.get(parent) === true,
      "Missing parent folder",
    );
    present.set(canon, !!e.dir);
    const p = safe(root, e.name),
      st = fs.lstatSync(p, { throwIfNoEntry: false });
    if (write && st)
      assert(
        st.isDirectory() === !!e.dir,
        "File type conflict / تداخل نوع فایل",
      );
  }
  const selected = m.entries.filter(
    (e) =>
      !selection ||
      e.name === selection ||
      e.name.startsWith(selection + "/") ||
      (e.dir && selection.startsWith(e.name + "/")),
  );
  if (selection)
    assert(
      m.entries.some((e) => e.name === selection),
      "Unknown selection",
    );

  const unpack = (e) => {
    assert(
      /^[a-f0-9]{64}$/.test(e.h) &&
        Number.isSafeInteger(e.size) &&
        e.size >= 0 &&
        e.size <= 256 * 1024 ** 2,
    );
    const b = z.gunzipSync(fs.readFileSync(safe(data, "objects/" + e.h)), {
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
    const journal = path.join(data, "restore-pending.json");
    atomic(
      journal,
      JSON.stringify({ before, id, selection, started: Date.now() }),
    );
    for (const e of selected) {
      stopped(root);
      const p = safe(root, e.name);
      if (e.dir) fs.mkdirSync(p, { recursive: true });
      else {
        atomic(p, unpack(e));
        assert(hash(fs.readFileSync(p)) === e.h);
      }
    }
    fs.unlinkSync(journal);
    return before;
  }
  return m.entries.map((e) => e.name);
}
module.exports = {
  hash,
  assert,
  safe,
  atomic,
  read,
  files,
  backup,
  restore,
  stopped,
};
