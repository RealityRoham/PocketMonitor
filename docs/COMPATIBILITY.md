# Compatibility
| Component | Status |
|---|---|
| Agent API 5.0.0, mailbox v1 | Targets the PocketMine-MP 5.x API family. See [runtime checks](PMMP5.md) for individual versions. No compatibility claim for a different major API, forks, or unreleased versions. |
| Windows 10/11 x64 | Unsigned package built with Electron 45.8.3. [Automated Windows package checks](https://github.com/RealityRoham/PocketMonitor/actions/runs/52788746773/job/163397546908) passed on windows-latest. Manual Windows 10 and 11 coverage is pending. Minimum window 940 × 660. |
| Linux x86-64 | Developer host for Electron and local start.sh tests. No Linux release package. |
| Remote | Experimental observer on a pre-mounted trusted SSHFS folder. Requires low latency, clock sync, atomic rename, write access to request.json and read access to the key. No native SSH/SFTP client or remote shell. |
| Network and memory | RX and TX are rates from PMMP counters. PHP allocation, RSS and system RAM use different sources. Host statistics are omitted on remote profiles. |
| Plugin timings | Main-thread nested timers only. No per-plugin RSS, database time, stacks or independent CPU. A previous active timings session prevents a new capture. |
