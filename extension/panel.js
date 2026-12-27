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

function message(text, error = false) {
  statusLine.textContent = text
  statusLine.classList.toggle('error', error)
}

function reset(text = '', error = false) {
  version++
  connection?.disconnect()
  connection = active = null
  list.replaceChildren()
  counts.textContent = ''
  message(text, error)
}

const changed = 'Page changed. Search again to refresh the matches.'
const denied = 'Page unavailable. Open a regular HTML page and click the SenseFind toolbar icon to allow access.'

function receive(data) {
  if (data.error) return reset(data.error, true)
  if (Number.isInteger(data.selected)) {
    list.querySelector('[aria-current]')?.removeAttribute('aria-current')
    list.children[data.selected]?.firstChild.setAttribute('aria-current', 'true')
    return message('Highlighted match ' + (data.selected + 1) + ' on the page.')
  }
  const { results, total } = data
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
}

async function search() {
  reset('Searching…')
  const current = version
  if (!query.value.trim()) return message('Enter text to search.')
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (current !== version) return
    if (!tab || !/^https?:/.test(tab.url || '')) return reset(denied, true)
    active = tab.id
    const target = { tabId: active }
    const [frame] = await chrome.scripting.executeScript({ target, files: ['source.js', 'page.js'] })
    if (current !== version) return
    if (!frame.result) return reset('Unsupported page. Search requires a standard HTML document.', true)
    const documentId = frame.documentId
    if (styledDocument !== documentId) {
      await chrome.scripting.insertCSS({ target: { ...target, documentIds: [documentId] }, files: ['highlight.css'] })
      styledDocument = documentId
    }
    if (current !== version) return
    const port = chrome.tabs.connect(active, { name: 'sensefind', documentId })
    connection = port
    port.onMessage.addListener(data => { if (current === version) receive(data) })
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
query.oninput = () => reset()
limit.onchange = matchCase.onchange = () => { if (query.value.trim()) search() }
chrome.tabs.onActivated.addListener(async ({ windowId }) => {
  if ((await chrome.windows.getCurrent()).id === windowId) {
    query.value = ''
    reset('Click the SenseFind toolbar icon to search this tab.')
  }
})
chrome.tabs.onUpdated.addListener((id, info) => {
  if (active === id && (info.status === 'loading' || info.url)) reset(changed, true)
})
window.onpagehide = () => reset()
