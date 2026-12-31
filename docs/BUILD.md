# Build and operate
Use Linux x64 with Bash, Node 24, npm, PHP CLI with Phar, Python 3, curl, unzip, zip and NSIS 3.11. The script downloads the official Electron 45.8.3 x64 runtime, checks SHA-256, installs both locked dependency sets without lifecycle scripts, packs the Agent, embeds the application icon, then builds the portable and per-user packages.

```bash
bash scripts/windows.sh
node --test tests/*.test.js
npm --prefix apps/desktop audit
unzip -tq build/PocketMonitor-Portable.zip
```

For the plugin alone use `php -d phar.readonly=0 scripts/agent.php`. For development install Electron 45.8.3 separately and run `electron apps/desktop` after packaging. For integration use two private Linux test roots with different loopback ports. Install the Agent in both. Start the first manually. Provide a foreground start.sh in the second, then run `node tests/live.js /absolute/first /absolute/second`. This intentionally enables control and test-only markers on the second server. Remove them after the run. Never use production paths.

## Operations
Choose English or Farsi at installation. Rerunning the package over the same application folder replaces shipped binaries. Close PocketMonitor first. The portable folder must stay intact. The portable and installed programs both use the current OS profile for settings. Windows data is under %APPDATA%/PocketMonitor. Keep the installation, server and data directories separate. Confirm exit and remove through Windows Apps. Personal data removal is optional.

Choose a trusted script that launches PMMP in the foreground without an interactive pause or infinite restart loop. The app can only send stdin to the child it owns. To pair a preexisting server, select its root and wait for an authenticated sample. Never start a second copy if unsure. The first run creates a pair.key in plugin_data/PocketMonitorAgent or plugins/PocketMonitorAgent according to the PMMP configuration. Only enable control for a trusted test instance. The CPU test requires the additional test-only marker and limits activity to 15 seconds with a cooldown. A withdrawal of the monitoring lease terminates profiling and test activity.

Stop all writers before backup or restore. Verify the archive list, choose an offline snapshot and inspect its contents. Storage uses a manifest per snapshot and compressed SHA-256 objects shared across snapshots within one profile. Operations exclude Git and Agent state directories. The maximum individual file size is 256 MiB. Restoring writes matching files, keeps extras and first snapshots the existing server. A full restore is not transactional. Back up the entire profile before changing installations. Keep off-device copies. No retention automation for backup objects is enabled.

Update checks run on startup and every six hours. Stable is default. Choose a test channel explicitly to see eligible prereleases. The app opens the official release page when a newer version is found. Installation and signature verification are manual. A trusted signing key has not been configured.

## Recovery in alpha 2

Stop the server and verify all writers have exited. A server.lock file blocks backup, restore, start and Agent installation. Investigate stale locks manually. Select a verified snapshot and enter a relative file or directory to limit the restore. A failed operation can leave a journal and a snapshot of the previous state. Keep both, inspect the affected files and restore the previous snapshot manually if required. The app does not undo a partial restore automatically. Deleted UTF-8 files can be recovered in the same profile when their original path is free. Keep a separate backup before editing.
