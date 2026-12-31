# Acceptance report · 0.2.0-alpha.2

2026-12-31 · [Reproduction and upgrade instructions](PMMP5.md)

- [96 of 96 upstream 5.x tags passed](evidence/pmmp5.jsonl) using the same locally built Agent, Linux x64 and PHP 8.2.30 ZTS. Each test included server startup, an authenticated sample using the desktop bridge, tick and network counters, control activation, an announcement, terrain sampling, profiler start/finish and a clean exit. 48 runs used the legacy folder and 48 used the modern folder.
- [Both endpoint versions](evidence/pmmp5-seed.jsonl) also finished a 256-chunk asynchronous preview. A short polling budget was exceeded during an earlier concurrent repeat. The final harness allows up to 120 seconds for this additional check.
- [18 desktop tests passed](evidence/pmmp5-desktop.txt), including permission markers, ambiguous layouts and consistency of challenge paths. No connected Bedrock clients were used. This does not certify third-party plugins or future major releases.

# Acceptance report · 0.2.0-alpha.1

2026-12-31 · [Operator guide](WORKBENCH.md) · [Initial Windows CI run](https://github.com/RealityRoham/PocketMonitor/actions/runs/52944780743)

- [17 tests](evidence/v02-tests.txt) passed. Coverage includes select-and-review AI attachments, confirmation cancellation and both response formats with a simulated transport, archive extraction, typed fields, a plugin scaffold and pack stack changes. PHP independently opened a generated PHAR.
- [Linux Electron tour](evidence/v02-tour.txt) exercised seven pages against a live Agent. A signed announcement was echoed by a local 5.44.3 server. The 5.40.0 Normal preview completed with 256 tiles on a separate worker. No Bedrock client was connected.
- Windows CI passed on 70063ae. Check the tagged workflow for the published build. Release requires both Linux checks and Windows launch, repair and removal.
- Website checks at 390 and 1440 pixels in English and Persian covered gallery selection and image zoom. The temporary offscreen test process exited abnormally during teardown after all four captures.
- No live Docker daemon, paid AI credential, instrumented production database, real inventory edit or multi-day load test was used. Real-world capacity and hardware coverage remain unverified. Review the [security notes](SECURITY_REPORT.md).

# Acceptance report · 0.1.0-alpha.2

2026-12-30 · Desktop 045678c · Agent 0.1.0-alpha.1 · Linux x64

- [12 unit tests passed](evidence/alpha2-unit.txt), including duplicate archive entries, simulated interruption and recovery.
- [External PocketMine process](evidence/alpha2-offline.txt) without the plugin blocked start, backup, restore and installation. After exit, backup and selective restore passed. [Pinned CI script output](evidence/alpha2-ci.txt).
- [Persian Electron interface](evidence/alpha2-interface.txt) recovered deleted text and restored a single file while keeping the neighboring edit. Test harness used a temporary directory and accepted native confirmation prompts. [Capture](../website/assets/selective.webp).
- Extracted NSIS payload matched all 790 staged files and portable ZIP. [Windows runner 163397546908](https://github.com/RealityRoham/PocketMonitor/actions/runs/52788746773/job/163397546908) passed portable launch, installation into a Persian path with spaces, installed launch, repair, Agent comparison and removal with profile retention on commit 346958a. The Windows job exercised the CI-built packages. Local binaries were verified separately by extraction. Manual Windows 10/11 coverage is pending.
- Two idle trials are documented in [the benchmark report](BENCHMARK_REPORT.md). No extended soak or player-load test.

- [Public repository](https://github.com/RealityRoham/PocketMonitor) and [Pages](https://realityroham.github.io/PocketMonitor/) verified. The historical matrix below records the previous build.

## Historical baseline · 0.1.0-alpha.1

Build date 2026-12-30. Debian 13 x86-64, AMD EPYC 9V74 virtual host, Node 24.24.0, PHP 8.2.30 ZTS, PMMP 5.44.3, Agent 0.1.0-alpha.1, Electron 45.8.3. Desktop code and Agent at 9d5a1bf. Local alpha tag includes updated NSIS compression settings, docs, CI and website. See evidence directory for raw unit and integration results.

| Area | Outcome | Evidence and scope |
|---|---|---|
| A Installer | Build pass, execution not run | NSIS Unicode shell, x64 payload. Extracted 790 app files matched portable staging byte for byte. Windows path, shortcut, reinstall, user-data removal and uninstall flows need Windows. |
| B Agent | Partial | Loaded PHAR, challenge/response, missing Agent and schema, wrong key and stale response unit tests. No remote transport test. |
| C Metrics | Partial | Two separate server instances, 43 timing records in one run, SQLite null gap survives reopen. No flame graph, DB instrumentation, attribution validation or real client joins. |
| D IDE | Partial | Local create-by-copy, move, revision, delete, UTF-8 atomic save, external conflict, binary refusal, symbolic link and traversal checks. No PHP LSP, terminal, project-wide replace, split view, Git commit/push or auto save. |
| E Control | Partial | Linux start.sh with working directory, status via stdin, console output, duplicate start rejected, graceful stop keeping peer running. Windows batch, crash backoff and unattended restart untested. |
| F Players and worlds | Partial | Empty player list and default world read. No authenticated Bedrock client. Moderation, non-default world unload and permissions not live tested. No player session analytics, heatmap or entity cleanup. |
| G Benchmark | Partial | Explicitly enabled isolated test server. Capture and abort verified. No DB, chunk, ramp or capacity tests. No automated tuning. |
| H Backup | Partial | Temporary root, content deduplication, verification, corruption and forged paths rejected, restore and pre-restore snapshot. No interruption, live database, low-space or scheduled backup test. |
| I Multiple servers | Local pass | Simultaneous sessions, distinct IDs, separate ports, second stopped with first still connected. SSHFS not run. |
| J Security | Partial | Observer denial tests, IPC origin check by review, masking test, dependency audit. Alert delivery, quiet hours, external channels and role matrix incomplete. |
| K Updates | Partial | SemVer and stable/prerelease units passed. No live release, signing key, installation or rollback exercise. |
| L UI | Partial | Offscreen Electron on Linux. Real PMMP data, app navigation and EN/FA dashboard captures. Automated test bypassed native confirmation UI only in the test harness. Windows DPI, manual chooser, screen readers and full translation review outstanding. |
| M Soak | Not run | Short acceptance sessions only. See BENCHMARK_REPORT.md. |
| N Publishing | Partial | Website preview verified in both languages and private deployment confirmed. No GitHub push, public release, Pages, GitHub Actions run or browser download test. |

Do not label stable. This alpha is intended for isolated test copies. Production release requires Windows verification, stronger isolation and recovery, representative client load, outstanding feature work and long-duration measurements.
