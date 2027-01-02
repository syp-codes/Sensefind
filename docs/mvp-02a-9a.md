# MVP-02A-9A · Independent retrieval evaluation preparation

**January 2 update.** Follow the [9B worksheet guide](mvp-02a-9b.md) for the current controls in manual steps 2–5. The original instructions below describe the January 1 build.

**January 1, 2027 · SF-2027-01-01-v1 · Frozen for review.** Baseline `e82d299a8312234898b54454e1b0d5e35ee3422c`. Does heading context help a bilingual reader find direct evidence in five results? The [manifest](../tests/review-manifest.json) fixes the candidate digest, order and design. No candidate search, annotation by humans, threshold selection or production change occurred. There is no authority to promote B or release either variant.

## What is on this machine

The local `.review-9a/dataset.json` holds six fresh candidate families, two distinct intents per family and three authored formulations per intent (English, Korean and mixed). The 36 prompts include cross-language searches in both directions. Each family targets one answerable and one plausible absent task. The intended balance of 18 and 18 is a design constraint awaiting verification. No answer key is provided to judges.

| Family | Task environment | Source blocks before filtering | Order |
| --- | --- | ---: | --- |
| F1 | English academic article | 70 | AB |
| F2 | English academic article | 74 | BA |
| F3 | Korean research article | 55 | AB |
| F4 | Korean research article | 140 | BA |
| F5 | Bilingual academic reference | 229 | AB |
| F6 | Paired Korean and English academic tutorial | 55 | BA |

The 623 blocks are headings and paragraphs in source order, **not** model chunks. Seven public HTML snapshots form six families. Two alternate-language lessons share one derived reading page. The private inventory includes attribution, source URLs, date, raw SHA-256 revisions, scope and draft tasks. Local `capture.py` uses the Python standard library to derive the snapshot from those saved files, collapse whitespace and remove heading permalinks. Stable P numbers are zero-based within a family. Only the resulting UTF-8 JSON with the published digest is eligible. Keep the entire folder on the authorized device. A fresh Git checkout can replay development and build the tools but cannot reconstruct the private set without the custodian's files.

**Eligibility limits.** This is a scoped prose comparison. Tables, figures, links, code listings and original layout are outside the defined block set unless represented in paragraph text. It cannot measure live-site extraction fidelity. Check every derived page against the original before admission. Two research articles have noncommercial conditions. Documentation and translation rights also need review. Access alone does not clear use. Obtain written clearance or replace ineligible families before any scoring. Check heading diversity and actual tokenizer splits per language group before admitting the set. The long-paragraph coverage requested in the [2026 design](2026-engineering-review.md#2027-independent-evaluation-protocol) has not been demonstrated.

An AI assistant selected these candidates and authored the queries after seeing source material. No reviewer independence, natural query frequency or fully independent collection can be inferred. The custodian must screen all families for topic, translation, authoring and revision overlap with past experiments, development pilots and runner debugging. Recruit bilingual readers to verify the task, qualifiers and wording, flag unnatural variants and document prompting. For strictly independent authorship, collect new disjoint reader tasks under separate custody. Replace only for documented pre-run eligibility failures. Any change requires a new version, hash, blind review and Sarah's acceptance before inference. Never repair a task after viewing results.

## Sarah's manual review

1. Appoint a custodian outside ranking development, two independent bilingual judges and a separate adjudicator. Resolve rights and source fidelity first. Use a local offline profile with sync, cloud translation and cloud spelling services disabled. Keep exports out of shared folders. Never open captured publisher markup as executable code.
2. From the repository root run `node tests/review.mjs`. Open `.review-9a/review.html` locally. Give each judge a clean session and a distinct pseudonym. Show only this form and the rubric. It contains no scores, rankings, algorithm names, suggested answers or other judgments. The source URLs are inert. The embedded data stays local.
3. Select each intent. Check all three formulations for the same entity, timeframe, conditions and meaning. If any is ambiguous or unnatural, explain in notes, leave equivalence unchecked and return for pre-run review. Read the entire right pane before deciding absence. The pane includes every scoped block before filtering. Inspect evidence beyond any initially obvious matches. If original evidence is missing, record the locator and quotation in notes and leave completion unchecked. Resolve the scope defect before lock.
4. Select the smallest sufficient text within any block, choose evidence language and grade, enter a short fact ID and click **Add P…**. Repeat for all occurrences. Use the same ID for interchangeable spans and different IDs for distinct necessary facts. Include essential qualifiers. Reuse IDs only within that intent and grade. Check the block, quote and half-open UTF-16 interval. Count offsets in the normalized source block. Never treat them as publisher HTML byte offsets.
5. Set answerability and justify the judgment, including how a plausible negative was checked. Confirm the remaining text is irrelevant only after exhaustive review. Export JSON regularly and before closing. Resume only your own file. The page has no autosave. Store the two completed exports as `judge1.json` and `judge2.json` inside `.review-9a/`.
6. The custodian runs `node tests/review.mjs compare` after both submissions. Preserve original exports. Inspect `differences.json` for answer agreement, block-grade differences and exact span/language differences. Report matching intent counts and matching blocks divided by all judged blocks before adjudication. Manually compare fact groupings and rationales even where spans agree. A third judge resolves conflicts in a separate copy, uses a distinct alias, records a resolution for each intent including agreements and exports `final.json`. No majority-by-model or silent forced balance.
7. Sarah reviews the exclusions, provenance, disagreements and sample limitations. Stop here for approval. Do not create authorization during preparation.

| Grade | Decision |
| --- | --- |
| 2 · Direct | Supplies a requested fact with its essential scope and qualifier. Mark each required fact for a multi-part task. |
| 1 · Supporting | Helps interpret evidence but cannot supply the requested fact by itself. Topical context can exist for an absent task. |
| 0 · Irrelevant | Supplies no useful information. Unmarked material receives this grade only on explicit completion. |

An answerable task must have a complete sufficient evidence set. If only some required facts exist, describe the gap and label partial material as support. Absence requires inspecting the entire frozen scope, including alternative terms and headings. Unresolved cases block scoring.

## Frozen run contract

- SF-02/04/05. Rebuild the isolated context package from the signed commit and six locally verified assets. Use the same machine, Chrome build and WebGPU batch 8 for both arms. Record hardware, runtime, code and asset revisions. No fallback mixing. Use an offline profile. Each family follows the manifest order, intents 1 then 2 and EN, KO, mixed within intent. No randomness. Search each prompt once per arm. The first query includes index construction. Separate it from warm queries.
- Use identical canonical DOM blocks, Semantic filtering, zero overlap, no tail redistribution, E5-small FP32, 384 normalized dimensions, exhaustive cosine and source-order ties. A embeds the passage. B adds its heading path, nearest first for budget allocation and root first in the encoded string. Never duplicate the heading target. Preserve the full target and enforce 512 tokens including prefixes and special tokens. No neighbor text, translation, reranking or rejection. Check every target ID and span across arms and navigate each top result.
- Primary outcome is paired B minus A Direct@5 on positives. The runner records ten ranks or all available candidates and computes Direct@1/5, Hit@1/3/5, Precision@5, MRR@5, nDCG@5, canonical Recall@5 and complete direct coverage at five. Only fully contained spans count. Grade each target by its highest contained grade. Recall deduplicates fact IDs and retains excluded facts in the denominator. Flag missing spans for boundary/filter review. nDCG uses the shared indexed pool and is null for zero ideal gain. Report that limitation separately from full-scope recall. Count any returned result on an absent task as a false return.
- Report raw paired wins, losses, ties and denominators by family, language, evidence direction and mixed wording. Average variants within intent, then intents within family. Use retained ranks for K=10 inspection. Report cold and warm timing separately, token counts, vector bytes and failures. Six families support descriptive analysis only. Peak process memory and literal reader comparisons require separate measurement. No release or promotion thresholds have been approved.
- Stop on timeout (15 minutes for the Chrome trial), unexpected network, missing response, changed pool, unexpected backend or anchor failure. Keep the start marker and local failure log, count affected attempts as failures and withhold incomplete comparisons. No automatic retry, silent deletion or credit as abstention. Reveal both arms together. Retire exposed families from future tuning and independent tests.

### Future custodian only

The reserved entry point is `node tests/chrome.mjs --paired sealed`. **Do not run it during preparation.** A future signed local `approval.json` must bind `protocol`, full clean `commit`, `device`, `signedOn`, SHA-256 hashes of the exact exported bytes under `judge1`, `judge2`, `final`, and affirmative `sarah`, `custodian`, `rights`, `humanVerified` attestations. Compare the signed record and package manually. The checks enforce consistency, not identity or cryptographic signatures. Missing approvals or incomplete labels block execution before Chrome launches. A create-exclusive start marker prevents normal reruns. Keep results and logs private. The sealed path itself remains unexecuted.

## Verification on exposed development data only

Run serially from the repository root with existing assets and Chrome.

```powershell
node scripts/prepare-context.mjs
node tests/review-check.mjs
node tests/chrome.mjs --paired dev
node tests/chrome.mjs --context --check
node tests/chrome.mjs --timing
node tests/chrome.mjs --tabs
git diff --check
```

- Chrome 159.0.8154.113 reproduced all 144 A/B rank orders from [02A-8](mvp-02a-8.md) on 72 exposed prompts. Development Direct@5 was 42/48 for A and 44/48 for B. Both returned results for 24/24 absent prompts. Six additional searches on a shortened development fixture with repeated text passed with five candidates. No new quality estimate follows.
- SF-02/05. Browser worksheet checks passed for inert markup, emoji offsets and switching intents. Unit checks covered incomplete labels, duplicate reviewers, disagreements, missing facts, equivalent spans, boundary misses and negative outcomes. The full human workflow, file export/resume and independent judgments still require manual review.
- SF-01/04/05. Token budget, Unicode, headings, Exact K=1–10, highlight navigation, permissions, stale anchors and tab restoration passed. Exact P50/P95 was 26.0/36.2 ms for misses and 32.3/40.7 ms for matches on this run. The monitored checks do not establish device-wide network isolation. No extension code, dependency or permission changed.
