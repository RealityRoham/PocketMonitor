![PocketMonitor](website/assets/observatory.webp)

# <img src="website/assets/logo.svg" width="38" alt=""> PocketMonitor

**See a tick slow down, inspect the task and read the console on the same server.**

[فارسی](README.fa.md) · [Website](https://realityroham.github.io/PocketMonitor/) · [Releases](https://github.com/RealityRoham/PocketMonitor/releases) · [Setup & builds](docs/BUILD.md) · [Compatibility](docs/COMPATIBILITY.md) · [Test evidence](docs/QA_REPORT.md) · [Change log](CHANGELOG.md)

[![Build](https://github.com/RealityRoham/PocketMonitor/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/RealityRoham/PocketMonitor/actions/workflows/build.yml) ![License MIT](https://img.shields.io/badge/license-MIT-60ebba) ![PMMP tested](https://img.shields.io/badge/tested-PMMP%205.x-5daafa) ![Channel](https://img.shields.io/badge/alpha-0.2.0--alpha.2-f4bf62)

Windows x64 desktop and PHP plugin for PocketMine-MP. English and Persian interfaces. **Test build** with unsigned Windows packages. The [Windows smoke test](https://github.com/RealityRoham/PocketMonitor/actions/runs/52788746773/job/163397546908) passed for the installer and portable build. The server and desktop interface were also exercised on Linux. Use a disposable copy until the [release checks](docs/QA_REPORT.md) pass.

![Live MSPT, CPU and PHP metrics](website/assets/screen0.webp)

**0.2.0-alpha.2** · PocketMine-MP 5.x starting at [API 5.0.0](docs/PMMP5.md). Update both desktop and Agent. [Illustrated guide](docs/WORKBENCH.md) · [Release notes](CHANGELOG.md)

![Feature tour](docs/tour.gif)

## First connection

1. Check SHA256SUMS.txt against your download. Run PocketMonitor-Setup.exe or extract the entire portable ZIP and open PocketMonitor.exe. Start with a test server.
2. Select its root directory and foreground start.cmd or start.bat. Allow local administration only for a trusted root.
3. With the server stopped, copy PocketMonitorAgent.phar to plugins or use Settings → Install Agent. Start once. The Agent creates a pairing key. The dashboard checks a fresh challenge before showing data.
4. Check **Online**, the displayed server version and tick rate. For timings enable control in Settings, then choose Plugin profiler → Profile 30s. The separate test permission should stay off outside a lab.

## Inside the app

| <img src="website/assets/timer.svg" width="20" alt=""> Timing records | <img src="website/assets/folder-code.svg" width="20" alt=""> Files and revisions |
|---|---|
| ![Profiler](website/assets/profiler.webp) | ![IDE](website/assets/files.webp) |
| Sort main-thread tasks by total or peak duration. Nested timings overlap. | Edit UTF-8, compare before saving, validate JSON or YAML and reopen revisions. |
| **Process console** | **Online players** |
| ![Console](website/assets/console.webp) | ![Players](website/assets/players.webp) |
| Filter output, inspect status and stop an owned process gracefully. | Read names, worlds and ping. The test server had zero clients. |

Captures from Electron 45.8.3 with a local PMMP test instance. Missing data stays empty. MSPT is an estimate from rounded TPS and tick usage. PHP allocation differs from process memory. Alert history, compressed offline backups, per-profile SQLite history and a bounded test workload are included.

## FAQ

**Why Limited mode?** Confirm that PocketMonitorAgent loaded and that the desktop has access to its data directory under `plugin_data` or `plugins`. If both contain a pairing key, check `plugins.legacy-data-dir` in pocketmine.yml. File access is available even when telemetry is offline.

**Can I manage a remote machine?** Only experimental observation through an existing SSHFS mount. Verify its host key outside PocketMonitor. Native SSH and automatic update installation remain outstanding.

**Where are builds?** The supplied alpha includes binaries separately. The repository has Actions for building and Pages deployment. No stable release is claimed. See [publishing](docs/PUBLISH.md).

## Development

Run `bash scripts/windows.sh` and `node --test tests/*.test.js` on a prepared Linux host. The [build guide](docs/BUILD.md) covers prerequisites and live testing.

| Directory | Contents |
|---|---|
| apps/desktop | Electron, IPC, editor, controllers and storage |
| agent/PocketMonitorAgent | PHP collector and plugin manifest |
| scripts, tests | Packaging, integration and regression checks |
| website, docs | Static bilingual site, operator guides and evidence |

[MIT](LICENSE) · [Notices](THIRD_PARTY_NOTICES.md) · [Architecture](ARCHITECTURE.md) · [Protocol](docs/PROTOCOL.md) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md)
