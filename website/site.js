const q = (s) => document.querySelector(s);
let fa = (localStorage.language || navigator.language).startsWith("fa"),
  active = 0;
const views = [
  [
    13,
    "World atlas",
    "نقشهٔ دنیا",
    "213 sampled chunks from our test world. Gaps mark unsurveyed terrain.",
    "۲۱۳ چانک نمونه‌برداری شده‌اند. بخش خالی یعنی هنوز داده نداریم.",
  ],
  [
    0,
    "Overview",
    "نمای کلی",
    "Reorder the four cards or double-click to resize.",
    "کارت‌ها را جابه‌جا کنید یا با دوبار کلیک تغییر اندازه بدهید.",
  ],
  [
    12,
    "Diagnostics",
    "عیب‌یابی",
    "Investigate tick pressure, memory growth, latency and query timings.",
    "بار تیک، رشد حافظه، تأخیر و زمان کوئری‌ها را بررسی کنید.",
  ],
  [
    11,
    "AI chat",
    "گفتگو با AI",
    "Select a text file and review its contents before sending.",
    "متن فایل انتخابی را پیش از ارسال بررسی کنید.",
  ],
  [
    14,
    "Plugin Studio",
    "استودیو پلاگین",
    "Create a starter plugin, build a PHAR and check pack identifiers.",
    "پلاگین بسازید، خروجی PHAR بگیرید و شناسهٔ پک‌ها را بررسی کنید.",
  ],
  [
    5,
    "Players",
    "بازیکنان",
    "Review session events and manage inventory. No players were online in this capture.",
    "مشاهدهٔ رویداد و مدیریت موجودی. هنگام ثبت تصویر بازیکنی آنلاین نبود.",
  ],
  [
    15,
    "Server fleet",
    "شبکهٔ سرورها",
    "Switch profiles and manage local Docker containers.",
    "بین پروفایل‌ها جابه‌جا شوید و کانتینرهای Docker را مدیریت کنید.",
  ],
];
function show(i) {
  active = i;
  const v = views[i],
    shot = q("#shot");
  shot.src = "assets/" + (fa && !i ? "faAtlas" : "screen" + v[0]) + ".webp";
  shot.alt = v[1 + Number(fa)];
  q("figcaption").textContent = v[3 + Number(fa)];
  document
    .querySelectorAll("#tabs button")
    .forEach((el, k) => el.setAttribute("aria-pressed", String(i === k)));
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    shot.animate([{ opacity: 0.55 }, { opacity: 1 }], 220);
}
function render() {
  document.documentElement.lang = fa ? "fa" : "en";
  document.documentElement.dir = fa ? "rtl" : "ltr";
  q("#lang").textContent = fa ? "English" : "فارسی";
  document.querySelectorAll("[data-fa]").forEach((el) => {
    el.dataset.en ??= el.innerHTML;
    el.innerHTML = fa ? el.dataset.fa : el.dataset.en;
  });
  q("#tabs").replaceChildren(
    ...views.map((v, i) => {
      const b = document.createElement("button");
      b.textContent = v[1 + Number(fa)];
      b.onclick = () => show(i);
      return b;
    }),
  );
  show(active);
}
q("#lang").onclick = () => {
  fa = !fa;
  localStorage.language = fa ? "fa" : "en";
  render();
};
q("#zoom").onclick = () => {
  q("dialog img").src = q("#shot").src;
  q("dialog img").alt = q("#shot").alt;
  q("dialog").showModal();
};
q("#close").onclick = () => q("dialog").close();
render();
const repo = "RealityRoham/PocketMonitor",
  tag = "v0.2.0-alpha.1";
fetch("https://api.github.com/repos/" + repo + "/releases/tags/" + tag, {
  credentials: "omit",
  referrerPolicy: "no-referrer",
})
  .then((r) => (r.ok ? r.json() : null))
  .then((r) => {
    if (!r || r.draft || r.tag_name !== tag) return;
    for (const [name, title] of [
      ["PocketMonitor-Setup.exe", "Windows x64 ↓"],
      ["PocketMonitor-Portable.zip", "Portable ↓"],
      ["SHA256SUMS.txt", "SHA-256"],
    ]) {
      const url =
        "https://github.com/" + repo + "/releases/download/" + tag + "/" + name;
      if (
        r.assets.some(
          (a) => a.browser_download_url === url && a.state === "uploaded",
        )
      ) {
        const link = document.createElement("a");
        link.textContent = title;
        link.href = url;
        q("#files").append(link);
      }
    }
  })
  .catch(() => {});
