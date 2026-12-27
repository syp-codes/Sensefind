// Off the Exact path. All intervals refer to original visible UTF-16 text.
const sentences = new Intl.Segmenter('en', { granularity: 'sentence' })
const graphemes = new Intl.Segmenter('en', { granularity: 'grapheme' })
const limit = 512

export function passageTokens(tokenizer, text) {
  return tokenizer.encode('passage: ' + text, { add_special_tokens: true }).length
}

// Only accept tested boundaries. Token lengths need not be strictly monotone.
function fittingEnd(ends, first, fits) {
  let lo = first - 1, hi = ends.length
  for (let step = 1; first + step - 1 < hi; step *= 2) {
    const i = first + step - 1
    if (!fits(ends[i])) { hi = i; break }
    lo = i
  }
  while (hi - lo > 1) {
    const mid = Math.floor((hi + lo) / 2)
    if (fits(ends[mid])) lo = mid
    else hi = mid
  }
  return lo
}

export function chunkParagraph(p, tokenizer) {
  const { original, id, headingPath, headingLevel, priority } = p
  const chunks = []
  let start = 0
  const count = end => passageTokens(tokenizer, original.slice(start, end))
  function emit(end, tokens = count(end)) {
    if (end <= start || !Number.isSafeInteger(tokens) || tokens <= 0 || tokens > limit)
      throw Error('Invalid passage boundary or token count')
    chunks.push({ id: id + ':' + start + '-' + end, paragraphId: id,
      headingPath, headingLevel, priority, start, end, tokens, text: original.slice(start, end) })
    start = end
  }
  const total = count(original.length)
  if (total <= limit) emit(original.length, total)
  else {
    const ends = Array.from(sentences.segment(original), s => s.index + s.segment.length)
    const fits = end => count(end) <= limit
    for (let i = 0; i < ends.length;) {
      const last = fittingEnd(ends, i, fits)
      if (last >= i) {
        emit(ends[last])
        i = last + 1
        continue
      }
      const base = start
      const breaks = Array.from(graphemes.segment(original.slice(base, ends[i])),
        s => base + s.index + s.segment.length)
      for (let j = 0; j < breaks.length;) {
        const next = fittingEnd(breaks, j, fits)
        if (next < j) throw Error('A single grapheme exceeds the passage budget')
        emit(breaks[next])
        j = next + 1
      }
      i++
    }
  }
  if (start !== original.length) throw Error('Incomplete paragraph')
  return chunks
}
