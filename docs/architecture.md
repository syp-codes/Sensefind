# SenseFind architecture proposal

## ADR-012 · Screen Semantic passages before indexing

2026-12-31 · Sarah Park authorized MVP-02A-6 implementation for SF-01, SF-02, SF-04 and SF-05. [Development evidence and limitations](mvp-02a-6.md) await product review. Extends ADR-004, ADR-007, ADR-010 and ADR-011. Existing ranking and rejection decisions remain in force.

Readers seeking research evidence could receive authentication links. A minimum length would lose short facts. Removing controls after Top-K could leave fewer results even with eligible evidence available. Instead, assign IDs in the full extraction order and apply a Semantic-only eligibility check at paragraph boundaries before updating heading metadata or transferring candidates to the worker. Exact bypasses the check. Keep original text and offsets intact in mixed prose.

Navigation landmarks, controls, site-level chrome and structurally identified link groups provide signals. English and Korean action labels require markup context. Preserve ordinary lists, citations, article sections and data tables. Ambiguous markup can still cause false exclusions or leave distractions. An empty candidate set follows the existing empty-document path. No query-dependent rejection is enabled.

Use the same policy for initial capture, refresh, mutation checks and restored tabs. Retain one range when its text agrees with the quote. For hidden intervening text, verify the concatenated visible ranges over the same UTF-16 interval and highlight them together. Reject stale revisions and mismatches. This costs extra DOM work on fragmented passages.

## ADR-011 · Keep verified display state per tab

2026-12-29 · Sarah Park authorized experimental implementation for SF-01, SF-02, SF-04 and SF-05. [Chrome checks passed](mvp-02a-5-2.md). Product review pending. Supersedes the tab-switch display reset in ADR-009 and ADR-010.

Readers comparing pages lost their place on every switch. A worker per tab would multiply model memory. Keep completed display data in a panel-local map keyed by tab ID. Release the leaving tab's worker, index and port. Require activeTab access and validate document identity, revision and source spans before redisplay. A subsequent Semantic query pays the index build cost again. Closing a tab removes its entry. Panel disposal ends all sessions.

## ADR-010 · Validate the active source on navigation

2026-12-28 · Sarah Park conditionally accepted same-page source navigation and highlighting under SF-05. SF-01 remains the baseline. SF-02 quality and cross-tab session behavior remain open. Refines invalidation in ADR-004 and ADR-009.

Scroll-linked presentation changes can preserve every indexed span. Compare visible content, section metadata and original DOM node identity before discarding a Semantic snapshot. Coalesce passive checks and drain pending mutations on resolution. A disconnected document port, changed source or genuine tab switch still ends the session. A single pre-index restart may replace a changing auxiliary layout while the primary content stays identical. This adds traversal cost and may repeat model loading. The [event trace](mvp-02a-5-1.md) documents the observed failures.

## ADR-009 · Explicit local Semantic panel session

2026-12-28 · Sarah Park approved experimental UI integration for SF-01, SF-02, SF-04 and SF-05. Implemented with [open QA findings](mvp-02a-5-1.md#open-product-owner-qa-findings). Extends ADR-007. ADR-008 remains a proposal.

Readers can use Exact immediately or explicitly search by meaning in the packaged build. Delay the Semantic module import until submission. Keep one completed index across edits and K changes. Abort pending work on edits and release the session on mode changes, navigation, page invalidation or panel disposal. This prioritizes responsiveness and limits retention at the cost of rebuilding after switching back.

Use WebGPU batches of eight with serial WASM retry after a backend failure. Avoid an automatic size rule while the crossover remains uncertain. Present ranked verbatim passages and section paths. Verify the same document revision, range and text on selection before highlighting. See [panel QA](mvp-02a-5.md).

## ADR-008 · Experimental backend selection

2026-12-28 · Proposed for SF-01, SF-02 and SF-05. Sarah Park conditionally accepted the benchmark. Size-based switching remains unapproved. ADR-007 remains in force.

On the tested short passages, prefer serial WASM for lower memory use and small pages. Consider WebGPU batches of eight for larger pages when memory permits. Compared with a fixed GPU-first policy, this may reduce startup cost for small pages but adds a decision requiring device and token-length evidence. The [02A-4B report](mvp-02a-4b.md) documents failures, the unresolved crossover and independent validation needs. No runtime switch has been implemented.

## ADR-007 · Ephemeral document index

2026-12-27 · Accepted by Sarah Park as an engineering pass within the documented MVP-02A-4 test scope. Extends ADR-003 through ADR-006 for SF-02, SF-04 and SF-05. SF-01 stays independent. Production backend and distribution remain open.

For repeated questions about one page, keep normalized FP32 passage vectors inside one panel-owned worker. Use an exhaustive cosine scan with document-order tie breaking. Reuse the index for sequential requests until invalidation. Terminating the worker releases the index and model together, trading reinitialization cost for simple cancellation and bounded lifetime. Persistent storage, approximate indexes and relevance rejection remain deferred. See [measurements](mvp-02a-4.md).

## ADR-006 · Verified token-density estimates

2026-12-27 · Sarah Park approved 02A-3 and 02A-3B within the tested scope. Extends ADR-005 for SF-02 and SF-05. SF-01 and SF-04 remain independent.

Repeatedly encoding growing prefixes dominates the original probe loop. Estimate candidate positions using the full paragraph token density and memoize exact counts per start offset. Accept only verified spans. This trades maximal packing for fewer probes. Retain zero overlap. Short-tail redistribution is experimental and disabled by default. See [paired measurements](mvp-02a-3b.md).

## ADR-005 · Token-aware passage boundaries

2026-12-27 · Accepted by Sarah Park as an engineering pass for 02A-3 within the documented test scope. ADR-006 supersedes the original boundary probe strategy. Extends ADR-004 for SF-02 and SF-05 while preserving SF-01 and SF-04.

Fixed character limits cannot account for multilingual token costs. Count complete E5 passage inputs, keep fitting paragraphs intact and prefer sentence boundaries before grapheme boundaries. Use zero overlap to measure duplication-free coverage. This can separate related evidence and repeated tokenization costs CPU time. Context uses adjacent source intervals independently of the token budget. See [02A-3 measurements](mvp-02a-3.md).

## ADR-004 · Shared source anchors

2026-12-27 · Sarah Park granted a conditional engineering pass for 02A-2. Supports SF-01, SF-04, SF-05 and future SF-02. ADR-003 remains limited to the runtime experiment.

Repeated text makes string-only relocation ambiguous. Keep a single isolated-world extractor for Exact and future Semantic consumers. Map normalized UTF-16 spans to DOM ranges within a document revision. This avoids separate traversals with divergent offsets and requires temporary run metadata and conservative refreshes. See [tests and trade-offs](mvp-02a-2.md).

## ADR-003 · Panel-owned local inference spike

2026-12-27 · Sarah Park granted a conditional engineering pass for 02A-1. Supports SF-02 feasibility and preserves SF-01. ADR-007 extends the worker lifetime for the index experiment.

Use a dedicated module worker owned by the side panel to isolate E5 FP32 initialization from Exact. Prefer WebGPU and retry once in a new single-threaded WASM worker if unavailable. Avoid service worker lifecycle dependence and panel main-thread inference. The trade-off is model setup and memory cost on each fresh worker. For this spike, terminate after one synthetic probe or cancellation. No page input, indexing, ranking or inference service.

Only ignored development packages use the revised CSP for local JS, WASM compilation, workers and asset reads. Keep the original three permissions. Production CSP changes require review. See [02A-1 observations](mvp-02a-1.md).

## ADR-002 · MVP-01 Exact Search

2026-12-27 · Sarah approved the HTML-only prototype scope for SF-01, SF-04 and SF-05. Implementation choice for review. This refines ADR-001 for Exact only.

Run literal search in the isolated main-frame script and send bounded excerpts over a document-specific port. Keeping live DOM ranges in the page avoids serializing a whole page to the panel. Rechecking the requested occurrence on selection trades a second scan for safer navigation. Use CSS Custom Highlight to avoid wrapping page text. The panel owns session state and the service worker opens the panel on toolbar activation. No persisted index, model runtime or network service. See [QA and limitations](mvp-01.md).

## ADR-001 · Local retrieval for one active page

2026-12-22 - Sarah Park approved browser-native technical validation only. Production stack pending - [SF-01 through SF-07](prd.md#proposed-scope-and-acceptance)

Readers need a verifiable source location even when semantic inference fails. Prototype a Manifest V3 extension with an independent literal path and an ephemeral local index. Production runtime, package, model and distribution decisions remain open.

### Proposed data flow

1. A toolbar action authorizes the current tab. Evaluate [activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab), scripting and a [side panel](https://developer.chrome.com/docs/extensions/reference/api/sidePanel). Avoid standing access to all sites. Bind each request to a tab, document revision and request ID.
2. A content script extracts visible main-frame HTML text in reading order. Keep DOM references in the tab. Send only validated text blocks, headings, IDs and offsets to the extension. Treat page content as inert data.
3. Keep the original text and a mapping from normalized positions to original spans. Convert benchmark Unicode code point offsets to DOM UTF-16 offsets. Test emoji, Korean, repeated phrases and words split across inline elements.
4. The panel runs Exact without waiting for the model. Develop English first, then target Korean and code-switched retrieval for public release. For Semantic, test a dedicated worker owned by the panel. Embed paragraphs once, then embed each query and score all vectors by cosine similarity. Split oversized paragraphs at sentence boundaries with source offsets. Keep candidate depth separate from displayed K.
5. For MVP Hybrid, fuse local BM25 and dense rankings before applying the release-gated ranking policy. Apply validated Strict, Balanced or Broad rejection, remove duplicate locations and show up to K (any integer 1 through 10) original excerpts. On selection, revalidate the revision and quoted text before highlighting. Expand context without rescoring.
6. Cancel stale work on navigation, tab changes or relevant page edits. Clear page data and vectors on session close. Require fresh activation for another page. A failed worker leaves Exact available.

### Trade-offs and safeguards

| Option | Benefit | Cost or decision trigger |
|---|---|---|
| Panel-owned worker and in-memory scan | Simple session lifetime and no document uploads | Closing the panel can require rebuilding. Measure cold starts and scan time. |
| Persistent or approximate index | Potential reuse or faster large searches | Adds retention, stale-data and recall risks. Revisit only if profiling justifies it. |
| Remote inference | Excluded by product decision | Documents, queries, embeddings and source metadata stay local. No remote fallback. |

Package executable code locally. Review model redistribution rights and artifact integrity before provisioning. Separate approved model storage from transient document data. Log only aggregate timings and error categories. Reject stale or malformed messages. Stop on unauthorized traffic. Keep browser flags, drivers and system settings unchanged.

## Embedding model experiment

The [E5 preflight](embedding-preflight.md) and [local index experiment](mvp-02a-4.md) cover multilingual E5-small FP32 on Windows. MiniLM remains a proposed comparison. The following protocol describes future candidate evaluation.

| Candidate and primary source | Input protocol | Question |
|---|---|---|
| [intfloat/multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small) | 384 dimensions. Use `query: ` and `passage: ` prefixes even for Korean. | Does asymmetric encoding help cross-language and mixed queries? |
| [sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) | 384 dimensions. Use the published sentence encoding recipe without E5 prefixes. | Can a shared encoder match retrieval quality at lower measured cost? |

1. **Preflight.** Verify exact artifact revision, license, tokenizer limits, pooling, normalization, precision and browser export support. Check runtime and build dependency compatibility with Node.js v26.15.1 and npm.cmd 11.21.3 before proposing installation. Obtain approval before installing, downloading or running the experiment.
2. **Feasibility.** Follow the [Windows protocol](evaluation-plan.md#local-inference-feasibility-on-the-initial-windows-machine). Run each model on WebGPU first and WASM separately. Simulate failure in the harness. Record actual backend, offline behavior, network findings, loading, indexing, warm latency and memory. Report unsupported combinations explicitly.
3. **Quality.** Freeze shared source spans that fit both tokenizers including prefixes. Run the proposed 3-fixture smoke test and 6-page development pilot. Hold ranking, K, precision where supported and candidate pool fixed. Compare against literal and BM25. Report paired Hit Rate@5, MRR@5, evidence Recall@5 and false returns after separate development calibration. Inspect Korean particles, acronyms, transliteration and number confusion.
4. **Decision.** Exclude configurations failing privacy, source integrity or approved resource limits. Prefer higher development cross-language Hit Rate@5 subject to mixed-query and no-answer guardrails agreed before comparison. For comparable quality prefer lower warm p95, then lower peak memory. If evidence is inconclusive, expand development tasks. Freeze one choice before held-out validation. Do not select a replacement using held-out scores.

If neither candidate passes, retain Exact and review the constraints with Sarah. The [evaluation plan](evaluation-plan.md) governs benchmark splits, reporting and acceptance.
