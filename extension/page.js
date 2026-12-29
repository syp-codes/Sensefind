// Runs only in the extension's isolated world in the main frame.
(() => {
  if (document.contentType !== 'text/html' || !document.body ||
      document.querySelector('embed[type="application/pdf"]')) return false
  if (globalThis.senseFindInstalled) return true
  globalThis.senseFindInstalled = true
  const key = 'sensefind-mvp01'
  const changed = 'Page changed. Search again to refresh the matches.'

  const source = globalThis.senseFindSource
  source.subscribe(() => CSS.highlights.delete(key))

  function find(query, limit, matchCase) {
    // Match against the original string. Lowercasing it can change UTF-16 offsets.
    const literal = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp(literal, matchCase ? 'gu' : 'giu')
    const groups = [[], [], []]
    let total = 0
    const snapshot = source.capture()
    for (const { id, text, priority } of snapshot.paragraphs) {
      for (const { index: at, 0: matched } of text.matchAll(pattern)) {
        const end = at + matched.length
        const range = snapshot.resolve(id, at, end)
        if (range?.getClientRects().length) {
          total++
          const group = groups[priority]
          if (group.length >= limit) continue
          const before = (at > 64 ? '…' : '') + text.slice(Math.max(0, at - 64), at)
          const after = text.slice(end, end + 80) + (end + 80 < text.length ? '…' : '')
          group.push({ id, at, range, before, matched, after, original: range.toString() })
        }
      }
    }
    return { matches: groups.flat().slice(0, limit), total, revision: snapshot.revision }
  }

  let owner
  chrome.runtime.onConnect.addListener(port => {
    if (port.name !== 'sensefind' || port.sender.id !== chrome.runtime.id) return
    owner?.disconnect()
    owner = port
    CSS.highlights.delete(key)
    const url = location.href
    let matches, query, limit, matchCase, total
    port.onDisconnect.addListener(() => {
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
          port.postMessage({
            total,
            revision: snapshot.revision,
            anchors: matches.map(({ id, at }) => [id, at]),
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
        if (url !== location.href || total !== snapshot.total || !range || fresh.id !== old.id || range.startContainer !== old.range.startContainer ||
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
