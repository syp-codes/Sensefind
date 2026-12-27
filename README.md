# SenseFind

**Development stopped at MVP-02A-4.** Sarah Park approved [token-aware chunking](docs/mvp-02a-3.md), [chunking optimization](docs/mvp-02a-3b.md) and the [local document index](docs/mvp-02a-4.md) as engineering passes within their documented tests. The [runtime spike](docs/mvp-02a-1.md) and [source anchors](docs/mvp-02a-2.md) retain conditional passes. Semantic retrieval is available only in the local test harness. Model assets are excluded from Git.

[EXP-02A scaling measurements](docs/exp-02a.md) cover local synthetic retrieval only. Reader outcomes and backend selection remain open.

**User-facing prototype · MVP-01.1.** [Install and test Exact Search](docs/mvp-01.md) in Chrome. Load only the `extension` directory. The English panel searches HTML locally, ignores case by default and prioritizes article content. Match case is optional. Total and displayed counts are separate. Hybrid remains deferred.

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
