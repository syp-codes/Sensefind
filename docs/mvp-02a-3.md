# MVP-02A-3 · Tokenizer-aware paragraph chunking

2026-12-27 · Sarah Park granted an engineering pass within the documented test scope. ADR-005 records this baseline. The current harness includes the frozen baseline in the [02A-3B comparison](mvp-02a-3b.md).

## Reproduction and contract

Run `node tests/chrome.mjs --chunks --timing` from the repository root with existing E5 assets and Chrome. The test copies the Transformers.js 3.7.2 browser bundle and local E5 tokenizer JSON files into ignored dist/chunk-test. Only the test manifest enables self connections for packaged assets. A panel-owned module worker uses local-only AutoTokenizer. No ONNX weights, inference, index or search UI participate. Run `node tests/chrome.mjs --timing` separately for the normal Exact extension.

Capture with `senseFindSource.capture({mapOriginal:true})`. Send paragraph records to the worker and keep DOM references in the source frame. Chunk IDs append half-open original UTF-16 offsets to the revision-scoped paragraph ID. Each chunk preserves heading level, path, priority and verbatim visible text. Use resolveOriginal with the same snapshot, paragraph ID and offsets. Expansion takes adjacent intervals within that paragraph. Reject stale results. Exact continues to use normalized offsets and skips raw mapping.

Count the complete `passage: ` input with special tokens via encode. Headings stay metadata. Preserve fitting paragraphs. Probe sentence ends with exponential search and binary refinement, falling back to grapheme boundaries for a single oversized sentence. Emit only verified fits, with no overlap. Nonmonotone tokenization can leave spare capacity. An indivisible over-budget grapheme throws. Never decode tokens to reconstruct the source. A future embedding consumer must use identical formatting and recheck length.

## Chrome 159.0.8154.113 observations

SF-02 preprocessing and SF-05 mapping passed on 11 synthetic records including a heading. All 20 chunks reassembled exactly, with unique IDs, no gaps, intact graphemes, correct headings and matching DOM ranges for both chunks and expanded context. Stale resolution failed closed. Token counts were cross-checked through the tokenizer call with truncation and padding disabled.

| Fixture | Tokens per emitted passage |
| --- | --- |
| Heading and two repeated inline paragraphs | 6 / 11 / 11 |
| 511 and 512 inputs | 511 / 512 |
| 513 input | 512, 5 |
| English, 200 sentences | 509, 509, 197 |
| Korean | 509, 221 |
| Mixed Korean and English | 505, 505 |
| Emoji and combining marks | 509, 509, 509, 173 |
| Oversized inline sentence | 512, 347 |

The boundary fixture incurred four tokens of overhead. Total 7,082 tokens, mean 354.1, median 507, range 5–512. The 513 case illustrates a tiny tail. Zero overlap can split evidence.

Worker compute times in ms after tokenizer initialization were 3147.5, 3051.0, 3046.1, 3048.8, 3048.8 and 3082.6. Median of the last five was 3048.8. Excludes extraction, messaging and verification. The final pass spent 1576 ms on the English fixture alone. Repeated encoding is a scaling risk. Profile fewer boundary probes before larger trials. Very large paragraphs can allocate large temporary arrays. Locale-fixed sentence segmentation may misread abbreviations and mixed punctuation.

The first instrumentation attempt failed to discover the worker. CDP panel auto-attachment enabled post-GC worker heap measurements. Used JS heap rose from 85,710,636 to 85,878,576 bytes (+167,940) with the final output retained. Includes runtime effects and excludes peak allocations, DOM, panel and process memory.

SF-01 and SF-04 passed all existing Chrome groups. No HTTP(S) requests observed during monitored interactions. Worker network monitoring began after tokenizer initialization. No independent full-device traffic audit. Two ordinary Exact runs used the 02A-2 method (1,000 added paragraphs, three warmups and 30 samples).

| P50 / P95 ms | 02A-2 runs | 02A-3 runs |
| --- | --- | --- |
| No match | 26.2 / 43.2 and 27.3 / 40.7 | 27.9 / 38.8 and 28.7 / 45.3 |
| 1,000 hits | 34.3 / 39.6 and 34.5 / 37.7 | 40.6 / 45.8 and 36.4 / 41.3 |

Both hit runs were slower than the historical comparison. No causal inference or performance parity claim. Repeat interleaved comparisons before closing the regression risk. Existing CSS visibility and hidden inline Range limitations from 02A-2 remain. No retrieval quality conclusions.
