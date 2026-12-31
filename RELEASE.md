# PocketMonitor 0.2.0-alpha.2 · PocketMine-MP 5.x

**تغییر اصلی** حداقل API پلاگین از ۵٫۴۰٫۰ به ۵٫۰٫۰ کاهش یافت. برنامهٔ ویندوز اکنون هر دو مسیر قدیمی و جدید دادهٔ پلاگین را می‌شناسد. برای ارتقا سرور را خاموش کنید، فایل PocketMonitorAgent.phar را جایگزین کنید و برنامهٔ همین نسخه را نصب کنید. کلید اتصال و پوشهٔ داده را نگه دارید.

[راهنمای فارسی و انگلیسی](https://github.com/RealityRoham/PocketMonitor/blob/v0.2.0-alpha.2/docs/PMMP5.md) · [Test results](https://github.com/RealityRoham/PocketMonitor/blob/v0.2.0-alpha.2/docs/evidence/pmmp5.jsonl)

- PocketMonitorAgent now targets API 5.0.0 across the PMMP 5.x line. The previous 5.40.0 requirement rejected older servers.
- The desktop can use either plugin_data/PocketMonitorAgent or plugins/PocketMonitorAgent. The same directory is used for each signed request and response. Permission changes follow the active layout.
- If both keys exist, verify plugins.legacy-data-dir in pocketmine.yml. The client refuses to guess when the setting is ambiguous.
- Added real-server regression checks for the earliest API and a middle release, alongside the existing newer servers. Archive hashes and an optional full replay script are included.
- All 96 pinned upstream 5.x releases from 5.0.0 through 5.44.3 passed the local integration checks on PHP 8.2.30 ZTS. The seed preview was additionally exercised on 5.0.0 and 5.44.3.

**Install** with the server stopped. Replace the old PHAR in plugins, keep only one copy and upgrade the desktop. Preserve the existing pairing directory. Verify checksums against SHA256SUMS.txt. The Windows alpha packages are unsigned.

Tests cover startup, authenticated telemetry, profiling, an administrative announcement, terrain samples and shutdown on isolated servers. They do not cover every game action, PHP build or fork. Other major API families require separate validation.
