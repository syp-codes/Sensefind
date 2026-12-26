# EXP-03A Part 1 · Relevance calibration audit

December 26, 2026 · Development diagnostics for SF-02, SF-06 and SF-07. No model inference or production change.

**Recommendation.** Keep RRF for ranking experiments. Do not use its absolute score as a universal rejection rule. Test a separate evidence decision with language-aware calibration on fresh data before exposing relevance presets.

## Evidence and method

[EXP-02B](exp-02b.md) reported disproportionate losses on Korean and mixed queries. Its exposed test results motivated this question only. Run `node experiments/e5/exp-03a.mjs` at the repository root. The [audit](../experiments/e5/exp-03a.mjs) reads the [stored development rankings](../experiments/e5/b-dev-1798124850995.jsonl), checks the protocol hash, loads development labels and reproduces the [frozen thresholds](../experiments/e5/b-freeze.json) exactly. No test rankings enter selection or scoring.

Repeat the original search over observed top-ten scores and accept/reject extremes, globally and per query language. Maximize Hit@5 plus the correct rejection rate with ties favoring lower cutoffs. Pool all six nested development sizes (414 query-size pairs). Show the 1,000-passage slice to count each query once. This slice participates in fitting. All differences are in-sample.

The English corpus has 20 answerable intents with three paired formulations and five separate unanswerable questions per language. A hit requires at least one labeled passage surviving in the first five. A false return means any result for an unanswerable question. A miss may be an empty list or a wrong result. Scores below are rounded for display. Apply cutoffs inclusively at full precision.

## Score distributions

Semantic cosine minimum / median / maximum. Positive top scores include wrong top results. The last column conditions on a relevant passage appearing in the raw top five.

| Query | Answerable top score | Unanswerable top score | Best relevant score in top five |
|---|---|---|---|
| English | .791 / .842 / .907 | .787 / .808 / .867 | .789 / .842 / .907 (18) |
| Korean | .744 / .795 / .851 | .751 / .774 / .795 | .744 / .807 / .851 (15) |
| Konglish | .774 / .825 / .882 | .753 / .814 / .831 | .774 / .825 / .882 (17) |

The shared .822431 cutoff sits above the median Korean gold score and close to the mixed median. English positives generally scored higher. All three positive and negative ranges overlap. A high score can reflect a shared topic without answering the question. The observations do not isolate language from wording, intent or token overlap. Cosine is not a probability.

### Sensitivity to a fixed Semantic cutoff

Each cell gives hits out of 20 and false returns out of five, in that order.

| Cutoff | English | Korean | Konglish |
|---|---:|---:|---:|
| .78 | 18 / 5 | 12 / 2 | 16 / 4 |
| .80 | 17 / 4 | 8 / 0 | 14 / 3 |
| .82 | 17 / 2 | 5 / 0 | 11 / 1 |
| EXP-02B shared | 17 / 1 | 5 / 0 | 10 / 1 |
| Language-specific | 17 / 1 | 9 / 0 | 12 / 1 |

The language-specific cutoffs were .822431, .795699 and .815793 respectively. Relative to raw hits of 18, 15 and 17, the shared rule removed 1, 10 and 7 successful queries. The language-specific rule removed 1, 6 and 5. Counting all relevant IDs retained, including additional facts, the shared rule kept 18/20, 5/15 and 10/18 of raw evidence. The language-specific rule kept 18/20, 9/15 and 13/18. The Korean cutoff exceeds the highest observed Korean negative by only .00090. Five negatives cannot establish safe rejection rates.

## Hybrid failure mechanism and alternatives

BM25 produced no candidate for 2 English, 16 Korean and 4 mixed positives. RRF awards at most 1/61 (.016393) from one list. The shared .032522 cutoff requires strong agreement from both lists. Korean median top RRF was .016393 for both positives and negatives. English and mixed positive medians were .032787, compared with negative medians .028571 and .031319. A dense-only match cannot survive this cutoff even at rank one.

| Hybrid policy | English hits / false returns | Korean | Konglish |
|---|---:|---:|---:|
| No rejection | 19 / 5 | 15 / 5 | 17 / 5 |
| Shared RRF cutoff | 15 / 2 | 4 / 0 | 13 / 2 |
| Language-specific RRF | 15 / 2 | 4 / 0 | 13 / 2 |
| Shared top Semantic gate | 18 / 1 | 5 / 0 | 11 / 1 |
| Language-specific top Semantic gate | 18 / 1 | 9 / 0 | 12 / 1 |

RRF cutoffs fitted per language (.032002, .032787, .032522) still excluded single-list evidence. The separate gate accepts the original Hybrid top five when the highest dense score passes the corresponding Semantic cutoff. Otherwise it returns nothing. This preserved more Korean hits than shared RRF here but cost one mixed hit. A query-level gate may admit irrelevant lower ranks, and the highest dense result can differ from the first Hybrid result. Future work should compare passage-level checks with identical candidate pools and measure returned precision and multi-fact coverage.

## Proposed review gates for Sarah

1. Before new evaluation, approve the cost of false returns versus missed evidence, a numerical false-return budget per language and a non-inferiority margin for retained evidence. Specify the minimum sample size from the desired uncertainty. Keep the current thresholds out of the UI.
2. On new bilingual human-reviewed documents and disjoint intents, compare each candidate with the locked shared baseline and raw ranking. Require fewer rejected Korean and mixed hits, English within the approved margin and the upper confidence bound on false returns within budget for every language. Report paired uncertainty by intent and document, including complete multi-evidence coverage.
3. Test imperfect language routing, mixed scripts and missing lexical hits. Require a defined fallback for uncertain language and regression cases where a valid dense-only result can pass. Evaluate Strict ⊆ Balanced ⊆ Broad on fixed candidates before exposing SF-06.

Synthetic labels, correlated prefixes, few negatives, manually assigned languages, English-only passages and truncated top-ten logs limit inference. Independent validation remains open. No acceptance gate has been passed by this audit.
