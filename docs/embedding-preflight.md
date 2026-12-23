# Local embedding experiment approval request

2026-12-23 · EXP-01 conditionally approved. The original plan below is retained for comparison. Use the [actual harness](../experiments/e5/run.mjs) and [pinned inventory](../experiments/e5/assets.mjs) instead of the historical download commands.

### Execution amendment

The [official E5 repository](https://huggingface.co/intfloat/multilingual-e5-small/tree/614241f622f53c4eeff9890bdc4f31cfecc418b3) declares MIT. The proposed Xenova export lacked a license field. Use the upstream FP32 ONNX graph and tokenizer together. The six files total 509,820,160 bytes before retries. Verify the two large model assets by Hugging Face LFS SHA-256 and both configs by Git blob IDs. [UNPKG](https://unpkg.com/@huggingface/transformers@3.7.2/dist/?meta) and [jsDelivr](https://data.jsdelivr.com/v1/package/npm/@huggingface/transformers@3.7.2/flat) agree on the two runtime SHA-256 values. The [npm manifest](https://registry.npmjs.org/@huggingface%2ftransformers/3.7.2) confirms the exact ORT Web dependency below. Registry licenses are Apache-2.0 for Transformers.js and MIT for ORT Web and Jinja 0.5.1. No Node runtime bindings are required. Recheck all bundled notices before redistribution.

Run from the repository root with Node 26.15.1. Acquisition and execution are separate. Never add the ignored assets, partial transfers or isolated profile to Git.

```powershell
node experiments/e5/assets.mjs --fetch
node experiments/e5/run.mjs
```

The harness uses a temporary loopback origin and a dedicated Chrome profile to avoid changing browser settings. Only aggregate scores, timing, diagnostic and ranking information return to the local runner. Inputs are synthetic worker constants. Worker restarts do not measure browser cold starts. MV3 loading, full offline restart, traffic capture and source navigation require separate validation.

### EXP-01 observations on 2026-12-23

Chrome 159.0.8154.112 on the initial Windows machine. Alternating fresh dedicated workers, batch one, FP32, one WASM thread. Milliseconds except for the last column. Load includes import and pipeline setup. Passage time includes the first inference. Queries include embedding and three dot products.

| Backend | Load | Three short passages | First query | Ten subsequent queries in order | Sampled new Chrome working sets (MiB) |
|---|---:|---:|---:|---|---:|
| GPU 1 | 4711.7 | 2651.2 | 71 | 31.9,25.2,24.8,18.2,31.5,24.2,24.7,24.5,23.6,24.9 | 4400 |
| WASM 1 | 3608.7 | 161.7 | 30.2 | 29.5,22.8,29.1,30.1,30.5,29.8,32.6,29,24.1,26.8 | 3122 |
| GPU 2 | 4084.1 | 814.8 | 23.4 | 17.6,21.8,15.7,15.3,16.5,15.7,186.1,13.6,14.5,38.9 | 4422 |
| WASM 2 | 3626 | 149.2 | 24.1 | 27.5,25.6,24.9,32,24,20.2,23.3,27.6,18.3,21.9 | 2560 |
| GPU 3 | 3637 | 453.5 | 16.3 | 40.4,81.1,667.3,343.6,24,32.7,64.9,169.3,27.8,23.8 | 4188 |
| WASM 3 | No completion after graph request before server expiry | — | — | Excluded from timings | — |
| WASM retry in fresh profile | 10696.4 | 257.1 | 48.3 | 42.7,51,46.1,51.3,71.1,58.5,54.1,80,71.1,55.4 | 2721 |

Nearest-rank warm p50/p95 across 30 successful samples each were 24.7/343.6 ms for WebGPU and 29.5/71.1 ms for WASM including the retry. The uncontrolled profile change, failed run and small sample limit comparison. Memory sums new Chrome process working sets sampled approximately every 700 ms. Shared memory can be counted twice and unrelated Chrome processes may contribute. No dedicated GPU memory estimate.

All completed runs produced finite normalized 384-vectors. Three language variants of one intent ranked the correct synthetic passage first each time. This only exercises SF-02. GPUQueue.submit recorded 440 query submissions per WebGPU worker and zero on WASM. Mixed CPU execution remains possible. Simulated missing adapter selected WASM and returned the correct top passage (9378.4 ms load, 274.9 ms passages, 46.5 ms query). Device loss was not tested.

The first graph transfer ended early. Range retries passed full-file integrity verification. Initial harness runs missed the worker start message and then requested a missing MJS loader. The corrected harness posts the mode and overrides only the WASM binary URL. No extra loader was downloaded. Completed runs logged zero blocked worker fetches. The local-only CSP and fetch guard do not replace independent network capture. Offline and privacy gates remain open. Repeat with equal profile lifetimes and diagnose the stalled load before choosing a default.

## Original proposal (superseded for EXP-01)

Can one pinned E5 graph produce usable local embeddings in a Chrome worker on both WebGPU and WASM? Test SF-02 feasibility before developing the full extension. Use a disposable unpacked MV3 test page with one dedicated worker, no page access, accounts, analytics, service worker or host permissions. Keep Exact independent in the later product. This test cannot establish SF-01 startup, SF-05 navigation, Hybrid quality or release readiness.

Use the [Windows protocol](evaluation-plan.md#local-inference-feasibility-on-the-initial-windows-machine). Windows, Core Ultra 5 338H, Arc B370, 15.4 GB RAM. Reported acceleration is only a starting signal. Record browser and driver versions without changing settings.

## Proposed dependency boundary

- [@huggingface/transformers 3.7.2 browser distribution](https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/) (Apache-2.0). Use the standalone transformers.min.js (~851 KB) and matching ort-wasm-simd-threaded.jsep.wasm (~20.6 MB). Avoid the external-runtime web build and Node native bindings.
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT), proposed bundled version 1.22.0-dev.20250409-89f8206ba4 per a [secondary lockfile](https://huggingface.co/spaces/oyinbo/localm/blob/45a40b298416f6256c8d1cd4228e39c45b7557f5/package-lock.json). Verify against the publisher manifest before accepting files. This prerelease build is a reproducibility risk. Do not mix versions or install another runtime. Check bundled notices and preserve required attribution before redistribution.
- Node.js v26.15.1 and npm.cmd 11.21.3 verified on this machine. Neither executes the browser bundle. No npm install, build, peer resolution or native Windows binaries required. Package engine support for a Node installation remains unverified. Recheck engines, peers, scripts and native dependencies if that scope changes. Use PowerShell without changing execution policy.

## Artifacts and costs

| Candidate | Frozen browser export | Proposed assets | License of upstream model |
|---|---|---|---|
| E5-small, first experiment | [Xenova revision](https://huggingface.co/Xenova/multilingual-e5-small/commit/761b726dd34fb83930e26aab4e9ac3899aa1fa78) | [FP32 model.onnx](https://huggingface.co/Xenova/multilingual-e5-small/tree/main/onnx) ~470 MB, tokenizer.json ~17.1 MB, config.json and tokenizer_config.json | [MIT](https://huggingface.co/intfloat/multilingual-e5-small) |
| MiniLM, later approval only | [Xenova revision](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/commit/2c4055b12046f11709e9df2c122e59ffbdc2f900) | [FP32 model.onnx](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/tree/main/onnx) ~470 MB, tokenizer.json ~17.1 MB and same two config files | [Apache-2.0](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) |

Rounded decimal sizes from file listings. Budget ~509 MB for E5 plus browser assets, ~487 MB extra only if MiniLM is later approved. Actual transfer depends on compression and redirects. Confirm export licensing, tokenizer provenance, notices and file hashes independently before use. Missing assets or unresolved terms block execution. No external weights, SentencePiece file or separate runtime loader assumed. Stop if the bundle requests more files.

Estimate incremental memory at 1–3 GB for one active backend, batch one and short inputs. Two to four graph-sized copies alone imply ~0.94–1.88 GB before tokenizer, runtime, activations and GPU buffers. This is a planning range, not a limit or measured peak. Use fresh processes between backends. Prefer FP32 despite download cost to avoid changing quantization or requiring FP16 support. Consider smaller exports separately.

## Future files and commands

After approval only, author experiments/e5/manifest.json, bench.html, bench.js, worker.js and fixtures.json. Use external packaged scripts and a single worker per run. Store the reviewed asset inventory and redacted results outside the loaded extension in experiments/e5-results/. Exclude binaries from commits. These files do not yet exist.

Proposed PowerShell from the repository root. Review manifest metadata before continuing. Approve only static package files from jsDelivr and model assets from Hugging Face including reviewed file-delivery redirect hosts. No user content in requests.

```powershell
$ErrorActionPreference = 'Stop'
node --version
npm.cmd --version
$dist = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2'
$meta = Invoke-RestMethod "$dist/package.json"
if ($meta.version -ne '3.7.2' -or $meta.dependencies.'onnxruntime-web' -ne '1.22.0-dev.20250409-89f8206ba4') { throw 'Unexpected runtime' }
$meta | Select-Object version,license,engines,dependencies,peerDependencies
```

Proceed only after review, using a new directory. Check redirect destinations against the approved list before transfer with a network allowlist in the test environment.

```powershell
$root = 'experiments/e5'
$model = "$root/models/Xenova/multilingual-e5-small"
$rev = '761b726dd34fb83930e26aab4e9ac3899aa1fa78'
$base = "https://huggingface.co/Xenova/multilingual-e5-small/resolve/$rev"
New-Item -ItemType Directory -Path "$root/vendor","$model/onnx",'experiments/e5-results'
foreach ($file in 'transformers.min.js','ort-wasm-simd-threaded.jsep.wasm') {
  Invoke-WebRequest -UseBasicParsing -Uri "$dist/dist/$file" -OutFile "$root/vendor/$file"
}
foreach ($file in 'config.json','tokenizer.json','tokenizer_config.json','onnx/model.onnx') {
  Invoke-WebRequest -UseBasicParsing -Uri "$base/$file" -OutFile "$model/$file"
}
Get-ChildItem "$root/vendor",$model -File -Recurse | Get-FileHash -Algorithm SHA256
Resolve-Path $root
```

Compare hashes with independently trusted references. Local hashes alone establish repeatability only. Use an already authorized isolated Chrome profile with unpacked loading available. If unavailable, stop without changing browser settings. In chrome://extensions choose Load unpacked and the resolved directory. Open chrome-extension://EXTENSION_ID/bench.html using the assigned ID. Run the proposed WebGPU and WASM buttons separately. There is no npm launch step.

## Execution contract

Follow [MV3 CSP](https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy) and [remote code policy](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code). Restrict extension pages to default-src 'self', script-src 'self' 'wasm-unsafe-eval', worker-src 'self', connect-src 'self' and object-src 'none'. No inline scripts, CDN imports or dynamic remote code. Provisioning precedes execution.

Use [local loading controls](https://huggingface.co/docs/transformers.js/en/custom_usage). Set env.allowRemoteModels=false, allowLocalModels=true, useBrowserCache=false and localModelPath to the absolute extension models/ URL. Set env.backends.onnx.wasm.wasmPaths to the packaged vendor/ URL, numThreads=1 and proxy=false. Verify actual paths and CSP compatibility in the worker. Fail closed on missing files.

1. Start with one synthetic English query and two contrasting passages. Use E5 query and passage prefixes, attention-mask mean pooling, L2 normalization, batch one and identical FP32 inputs. Repeat with the frozen smoke set including Korean and mixed tasks. Use local exhaustive cosine ranking. Report rank one on two-passage tests because Hit Rate@5 cannot discriminate there.
2. Force each backend separately. Capture actual provider diagnostics and GPU activity, including CPU operator fallback. An adapter or requested device alone is insufficient. Mark unverifiable execution inconclusive. Then simulate adapter failure in the harness and test WASM recovery.
3. Record asset bytes, initialization, first embedding, document embedding throughput, first and warm query latency, scoring, memory deltas and errors. Use three fresh starts and 30 warm queries per backend, record p50/p95 and individual cold samples. Measure visible extension latency separately later.
4. Repeat offline with a fresh fixture. Monitor worker and page requests, including blocked attempts. Test a deliberately missing asset path. Require a local error without remote retries. Stop on unexpected outbound traffic. Retain redacted evidence only.

**Proposed pass criteria.** Each verified backend produces finite 384-dimensional normalized vectors and ranks the labeled English passage first. Compare paired vector cosine and ranking disagreements, investigate any changed top hit. Require successful offline execution, verified WASM recovery and zero unauthorized transmissions. Report unsupported WebGPU separately. WASM-only success does not validate WebGPU. Treat incomplete network evidence as inconclusive. Review measurements with Sarah before setting performance limits or proceeding to MiniLM. No production selection follows from this smoke test.
