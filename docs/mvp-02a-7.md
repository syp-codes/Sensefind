# MVP-02A-7 · Multilingual Semantic retrieval baseline

2026-12-31 · Development evaluation of `e1ffa659e82597dea4c778f500e7902bd4a5ce84`. SF-02 retrieval and SF-04/05 result and source checks. No production change. Product Owner review pending.

## What a reader could find

Of 48 answerable prompts, 34 returned relevant evidence first, 44 within three and 45 within five. Direct answers appeared first for 29 and within five for 42. Three prompts reached supporting context without the answer. Three lost their only answer before ranking. **All 24 unanswerable prompts returned five passages.** The system has no rejection step.

## Development corpus and judgments

Four new short research briefs were authored from public institutional material reviewed on December 31. Sources below identify the factual basis. We used institutional summaries and report excerpts, with no full-paper review or redistribution of original pages. The HTML, paraphrases, Korean adaptations and questions are purpose-built test data. Each question concerns only its assigned brief, even if a linked publication gives more information.

| ID | Language | Source and topic | Visible / indexed |
| --- | --- | --- | --- |
| orbit | English | [NASA JPL study summary](https://www.jpl.nasa.gov/news/nasa-study-asteroids-orbit-shape-changed-after-dart-impact/) on measuring orbital changes after DART | 11 / 10 |
| valley | Korean | [Sneed, Brandt and Solt, USGS report](https://pubs.usgs.gov/publication/sir20185144) on land subsidence near the California Aqueduct | 11 / 10 |
| clock | English | [NIST research summary](https://www.nist.gov/news-events/news/2022/02/jila-atomic-clocks-measure-einsteins-general-relativity-millimeter-scale) on height differences in atomic clock comparisons | 12 / 10 |
| ozone | Korean | [NASA seasonal update](https://science.nasa.gov/svs/2023-ozone-hole-update/) and [Earth Observatory instrument account](https://science.nasa.gov/earth/earth-observatory/modest-ozone-hole-in-2023-152023/) on Antarctic ozone | 11 / 10 |

The [dataset](../tests/relevance-data.mjs) contains 24 intents, four answerable and two unanswerable per page. Each has an English, Korean and deliberately code-switched version. Mixed prompts combine English technical phrases with Korean grammar. They were written for this study and do not represent observed user phrasing. The mixed and translated versions share evidence IDs. There are 72 prompts, with only 16 distinct positive and eight distinct negative intents.

Before retrieval we assigned direct (2), supporting (1) or irrelevant (0) to every visible unit per intent. The direct and support lists are explicit. Their complement is grade zero. Each paragraph or heading is a separate canonical unit spanning its complete original text. A direct passage supplies the requested fact in the document's context. A heading, prior measurement or comparator can support interpretation without answering. There are no interchangeable duplicate answers. The header, navigation and footer are within scope. The clock credit in a page footer is a deliberate stress case.

The dataset SHA-256 over UTF-8 `JSON.stringify(pages)` was fixed before the first search as `bc07ae1c23017b6b84a3ddc88ed923a9d8b9cea45398ba46691a54488f8fee4e`. A single AI author created the briefs, prompts and labels. Judgments are exhaustive for these fixtures but lack independent human review, minimal subspans and agreement estimates. They do not cover the original long publications. No held-out inputs, parameter fitting or threshold sweeps were used.

## Procedure

Windows, Chrome 159.0.8154.113 headless, unpacked local MV3 package. The [audit](../tests/relevance-audit.mjs) populates the loopback page with inert text and drives the native panel's existing search function. Each page starts a fresh Semantic worker. The verified local [asset manifest](../experiments/e5/assets.mjs) pins multilingual E5-small FP32 and Transformers.js 3.7.2. WebGPU batch eight ran throughout. The filter, paragraph boundaries, zero overlap, query and passage prefixes, normalization, cosine ranking and source verification follow [ADR-012](architecture.md#adr-012--screen-semantic-passages-before-indexing). No fallback was needed.

For each document we timed the first English query from an empty session, then all 18 queries at K=5 with index reuse. An untimed K=10 pass observed all ten indexed units for every query. Checks required the same five leading IDs, the expected document text and UTF-16 interval, ordered finite scores, unique IDs and a stable candidate set. The first result of the last audit query was selected on each page and its highlight verified. The [primary log](../experiments/mvp02a/relevance-v1.jsonl) stores IDs, scores and durations. The repeat in a fresh Chrome profile reproduced every rank and all 720 scores at eight decimal places.

## Quality

Following the [evaluation plan](evaluation-plan.md), grades 1 and 2 count for binary metrics. Each answerable query has equal weight. Precision uses five slots, recall uses all distinct positive IDs before filtering, MRR uses the first credited rank through five, and nDCG uses gain 2^grade − 1 with log2(rank + 1) discount. Ideal order uses all source judgments. The 24 zero-ideal cases only enter false-return and score diagnostics. Direct@5 counts queries reaching grade 2. Cross-language is a subset of English and Korean prompts.

| Query slice | n | Hit@1 | Hit@3 | Hit@5 | P@5 | Recall@5 | MRR@5 | nDCG@5 | Direct@5 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 48 | .7083 | .9167 | .9375 | .3125 | .8264 | .7993 | .7562 | .8750 |
| English | 16 | .7500 | .9375 | .9375 | .3125 | .8333 | .8229 | .7631 | .8750 |
| Korean | 16 | .6875 | .9375 | .9375 | .3000 | .8021 | .8021 | .7546 | .8750 |
| Mixed | 16 | .6875 | .8750 | .9375 | .3250 | .8438 | .7729 | .7509 | .8750 |
| Cross-language | 16 | .6250 | .9375 | .9375 | .3000 | .8125 | .7604 | .7272 | .8750 |
| EN → EN | 8 | .7500 | .8750 | .8750 | .3000 | .7917 | .7917 | .6994 | .7500 |
| KO → EN | 8 | .5000 | .8750 | .8750 | .2750 | .7500 | .6667 | .6277 | .7500 |
| EN → KO | 8 | .7500 | 1 | 1 | .3250 | .8750 | .8542 | .8268 | 1 |
| KO → KO | 8 | .8750 | 1 | 1 | .3250 | .8542 | .9375 | .8815 | 1 |
| Mixed → EN | 8 | .5000 | .8750 | .8750 | .3000 | .7917 | .6458 | .6147 | .7500 |
| Mixed → KO | 8 | .8750 | .8750 | 1 | .3500 | .8958 | .9000 | .8872 | 1 |

There were 75 credited ranks in 240 slots. Only 93 positive query–passage pairs existed before filtering, with 90 reachable. Even perfect ranking of the retained units would cap P@5 at .3750. Macro recall differs from the pooled 75/93. Every query language had eight false returns in eight negative cases. Each page offered ten candidates for five slots, which makes random coverage easier than on long pages.

## Cosine distributions

Each cell gives empirical P05 / median / P95. Tails use nearest rank and even medians average the middle two. Each language has 30 indexed positives, 130 grade-zero scores from answerable prompts and 80 scores from absent-answer prompts. Three excluded positive pairs have no score. These values are similarities, not calibrated probabilities.

| Query | Relevant | Irrelevant on answerable | All unanswerable | Top score on unanswerable (8) |
| --- | --- | --- | --- | --- |
| English | .6881 / .7520 / .8550 | .6775 / .7352 / .8054 | .6724 / .7289 / .7995 | .7252 / .7514 / .8209 |
| Korean | .7214 / .7838 / .8756 | .6665 / .7494 / .8008 | .6684 / .7441 / .8182 | .7103 / .7853 / .8464 |
| Mixed | .7448 / .7884 / .8493 | .7012 / .7627 / .8078 | .7096 / .7492 / .7999 | .7481 / .7769 / .8123 |

## Failure analysis

- **Language mismatch.** On English pages, first-rank hits fell from 6/8 in English to 4/8 in Korean and 4/8 in mixed phrasing. On Korean pages the corresponding counts were 6/8, 7/8 and 7/8. Across all paired intents, switching from English to Korean gained two first-rank hits and lost three. Mixed gained one and lost two. Topic and language effects cannot be separated with two pages per source language.
- **Short results.** A heading ranked first in 14/48 positive searches. Twelve of those headings received zero. All three ozone peak-date variants put the title first. The dated passage ranked 2, 2 and 5. A blanket short-text rule could also remove the answer.
- **Missing context.** In clock intent 2, the one-millimeter answer uses a pronoun. Its ranks were 9, 10 and 10. All three searches earned supporting credit. English returned the historical comparison first. Korean and mixed returned a section title. The displayed heading and preceding sentence are absent from the embedded passage. Whether adding them helps requires a controlled comparison.
- **Filter loss.** Four navigation units and one institutional credit were absent. The credit was the sole direct answer for clock intent 4 in three languages. This accounts for all three Hit@5 misses. One intentionally difficult layout cannot estimate real-world filter loss.
- **Weak separation.** Among 45 answerable prompts with indexed evidence, best relevant minus best irrelevant cosine had P05 / median / P95 of −.0269 / .0229 / .0873. The overlap across grades and negative prompts makes a cutoff risky. The different corpus and grading prevent direct comparison with [EXP-03A](exp-03a.md).

## Latency in milliseconds

Timing covers panel search entry through result DOM population and source check. It excludes browser launch, toolbar activation, typing, paint and user navigation. Cold means a fresh worker and index, with the same browser process across pages. Shared driver and OS caches can persist. Warm includes the repeated first query. Each run used 72 warm submissions.

| Run | Orbit cold | Valley cold | Clock cold | Ozone cold | Warm P50 | Warm P95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Primary | 8745.7 | 5686.3 | 5092.8 | 5249.3 | 30.40 | 46.3 |
| Repeat | 8408.4 | 5443.5 | 5416.1 | 5536.7 | 31.05 | 46.1 |

## Regression checks

Chrome passed `node tests/chrome.mjs` with each of `--content synthetic`, `--tabs`, `--timing`, `--panel gpu`, `--panel fallback` and `--stability dynamic`. Checks included Exact K=1–10, mixed-language retrieval, filtered and retained passages, keyboard selection, source highlighting, stale edits, session restoration and restricted tabs. Exact miss and hit P50/P95 were 29.0/45.1 and 36.1/47.1 ms on the separate 1,000-paragraph fixture. The fallback check exercised WASM on that panel test's small fixture. The multilingual evaluation ran on WebGPU only.

The report checks scoring against fixed arithmetic examples. A second calculation using the rank of each labeled ID reproduced the aggregate metrics. The local fixture blocked external resources. Monitored page and panel interactions produced no off-origin HTTP(S) requests. This was not a device-wide traffic audit.

## Reproduction

Use the existing verified local package assets. The archived report runs with Node alone. A repeat writes to ignored `dist/`. The initial recording used `--relevance --record` with exclusive creation to protect the baseline.

```powershell
node tests/relevance-report.mjs
node scripts/prepare-index.mjs
node tests/chrome.mjs --relevance
node tests/relevance-report.mjs dist/relevance-repeat.jsonl
```

## Proposed next experiment

Subject to Sarah's approval, compare unchanged passage-only embeddings against a heading plus passage variant on new independently judged pages. Keep candidate IDs, display text, model, K and ranking fixed. Measure direct Hit@1 and @5, irrelevant headings first, latency and per-language losses. Include long documents and short answers. Audit wrongly excluded credits separately because ranking cannot recover missing candidates. Define a false-return budget with Sarah before a separate no-answer experiment. No release decision follows from this baseline.
