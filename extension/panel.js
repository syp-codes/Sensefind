const $ = selector => document.querySelector(selector)
const query = $('#query')
const limit = $('#limit')
const matchCase = $('#match-case')
const counts = $('#counts')
const list = $('ol')
const statusLine = $('[role=status]')
for (let n = 1; n <= 10; n++) limit.add(new Option(n, n, n === 5, n === 5))
let connection, active, version = 0
let styledDocument
const semantic = $('#semantic')
const cancelSearch = $('#cancel-search')
let semanticSession
// Only completed display results belong here. Workers and live ports stay active-tab only.
const tabStates = new Map()
let displayed, panelTab, panelWindow

function message(text, error = false) {
  statusLine.textContent = text
  statusLine.classList.toggle('error', error)
}

function reset(text = '', error = false) {
  version++
  displayed = null
  cancelSearch.hidden = true
  list.removeAttribute('aria-busy')
  connection?.disconnect()
  connection = active = null
  list.replaceChildren()
  counts.textContent = ''
  message(text, error)
}

const changed = 'Page changed. Search again to refresh the matches.'
const denied = 'Page unavailable. Open a regular HTML page and click the SenseFind toolbar icon to allow access.'

function progress(data) {
  if (!semantic.checked) return
  if (data.progress === 'stale') return reset(changed, true)
  if (Number.isInteger(data.selected)) {
    const button = list.children[data.selected]?.firstChild
    if (button?.dataset.anchor !== data.id) return
    displayed.selected = data.selected
    list.querySelector('[aria-current]')?.removeAttribute('aria-current')
    button.setAttribute('aria-current', 'true')
    return message('Highlighted passage ' + (data.selected + 1) + ' on the page.')
  }
  if (data.progress === 'loading') {
    message(data.fallback ? 'WebGPU unavailable. Loading local model on WASM…' : 'Loading local model on WebGPU…')
  }
  if (data.progress === 'chunking') message('Preparing passages…')
  if (data.progress === 'embedding') message('Indexing passages… ' + data.done + ' of ' + data.total)
  if (data.progress === 'searching') message('Searching this page…')
}

async function semanticSearch(current, saved) {
  if (chrome.runtime.getManifest().content_security_policy.extension_pages.includes("connect-src 'none'")) {
    return reset('Semantic requires the local model package. Exact is available.', true)
  }
  const term = query.value.trim()
  const k = Number(limit.value)
  cancelSearch.hidden = false
  list.setAttribute('aria-busy', 'true')
  message('Reading this page…')
  try {
    if (!semanticSession) {
      const { createSession } = await import('./index-session.js')
      if (current !== version) return
      semanticSession = createSession('webgpu', { batchSize: 8, notify: progress })
    }
    const result = await semanticSession.search(term, k, panelTab, saved?.result)
    if (current !== version) return
    const { hits, metrics } = result
    displayed = { result, selected: saved?.selected }
    counts.textContent = 'Showing ' + hits.length + ' of ' + metrics.count + ' passages'
    message(saved ? 'Restored passages · Ranked by meaning' :
      'Ranked by meaning · ' + (metrics.device === 'webgpu' ? 'WebGPU' : 'WASM') +
      (metrics.reused ? ' · Index reused' : ''))
    hits.forEach((hit, index) => {
      const li = document.createElement('li')
      const button = document.createElement('button')
      const title = document.createElement('b')
      title.textContent = ['Passage ' + (index + 1), ...hit.headingPath].join(' › ')
      button.dataset.anchor = hit.id
      button.append(title, hit.text)
      button.onclick = () => {
        if (current === version) semanticSession.select(index, hit.id)
      }
      li.append(button)
      list.append(li)
    })
    if (Number.isInteger(saved?.selected)) list.children[saved.selected]?.firstChild.click()
  } catch (e) {
    if (current !== version) return
    const errors = {
      unavailable: denied, stale: changed, empty: 'No readable text on this page.',
      'query too long': 'Shorten your query and try again.',
      'missing asset': 'Local model files are missing. Exact is available.',
      timeout: 'Semantic search timed out. Try Exact or search again.'
    }
    reset(errors[e.message] || 'Semantic search failed. Exact is available.', true)
  } finally {
    if (current === version) {
      if (document.activeElement === cancelSearch) query.focus()
      cancelSearch.hidden = true
      list.removeAttribute('aria-busy')
    }
  }
}

function receive(data, documentId, saved) {
  if (data.error) return reset(data.error, true)
  if (Number.isInteger(data.selected)) {
    displayed.selected = data.selected
    list.querySelector('[aria-current]')?.removeAttribute('aria-current')
    list.children[data.selected]?.firstChild.setAttribute('aria-current', 'true')
    return message('Highlighted match ' + (data.selected + 1) + ' on the page.')
  }
  const { results, total } = data
  if (saved && (saved.documentId !== documentId || JSON.stringify(saved.result) !== JSON.stringify(data))) {
    return reset(changed, true)
  }
  displayed = { result: data, documentId, selected: saved?.selected }
  counts.textContent = 'Total: ' + total + ' · Showing: ' + results.length
  if (!results.length) return message('No matches on this page.')
  message('Main content first')
  results.forEach(({ before, matched, after }, index) => {
    const li = document.createElement('li')
    const button = document.createElement('button')
    const title = document.createElement('b')
    title.textContent = 'Match ' + (index + 1)
    const mark = document.createElement('mark')
    mark.textContent = matched
    button.append(title, before, mark, after)
    button.onclick = () => connection?.postMessage({ index })
    li.append(button)
    list.append(li)
  })
  if (Number.isInteger(saved?.selected)) list.children[saved.selected]?.firstChild.click()
}

async function search(saved) {
  semanticSession?.clear()
  reset('Searching…')
  displayed = saved
  const current = version
  if (!query.value.trim()) return message('Enter text to search.')
  if (semantic.checked) return semanticSearch(current, saved)
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (current !== version) return
    if (!tab || tab.id !== panelTab || !/^https?:/.test(tab.url || '')) return reset(denied, true)
    active = tab.id
    const target = { tabId: active }
    const [frame] = await chrome.scripting.executeScript({ target, files: ['source.js', 'page.js'] })
    if (current !== version) return
    if (!frame.result) return reset('Unsupported page. Search requires a standard HTML document.', true)
    const documentId = frame.documentId
    if (saved && saved.documentId !== documentId) return reset(changed, true)
    if (styledDocument !== documentId) {
      await chrome.scripting.insertCSS({ target: { ...target, documentIds: [documentId] }, files: ['highlight.css'] })
      styledDocument = documentId
    }
    if (current !== version) return
    const port = chrome.tabs.connect(active, { name: 'sensefind', documentId })
    connection = port
    port.onMessage.addListener(data => { if (current === version) receive(data, documentId, saved) })
    port.onDisconnect.addListener(() => {
      void chrome.runtime.lastError
      if (current === version) reset(changed, true)
    })
    port.postMessage({ query: query.value, limit: Number(limit.value), matchCase: matchCase.checked })
  } catch {
    if (current === version) reset(denied, true)
  }
}

$('form').onsubmit = event => { event.preventDefault(); search() }
query.oninput = () => { semanticSession?.clear(); reset() }
cancelSearch.onclick = () => {
  semanticSession?.cancel()
  reset('Search cancelled.')
  query.focus()
}
$('#exact').onchange = semantic.onchange = () => {
  semanticSession?.dispose()
  semanticSession = null
  const enabled = semantic.checked
  $('#case-option').hidden = enabled
  $('label[for=query]').textContent = enabled ? 'Semantic search' : 'Exact search'
  $('#hint').textContent = enabled ? 'Matches by meaning' : 'Literal text'
  query.placeholder = enabled ? 'Describe what you want to find' : 'Find text on this page'
  list.setAttribute('aria-label', enabled ? 'Passages ranked by meaning' : 'Matches, main content first')
  reset(enabled ? 'Search loads the local model. You can switch to Exact anytime.' : 'Enter a phrase to find its original context.')
}
limit.onchange = matchCase.onchange = () => { if (query.value.trim()) search() }
const initialTab = chrome.tabs.query({active:true,currentWindow:true}).then(([tab])=>{
  panelTab = tab?.id
  panelWindow = tab?.windowId
})
async function activated({ windowId, tabId }) {
  await initialTab
  if (windowId !== panelWindow || tabId === panelTab) return
  if (panelTab !== null && panelTab !== undefined) {
    tabStates.set(panelTab, {
      query: query.value, semantic: semantic.checked, limit: limit.value,
      matchCase: matchCase.checked, displayed
    })
  }
  panelTab = tabId
  const state = tabStates.get(tabId)
  tabStates.delete(tabId)
  query.value = state?.query ?? ''
  limit.value = state?.limit ?? '5'
  matchCase.checked = state?.matchCase ?? false
  $(state?.semantic ? '#semantic' : '#exact').checked = true
  semantic.onchange()
  if (!state) return message('Click the SenseFind toolbar icon to search this tab.')
  if (state.displayed) await search(state.displayed)
}
chrome.tabs.onActivated.addListener(activated)
function forget(tabId) {
  tabStates.delete(tabId)
  if (tabId !== panelTab) return
  panelTab = null
  semanticSession?.dispose()
  semanticSession = null
  query.value = ''
  reset()
}
chrome.tabs.onRemoved.addListener(forget)
chrome.tabs.onDetached.addListener(forget)
chrome.tabs.onReplaced.addListener((added, removed) => forget(removed))
chrome.tabs.onUpdated.addListener((id, info) => {
  if (active === id && (info.status === 'loading' || info.url)) reset(changed, true)
})
window.onpagehide = () => { tabStates.clear(); reset() }
