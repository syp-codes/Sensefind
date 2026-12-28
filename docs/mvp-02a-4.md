# MVP-02A-4 · Ephemeral local index

2026-12-27 · Sarah Park granted an engineering pass within the documented test scope. See ADR-007. Chrome 159.0.8154.113 headless on the Windows development machine.

## Reproduce

Run from the repository root using the existing pinned EXP-01 files. The preparation script checks their sizes and digests. Both ignored development packages use the existing local runtime CSP with the same three permissions. The missing control omits ONNX weights. The normal extension panel has no Semantic entry point.

```powershell
node scripts/prepare-index.mjs
node tests/chrome.mjs --index auto
node tests/chrome.mjs --index wasm
node tests/chrome.mjs --index missing
node tests/chrome.mjs --index failure
node tests/chrome.mjs --index fallback
```

## Contract

The test invokes createSession().search(query,k) from the native panel. The active HTML frame captures visible text once with original offsets. A separate port retains the revision snapshot. The dedicated worker uses the optimized zero-overlap chunker without redistribution. It verifies passage token counts and rejects overlong queries before embedding. Local multilingual E5-small FP32 receives `passage: ` and `query: ` inputs, mean pooling and L2 normalization. Every output must have 384 finite components and unit norm within 0.001.

One contiguous FP32 array holds the index. An exhaustive dot product of normalized vectors yields cosine scores. Ties use ascending chunk ordinal. Integer K ranges from 1 through 10. No rejection threshold. The frame verifies every returned span against the original Range before delivery. Repeated sequential queries embed only the query. Mutation, tab navigation, port loss, cancellation, supersession or panel disposal can end the session. Termination drops the model and index together. WebGPU backend errors trigger one fresh WASM worker and a rebuild. Missing assets fail locally. A 120-second request timeout also closes the session.

## Measurements

The fixed fixture has 12 short inline paragraphs and 12 chunks. Each row is one completed Chrome trial. Times are milliseconds. Cold runs include worker startup, capture, messaging, indexing, query and source validation through panel API resolution. Excludes browser startup and paint. Document time includes token rechecks. Warm P50/P95 cover ten labeled queries at K=5 and ten repetitions of one query at K=1–10. OS file caches were uncontrolled.

| Mode | Init | Extract | Chunk | Document | First query + rank | Cold | Warm P50 / P95 | Chrome MiB baseline to sampled peak |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| WebGPU | 5218.7 | 0.7 | 16.7 | 3892.1 | 28.9 | 9206 | 26.95 / 36.4 | 852 to 4467 |
| WASM first | 5418.7 | 0.4 | 7.4 | 830.4 | 57 | 6506.1 | 49.5 / 54.5 | 860 to 3004 |
| WASM extended final | 4210 | 0.4 | 9.6 | 791.1 | 54.3 | 5120 | 49.05 / 58.4 | 846 to 3028 |
| Injected GPU failure then WASM | 4207.2 | 0.6 | 6.5 | 842.6 | 53.6 | 5316 | 49.6 / 55.2 | 853 to 3012 |

Vector bytes were exactly 18,432 (1,536 per chunk). Metadata, text copies, model weights and runtime buffers are additional. Windows tasklist sampled aggregate Chrome working sets approximately every 400 ms, with 34, 28, 25 and 26 samples respectively. Shared pages may double count. Transient peaks and dedicated GPU memory are not captured reliably. WebGPU is the requested execution provider. This phase did not instrument individual GPU operators.

## Acceptance and limitations

- SF-02 smoke only. Two queries each for English, Korean, mixed language, Korean to English and English to Korean. One manually assigned synthetic target per query. All ten ranked first on both backends and after fallback. Hit Rate@5 = 1.0 and MRR@5 = 1.0. Distinct topics, no negatives without an answer, no held-out or student evaluation. No retrieval quality or backend superiority claim.
- SF-04 and SF-05. All K values returned consistent prefixes of descending Top-10. Invalid K and an overlong query were rejected. Verified reuse, original inline text, heading metadata, a split 509-word paragraph, zero-overlap offsets, changed revision after rebuild, mid-build cancellation and mid-request mutation. Worker count returned to zero. Termination does not guarantee immediate OS memory reclamation.
- SF-01. Existing Chrome acceptance groups passed. Exact ran before worker creation, during WASM startup and after failure. One 40-paragraph panel measurement from submit to count mutation took 8.3 ms idle and 6.6 ms during startup. An earlier host-side timing was 415.4 ms with synchronous memory polling and CDP overhead. These methods are not comparable. An intermediate assertion expected one match after switching to 40 duplicates and was corrected to the five displayed results.
- Real missing model returned missing asset. Injected failures at the worker boundary covered both backend failure and successful WASM retry. No physical GPU fault was induced. Worker requests were restricted to local assets. Browser checks observed no external HTTP(S) traffic in monitored interactions. Synthetic fixtures used loopback. This is not a device-wide traffic audit.
- Full sorting, serial inference, duplicate text across contexts and model reloads on conservative invalidation limit scale. CSS-only visibility changes and hidden inline Range serialization retain the 02A-2 limitations. Large-page responsiveness and mixed concurrent workloads need further measurement.

## Final regression review

Chrome 159 passed Exact timing, chunk comparison, WebGPU, WASM, fallback, missing weights, injected dual failure, runtime cancellation and the missing-runtime control. The first WASM run timed out waiting for the embedding phase during the cancellation test. Package regeneration overlapped the run. A standalone rerun with stable files passed cancellation, rebuild, stale rejection and zero live workers. The timeout cause remains unconfirmed. Finish packaging before starting tests.

The repeat chunk comparison measured 2,939.85 ms baseline and 1,036.25 ms optimized P50 on the same fixture, with 239 and 38 tokenizer calls respectively. All ten synthetic targets again ranked first on both backends. These checks supplement the original measurements above.

## Remaining risks and proposed checks

This milestone ended with the scoped engineering pass. Sarah subsequently authorized [02A-4B benchmarking](mvp-02a-4b.md) only. Production rollout remains open.

1. Before choosing a backend, compare cold starts, repeated queries, memory pressure and cancellation on longer documents and additional devices. Report per-device distributions. Keep Exact available throughout.
2. Check source navigation on dynamic pages, including visibility changes and hidden inline elements. Measure unnecessary rebuilds and reject unverified spans.
3. Evaluate human-labeled evidence from bilingual documents with similar passages and unanswered questions. Keep thresholds and relevance presets disabled until independently validated.
4. Before distribution, review local asset licensing, CSP, offline installation and network behavior. The repository contains test code and aggregate evidence. The model and runtime must be provisioned separately.
