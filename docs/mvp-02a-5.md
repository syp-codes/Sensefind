# MVP-02A-5 · Experimental Semantic Search in the side panel

2026-12-28 · Experimental UI implemented. See ADR-009 and the [December 28 QA record](mvp-02a-5-1.md#open-product-owner-qa-findings). The 02A-5.1 conditional pass covers same-page navigation and highlighting only. Semantic quality remains open. No production release.

## Install and verify manually

1. On the development machine run `node scripts/prepare-index.mjs` once with the six existing EXP-01 assets. This verifies the local inventory and copies it into ignored packages. Finish packaging before testing. In Chrome Extensions, load the unpacked **dist/index-test** directory. Reload the extension after rebuilding. The raw **extension** directory supports Exact without assets. The index-missing directory is an error control.
2. Run `node tests/chrome.mjs --fixture` and open the printed loopback URL. Click the SenseFind toolbar action. Stop the fixture server with Ctrl+C when finished. Use public or synthetic HTML only.
3. Exact is selected. Search for `alpha trial`, toggle Match case, then restore the default. Verify four matches and distinct source locations with Enter. Set Max results to 3.
4. Select Semantic (Experimental). Check that the query and limit survive and Match case is hidden. Submit a query. Check reading, loading, passage preparation, indexing and searching states. Cancel and verify query focus. Retry and switch to Exact while loading. Exact should accept a search immediately.
5. Search by meaning again. Use Tab and Enter to navigate a result. Check the highlighted original passage, heading path when present, and visible focus. Change the query or result count on the same page. Confirm the reused-index status. Verify a tab change clears results and the old query. Edit a visible paragraph in DevTools and confirm stale results disappear.
6. With a screen reader, verify radio labels, live status, result order and the selected passage. Check at narrow widths and increased zoom. These assistive technology checks remain manual.

## Behavior

Explicit submission or a limit change with a nonempty query starts Semantic work. Mode selection alone does not. Search uses the local WebGPU batch-8 candidate and retries once on serial WASM for backend errors. It has no size-dependent switching. Missing assets and timeout fail visibly. Exact initializes independently. The original manifest and three permissions are unchanged. Only the local packaged build allows local asset reads and WASM compilation.

A completed index survives Semantic query edits and K changes. Editing during an unfinished request cancels it. Mode switches, cancellation, document invalidation and tab changes release the session. Top-K buttons render original visible text and heading paths as inert text. Clicking or pressing Enter revalidates the saved hit ID, document revision, URL, UTF-16 range and quoted text. The CSS highlight leaves the DOM unchanged. No similarity score, rejection threshold or relevance preset is displayed. Search may return unrelated passages for unanswered queries.

## Chrome integration evidence

Chrome 159.0.8154.113 headless on Windows, isolated profiles, synthetic loopback HTML. Run `node tests/chrome.mjs --panel MODE` separately for gpu, fallback, missing and failure. The fixture contains one heading and 13 paragraphs. The fallback test injects a GPU failure at the worker boundary and uses real WASM inference. The failure control injects both failures. Missing uses a package without ONNX weights.

| Final panel trial | First completed search ms | Reused median ms | Reused maximum ms | English evidence rank |
| --- | ---: | ---: | ---: | ---: |
| WebGPU batch 8 | 8464 | 38 | 592 | 2 |
| Forced fallback to WASM serial | 4663 | 40.5 | 88 | 2 |

Single trials include test harness overhead. GPU timing followed two interrupted loads. Warm samples cover ten K changes with one mixed-language query, measured by panel polling. The GPU trial had two slow samples of 592 and 262 ms. These measurements cannot select a production backend.

- SF-01 passed immediate Exact switching during initialization (55.4 ms harness time for the subsequent Exact search), keyboard cancellation with focus return, missing assets and dual-failure recovery. The separate 1,000-paragraph Exact timing regression returned P50/P95 of 27.2/45.3 ms for misses and 35.7/38.2 ms for hits.
- SF-02 and SF-04 passed experimental mode selection, heading labels, progress, query preservation, K values 1–10 and index reuse. WebGPU progress advanced 0, 8, 14. The mixed query ranked the Korean library evidence first at all ten limits. An initial rank-one assertion failed on the English question. The evidence ranked second on both backends. The revised test records rank and verifies navigation within the top five. Ranking logic was unchanged.
- SF-05 passed Enter activation of the inline evidence, exact highlighted text, stale result removal after DOM edits and tab changes during loading. Existing Exact checks passed. No HTTP(S) requests or uncaught errors were observed by the panel and page monitors during successful interactions. This was not a device-wide traffic audit.
- `node tests/chrome.mjs --index wasm` passed the 02A-4 regression including split passages, stale work and worker termination. After `node scripts/prepare-scale.mjs`, `node tests/chrome.mjs --scale 12 webgpu 8` passed all 25 anchor checks. The scale harness now exercises the integrated batch code. The historical scale matrix was not repeated.

Long passages can require substantial scrolling. Heading text is eligible for ranking. CSS-only changes and hidden inline content retain the source mapping limitations documented in 02A-2. Large-document memory, physical device loss and real reader outcomes remain open.
