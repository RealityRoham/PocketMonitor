# Security policy
Only the current alpha is maintained. Use a disposable copy of a server you own. Report privately to the repository owner through GitHub private vulnerability reporting when enabled. Do not include production logs, player names, tokens or pairing files.

The app assumes trusted local files, launcher, plugins, Git configuration and a single trusted OS user. Admin rights here mean application control of that root. They are powerful enough to change executable PHP. Observation still exposes readable text files. Profiles do not enforce security against a hostile person sharing the same account. Backups and revisions can contain confidential configuration. Store the profile on an encrypted volume with restrictive permissions. Keep a separate offline backup.

See [protocol](docs/PROTOCOL.md) and [review](docs/SECURITY_REPORT.md). No signing service is configured. Do not use this alpha for unattended updates.
