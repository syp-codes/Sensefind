# Evaluation plan

**January 2, 2027.** The [9B pilot](mvp-02a-9b.md) measures first-use completion and assistance separately from relevance judgments. Exclude practice from every retrieval metric and independent validation count.

January 1, 2027 · [MVP-02A-9A protocol v1](mvp-02a-9a.md) freezes the directional comparison and [public manifest](../tests/review-manifest.json) before any candidate retrieval. Private source snapshots, drafts, judgments and results stay on device. The development replay checks reproducibility only. Independent collection, human verification, final authorization and any promotion decision remain separate gates.

The [2027 independent evaluation proposal](2026-engineering-review.md#2027-independent-evaluation-protocol) specifies custody, bilingual human review, the paired A/B comparison and the rules for retiring exposed data. The provisional 36-prompt design represents 12 intents across six families. Sarah must approve the final sample, language-specific guardrails and resource budgets before anyone opens new evaluation results. No independent outcomes are recorded for 2026.

December 31 · [MVP-02A-8](mvp-02a-8.md) compared passage-only, heading, neighboring paragraph and combined inputs under identical 02A-7 labels. Score only the returned target. The two runs are paired repeats of one development set. For independent testing, propose freezing A and B and approving language-specific regression limits before opening any fresh judgments. Keep all four development families out of that evaluation.

December 31 · [MVP-02A-7](mvp-02a-7.md) freezes a paired English, Korean and mixed development baseline at `e1ffa65`. Keep all four briefs, translations and related intents on the development side. Grade every source unit before filtering so missing evidence still counts against recall. Report direct-only coverage alongside grades 1–2, by language pair and intent family. Separate filter losses from low-ranked evidence. Report the number of unanswered prompts with any return. Do not select a rejection rule from this run.

Rerun `node tests/relevance-report.mjs` for the archived scores. The small pages permit observing every indexed passage at K=10 and verifying that the first five agree with the timed K=5 search. For longer documents, explicitly distinguish full score distributions from censored top lists. Obtain independent bilingual judgments and new document families before release evaluation.

December 31 · [MVP-02A-6](mvp-02a-6.md) compares the complete visible candidate set with Semantic filtering on a synthetic fixture and a pinned offline article. Treat both as exposed development cases. Compare at K=5 with fixed E5, chunking and ranking. Record source IDs, direct evidence versus context, excluded candidates, retained short evidence, indexing stages and execution order. Verify original UTF-16 spans, tab restoration and the independent Exact path. Evaluate no-answer false returns separately.

Before a broader quality decision, label useful and disposable passages on fresh page families, including short definitions, linked citations, research tables, multilingual menus and unconventional markup. Report evidence lost before ranking by language and element type. Compare paired retrieval metrics with an unchanged candidate baseline. Keep no-answer calibration separate from content eligibility and protect held-out pages.

December 28 closeout · The conditional 02A-5.1 pass covers source navigation and highlighting. Keep the [four open PO findings](mvp-02a-5-1.md#open-product-owner-qa-findings) separate from passed engineering checks. Evaluate no-answer false returns, boilerplate ranking and the Precision/Recall example on development fixtures. Review continuity across tab switches independently of the existing isolation checks.

[02A-5.1](mvp-02a-5-1.md) checks session continuity after repeated selection, synchronous stale-anchor rejection and tab authorization. Track short-passage relevance as an independent quality issue. A correctly restored highlight provides no evidence of retrieval quality.

[02A-5 panel QA](mvp-02a-5.md) checks default Exact access, keyboard navigation to source evidence, ranked Semantic results, progress, cancellation, failure recovery and stale results. Report evidence position separately from navigation success. Panel timings include UI and harness overhead. Keep these smoke results separate from backend-only timings and held-out retrieval metrics.

The subsequent [02A-4B benchmark](mvp-02a-4b.md) measures provider and batch costs on short synthetic paragraphs. Keep failed attempts in reliability counts, compare paired rankings and report cold and warm performance separately. Device-specific recommendations await review. Longer licensed material and user judgments remain open.

Sarah Park accepted [02A-3](mvp-02a-3.md), [02A-3B](mvp-02a-3b.md) and [02A-4](mvp-02a-4.md) as engineering passes within their recorded tests. The ten answerable synthetic queries test integration only. Keep them separate from held-out evaluation. Production readiness, retrieval quality and backend selection remain open. See [remaining risks and proposed checks](mvp-02a-4.md#remaining-risks-and-proposed-checks).

**Proposed protocol.** [EXP-01](embedding-preflight.md#exp-01-observations-on-2026-12-23) covers local inference. [EXP-02A](exp-02a.md) and [EXP-02B](exp-02b.md) provide synthetic scaling and retrieval evidence on one machine. The primary question is whether a reader can locate and verify evidence on one page. Ranking quality, ability to abstain and time to verify are separate outcomes.

EXP-02B uses a separate synthetic passage protocol with paired English, Korean and mixed queries against English text. Treat its exposed splits as regression fixtures. The [frozen thresholds](../experiments/e5/b-freeze.json) are experimental and must not be transferred to user presets. Use fresh licensed documents and human judgments for MVP decisions. See the [portable protocol](cross-device-testing.md) before comparing hardware.

## Benchmark phases and judgments

All counts are provisional targets for documents and query instances, including language variants.

| Phase | Target | Purpose |
|---|---|---|
| Engineering smoke test | 3 fixtures, 9 queries | Check offsets, language paths and empty results |
| Development pilot | 6 pages, 36 queries | Tune on two pages per language group |
| Held-out MVP benchmark | 6 fresh pages, 36 queries | Evaluate locked configurations once |
| Post-launch | 12 new pages, 72 queries per cycle | Monitor regressions on consented or public tasks |

Verify reuse rights before capture. Record license, attribution, URL, date, snapshot checksum and extraction version. Exclude sensitive material. Group translations, revisions and related intents together. Keep families disjoint across phases. Before opening held-out inputs or labels, freeze model selection, preprocessing, variants, metrics, decision rules and release thresholds in a dated run manifest. Use an independent custodian if possible. For solo work, lock first, then collect fresh tasks and annotate blind to outputs. Disclose prior exposure. Retire exposed sets to regression use and use fresh families for future decisions.

1. Freeze a canonical text snapshot with stable paragraph IDs, heading paths and half-open Unicode code point offsets. Link every span to raw text and a source anchor.
2. Write exact, paraphrase, fact, context, ambiguous, multi-evidence and plausible unanswerable tasks. Record intent, acceptable interpretations, required facts and scope. Include distractors with similar names or different numbers.
3. Have one bilingual annotator inspect the entire eligible source before seeing rankings. Mark minimal sufficient spans and grade each evidence unit 2 (direct), 1 (supporting) or 0 (irrelevant). Group interchangeable spans under one evidence ID. When available, have a second bilingual reviewer independently check negatives, ambiguous cases and a stratified sample. Record agreement before resolving differences and retain rationale. Otherwise recheck after a delay and disclose single-annotator bias and unavailable independent agreement. Confirm absence across the full scope for negatives. A model may flag issues but cannot establish truth.
4. Freeze judgments before scoring. Keep each actual returned unit (occurrence or chunk) at its original rank. Never split a hit into several ranks. Map its original text range to all fully contained accepted evidence spans. Partial spans receive no credit. Exclude display expansion. Report boundary misses separately.

Candidate depth D counts items fetched per retriever before fusion. Record reranking depth separately. K caps final result units after filtering. Compare at equal K and separately at a common token budget B fixed on development data. For B use the longest whole-result prefix fitting B from the same candidate pool without a display cap. Count overlapping text each time with one frozen evaluation tokenizer. Report actual tokens, units and unused budget.

## Comparisons

Use the same snapshot, scope, paragraph units and K=5 for initial rankings. Freeze preprocessing, hardware and tie breaks (source order). Start without reranking or rejection for ranking tests. Assess rejection separately.

| Baseline | Procedure | Question |
|---|---|---|
| Literal | Case-sensitive substring in source order, a synthetic baseline distinct from live Chrome Ctrl+F | Do exact terms suffice? |
| Ranked lexical | BM25 with documented tokenizer and parameters | Does term weighting help multiword tasks? |
| Dense | Multilingual embeddings, exhaustive cosine ranking | Do paraphrase and cross-language hits improve? |
| Hybrid | Combine BM25 and dense lists | Can we retain identifiers while improving conceptual matches? |

Keep the historical literal baseline unchanged. Evaluate MVP-01.1 Exact separately with case handling and landmark priority recorded. Test that varying the display cap preserves the total match count.

Compare reciprocal rank fusion (sum of reciprocal shifted ranks, missing items contribute zero) with weighted normalized scores. Ranks avoid incompatible scales but lose score gaps. Fit normalization, shifts and weights on development data only. Record candidate depth per list, number rescored by a reranker (initially zero), indexed chunk length and final display K separately.

| Change one factor per run | Hypothesis and check |
|---|---|
| Sentence, paragraph, section, fixed tokens, heading-aware, semantic or adaptive boundaries | Structure may retain conditions. Compare coverage and build time. Defer costly variants. |
| Fixed 128, 256, 512 or 1,024 tokens | Smaller units may favor facts, larger ones contextual tasks. Hold tokenizer and overlap fixed. Skip unsupported lengths and log truncation. |
| Embedding model, then language pair | Overall leaders may miss Korean evidence. Compare paired hit rates and memory. |
| Raw query, normalization, Korean morphological analysis, translation assistance | Compare each against direct retrieval with identical intents. Audit entity preservation. |
| Fusion, candidate depth, then optional reranking depth | Extra ranking work may improve first hits at higher latency. |
| K in 1, 3, 5, 10, then rejection rule | Additional results may raise recall and distract readers. Plot precision and coverage. |
| Passage, paragraph or section display | More context may improve verification. Freeze rankings and time the task. |

Run literal and ranked baselines first. Prioritize language and chunk tests over a full factorial study. Follow up on model by size interactions only when justified.

### Language protocol

Pair English and Korean formulations of each intent against the same page. Report EN→EN, KO→KO, KO→EN and EN→KO separately. Collect natural mixed queries from bilingual readers against EN, KO and mixed pages. Tag mixed phrases, attached particles (model이), technical acronyms (RAG), transliterations (임베딩), informal language and typos. Record switch points and retained entities. Report natural and deliberately perturbed cases separately. Compare each with matched single-language versions and report paired changes and counts. Separate human-written variants from translations.

Compare direct multilingual retrieval with a reviewed translation into the source language on single-language pages. Preserve originals, numbers, names and identifiers. Record translation errors, time and cost. Human translations estimate potential benefit only. Any translation experiment must stay local. Never transmit documents, queries, embeddings or source metadata.

## Scoring and calibration

For SF-04, test UI selection and enforcement for every integer 1 through 10 in all modes, including zero, fewer than K and more than K available matches. Reject out-of-range and fractional input. For ranking benchmarks use K = 1, 3, 5 and 10, with 5 primary. Macro-average by query and report slice counts. Separate unfiltered ranking from the deployed rejection policy.

**Ranking on answerable queries.** Grade each actual result by its highest contained evidence grade (zero if none). Grades 1 and 2 count as relevant. Repeated evidence can yield relevant ranks, so report redundant hits separately.

- Precision@K counts relevant ranks divided by K, padding missing ranks with zeros. Hit Rate@K averages whether any such rank occurs. MRR@K averages reciprocal first relevant rank through K, zero on misses.
- nDCG@K sums (2^grade − 1) / log2(rank + 1) through K and divides by the best ordering of all eligible units for that segmentation graded before retrieval. Report zero-ideal cases separately. Compare nDCG within a fixed segmentation because its ideal changes with boundaries.

**Coverage.** Evidence Recall@K divides distinct relevant canonical IDs covered through K by all relevant IDs in the full scoped judgments. Credit each ID once. Repeat at B for cross-segmentation comparisons and report the fraction of multi-fact tasks covering every required fact.

**Abstention.** After rejection, report correct empty responses on negatives and nonempty responses on positives, each divided by its class size. Report their complements and overall correct decisions divided by valid queries. Count system errors separately and retain them as task failures.

On development data sweep rejection rules per model and retrieval method. Choose Strict for precision, Broad for recall and Balanced for a predeclared trade-off subject to an approved false-return budget. Check all language slices. Cosine is not a probability. Allow zero to K results. With insufficient labels defer presets.

## Performance, usability and release review

Measure extraction, index construction, cold first query and warm repeat queries separately. Time from submission to usable results. Report p50 and p95 with sample counts by device, page size and cache state. Record model load, peak memory, index bytes, transfer volume and incremental cost per document and query from actual usage and dated rates. Mark unknown costs explicitly.

### Local inference feasibility on the initial Windows machine

The owner reports hardware acceleration for WebGL and WebGPU, with WebNN disabled. After approval, test WebGPU first for local embeddings, then evaluate WASM as the fallback for unsupported devices or failed initialization. Model compatibility and inference performance remain unverified. Leave browser flags, drivers and system settings unchanged.

EXP-01 received limited approval for E5-small FP32 and browser assets. The owner reports an Intel Core Ultra 5 338H (12 cores), 15.4 GB RAM and Intel Arc B370. Node.js v26.15.1 and npm 11.21.3 were verified locally. Use npm.cmd in PowerShell and preserve the execution policy. Record Windows build, Chrome version, GPU driver, power mode and available memory per run. Hardware alone establishes neither WebGPU support nor throughput.

**Before proposing installation**, identify exact candidate versions and check published Node engine ranges against v26.15.1, npm and peer constraints, Windows architecture and native binary support, build scripts and extension packaging requirements. Record supported, incompatible or unknown with sources for each candidate. A missing engine range leaves compatibility unknown. See the [proposed E5 preflight](embedding-preflight.md). No dependencies are approved. Obtain approval before external API access, installing dependencies or downloading models.

**After approval**, use an isolated Chrome profile, public local fixtures and synthetic query markers. Freeze model revision, precision, tokenizer, chunk boundaries, batch size and fixture hashes. Include short and long pages and English, Korean and mixed queries. Compare backends on the same inputs. Disclose any required configuration differences. Start network capture before setup.

| Check | Procedure and evidence |
|---|---|
| WebGPU availability | In the intended extension execution context, check navigator.gpu, request an adapter and device, then run a real embedding. Record device errors, actual execution backend, vector dimension and finite values. A silent fallback cannot count as WebGPU success. |
| WASM fallback | Force WebGPU initialization failure in the test harness without changing machine settings. Confirm automatic recovery on WASM, record thread count and compare top hits with the fixture oracle. Repeat with WASM explicitly selected to isolate fallback overhead. |
| Model loading | Time approved asset acquisition separately from initialization to inference readiness. Compare an empty cache, a fresh browser process with cached assets and an already loaded model. Record bytes and failures. |
| Document embedding | Time tokenization through final vectors separately from extraction and index assembly. Record wall time, chunk and token counts, tokens per second and any truncation or failure by page length. |
| Query latency | Record first use from activation through visible results and warm submission to visible results. Break out query embedding, scoring and rendering. Propose three fresh starts and 30 warm queries per backend. Report raw cold samples and warm p50/p95, flagging tail uncertainty. |
| Memory | Sample browser, extension and GPU process memory before activation, after load, during indexing, after repeated queries and after closing the page. Report peak and retained deltas over idle. Keep shared GPU memory separate and mark unavailable counters. |
| Offline operation | After approved provisioning, disconnect the test environment, restart Chrome and search a previously unindexed local fixture. Verify results and source jumps. Separately test missing assets offline and require an actionable error without remote inference. |
| Unauthorized transmission | Compare idle and active browser traffic, including extension workers, against a preapproved destination and purpose list. Inspect request URLs, headers, bodies, sockets and blocked attempts during setup, indexing, queries and fallback. Check for fixture markers and derived vectors. Retain only redacted findings. |

Block the local-only experiment on unexpected outbound requests or transmission of document text, queries, embeddings or source URLs. Incomplete capture is inconclusive. Offline success alone cannot establish privacy. Report each backend separately with SF-02 and SF-05 outcomes. WebGPU unavailability permits a WASM-only review. Agree on timing and memory budgets before a performance decision. Results apply only to the recorded environment.

## Task outcomes

Counterbalance live Chrome Ctrl+F and SenseFind using the discovery comparison protocol. Log Chrome version and settings. Use the same task deadline for each tool.

- Time to Verified Evidence measures elapsed time from prompt reveal to correct source confirmation, including all required facts. Report median for successful positive tasks alongside Task Success Rate (correct tasks within deadline divided by all attempts). Report correct absence decisions and their times separately, plus failures and timeouts.
- Count changed query submissions after the first per attempt. Source navigation success divides verified jumps to the intended occurrence by attempted jumps. False match rate divides inspected results with no relevant span by all inspected results. Mark zero denominators unavailable.
- Record interaction counts, relevance ratings and preference reasons.

**Proposed gates for Sarah's approval**

- Every displayed excerpt and jump must match the frozen source on supported fixtures. Stale anchors must fail visibly. No unauthorized transfers.
- Require parity with the literal fixture oracle for Exact and higher paired Hit Rate@5 than literal on held-out cross-language tasks for Semantic. Inspect mixed-query regressions separately.
- Develop Hybrid during the MVP. Release SF-07 only if it improves held-out nDCG@5 over the development-selected single method within approved latency and cost budgets. Require faster median verification without lower completion than Ctrl+F before claiming a usability benefit.
- Set numeric latency, cost and false-return limits after the development pilot and before opening held-out data. Treat small samples as directional. Report paired differences, denominators and uncertainty by page family where sample size permits.

Archive split IDs, judgments, snapshot hashes, run instructions, revision, environment, device, browser, model and tokenizer versions, seeds, configuration, rankings, timings and errors. Re-run a frozen configuration and reconcile differences. Small samples, translation artifacts, annotation disagreement and changing HTML limit transfer. Do not tune on held-out failures.

## Research register

Abstract review only. No full-text reviews completed. Linked proceedings verify publication independently of the abstract findings. Pending means venue verification remains open.

| Source and status | Question, method and finding | Limit and SenseFind test |
|---|---|---|
| [RAG](https://arxiv.org/abs/2005.11401) · [NeurIPS 2020](https://proceedings.neurips.cc/paper_files/paper/2020/hash/6b493230205f780e1bc26945df7481e5-Abstract.html) | Does retrieval help generation? Knowledge-intensive task comparisons reported QA gains. | Generated answers differ from source finding. Test retrieval alone first. |
| [BEIR](https://arxiv.org/abs/2104.08663) · [NeurIPS 2021](https://datasets-benchmarks-proceedings.neurips.cc/paper/2021/hash/65b9eea6e1cc6bb9f0cd2a47751a186f-Abstract-round2.html) | Which methods generalize? Across heterogeneous datasets BM25 remained competitive and reranking was expensive. | Cross-corpus results may differ within pages. Benchmark BM25 and timing. |
| [Late Chunking](https://arxiv.org/abs/2409.04701) · arXiv, venue pending | Can context survive splitting? Pooling after long-context encoding improved retrieval in reported tests. | Requires suitable models. Test only if context loss explains misses. |
| [RAGChecker](https://arxiv.org/abs/2408.08067) · [NeurIPS 2024](https://proceedings.neurips.cc/paper_files/paper/2024/hash/27245589131d17368cccdfa990cbf16e-Abstract.html) | Can errors be isolated? Module diagnostics across eight systems identified trade-offs. | Long answers differ from excerpts. Separate any later generation audit. |
| [MMTEB](https://arxiv.org/abs/2502.13595) · [ICLR 2025](https://proceedings.iclr.cc/paper_files/paper/2025/hash/fc0e3f908a2116ba529ad0a1530a3675-Abstract-Conference.html) | Does scale predict multilingual quality? Model comparisons showed task-dependent strengths. | Aggregate rankings cannot select a Korean model. Test matched intents. |
| [Rethinking Chunk Size](https://arxiv.org/abs/2505.21700) · arXiv, venue pending | Do sizes transfer? Fixed-size comparisons across models favored short units for facts and longer ones for context. | Dataset dependence limits transfer. Stratify by intent. |
| [Systematic Analysis](https://arxiv.org/abs/2601.14123) · [ECIR 2026 record](https://doi.org/10.1007/978-3-032-21321-1_9), publisher check pending | Is overlap useful? Natural Questions pipeline sweeps found added indexing cost without measurable benefit. | One QA setup. Compare zero overlap before adding it. |
| [Adaptive Chunking](https://arxiv.org/abs/2603.25333) · [LREC 2026](https://aclanthology.org/2026.lrec-1.903/) | Can document metrics guide splitting? Multi-domain selection improved downstream RAG results. | Answer quality differs from retrieval. Test only after simple baselines. |
| [Code-Switching IR](https://arxiv.org/abs/2604.17632) · [ACL Findings 2026](https://aclanthology.org/2026.findings-acl.636/) | Does mixing affect ranking? Human-annotated and broader benchmark comparisons found degradation across retrievers. | Local language pairs need validation. Measure mixed-query gaps. |
| [When Is Complex Chunking Worth It?](https://arxiv.org/abs/2608.16586) · arXiv, venue pending | Does complexity pay? Eight strategies across corpora and models showed inconsistent gains and differing costs. | Corpus scale differs. Compare quality and memory together. |
