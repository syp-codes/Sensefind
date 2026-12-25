# EXP-02B · Retrieval, scalability and reliability

## Executive summary

All 36 paired performance conditions completed on win01. At 1,000 passages WebGPU embedded the corpus 4.66 times as fast as WASM but had a higher observed memory peak. Semantic and Hybrid each found at least one relevant passage for 52 of 60 held-out positives at five. Both returned something on every negative before rejection. Development thresholds suppressed Korean results disproportionately. Keep backend, fusion and user presets open.

### Measurements

Times below are medians in seconds except warm P95 in ms. Each paired cell is WebGPU / WASM. Token totals include prefixes and special tokens. Both backends used the development corpus for timing.

| Passages | Dev / test tokens | Embed | Through first hit list | Warm P95 | Max sampled MiB |
|---:|---:|---:|---:|---:|---:|
| 10 | 186 / 191 | 0.87 / 0.69 | 6.10 / 8.14 | 19.4 / 31.9 | 4754 / 3456 |
| 50 | 1091 / 1082 | 1.01 / 1.64 | 3.94 / 4.15 | 18.0 / 22.9 | 4164 / 3033 |
| 100 | 3573 / 3621 | 1.80 / 4.64 | 5.01 / 7.15 | 13.7 / 24.4 | 4128 / 3068 |
| 250 | 10977 / 11243 | 3.56 / 13.66 | 6.40 / 16.19 | 13.6 / 23.1 | 3740 / 2942 |
| 500 | 23336 / 23952 | 6.66 / 28.51 | 9.94 / 31.43 | 17.0 / 23.5 | 4055 / 3060 |
| 1000 | 47916 / 49217 | 12.46 / 58.05 | 15.32 / 60.76 | 18.7 / 27.3 | 5041 / 3642 |

At 1,000 passages median initialization was 2.89 / 2.54 s and warm P50 was 14.9 / 20.7 ms. Worst warm observations across sizes were 281.2 / 74.5 ms, both at 10. The first pair included startup costs. Development passage lengths were 12–86 tokens and test lengths 13–85. Query totals were 940 and 915 respectively (8–20 and 8–19). The separate single WASM quality passes encoded 1,000 passages in 58.36 and 80.13 s. They are outside the timing pairs.

### Held-out retrieval at 1,000 passages

Raw ranking metrics at five. Last two columns show filtered Hit and false-return rate on the same 60 positives and 15 negatives.

| Mode | Precision | Recall | Hit | MRR | nDCG | FRR | Filtered Hit | Filtered FRR |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Literal | .013 | .067 | .067 | .067 | .067 | 0 | .067 | 0 |
| BM25 | .140 | .608 | .617 | .576 | .582 | .667 | .600 | .467 |
| Semantic | .193 | .850 | .867 | .786 | .793 | 1 | .467 | .133 |
| Hybrid | .193 | .850 | .867 | .803 | .807 | 1 | .533 | .533 |

Literal matched all four standalone English identifier queries. Full natural-language queries handicap substring search. Live Ctrl+F behavior remains untested. Raw Hybrid Hit@5 by type was 12/12 identifiers, 13/15 numeric, 12/15 paraphrase, 7/9 ambiguous and 8/9 multi-evidence. Multi-evidence recall was .778. At 50, 100, 250, 500 and 1,000 passages, Hybrid found 59, 57, 53, 52 and 52 of the same 60 positives.

| Query language | Semantic hits raw → filtered | Hybrid hits raw → filtered |
|---|---:|---:|
| English | 18 → 16 | 17 → 14 |
| Korean | 16 → 3 | 16 → 3 |
| Mixed | 18 → 9 | 19 → 15 |

Each row has 20 positives. The frozen Hybrid cutoff .032522 exceeds the maximum single-list contribution 1/61. It necessarily rejects a dense-only hit. A shared cosine cutoff also missed many Korean positives. A small raw nDCG lead cannot settle SF-07. Neither filtered configuration meets a demonstrated user need for reliable cross-language search.

### Reliability, privacy and remaining decisions

No unexpected timeouts or failures in 18 timed workers per backend. GPU submissions appeared in every WebGPU query block and none in WASM. All 540 paired warm top IDs matched, with no change on 216 within-worker repeat comparisons. Injected worker error and missing tokenizer failed visibly in captured diagnostics. A new worker recovered and simulated adapter absence selected WASM with the expected first hit. No live device-loss test. The host's initial device-label collision was corrected in the normalized file. A Node tokenizer tensor call failed during analysis. Direct encode reproduced the browser totals.

The inference fetch guard recorded zero rejections. In a [separate WASM probe](../experiments/e5/b-offline-1798125083781.jsonl), a worker with connections denied loaded five in-memory assets, requested zero unknown assets and produced a 384-vector of norm 0.9999997. Local script imports still used loopback. No off-device content transport was implemented. No independent packet capture, disconnected browser restart or full extension audit. Privacy remains unverified.

Ask Sarah to prioritize fresh bilingual human judgments and matched hard negatives before recalibrating rejection. Compare progressive indexing with immediate Exact availability, investigate memory on lower-RAM hardware, then validate MV3 offline behavior and device loss. Require separate approval for new devices, models, dependencies or architecture. Retire these evaluation intents to regression tests.

### Evidence files

[Per-condition timings](../experiments/e5/b-performance.csv) · [Summary](../experiments/e5/b-summary.csv) · [All quality slices](../experiments/e5/b-quality.csv) · [Raw timing capture](../experiments/e5/b-perf-1798124285948.jsonl) · [Normalized timings](../experiments/e5/b-win01-perf.jsonl) · [Development](../experiments/e5/b-dev-1798124850995.jsonl) · [Held-out](../experiments/e5/b-test-1798124926298.jsonl)

## Study design

Local experiment on December 24–25, 2026 (Korea). Baseline commit 0f8ebf6. Relates to SF-01, SF-02, SF-04 and SF-07. SF-06 receives an exploratory abstention test only. No UI, DOM navigation or production decision.

**Machine win01.** Windows 10.0.26300, Intel Core Ultra 5 338H, 16,542,179,328 bytes RAM, Intel Arc B370 driver 32.0.101.8622, Chrome 159.0.8154.113, Node 26.15.1. CPU and RAM come from Node, GPU and driver from Windows display registry metadata. Actual adapter identity, power mode and concurrent workload were not controlled. One physical computer. See [cross-device instructions](cross-device-testing.md).

The existing [inventory](../experiments/e5/assets.mjs) verifies intfloat/multilingual-e5-small revision 614241f622f53c4eeff9890bdc4f31cfecc418b3 and the Transformers.js 3.7.2 browser bundle with its matching JSEP runtime. Offline-provisioned FP32, normalized mean pooling, E5 prefixes, batch one, single WASM thread. No new packages or weights.

### Data and controls

[Generator](../experiments/e5/b-data.js) defines two deterministic English corpora with independent intent families. One-based passage IDs are scoped to split. The six rotating topics are academic research, university policy, product help, technical documentation, business and hiring. Gold rows precede one near-miss per intent and seeded template combinations. Only explicit sufficient spans earn credit. Multi-fact queries require two distinct IDs for full recall. Distractors share numbers or vocabulary but address different entities, dates or conditions.

Each split has 20 answerable intents written in English, Korean and mixed Korean-English, plus five negatives per language. Across splits this gives 120 positive and 30 negative query instances. Translations and variants share labels. They are correlated, synthetic and awaiting bilingual human review. Some absent probes and short ambiguous queries may admit other interpretations. No independent custodian. Developers authored both sets before scoring and ran structure checks on both. Held-out rankings were reserved for the frozen policy.

Nested sizes are 10, 50, 100, 250, 500 and 1,000 passages. Include only queries with all required IDs in scope and all 15 negatives. At 10 this yields 24 positive instances in development and 27 in test. At larger sizes each split has 60 positives. Comparing 10 with 50 changes the task mix as well as introducing near-misses. Newer passages are mostly generated from a limited grammar. Passage order favors early IDs on ties. Every measurement here concerns passage retrieval, not occurrences or source navigation.

### Quality protocol

The [rankers](../experiments/e5/b-rank.js) use case-sensitive whole-query substring matches in source order, BM25 (k1 1.2, b 0.75, unique lowercased Unicode word terms retaining hyphens and underscores, no stemming or Korean segmentation), exhaustive E5 cosine, and equal-weight RRF with offset 60. BM25 excludes zero scores. Fusion uses the full positive lexical list and all dense ranks. Ties prefer lower IDs. No reranking. Quality uses WASM once per split and reuses passage and query vectors for all prefixes. IDF and ranks are recomputed per size. Performance rows time fresh index creation independently.

Report raw and filtered lists. On development only choose one global threshold per mode maximizing the sum of positive Hit@5 and negative correct rejection rates, pooling all sizes and breaking ties toward the lower threshold. Candidates include observed top-ten scores, accept-all and reject-all. Exact retains every match. Apply inclusive cutoffs to individual results. Scores are not probabilities. The [freeze](../experiments/e5/b-freeze.json) precedes held-out inference. Repeated prefixes overweight the same negatives. These cutoffs do not define user presets.

At K=1/3/5/10, average binary passage relevance per positive query. Precision divides hits by K even on short lists. Recall divides distinct gold hits by all required IDs. Hit counts any success. MRR uses reciprocal first relevant rank through K, zero for a miss. nDCG divides discounted binary gain by the ideal ordering of up to K gold IDs. FRR is the fraction of negative queries with any result. Blank metrics indicate empty denominators. All slices include counts. Compare latency and accuracy independently.

### Performance and reliability protocol

Three fresh workers per size and backend within one isolated headless Chrome session. Alternate the first backend by size and repetition, small sizes first. Initialization includes import and model loading. Documents include first inference. Preparation ends after the first search. Each warm sample includes inference, full scoring and sorting. Use 30 searches cycling the same 24 development queries valid at 10 passages. Repeated queries expose ranking changes. Cold here means a new worker with potentially warm OS and browser caches. No browser restart per trial.

Report medians of three worker measurements, including per-worker nearest-rank P50 and P95, and the worst warm observation. Memory is sampled about every 700 ms as summed working sets of newly observed Chrome PIDs. Shared pages, other Chrome processes, retention and missed spikes limit interpretation. No isolated VRAM estimate. The original performance capture stored provider names over some machine IDs. A derived copy restores win01 and records backend separately. The crash injection was changed to a synchronous timer throw before the probe ran to ensure the worker error event reached its parent.
