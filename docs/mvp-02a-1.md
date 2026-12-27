# MVP-02A-1 · Manifest V3 runtime compatibility

2026-12-27 · Windows, Chrome 159.0.8154.113 headless, baseline 29a3fbd. Single-machine development evidence for [ADR-003](architecture.md). [Final acceptance log](../experiments/mvp02a/acceptance.log).

## Scope and reproduction

Use Node from the repository root with the existing EXP-01 assets. Run `node scripts/prepare-mvp02a.mjs` without arguments. It validates the pinned six-file inventory and the copies. No install or fetch step. The ignored dist/sensefind folder contains the runtime lab and 509,820,160 asset bytes. dist/exact-control contains the same panel and probe without model or runtime. Neither changes extension/. Never distribute the lab as a release.

Run `node tests/chrome.mjs --lab MODE` for each mode in order: auto, wasm, wasm, auto, auto, wasm, fallback, cancel, control. Each uses an isolated Chrome profile and a synthetic loopback HTML fixture. For manual inspection load dist/sensefind unpacked, activate the toolbar on a regular HTML page and use the experimental buttons. Only two hard-coded synthetic strings reach the worker. It does not consume page or search input.

## Recorded results

A fresh native side panel created a dedicated module worker in each trial. The pinned FP32 model ran through Transformers.js 3.7.2 with local-only loading, no model cache, single-thread WASM and packaged JSEP binary. Production permissions stayed activeTab, scripting and sidePanel. Only the generated manifests permit local fetches, self-hosted workers and WASM compilation.

| Backend | Init ms | First two embeddings ms | Baseline → sampled peak MiB |
|---|---|---|---|
| WebGPU | 2934.7 | 1484.8 | 803 → 4198 |
| WASM | 2245.1 | 113.0 | 816 → 2892 |
| WASM | 2356.3 | 103.7 | 813 → 2581 |
| WebGPU | 2825.1 | 1404.2 | 805 → 4261 |
| WebGPU | 2937.0 | 1079.8 | 810 → 4150 |
| WASM | 2163.9 | 113.2 | 805 → 2975 |
| Forced adapter absence → WASM | 2281.0 | 114.4 | 807 → 2685 |

Init starts in the worker message handler and ends at pipeline readiness. It excludes Chrome launch, worker creation and any prior failed adapter check. Fresh profiles do not flush OS caches. The two embeddings include first-use costs. Each had 384 finite components and L2 norm within 0.001 of one. WebGPU recorded 284 queue submissions per pair, WASM zero. Operator placement and retrieval quality remain untested.

Memory sums Windows working sets of PIDs reported by this Chrome instance, sampled roughly every 500 ms. Shared pages may double-count and spikes may be missed. This is neither dedicated GPU memory nor a leak test. Median peak minus baseline was 3395 MiB on GPU and 2076 MiB on WASM.

## Acceptance and limits

- SF-01/04/05 regression checks passed in all nine runs, including missing assets. The control's dynamic import failed as intended. The panel searched before any worker creation, during the cancellation trial and after termination. No model or vendor fetch was observed before the probe.
- Simulated missing adapter caused a second worker to run WASM. Cancel during asset loading detached the worker. All trials reached zero attached workers and retained a stable terminal result for 800 ms. No claim of immediate GPU memory reclamation or recovery from device loss.
- The initial audit attempt failed before inference because Chrome rejected worker-level Network.emulateNetworkConditions as unsupported. The final harness emulates offline on the panel and blocks HTTP(S) and WebSocket URLs on each worker before resuming execution. The worker fetch guard permits only five exact packaged asset URLs. Network monitoring covered panel, synthetic page and attached dedicated workers during the probe. All 58 observed request starts were extension-local, including the intentional failed control import. No external requests or socket events observed. This excludes initial browser startup and is not a machine-wide packet capture or a physical disconnection test.
- The nine-run log excludes exploratory setup runs. No failure or timeout in the six final direct inference trials. Sarah Park granted a conditional engineering pass for the runtime spike. Later index results are recorded in [02A-4](mvp-02a-4.md).
