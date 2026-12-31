# PocketMine-MP 5 compatibility

PocketMonitorAgent 0.2.0-alpha.2 declares API 5.0.0. The previous Agent required API 5.40.0. On 5.0.0 the old PHAR failed before enable with “Incompatible API version”. The updated desktop also handles the legacy plugin data directory.

## Updating

1. Stop the test server, close the desktop and back up the whole server.
2. Replace the old PHAR in plugins with PocketMonitorAgent.phar from the matching release. Keep a single installed copy. Install the matching desktop or extract the entire portable ZIP into a new folder.
3. Preserve the existing Agent data folder. The normal layout is plugin_data/PocketMonitorAgent. With plugins.legacy-data-dir enabled it is plugins/PocketMonitorAgent. A single pairing key is detected automatically. If both keys exist, confirm the active setting in pocketmine.yml. Never share pair.key or copy it between servers.
4. Start PocketMine. Look for PocketMonitorAgent in the startup log and select the server root in the app. Verify Online, the server version and TPS before enabling control.

## روش به‌روزرسانی

سرور را خاموش کنید. فایل قدیمی را با PocketMonitorAgent.phar همین ریلیز جایگزین کنید و نسخهٔ جدید برنامه را نصب کنید. دو نسخه را کنار هم قرار ندهید. پوشهٔ داده و کلید اتصال را نگه دارید. برنامه هر دو مسیر قدیمی و جدید را تشخیص می‌دهد. اگر هر دو کلید وجود دارد، مقدار واقعی گزینهٔ plugins.legacy-data-dir را در pocketmine.yml مشخص کنید. سپس سرور را روشن کنید و وضعیت Online را بررسی کنید.

## Test method

The [archive list](../tests/pmmp5.sha256) covers the stable numeric 5.x tags returned by the official upstream repository on 2026-12-31. The precise version list matters because some patch numbers were skipped. Archives were fetched from the official PMMP GitHub releases. The hashes identify the exact tested inputs.

Each run uses its own empty flat server on loopback with PHP 8.2.30 ZTS on Linux x64. The test starts the packaged plugin, validates the desktop handshake, checks the reported server version, Agent presence, tick, memory and bandwidth readings, then enables control in the disposable instance. It captures timing records, sends an announcement, verifies sampled terrain and checks a clean shutdown. The run alternates the current and legacy data layouts across versions. Separate checks generate 256 seed-preview tiles on the earliest and most recent builds.

[Per-release results](evidence/pmmp5.jsonl) · [Seed previews](evidence/pmmp5-seed.jsonl) · [Desktop tests](evidence/pmmp5-desktop.txt)

Each JSON line records the PMMP version, selected layout, API, Agent version, SHA-256 of the server PHAR, timing row count, loaded terrain samples and preview count. A null preview means that the extra preview check was omitted. These are isolated integration tests without Bedrock clients. No guarantee is made for different major APIs, custom forks, future releases, every PHP build, or every third-party plugin combination.

## Reproduce

On Linux with Node 24, a compatible PMMP PHP runtime and a fresh checkout, use the commands below. Set PM_PHP to the absolute executable path. The default run is sequential. To test a subset, pass numeric release tags. Set PM_LEGACY to 1 or 0 to force one layout. PM_CACHE may name an existing folder of versioned PHARs.

```bash
npm --prefix apps/desktop ci --ignore-scripts
export PM_PHP=/absolute/path/to/bin/php7/bin/php
"$PM_PHP" -d phar.readonly=0 scripts/agent.php
bash tests/pmmp-matrix.sh
PM_CHECK_SEED=1 bash tests/pmmp-matrix.sh 5.0.0 5.44.3
```

The regular build checks 5.0.0 and 5.20.0 through this harness and runs separate workload tests on 5.40.0 and 5.44.3. The full pinned matrix is available for release validation.
