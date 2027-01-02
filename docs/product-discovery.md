# Product discovery

**January 2, 2027.** The Product Owner reported that a reviewer needed help locating the answer field and registering evidence. The [worksheet pilot](mvp-02a-9b.md) tests whether a new reviewer can complete practice with only the on-page guidance.

**2026 closeout.** Product Owner QA supplied concrete failure cases. No independent reader sessions or comparative task study are recorded. The [2027 priorities](2026-engineering-review.md#2027-product-priorities) propose testing whether bilingual readers verify complete evidence faster than with Ctrl+F. The initial segment, frequency of HTML tasks and demand for controls remain hypotheses.

[EXP-02A scaling measurements](exp-02a.md) cover local synthetic retrieval only. Reader outcomes and backend selection remain open.

**Research question.** Can bilingual readers verify a passage faster when they remember its meaning but lack the source wording?

## Evidence and audience

The brief describes a plausible failure case. A literal search for “sample size” cannot match “We enrolled 42 participants” alone. This constructed example demonstrates a wording mismatch. We have no independent field observations, frequency estimates or competitive study. Repeated query reformulation, translation friction and difficulty checking AI answers are suspected pain points.

Target all web users over time. Begin with bilingual students and document-intensive knowledge workers. Use a freemium model with accounts deferred beyond the MVP. One reading task can exercise terminology, mixed queries and source verification, and students may be accessible for interviews. Recruitment and demand remain uncertain. Researchers may prioritize citation accuracy, while bilingual analysts, PMs, engineers and policy reviewers may face different privacy or document constraints.

| Job to be done | Hypothesis | Evidence to collect |
|---|---|---|
| When checking a paper, locate the sample and limitations so I can assess applicability | Mixed queries reduce reformulation | Observe query edits and whether both passages are found |
| When checking a policy in another language, verify a deadline and exceptions | Source context prevents missed conditions | Score the selected clause and exception separately |
| When confirming an identifier, jump to the exact occurrence | Literal search remains preferable | Compare errors and time with Ctrl+F |

Ask participants to reconstruct a recent public-page search before showing a prototype. Record unsuccessful attempts, workarounds, document format and cases where Ctrl+F suffices. If most tasks require PDF, revisit the initial segment or scope with Sarah.

## Proposed journeys and requirements

1. A reader activates search on an English HTML article, enters “이 research의 limitation이랑 sample size 관련 내용 찾아줘.”, selects Semantic and requests five results. Show ranked source excerpts and headings. Selecting one scrolls to and highlights the verified text. Expanding to paragraph or section preserves rank.
2. A reader searches for “ISO 9001” in Exact. Preserve punctuation, digits and phrase order. Ignore case unless Match case is checked. Show main content first and preserve source order within each group, with a distinct location for every occurrence.
3. If no passage qualifies, show an empty state and offer a query change. Distinguish unsupported pages, extraction failures and stale sources from no match. Recheck changed text before highlighting and offer a refresh on mismatch.

| Control | Proposed behavior and trade-off |
|---|---|
| Search by | Exact preserves strings. Semantic may bridge paraphrases but confuse nearby facts. Develop Hybrid for names and numbers alongside conceptual matches. |
| Results | Choose any integer ceiling from 1 through 10. More choices may increase scanning time. |
| Relevance | Strict favors precision, Balanced trades precision for coverage, Broad favors coverage. Require validated operating points. Keep independent of scope and count. |
| Advanced scope | Start with the whole page. Later restrict eligible text before ranking to selection, current section or selected headings. PDF pages are future work. |
| Advanced granularity and context | Compare automatic units against manual selection. Small units may omit qualifiers. Expand original context independently without reindexing. |
| Languages | Keep interface preference separate from query, source and any future explanation language. Preserve entities during normalization. |

Use keyboard access, visible focus, plain labels and minimal onboarding. Test a recommended default against visible controls by measuring successful tasks and extra interactions. Avoid exposing model parameters.

## Proposed MVP acceptance tests

The differentiation hypothesis is user-controlled multilingual retrieval. Validate relevance early with prototypes and labeled queries. Keep unvalidated thresholds out of the interface. Preserve each setting when another changes. Use stable IDs even if priorities change.

| ID | Reader story | Acceptance check |
|---|---|---|
| SF-01 | I can find a literal term | Exact returns the expected ordered offsets for repeated phrases, digits and punctuation up to K. |
| SF-02 | I can ask in either language or mix both | Semantic finds the labeled span within five results on each approved smoke fixture, including a mixed query. |
| SF-03 | I can choose my interface language | Switching English and Korean updates labels, errors and empty states without changing the query, source or ranking. |
| SF-04 | I can limit scanning | Each K option caps displayed results and an unmatched literal query returns zero. |
| SF-05 | I can verify a hit | Each fixture jump highlights its original occurrence. A changed anchor reports failure. Expanding context keeps the same order. |
| SF-06 | I can request tighter matches | On fixed ranked candidates, prototype Strict results are a subset of Balanced, itself a subset of Broad. Verify at least one meaningful difference and test user comprehension before shipping. |
| SF-07 | I can search by term and meaning together | Hybrid combines both ranked lists and must pass the evaluation gates before release. |

Manual granularity and scope selectors remain experiments. Test each by varying only that control while holding all other settings fixed.

## Candidate architecture and quality constraints

For review, consider a Manifest V3 extension with user-triggered content script extraction. Capture visible text and heading hierarchy, document revision, URL, paragraph ID, character range and DOM/text anchor. Map normalized offsets back to originals. Filter by scope, retrieve candidates, optionally fuse or rerank, reject weak results, deduplicate and display up to K. Validate the original range on selection. Keep UI responsive during indexing and allow Exact while Semantic loads.

- Keep documents, queries, embeddings and source metadata local only. No remote inference fallback. Exact must work without waiting for model startup.
- Test exhaustive in-memory scoring for one page first. Measure growth with page length before considering indexed search. Reuse only matching document, preprocessing and model versions. Invalidate on edits or navigation and discard session data on close. Persistent storage adds retention and invalidation work.
- Minimize permissions, render text safely and ignore embedded instructions. Avoid credentials in the extension. Require evidence of a bottleneck before proposing a backend or vector database.

## Proposed delivery order

| Week | Essential outcome | Review risk |
|---|---|---|
| 1 | Licensed fixtures, human judgments, HTML extraction, Exact and verified jumps | Repeated text and changing DOM |
| 2 | Semantic, bilingual and mixed queries, result limit and evaluation runs | Model memory and language gaps |
| 3 | Validate navigation, compare baselines, run usability pilot and document failures | Limited annotation and recruitment time |

Develop Hybrid during the MVP. Start in English and target Korean and code-switched retrieval for the first public release. Defer advanced controls, adaptive splitting, reranking, persistent indexes, PDF, local optimization and generated explanations. Semantic retrieval returns evidence. RAG would add a generator requiring separate assessment.

## Decisions and competitive research

Compare actual Chrome Ctrl+F, SenseFind and available document assistants using identical permitted snapshots, prompts, success rubrics and time limits. Rotate product assignment across participants so nobody repeats an answer. Record unsupported tasks separately. Compare Time to Verified Evidence together with Task Success Rate, then reformulations, navigation success and false matches using the [metric definitions](evaluation-plan.md#task-outcomes). Which support mixed queries, result limits, exact anchors and verifiable context? What leaves the device? Record versions, settings and observed failures before claiming differentiation.

Sarah should confirm the acceptable speed versus coverage. Can readers tolerate model loading? Do they prefer fewer results or broader coverage when unsure? Use the [evaluation plan](evaluation-plan.md) to decide.
