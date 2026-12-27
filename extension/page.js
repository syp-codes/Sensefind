// Runs only in the extension's isolated world in the main frame.
(() => {
  if (document.contentType !== 'text/html' || !document.body ||
      document.querySelector('embed[type="application/pdf"]')) return false
  if (globalThis.senseFindInstalled) return true
  globalThis.senseFindInstalled = true
  const key = 'sensefind-mvp01'
  const changed = 'Page changed. Search again to refresh the matches.'

  function priority(node) {
    const el = node.parentElement
    if (el.closest('nav,aside,[role="navigation"],[role="complementary"],[role="banner"],[role="contentinfo"]')) return 2
    if (el.closest('main,article,[role="main"],[role="article"]')) return 0
    return el.closest('header,footer') ? 2 : 1
  }

  function find(query, limit, matchCase) {
    // Match against the original string. Lowercasing it can change UTF-16 offsets.
    const literal = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp(literal, matchCase ? 'gu' : 'giu')
    const groups = [[], [], []]
    let total = 0
    let text = '', runs = []
    function flush() {
      let cursor = 0
      for (const { index: at, 0: matched } of text.matchAll(pattern)) {
        const end = at + matched.length
        while (runs[cursor].at + runs[cursor].length <= at) cursor++
        const first = runs[cursor]
        while (runs[cursor + 1]?.at < end) cursor++
        const last = runs[cursor]
        const range = new Range()
        range.setStart(first.node, first.start + at - first.at)
        range.setEnd(last.node, last.collapsed ? last.end : last.start + end - last.at)
        if (range.getClientRects().length) {
          total++
          const group = groups[priority(first.node)]
          if (group.length >= limit) continue
          const before = (at > 64 ? '…' : '') + text.slice(Math.max(0, at - 64), at)
          const after = text.slice(end, end + 80) + (end + 80 < text.length ? '…' : '')
          group.push({ range, before, matched, after, original: range.toString() })
        }
      }
      text = ''
      runs = []
    }
    function append(node, preserve) {
      if (!node.length) return
      const pattern = preserve ? /[\s\S]+/g : /[ \t\r\n\f]+|[^ \t\r\n\f]+/g
      for (const { 0: raw, index: start } of node.data.matchAll(pattern)) {
        const collapsed = !preserve && /^[ \t\r\n\f]/.test(raw)
        if (collapsed && (!text || text.endsWith(' '))) continue
        const part = collapsed ? ' ' : raw
        runs.push({ node, start, end: start + raw.length, at: text.length, length: part.length, collapsed })
        text += part
      }
    }
    function walk(el) {
      if (el.matches('script,style,noscript,template,input,textarea,select,iframe,canvas,object,embed') ||
          el.isContentEditable) { flush(); return }
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.opacity === '0' || style.contentVisibility === 'hidden') return
      if (el.matches('details:not([open])')) {
        flush()
        const summary = el.querySelector(':scope > summary')
        if (summary) walk(summary)
        flush()
        return
      }
      const boundary = el.tagName === 'BR' || !['inline','contents'].includes(style.display)
      if (boundary) flush()
      const preserve = ['pre','pre-wrap','break-spaces'].includes(style.whiteSpace)
      for (const child of el.childNodes) {
        if (child.nodeType === Node.TEXT_NODE && style.visibility === 'visible') append(child, preserve)
        if (child.nodeType === Node.ELEMENT_NODE) walk(child)
      }
      if (boundary) flush()
    }
    walk(document.body)
    flush()
    return { matches: groups.flat().slice(0, limit), total }
  }

  let owner
  chrome.runtime.onConnect.addListener(port => {
    if (port.name !== 'sensefind' || port.sender.id !== chrome.runtime.id) return
    owner?.disconnect()
    owner = port
    CSS.highlights.delete(key)
    const url = location.href
    let matches, query, limit, matchCase, total
    const observer = new MutationObserver(() => {
      if (owner !== port) return
      const selected = CSS.highlights.get(key)
      if (!selected) return
      const [range] = selected
      if (!range || range.collapsed || !range.startContainer.isConnected ||
          !matches.some(hit => hit.original === range.toString())) CSS.highlights.delete(key)
    })
    port.onDisconnect.addListener(() => {
      observer.disconnect()
      if (owner === port) {
        CSS.highlights.delete(key)
        owner = null
      }
      matches = null
    })
    port.onMessage.addListener(data => {
      if (owner !== port) return
      try {
        if (!matches) {
          query = data.query
          limit = data.limit
          matchCase = data.matchCase
          if (typeof query !== 'string' || !query.trim() || query.length > 512 ||
              typeof matchCase !== 'boolean' || !Number.isInteger(limit) || limit < 1 || limit > 10) throw Error()
          const snapshot = find(query, limit, matchCase)
          matches = snapshot.matches
          total = snapshot.total
          observer.observe(document.body, { subtree: true, childList: true, characterData: true })
          port.postMessage({
            total,
            results: matches.map(({ before, matched, after }) => ({ before, matched, after }))
          })
          return
        }
        const i = data.index
        if (!Number.isInteger(i) || i < 0 || i >= limit || !matches[i]) throw Error()
        const snapshot = find(query, limit, matchCase)
        const fresh = snapshot.matches[i]
        const old = matches[i]
        const range = fresh?.range
        if (url !== location.href || total !== snapshot.total || !range || range.startContainer !== old.range.startContainer ||
            range.endContainer !== old.range.endContainer || range.startOffset !== old.range.startOffset ||
            range.endOffset !== old.range.endOffset || fresh.original !== old.original ||
            fresh.before !== old.before || fresh.after !== old.after) {
          port.postMessage({ error: changed })
          return
        }
        CSS.highlights.set(key, new Highlight(range))
        range.startContainer.parentElement.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
        const rect = range.getBoundingClientRect()
        if (rect.top < 0 || rect.bottom > innerHeight) window.scrollBy({ top: rect.top - innerHeight / 2, behavior: 'instant' })
        port.postMessage({ selected: i })
      } catch {
        port.postMessage({ error: 'Could not read this page. Refresh it and search again.' })
      }
    })
  })
  return true
})()
