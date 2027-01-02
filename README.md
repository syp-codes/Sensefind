# SenseFind

**January 2, 2027 · MVP-02A-9B ready for pilot review.** The [worksheet guide](docs/mvp-02a-9b.md) covers synthetic practice and optional local drafts. First-time usability remains unverified.

**January 1, 2027 · MVP-02A-9A prepared.** [Blind review instructions and frozen A/B protocol](docs/mvp-02a-9a.md) cover six local candidate families and 36 draft questions. Development replay reproduced the archived orders. Human judgments, rights clearance and permission to run the independent comparison remain pending. Production Semantic still uses A.

**2026 closeout · Working local prototype.** The [engineering review](docs/2026-engineering-review.md) records the final regression checks, open risks and [proposed independent evaluation](docs/2026-engineering-review.md#2027-independent-evaluation-protocol). Exact is the default. Semantic uses passage-only embeddings and remains experimental. Independent human validation and release approval are outstanding.

**December 31, 2026 · MVP-02A-8 experiment.** [Heading and neighbor comparison](docs/mvp-02a-8.md) used the frozen 02A-7 development set. Adding headings reached 44/48 direct answers within five, versus 42/48 with passage-only embedding. English Hit@1 fell from 12/16 to 9/16. Heading context is a candidate for independent evaluation. The extension still embeds the original passage alone.

**December 31, 2026 · MVP-02A-7 development baseline.** On [four new research briefs](docs/mvp-02a-7.md), Semantic returned direct evidence in the first five results for 42/48 answerable prompts. Including supporting context raised this to 45/48. All 24 unanswered prompts produced results. The 72 prompts represent 24 distinct intents. This evaluation leaves the production pipeline unchanged. Product Owner review is pending.

**December 31, 2026 · MVP-02A-6 implemented.** [Semantic content filtering](docs/mvp-02a-6.md) screens interface passages before local indexing. Exact still searches visible controls. In an offline Wikipedia replay, the filter removed the first-ranked login link. The Korean evaluation question still missed the target paragraph at K=5. Product Owner review is pending.

**December 29, 2026 · MVP-02A-5.2 implemented.** [Tab session regression tests](docs/mvp-02a-5-2.md) passed in Chrome 159. Return to a searched tab in the same open panel to restore its controls, verified results and highlight. A new Semantic query after returning rebuilds the index. Product Owner QA is pending.

**December 28, 2026 · MVP-02A-5.1 conditional engineering pass.** Sarah Park accepted same-page source navigation and highlighting within the tested scope. Semantic search quality remains unapproved. See the [navigation report and open QA findings](docs/mvp-02a-5-1.md#open-product-owner-qa-findings).

**MVP-02A-5 · Experimental Semantic panel implemented.** [Install and test the local package](docs/mvp-02a-5.md) from `dist/index-test`. Exact remains the default. Explicit Semantic searches use WebGPU batches of eight with serial WASM fallback. Model assets are excluded from Git. Sarah Park granted the [document-scale benchmark](docs/mvp-02a-4b.md) a conditional engineering pass.

**Open QA findings.** Unanswerable queries still return passages. Short topical fragments can outrank explanatory evidence. Recheck the original Precision/Recall task on live pages and validate filtering on independent documents before drawing broader conclusions.

[EXP-02A scaling measurements](docs/exp-02a.md) cover local synthetic retrieval only. Reader outcomes and backend selection remain open.

**Exact without assets.** [Install and test Exact Search](docs/mvp-01.md) from the `extension` directory. This source build explains the local package requirement on Semantic submission. Exact ignores case by default and prioritizes article content. Match case is optional. Total and displayed counts are separate. Hybrid remains deferred.

SenseFind is a proposed Chrome extension for finding evidence on the current webpage. A reader might remember a study discussed sample size but miss the sentence “We enrolled 42 participants” with a literal search. How often this happens and whether readers prefer another search tool remain open questions.

## Vision

Search by meaning. Control the retrieval experience. Verify information at its original source.

Our differentiation hypothesis is that user-controlled multilingual retrieval helps readers reach verified evidence faster while maintaining task success. The core principles are independent controls and source fidelity. Which controls to expose remains experimental.

SenseFind targets all web users over time. Initial validation focuses on bilingual students and document-intensive knowledge workers. The business model is freemium. Accounts are permitted after the initial MVP.

## Proposed three-week MVP

- Develop in English first. Target Korean and Korean-English code-switched retrieval for the first public release, with independent English and Korean UI choices.
- Make Exact available immediately without model initialization. Develop Semantic and Hybrid for the MVP. Hybrid must pass evaluation before release.
- Select any integer maximum from 1 through 10. Validate Strict, Balanced and Broad independently of result count, granularity, scope and displayed context.
- Keep documents, queries, embeddings and source metadata on device. No remote inference fallback. Preserve original excerpts and navigation.

See the [PRD](docs/prd.md) and [validation architecture](docs/architecture.md).

## How we will decide

Start with observed reading tasks and a small licensed corpus. Compare literal, ranked lexical, dense and hybrid retrieval against human-marked evidence. Check first-hit quality, coverage, missing answers, latency and cost by language and intent. Compare time to verified evidence with Ctrl+F. Review trade-offs with the Product Owner before implementation.

See [product discovery](docs/product-discovery.md), the [evaluation plan](docs/evaluation-plan.md) and [working agreement](AGENTS.md).
