// Shared isolated-world source API. DOM objects never cross the document boundary.
(() => {
  if (globalThis.senseFindSource) return
  const documentKey = crypto.getRandomValues(new Uint32Array(4)).join('-')
  let revision = 1
  const address = () => location.href.split('#')[0]
  let url = address()
  const listeners = new Set()
  let verify, dirty = false, timer

  function invalidate() {
    revision++
    url = address()
    for (const notify of [...listeners]) notify()
  }
  // Scroll-driven styling can generate many mutations. Coalesce idle checks,
  // but drain pending records synchronously before resolving any source.
  const changes = new MutationObserver(() => {
    if (!verify) return invalidate()
    dirty = true
    timer ??= setTimeout(current, 80)
  })
  changes.observe(document, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ['hidden','style','class','open','role','contenteditable','aria-level','inert']
  })
  function current() {
    clearTimeout(timer)
    timer = undefined
    const pending = changes.takeRecords().length || dirty
    dirty = false
    if (address() !== url || (pending && !verify?.())) invalidate()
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

  // Decide on complete source runs. Never splice controls out of a quotation.
  const actions = /^(?:log\s*(?:in|out)|sign\s*(?:in|out|up)|create (?:an )?account|edit|로그인|로그아웃|회원\s*가입|편집)$/iu
  const linkSection = /^(?:external links|related (?:links|sites)|useful links|외부 링크|관련 (?:링크|사이트))$/iu
  const editRequest = /^(?:(?:edit|improve) this (?:page|article)|이 (?:페이지|문서) 편집)$/iu

  function isInterface(runs, section, heading) {
    let control = false
    // Restrict an edit request to its own paragraph, even inside layout tables.
    const layout = runs[0].node.parentElement.closest('table[role="presentation"],table[role="none"]')
    if (layout && !layout.querySelector('th,caption,cite,blockquote') &&
        runs.some(({node})=>editRequest.test(node.parentElement.closest('a')?.textContent.trim()))) return true
    for (const {node} of runs) {
      if (!node.data.trim()) continue
      const el = node.parentElement
      if (el.closest('nav,menu,[role="navigation"],[role="doc-toc"],[role="toolbar"],' +
          '[role="menu"],[role="menubar"],[role="menuitem"],[role="search"],[role="tablist"]') ||
          (!heading && el.closest('button,[role="button"]'))) {
        control = true
        continue
      }
      const region = el.closest('main,article,section,[role="main"],[role="article"],header,footer,[role="banner"],[role="contentinfo"]')
      if (region?.matches('header,footer,[role="banner"],[role="contentinfo"]') &&
          !region.parentElement?.closest('main,article,section,[role="main"],[role="article"]') &&
          !el.closest('h1,h2,h3,h4,h5,h6,[role="heading"],table,cite,blockquote')) {
        control = true
        continue
      }
      const link = el.closest('a,[role="link"]')
      if (link && actions.test(link.textContent.trim())) {
        control = true
        continue
      }
      // A stand-alone resource link is different from a citation or a list with commentary.
      if (!heading && link && linkSection.test(section) && link.closest('li') &&
          !link.closest('cite,blockquote,table,[role="doc-bibliography"],[role="doc-biblioref"]') &&
          !/\b(?:doi|isbn|pmid)\b/iu.test(link.textContent)) {
        control = true
        continue
      }
      if (link?.nextElementSibling?.matches('ul,ol') &&
          /^(categories|tags|카테고리|태그)$/iu.test(link.textContent.trim())) {
        control = true
        continue
      }
      // Separators around a row of controls do not make it prose.
      if (!/^[\s:·|•/()[\]–—-]+$/u.test(node.data)) return false
    }
    return control
  }

  function capture({ mapOriginal = false, semantic = false } = {}) {
    return extract(current(), mapOriginal || semantic, semantic)
  }

  function extract(version, mapOriginal, semantic) {
    const paragraphs = []
    let sourceCount = 0
    const maps = new Map()
    const headings = []
    let text = '', original = '', runs = []
    let originals = mapOriginal ? [] : null
    let group = 1, level = 0
    function flush() {
      if (text.trim()) {
        // Allocate before filtering so Exact and Semantic share paragraph IDs.
        const id = documentKey + ':' + version + ':' + sourceCount++
        if (!semantic || !isInterface(originals, headings.at(-1), level)) record(id)
      }
      text = original = ''
      runs = []
      if (mapOriginal) originals = []
    }
    function record(id) {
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
    function matches(fresh, skipAuxiliary = false) {
      const relevant = p => !skipAuxiliary || p.priority !== 2
      const before = paragraphs.filter(relevant)
      const after = fresh.paragraphs.filter(relevant)
      if (after.length !== before.length || (skipAuxiliary && !before.length)) return false
      return before.every((p,i) => {
        const q = after[i]
        const a = maps.get(p.id).raw.runs
        const b = fresh.nodes(q.id)
        return (skipAuxiliary || p.id === q.id) && p.original === q.original && p.text === q.text &&
          p.priority === q.priority && p.headingLevel === q.headingLevel &&
          p.headingPath.length === q.headingPath.length && p.headingPath.every((v,j)=>v===q.headingPath[j]) &&
          a.length === b.length && a.every((run,j) => run.node === b[j].node && run.at === b[j].at)
      })
    }
    function unchanged() {
      return mapOriginal && !!document.body && revision === version && matches(extract(version, true, semantic))
    }
    // A single DOM Range can include hidden descendants between visible text nodes.
    // Keep the same UTF-16 interval and verify each visible run in that case.
    function verifiedRanges(id, start, end, quote) {
      const whole = resolve(id, start, end, true)
      if (!whole || end - start !== quote.length) return null
      if (whole.toString() === quote) return [whole]
      const { runs } = maps.get(id).raw
      const ranges = []
      for (const {node, at} of runs) {
        const from = Math.max(start, at), to = Math.min(end, at + node.length)
        if (from >= to) continue
        if (!node.isConnected) return null
        const range = new Range()
        range.setStart(node, from - at)
        range.setEnd(node, to - at)
        ranges.push(range)
      }
      return ranges.join('') === quote ? ranges : null
    }
    return { revision: version, paragraphs, resolve, unchanged, matches, verifiedRanges,
      nodes: id => maps.get(id).raw.runs,
      resolveOriginal: (id, start, end) => resolve(id, start, end, true) }
  }

  globalThis.senseFindSource = {
    capture,
    subscribe(notify, validate) {
      listeners.add(notify)
      if (validate) verify = validate
      return () => {
        listeners.delete(notify)
        if (verify === validate) verify = undefined
      }
    }
  }
})()
