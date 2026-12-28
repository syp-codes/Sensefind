# MVP-02A-4B · Document-scale backend benchmark

2026-12-28 · Base 61d9c668b5432c34549fb1981f61203f6bc1180f. Experimental evidence for SF-01, SF-02, SF-04 and SF-05. Sarah Park granted a conditional engineering pass. The follow-up [panel experiment](mvp-02a-5.md) uses GPU batches with serial WASM fallback. No automatic size policy was approved.

## Recommendation for review

- For the short passages tested, start with serial WASM at 12–100 chunks or when available memory is limited. The 100-chunk median cold difference versus WebGPU batch 8 was about 104 ms. The latter consumed roughly 1.5 GiB more sampled Chrome working set. WASM batching had inconsistent effects.
- At 250–1,000 short chunks, prefer a WebGPU batch of eight when the adapter works and memory permits. Keep serial WASM as an explicit local fallback. On timeout or memory pressure, stop the old worker, leave Exact available and avoid repeated automatic rebuilds. The two failures below prevent a reliability guarantee.
- Treat 100–250 as an unresolved transition region. No automatic selection rule has been shipped. Longer passages, other hardware and mixed workloads need independent validation. Consider total input tokens and maximum padded length in future trials.
- An already built index makes query-only costs relatively small. Batch improvements primarily concern cold indexing. Avoid switching a live backend just to optimize warm latency.

## Method and scope

The archived [batch implementation](../tests/scale-batch.txt) records the original experiment code. After UI integration, the scale package uses the shared worker implementation. The original pilot and final logs remain unchanged.

Chrome 159.0.8154.113 headless on the original Windows development machine. The native side panel uses a dedicated module worker. Each attempt started a new Chrome process with a unique profile. The runner blocks until each child exits. No packaging during measurements. No cache flush, power-mode change or other machine tuning. Timing variability was large. For example, 500 WebGPU serial cold times were about 55.0, 10.8 and 10.0 seconds. Medians across sizes need not increase monotonically. No statistical significance claims.

One deterministic synthetic HTML paragraph per chunk with an inline element, ordinal and repeated English, Korean or mixed research-style topic. Total passage tokens by size were 178, 760, 1,551, 3,934, 8,075 and 16,402. SHA-256 fixture hashes and token totals matched within each completed size group. No local public research HTML with verified reuse rights was found. No external material was fetched. These short paragraphs do not represent near-limit inputs or real paper structure.

The isolated test package retained local multilingual E5-small FP32, normalized 384-dimensional vectors, full prefix and token checks, optimized chunking, zero overlap, no redistribution, thresholds or presets. Batch 8 sends arrays to the same pipeline, including a final partial batch. Backend retry was disabled to prevent misclassification. Provider names describe the selected execution provider, not measured operator placement. Permission set unchanged. Worker HTTP(S) and WebSocket connections were blocked before resuming. The synthetic page used loopback. No monitored external requests in successful runs.

Each size used serial and batch 8 on both providers. Within each pair alternate providers. Rounds 1 and 3 used serial then batch and WebGPU first. Round 2 reversed both orders. The planned 72 trials yielded 70 successes. A fourth round at 1,000 chunks reversed both orders again, giving 74 successes in 76 attempts. All 24 conditions have at least three independent completions. The extra block supplements the initial results. All failures remain in the denominator.

## Failures and timing interpretation

- [Pilot log](../experiments/mvp02a/scale.jsonl) records three stale-port assertions during the cancellation probe and a deliberate harness stop before the fourth measurement. The initial probe mistakenly reopened the source port. Its detach fields are invalid. After correcting the test-only rebuild hook, packaging finished before restarting the entire plan. Pilot records do not enter the final statistics.
- [Final attempt log](../experiments/mvp02a/scale-final.jsonl) uses zero-based IDs. Attempt 20, serial WebGPU at 1,000 chunks, hit the 120-second request timeout with a sampled 4,550 MiB peak. Attempt 21, serial WASM at 1,000, exited with status 1 and no phase record. A harness watchdog or process failure is possible. Cause unconfirmed. Neither is assigned a completed latency. Both serial providers finished 3/4 at that size, both batches 4/4.
- Primary-only 1,000-chunk cold medians in seconds were 16.27 and 6.63 for WebGPU serial and batch, 24.83 and 33.70 for WASM serial and batch. Only two serial completions per provider in those initial medians.
- Windows tasklist sampled aggregate Chrome process working sets on a nominal 500 ms interval from before session startup through warm queries and anchor checks. Sampling can perturb timings, miss spikes and double-count shared pages. Dedicated GPU memory and release of physical memory are not measured. The vector array alone is 1,536 bytes per chunk.
- Cold timing starts at the panel search call and ends after source verification, including initialization, extraction, messaging, chunking and document and query inference. Browser launch, initial panel module import and paint are excluded. Embedding includes token rechecks and first inference. Each warm run has 20 sequential queries cycling through five prompts, K=5. P50 averages middle samples, P95 is nearest rank. Tables show medians of completed per-run statistics. Throughput is the median of run-level ratios. Times in ms unless indicated.

## Performance

| Chunks | Provider | Batch | Runs | Init | Extract | Chunk | Embed | Chunks/s | Cold | Warm P50 | Warm P95 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 12 | webgpu | 1 | 3 | 3088.8 | 1.4 | 8.6 | 2339.2 | 5.13 | 5637.5 | 18.35 | 25.3 |
| 12 | webgpu | 8 | 3 | 3253.5 | 1.7 | 6.5 | 1803.1 | 6.66 | 5313.4 | 24.4 | 26.1 |
| 12 | wasm | 1 | 3 | 2246.1 | 1.6 | 5.1 | 450.1 | 26.66 | 2753.7 | 20.3 | 22.6 |
| 12 | wasm | 8 | 3 | 2499.4 | 1.6 | 4.2 | 470.4 | 25.51 | 3027.5 | 21.05 | 27.5 |
| 50 | webgpu | 1 | 3 | 4858.7 | 3.6 | 21.2 | 4118.1 | 12.14 | 9891.6 | 23.65 | 70.4 |
| 50 | webgpu | 8 | 3 | 4825.5 | 2.1 | 32.3 | 3505 | 14.27 | 8823.5 | 31.8 | 43.1 |
| 50 | wasm | 1 | 3 | 3945.6 | 3 | 10.3 | 2537.8 | 19.7 | 6589.1 | 30.6 | 33.3 |
| 50 | wasm | 8 | 3 | 2098.1 | 2.1 | 9.4 | 1252.6 | 39.92 | 3319.4 | 19.3 | 26.5 |
| 100 | webgpu | 1 | 3 | 4778.8 | 4.8 | 32.2 | 5100.9 | 19.6 | 10513.6 | 23.55 | 26.5 |
| 100 | webgpu | 8 | 3 | 4694.8 | 5.4 | 15.9 | 3495.3 | 28.61 | 9021.4 | 24.75 | 36.4 |
| 100 | wasm | 1 | 3 | 3940.4 | 5.3 | 27.7 | 5049.4 | 19.8 | 9125.3 | 30.45 | 33.6 |
| 100 | wasm | 8 | 3 | 3947 | 5.3 | 30.7 | 5096.9 | 19.62 | 9183.4 | 43.1 | 46.2 |
| 250 | webgpu | 1 | 3 | 5187.7 | 14.8 | 93.8 | 8872.3 | 28.18 | 14585.3 | 22.85 | 24.7 |
| 250 | webgpu | 8 | 3 | 4656.9 | 12.8 | 92.1 | 3798.1 | 65.82 | 9519.8 | 26.3 | 30.4 |
| 250 | wasm | 1 | 3 | 3896.8 | 15.2 | 68.4 | 14193.8 | 17.61 | 18270.9 | 31.05 | 32.9 |
| 250 | wasm | 8 | 3 | 3866.7 | 15.7 | 52.2 | 12731.8 | 19.64 | 16757.7 | 32.3 | 36.6 |
| 500 | webgpu | 1 | 3 | 2596.9 | 12.4 | 79.7 | 7926.5 | 63.08 | 10767.1 | 15.95 | 18.6 |
| 500 | webgpu | 8 | 3 | 2594.8 | 15.9 | 75.6 | 2581.8 | 193.66 | 5691.2 | 13.05 | 43.6 |
| 500 | wasm | 1 | 3 | 2101 | 13.7 | 52.6 | 11776.1 | 42.46 | 14169.6 | 15.8 | 17.8 |
| 500 | wasm | 8 | 3 | 2092.8 | 10.7 | 54.9 | 12416.1 | 40.27 | 14633.3 | 14.05 | 16.6 |
| 1000 | webgpu | 1 | 3 | 2616.5 | 13.9 | 132 | 13186.4 | 75.84 | 16108.1 | 12.2 | 15.3 |
| 1000 | webgpu | 8 | 4 | 2631.95 | 15.85 | 142.6 | 3586.7 | 279.22 | 6547.5 | 16.32 | 18.05 |
| 1000 | wasm | 1 | 3 | 2061.4 | 13.5 | 87.6 | 22514.3 | 44.42 | 24752.3 | 13.3 | 16.1 |
| 1000 | wasm | 8 | 4 | 3039 | 23.8 | 94.3 | 32952.2 | 30.46 | 36693.3 | 16.3 | 20.45 |

## Resource use and interaction

Exact submit to count mutation was timed once at the embedding phase signal and once after indexing. In all completed trials five hits arrived while the panel still reported embedding. The comparison also includes first-use Exact setup. The largest delay was **683.3 ms** during serial WASM at 500 chunks (attempt 17). Responsiveness under load remains a risk.

After warm measurements, the harness reuses the loaded worker and forces another build. Cancellation is requested five milliseconds after the embedding signal. Cancel times measure from session cancellation to promise rejection. Detach measures until the host observed the Chrome debugger detach event, using separate wall-clock time origins. Scheduling, transport and timer precision affect this estimate. All completed attempts rejected within 0.5 ms and reached zero attached workers. The maximum observed detach lag was 647.6 ms for WebGPU and 2,015.5 ms for WASM.

For five queries per trial the isolated frame re-resolved each top-five UTF-16 span, verified the original text and expected paragraph, scrolled it into view and checked viewport intersection. All 1,850 checks passed, including repeated results. No production Semantic navigation UI was tested.

| Chunks | Provider | Batch | Runs | Base MiB | Peak MiB | Max MiB | Exact busy | Exact idle | Cancel | Detach | Anchors |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 12 | webgpu | 1 | 3 | 791 | 4395 | 4433 | 11.3 | 4.6 | 0.1 | 347.48 | 75 |
| 12 | webgpu | 8 | 3 | 789 | 4412 | 4428 | 13.8 | 5.1 | 0.1 | 209.98 | 75 |
| 12 | wasm | 1 | 3 | 795 | 2974 | 2977 | 9.9 | 5.1 | 0.2 | 283.03 | 75 |
| 12 | wasm | 8 | 3 | 791 | 2951 | 3002 | 9.8 | 5.2 | 0.2 | 274.56 | 75 |
| 50 | webgpu | 1 | 3 | 793 | 4473 | 4600 | 24.8 | 8.8 | 0.2 | 342.79 | 75 |
| 50 | webgpu | 8 | 3 | 792 | 4244 | 4526 | 29.2 | 8.7 | 0.2 | 331.91 | 75 |
| 50 | wasm | 1 | 3 | 796 | 2967 | 2979 | 17.5 | 7.1 | 0.2 | 2007.05 | 75 |
| 50 | wasm | 8 | 3 | 796 | 2950 | 2985 | 10.5 | 5.5 | 0.2 | 1698.36 | 75 |
| 100 | webgpu | 1 | 3 | 798 | 4496 | 4507 | 19.4 | 8.3 | 0.2 | 383.93 | 75 |
| 100 | webgpu | 8 | 3 | 792 | 4447 | 4527 | 18.9 | 10.9 | 0.2 | 355.43 | 75 |
| 100 | wasm | 1 | 3 | 793 | 2979 | 2986 | 17.7 | 10.5 | 0.3 | 2006.4 | 75 |
| 100 | wasm | 8 | 3 | 790 | 2974 | 2975 | 15.3 | 9.3 | 0.3 | 2002.74 | 75 |
| 250 | webgpu | 1 | 3 | 796 | 4565 | 4574 | 28.3 | 15.2 | 0.2 | 462.43 | 75 |
| 250 | webgpu | 8 | 3 | 797 | 4394 | 4447 | 53.7 | 14.4 | 0.3 | 324.37 | 75 |
| 250 | wasm | 1 | 3 | 795 | 3001 | 3025 | 20.9 | 15.5 | 0.2 | 2004.19 | 75 |
| 250 | wasm | 8 | 3 | 800 | 2978 | 3014 | 24.8 | 14.9 | 0.3 | 2013.77 | 75 |
| 500 | webgpu | 1 | 3 | 803 | 4449 | 4702 | 38.2 | 12 | 0.3 | 336.2 | 75 |
| 500 | webgpu | 8 | 3 | 799 | 4433 | 4465 | 29.5 | 10.7 | 0.2 | 200.84 | 75 |
| 500 | wasm | 1 | 3 | 794 | 2967 | 2981 | 22.1 | 13.5 | 0.1 | 2007.68 | 75 |
| 500 | wasm | 8 | 3 | 803 | 2997 | 3005 | 21.6 | 10.6 | 0.2 | 2012.15 | 75 |
| 1000 | webgpu | 1 | 3 | 804 | 5027 | 5040 | 43.9 | 21.6 | 0.2 | 402.07 | 75 |
| 1000 | webgpu | 8 | 4 | 803.5 | 4184 | 4507 | 41.15 | 22 | 0.15 | 222.16 | 100 |
| 1000 | wasm | 1 | 3 | 803 | 3018 | 3025 | 30.4 | 19.5 | 0.1 | 2008.77 | 75 |
| 1000 | wasm | 8 | 4 | 802 | 3014.5 | 3025 | 30.9 | 18.95 | 0.2 | 2007.63 | 100 |

## Ranking and paired cost

Only successful serial and batch runs with identical size, backend and round enter each pair. Percentage changes compare matched medians relative to serial. Every one of 180 paired query lists preserved the full top-five ordinal order. The same check across providers at fixed batch and round matched 185/185 lists. Repeated queries were stable within every completed trial. The five prompts are reused. These counts measure consistency, not relevance, vector identity or independent user judgments.

| Chunks | Provider | Pairs | Same order | Same first | Shared top 5 | Embed Δ % | Peak Δ % |
|---|---|---|---|---|---|---|---|
| 12 | webgpu | 15 | 15 | 15 | 75/75 | -22.92 | 0.39 |
| 12 | wasm | 15 | 15 | 15 | 75/75 | 4.51 | -0.77 |
| 50 | webgpu | 15 | 15 | 15 | 75/75 | -14.89 | -5.12 |
| 50 | wasm | 15 | 15 | 15 | 75/75 | -50.64 | -0.57 |
| 100 | webgpu | 15 | 15 | 15 | 75/75 | -31.48 | -1.09 |
| 100 | wasm | 15 | 15 | 15 | 75/75 | 0.94 | -0.17 |
| 250 | webgpu | 15 | 15 | 15 | 75/75 | -57.19 | -3.75 |
| 250 | wasm | 15 | 15 | 15 | 75/75 | -10.3 | -0.77 |
| 500 | webgpu | 15 | 15 | 15 | 75/75 | -67.43 | -0.36 |
| 500 | wasm | 15 | 15 | 15 | 75/75 | 5.43 | 1.01 |
| 1000 | webgpu | 15 | 15 | 15 | 75/75 | -73.85 | -19.08 |
| 1000 | wasm | 15 | 15 | 15 | 75/75 | 55.16 | -0.17 |

## Reproduction

Use Node.js 26.15.1, local Chrome and the already verified EXP-01 assets. After the campaign, output routing was changed to keep reruns under ignored dist/ and protect the original evidence. Use a new name for each campaign. The runner resumes logged IDs and preserves failures. The lock guards packaging while the sequential runner is active. Never launch multiple runners. Without SENSEFIND_SCALE_RUN the summary reads the archived evidence directly.

```powershell
$env:SENSEFIND_SCALE_RUN = 'repeat01'
node scripts/prepare-scale.mjs
node tests/scale-run.mjs
node tests/scale-run.mjs --supplement
node tests/scale-summary.mjs --primary
node tests/scale-summary.mjs
```

Remaining work requires review. Validate longer licensed inputs, power and thermal variation, tail responsiveness, memory pressure, score margins and recovery from actual device loss before adopting a policy.
