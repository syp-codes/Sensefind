# MVP-02A-9B · Human annotation pilot

January 2, 2027 · Baseline `265187bb307b7a95dd9496b801517b8a4a0937be`. The [9A protocol](mvp-02a-9a.md) and frozen dataset remain in force. This guide replaces worksheet interaction steps 2–5 only.

## First-use observation

Open `.review-9a/review.html` in a clean, offline Chrome profile with sync and cloud language services off. Regenerate locally with `node tests/review.mjs` if needed. Ask a first-time reviewer to complete only the synthetic practice using the page. Offer no verbal hints. Stop before starting real review. Record completion, time to first registered passage, any wrong turns and whether assistance was needed. Keep observations local. A pass requires the practice confirmation without outside help. Record assisted attempts separately. Practice provides no independent relevance labels.

## Reviewer workflow after eligibility clearance

1. Use a separate private browser profile and unique alias per reviewer. Start real review or enter the same alias and resume your local draft or JSON. Reload to switch reviewers. An adjudicator should work under a distinct alias, entering the resolved judgments in a fresh review and documenting each resolution.
2. Compare all three questions for meaning, qualifiers and natural wording. Flag problems in notes and leave equivalence unchecked. Read the entire source pane. Choose Yes only for sufficient evidence. Choose No after checking the full scope including alternative terms. Not sure leaves the answer unresolved.
3. Select the smallest useful passage in one block. Verify its preview, language, grade and fact. Click **Add Evidence** and check the confirmation and listed quote. Repeat for every occurrence. Reuse a fact only for interchangeable evidence within that intent and grade. Offsets are half-open UTF-16 positions within the normalized block. Remove and reselect mistakes. Use grade 1 for partial material when necessary facts are missing.
4. Explain the judgment and confirm exhaustive review. If evidence is missing from the source, document its location and quote, leave completion unchecked and refer it to the custodian. Use the incomplete ID list to revisit judgments. Progress covers reviewer fields only. Independent validation and approval remain required.
5. Export JSON regularly and before leaving. Keep files on this device outside synced folders. The custodian retains separate judge1.json, judge2.json and final.json files as specified in 9A. Optional autosave stores judgments including quotes in browser local storage by revision and alias. It starts off each session. Resume explicitly before re-enabling it. Disabling leaves the draft intact. Clear removes only that stored copy. Use a separate profile because aliases do not authenticate users. File storage may be unavailable or lost after a profile or path change.

## Verification

| Requirement | Check | Outcome |
| --- | --- | --- |
| SF-02 · First-use workflow | Chrome synthetic selection, preview, confirmation and practice completion | Automated pass. Unassisted human trial pending. |
| SF-05 · Evidence integrity | Chrome emoji boundaries, grade, fact creation and reuse, malformed import, export Blob and File resume | Passed on development data. Download destination and manual reopen still need checking. |
| SF-02/05 · Completeness | Incomplete and conflicting judgments, reviewer separation, draft resume and clear, validator rejection | Passed. No sealed evaluation or authorization. |

Run `node tests/review-check.mjs` for the synthetic and exposed development checks. No retrieval comparison applies to this worksheet-only change.
