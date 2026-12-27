# MVP-02A-2 · Shared source extraction

2026-12-27 · Sarah Park granted a conditional engineering pass for source extraction. See the [interleaved Exact comparison](mvp-02a-3b.md) for follow-up timing evidence.

## Contract

After explicit activation the panel injects source.js before page.js. In the isolated main frame, senseFindSource.capture() walks visible body text once in DOM order. Block boundaries and line breaks delimit passages. Inline text is combined. Landmark and heading transitions also separate passages. Native h1–h6 and ARIA headings supply levels and section paths. Leaving a sidebar restores the previous heading path.

Each paragraph carries original visible node data, searchable text with the existing whitespace rules, heading metadata, priority and a document nonce, revision and ordinal combined as its ID. Equal sentences remain distinct. Exact groups results by main, ordinary and auxiliary content, preserving DOM order within groups. The panel receives only display snippets and counts. DOM references stay in the page.

Call snapshot.resolve(id, start, end) with a half-open UTF-16 span in searchable text. For `😀 참가자  <strong>Sample</strong> size 42`, searching `참가자 Sample size` starts at offset 3 in the first text node and ends at 5 in the final node. The Range retains both spaces before Sample. Use the same snapshot for future consumers and discard it on invalidation.

Text, tree and selected attribute mutations invalidate the document revision and clear the highlight. Resolution drains queued mutations synchronously and checks the URL. Exact also rescans on selection and verifies the original occurrence. Unrelated mutations may require a refresh. CSS-only changes such as media queries can escape observation. IDs are local to the observed revision and assume stable layout. A Range spanning hidden inline descendants may include their text in DOM serialization even though extracted text omits them. No iframe or shadow tree traversal.

## Chrome regression evidence

Run `node tests/chrome.mjs --timing` with local Chrome. Chrome 159.0.8154.113 passed all six groups on both final runs.

- SF-01 and SF-04 passed case handling, Unicode, punctuation, whitespace, hidden text, main-first ordering, totals and limits 1–10.
- SF-05 passed keyboard selection, repeated paragraph navigation, inline offsets, unchanged markup, stale edits, replacement, hiding and refresh. No observed HTTP(S) traffic or uncaught errors during tested interactions.
- SF-02 prerequisite only. Direct isolated-world checks verified stable IDs across captures, unique repeated paragraphs, heading restoration, invalid bounds and immediate stale rejection. Retrieval quality remains untested.

The fixture adds 1,000 synthetic paragraphs. Times in ms cover form submission through count mutation, excluding paint. Each query had three warmups and 30 measured submissions per run.

| Query | MVP-01.1 P50 / P95 | Final run 1 | Final run 2 |
| --- | --- | --- | --- |
| No match | 26.2 / 37.2 | 26.2 / 43.2 | 27.3 / 40.7 |
| 1,000 hits | 40.0 / 42.0 | 34.3 / 39.6 | 34.5 / 37.7 |

No-match P95 rose 3.5–6.0 ms. Full snapshots retain runs for all paragraphs during search, increasing temporary allocation relative to streaming. Memory was not measured. One baseline and two final runs cannot establish causality or performance equivalence. Review the tail latency before closing the performance requirement.
