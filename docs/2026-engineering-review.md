# SenseFind · 2026 engineering review

December 31, 2026 · Reviewed code [3f534eca](https://github.com/syp-codes/Sensefind/commit/3f534eca7e0f5a2ecb38a95273a6ec652ddc78b5) · Product Owner Sarah Park

## Closeout decision

Keep the unpacked HTML prototype as the reproducible engineering baseline. Exact is the default. Semantic is experimental and continues to embed the target passage alone (A). Heading context (B) is a candidate for independent comparison. No product behavior, model, filter, permission or rejection rule changes in this review.

| Question | Evidence at close | Decision |
| --- | --- | --- |
| Can a reader search and return to the source? | Chrome checks covered literal and multilingual search, verified highlights, stale anchors and tab restoration. | Retain the prototype for controlled tests. |
| Can a reader trust the first result or an apparent answer? | Direct evidence ranked first for 29/48 answerable development prompts. All 24 negative prompts produced results. | Keep relevance and abstention open. |
| Does this save real readers time? | Product Owner QA found defects. There is no independent bilingual benchmark or controlled reader study. | Require human evaluation before product claims. |

## What was built

| Milestone | Technical decision and consequence |
| --- | --- |
| [EXP-01](embedding-preflight.md), [EXP-02A](exp-02a.md), [EXP-02B](exp-02b.md), [EXP-03A](exp-03a.md) | Established local inference, scaling and calibration harnesses. A universal similarity cutoff lost multilingual evidence. Historical thresholds stay disabled. |
| [MVP-01 and 01.1](mvp-01.md) | Manifest V3 side panel with literal search, optional Match case, main content first, total counts and selectable K=1–10. Exact requires no model. |
| [02A-1](mvp-02a-1.md) and [02A-2](mvp-02a-2.md) | A panel-owned worker loads packaged assets. The isolated page script keeps DOM references and maps visible text to document revisions and UTF-16 intervals. |
| [02A-3](mvp-02a-3.md) and [3B](mvp-02a-3b.md) | Keep paragraphs when possible. Split long input at sentence or grapheme boundaries. Verify the real 512-token budget with prefixes and special tokens. Zero overlap, tail redistribution off. Median chunking time fell 64.2% on the historical 11-paragraph fixture only. |
| [02A-4](mvp-02a-4.md) and [4B](mvp-02a-4b.md) | Reuse a transient, exhaustive index of normalized 384-dimensional vectors. The panel tries WebGPU batches of eight with serial WASM fallback. Document length alone did not justify an automatic switch. |
| [02A-5](mvp-02a-5.md), [5.1](mvp-02a-5-1.md) and [5.2](mvp-02a-5-2.md) | Explicit Semantic selection, progress and cancellation. Revalidate source text and anchors before highlighting. Keep completed display state per tab during panel lifetime. Release the departing worker and index. A new Semantic query after return rebuilds the index. |
| [02A-6](mvp-02a-6.md) | Screen interface paragraphs before Semantic indexing. Keep the original span and check multiple visible ranges when a hidden descendant intervenes. A whole-region rule can remove useful evidence. |
| [02A-7](mvp-02a-7.md) and [02A-8](mvp-02a-8.md) | Froze a multilingual development set and compared four embedding inputs. Only the experiment package adds context. Production ranking, display text and evidence IDs stayed fixed. |

The [architecture records](architecture.md) describe the decisions. A toolbar action grants access to the active tab. The panel sends a query to the appropriate local path. Semantic uses multilingual E5-small FP32 with separate query and passage prefixes, mean pooling and cosine-equivalent dot products. The page resolves the selected original interval and applies CSS highlights. A failed source check requires a new search. No server, remote inference, saved document index or account is required.

## Reproduce the prototype

The recorded Windows machine has an Intel Core Ultra 5 338H, 15.4 GB RAM and Intel Arc B370. The closeout used Node 26.15.1 and headless Chrome 159.0.8154.113. This is one machine. The manifest minimum of Chrome 116 is not a tested compatibility range.

1. Use the reviewed revision and the six already provisioned files in [the pinned inventory](../experiments/e5/assets.mjs). A clean checkout alone supports Exact. It lacks the Semantic assets. Follow the [execution amendment](embedding-preflight.md#execution-amendment) for provenance. Provisioning requires separate authorization.
2. From the repository root, run `node scripts/prepare-index.mjs`. Finish packaging before testing. The script verifies the inventory and creates ignored packages. No installation or fetch was needed at closeout.
3. In a test Chrome profile load unpacked `dist/index-test` for both modes. The raw `extension` folder supports Exact. `dist/index-missing` is a failure control. Avoid using the experimental context package as the baseline.
4. Run `node tests/chrome.mjs --fixture`, open the printed loopback page and activate the toolbar. Select the second repeated “Alpha trial” match. Verify its location, switch tabs and return. On a second explicitly activated tab test Semantic and confirm the selected text is present in the source. Stop the fixture server before automated runs.

The generated package contained 18 files totaling 509,867,049 bytes on this checkout. The local runtime and model assets matched the source inventory byte for byte. The packaged application files matched the extension source except for the expected manifest CSP. Local script, worker and connection origins are restricted to self, with WASM compilation enabled. Permissions are exactly `activeTab`, `scripting` and `sidePanel`, with no host permissions.

## Closeout verification

Run the following checks from the repository root, one Chrome process at a time. Use the normal package prepared above. The relevance repeat writes an ignored log. The last command reads archived experiment results without running a new A/B study.

```powershell
node tests/chrome.mjs --relevance
node tests/relevance-report.mjs dist/relevance-repeat.jsonl
node tests/chrome.mjs --timing
node tests/chrome.mjs --tabs
node tests/chrome.mjs --stability dynamic
node tests/chrome.mjs --content synthetic
node tests/chrome.mjs --index auto
node tests/chrome.mjs --index wasm
node tests/chrome.mjs --panel gpu
node tests/chrome.mjs --panel fallback
node tests/chrome.mjs --panel missing
node tests/chrome.mjs --panel failure
node tests/context-report.mjs experiments/mvp02a/context-v1.jsonl experiments/mvp02a/context-reverse-v1.jsonl
```

| Requirement and check | Observed on December 31 | Remaining limit |
| --- | --- | --- |
| SF-01/04 · Exact and result controls | English, Korean text, mixed inline matches, emoji, repeated occurrences, case, hidden text, total counts, keyboard selection and all K values passed. Final 1,000-paragraph miss and hit P50/P95 were 30.6/39.2 and 37.8/44.3 ms. | These are 30 samples per term after warmup. No controlled Ctrl+F comparison. |
| SF-02/04 · Semantic | WebGPU and independent WASM index checks returned the labeled passage first for 10/10 constructed queries each, including both translation directions. Panel checks covered K=1–10, mixed input and switching to Exact during initialization. | A 12-passage smoke test cannot establish quality. Semantic displays ranked passages. It cannot count all genuinely relevant answers. |
| SF-05 · Source integrity | Dynamic navigation passed repeated selections, real edits, stale clicks, reload and restricted-tab denial. Synthetic filtering retained 22/39 units. Hidden intervening text and visible range checks passed. | A changed page can require another search. Reader-facing context expansion remains open. |
| SF-01/02/05 · Sessions and recovery | Switching between Semantic K=3 and Exact K=4 restored the controls, ordered results, selected source and highlight. A background edit and reload rejected stale data. Closing a tab removed its entry. Simulated WebGPU failure reached WASM. Missing weights and dual failure left Exact usable. | One open panel on one machine. No live driver fault or cross-device validation. |
| SF-03/06/07 · Unfinished requirements | The interface is English. Relevance controls and Hybrid are absent from the product. | Korean and mixed retrieval do not establish Korean interface parity. |

**Test failure retained.** The first `--panel failure` run stopped before the backend scenario at the shared stale-click check. The previous click had selected the same result. The helper could accept its existing success text before the new reply. The only code edit in this closeout changes [the test](../tests/chrome.mjs) to wait for the error state, require the page-change message and confirm the stale highlight stays absent. Two subsequent dual-failure runs passed. The affected Exact, index and other panel checks also passed after that edit.

**Local processing evidence.** The worker disables remote models and browser model caching. Its fetch guard permits only five specific packaged asset URLs via GET and rejects redirects. The panel uses a local worker. Index tests attached to the workers, blocked remote HTTP(S) and WebSocket URLs and reported no unexpected monitored traffic. Page and panel checks used loopback fixtures. This evidence covers monitored interactions. It does not cover every Chrome process, physical network disconnection or all third-party library behavior. A complete distribution privacy audit remains open.

## Evidence audit

### What the samples measure

| Evidence class | Scope | Interpretation |
| --- | --- | --- |
| Synthetic engineering checks | EXP-01/02A, Exact fixtures, runtime, chunking, index and panel smoke tests | Verify specific outputs, resource observations and failure handling. Repeated runs, nested corpus sizes and translated prompts do not add independent readers or documents. |
| Historically held-out synthetic split | EXP-02B used disjoint development and test intents. The policy was frozen before test inference. Developers wrote both splits and saw their structure. Each split has 20 positive intents in three formulations and 15 negative prompts. | At 1,000 passages raw Semantic and Hybrid each hit 52/60. Both returned results on 15/15 negatives. This exposed test split is retired to regression use. There was no independent custodian or bilingual validation. |
| Diagnostic development | EXP-03A reused development rankings. The article used in 5.1 and 6 was already known from QA. Filtering rules changed after inspection. | Useful for explaining defects. Replaying one article or rechecking a fitted threshold cannot establish out-of-sample quality. |
| Paired development comparison | 02A-7/8 used four AI-authored research briefs, two per document language, based on public summaries. Six intents per brief were expressed in English, Korean and constructed mixed language. | 72 prompts represent 24 intents across four page families. A single AI author supplied the judgments. Labels cover the fixtures, without independent adjudication. The original papers, long articles and natural query distributions remain untested by this comparison. |
| Human observations | Sarah's manual QA identified login links, weak evidence, unrelated results and lost sessions. Conditional engineering approvals cover the documented checks. | These observations guided regression cases. No independently human-validated retrieval results, reader completion rates or demand estimates are available. |

The [EXP-02B validator](../experiments/e5/b-verify.mjs) checked the normalized performance log and both stored splits against the freeze. It reported zero changed repeat IDs and zero paired backend top-ID differences. The [EXP-03A audit](../experiments/e5/exp-03a.mjs) rechecked calibration on development data only. Neither check created fresh evidence.

### Current development metrics

The closeout rerun matched all 72 archived full rankings and all 720 cosine scores at recorded precision. Four fresh worker searches took 9.114, 6.402, 5.689 and 5.688 seconds in page order. The 72 warm searches had P50 30.2 ms and P95 39.8 ms from panel search entry through DOM population. Browser launch, paint and human verification time are outside these measurements.

| Passage-only outcome | Value | Denominator or definition |
| --- | ---: | --- |
| Hit@1 / @3 / @5 | 70.83% / 91.67% / 93.75% | 34 / 44 / 45 of 48 positives, including supporting context |
| Direct@1 / @5 | 60.42% / 87.50% | 29 / 42 of 48 with direct evidence |
| Precision@5 / Recall@5 | 31.25% / 82.64% | 75 credited ranks in 240 slots. Recall is the mean of per-query coverage before filter losses. |
| MRR@5 / nDCG@5 | .7993 / .7562 | Binary first hit and graded rank quality on positives |
| False returns | 100% | 24/24 negative prompts returned five passages, with no rejection policy |

There were just ten indexed units per page. A five-result list covers half the candidates. English, Korean and mixed Hit@1 were 12/16, 11/16 and 11/16. Korean queries on English pages hit first in 4/8 versus 7/8 on Korean pages. Topic and source language vary together. Report the denominators alongside the scores.

### Experiments that changed the recommendation

- **Ranking and abstention.** The EXP-02B shared Semantic cutoff reduced Korean hits from 16/20 to 3/20 and mixed hits from 18/20 to 9/20. The Hybrid cutoff exceeded the best possible contribution from one ranked list. A fusion score alone is a poor basis for rejecting single-source evidence. No settings were calibrated for users.
- **Scale and startup.** Earlier short-text throughput favored GPU batching at larger sizes, but the 4B serial 1,000-chunk trials included a 120-second WebGPU timeout and a WASM process exit without a phase record. Cause of the exit remains unknown. Keep failures in denominators. Browser working sets cannot isolate GPU memory. Long-document reliability, device loss and lower-memory hardware need fresh tests.
- **Content eligibility.** The optional `--content cached` check repeated the [02A-6 offline replay](mvp-02a-6.md#reproduction) from two hash-verified test-cache entries. It excluded 88/365 paragraphs and removed the first-ranked login link. The Korean evaluation question still missed the target at five. A clean checkout lacks that cache. The 02A-7 clock credit in the footer was unreachable for all three formulations. Ranking cannot recover an excluded span.
- **Context.** Rechecking both archived 02A-8 orders reproduced identical rankings. B reached 44/48 direct answers and nDCG@5 .7972, but Hit@5 fell to 44/48 and English Hit@1 fell from 12/16 to 9/16. All three new direct hits came from one clock-distance intent. One English ozone answer fell to sixth. C and D reached 43/48 each. Neighbor text can credit the wrong target. All strategies returned results on all negatives. Keep A while testing B independently.

## 2027 independent evaluation protocol

**Proposed for Sarah's approval. No independent run has occurred.** The decision is whether B merits replacing A for further product testing. The main reader outcome is finding a direct answer in the first five results. No-answer detection, different filters, model selection, Hybrid and display expansion are separate experiments.

### 1. Keep an independent split

Assign a custodian outside ranking development. Use an open development pilot to settle instructions, timing budgets, sample size and software. The custodian then selects unseen public HTML under confirmed reuse rights. Record attribution, license, date, content digest, extraction version and a stable local snapshot. Keep restricted material, raw queries, source metadata and embeddings on device. Exclude personal or confidential study material. Do not commit the sealed corpus or identifiable participant records.

Group translations, publishers' alternate layouts, revisions, near duplicates, research topics and related questions before splitting. Exclude all 2026 evaluation families, the Wikipedia QA page, every pilot family and all documents used to debug the runner. Screen for overlap before any ranking. Use replacement rules set in advance for inaccessible or unlicensed pages. Never replace a document because of a poor result.

Start with the [evaluation plan's provisional six pages and 36 prompts](evaluation-plan.md#benchmark-phases-and-judgments) for a directional comparison. Select two English, two Korean and two bilingual pages from six independent families. Include research methods, evidence tables, explanatory prose, exceptions and plausible nearby distractors. Cover both short and long pages, explicit and sparse headings, repeated section labels and important text outside the main body. Within each language group include one page requiring a paragraph split. Log length and heading density before scoring.

For each page collect one answerable intent and one plausible absent intent. Elicit English, Korean and natural mixed wording for each. This totals 18 positive and 18 negative prompts across just 12 intents. If that is insufficient for the agreed uncertainty bounds, increase independent families using disjoint pilot estimates **before** opening the test. Six families alone cannot establish release safety.

### 2. Author and judge before retrieval

- Recruit bilingual students and document-intensive knowledge workers to express real reading tasks without seeing results. Record the sought fact, entity, timeframe, conditions, source language, natural wording and any translation or editing. Preserve identifiers and code-switch points. Separate natural mixed phrasing from prompted variants. Have a bilingual reviewer confirm equivalent intent across versions.
- Include paraphrases, exact identifiers, numerical comparisons and multi-fact tasks. A negative should share a topic with the page while lacking the requested entity, date, population or condition. An answer available only on another page is absent. Resolve ambiguity before locking the set. Record excluded cases and reasons.
- Require **two independent bilingual human judges**, separate from the ranking team and blind to variant outputs. Each reads the full visible snapshot before filtering, labels every evidence unit, and independently verifies each negative. Map minimal spans to stable source IDs, heading paths and original UTF-16 offsets. Group equivalent spans under one evidence ID. Mark all required facts separately. A third reviewer adjudicates conflicts before retrieval. Archive agreement, disagreements and rationale. No AI-only labels qualify.

| Grade | Rule | Example for a question about enrollment |
| --- | --- | --- |
| 2 · Direct | The target supplies the requested fact and necessary qualifier in the scoped source. | “The trial enrolled 42 adults.” |
| 1 · Supporting | Helps interpret the question or a fact but cannot answer it alone. | Eligibility criteria naming the adult cohort without its size. |
| 0 · Irrelevant | No useful evidence, even if wording or numbers match. | “Follow-up lasted 42 days.” |

Unanswerable cases have no sufficient evidence set. Keep any topical supporting spans in the annotation record without turning them into positive answers. For multi-fact prompts report both any direct hit and complete fact coverage. Unjudged units are unknown. Resolve them before lock or flag the affected metrics as unavailable, especially recall.

### 3. Lock and run A against B

1. Before developers see held-out inputs, sign and date a manifest with the custodian and Sarah. Include code and asset revisions, snapshot and judgment hashes, candidate and token limits, seeds, execution order, device, allowed exclusions, error policy, metrics and decision rules. Record approved improvement, per-language regression, latency, memory and false-return limits. Missing limits block a promotion decision.
2. On pilot data verify that the runner accepts arbitrary sealed documents and variable candidate counts. The 2026 harness assumes ten indexed units and contains visible fixture expectations. Reuse its scoring definitions, not its fixed dataset or size assumptions.
3. Use identical filtered target IDs, original text, tokenizer, zero-overlap chunking, E5-small FP32, pooling, normalization, backend and exhaustive cosine ranking. Break ties in source order. A embeds the target. B prepends the accepted heading path, nearest heading first for budget priority, root first in the final string. Never duplicate the target heading or truncate a target to add context. Count prefix and special tokens within 512. No neighboring evidence, reranker, rejection, translation service or query-specific exceptions.
4. The custodian runs the locked pair locally once per query on identical snapshots, counterbalancing order across families. Keep a literal reference for the separate Semantic gate. Score only the displayed target at K=1, 3, 5 and 10. Verify source navigation, highlight and filtering losses. Preserve timeouts and errors as task failures. An error is never a correct abstention. Keep repeated performance trials separate from relevance sample counts.
5. Reveal both results together after checks. No changing prompts, labels, cutoffs or implementation in response to scores. Record protocol failures and retire compromised families. A revised system needs a fresh independent set.

### 4. Decide with paired evidence

Primary endpoint is the paired B minus A change in Direct@5 on positives. Also report Hit@1/3/5, direct first hits, nDCG@5, MRR@5, Precision@5, exhaustive Recall@5, complete fact coverage and irrelevant headings first. Use [the existing formulas](evaluation-plan.md#scoring-and-calibration). Keep pre-filter evidence in denominators. Count negative false returns, correct empty responses, errors and positive empty lists separately. Both A and B currently return results whenever candidates exist.

Report wins, losses, ties, denominators and raw paired changes by query language, evidence language and direction, including mixed language and English regressions. Average variants within intent and intents within family. Use paired family-level resampling for uncertainty when enough independent families exist. Publish raw family outcomes for small samples. Never count translations or timing repeats as independent. Compare P50/P95 warm latency, cold startup, index time, input tokens, memory and failures under matching conditions.

Promote B only if the locked direct-coverage improvement rule and all language, navigation and resource guardrails pass. Keep A if any gate fails or evidence remains inconclusive. Neither outcome authorizes release.

## 2027 product priorities

Proposed sequence for Sarah's decision. Dates, staffing, recruitment and expenditure remain unapproved.

| Priority | Reader problem | Next decision and evidence |
| --- | --- | --- |
| First · multilingual relevance | A bilingual reader may get a title or the wrong comparison first. | Run the independent A/B protocol. Inspect direct coverage and first-rank losses by direction. Audit lost footer credits and research links separately. |
| First · user validation | Faster inference may still leave a reader checking the wrong passage. | Observe consenting bilingual students and document-intensive workers on public HTML. Counterbalance comparable tasks against live Ctrl+F. Measure time to verified evidence on successful positives, success across all attempts, reformulations and correct absence decisions. Revisit scope if readers mainly need PDF. |
| First · no-answer detection | An absent answer currently produces plausible distractions. | On separate development data compare a return-all baseline with calibrated abstention. Agree on the cost of missing a valid answer versus a false return. Validate on new matched negatives and positives by language. Distinguish insufficient evidence from permission, loading and execution errors. |
| Next · context expansion | A reader needs the qualifier beside a result. | Evaluate optional surrounding sentences or paragraphs while keeping the ranking and original highlight fixed. Test complete fact verification, stale anchors and keyboard access. This is a display experiment independent of embedding context. |
| Next · Hybrid | Literal identifiers and paraphrases require different signals. | Compare BM25, dense and Hybrid on fixed evidence and candidate depths. Keep Exact independent. Separate rank fusion from rejection and report identifier, numeric and cross-language losses. |
| After calibration · relevance control | Readers need predictable control over missed and distracting results. | Keep Strict, Balanced and Broad hidden until nested result sets, practical differences and reader comprehension are demonstrated. Keep K and context size independent. |

## Technical debt and release criteria

The prototype is suitable for controlled testing. Public release requires evidence and a separate decision from Sarah. Track each item with an owner, dated evidence and any explicitly accepted exception.

- **Retrieval and trust (SF-02/06/07).** Require independent bilingual review, higher paired cross-language Hit@5 than literal under the approved protocol, acceptable direct evidence and no disallowed language regression. Validate absent-answer behavior against preapproved budgets. Keep Semantic experimental while rejection remains unvalidated. Gate Hybrid on independent nDCG@5 improvement over the locked best single method within cost limits. Keep unvalidated controls hidden.
- **Reader outcomes and accessibility (SF-01/03/04/05).** Preserve Exact parity on the fixture oracle, original highlights, K=1–10 and visible stale or denied states. Verify English and Korean UI parity, focus, keyboard and screen readers. Require a lower median time to verified evidence without reduced task success before claiming an advantage over Ctrl+F.
- **Reliability and resources.** Test long pages, edits during indexing, dynamic layout, multi-window transitions, tab closure, cancellation, device loss and clean recovery. Background changes can invalidate valid results. Panel state grows with searched tabs. The model package is large and new Semantic queries after switching tabs can rebuild the index. Validate on approved additional devices and browser versions against frozen cold, warm, memory and failure budgets. Separate driver caches from persistent application data.
- **Privacy and distribution.** Verify zero unauthorized transfers, explicit activation, local retention boundaries, clean offline startup with provisioned assets and no remote fallback. Recheck [Chrome Web Store policies](https://developer.chrome.com/docs/webstore/program-policies/policies), [MV3 remote-code guidance](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code), CSP, packaged code, dependency and model notices, permissions, disclosures and consent before distribution. The current manifest version and Exact-focused description need release review. Verify install, update, removal, rollback, release notes and support contact.

The first 2027 decision is to approve or revise the independent study design and appoint reviewers. No product variant, external service or public release is approved by this report.
