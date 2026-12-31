# PocketMonitor 0.2.0-alpha.1 · 2026-12-31

**نسخهٔ آزمایشی ویندوز** — برنامه و پلاگین را با هم به‌روز کنید. برای نقشه و مدیریت بازیکنان دسترسی کنترل را فقط در سرور مطمئن فعال کنید. [راهنمای فارسی همراه تصویر و انیمیشن](https://github.com/RealityRoham/PocketMonitor/blob/v0.2.0-alpha.1/docs/WORKBENCH.md)

- گفتگو با مدل انتخابی شما، خواندن فایل از مسیر محلی و بازبینی متن قبل از ارسال
- خروجی ZIP در پوشهٔ دلخواه، داشبورد قابل چیدمان و پنجرهٔ شناور
- بررسی لگ، روند حافظه، امتیاز سلامت، ترافیک، پینگ و گزارش زمان عملیات دیتابیس
- نقشهٔ زنده با تراکم بازیکنان و پیش‌نمایش جداگانهٔ ۲۵۶ چانک بر اساس سید
- ساخت پلاگین و PHAR، راهنمای کدنویسی PHP، فرم تنظیمات و مدیریت ریسورس‌پک
- مدیریت بازیکنان، چت، موجودی، تاریخچهٔ نشست، تنبیهات، چند سرور و Docker
- بازطراحی سایت دوزبانه، مستندات مصور و آزمون روی PocketMine-MP نسخه‌های ۵٫۴۰٫۰ و ۵٫۴۴٫۳

## Upgrade

Stop your test server and back it up. Replace PocketMonitorAgent.phar and install the new desktop or extract the entire portable ZIP. Preserve plugin_data. These Windows x64 alpha binaries are unsigned. Compare your download with SHA256SUMS.txt. [Open the site](https://realityroham.github.io/PocketMonitor/).

## New in this build

- Per-profile AI chat for Chat Completions and Anthropic Messages. Pick a local text path, review the draft, then confirm the provider. Credentials stay in session memory.
- External ZIP destinations in addition to internal offline recovery snapshots. Drag and resize metric cards, pin a mini monitor and switch servers from Fleet.
- Health deductions, lag indicators, sustained RSS growth warnings, throughput, ping percentiles and an opt-in MySQL/SQLite timing hook.
- Isometric terrain survey with player density and an asynchronous Normal generator preview around spawn. No changes to the live world.
- Plugin scaffold, PHAR builder, PHP syntax checks and completion hints, configuration forms and Bedrock pack validation and activation.
- Player inspection, inventory replacement, announcements, event history and moderation. Docker Desktop container listing, start, stop and restart.
- Updated bilingual website, real screenshots, animated walkthrough and expanded PocketMine compatibility checks.

## Scope of this alpha

The seed view covers 256 × 256 blocks and omits custom generators, decoration and player edits. Diagnostics are heuristics. Query timings require instrumentation. Inventory edits replace entire slots. Session history is bounded. An end-to-end Bedrock player test, live Docker controls, external paid AI services and long load tests remain unverified. Use isolated copies.

# 0.1.0-alpha.2 · 2026-12-30

- Restore an individual file or directory from an offline backup. Review an interruption journal before retrying.
- Recover deleted text files without overwriting existing files.
- Block conflicting operations on a locked server, even without the Agent.
- Add a Windows packaging smoke test and pinned PocketMine integration tests to the build workflow.
- Retain the alpha 1 Agent and protocol. Windows packages remain unsigned.
- Automated Windows checks passed for the portable app, installer, repair and uninstaller. Test on a copy of the server and keep independent backups.

# 0.1.0-alpha.1 · 2026-12-30
First local test build for isolated servers. Includes Electron desktop, PMMP collector, SQLite timeline, timing tables, CodeMirror editor, server pipes, player and world views, bounded PHP benchmark, offline deduplicated backups and bilingual product site. The Windows builds are unsigned. See docs/QA_REPORT.md for tests and outstanding work.
