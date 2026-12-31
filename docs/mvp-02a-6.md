# MVP-02A-6 · Semantic content filtering

2026-12-31 · Chrome engineering checks passed within the scope below. Product Owner review pending. Base revision `88ed4a8`. See [ADR-012](architecture.md#adr-012--screen-semantic-passages-before-indexing).

## Question and scope

Can a reader skip site controls without losing a short research finding? The previous Semantic path indexed all visible paragraphs. A login link could outrank an explanation. The new path checks whole paragraphs before chunking and preserves source order, original IDs and UTF-16 offsets. Exact continues to search controls. E5-small FP32, prefixes, zero overlap, WebGPU batch eight, serial WASM fallback and cosine ranking are unchanged. No minimum length, score threshold or no-answer policy.

Navigation, toolbars, menu items, site-level headers and footers, and marked controls are candidates for removal. Some rules combine markup with English or Korean labels, including linked authentication actions, edit requests in layout tables and stand-alone links under resource headings. Ordinary prose containing a link survives intact. Short cells, lists, citations, section headings and research notes remain eligible. These heuristics can still lose useful resource links or retain unlabeled interface text.

## Paired development check

Windows, headless Chrome 159.0.8154.113, 1280 × 900 replay viewport. Each fresh profile ran both conditions sequentially with separate workers. The baseline sent the full source capture to the unchanged worker. The filtered arm used the extension session and actual document port. Both reused their index across four queries. Reversed execution reproduced the same Top-5 source order within each condition.

The synthetic fixture is [content.html](../tests/content.html). The offline article is [Information retrieval, revision 1387555692](https://en.wikipedia.org/w/index.php?title=Information_retrieval&oldid=1387555692), Wikipedia contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), from the December 28 test cache. Replay verified decompressed SHA-256 digests before use.

- HTML `a6a3dd479d1b1c64c5c846c81e25be6db5153e889a40df04a8e8615705e5466e`
- Cached stylesheet `e844db6abe44cde79be91eb52987bb7bc5031c49c2e7b076b23eddf64267f922`

The test removes link elements, inlines one cached stylesheet, disables transitions and animations and blocks scripts and external resources through CSP. The live page can differ. No public article, cache files, runtime or model binaries are committed.

### Queries and relevance

| Key | Query |
| --- | --- |
| Mixed | Precision과 Recall의 차이 |
| Korean | 검색 결과의 정확도를 어떻게 평가해? |
| English | How is the effectiveness of a retrieval system evaluated? |
| Absent | CMU 대학원 등록금은 얼마인가요? |

The tuition wording is a representative paraphrase because the original wording was unavailable. Numbers below are zero-based paragraph positions in full extraction order. **D** marks a targeted answer passage, **C** a contextual mention and **X** a candidate removed by the filter. Unmarked ranks receive no target credit. The evaluation paragraph names the two metrics without explaining their difference. On the synthetic fixture, the definitions and both evaluation descriptions count for the general evaluation questions. Only the definitions count for the contrast.

| Source | Query | Before, ranks 1–5 | After, ranks 1–5 | D count before → after |
| --- | --- | --- | --- | --- |
| Article | Mixed | 5X 35X 8X 349X 203 | 203 62 77 48 153C | 0 → 0 |
| Article | Korean | 84 340X 75 76 324 | 84 75 76 324 94 | 0 → 0 |
| Article | English | 153D 314 221 43 137 | 153D 314 221 43 137 | 1 → 1 |
| Article | Absent | 5X 8X 4X 348X 41X | 203 75 298 111 197 | 0 → 0 |
| Synthetic | Mixed | 18D 5X 12X 20 19 | 18D 20 19 29 31 | 1 → 1 |
| Synthetic | Korean | 19D 7X 11X 4X 10X | 19D 20D 18D 0 29 | 1 → 3 |
| Synthetic | English | 20D 0 4X 18D 11X | 20D 0 18D 19D 26 | 2 → 3 |
| Synthetic | Absent | 10X 36 9X 21 15X | 36 21 30 31 19 | 0 → 0 |

The mixed query reproduced “Log in” at rank one. Removing it left a historical passage first. The Korean query lost a resource link at rank two but still returned short topic labels ahead of the evaluation paragraph. Both pages returned five irrelevant results on the tuition task in both conditions. **No-answer detection remains unresolved.**

These are targeted span checks on two exposed development fixtures. The article informed rule refinement. There was no independent bilingual grading, exhaustive judgment of alternative answers or held-out evaluation. No general retrieval improvement follows from these observations.

### Indexing latency

Article 365 → 277 paragraphs (88 excluded). Synthetic 39 → 22 (17 excluded). Each paragraph fit one chunk here. Times in milliseconds from one run per order include extraction, chunking and document embedding. Index build is chunking plus embedding. Model startup, query and display are excluded. Raw extraction was captured before either arm in both orders.

| Fixture | Order | Arm | Extract | Chunk | Embed | Index build |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Article | Raw first | Raw | 27.6 | 289.8 | 4153.2 | 4443.0 |
| Article | Raw first | Filtered | 35.7 | 221.0 | 2258.6 | 2479.6 |
| Article | Filtered first | Filtered | 25.7 | 308.8 | 5123.1 | 5431.9 |
| Article | Filtered first | Raw | 24.6 | 241.8 | 2847.6 | 3089.4 |
| Synthetic | Raw first | Raw | 1.0 | 17.2 | 3502.7 | 3519.9 |
| Synthetic | Raw first | Filtered | 1.5 | 11.5 | 631.2 | 642.7 |
| Synthetic | Filtered first | Filtered | 1.4 | 5.8 | 2797.0 | 2802.8 |
| Synthetic | Filtered first | Raw | 0.9 | 7.6 | 652.2 | 659.8 |

The first arm was slower in all pairs. The order effect prevents a speedup claim.

## Failures investigated and regression coverage

- SF-02/05. Initial replay found hidden text between visible citation nodes. Nine retained article passages needed multiple ranges. The final check compared every retained original span with the complete capture. Visible ranges must concatenate to the quoted text. A synthetic hidden insertion in a linked dataset name passed actual selection and highlighting.
- SF-02/05. A responsive layout shifted source positions between captures. Fixing the test viewport and suppressing replay animation made the comparison repeatable. Both orders validated every returned ID and quote against the original source. The first filtered hit was selected for each query.
- SF-02. The initial filter retained an editorial request and a resource link. Narrowing the layout-table rule to the paragraph containing the request preserved an unrelated cell. Negative checks covered n=42, F1, 0.91, citations, Korean, emoji, links in prose, an accordion heading and plain “Log in” text. A navigation-only page produced zero Semantic candidates and one Exact hit.
- SF-01/04/05. Exact, K=1–10, Unicode, keyboard, repeated matches, stale anchors, dynamic navigation, tab restoration, worker release, restricted pages, WebGPU, forced WASM fallback, missing assets and simulated backend failures passed. Network checks covered monitored page and panel interactions only.
- SF-01. Standalone Exact miss/hit P50 was 29.2/39.0 ms, slower than December 29. On the same 1,000-paragraph fixture, interleaved control A (88ed4a8) and candidate B passed in A/B/B/A order. Miss P50/P95 in ms was 29.8/43.5, 30.4/42.9, 29.0/36.4, 29.8/41.7. Hit P50/P95 was 37.5/44.2, 39.8/45.6, 38.1/44.5, 37.8/45.6. Each process used three warmups and 30 samples per query. Candidate hit medians were slightly higher. Two runs per version cannot establish parity or a sustained regression.

## Reproduction

Use existing local assets and the installed Chrome. For optional cached runs, set `SENSEFIND_REPLAY` to the prior isolated test cache directory containing the pinned compressed entries. Skip replay when unavailable. No network retrieval is required.

```powershell
node scripts/prepare-index.mjs
node tests/chrome.mjs --content synthetic
node tests/chrome.mjs --content cached
node tests/chrome.mjs --content cached --reverse
node tests/chrome.mjs --content synthetic --reverse
node tests/chrome.mjs --tabs
node tests/chrome.mjs --timing
node tests/chrome.mjs --stability dynamic
node tests/chrome.mjs --panel gpu
node tests/chrome.mjs --panel fallback
node tests/chrome.mjs --panel missing
node tests/chrome.mjs --panel failure
node tests/chrome.mjs --timing --exact-control --02a52
node tests/chrome.mjs --timing --exact-control
node tests/chrome.mjs --timing --exact-control
node tests/chrome.mjs --timing --exact-control --02a52
```

For manual review, reload the local package, activate each tab explicitly and compare Exact and Semantic results on the same page. Check the two reported queries, select results, switch tabs and verify the restored highlight. Review lost linked evidence on additional research documents before expanding the policy.
