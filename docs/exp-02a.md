# EXP-02A · Document scaling benchmark

2026-12-24 · Local synthetic smoke test · Baseline commit 3ca929d

**Question.** Does changing passage count alter the relative cost of WebGPU and WASM for the same multilingual retrieval task? This is evidence for [SF-02](prd.md), limited to synthetic retrieval. No backend decision or product acceptance follows.

## Method

- Windows, headless Chrome 159.0.8154.113, Node 26.15.1. The [EXP-01 inventory](../experiments/e5/assets.mjs) verified all six files locally. Multilingual E5-small FP32, Transformers.js 3.7.2, single-thread WASM, batch one, prefixed input, mean pooling and normalized 384-dimensional vectors. Each query scores every vector by dot product and sorts for five hits.
- [Fixture generator](../experiments/e5/scale-fixture.js) creates nested HTML-like paragraphs with one-based IDs. Only extracted text is embedded. Ten fixed English and Korean answers, then English distractors combining 20 subjects and 12 contexts. At 10, other answers act as negatives. The increasing English share and repeated templates constrain generalization.
- E5 tokenizer counts include prefixes and special tokens. Passage totals for 10/50/100/250 were 242/1,233/2,469/6,172 (20–29 per paragraph). The 12 labeled queries span 13–18 tokens. Four English, four Korean and four mixed queries include shared evidence and cross-language lookups. Labels are predefined synthetic expectations.
- A starts with 10 and 50, then 100 and 250, WebGPU first within each pair. B reverses the entire order in another profile. One fresh worker per condition. Initialization includes runtime import, device setup and local pipeline loading. Document time includes the first inference. Warm time includes query embedding, scoring and sorting after one excluded first query. No extension UI, highlighting or navigation.
- Each row has one initialization, one document pass, 36 warm timings (three ordered cycles), and 12 first-cycle judgments. Nearest-rank P50/P95 use sorted positions 18/35. Repeats are correlated. Hit Rate@5 counts queries with the labeled ID in five results. MRR@5 averages reciprocal ranks with zero for a miss. One separate no-answer probe per row.
- Peak MiB samples summed Windows working sets of new Chrome processes roughly every 700 ms since the preceding report. This can include retained allocations, shared pages and unrelated new Chrome processes, and miss short spikes. It does not isolate model memory or GPU VRAM.

## Measurements

All times in milliseconds. G denotes WebGPU and W denotes WASM.

| Run | Passages | Device | Init | Documents | Warm P50 | Warm P95 | Peak MiB | Hit@5 | MRR@5 |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|
| A | 10 | G | 11928.2 | 3613.6 | 23.7 | 28.9 | 4509 | 1.000 | 1.000 |
| A | 10 | W | 7443.7 | 1040.5 | 45.0 | 58.5 | 3313 | 1.000 | 1.000 |
| A | 50 | G | 9140.9 | 1938.7 | 30.7 | 50.7 | 5209 | 1.000 | 1.000 |
| A | 50 | W | 7366.0 | 3821.5 | 45.8 | 53.3 | 4019 | 1.000 | 1.000 |
| A | 100 | G | 8684.3 | 4619.5 | 22.3 | 24.1 | 5116 | 1.000 | 1.000 |
| A | 100 | W | 3077.1 | 5789.0 | 45.7 | 55.0 | 3713 | 1.000 | 1.000 |
| A | 250 | G | 7492.7 | 7107.8 | 19.7 | 36.9 | 5026 | 1.000 | 0.944 |
| A | 250 | W | 5380.1 | 20309.9 | 48.3 | 59.0 | 3217 | 1.000 | 0.944 |
| B | 250 | W | 9547.2 | 16411.9 | 50.1 | 59.5 | 3393 | 1.000 | 0.944 |
| B | 250 | G | 8869.4 | 9106.2 | 23.1 | 95.9 | 4686 | 1.000 | 0.944 |
| B | 100 | W | 6633.6 | 7371.5 | 46.5 | 59.4 | 3403 | 1.000 | 1.000 |
| B | 100 | G | 8127.6 | 3321.7 | 21.9 | 26.2 | 4620 | 1.000 | 1.000 |
| B | 50 | W | 7125.9 | 3886.3 | 48.5 | 57.2 | 3239 | 1.000 | 1.000 |
| B | 50 | G | 7552.5 | 2245.8 | 22.1 | 30.0 | 4715 | 1.000 | 1.000 |
| B | 10 | W | 6938.8 | 862.9 | 49.8 | 58.8 | 3182 | 1.000 | 1.000 |
| B | 10 | G | 8492.0 | 667.4 | 21.8 | 42.7 | 4697 | 1.000 | 1.000 |

## Findings

- All 16 workers completed within 45 seconds each. No reported errors, timeouts or blocked worker fetches. The 576 warm samples cover 12 distinct questions. GPU queue submissions were observed on WebGPU and absent on WASM. Operator placement, physical acceleration and browser-wide network activity were not independently traced.
- For 50–250 passages WebGPU took less document time in both orders. At 250, WASM took 2.86 times as long in A and 1.80 times in B. At 10 the ordering flipped. Including initialization, WASM was faster at 10 in both runs. At 100, initialization plus embedding took 13.30 vs 8.87 seconds (G vs W) in A and 11.45 vs 14.01 in B. At 250, totals were 14.60 vs 25.69 and 17.98 vs 25.96 seconds.
- WebGPU had lower warm medians throughout and larger observed working sets. At 250 in B its P95 reached 95.9 ms versus 59.5 on WASM. The sample is too small for a stable tail estimate.
- SF-02 smoke outcome was 4/4 hits per language group in every row. Paired top-five lists agreed and repeated cycles had no changes. At 250 the English poster format query ranked registration (p214) and photography guidance (p114) ahead of PDF evidence (p4). English MRR fell to 0.833, Korean and mixed stayed at 1.000.
- The absent dental clinic phone query returned five irrelevant hits each time. Top IDs and approximate cosine by size were p8 (0.7511), p31 (0.7718), p76 (0.7775), p76 (0.7775). Ranking alone does not establish answerability. No threshold or probability interpretation was applied.

## Interpretation and recommendation

First-use compilation or caching could explain the 10-passage reversal. Neither mechanism was isolated. Two orderings on one machine cannot establish a crossover point, a monotonic scaling law or production performance. For a future decision, separate fresh-profile and reused-session measurements, randomize repeated trials, balance distractor languages and assess time to first usable result alongside tail latency and memory. Backend choice remains open for Sarah.

## Reproduction

From the repository root with the verified EXP-01 files present, run each command separately. The checker reads the archived [A](../experiments/e5/scale-results.jsonl) and [B](../experiments/e5/scale-reverse.jsonl) observations. New runs use timestamped files under ignored experiments/e5-results/. Each invocation has a 390-second server limit and a 45-second per-worker limit. Preserve partial rows on timeout.

```powershell
node experiments/e5/assets.mjs
node experiments/e5/scale-check.mjs
node experiments/e5/scale-check.mjs --reverse
node experiments/e5/run.mjs --scale
node experiments/e5/run.mjs --scale --reverse
```

The first pass preceded the addition of reverse ordering. Replay output routing was changed after collection to protect both snapshots. The measured inference path is shared.
