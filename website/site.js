const $ = (q) => document.querySelector(q);
const strings = {
  tour: "گشت در برنامه",
  setup: "راهنمای نصب",
  faq: "پرسش‌های متداول",
  download: "دانلودها",
  h: "نبض سرور را<br><em>تیک به تیک ببین.</em>",
  sub: "افت TPS را پیدا کن، زمان اجرای پلاگین‌ها را ببین و گزارش کنسول را در همان پنجره بررسی کن.",
  explore: "دیدن محیط برنامه",
  inside: "داخل برنامه",
  look: "نگاهی از نزدیک",
  real: "پایش زنده با پاکت‌ماین ۵٫۴۴٫۳ و PHP ۸٫۲٫۳۰ انجام شده و بازیابی در پوشهٔ آزمایشی بررسی شده است.",
  connect: "اتصال به سرور",
  connecttext:
    "پلاگین اطلاعات را داخل پاکت‌ماین جمع‌آوری می‌کند. برنامه داده‌ها را در پوشهٔ سرور اعتبارسنجی می‌کند و نیازی به باز کردن پورت عمومی ندارد.",
  first: "پوشهٔ اصلی سرور را انتخاب کن",
  firstp:
    "در برنامه پوشهٔ حاوی server.properties را انتخاب کن. برای آزمایش این نسخه از یک کپی سرور استفاده کن.",
  second: "پلاگین را نصب کن",
  secondp:
    "سرور را خاموش کن و PocketMonitorAgent.phar را داخل پوشهٔ plugins بگذار. در اولین اجرا پلاگین کلید اتصال را می‌سازد.",
  third: "اتصال را بررسی کن",
  thirdp:
    "وضعیت Online و مقدار TPS را بررسی کن. برای ثبت زمان اجرای پلاگین‌ها، مجوز کنترل را از تنظیمات فعال کن و یک نمونه‌گیری ۳۰ ثانیه‌ای شروع کن.",
  availability:
    "تست خودکار نصب، اجرا، تعمیر و حذف در ویندوز موفق بود. نسخهٔ آلفا امضای دیجیتال ندارد. ابتدا روی کپی آزمایشی سرور اجرا کن.",
  agent: "پلاگین و سورس",
  source: "سورس دسکتاپ",
  releases: "نسخه‌های گیت‌هاب",
  changes: "تغییرات نسخه",
  changelog:
    "آلفا ۲ بازیابی انتخابی، بازگرداندن فایل متنی حذف‌شده و بررسی قفل سرور را اضافه می‌کند. نسخهٔ پلاگین تغییری نکرده است.",
};
const views = [
  [
    "overview",
    "activity",
    "Overview",
    "نمای کلی",
    "Inspect tick duration alongside CPU, process memory and network activity.",
    "مدت تیک را کنار پردازنده، حافظهٔ پردازش و ترافیک شبکه بررسی کن.",
  ],
  [
    "profiler",
    "timer",
    "Profiler",
    "پروفایل پلاگین",
    "Sort main-thread timers by peak cost and filter by task name.",
    "زمان‌های رشتهٔ اصلی را بر اساس بیشترین هزینه مرتب کن و نام کار را جستجو کن.",
  ],
  [
    "files",
    "folder-code",
    "Editor",
    "ویرایشگر",
    "Review the changes to server.properties before saving to disk.",
    "تغییرات server.properties را پیش از ذخیره روی دیسک بررسی کن.",
  ],
  [
    "console",
    "terminal",
    "Console",
    "کنسول",
    "Read real output from the status command on the managed instance.",
    "خروجی واقعی دستور status را روی سروری که از برنامه اجرا شده ببین.",
  ],
  [
    "players",
    "users",
    "Players",
    "بازیکنان",
    "View connected players, their worlds and ping. This run had no connected clients.",
    "بازیکنان آنلاین، دنیاها و پینگ آن‌ها را ببین. هنگام ثبت این تصویر هیچ بازیکنی آنلاین نبود.",
  ],
  [
    "selective",
    "folder-code",
    "Recovery",
    "بازیابی",
    "Recover one file from a verified offline backup and keep edits in neighboring files.",
    "یک فایل را از بکاپ آفلاین تأییدشده برگردان و تغییرات فایل‌های کناری را نگه دار.",
  ],
];
const faq = [
  [
    "Why does the dashboard say Limited mode?",
    "چرا برنامه حالت محدود را نشان می‌دهد؟",
    "Check the startup log for PocketMonitorAgent, the server folder and write access to plugin_data. Restart after installation.",
    "فعال شدن پلاگین را در لاگ شروع سرور بررسی کن. مسیر سرور و مجوز نوشتن در plugin_data را هم ببین و بعد از نصب، سرور را دوباره راه‌اندازی کن.",
  ],
  [
    "Can I change files while the server runs?",
    "می‌توانم هنگام اجرای سرور فایل‌ها را تغییر بدهم؟",
    "A local admin can edit UTF-8 files up to 2 MiB. Restart for changes that PocketMine reads at startup. Stop the server before backup or restore.",
    "مدیر محلی می‌تواند فایل‌های UTF-8 تا ۲ مگابایت را ویرایش کند. برای اعمال تنظیماتی که هنگام شروع خوانده می‌شوند، سرور را دوباره اجرا کن. پیش از بکاپ یا بازیابی سرور را خاموش کن.",
  ],
  [
    "Which versions have been tested?",
    "چه نسخه‌هایی آزمایش شده‌اند؟",
    "The Agent ran with PocketMine-MP 5.44.3 and PHP 8.2.30 on Linux. The Windows package passed a GitHub Actions smoke test. Windows 10/11 x64 testing is pending.",
    "پلاگین روی پاکت‌ماین ۵٫۴۴٫۳ و PHP ۸٫۲٫۳۰ در لینوکس اجرا شد. آزمون اولیهٔ بستهٔ ویندوز در GitHub Actions موفق بود. آزمون ویندوز ۱۰ و ۱۱ باقی مانده است.",
  ],
  [
    "How is MSPT calculated?",
    "مدت تیک چطور محاسبه می‌شود؟",
    "The Agent estimates milliseconds per tick from rounded tick usage and TPS. Timings on the Profiler tab come from PocketMine’s own timers.",
    "پلاگین مدت هر تیک را از بار تیک و TPS گرد شده تخمین می‌زند. زمان‌های صفحهٔ پروفایل از زمان‌سنج‌های خود پاکت‌ماین می‌آیند.",
  ],
];
const items = [...document.querySelectorAll("[data-t]")];
items.forEach((el) => (el.dataset.en = el.innerHTML));
let fa = (localStorage.language || navigator.language).startsWith("fa"),
  selected = 0;
function show(i) {
  selected = i;
  const view = views[i];
  $("#shot").src = "assets/" + (fa && i === 0 ? "fa" : view[0]) + ".webp";
  $("#shot").alt = view[fa ? 3 : 2];
  $("figcaption").textContent = view[fa ? 5 : 4];
  document
    .querySelectorAll(".tabs button")
    .forEach((el, k) => el.setAttribute("aria-pressed", String(i === k)));
}
function translate() {
  document.documentElement.lang = fa ? "fa" : "en";
  document.documentElement.dir = fa ? "rtl" : "ltr";
  $("#lang").innerHTML =
    '<i class="languages"></i>' + (fa ? "English" : "فارسی");
  items.forEach(
    (el) => (el.innerHTML = fa ? strings[el.dataset.t] : el.dataset.en),
  );
  $(".tabs").innerHTML = views
    .map(
      (v) =>
        '<button><i style="--ico:url(assets/' +
        v[1] +
        '.svg)"></i>' +
        v[fa ? 3 : 2] +
        "</button>",
    )
    .join("");
  document
    .querySelectorAll(".tabs button")
    .forEach((el, i) => (el.onclick = () => show(i)));
  $("#questions").innerHTML = faq
    .map(
      (q) =>
        "<details><summary>" +
        q[fa ? 1 : 0] +
        "</summary><p>" +
        q[fa ? 3 : 2] +
        "</p></details>",
    )
    .join("");
  show(selected);
}
$("#lang").onclick = () => {
  fa = !fa;
  localStorage.language = fa ? "fa" : "en";
  translate();
};
translate();
const repo = "RealityRoham/PocketMonitor";
fetch("https://api.github.com/repos/" + repo + "/releases/latest", {
  credentials: "omit",
  referrerPolicy: "no-referrer",
})
  .then((r) => (r.ok ? r.json() : null))
  .then((r) => {
    if (!r || r.prerelease || r.draft || !/^v?\d+\.\d+\.\d+$/.test(r.tag_name))
      return;
    const url =
      "https://github.com/" +
      repo +
      "/releases/download/" +
      r.tag_name +
      "/PocketMonitor-Setup.exe";
    if (r.assets?.some((a) => a.browser_download_url === url)) {
      $("#desktop").href = url;
      $("#desktop").textContent = "Windows x64 · " + r.tag_name;
      $("#desktop").hidden = false;
      $("#release").hidden = true;
    }
  })
  .catch(() => {});
