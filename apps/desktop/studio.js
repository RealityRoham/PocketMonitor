const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto"),
  z = require("node:zlib");
const { safe, assert, read, stopped } = require("./files");
const yaml = require("yaml"),
  PHP = require("php-parser");
function lint(text) {
  new PHP({ parser: { php7: true } }).parseCode(text, "editor.php");
  return "PHP ✓";
}
function project(root, name, create) {
  assert(/^[A-Za-z][A-Za-z0-9_]{1,39}$/.test(name), "Use a plugin identifier");
  const base = "plugins/" + name;
  if (create) {
    stopped(root);
    fs.mkdirSync(safe(root, base + "/src/" + name), { recursive: true });
    fs.writeFileSync(
      safe(root, base + "/plugin.yml"),
      "name: " +
        name +
        "\nversion: 1.0.0\napi: 5.0.0\nmain: " +
        name +
        "\\Main\n",
      { flag: "wx" },
    );
    fs.writeFileSync(
      safe(root, base + "/src/" + name + "/Main.php"),
      "<?php\ndeclare(strict_types=1);\nnamespace " +
        name +
        ';\nuse pocketmine\\plugin\\PluginBase;\nfinal class Main extends PluginBase {\n    protected function onEnable(): void {\n        $this->getLogger()->info("Ready");\n    }\n}\n',
      { flag: "wx" },
    );
    return base;
  }
  const meta = yaml.parse(read(root, base + "/plugin.yml").text);
  assert(
    meta.name === name &&
      typeof meta.main === "string" &&
      meta.api &&
      meta.version,
    "Check plugin.yml",
  );
  const files = [];
  let bytes = 0;
  function walk(key) {
    const target = safe(root, base + "/" + key);
    assert(files.length < 2000 && key.length < 400);
    const stat = fs.statSync(target);
    if (stat.isDirectory()) {
      for (const f of fs.readdirSync(target))
        if (!f.startsWith(".")) walk(key + "/" + f);
    } else {
      assert(
        !/\.(key|pem|pfx|db|phar)$/i.test(key) &&
          (bytes += stat.size) < 33554432,
      );
      files.push([key, fs.readFileSync(target)]);
    }
  }
  walk("plugin.yml");
  walk("src");
  if (fs.existsSync(safe(root, base + "/resources"))) walk("resources");
  assert(
    files.some(
      ([f]) => f === "src/" + meta.main.replaceAll("\\", "/") + ".php",
    ),
    "Missing main class",
  );
  return phar(files);
}
function phar(files) {
  const int = (n) => {
    const b = Buffer.alloc(4);
    b.writeUInt32LE(n);
    return b;
  };
  const index = [
    int(files.length),
    Buffer.from([17, 0]),
    int(65536),
    int(0),
    int(0),
  ];
  for (const [name, b] of files)
    index.push(
      int(Buffer.byteLength(name)),
      Buffer.from(name),
      int(b.length),
      int(Math.floor(Date.now() / 1000)),
      int(b.length),
      int(z.crc32(b)),
      int(420),
      int(0),
    );
  const manifest = Buffer.concat(index);
  const raw = Buffer.concat([
    Buffer.from("<?php __HALT_COMPILER(); ?>\r\n"),
    int(manifest.length),
    manifest,
    ...files.map((f) => f[1]),
  ]);
  return Buffer.concat([
    raw,
    crypto.createHash("sha256").update(raw).digest(),
    int(3),
    Buffer.from("GBMB"),
  ]);
}
function fields(a) {
  const mode = a.ext,
    source = a.text;
  if (mode === "properties") {
    const lines = source.split(/\r?\n/);
    const pairs = lines.flatMap((line, i) => {
      const m = line.match(/^(\s*[^#!\s=][^=]*=)(.*)$/);
      return m ? [[i, m[1], m[2]]] : [];
    });
    if (!a.values) return pairs;
    for (const [i, prefix, v] of pairs) {
      const value = a.values[i] ?? v;
      assert(!/[\r\n]/.test(value));
      lines[i] = prefix + value;
    }
    return lines.join(source.includes("\r\n") ? "\r\n" : "\n");
  }
  const json = mode === "json",
    doc = json ? null : yaml.parseDocument(source);
  if (doc) assert(!doc.errors.length, "Invalid YAML");
  const obj = json ? JSON.parse(source) : doc.toJS({ maxAliasCount: 10 });
  const pairs = [];
  function walk(o, keys) {
    assert(keys.length < 24 && pairs.length < 500, "Too many fields");
    if (o && typeof o === "object") {
      for (const [k, v] of Object.entries(o)) {
        assert(!["__proto__", "prototype", "constructor"].includes(k));
        walk(v, keys.concat(k));
      }
    } else if (keys.length) {
      const i = pairs.length;
      pairs.push([i, keys.join("."), JSON.stringify(o)]);
      if (a.values && a.values[i] !== undefined) {
        const v = JSON.parse(a.values[i]);
        assert(
          v === null || ["number", "string", "boolean"].includes(typeof v),
        );
        if (json)
          keys.slice(0, -1).reduce((p, k) => p[k], obj)[keys.at(-1)] = v;
        else doc.setIn(keys, v);
      }
    }
  }
  walk(obj, []);
  return a.values ? (json ? JSON.stringify(obj, null, 2) : String(doc)) : pairs;
}
module.exports = { lint, project, fields };
