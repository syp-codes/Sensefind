# SenseFind

**Status — Product Discovery and Research.** This repository contains proposals. There is no working extension, selected stack or measured product performance.

SenseFind is a proposed Chrome extension for finding evidence on the current webpage. A reader might remember a study discussed sample size but miss the sentence “We enrolled 42 participants” with a literal search. How often this happens and whether readers prefer another search tool remain open questions.

## Vision

Search by meaning. Control the retrieval experience. Verify information at its original source.

Our differentiation hypothesis is that user-controlled multilingual retrieval helps readers reach verified evidence faster while maintaining task success. The core principles are independent controls and source fidelity. Which controls to expose remains experimental.

Our first proposed users are Korean–English graduate students reading HTML research articles and university policies. They could ask in either language or mix both, inspect the original passage and jump directly to it. Researchers and other knowledge workers reviewing technical documentation, job descriptions, reports and long articles are potential later audiences.

## Proposed three-week MVP

- Offer English and Korean interfaces and accept Korean–English code-switched queries in either interface. Search one standard HTML page with Exact for literal phrases or Meaning for multilingual semantic matches.
- Request up to 1, 3, 5 or 10 passages. Show original wording, highlight the source and let readers inspect its context.
- Prioritize testing relevance preferences during the MVP. Keep unvalidated thresholds hidden. Evaluate Both (hybrid search) and advanced controls independently of relevance, result count and each other. Search mode, retrieval granularity, scope and displayed context serve different needs. PDF and generated answers are deferred.

## How we will decide

Start with observed reading tasks and a small licensed corpus. Compare literal, ranked lexical, dense and hybrid retrieval against human-marked evidence. Check first-hit quality, coverage, missing answers, latency and cost by language and intent. Compare time to verified evidence with Ctrl+F. Review trade-offs with the Product Owner before implementation.

See [product discovery](docs/product-discovery.md), the [evaluation plan](docs/evaluation-plan.md) and [working agreement](AGENTS.md).
