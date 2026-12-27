// Shared isolated-world source API. DOM objects never cross the document boundary.
(() => {
  if (globalThis.senseFindSource) return
  const documentKey = crypto.getRandomValues(new Uint32Array(4)).join('-')
  let revision = 1
  let url = location.href
  const listeners = new Set()

  function invalidate() {
    revision++
    url = location.href
    for (const notify of listeners) notify()
  }
  const changes = new MutationObserver(invalidate)
  changes.observe(document, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ['hidden','style','class','open','role','contenteditable','aria-level','inert']
  })
  function current() {
    if (changes.takeRecords().length || location.href !== url) invalidate()
    return revision
  }

  // Locate a normalized UTF-16 position in the original, possibly longer text run.
  function locate(runs, offset) {
    let lo = 0, hi = runs.length
    while (lo + 1 < hi) {
      const mid = (lo + hi) >>> 1
      if (runs[mid].at <= offset) lo = mid
      else hi = mid
    }
    return runs[lo]
  }

  function capture({ mapOriginal = false } = {}) {
    const version = current()
    const paragraphs = []
    const maps = new Map()
    const headings = []
    let text = '', original = '', runs = []
    let originals = mapOriginal ? [] : null
    let group = 1, level = 0
    function flush() {
      if (text.trim()) {
        const id = documentKey + ':' + version + ':' + paragraphs.length
        if (level) {
          headings.length = level - 1
          headings.push(text.trim())
        }
        paragraphs.push({
          id, text, original, priority: Math.min(group, 2), headingLevel: level,
          headingPath: headings.filter(Boolean)
        })
        const entry = { runs, length: text.length }
        if (mapOriginal) entry.raw = { runs: originals, length: original.length }
        maps.set(id, entry)
      }
      text = original = ''
      runs = []
      if (mapOriginal) originals = []
    }

    function append(node, preserve) {
      if (!node.length) return
      originals?.push({ node, at: original.length, start: 0 })
      original += node.data
      const pattern = preserve ? /[\s\S]+/g : /[ \t\r\n\f]+|[^ \t\r\n\f]+/g
      for (const { 0: raw, index: start } of node.data.matchAll(pattern)) {
        const collapsed = !preserve && /^[ \t\r\n\f]/.test(raw)
        if (collapsed && (!text || text.endsWith(' '))) continue
        runs.push({ node, start, at: text.length, end: start + raw.length, collapsed })
        text += collapsed ? ' ' : raw
      }
    }

    function walk(el, parentGroup = 1, parentLevel = 0) {
      if (el.matches('script,style,noscript,template,input,textarea,select,iframe,canvas,object,embed') ||
          el.isContentEditable) { flush(); return }
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.opacity === '0' || style.contentVisibility === 'hidden') return
      if (el.matches('details:not([open])')) {
        flush()
        const summary = el.querySelector(':scope > summary')
        if (summary) walk(summary, parentGroup, parentLevel)
        flush()
        return
      }

      const auxiliary = el.matches('nav,aside,[role="navigation"],[role="complementary"],[role="banner"],[role="contentinfo"]')
      const main = el.matches('main,article,[role="main"],[role="article"]')
      // A nested main can override a page header/footer (3), but never a sidebar (2).
      const nextGroup = auxiliary || parentGroup === 2 ? 2 : main ? 0 :
        parentGroup === 1 && el.matches('header,footer') ? 3 : parentGroup
      const heading = /^H[1-6]$/.test(el.tagName) ? Number(el.tagName[1]) :
        el.getAttribute('role') === 'heading' ? Number(el.getAttribute('aria-level')) || 2 : 0
      const nextLevel = heading >= 1 && heading <= 6 && Number.isInteger(heading) ? heading : parentLevel
      const boundary = el.tagName === 'BR' || !['inline','contents'].includes(style.display) ||
        nextGroup !== parentGroup || nextLevel !== parentLevel
      if (boundary) flush()
      // A sidebar's section titles must not relabel subsequent article paragraphs.
      const saved = nextGroup !== parentGroup ? headings.slice() : null
      group = nextGroup
      level = nextLevel
      const preserve = ['pre','pre-wrap','break-spaces'].includes(style.whiteSpace)
      for (const child of el.childNodes) {
        if (child.nodeType === Node.TEXT_NODE && style.visibility === 'visible') append(child, preserve)
        if (child.nodeType === Node.ELEMENT_NODE) walk(child, nextGroup, nextLevel)
      }
      if (boundary) flush()
      if (saved) {
        headings.length = 0
        headings.push(...saved)
      }
      group = parentGroup
      level = parentLevel
    }

    walk(document.body)
    flush()

    function resolve(id, start, end, raw = false) {
      const record = maps.get(id)
      const entry = raw ? record?.raw : record
      if (!entry || version !== current() || !Number.isInteger(start) || !Number.isInteger(end) ||
          start < 0 || end <= start || end > entry.length) return null
      const { runs } = entry
      const first = locate(runs, start)
      const last = locate(runs, end - 1)
      if (!first.node.isConnected || !last.node.isConnected) return null
      const range = new Range()
      range.setStart(first.node, first.start + start - first.at)
      range.setEnd(last.node, last.collapsed ? last.end : last.start + end - last.at)
      return range
    }
    return { revision: version, paragraphs, resolve,
      resolveOriginal: (id, start, end) => resolve(id, start, end, true) }
  }

  globalThis.senseFindSource = {
    capture,
    subscribe(notify) {
      listeners.add(notify)
      return () => listeners.delete(notify)
    }
  }
})()
