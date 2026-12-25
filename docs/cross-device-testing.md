# EXP-02B cross-device protocol

One Windows computer has been measured. The macOS path is prepared but untested. Each additional physical machine requires owner authorization. A different backend, restart or profile does not create another device.

## Prepare

Use a local working copy on Windows or macOS with Node 26.15.1 and Chrome installed in the default location. Use an opaque unique machine label such as mac01. Record OS build, Chrome version, GPU and driver, power mode, competing workloads and start time alongside the results. Never use a device serial number. Keep application settings and the experiment launch configuration fixed. If the installed Chrome or driver differs, label that comparison explicitly.

Provision the **already authorized** six files offline under experiments/e5 at the relative paths in [assets.mjs](../experiments/e5/assets.mjs). No package installation is required. Do not copy profiles or use the download option. Verification fails closed for missing or changed files. Check sufficient memory and disk space for local assets and temporary profiles. Run on one machine at a time without competing benchmarks.

## Run from the repository root

The following commands work in PowerShell and a macOS terminal. Substitute a new device label for each physical device. Stop if verification fails. Use the shared frozen thresholds. Never recalibrate on the test data.

```text
node experiments/e5/assets.mjs
node experiments/e5/b-check.mjs
node experiments/e5/b-run.mjs perf mac01
node experiments/e5/b-run.mjs dev mac01
node experiments/e5/b-run.mjs test mac01
node experiments/e5/b-run.mjs offline mac01
```

Record each printed JSONL path. Check the rows even when the process exits normally. Expect 36 timed performance conditions, three probes and one quality row per split. Two consecutive failures for a backend skip its remaining performance conditions. A worker times out after 240 s for performance or 420 s for quality. The host stops after three hours for performance or eight minutes per quality phase. Abort on a fetch guard violation. Keep partial records and annotate missing conditions. Only the isolated Chrome child launched by that host is stopped. Profiles remain ignored by Git.

The separate offline row records the number of in-memory asset reads, unknown requests, vector norm and dimension. Inspect it independently of the paired summary. A service-level disconnect is not equivalent to unplugging the machine.

## Format and aggregation

Each UTF-8 JSONL object uses schema 1. Required keys are device, cpu, os, ram (bytes), node, hash (protocol SHA-256), mode, split, repeat and n. Backend records the selected execution provider when available. Modes webgpu and wasm are paired performance rows. Modes crash, missing and fallback are probes. Mode quality carries the ranking data. Failure rows retain error and whatever fields were available. Timing units are milliseconds.

- load, docs, first and prep measure initialization, passage encoding, first search and total time through first search. samples holds warm durations in order. top holds one-based top passage IDs. tokens and range describe actual prefixed input lengths. peakMiB sums sampled process working sets on Windows or RSS on macOS. Zero can mean the probe ended between samples.
- submits and querySubmits count GPU submissions. blocked counts rejected worker fetch attempts. A zero counter does not certify network privacy.
- Each quality results entry is [query ID, corpus size, dense, literal, BM25, RRF]. Each ranking holds up to ten [passage ID, score] pairs. IDs are scoped to their split. Query token lengths follow generator order. No query text, browser profile or embeddings are needed to aggregate.

From an empty local analysis directory, pass explicit paths for normalized JSONL files from authorized machines. For example, when running inside experiments/e5 with the result files present, use the following pattern with the actual filenames. Existing CSVs of the same names are overwritten, so choose a fresh output directory for new reports and use absolute script paths if needed.

```text
node b-report.mjs aggregate win-perf.jsonl win-dev.jsonl win-test.jsonl mac-perf.jsonl mac-dev.jsonl mac-test.jsonl
node b-summary.mjs
```

The aggregator validates schema and protocol hash and rejects duplicate device/mode/split/n/repeat keys. It emits b-performance.csv and b-quality.csv. The summary emits b-summary.csv with per-device medians of per-run percentiles, maxima and failure counts. Use the normalized Windows performance file only, never both the original capture and its normalized copy. Compare paired differences at equal n and replicate within each machine. Avoid pooling raw timings across devices. Profile sampling and OS memory accounting differ.

The original calibration used the command below **once**, before opening test rankings. It refuses to replace b-freeze.json. Reproduction uses the shipped lock. A changed method requires a new protocol and fresh held-out intents.

```text
node experiments/e5/b-report.mjs freeze PATH_TO_DEV_JSONL
```
