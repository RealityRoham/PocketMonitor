function insight(samples, s) {
  if (!s) return null;
  const fines = [];
  function add(value, why) {
    if (value > 0) fines.push([value, why]);
  }
  const ping = s.players
    .map((r) => r[2])
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const p95 = ping[Math.ceil(ping.length * 0.95) - 1];
  const recent = samples.filter((x) => x[3] != null);
  const memory =
    recent.length >= 30 &&
    recent.at(-1)[0] - recent[0][0] >= 120000 &&
    recent.every((x, i) => !i || x[0] - recent[i - 1][0] < 15000);
  const step = Math.floor(recent.length / 3);
  const means = memory
    ? [0, 1, 2].map(
        (i) =>
          recent.slice(i * step, (i + 1) * step).reduce((a, r) => a + r[3], 0) /
          step,
      )
    : [];
  const growth =
    means[2] > means[1] &&
    means[1] > means[0] &&
    means[2] - means[0] > 16777216 &&
    means[2] > means[0] * 1.15;
  add(Math.min(50, Math.round((20 - s.tps) * 5)), "TPS " + s.tps);
  add(s.load >= 90 ? 20 : 0, "Tick load ≥ 90%");
  add(p95 > 200 ? 10 : 0, "p95 > 200 ms");
  add(growth ? 20 : 0, "RSS ↑");
  return {
    score: 100 - fines.reduce((a, r) => a + r[0], 0),
    fines,
    p95,
    growth,
    memory,
  };
}
if (typeof module !== "undefined") module.exports = insight;
function diagnostic() {
  const rows = current.trend || [],
    d = insight(rows, s);
  if (!d) return box(na());
  const peak = [...s.records].sort((a, b) => b[5] - a[5])[0];
  const issue = s.tps < 19 || s.load >= 90;
  const db = s.queries || [];
  return (
    '<div class="grid">' +
    [
      [t("Health", "سلامت"), d.score + " / 100"],
      ["RX", n(s.rxRate == null ? null : s.rxRate / 1024) + " KiB/s"],
      ["TX", n(s.txRate == null ? null : s.txRate / 1024) + " KiB/s"],
      ["Ping p95", n(d.p95) + " ms"],
    ]
      .map(([label, v]) =>
        box(
          "<label>" + label + "</label><strong>" + esc(v) + "</strong>",
          "metric",
        ),
      )
      .join("") +
    "</div>" +
    box(
      "<h2>" +
        t("Lag detective", "بررسی لگ") +
        "</h2><p>" +
        t("Deductions", "امتیازهای کم‌شده") +
        " · " +
        esc(d.fines.map((r) => "-" + r.join(" · ")).join(" / ") || "0") +
        "</p>" +
        "<p>" +
        t("RSS trend", "روند حافظه") +
        " · " +
        (!d.memory
          ? t(
              "Collecting 2 minutes of process data",
              "در حال جمع‌آوری دو دقیقه دادهٔ پردازش",
            )
          : d.growth
            ? t(
                "Sustained growth. Check load before diagnosing a leak.",
                "افزایش پیوسته، بار سرور را پیش از تشخیص نشت بررسی کنید.",
              )
            : t("No sustained growth detected", "رشد پیوسته دیده نشد")) +
        "</p>" +
        (issue
          ? "<p>" +
            t(
              "Tick pressure. Compare this sample against the highest timer peak.",
              "فشار روی تیک، نمونه را با بیشترین زمان تسک مقایسه کنید.",
            ) +
            "</p>"
          : "") +
        (peak ? esc(peak[0] + " · " + peak[1] + " · " + peak[5] + " ms") : "") +
        btn("page", names()[2], "timer", "", 2),
    ) +
    box(
      "<h2>Network</h2>" +
        table(["Player", "World", "ms"], s.players) +
        table(
          ["Time", "RX B/s", "TX B/s", "RSS"],
          rows
            .slice(-5)
            .reverse()
            .map((r) => [date(r[0]), n(r[1]), n(r[2]), mb(r[3])]),
        ),
    ) +
    box(
      "<h2>MySQL · SQLite</h2><p>" +
        t(
          "Instrumented queries only. Slowest first.",
          "فقط عملیات گزارش‌شده توسط پلاگین‌ها، کندترین در ابتدا.",
        ) +
        "</p>" +
        table(
          ["Time", "Engine", "Operation", "ms"],
          [...db]
            .sort((a, b) => b[3] - a[3])
            .map((r) => [date(r[0] * 1000), ...r.slice(1)]),
        ),
    )
  );
}
const previews = new Set();
function selectedMap() {
  const map = s?.atlas;
  if (map?.preview && previews.has(id))
    return { ...map, tiles: map.preview, simulated: true };
  return map;
}
function atlasView() {
  const map = selectedMap();
  if (!map)
    return box(
      t(
        "Enable Agent control to survey loaded chunks.",
        "کنترل پلاگین را برای نمایش چانک‌های بارگذاری‌شده فعال کنید.",
      ),
    );
  return box(
    row(
      "<b>" +
        esc(map.name) +
        "</b> · Seed " +
        esc(map.seed) +
        fill +
        map.tiles.length +
        " chunks · " +
        esc(map.status || "") +
        (map.preview
          ? btn(
              "xpreview",
              map.simulated
                ? t("Live", "زنده")
                : t("Seed preview", "پیش‌نمایش سید"),
            )
          : btn(
              "xseed",
              t("Generate seed preview", "ساخت نقشه از سید"),
              "earth",
              "",
              "",
              map.status === "working" || !current.p.admin,
            )),
    ) +
      '<canvas id="atlas" width="1000" height="460"></canvas><p>' +
      (map.simulated
        ? t(
            "Normal generator · 256 × 256 blocks around spawn. No structures or player edits.",
            "مولد استاندارد، ۲۵۶ در ۲۵۶ بلاک اطراف اسپاون، بدون تغییرات بازیکن‌ها.",
          )
        : t(
            "Surveyed terrain only. Amber indicates player density. Scroll to zoom, drag to pan.",
            "فقط مناطق نمونه‌برداری شده. رنگ نارنجی تراکم بازیکن‌هاست. با اسکرول زوم و با کشیدن جابه‌جا کنید.",
          )) +
      "</p>",
  );
}
const cameras = new Map();
function drawAtlas() {
  const canvas = $("#atlas"),
    map = selectedMap();
  if (!canvas || !map?.tiles.length) return;
  const g = canvas.getContext("2d");
  const xs = map.tiles.map((r) => r[0]),
    zs = map.tiles.map((r) => r[1]);
  const x0 = (Math.min(...xs) + Math.max(...xs) + 1) * 2,
    z0 = (Math.min(...zs) + Math.max(...zs) + 1) * 2;
  const cam = cameras.get(id + !!map.simulated) || {
    x: 0,
    y: 0,
    k: Math.min(
      16,
      94 /
        Math.max(
          1,
          Math.max(...xs) - Math.min(...xs),
          Math.max(...zs) - Math.min(...zs),
        ),
    ),
  };
  cameras.set(id + !!map.simulated, cam);
  const heat = new Map();
  for (const p of map.simulated ? [] : s.roster)
    if (p[1] === map.name) {
      const key = [p[2] >> 4, p[4] >> 4].join();
      heat.set(key, (heat.get(key) || 0) + 1);
    }
  const cells = [];
  for (const [x, z, h] of map.tiles)
    h.forEach((y, i) =>
      cells.push([
        x * 4 + (i >> 2) - x0,
        z * 4 + (i % 4) - z0,
        y,
        heat.get([x, z].join()) || 0,
      ]),
    );
  cells.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  const base = cells[0][2];
  function paint() {
    const k = cam.k;
    g.clearRect(0, 0, 1000, 460);
    for (const [x, z, y, p] of cells) {
      const u = 500 + cam.x + (x - z) * k,
        v = 230 + cam.y + (x + z) * k * 0.5 - (y - base) * k * 0.18;
      if (u < -k || v < -k || u > 1000 + k || v > 460 + k) continue;
      g.fillStyle = "#175360";
      g.fillRect(u - k, v, 2 * k, k * 1.1);
      g.fillStyle = p
        ? "hsl(" + Math.max(0, 45 - p * 8) + " 92% 61%)"
        : "hsl(" +
          (y < 62 ? 200 : 156) +
          " 52% " +
          (36 +
            Math.max(-12, Math.min(32, (y - 60) * 0.55)) +
            ((x + z) % 2) * 3) +
          "%)";
      g.beginPath();
      g.moveTo(u - k, v);
      g.lineTo(u, v - k / 2);
      g.lineTo(u + k, v);
      g.lineTo(u, v + k / 2);
      g.closePath();
      g.fill();
    }
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    cam.k = Math.max(0.4, Math.min(80, cam.k * (e.deltaY > 0 ? 0.85 : 1.15)));
    paint();
  };
  canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove = (e) => {
    if (e.buttons) {
      cam.x += (e.movementX * 1000) / canvas.clientWidth;
      cam.y += (e.movementY * 460) / canvas.clientHeight;
      paint();
    }
  };
  paint();
}
