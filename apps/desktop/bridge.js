const fs = require("node:fs"),
  crypto = require("node:crypto");
const { safe, atomic, assert } = require("./files");
const modern = "plugin_data/PocketMonitorAgent/";
const legacy = "plugins/PocketMonitorAgent/";
// Never combine a nonce, permission marker and key from different installs.
function agentDir(root) {
  const hasKey = (dir) => fs.existsSync(safe(root, dir + "pair.key", true));
  if (!hasKey(legacy)) return modern;
  if (!hasKey(modern)) return legacy;
  const config = safe(root, "pocketmine.yml");
  if (fs.existsSync(config) && fs.statSync(config).size <= 1048576) {
    const y = require("yaml").parse(fs.readFileSync(config, "utf8"));
    const useLegacy = y?.plugins?.["legacy-data-dir"];
    if (typeof useLegacy === "boolean") return useLegacy ? legacy : modern;
  }
  throw Error(
    "Multiple Agent keys. Check plugins.legacy-data-dir in pocketmine.yml",
  );
}
const mac = (key, msg) =>
  crypto.createHmac("sha256", key).update(msg).digest("hex");
function request(root, instance = "", cmd = "", world = "") {
  const dir = agentDir(root);
  const key = fs
    .readFileSync(safe(root, dir + "pair.key", true), "utf8")
    .trim();
  assert(/^[0-9a-f]{64}$/.test(key), "Invalid key");
  const nonce = crypto.randomBytes(16).toString("hex");
  const body = JSON.stringify({
    v: 1,
    ts: Math.floor(Date.now() / 1000),
    nonce,
    instance,
    cmd,
    world,
  });
  atomic(
    safe(root, dir + "request.json", true),
    JSON.stringify({ body, mac: mac(key, "request:" + body) }),
  );
  return { nonce, key, dir };
}
function verify(q, raw) {
  const { body, mac: signature } = JSON.parse(raw);
  assert(
    typeof body === "string" &&
      /^[a-f0-9]{64}$/.test(signature) &&
      crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(mac(q.key, "snapshot:" + body)),
      ),
    "Authentication failed / خطای احراز هویت",
  );
  const s = JSON.parse(body);
  assert(s.v === 1 && /^0\.[12]\./.test(s.agent), "Incompatible / ناسازگار");
  assert(
    Number.isFinite(s.time) &&
      Math.abs(Date.now() / 1000 - s.time) < 8 &&
      q.nonce === s.nonce,
    "Waiting / در انتظار",
  );
  return s;
}
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
async function sample(root, instance, cmd, world) {
  const q = request(root, instance, cmd, world);
  let error = Error("No heartbeat / بدون پاسخ");
  for (let n = 0; n < 10; n++) {
    await delay(160);
    const p = safe(root, q.dir + "snapshot.json", true);
    if (!fs.existsSync(p)) continue;
    assert(fs.statSync(p).size <= 1048576);
    try {
      return verify(q, fs.readFileSync(p, "utf8"));
    } catch (e) {
      error = e;
    }
  }
  throw error;
}
module.exports = { request, verify, sample, agentDir };
