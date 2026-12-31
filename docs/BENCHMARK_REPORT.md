# Measurements
See evidence/dual.log.txt. On Debian x86-64 two local PMMP servers reported distinct instance IDs. Server B became observable alongside A after 5.583 seconds, including startup, polling delay and handshake. B was online for about 15 seconds at the last process sample, with 129,441,792 bytes RSS and a sampled 2.01% process CPU. No real players were connected. This is a functional run, not a capacity measurement.

During the short timing window the Agent task had 15 calls, 17.7297 ms inclusive, 1.18198 ms average and a 4.8163 ms peak. This includes sample collection, file I/O and a brief CPU test. A controlled comparison with the Agent disabled was not performed. Six desktop MSPT estimates averaged 0.841 ms, range 0.19–1.79 ms. The Agent's bounded sqrt loop returned eight samples before manual abort. Its nearest-rank p95 was 0.247454 ms.

The chart uses rounded tick load at 20 TPS, or reciprocal TPS when saturated. Samples are sparse. Missing observations are gaps. The chart’s p95 and p99 require at least 100 measurements. There is no 72-hour, UI latency, memory leak, handle, desktop power, Windows startup or production overhead result. The brief Electron captures each lasted under a minute.

## Idle run on 2026-12-30

The two sequential runs in [the recorded samples](evidence/alpha2-idle.jsonl) used the same temporary server root on a shared Linux host. Each run collected 30 process samples over approximately one minute after warm-up, without players.

| Mode | Mean process CPU | Mean RSS (bytes) | Mean signed request latency | p95 latency |
|---|---:|---:|---:|---:|
| Baseline | 4.29% | 129298432 | — | — |
| Agent | 6.27% | 127840256 | 337 ms | 505 ms |

The Agent reported 20 TPS on average and estimated 1.34 ms per tick. The host ran other tasks concurrently. A single pair of short trials cannot establish a typical CPU cost or demonstrate capacity under load.

## 0.2 seed generation

Twelve seconds per mode, six samples, no players. [5.40.0](evidence/seed-540.jsonl) and [5.44.3](evidence/seed-544.jsonl) both reported a mean 20 TPS with one asynchronous preview during the Agent trial. Peak sampled process CPU was 63.68% and 93.03% respectively. The worker uses CPU even while the server meets its tick target. Generate previews during quieter periods. The one-minute cooldown limits repeat requests. These short trials do not measure capacity or long-term overhead.
