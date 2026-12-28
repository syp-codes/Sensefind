import assert from 'node:assert/strict'
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms))

export async function stabilityAudit({ui,page,call,wait,stability}){
  assert.ok(['wiki','dynamic'].includes(stability))
  await ui(`(async()=>{
    window.events=[]
    window.builds=0
    window.loads=0
    const [initial]=await chrome.tabs.query({active:true,currentWindow:true})
    const log=label=>events.push([Date.now(),label])
    chrome.tabs.onActivated.addListener(e=>log(e.tabId===initial.id?'activated-same':'activated-other'))
    chrome.tabs.onUpdated.addListener((id,e)=>{
      if(id===initial.id&&(e.status||e.url))log('updated-'+(e.status||'url'))
    })
    new MutationObserver(()=>{
      const msg=statusLine.textContent
      log(msg.startsWith('Click')?'toolbar':msg.startsWith('Page changed')?'stale':
        msg.startsWith('Highlighted')?'selected':msg.startsWith('Ranked')?'ranked':'status')
    }).observe(statusLine,{childList:true})
    window.Worker=class extends Worker{
      constructor(...args){
        super(...args)
        this.addEventListener('message',({data})=>{if(data.phase==='embedding'){builds++;log('build')}})
      }
      postMessage(d){if(d.paragraphs){loads++;log('load')}super.postMessage(d)}
      terminate(){log('terminate');super.terminate()}
    }
    semantic.click()
  })()`)
  // Observe aggregate event types in the isolated world. No text or URL data.
  const inspect=fn=>ui(`(async()=>{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
    return (await chrome.scripting.executeScript({target:{tabId:tab.id},func:${fn}}))[0].result
  })()`)
  await inspect(()=>{
    globalThis.qaEvents=[]
    addEventListener('scroll',()=>qaEvents.push([Date.now(),'scroll']))
    new MutationObserver(ms=>qaEvents.push([Date.now(),[...new Set(ms.map(m=>m.attributeName||m.type))].join('+')]))
      .observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style','hidden','open','role']})
  })
  await ui(`(async()=>{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
    await chrome.scripting.executeScript({target:{tabId:tab.id},files:['source.js']})
  })()`)
  await inspect(()=>{globalThis.baseline=senseFindSource.capture({mapOriginal:true})})
  const queries=['정보를 검색하는 방법','information retrieval과 database의 차이']
  const failures=[]
  for(const [i,q] of queries.entries()){
    await ui(`query.value=${JSON.stringify(q)};query.dispatchEvent(new Event('input'));limit.value='5';document.querySelector('form').requestSubmit()`)
    if(stability==='dynamic' && !i){
      await wait(()=>ui('loads===1'))
      await page('document.querySelector("#drawer").className="collapsed"')
    }
    for(let j=0;j<1350&&await ui('!cancelSearch.hidden');j++)await sleep(100)
    const count=await ui('list.children.length')
    console.log('query',i+1,'results',count,'loads/builds',await ui('[loads,builds]'))
    if(!count){
      console.log('state',await ui('statusLine.textContent'))
      console.log('source delta',await inspect(()=>{
        const next=senseFindSource.capture({mapOriginal:true})
        const diff=baseline.paragraphs.filter((p,i)=>p.original!==next.paragraphs[i]?.original)
        return [baseline.paragraphs.length,next.paragraphs.length,diff.length,
          diff.slice(0,4).map(p=>p.priority),qaEvents.slice(-8)]
      }))
      failures.push('search')
      continue
    }
    await ui('window.initialList=list.textContent;events.length=0')
    await inspect(()=>{qaEvents.length=0})
    for(const k of [0,1,0]){
      await ui('list.children['+k+'].firstChild.click()')
      if(stability==='dynamic')await ui('chrome.tabs.query({active:true,currentWindow:true}).then(([t])=>activated({tabId:t.id,windowId:t.windowId}))')
      await sleep(850)
      const state=await ui(`[query.value===${JSON.stringify(q)},list.textContent===initialList,
        limit.value==='5',semantic.checked,!!list.children[${k}]?.firstChild.hasAttribute('aria-current'),
        semanticSession?.phase==='ready']`)
      const highlight=await inspect(()=>CSS.highlights.get('sensefind-semantic')?.values().next().value?.toString()??null)
        .then(async text=>!!text && text===await ui('list.children['+k+']?.firstChild.lastChild.textContent'))
      const events=[...await ui('events'),...await inspect(()=>qaEvents)].sort((a,b)=>a[0]-b[0])
      console.log('selection',k+1,JSON.stringify(state),highlight,JSON.stringify(events.slice(-4)))
      if(!state.every(Boolean)||!highlight){failures.push('selection');break}
    }
  }
  assert.deepEqual(failures,[])
  assert.equal(await ui('builds'),1)
  if(stability==='dynamic'){
    await page('document.querySelector("main p").textContent="Revised source"')
    await ui('list.firstChild?.firstChild.click()')
    await wait(()=>ui('!list.children.length && statusLine.textContent.startsWith("Page changed")'))
    assert.equal(await inspect(()=>CSS.highlights.has('sensefind-semantic')),false)
    await ui('document.querySelector("form").requestSubmit()')
    await wait(()=>ui('list.children.length===5'))
    await page('location.reload()')
    await wait(()=>ui('!list.children.length && statusLine.textContent.startsWith("Page changed")'))
    console.log('PASS genuine edit, stale click and same-address reload')
    await call('Target.createTarget',{url:'chrome://version/'})
    await wait(()=>ui('!query.value'))
    await ui('query.value="denied";document.querySelector("form").requestSubmit()')
    await wait(()=>ui('statusLine.textContent.startsWith("Page unavailable")'))
    assert.equal(await ui('builds'),2)
    console.log('PASS restricted tab denied without a new worker')
  }
  console.log('PASS navigation stability and reuse')
}
