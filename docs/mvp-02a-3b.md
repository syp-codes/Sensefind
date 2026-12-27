# MVP-02A-3B · Chunking performance review

2026-12-27 · Sarah Park granted an engineering pass within the documented test scope. See ADR-006. Short-tail redistribution remains disabled by default.

## Protocol

Run `node tests/chrome.mjs --chunks` with existing local E5 assets. Chrome 159.0.8154.113 ran the frozen 02A-3 algorithm, density-guided algorithm and optional redistribution in one panel worker. One warmup per mode verified each emitted token count through the tokenizer with truncation disabled. Twenty measured trials per mode rotated through six orders. Timings include instrumented encode calls and segmentation. Excludes worker setup, extraction, transfer and assertions. P50 averages the two middle samples and P95 is nearest rank. Compare within this run because historical timings vary considerably.

The input is the unchanged 11-record 02A-3 fixture. SF-02 preprocessing and SF-05 source tests passed. All variants produced 20 chunks. Checks covered deterministic IDs, headings, gapless zero-overlap UTF-16 intervals, grapheme integrity, repeated inline markup, exact reconstruction, adjacent context DOM spans and stale rejection. Every timed output matched its verified warmup. No embeddings or retrieval quality measurements.

## Algorithm and risks

Estimate a stride from original UTF-16 length and the complete passage token count. Four overhead tokens are a heuristic only. Encode each candidate with the actual passage prefix and special tokens. Cache counts by end offset until the start moves. Probe the previous boundary for a one-token overrun and otherwise back off by binary search. Never infer a fit from an estimate. Keep sentence boundaries unless a sentence itself overflows. An over-budget single grapheme fails explicitly.

A fixed stride can underfill chunks on uneven text and does not guarantee maximal packing. Encoding the full paragraph still costs time and temporary memory. Short tails below 64 tokens trigger an optional last-pair experiment. Prefer an internal sentence boundary, then whitespace at a grapheme boundary, then a grapheme boundary near the midpoint. Accept only when both exact counts fit and the smaller count improves over the old tail. The first midpoint-only trial split an English word. A regression check now enforces a space boundary on the fixture. No general word integrity guarantee for grapheme fallback.

## Exact Search controls

Run `node tests/chrome.mjs --timing --exact-control` with `--02a2` for A and without it for B. The uncommitted 02A-2 source was reconstructed by reversing the known optional raw mapping changes. The diff was checked. Both use the same remaining Exact files, package path, extension ID, Chrome version and synthetic 1,000-paragraph fixture. Each process used a fresh profile, three warmups and 30 measured submissions per query. All four runs passed SF-01, SF-04 and SF-05 browser checks.

| Order | No match P50 / P95 ms | 1,000 hits P50 / P95 ms |
| --- | --- | --- |
| A | 12.4 / 20.7 | 14.5 / 19.4 |
| B | 12.6 / 16.9 | 14.7 / 20.1 |
| B | 13.0 / 19.2 | 15.2 / 18.5 |
| A | 13.1 / 19.3 | 15.2 / 20.9 |

The mean of run medians rose by 0.05 ms for misses and 0.10 ms for hits. Two runs per arm cannot establish equivalence. No chunking module was loaded during these measurements.

## Final worker measurements

| Mode | Encode calls | Encode median ms | P50 ms | P95 ms | Maximum ms | Post-GC heap delta bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | 239 | 1314.15 | 1315.35 | 1445.1 | 2339.5 | 130580 |
| Optimized | 38 | 469.95 | 471.35 | 488.4 | 491.2 | 162384 |
| Balanced | 40 | 471.10 | 472.00 | 495.3 | 499.3 | 164968 |

Median reduction 64.2% exceeded the proposed 50% fixture goal. Encode calls fell 84.1%. Timers show almost all compute inside encode. The 200-sentence English paragraph remains the largest cost. Heap deltas use the same initial 85,712,876-byte Worker JS heap after tokenizer setup. Samples followed warmup in table order and retained the last result. Shared runtime growth confounds comparisons. These are neither isolated allocation costs nor peak process measurements.

| Paragraph | Original calls / median ms | Optimized calls / median ms | Balanced calls / median ms | Original and optimized tokens |
| --- | --- | --- | --- | --- |
| Heading | 1 / 0.1 | 1 / 0.1 | 1 / 0.1 | 6 |
| Inline 1 | 1 / 0.1 | 1 / 0.1 | 1 / 0.1 | 11 |
| Inline 2 | 1 / 0 | 1 / 0 | 1 / 0.1 | 11 |
| 511 | 1 / 11.1 | 1 / 11.05 | 1 / 11.25 | 511 |
| 512 | 1 / 11.4 | 1 / 11 | 1 / 11.25 | 512 |
| 513 | 28 / 139 | 4 / 33.6 | 6 / 39.45 | 512, 5 |
| English | 37 / 674.7 | 4 / 210.75 | 4 / 208.1 | 509, 509, 197 |
| Korean | 25 / 46.7 | 3 / 13.25 | 3 / 13.1 | 509, 221 |
| Mixed | 26 / 118.95 | 3 / 37.75 | 3 / 37.5 | 505, 505 |
| Emoji | 71 / 44.3 | 5 / 9.4 | 5 / 9.4 | 509, 509, 509, 173 |
| Inline long | 47 / 269.85 | 14 / 142.7 | 14 / 140.1 | 512, 347 |

Zero denotes timer resolution. Original and optimized total 7,082 tokens with median 507. Balanced changed only the 513 input to 259 and 259, totaling 7,083 across the fixture. Re-tokenization at a new boundary can change counts without changing text. Keep balancing disabled pending wider evidence. This synthetic result does not establish reader benefit or long-document performance.
