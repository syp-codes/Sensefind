// Off the Exact path. All intervals refer to original visible UTF-16 text.
const sentences = new Intl.Segmenter('en', { granularity: 'sentence' })
const graphemes = new Intl.Segmenter('en', { granularity: 'grapheme' })
const limit = 512

export function passageTokens(tokenizer, text) {
  return tokenizer.encode('passage: ' + text, { add_special_tokens: true }).length
}

// Estimate a boundary from observed token density. Every emitted interval
// still requires an exact count. Search left on overflow, even for uneven text.
function choose(ends, first, target, count) {
  let low = first, high = ends.length
  while (low < high) {
    const mid = Math.floor((low + high) / 2)
    if (ends[mid] <= target) low = mid + 1
    else high = mid
  }
  let i = Math.max(first, low - 1)
  const estimate = count(ends[i])
  if (estimate <= limit) return i
  if (estimate === limit + 1 && i > first && count(ends[i-1]) <= limit) return i-1
  low = first - 1
  while (i - low > 1) {
    const mid = Math.floor((low + i) / 2)
    if (count(ends[mid]) <= limit) low = mid
    else i = mid
  }
  return low
}

export function chunkParagraph(p, tokenizer, { balanceTail = false } = {}) {
  const { original, id, headingPath, headingLevel, priority } = p
  const chunks = []
  let start = 0
  const probes = new Map()
  function count(end) {
    if (!probes.has(end)) probes.set(end, passageTokens(tokenizer, original.slice(start,end)))
    return probes.get(end)
  }
  function emit(end) {
    const tokens = count(end)
    if (end <= start || !Number.isSafeInteger(tokens) || tokens <= 0 || tokens > limit)
      throw Error('Invalid passage boundary or token count')
    chunks.push({ id: id + ':' + start + '-' + end, paragraphId: id,
      headingPath, headingLevel, priority, start, end, tokens, text: original.slice(start, end) })
    start = end
    probes.clear()
  }
  const total = count(original.length)
  if (total <= limit) emit(original.length)
  else {
    // Four is an estimate only. Prefix and special tokens are always encoded.
    const stride = original.length * (limit - 4) / (total - 4)
    const target = () => Math.ceil(start + stride)
    const ends = Array.from(sentences.segment(original), s => s.index + s.segment.length)
    for (let i = 0; i < ends.length;) {
      const last = choose(ends, i, target(), count)
      if (last >= i) {
        emit(ends[last])
        i = last + 1
        continue
      }
      const base = start
      const breaks = Array.from(graphemes.segment(original.slice(base, ends[i])),
        s => base + s.index + s.segment.length)
      for (let j = 0; j < breaks.length;) {
        const next = choose(breaks, j, target(), count)
        if (next < j) throw Error('A single grapheme exceeds the passage budget')
        emit(breaks[next])
        j = next + 1
      }
      i++
    }
    if (balanceTail && chunks.length > 1 && chunks.at(-1).tokens < 64) {
      const left = chunks.at(-2), right = chunks.at(-1)
      // Prefer whole sentences. Only bisect inside one oversized sentence.
      const inside = ends.filter(end => end > left.start && end < right.end)
      const cuts = inside.length ? inside : Array.from(graphemes.segment(left.text + right.text),
        s => left.start + s.index).slice(1)
      const midpoint = (left.start + right.end) / 2
      const spaces = inside.length ? [] : cuts.filter(pos => /\s/u.test(original[pos-1]))
      const candidates = spaces.length ? spaces : cuts
      const cut = candidates.reduce((a,b) => Math.abs(b-midpoint) < Math.abs(a-midpoint) ? b : a)
      const a = passageTokens(tokenizer, original.slice(left.start,cut))
      const b = passageTokens(tokenizer, original.slice(cut,right.end))
      if (Math.max(a,b) <= limit && Math.min(a,b) > right.tokens) {
        chunks.length -= 2
        start = left.start
        probes.set(cut,a)
        emit(cut)
        probes.set(right.end,b)
        emit(right.end)
      }
    }
  }
  if (start !== original.length) throw Error('Incomplete paragraph')
  return chunks
}
