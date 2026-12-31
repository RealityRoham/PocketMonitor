# PocketMonitor 0.2 · راهنمای کاربری

[English](#english) · [GitHub releases](https://github.com/RealityRoham/PocketMonitor/releases)

![شش نمای برنامه](tour.gif)

## نصب و به‌روزرسانی

۱. از سرور آزمایشی و پروفایل برنامه یک کپی مستقل بگیرید. برنامه را ببندید و سرور را با فرمان stop متوقف کنید. فایل نصب یا پوشهٔ پرتابل را از همان ریلیز دریافت و هش آن را بررسی کنید.

۲. فایل PocketMonitorAgent.phar را در پوشهٔ plugins جایگزین کنید. دو نسخه را کنار هم قرار ندهید. پوشهٔ دادهٔ پلاگین را در plugin_data یا plugins نگه دارید. کلید را بین مسیرها کپی نکنید. برای اتصال، ریشهٔ حاوی server.properties را به برنامه اضافه کنید و بعد سرور را روشن کنید.

۳. وضعیت Online و نسخهٔ پلاگین را ببینید. در سرور محلی مطمئن، دسترسی مدیریت و سپس کنترل پلاگین را در تنظیمات فعال کنید. این مجوز امکان تغییر موجودی، بن کردن و مشاهدهٔ چت را فراهم می‌کند. خواندن داده‌های اضافی را فقط به افراد مجاز بسپارید.

## هوش مصنوعی

نوع سرویس، آدرس کامل API، مدل و کلید همان سرویس را در AI وارد کنید. برای سرویس محلی سازگار می‌توانید از نشانی لوپ‌بک استفاده کنید. کلید در حافظهٔ نشست برنامه می‌ماند. «خواندن فایل» پنجرهٔ انتخاب مسیر را باز می‌کند و متن را وارد پیش‌نویس می‌کند. سقف فایل ۶۴ کیبی‌بایت است. قبل از ارسال، اطلاعات خصوصی را از متن پاک کنید. با تأیید شما تمام پیام‌های همین گفتگو و متن پیش‌نویس به ارائه‌دهنده ارسال می‌شود. برای تغییر سرویس ابتدا نشست را پاک کنید.

![فرم ارتباط با مدل](../website/assets/screen11.webp)

## پایش و نقشه

برای تغییر ترتیب، کارت‌های بالای نمای کلی را روی هم بکشید. با دوبار کلیک عرض کارت تغییر می‌کند. Mini پنجرهٔ شناور را باز یا بسته می‌کند. برای مقایسهٔ TPS سرورها از شبکهٔ سرورها استفاده کنید.

در عیب‌یابی، کاهش امتیاز سلامت، مصرف حافظهٔ پردازش و تأخیر شبکه را بررسی کنید. اگر بار تیک زیاد شد، نمونه‌گیری پروفایلر را شروع کنید و زمان تسک‌ها را با زمان افت مقایسه کنید. دادهٔ ناکافی برای تشخیص علت قطعی نیست.

![اطلاعات واقعی یک سرور آزمایشی](../website/assets/screen12.webp)

در نقشهٔ دنیا، اسکرول زوم می‌کند و کشیدن تصویر موقعیت دوربین را تغییر می‌دهد. سید از سرور خوانده می‌شود. نارنجی تراکم لحظه‌ای بازیکن و جای خالی ناحیهٔ بررسی‌نشده است. با حرکت بازیکن‌ها و بارگذاری چانک‌ها، سطح قابل نمایش تغییر می‌کند.

گزینهٔ ساخت از سید محدودهٔ ۲۵۶ در ۲۵۶ بلاک اطراف اسپاون را با مولد استاندارد در حافظه بازسازی می‌کند. این نما تقریبی است و تغییرات بازیکنان و مولدهای سفارشی را ندارد. برای دیدن تراکم بازیکنان به نمای زنده برگردید.

![پیش‌نمایش زمین از روی سید](../website/assets/seed.webp)

![نقشهٔ فارسی](../website/assets/faAtlas.webp)

## ویرایش و بکاپ

در تب پشتیبان‌ها، مقصد ZIP را خارج از پوشهٔ سرور انتخاب کنید. از توقف همهٔ نویسنده‌ها مطمئن شوید. پس از تهیهٔ بکاپ، علاوه بر نسخهٔ داخلی، فایل فشرده در مقصد ساخته می‌شود. فضای کافی و دسترسی پوشه را بررسی کنید. برای بازیابی انتخابی از نسخهٔ داخلی استفاده کنید. ZIP رمزگذاری نشده و می‌تواند شامل اطلاعات خصوصی باشد.

در استودیو پلاگین، یک نام انگلیسی مانند ExamplePlugin وارد کنید. پس از ایجاد، فایل Main.php را در ویرایشگر باز کنید. Ctrl+Space پیشنهاد کلمه، PHP بررسی نحوی و Ctrl+S ذخیره را انجام می‌دهند. برای JSON، YAML و properties گزینهٔ فیلدها را بزنید. رشته‌های JSON و YAML در فرم به صورت نقل‌قول‌دار هستند. قبل از ذخیره تغییرات را مقایسه کنید. برای خروجی PHAR مسیر فایل جدید انتخاب کنید.

![استودیوی پلاگین](../website/assets/screen14.webp)

## بازیکنان و ریسورس‌پک

نام بازیکن آنلاین را انتخاب و «بررسی» را بزنید. تغییر موجودی، محتوای خانهٔ مقصد را جایگزین می‌کند. شمارهٔ خانه از ۰ تا ۳۵ است و air خانه را پاک می‌کند. قبل از تأیید نام و شماره را بررسی کنید. سکوت تا راه‌اندازی دوبارهٔ پلاگین است و بن نام در فهرست بن سرور ثبت می‌شود. تاریخچه شامل ۱۵۰ رویداد اخیر همین نشست است. گزارش چت فقط برای مدیریت مجاز استفاده شود.

پک را در resource_packs بگذارید و در استودیو بررسی کنید. اگر شناسهٔ تکراری یا مانیفست نامعتبر دارید آن را رفع کنید. تغییر فهرست پک‌های فعال نیازمند توقف سرور است.

## English

Install both artifacts from the same release. Stop the test server, replace the existing Agent, preserve its data directory under plugin_data or plugins and restart. Choose a trusted local profile and enable Agent control to see terrain, query timings and the player desk. Keep control disabled on shared mounts. The dashboard can still read core telemetry from the earlier Agent.

- **AI** accepts a complete Chat Completions or Anthropic Messages endpoint, model name and a session token. Loopback HTTP is allowed for local services. Select a UTF-8 file up to 64 KiB to insert its contents. Edit out private data. Confirming sends the full thread to the shown host. Clear the session before switching providers or after 16 exchanges. No automatic file access or tool execution.
- **Backups** writes a separate ZIP alongside the internal snapshot when an external folder is selected. Keep the ZIP private. Restore from the internal snapshot or extract a ZIP into an empty test directory with the server stopped.
- **Overview** supports swapping cards by dragging and resizing by double-click. Mini follows the selected server at launch. Close it and reopen on another profile to switch.
- **Diagnostics** subtracts up to 50 points for low TPS, 20 for tick load at least 90%, 10 for ping p95 above 200 ms and 20 for a rising RSS signal. Missing signals receive no penalty. Three consecutive rising window averages must span at least two minutes, with a total increase above 16 MiB and 15%. Confirm suspected leaks under repeatable load. The highest timer can come from an earlier profile.
- **World atlas** reads the actual default world seed and up to 1,024 cached loaded chunks. Each chunk has 16 elevation samples. The view is an isometric projection. Scroll to zoom and drag to pan. Warm colors indicate current players per chunk. Unsurveyed areas are blank. Generate seed preview runs the PMMP Normal generator for a separate 256 × 256 block area around spawn, once per minute at most. It ignores custom terrain, later decoration and player changes. Switch back to Live for the density overlay.
- **Players** shows ping, position, health, food, session duration, chat and up to 150 recent events. Select an online name and inspect the inventory before replacing a main inventory slot from 0 to 35. Enter air to clear. Inventory edits replace the complete item. Ban and pardon use the server name list. Mutes and events are held in memory. Confirm each operation and check the returned status.
- **Plugin Studio** generates a folder under plugins. Build a fresh PHAR from plugin.yml, src and optional resources. Check contents for secrets first. Keep only one copy active with DevTools. In the editor use Ctrl+Space for word and common API suggestions, PHP for a parser check and Fields for typed draft editing. Review diffs after YAML serialization. No language server is bundled.
- **Resource packs** checks the root manifest, header and module UUIDs of up to 128 local ZIP or MCPACK files. Stop the server to toggle entries in resource_stack. Test textures in a Bedrock client.
- **Server fleet** switches local profiles and lists containers from Docker Desktop in its standard Windows installation. The local Docker CLI uses its current context. Check the context before confirming start, stop or restart.

### Reporting database timings

Add PocketMonitorAgent as a soft dependency. Measure elapsed time at the query source and report on the server thread. For asynchronous drivers, record completion in the callback. Use only a fixed operation label. The dashboard shows the latest 100 samples, slowest first.

```php
$start = hrtime(true);
try {
    $result = $db->querySingle("SELECT count(*) FROM players");
} finally {
    $elapsed = (hrtime(true) - $start) / 1e6;
    $agent = $this->getServer()->getPluginManager()->getPlugin("PocketMonitorAgent");
    if ($agent !== null && $agent->isEnabled() && method_exists($agent, "observeQuery")) {
        $agent->observeQuery("SQLite", "players.count", $elapsed);
    }
}
```

Use MySQL as the first argument for a MySQL operation. No automatic interception of other plugins or collection of SQL text occurs.
