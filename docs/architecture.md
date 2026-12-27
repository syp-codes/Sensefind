# SenseFind architecture proposal

## ADR-002 · MVP-01 Exact Search

2026-12-27 · Sarah approved the HTML-only prototype scope for SF-01, SF-04 and SF-05. Implementation choice for review. This refines ADR-001 for Exact only.

Run literal search in the isolated main-frame script and send bounded excerpts over a document-specific port. Keeping live DOM ranges in the page avoids serializing a whole page to the panel. Rechecking the requested occurrence on selection trades a second scan for safer navigation. Use CSS Custom Highlight to avoid wrapping page text. The panel owns session state and the service worker opens the panel on toolbar activation. No persisted index, model runtime or network service. See [QA and limitations](mvp-01.md).

## ADR-001 · Local retrieval for one active page

2026-12-22 - Sarah Park approved browser-native technical validation only. Production stack pending - [SF-01 through SF-07](prd.md#proposed-scope-and-acceptance)

Readers need a verifiable source location even when semantic inference fails. Prototype a Manifest V3 extension with an independent literal path and an ephemeral local index. No runtime, package, model or distribution method is approved.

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

Start with the [E5-only preflight](embedding-preflight.md). The two-model comparison follows separately. **Recommendation for testing only.** Start with multilingual E5 small because its retrieval recipe distinguishes questions from passages. Compare MiniLM on identical evidence. Neither model has been run on the target PC.

| Candidate and primary source | Input protocol | Question |
|---|---|---|
| [intfloat/multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small) | 384 dimensions. Use `query: ` and `passage: ` prefixes even for Korean. | Does asymmetric encoding help cross-language and mixed queries? |
| [sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) | 384 dimensions. Use the published sentence encoding recipe without E5 prefixes. | Can a shared encoder match retrieval quality at lower measured cost? |

1. **Preflight.** Verify exact artifact revision, license, tokenizer limits, pooling, normalization, precision and browser export support. Check runtime and build dependency compatibility with Node.js v26.15.1 and npm.cmd 11.21.3 before proposing installation. Obtain approval before installing, downloading or running the experiment.
2. **Feasibility.** Follow the [Windows protocol](evaluation-plan.md#local-inference-feasibility-on-the-initial-windows-machine). Run each model on WebGPU first and WASM separately. Simulate failure in the harness. Record actual backend, offline behavior, network findings, loading, indexing, warm latency and memory. Report unsupported combinations explicitly.
3. **Quality.** Freeze shared source spans that fit both tokenizers including prefixes. Run the proposed 3-fixture smoke test and 6-page development pilot. Hold ranking, K, precision where supported and candidate pool fixed. Compare against literal and BM25. Report paired Hit Rate@5, MRR@5, evidence Recall@5 and false returns after separate development calibration. Inspect Korean particles, acronyms, transliteration and number confusion.
4. **Decision.** Exclude configurations failing privacy, source integrity or approved resource limits. Prefer higher development cross-language Hit Rate@5 subject to mixed-query and no-answer guardrails agreed before comparison. For comparable quality prefer lower warm p95, then lower peak memory. If evidence is inconclusive, expand development tasks. Freeze one choice before held-out validation. Do not select a replacement using held-out scores.

If neither candidate passes, retain Exact and review the constraints with Sarah. The [evaluation plan](evaluation-plan.md) governs benchmark splits, reporting and acceptance.
