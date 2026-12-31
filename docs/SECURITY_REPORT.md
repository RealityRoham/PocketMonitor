# Review notes
The Electron renderer uses context isolation, sandboxing and no Node integration. The broker checks the requesting frame and origin. External windows, navigation and web permissions are blocked. Script launch accepts a basename with a constrained extension. Logs are text. The local Agent authenticates both directions with separate HMAC domains and short-lived challenges. Secrets are created at runtime. Third-party update calls carry no server samples.

The tests exercise permission denial, anti-replay freshness, protocol mismatch, link rejection, Windows path patterns, corruption rejection and masking. One initial npm audit finding was resolved by upgrading semver to 7.8.6. The follow-up desktop npm audit reported zero known findings for its lockfile. Electron is downloaded separately with a pinned digest. This is a scoped review, not a penetration test.

Remaining risks include local filesystem races under hostile concurrent writes, synchronous filesystem access on slow mounts, trusting the selected batch script, incomplete log redaction and no backup encryption. Blocking a duplicate process started externally requires a valid Agent heartbeat. The local random pairing file relies on OS permissions. Windows ACLs, SSH host verification and Electron sandbox behavior on Windows have not been independently tested. A partial failure during multi-file restore can require manually applying the saved snapshot. Do not mount an untrusted root or share profiles, logs or complete backups.

The desktop checks server.lock even if the Agent is missing. This is a precaution. An external writer can race a check. Snapshots and trash contain local file data and require the same access controls as the original server. A restore journal can identify an interrupted operation. Recovery remains manual.

## 0.2 controls

AI messages and credentials are held by the desktop session. Reading a selected file puts its text in an editable draft. Basic secret detection is incomplete. Remove credentials before confirming. The selected provider receives the complete thread and may retain it. Changing the endpoint clears the previous token and messages.

The ZIP copy is unencrypted and external to internal recovery storage. Restrict its directory. Enable control only when every party with access to the pairing key is trusted. The control flag also allows session chat capture, read access to player positions, item changes and moderation. Docker CLI commands affect the configured Docker context and require local administrative mode. Test offline restores and keep independent backups.
