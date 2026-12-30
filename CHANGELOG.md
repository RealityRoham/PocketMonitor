# 0.1.0-alpha.2 · 2026-12-30

- Restore an individual file or directory from an offline backup. Review an interruption journal before retrying.
- Recover deleted text files without overwriting existing files.
- Block conflicting operations on a locked server, even without the Agent.
- Add a Windows packaging smoke test and pinned PocketMine integration tests to the build workflow.
- Retain the alpha 1 Agent and protocol. Windows packages remain unsigned.
- Automated Windows checks passed for the portable app, installer, repair and uninstaller. Test on a copy of the server and keep independent backups.

# 0.1.0-alpha.1 · 2026-12-30
First local test build for isolated servers. Includes Electron desktop, PMMP collector, SQLite timeline, timing tables, CodeMirror editor, server pipes, player and world views, bounded PHP benchmark, offline deduplicated backups and bilingual product site. The Windows builds are unsigned. See docs/QA_REPORT.md for tests and outstanding work.
