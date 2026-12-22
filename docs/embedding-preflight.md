# Local embedding experiment approval request

2026-12-22 · Documentation only · No installation, acquisition or execution approved

## Decision and boundary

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
