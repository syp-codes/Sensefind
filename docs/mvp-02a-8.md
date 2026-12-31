# MVP-02A-8 · Context-aware Semantic retrieval

December 31, 2026 · Experimental comparison on base `4940b084d9770d0cf1c3b678df964437f69da852`. SF-02 retrieval, SF-04 result limits, SF-05 evidence navigation and SF-01 independence. No production policy or extension file changed.

## Question and recommendation

Can context help a reader find a fact whose subject appears in another paragraph? **Take B (heading path) forward as the challenger against A** in an independent evaluation, subject to Sarah's approval. B had the best development nDCG@5 and direct coverage at K=5. It also displaced an English answer and lowered English Hit@1. Keep A in the extension. None of these results provides release evidence.

## Locked comparison

The [72 prompts](../tests/relevance-data.mjs) reuse the four exposed [02A-7 research briefs](mvp-02a-7.md), with 16 positive and eight negative intents expressed in three ways. Before retrieval the harness checked SHA-256 `bc07ae1c23017b6b84a3ddc88ed923a9d8b9cea45398ba46691a54488f8fee4e` over the serialized documents, prompts and grades. There was no relabeling. They are AI-authored development data without independent bilingual review.

All strategies used the same local multilingual E5-small FP32 model, real tokenizer, WebGPU batches of eight, visible-text filtering, zero-overlap chunks, normalized cosine ranking and tie order. Only the input string used to embed a passage varied. Queries used the original query prefix. [The experiment builder](../scripts/prepare-context.mjs) instruments a disposable copy in `dist/context-test`. The normal package remains passage-only.

| Strategy | Text following the passage prefix |
| --- | --- |
| A | Original target |
| B | Heading path, target |
| C | Previous paragraph, target, next paragraph |
| D | Heading path, previous paragraph, target, next paragraph |

The [encoder](../tests/context-input.js) keeps the target intact. It tries heading components from nearest to outermost, then the preceding and following paragraph as applicable. It counts the exact concatenated string including line breaks, prefix and special tokens at each addition. A component that exceeds 512 tokens is skipped whole. Accepted headings appear root first. A heading target omits itself from the path and receives no neighbors.

Neighbors require consecutive retained source ordinals, sibling paragraph elements, matching heading paths and matching source priority. A split paragraph can use a preceding neighbor only on its first chunk and a following neighbor only on its last. No passage selection crosses an intervening heading. Unmarked topic shifts within a single section remain possible. The controlled HTML has explicit heading boundaries.

## Retrieval results

Grades 1 and 2 count for Hit, Precision, Recall and MRR. Direct@5 requires grade 2. Recall and graded nDCG use the complete original judgments, including evidence lost in filtering. A context-only match earns no credit for the neighbor. Each row averages answerable prompts. The heading column counts irrelevant headings ranked first on those prompts, regardless of heading level. FRR counts any result on an unanswerable prompt. See [shared metric code](../tests/relevance-metrics.mjs).

| Query | Variant | Hit@1 | Hit@3 | Hit@5 | P@5 | R@5 | MRR@5 | nDCG@5 | Direct@5 | Irrelevant heading @1 | FRR |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | A | .7083 | .9167 | .9375 | .3125 | .8264 | .7993 | .7562 | .8750 | 12/48 | 24/24 |
| All | B | .7500 | .8958 | .9167 | .3500 | .8785 | .8177 | .7972 | .9167 | 9/48 | 24/24 |
| All | C | .6250 | .8750 | .8958 | .3208 | .8160 | .7413 | .6994 | .8958 | 6/48 | 24/24 |
| All | D | .6667 | .8750 | .8958 | .3375 | .8403 | .7681 | .7259 | .8958 | 8/48 | 24/24 |
| English | A | .7500 | .9375 | .9375 | .3125 | .8333 | .8229 | .7631 | .8750 | 2/16 | 8/8 |
| English | B | .5625 | .8750 | .8750 | .3375 | .8229 | .6979 | .6890 | .8750 | 5/16 | 8/8 |
| English | C | .5625 | .8125 | .8750 | .3125 | .7813 | .6927 | .6619 | .8750 | 2/16 | 8/8 |
| English | D | .6250 | .8125 | .8125 | .3125 | .7396 | .7083 | .6630 | .8125 | 5/16 | 8/8 |
| Korean | A | .6875 | .9375 | .9375 | .3000 | .8021 | .8021 | .7546 | .8750 | 5/16 | 8/8 |
| Korean | B | .8750 | .9375 | .9375 | .3625 | .9167 | .9063 | .8831 | .9375 | 1/16 | 8/8 |
| Korean | C | .6875 | .9375 | .9375 | .3250 | .8333 | .8021 | .7300 | .9375 | 1/16 | 8/8 |
| Korean | D | .6875 | .9375 | .9375 | .3500 | .8854 | .8021 | .7619 | .9375 | 1/16 | 8/8 |
| Mixed | A | .6875 | .8750 | .9375 | .3250 | .8438 | .7729 | .7509 | .8750 | 5/16 | 8/8 |
| Mixed | B | .8125 | .8750 | .9375 | .3500 | .8958 | .8490 | .8196 | .9375 | 3/16 | 8/8 |
| Mixed | C | .6250 | .8750 | .8750 | .3250 | .8333 | .7292 | .7063 | .8750 | 3/16 | 8/8 |
| Mixed | D | .6875 | .8750 | .9375 | .3500 | .8958 | .7938 | .7527 | .9375 | 2/16 | 8/8 |

### Why direct evidence and Hit@5 diverged

| Rank of the one-millimeter passage (clock intent 2) | English | Korean | Mixed |
| --- | ---: | ---: | ---: |
| A | 9 | 10 | 10 |
| B | 3 | 1 | 5 |
| C | 1 | 1 | 1 |
| D | 2 | 1 | 1 |

The answer sentence starts with a pronoun. Its preceding sentence identifies two regions of one atom cloud. C included that antecedent and ranked the answer first in all three formulations. B supplied the JILA comparison heading and recovered all three within five. A already found supporting context in each case. These gains affect Direct@5 without adding Hit@5 successes.

All B's new direct hits come from this **single intent**. B also pushed the English ozone-column answer from rank 3 to 6 behind four headings and a device description. The net direct change is 42 → 44 of 48. C lost the English dimming question and mixed peak-date question. D lost the English dimming and ozone-column questions. C and D reached 43/48. The institution credit remained filtered for all strategies and three formulations.

Adding neighbors can blur attribution. For the English velocity question C returned the approach-photo paragraph first and the radar answer fourth. In a two-paragraph section both targets can have identical input strings under C or D. This happens by construction for the two paragraphs under the clock precision heading when both fit. C's six irrelevant headings at rank one coexist with only 20 direct first hits, versus 29 for A, 32 for B and 22 for D.

## Performance and integrity

Windows, Chrome 159.0.8154.113 headless with the native side panel. The [primary run](../experiments/mvp02a/context-v1.jsonl) used ABDC, BCAD, CDBA and DACB for orbit, valley, clock and ozone respectively. A [second profile](../experiments/mvp02a/context-reverse-v1.jsonl) reversed each sequence. Workers ran sequentially, with a new worker and index for each page and strategy. All 288 query/strategy orders matched across the two runs. A also matched every archived 02A-7 rank. The repeat supplies additional timings only.

| Variant | Total tokens | Tokens P50 / P95 / max | Index P50 ms | Warm P50 / P95 ms | Chrome working set range MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| A | 906 | 23.5 / 37 / 45 | 618.45 | 30.65 / 43.4 | 3807–4158 |
| B | 1410 | 37 / 54 / 60 | 652.55 | 29.9 / 38.9 | 3801–4321 |
| C | 1577 | 41 / 80 / 115 | 659.50 | 31.1 / 40.2 | 3779–4469 |
| D | 2081 | 52 / 97 / 130 | 748.25 | 30.6 / 39.3 | 3849–4371 |

Tokens count all 40 document inputs per strategy, including prefixes and special tokens, once per unique target. No additions were omitted on these short pages. Index time covers chunking, context assembly, token checks and passage inference, excluding initialization and extraction. Each median uses eight builds. The first builds in each process took 3316.1 ms (A) and 2602.0 ms (C). Startup variance and the small sample limit timing comparisons.

Warm latency covers panel search entry through DOM population after index reuse, including source verification. Each strategy contributed 144 timed K=5 searches. An untimed K=10 audit verified the same leading five and captured all ten positions. P95 uses nearest rank. Every negative query received five results. No rejection was attempted.

Windows tasklist sampled the sum of working sets for the test Chrome process IDs once per build after the query audit. These snapshots can double-count shared pages, miss peaks and include retained browser resources. They cannot isolate GPU allocations or attribute small differences to a strategy. The vector array was exactly 15,360 bytes per index throughout.

## Validation

- SF-02/05. The [Chrome audit](../tests/context-audit.mjs) verified ordered K=5 results against K=10 for every prompt and checked that all strategy variants shared the original chunk IDs, paragraph IDs, document revision, text and UTF-16 bounds. It selected all ten targets of the final audit query per page and strategy, covering 320 selections across both runs. The page highlight had to match the original element, offsets and string. Augmented text never replaced the displayed quote.
- SF-02. Separate tokenizer checks covered the exact 512-token boundary, overflow, multi-chunk reconstruction, Korean and emoji. DOM checks included separate sections, repeated headings and an intervening filtered navigation element. Synthetic checks verified the A–D text layout, heading targets and priority boundaries. The existing `--chunks` regression passed coverage, context and stale anchors on 11 paragraphs and 20 chunks.
- SF-01/04/05. Chrome passed `--timing`, `--tabs`, `--content synthetic`, `--panel gpu`, `--panel fallback` and `--stability dynamic` with `node tests/chrome.mjs`. Exact miss and hit P50/P95 were 11.8/16.2 and 13.9/18.3 ms. The unmodified `--relevance` package reproduced the complete 02A-7 rankings and recorded scores. Forced WASM ran only in the panel regression.
- The loopback fixture restricted external resources. The page and panel network checks observed no off-origin HTTP(S) interactions. The packaged worker retains its local asset allowlist. The run does not establish device-wide network isolation.

## Reproduction

The report uses the archived rankings. The Chrome commands require the existing verified local assets. The repeat commands overwrite only the ignored repeat log. Initial recording added `--record` to the two timed commands with exclusive file creation.

```powershell
node tests/context-report.mjs experiments/mvp02a/context-v1.jsonl experiments/mvp02a/context-reverse-v1.jsonl
node scripts/prepare-context.mjs
node tests/chrome.mjs --context --check
node tests/chrome.mjs --context
node tests/context-report.mjs dist/context-repeat.jsonl
node tests/chrome.mjs --context --reverse
node tests/context-report.mjs experiments/mvp02a/context-v1.jsonl dist/context-repeat.jsonl
```

## Independent evaluation proposal

Freeze B against A before opening new pages or judgments. Recruit bilingual reviewers to label source spans blind to the rankings. Include long papers, repeated or vague headings, sparse headings, isolated numerical answers and documents with several similar sections. Group related translations and topic families. Report paired direct coverage, rank-one misses, graded ranking quality and cost by language. Agree on English regression limits and resource budgets with Sarah before the run. Keep filter loss and unanswered cases visible as separate outcomes. No Hybrid or rejection logic is part of this comparison.
