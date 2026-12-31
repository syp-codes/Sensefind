# SenseFind product requirements

Confirmed product direction, proposed delivery plan for Sarah Park · 2026-12-22 · Product Discovery and Research

## Product direction

Target all web users long term. Validate first with bilingual students and document-intensive knowledge workers on one HTML page. Use a freemium model. Defer optional accounts beyond the initial MVP. Keep startup free of sign-in and model loading barriers. Process documents, queries, embeddings and source metadata locally only, with no remote inference fallback. The hypothesis is that control over multilingual retrieval helps readers verify evidence faster without reducing task success. Demand, preferred controls and the share of work done in HTML remain unknown.

## Reader journey

A reader opens a paper and asks “sample size랑 연구 한계가 뭐야?” in either interface. Semantic returns original passages about enrollment and limitations. The reader selects each hit, checks the highlighted text and expands the surrounding paragraph to inspect qualifiers. Finding enrollment alone is incomplete. If the reader knows the exact study identifier, Exact should work even while the model loads.

## Proposed scope and acceptance

These checks extend the [discovery stories](product-discovery.md#proposed-mvp-acceptance-tests). The [2026 verification record](2026-engineering-review.md#closeout-verification) separates exercised engineering checks from outstanding product acceptance.

| ID | Priority | Acceptance test |
|---|---|---|
| SF-01 | Essential | Exact works without a model, ignores case by default and offers Match case. Preserve literal punctuation, numbers and original offsets. Show main content first with DOM order within each group. |
| SF-02 | Essential | Semantic retrieves the labeled evidence in the first five results on each approved English, Korean, cross-language and mixed smoke task. Record failures by direction. |
| SF-03 | Essential | Toggle English and Korean labels, errors and empty states without changing the query, ranking or source text. |
| SF-04 | Essential | Report all matches separately from the displayed count. Cap displayed results at every selectable integer from 1 through 10. Return fewer when appropriate. Distinguish no match from processing failure. |
| SF-05 | Essential | Click or keyboard activation highlights the correct occurrence. Expansion preserves rank. Changed text produces a refresh prompt with no incorrect jump. |
| SF-06 | Validate during MVP | On identical candidates, Strict is contained in Balanced and Balanced in Broad. Demonstrate a meaningful difference and test whether readers can predict the effect. Withhold presets until calibration and comprehension checks pass. |
| SF-07 | MVP development | Hybrid combines local lexical and dense ranks. Verify identifier and paraphrase fixtures and apply the held-out quality and resource gates before release. |

Keep mode, strictness, count, indexed unit, scope and context independent. Start with whole-page search, paragraph indexing and expandable source context. Develop Hybrid during the MVP and gate release on the evaluation plan. Defer additional scope and granularity controls, PDF, generated answers, reranking and persistent document storage.

## Success and stop conditions

Compare with live Chrome Ctrl+F on matched tasks. Require lower median Time to Verified Evidence on successful positive tasks and no reduction in Task Success Rate across all attempts before claiming benefit. Report reformulations, navigation success, false matches, timeouts and correct absence decisions separately. Use the [evaluation protocol](evaluation-plan.md#task-outcomes) for denominators and release gates.

Require verified source jumps, keyboard access, visible focus and no unauthorized transfers. If Semantic cannot run locally, keep Exact available and explain the failure. If rejection cannot be validated, keep Semantic experimental. Set latency, memory and false-return budgets before held-out testing.

## Proposed delivery

Develop in English first. Target Korean and Korean-English code-switched retrieval for the first public release. Validate bilingual UI separately.

1. Week one — Confirm HTML task demand, freeze smoke fixtures, test Exact and source navigation, and check local inference feasibility after approval.
2. Week two — Develop Hybrid, compare models, evaluate bilingual and mixed queries, and validate result controls.
3. Week three — Review relevance prototypes, compare task outcomes and document regressions. Defer held-out evaluation if the configuration is still changing.

Sarah decides whether to continue after the pilot. Revisit scope if most observed tasks require PDF or if local processing prevents timely verification. See [architecture and model experiment](architecture.md).
