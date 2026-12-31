const $ = (s) => document.querySelector(s),
  esc = (x) =>
    String(x ?? "—").replace(/[<>&"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
let fa = localStorage.lang === "fa",
  page = 0,
  id = localStorage.selected,
  model,
  current,
  s,
  paused = false,
  metric = "tps",
  hours = 1,
  offset = 0,
  folder = "",
  tabs = [],
  tab,
  editor,
  toastTimer,
  filter = "",
  history = [],
  pos = 0,
  backupScope = "",
  level = 4,
  seq = 0;
const t = (en, ir) => (fa ? ir : en),
  na = () => t("Unavailable", "در دسترس نیست"),
  n = (x) => (x == null ? "—" : Number(x.toFixed(2))),
  mb = (x) => (x == null ? "—" : n(x / 1048576) + " MiB"),
  date = (x) => new Date(x).toLocaleString(fa ? "fa-IR" : "en-GB");
const names = () =>
  t(
    "Overview|Server info|Plugin profiler|IDE & files|Console|Players|Worlds|Stress testing|Backups|Alerts|Settings|AI|Diagnostics|World atlas|Plugin Studio|Server fleet",
    "نمای کلی|اطلاعات سرور|پروفایل پلاگین|فایل و کدنویسی|کنسول|بازیکنان|دنیاها|تست فشار|پشتیبان‌ها|هشدارها|تنظیمات|AI|عیب‌یابی|نقشهٔ دنیا|استودیو پلاگین|شبکهٔ سرورها",
  ).split("|");
const icons =
  "layout-dashboard server timer folder-code terminal users earth flask-conical database bell settings book-open activity earth blocks layers".split(
    " ",
  );
const ico = (i) =>
  i
    ? '<i class="i" aria-hidden="true" style="--i:url(assets/' +
      i +
      '.svg)"></i>'
    : "";
const btn = (a, txt, i = "", cls = "", v = "", disabled = false) =>
  '<button data-a="' +
  a +
  '" data-v="' +
  esc(v) +
  '" title="' +
  esc(txt || a) +
  '" aria-label="' +
  esc(txt || a) +
  '" class="' +
  cls +
  '" ' +
  (disabled ? "disabled" : "") +
  ">" +
  ico(i) +
  (txt ? "<b>" + esc(txt) + "</b>" : "") +
  "</button>";
const box = (x, cls = "") =>
    '<section class="box ' + cls + '">' + x + "</section>",
  row = (x) => '<div class="row">' + x + "</div>",
  fill = '<div class="fill"></div>';
const stats = (o) =>
  Object.entries(o)
    .map(
      ([k, v]) =>
        '<div class="stat"><label>' +
        esc(k) +
        '</label><b dir="auto">' +
        esc(v) +
        "</b></div>",
    )
    .join("");
const options = (pairs, v) =>
  pairs
    .map(
      ([k, x]) =>
        '<option value="' +
        esc(k) +
        '" ' +
        (k == v ? "selected" : "") +
        ">" +
        esc(x) +
        "</option>",
    )
    .join("");
const table = (cols, rows, actions) =>
  "<table><thead><tr>" +
  cols.map((x) => "<th>" + esc(x) + "</th>").join("") +
  "</tr></thead><tbody>" +
  rows
    .map(
      (r, index) =>
        "<tr>" +
        r.map((x) => "<td>" + esc(x) + "</td>").join("") +
        (actions ? "<td>" + actions(r, index) + "</td>" : "") +
        "</tr>",
    )
    .join("") +
  "</tbody></table>" +
  (rows.length
    ? ""
    : '<p class="empty">' +
      t("No entries yet", "هنوز موردی ثبت نشده") +
      "</p>");
function toast(x) {
  $("output").textContent = x;
  $("output").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("output").hidden = true), 5000);
}
async function call(op, a = {}) {
  const origin = id;
  const r = await pm.call(op, id, a);
  if (origin !== id && op !== "state")
    throw Error(
      t(
        "Server changed. Refresh the view.",
        "سرور تغییر کرد. صفحه را تازه کنید.",
      ),
    );
  if (r.error) throw Error(r.error);
  return r.value;
}
function modal(x) {
  const d = $("dialog");
  d.innerHTML = x + "<br>" + btn("close", t("Close", "بستن"));
  if (!d.open) d.showModal();
}
function setup() {
  modal(
    "<h2>" +
      t("Connect a server", "اتصال به سرور") +
      "</h2><p>" +
      t(
        "Choose the trusted folder containing server.properties. Monitoring needs read access and permission to write Agent challenges.",
        "پوشهٔ مورد اعتماد حاوی server.properties را انتخاب کنید. پایش به خواندن فایل‌ها و نوشتن درخواست اتصال نیاز دارد.",
      ) +
      "</p><label>" +
      t("Profile name", "نام پروفایل") +
      '<input id="name"></label><label>' +
      t(
        "Launch script in the root (optional)",
        "اسکریپت اجرا در ریشه (اختیاری)",
      ) +
      '<input id="script" placeholder="start.cmd"></label><label><input id="remote" type="checkbox"> ' +
      t(
        "Remote via mounted SSHFS · observe only",
        "اتصال از طریق SSHFS نصب‌شده، فقط مشاهده",
      ) +
      '</label><label><input type="checkbox" id="admin"> ' +
      t(
        "Local admin · write files and control process",
        "مدیر محلی، ویرایش و کنترل پردازش",
      ) +
      "</label>" +
      btn(
        "pick",
        t("Select server folder", "انتخاب پوشه سرور"),
        "folder",
        "primary",
      ),
  );
}
function shell() {
  document.documentElement.lang = fa ? "fa" : "en";
  document.documentElement.dir = fa ? "rtl" : "ltr";
  document.body.classList.toggle("light", localStorage.theme === "light");
  $("nav").innerHTML = [0, 12, 1, 2, 13, 6, 5, 15, 4, 3, 14, 11, 7, 8, 9, 10]
    .map(
      (i) =>
        (i === 3 || i === 8 ? "<hr>" : "") +
        btn("page", names()[i], icons[i], page === i ? "active" : "", i),
    )
    .join("");
  $("footer").innerHTML = ico("monitor") + " PocketMonitor · α 0.2.0 · 1";
  $("#bar").innerHTML =
    btn("collapse", "", "menu", "flat") +
    '<select aria-label="Server" id="profile">' +
    options(
      model.list.map((x) => [x.id, x.name]),
      id,
    ) +
    "</select>" +
    btn("add", "", "plus") +
    fill +
    btn("xmini", "Mini", "monitor", "flat") +
    btn("all", t("All servers", "همهٔ سرورها"), "layers", "flat") +
    btn("lang", fa ? "English" : "فارسی", "languages", "flat") +
    btn("theme", "", localStorage.theme === "light" ? "moon" : "sun", "flat");
}
const labels = () => ({
  tps: "TPS",
  mspt: "MSPT ≈",
  online: names()[5],
  php: "PHP (MiB)",
  cpu: "Process CPU %",
  ram: "RSS (MiB)",
  host: "Host CPU %",
  disk: "Free (GiB)",
});
function overview() {
  const h = current.host,
    proc = current.proc;
  const card = (i, k, v, sub) =>
    box(
      row(ico(i) + "<label>" + k + "</label>") +
        "<strong>" +
        esc(v) +
        "</strong><small>" +
        esc(sub) +
        "</small>",
      "metric",
    );
  return (
    '<div class="grid">' +
    card(
      "activity",
      t("Tick rate", "نرخ تیک"),
      n(s?.tps) + " TPS",
      t("Mean", "میانگین") + " · " + n(s?.avg),
    ) +
    card(
      "clock-3",
      t("Tick duration", "مدت تیک"),
      "≈ " + n(s?.mspt) + " ms",
      t("Tick load", "بار تیک") + " · " + n(s?.load) + "%",
    ) +
    card(
      "memory-stick",
      t("PHP allocated", "حافظه PHP"),
      mb(s?.php),
      t("Peak", "اوج") + " · " + mb(s?.peak),
    ) +
    card(
      "users",
      names()[5],
      (s?.online ?? "—") + " / " + (s?.limit ?? "—"),
      (s?.worlds.length ?? "—") + " " + names()[6],
    ) +
    '</div><div class="split">' +
    box(
      row(
        "<h2>" +
          t("Performance", "عملکرد") +
          "</h2>" +
          fill +
          '<select id="metric">' +
          options(Object.entries(labels()), metric) +
          '</select><select id="hours">' +
          options(
            [
              [1, "1h"],
              [24, "24h"],
              [168, "7d"],
              [720, "30d"],
            ],
            hours,
          ) +
          "</select>" +
          btn("pause", "", paused ? "play" : "pause"),
      ) +
        '<canvas class="chart"></canvas><div id="summary"></div>' +
        row(
          btn(
            "previous",
            t("Earlier", "قبلی"),
            "clock-3",
            "",
            null,
            offset + hours > 720,
          ) + btn("later", t("Later", "بعدی"), "", "", null, !offset),
        ),
    ) +
    box(
      "<h2>" +
        t("System resources", "منابع سیستم") +
        "</h2>" +
        stats({
          [t("System CPU", "پردازنده سیستم")]: n(h.cpu) + "%",
          [t("System RAM", "رم سیستم")]: mb(h.used),
          [t("Process CPU", "پردازنده سرور")]: n(proc.cpu) + "%",
          RSS: mb(proc.memory),
          "RX / TX (KiB/s)":
            s?.rxRate == null
              ? "—"
              : n(s.rxRate / 1024) + " / " + n(s.txRate / 1024),
          [t("Free disk", "فضای آزاد")]: h.free
            ? n(h.free / 2 ** 30) + " GiB"
            : "—",
          [names()[6]]: s?.worlds.length,
          [t("Plugins", "پلاگین‌ها")]: s?.plugins.length,
          [t("Chunks", "چانک‌ها")]: s?.worlds.reduce((a, b) => a + b[2], 0),
        }),
    ) +
    "</div>" +
    box(
      row(
        "<h2>" +
          t("Server health", "سلامت سرور") +
          "</h2>" +
          fill +
          "<span>" +
          (s ? n(Math.min(100, s.avg * 5)) + " / 100" : "—") +
          "</span>",
      ) +
        "<p>" +
        t(
          "Tick score = mean TPS × 5. MSPT is derived from rounded load and TPS. Missing samples appear as gaps.",
          "امتیاز تیک از میانگین TPS ضربدر ۵ محاسبه می‌شود. مدت تیک تقریبی است. نمونه‌های ناموجود در نمودار خالی می‌مانند.",
        ) +
        "</p>",
    )
  );
}
async function graph() {
  const el = $("canvas"),
    m = metric,
    { rows, stats: v } = await call("history", { hours, metric, offset });
  if (!el?.isConnected) return;
  const factor = ["php", "ram"].includes(m)
    ? 2 ** 20
    : m === "disk"
      ? 2 ** 30
      : 1;
  const w = el.clientWidth,
    h = el.clientHeight,
    d = devicePixelRatio,
    ctx = el.getContext("2d");
  el.width = w * d;
  el.height = h * d;
  ctx.scale(d, d);
  const css = getComputedStyle(document.body),
    accent = css.getPropertyValue("--green");
  const hi = Math.max(m === "tps" ? 20 : 1, (v.hi || 0) / factor),
    x = (i) => 48 + ((w - 62) * i) / Math.max(1, rows.length - 1);
  ctx.font = "12px Space";
  ctx.fillStyle = css.getPropertyValue("--dim");
  ctx.strokeStyle = css.getPropertyValue("--line");
  for (let i = 0; i < 5; i++) {
    const y = 12 + (i * (h - 42)) / 4;
    ctx.fillText(n((hi * (4 - i)) / 4), 0, y + 4);
    ctx.beginPath();
    ctx.moveTo(48, y);
    ctx.lineTo(w - 10, y);
    ctx.stroke();
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  rows.forEach(({ y, t }, i) => {
    if (y === null) return;
    const py = 12 + (h - 42) * (1 - y / factor / hi);
    if (
      rows[i - 1]?.y == null ||
      t - rows[i - 1].t > Math.max(6500, hours * 12000)
    )
      ctx.moveTo(x(i), py);
    else ctx.lineTo(x(i), py);
    ctx.fillStyle = accent;
    ctx.fillRect(x(i) - 1.5, py - 1.5, 3, 3);
  });
  ctx.stroke();
  ctx.fillStyle = css.getPropertyValue("--dim");
  if (rows.length) {
    ctx.fillText(date(rows[0].t), 48, h - 6);
    ctx.textAlign = "right";
    ctx.fillText(date(rows.at(-1).t), w - 10, h - 6);
  }
  el.onmousemove = (e) => {
    const r =
      rows[Math.round(((e.offsetX - 48) / (w - 62)) * (rows.length - 1))];
    el.title = r
      ? date(r.t) + " · " + (r.y == null ? "—" : n(r.y / factor))
      : "";
  };
  $("#summary").innerHTML =
    '<small dir="ltr">' +
    ["lo", "mean", "hi", "p95", "p99"]
      .filter((k) => v[k] != null)
      .map((k) => k.toUpperCase() + " " + n(v[k] / factor))
      .join("　") +
    "　 n = " +
    v.n +
    "</small>";
}
function listing() {
  if (page === 2)
    return (
      box(
        row(
          "<h2>" +
            t("Main thread timings", "زمان‌سنجی رشته اصلی") +
            "</h2>" +
            fill +
            btn(
              s.profiling ? "finish" : "profile",
              s.profiling
                ? t("Finish", "پایان")
                : t("Profile 30s", "شروع ۳۰ ثانیه"),
              "timer",
              "primary",
              "",
              !s.control,
            ),
        ) +
          "<p>" +
          t(
            "Measured nested timers in ms. Totals can overlap. Individual plugin memory, DB and CPU unavailable.",
            "زمان‌های تو در تو به میلی‌ثانیه‌اند و ممکن است هم‌پوشانی داشته باشند. حافظه، دیتابیس و CPU جداگانه اندازه‌گیری نمی‌شوند.",
          ) +
          "</p>" +
          row(
            '<input id="profFilter" placeholder="' +
              t("Filter timings", "جستجوی زمان‌ها") +
              '"><select id="order">' +
              options(
                [
                  [3, "Total"],
                  [5, "Peak"],
                  [4, "Avg"],
                  [2, "N"],
                ],
                3,
              ) +
              "</select>",
          ) +
          '<div id="records">' +
          table(
            ["Group", "Task / Event", "N", "Total", "Avg", "Peak"],
            s.records,
          ) +
          "</div>",
      ) +
      box(
        table(
          ["Plugin", "Version", "Enabled", "Author", "Requires", "API"],
          s.plugins,
        ),
      )
    );
  if (page === 5)
    return box(
      table(
        [t("Name", "نام"), t("World", "دنیا"), "Ping (ms)", ""],
        s.players,
        (r) =>
          current.pid
            ? btn("player", t("Manage", "مدیریت"), "users", "", r[0])
            : "",
      ) +
        "<p>" +
        t(
          "Use Overview for player count history.",
          "تاریخچه تعداد بازیکنان در نمای کلی است.",
        ) +
        "</p>",
    );
  if (page === 6)
    return box(
      table(
        [t("World", "دنیا"), names()[5], "Chunks", "Entities", ""],
        s.worlds,
        (r) =>
          s.control && r[0] !== s.info.Default && !r[1]
            ? btn("unload", t("Unload", "خروج از حافظه"), "", "", r[0])
            : "",
      ) +
        (s.control
          ? row(
              '<input id="world" placeholder="World">' +
                btn("load", t("Load", "بارگذاری")),
            )
          : ""),
    );
  if (page === 7)
    return box(
      "<h2>" +
        t("Test server only", "فقط سرور آزمایشی") +
        "</h2><p>" +
        t(
          "Enable both permissions in Settings. Up to 15 seconds of bounded local PHP work. Stops below 18 mean TPS or above 512 MiB PHP. Cooldown 60 s.",
          "هر دو مجوز را در تنظیمات فعال کنید. بار محدود PHP به مدت ۱۵ ثانیه است. زیر ۱۸ TPS یا بالای ۵۱۲ مگابایت متوقف می‌شود. فاصله تست‌ها ۶۰ ثانیه است.",
        ) +
        "</p>" +
        row(
          btn(
            s.bench ? "abort" : "bench",
            s.bench ? t("Abort", "توقف") : t("Start", "شروع"),
            "flask-conical",
            "primary",
            "",
            !s.control,
          ) + btn("export", "JSON", "download"),
        ) +
        table(
          ["Time", "CPU loop ms", "TPS", "PHP"],
          s.samples.map((r) => [date(r[0] * 1000), n(r[1]), r[2], mb(r[3])]),
        ),
    );
}
function settings() {
  const p = current.p;

  return (
    box(
      "<h2>" +
        t("Connection", "اتصال") +
        "</h2>" +
        stats({
          Root: p.root,
          Script: p.script,
          Role: p.admin ? "Admin" : "Observer",
          Agent: current.status,
        }) +
        row(
          (p.admin
            ? btn("install", t("Install Agent", "نصب پلاگین"), "download") +
              btn(
                "permission",
                t("Toggle control", "تغییر مجوز کنترل"),
                "shield-check",
                "",
                "allow-control",
              ) +
              btn(
                "permission",
                t("Toggle test mode", "تغییر مجوز تست"),
                "flask-conical",
                "",
                "test-only",
              )
            : "") +
            btn("remove", t("Forget profile", "حذف پروفایل"), "trash-2"),
        ) +
        "<p>" +
        t(
          "Install while offline, then restart the server. Control and test permissions are separate.",
          "در حالت خاموش نصب کنید و سرور را راه بیندازید. مجوز تست و کنترل مستقل‌اند.",
        ) +
        "</p>",
    ) +
    box(
      "<h2>" +
        t("History & alerts", "تاریخچه و هشدارها") +
        "</h2>" +
        row(
          '<label>TPS <input id="threshold" type="number" min="1" max="20" value="' +
            (p.tps ?? 18) +
            '"></label><label>' +
            t("Days", "روز") +
            ' <input id="days" type="number" min="1" max="30" value="' +
            (p.days || 7) +
            '"></label><label><input type="checkbox" id="notify" ' +
            (p.notify ? "checked" : "") +
            ">" +
            t("Notifications", "اعلان‌ها") +
            '</label><label><input type="checkbox" id="auto" ' +
            (p.auto ? "checked" : "") +
            ">" +
            t("Restart on crash", "اجرای مجدد پس از خطا") +
            "</label>" +
            btn("prefs", t("Save", "ذخیره"), "save", "primary"),
        ),
    ) +
    box(
      "<h2>GitHub · 0.2.0-alpha.1</h2>" +
        row(
          '<select id="channel">' +
            options(
              ["stable", "alpha", "beta", "rc", "nightly"].map((x) => [x, x]),
              model.channel,
            ) +
            "</select>" +
            btn("check", t("Check updates", "بررسی نسخه جدید"), "rotate-cw") +
            esc(model.update) +
            (/^v?\d/.test(model.update) ? btn("release", "GitHub") : ""),
        ) +
        "<p>" +
        t(
          "Manual installation only. No signing key is configured.",
          "نصب دستی است. کلید امضا تنظیم نشده است.",
        ) +
        "</p>",
    )
  );
}
function render() {
  const mount = $("article");
  if (!current) {
    mount.innerHTML = box(
      '<img src="assets/logo.svg"><h1>PocketMonitor</h1><p>' +
        t(
          "Connect your first PocketMine-MP server. Select its root directory and attach the Agent for live readings.",
          "برای پایش زنده، پوشهٔ اصلی سرور پاکت‌ماین را انتخاب و پلاگین را نصب کنید.",
        ) +
        "</p>" +
        btn("add", t("Add server", "افزودن سرور"), "plus", "primary"),
      "empty",
    );
    return;
  }
  const p = current.p;

  let content =
    '<div class="title"><div><h1>' +
    names()[page] +
    "</h1><p>" +
    esc(p.name) +
    "　·　" +
    esc(
      current.pid
        ? current.process
        : s
          ? t("External process", "پردازش خارجی")
          : current.process,
    ) +
    " " +
    esc(current.pid || "") +
    "</p></div>" +
    row(
      '<div class="tag">' +
        esc(current.status) +
        "</div>" +
        (p.admin && page === 0
          ? current.pid
            ? btn("restart", t("Restart", "اجرای مجدد"), "rotate-cw") +
              btn("stop", t("Stop", "توقف"), "square")
            : !s
              ? btn(
                  "start",
                  t("Start", "اجرا"),
                  "play",
                  "primary",
                  "",
                  !p.script,
                )
              : ""
          : ""),
    ) +
    "</div>";
  if (!s && [0, 1, 2, 5, 6, 7].includes(page))
    content += box(
      row(
        ico("cable") +
          t(
            "Limited mode · check Agent and server",
            "حالت محدود، سرور و پلاگین را بررسی کنید",
          ) +
          fill +
          btn("page", names()[10], "settings", "", 10),
      ),
    );
  if (s?.result.length && [2, 5, 6, 7].includes(page))
    content +=
      "<p>" +
      esc(s.result[0]) +
      " · " +
      (s.result[1] ? "OK" : t("Declined", "رد شد")) +
      " · " +
      date(s.result[2] * 1000) +
      "</p>";
  if (!page) content += overview();
  if (page === 1)
    content += box(
      stats({
        ...s?.info,
        Agent: s?.agent,
        Instance: s?.instance,
        PID: s?.pid,
        Root: p.root,
        Script: p.script,
        "CPU cores %": current.host.per?.join(" · "),
      }),
    );
  if (page === 3)
    content +=
      '<div class="editor">' +
      box("", "tree") +
      box(
        '<div id="tabs" class="row"></div><div id="code"></div><div id="actions" class="row"></div>',
      ) +
      "</div>";
  if (page === 4)
    content += box(
      row(
        '<input id="filter" placeholder="' +
          t("Filter log", "جستجو در گزارش") +
          '">' +
          fill +
          btn("export", t("Export", "ذخیره"), "download"),
      ) +
        '<div class="terminal"></div>' +
        row(
          '<input class="fill" id="line" dir="ltr" placeholder="' +
            (current.pid
              ? "help"
              : t(
                  "Start from PocketMonitor to send commands",
                  "سرور را از داخل برنامه اجرا کنید",
                )) +
            '">' +
            btn(
              "send",
              t("Send", "ارسال"),
              "terminal",
              "primary",
              "",
              !current.pid,
            ),
        ),
    );
  if (s && [2, 5, 6, 7].includes(page)) content += listing();
  if (page === 8 && current.pending)
    content += box(
      "<h2>" +
        t("Restore interrupted", "بازیابی ناتمام") +
        "</h2><p>" +
        t(
          "Review the snapshot taken before the interruption.",
          "نسخهٔ پیش از بازیابی را بررسی کنید.",
        ) +
        "</p>" +
        btn(
          "preview",
          date(parseInt(current.pending.before)),
          "database",
          "",
          current.pending.before,
        ),
    );
  if (page === 8)
    content += box(
      "<p>" +
        t(
          "Offline snapshots exclude .git and Agent credentials. Restore replaces matching files and preserves extra files.",
          "پشتیبان آفلاین شامل اطلاعات اتصال و پوشه گیت نیست. بازیابی فایل‌های هم‌نام را جایگزین و فایل‌های اضافه را حفظ می‌کند.",
        ) +
        "</p>" +
        row(
          '<select id="scope">' +
            options(
              [
                ["", t("Server", "سرور")],
                ["worlds", "Worlds"],
                ["plugins", "Plugins"],
                ["config", "Config"],
              ],
              backupScope,
            ) +
            "</select>" +
            '<select id="level" aria-label="Compression">' +
            options(
              [
                [1, t("Fast compression", "فشرده‌سازی سریع")],
                [4, t("Balanced", "متعادل")],
                [9, t("High compression", "فشرده‌سازی بیشتر")],
              ],
              level,
            ) +
            "</select>" +
            btn(
              "backup",
              t("Create backup", "پشتیبان‌گیری"),
              "database",
              "primary",
              "",
              !p.admin || current.busy || !!current.pid || !!s,
            ),
        ) +
        current.backups
          .map((x) =>
            row(
              date(+x.split(".")[0]) +
                fill +
                btn(
                  "preview",
                  t("Verify & browse", "بررسی و مرور"),
                  "search",
                  "",
                  x,
                ),
            ),
          )
          .join(""),
    );
  if (page === 9)
    content += box(
      table(
        [t("Time", "زمان"), t("Alert / recovery", "هشدار یا بازیابی")],
        current.events.map((e) => [date(e.t), e.msg]),
      ),
    );
  if (page === 10) content += settings();
  if (page === 5 && current.p.admin) content += playerView();
  if (page === 8 && current.p.admin)
    content += box(
      row(
        "<b>ZIP</b> " +
          esc(current.p.zip || "—") +
          fill +
          btn("xzip", t("Destination", "مسیر خروجی"), "folder") +
          btn("xzip", t("Disable", "غیرفعال"), "", "", "clear"),
      ),
    );
  if (page === 11) content += aiPanel();
  if (page === 12) content += diagnostic();
  if (page === 13) content += atlasView();
  if (page === 14) content += studioView();
  if (page === 15) content += fleet();
  const remembered =
    page === 5
      ? Array.from(mount.querySelectorAll("input")).map((e) => [e.id, e.value])
      : [];
  mount.innerHTML = content;
  for (const [key, val] of remembered)
    if (key && document.getElementById(key))
      document.getElementById(key).value = val;
  if (page === 0) layout();
  if (!page) {
    $(".grid").title = t(
      "Drag to swap · Double-click to resize",
      "برای جابه‌جایی بکشید و برای تغییر اندازه دوبار کلیک کنید",
    );
  }
  if (page === 11) bindChat();
  if (page === 13) drawAtlas();
  if (!page) graph().catch((e) => toast(e.message));
  if (page === 3)
    tree()
      .then(edit)
      .catch((e) => toast(e.message));
  if (page === 4) logs();
}
function logs() {
  const el = $(".terminal"),
    follow = el.scrollTop + el.clientHeight >= el.scrollHeight - 30;
  el.innerHTML = current.logs
    .filter((x) =>
      x.toLowerCase().includes(($("#filter")?.value || "").toLowerCase()),
    )
    .map(
      (x) =>
        '<div class="' +
        (/error|warn|critical/i.test(x) ? "warning" : "muted") +
        '">' +
        esc(x) +
        "</div>",
    )
    .join("");
  if (follow) el.scrollTop = el.scrollHeight;
}
async function tree() {
  const owner = id,
    f = folder,
    items = await call("list", { name: f });
  if (!$(".tree") || f !== folder || owner !== id) return;
  $(".tree").innerHTML =
    row(
      current.p.admin
        ? btn("new", "", "file-text") +
            btn("mkdir", "", "folder") +
            btn("git", "Git", "git-branch") +
            btn("trash", t("Deleted files", "فایل‌های حذف‌شده"), "trash-2")
        : t("Read only", "فقط خواندنی"),
    ) +
    "<small>/" +
    esc(f) +
    "</small>" +
    (f
      ? btn("dir", "..", "folder", "", f.split("/").slice(0, -1).join("/"))
      : "") +
    items
      .map(([name, d]) =>
        btn(
          d ? "dir" : "open",
          name,
          d ? "folder" : "file-text",
          "",
          (f ? f + "/" : "") + name,
        ),
      )
      .join("");
}
function edit() {
  if (!$("#code")) return;
  $("#code").innerHTML = "";
  $("#actions").innerHTML = "";
  $("#tabs").innerHTML = tabs
    .map((x) =>
      btn(
        "selectTab",
        x.name.split("/").pop(),
        "file-text",
        tab === x ? "active" : "",
        x.name,
      ),
    )
    .join("");
  if (!tab) {
    $("#code").textContent = t(
      "Choose a text file",
      "فایل متنی را انتخاب کنید",
    );
    return;
  }
  const file = tab,
    ext = file.name.split(".").pop(),
    modes = {
      php: "application/x-httpd-php",
      js: "javascript",
      json: "application/json",
      yaml: "yaml",
      yml: "yaml",
      md: "markdown",
      sql: "sql",
      css: "css",
      html: "htmlmixed",
      properties: "properties",
    };
  $("#code").innerHTML = '<small dir="ltr">' + esc(file.name) + "</small>";
  editor = CodeMirror($("#code"), {
    value: file.draft ?? file.text,
    mode: modes[ext] || "text/plain",
    theme: localStorage.theme === "light" ? "default" : "material-darker",
    lineNumbers: true,
    matchBrackets: true,
    autoCloseBrackets: true,
    readOnly: !current.p.admin,
    direction: "ltr",
    extraKeys: {
      "Ctrl-Space": (cm) =>
        cm.showHint({
          hint: (cm) => {
            const result = CodeMirror.hint.anyword(cm);
            const word = cm.getRange(result.from, result.to);
            result.list = [
              ...new Set([
                ...result.list,
                ...[
                  "function",
                  "namespace",
                  "private",
                  "public",
                  "protected",
                  "PluginBase",
                  "getServer",
                  "getScheduler",
                  "getLogger",
                  "onEnable",
                  "onDisable",
                  "getPlayerExact",
                  "getOnlinePlayers",
                  "getWorldManager",
                  "getInventory",
                  "getPosition",
                ].filter((x) => x.startsWith(word)),
              ]),
            ];
            return result;
          },
        }),
      "Ctrl-S": () => act("save").catch((e) => toast(e.message)),
    },
  });
  editor.on("change", () => {
    file.draft = editor.getValue(file.text.includes("\r\n") ? "\r\n" : "\n");
    $("#dirty").textContent = "●";
  });
  $("#actions").innerHTML =
    (ext === "php" ? btn("xlint", "PHP ✓") : "") +
    (["yaml", "yml", "properties", "json"].includes(ext) && current.p.admin
      ? btn("xfields", t("Fields", "فیلدها"))
      : "") +
    '<span id="dirty">' +
    (file.draft != null ? "●" : "") +
    "</span>" +
    (current.p.admin
      ? btn("save", t("Save", "ذخیره"), "save", "primary") +
        btn("diff", t("Diff", "مقایسه")) +
        btn("move", t("Move", "انتقال")) +
        btn("copy", t("Copy", "کپی")) +
        btn("versions", t("History", "تاریخچه")) +
        btn("delete", "", "trash-2")
      : "") +
    btn("closeTab", t("Close", "بستن"));
}
function openFile(file) {
  tabs = tabs.filter((x) => x.name !== file.name);
  tabs.push(file);
  tab = file;
  edit();
}
function discard() {
  return (
    !tabs.some((x) => x.draft != null) ||
    confirm(t("Discard unsaved edits?", "تغییرات ذخیره نشده کنار گذاشته شود؟"))
  );
}
async function refresh(force = false) {
  const token = ++seq,
    r = await call("state");
  if (token !== seq) return;
  model = r;
  current = r.current;
  s = current?.s;
  if (current) id = localStorage.selected = current.p.id;
  if (force) {
    shell();
    render();
    return;
  }
  if (
    $("dialog").open ||
    paused ||
    !current ||
    document.activeElement?.matches("input,select") ||
    window.getSelection().toString()
  )
    return;
  if (page === 2 && ($("#profFilter")?.value || $("#order")?.value !== "3"))
    return;
  if (page === 4) logs();
  else if (![3, 10, 11, 14, 15].includes(page) && !$("details[open]")) render();
}
async function act(a, v) {
  const txt = () => $("#entry").value;
  if (a?.startsWith("x")) return extraAction(a, v);
  if (a === "close") return $("dialog").close();
  if (a === "add") return setup();
  if (a === "pick") {
    if (!discard()) return;
    const created = await call("add", {
      name: $("#name").value,
      script: $("#script").value,
      admin: $("#admin").checked,
      remote: $("#remote").checked,
    });
    if (!created) return;
    id = created;
    history = [];
    page = 0;
    tabs = [];
    tab = null;
    folder = "";
    $("dialog").close();
  } else if (a === "page") {
    page = +v;
    $("main").classList.remove("enter");
    void $("main").offsetWidth;
    $("main").classList.add("enter");
    paused = false;
    $("main").scrollTop = 0;
    $("dialog").close();
  } else if (a === "lang") {
    fa = !fa;
    localStorage.lang = fa ? "fa" : "en";
  } else if (a === "theme")
    localStorage.theme = localStorage.theme === "light" ? "dark" : "light";
  else if (a === "collapse") {
    document.body.classList.toggle("collapsed");
    setTimeout(() => {
      if (!page && s) graph().catch(report);
    }, 260);
    return;
  } else if (a === "pause") paused = !paused;
  else if (a === "previous") offset += hours;
  else if (a === "later") offset = Math.max(0, offset - hours);
  else if (a === "all")
    return modal(
      table(
        [names()[1], "Agent", "TPS", names()[5]],
        model.list.map((r) => [r.name, r.status, r.tps, r.online]),
      ),
    );
  else if (a === "dir") {
    folder = v;
    return tree();
  } else if (a === "open" || a === "selectTab") {
    tab = tabs.find((x) => x.name === v);
    return tab ? edit() : openFile(await call("open", { name: v }));
  } else if (a === "trash") {
    const list = await call("trash");
    return modal(
      "<h2>" +
        t("Deleted and moved files", "فایل‌های حذف‌شده و منتقل‌شده") +
        "</h2>" +
        table(
          [t("Path", "مسیر"), t("Time", "زمان"), ""],
          list.map((e) => [e.name, date(e.time)]),
          (r, index) =>
            btn(
              "recover",
              t("Recover", "بازیابی"),
              "database",
              "",
              list[index].file,
            ),
        ),
    );
  } else if (a === "recover") {
    const record = await call(a, { id: v });
    $("dialog").close();
    folder = record.name.split("/").slice(0, -1).join("/");
    await tree();
    return openFile(record);
  } else if (a === "closeTab" || a === "delete") {
    if (!tab || (tab.draft != null && !discard())) return;
    if (a === "delete")
      await call("delete", { name: tab.name, base: tab.hash });
    tabs = tabs.filter((x) => x !== tab);
    tab = tabs.at(-1);
  } else if (a === "save") {
    if (!tab || tab.draft == null) return;
    openFile(
      await call("save", { name: tab.name, text: tab.draft, base: tab.hash }),
    );
    return toast(
      t(
        "Verified on disk. Restart may be needed.",
        "روی دیسک تأیید شد. ممکن است شروع مجدد لازم باشد.",
      ),
    );
  } else if (a === "diff") {
    const original = (await call("open", { name: tab.name })).text.split(
        /\r?\n/,
      ),
      now = editor.getValue().split("\n");
    return modal(
      "<pre>" +
        Array.from({ length: Math.max(original.length, now.length) }, (_, i) =>
          original[i] === now[i]
            ? ""
            : i +
              1 +
              "  − " +
              esc(original[i]) +
              "\n   + " +
              esc(now[i]) +
              "\n",
        ).join("") +
        "</pre>",
    );
  } else if (a === "versions")
    return modal(
      (await call(a, { name: tab.name, base: tab.hash }))
        .map((x) => btn("revision", date(+x.split("-")[0]), "clock-3", "", x))
        .join("<br>"),
    );
  else if (a === "revision") {
    editor.setValue(await call(a, { name: tab.name, base: tab.hash, to: v }));
    $("dialog").close();
    return;
  } else if (["new", "mkdir", "move", "copy"].includes(a))
    return modal(
      "<label>" +
        t("Destination relative to server root", "مسیر نسبت به ریشه سرور") +
        '<input id="entry" dir="ltr" value="' +
        esc(folder ? folder + "/" : "") +
        '"></label>' +
        btn("destination", a, "check", "primary", a),
    );
  else if (a === "destination") {
    const dest = txt();
    if (["move", "copy"].includes(v) && tab.draft != null)
      throw Error("Save first / ابتدا ذخیره کنید");
    const result = await call(v, {
      name: ["new", "mkdir"].includes(v) ? dest : tab.name,
      base: tab?.hash,
      to: dest,
    });
    if (v === "move") tabs = tabs.filter((x) => x !== tab);
    if (result) openFile(result);
    $("dialog").close();
  } else if (a === "git")
    return modal(
      ["status", "diff", "branch"]
        .map((x) => btn("gitView", x, "git-branch", "", x))
        .join(""),
    );
  else if (a === "gitView")
    return modal("<pre>" + esc(await call("git", { name: v })) + "</pre>");
  else if (a === "send" || a === "cmd") {
    const line = v || $("#line").value;
    await call("command", { line });
    if (!/(?:login|password|token|secret|register|authorization)\b/i.test(line))
      history.push(line);
    pos = history.length;
    $("dialog").close();
    if ($("#line")) $("#line").value = "";
    return;
  } else if (a === "player") {
    if (!/^[a-zA-Z0-9_ ]{1,32}$/.test(v)) return;
    return modal(
      "<h2>" +
        esc(v) +
        "</h2>" +
        [
          "kick",
          "ban",
          "pardon",
          "whitelist add",
          "whitelist remove",
          "op",
          "deop",
        ]
          .map((c) => btn("cmd", c, "", "", c + ' "' + v + '"'))
          .join(" "),
    );
  } else if (a === "preview") {
    const entries = await call(a, { id: v });
    return modal(
      "<h2>" +
        t("Verified snapshot", "نسخهٔ بررسی‌شده") +
        "</h2><p>" +
        t(
          "Select a file, folder or all entries. Stop the server before restoring.",
          "یک فایل، پوشه یا همهٔ موارد را انتخاب کنید. پیش از بازیابی سرور را خاموش کنید.",
        ) +
        "</p>" +
        "<label>" +
        t("Restore scope", "دامنهٔ بازیابی") +
        ' <select dir="ltr" id="selection">' +
        options(
          [
            ["", t("Entire snapshot", "تمام نسخه")],
            ...entries.map((f) => [f, f]),
          ],
          "",
        ) +
        "</select></label>" +
        "<pre>" +
        esc(entries.join("\n")) +
        "</pre>" +
        btn(
          "restore",
          t("Restore", "بازیابی"),
          "database",
          "",
          v,
          !!s || !!current.pid || !current.p.admin,
        ),
    );
  } else if (a === "restore") {
    if (!discard()) return;
    const before = await call(a, { id: v, selection: $("#selection").value });
    tabs = [];
    tab = null;
    folder = "";
    $("dialog").close();
    toast(
      t("Previous state saved at ", "نسخهٔ قبلی ذخیره شد در ") +
        date(parseInt(before)),
    );
  } else if (a === "backup") {
    toast(t("Verifying…", "در حال بررسی…"));
    await call(a, { scope: $("#scope").value, level: +$("#level").value });
    toast("OK");
  } else if (a === "prefs") {
    await call("settings", {
      notify: $("#notify").checked,
      auto: $("#auto").checked,
      days: +$("#days").value,
      tps: +$("#threshold").value,
    });
    toast("OK");
  } else if (a === "permission") {
    const enabled = await call(a, { name: v });
    toast(v + " · " + (enabled ? "ON" : "OFF"));
  } else if (a === "check")
    await call("updates", { channel: $("#channel").value });
  else if (a === "export") {
    const link = document.createElement("a");
    link.download = page === 4 ? "console.txt" : "samples.json";
    link.href = URL.createObjectURL(
      new Blob([
        page === 4
          ? $(".terminal").innerText
          : JSON.stringify({
              columns: ["unix", "ms", "tps", "bytes"],
              samples: s.samples,
            }),
      ]),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 3000);
    return;
  } else if (a === "remove") {
    if (discard()) {
      await call("remove");
      history = [];
      tabs = [];
      tab = null;
      folder = "";
      page = 0;
    }
  } else {
    await call(a, { world: v || $("#world")?.value });
    toast(t("Request submitted", "درخواست ثبت شد"));
  }
  await refresh(true);
}
const report = (e) => {
  if ($("dialog").open) $("dialog").close();
  toast(e.message);
};
document.onclick = (e) => {
  const b = e.target.closest("button");
  if (b) act(b.dataset.a, b.dataset.v).catch(report);
};
document.onchange = (e) => {
  const v = e.target.value;
  switch (e.target.id) {
    case "profile":
      if (discard()) {
        id = v;
        tabs = [];
        tab = null;
        folder = "";
        page = 0;
        history = [];
      }
      break;
    case "level":
      level = +v;
      return;
    case "scope":
      backupScope = v;
      return;
    case "metric":
      metric = v;
      break;
    case "hours":
      hours = +v;
      offset = 0;
      break;
    default:
      return;
  }
  refresh(true).catch(report);
};
document.oninput = (e) => {
  if (e.target.id === "filter") logs();
  if (["profFilter", "order"].includes(e.target.id) && s) {
    let q = $("#profFilter").value.toLowerCase(),
      k = +$("#order").value;
    $("#records").innerHTML = table(
      ["Group", "Task / Event", "N", "Total", "Avg", "Peak"],
      s.records
        .filter((x) => x.join(" ").toLowerCase().includes(q))
        .sort((a, b) => b[k] - a[k]),
    );
  }
};
document.onkeydown = (e) => {
  if (e.target.id === "line") {
    if (e.key === "Enter") act("send").catch(report);
    if (["ArrowUp", "ArrowDown"].includes(e.key)) {
      pos = Math.min(
        history.length,
        Math.max(0, pos + (e.key === "ArrowUp" ? -1 : 1)),
      );
      e.target.value = history[pos] || "";
    }
  }
  if (e.ctrlKey && e.key === "k") {
    e.preventDefault();
    modal(
      names()
        .map((x, i) => btn("page", names()[i], icons[i], "", i))
        .join(" "),
    );
  }
};
window.onbeforeunload = (e) => {
  if (!discard()) e.returnValue = false;
};
refresh(true)
  .then(() => {
    if (!current) setup();
  })
  .catch(report);
setInterval(() => refresh().catch(report), 2200);
