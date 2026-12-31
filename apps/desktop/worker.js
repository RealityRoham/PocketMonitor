const { parentPort, workerData: w } = require("node:worker_threads");
const { backup, restore, safe, assert, hash } = require("./files");
const fs = require("node:fs"),
  path = require("node:path"),
  z = require("node:zlib");
const { pipeline } = require("node:stream/promises");
async function run() {
  if (w.op !== "backup")
    return restore(w.root, w.data, w.id, w.op === "restore", w.selection);
  const id = backup(w.root, w.data, w.scope, w.level);
  if (!w.zip) return id;
  const manifest = JSON.parse(fs.readFileSync(safe(w.data, "backups/" + id)));
  const dest = safe(
    w.zip,
    "PocketMonitor-" + path.basename(w.data) + "-" + id.split(".")[0] + ".zip",
  );
  const zip = new (require("yazl").ZipFile)();
  for (const e of manifest.entries) {
    if (e.dir) zip.addEmptyDirectory(e.name);
    else
      zip.addReadStreamLazy(
        e.name,
        { size: e.size, compressionLevel: w.level || 4 },
        (cb) => {
          try {
            const b = z.gunzipSync(
              fs.readFileSync(safe(w.data, "objects/" + e.h)),
              { maxOutputLength: Math.max(1, e.size) },
            );
            assert(hash(b) === e.h);
            cb(null, require("node:stream").Readable.from(b));
          } catch (err) {
            cb(err);
          }
        },
      );
  }
  const tmp = dest + "." + require("node:crypto").randomUUID() + ".part";
  zip.on("error", (e) => zip.outputStream.destroy(e));
  try {
    const complete = pipeline(
      zip.outputStream,
      fs.createWriteStream(tmp, { flags: "wx", mode: 0o600 }),
    );
    zip.end();
    await complete;
    fs.copyFileSync(tmp, dest, fs.constants.COPYFILE_EXCL);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
  return id;
}
run().then((value) => parentPort.postMessage(value));
