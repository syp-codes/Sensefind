// Run from the repository root. Only --stability wiki opens a public page.
import { stabilityAudit } from './stability.mjs'
const stability=process.argv[2]==='--stability'?process.argv[3]:null
import { execFileSync, spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { readFileSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import assert from 'node:assert/strict'
import { audit } from './runtime-audit.mjs'
import { indexAudit } from './index-audit.mjs'
import { scaleAudit } from './scale-audit.mjs'
import { panelAudit } from './panel-audit.mjs'
import { contentFixture, contentAudit } from './content-audit.mjs'
import { relevanceAudit } from './relevance-audit.mjs'
import { contextAudit } from './context-audit.mjs'
const paired=process.argv[2]==='--paired'
const context=paired||process.argv[2]==='--context'
const study=paired ? await import('./paired.mjs').then(m=>m.prepare(process.argv.slice(3))) : null
const relevance=process.argv[2]==='--relevance'
const content=process.argv[2]==='--content'?process.argv[3]:null
const tabsTest=process.argv[2]==='--tabs'
const panelTest=context?{path:'dist/context-test'}:tabsTest||content||relevance?{path:'dist/index-test'}:process.argv[2]==='--panel'?panelAudit(process.argv[3]):null
const scale=process.argv[2]==='--scale'
const indexTest=scale?scaleAudit(...process.argv.slice(3)):process.argv[2]==='--index'?indexAudit(process.argv[3]):null
import { packageChunks, testChunks } from './chunks.mjs'
const chunks = process.argv.includes('--chunks') ? packageChunks() : null
const exact = process.argv.includes('--exact-control') ? 'dist/exact-ab' : null
if(exact){
  mkdirSync(exact,{recursive:true})
  for(const file of ['background.js','manifest.json','page.js','panel.html','panel.css','panel.js','highlight.css'])
    copyFileSync('extension/'+file,exact+'/'+file)
  if(process.argv.includes('--02a52')){
    writeFileSync(exact+'/source.js',execFileSync('git',['show','88ed4a8:extension/source.js']))
  }else{
    copyFileSync(process.argv.includes('--02a2')?'tests/baselines/source-02a2.js':'extension/source.js',exact+'/source.js')
  }
}

const lab = process.argv[2]==='--lab' ? audit(process.argv[3]) : null

const fixture = content?contentFixture(content):readFileSync(stability==='dynamic'?'tests/dynamic.html':'tests/fixture.html')
const server = createServer((req,res) => {
  if(content||relevance||context)res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'")
  res.writeHead(200, {'Content-Type':'text/html;charset=utf-8'})
  res.end(fixture)
})
await new Promise(ok => server.listen(0,'127.0.0.1',ok))
const url = stability==='wiki'?'https://en.wikipedia.org/wiki/Information_retrieval':'http://127.0.0.1:' + server.address().port
if(process.argv.includes('--fixture')){
  console.log('Synthetic test page:',url,'(Ctrl+C to stop)')
  await new Promise(resolve=>server.once('close',resolve))
  process.exit(0)
}
const browser = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new','--no-first-run','--disable-background-networking','--disable-sync',
  '--user-data-dir='+resolve('tests/.chrome/'+Date.now()+'-'+server.address().port),
  '--remote-debugging-pipe','--enable-unsafe-extension-debugging','about:blank'
], {stdio:['ignore','ignore','pipe','pipe','pipe'],windowsHide:true})
let id=0, buffer=''
const pending=new Map()
const network=[],exceptions=[]
let chunkSession
const timer=setTimeout(()=>{browser.kill();process.exit(1)},context?900000:stability?360000:chunks||indexTest||panelTest?240000:lab?150000:45000)
browser.stderr.on('data',b=>{if(/extension|pipe/i.test(String(b)))console.error(String(b).slice(0,400))})
browser.stdio[4].setEncoding('utf8')
browser.stdio[4].on('data',part=>{
  const messages=(buffer+part).split('\0')
  buffer=messages.pop()
  for(const message of messages){
    const m=JSON.parse(message)
    if(m.method==='Target.attachedToTarget' && m.params.targetInfo.type==='worker')
      chunkSession=m.params.sessionId
    if(m.method)lab?.event(m,call)
    if(m.method)indexTest?.event(m,call)
    if (m.method==='Network.requestWillBeSent' && /^https?:/.test(m.params.request.url)) network.push(m.params.request.url)
    if (m.method==='Runtime.exceptionThrown') exceptions.push(m.params.exceptionDetails.text)
    if(!pending.has(m.id))continue
    const {ok,fail}=pending.get(m.id)
    pending.delete(m.id)
    if(m.error)fail(Error(JSON.stringify(m.error)))
    else ok(m.result)
  }
})
function call(method,params={},sessionId){
  return new Promise((ok,fail)=>{
    pending.set(++id,{ok,fail})
    browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')
  })
}
async function tab(address){
  const {targetId}=await call('Target.createTarget',{url:address})
  return attach(targetId)
}
async function attach(targetId){
  const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true})
  const evaluate=async expression=>{
    const {result,exceptionDetails}=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},sessionId)
    if(exceptionDetails)throw Error(exceptionDetails.exception?.description || exceptionDetails.text)
    return result.value
  }
  await wait(()=>evaluate('document.readyState==="complete" && location.href!== "about:blank"'))
  return {targetId,sessionId,evaluate}
}
async function wait(fn){
  for(let i=0;i<(stability?600:80);i++){
    if(await fn())return
    await new Promise(ok=>setTimeout(ok,50))
  }
  throw Error('condition timed out: '+fn)
}
trial: try{
  console.log((await call('Browser.getVersion')).product)
  const {id:extension}=await call('Extensions.loadUnpacked',{path:resolve(stability?'dist/index-test':panelTest?.path??indexTest?.path??lab?.path??chunks??exact??'extension')})
  console.log('Loaded',extension)
  const source=await tab(url)
  if(content)await call('Emulation.setDeviceMetricsOverride',
    {width:1280,height:900,deviceScaleFactor:1,mobile:false},source.sessionId)
  if(stability==='wiki'){
    assert.ok(await source.evaluate('location.href==='+JSON.stringify(url)+' && !!document.querySelector("main, #mw-content-text") && document.body.innerText.length>5000'),'Wikipedia article unavailable')
    await call('Network.enable',{},source.sessionId)
    await call('Network.setBlockedURLs',{urls:['http://*','https://*','ws://*','wss://*']},source.sessionId)
  }
  await wait(async()=> (await call('Target.getTargets')).targetInfos.some(t=>t.url.endsWith('/background.js')))
  const {targetInfos}=await call('Target.getTargets',{filter:[{type:'tab'}]})
  const targetId=targetInfos.find(t=>t.url.startsWith(url)).targetId
  await new Promise(ok=>setTimeout(ok,600))
  await call('Extensions.triggerAction',{id:extension,targetId})
  const target=async()=> (await call('Target.getTargets',{filter:[{}]})).targetInfos.find(t=>t.url.endsWith('/panel.html')&&t.type!=='tab')
  await wait(target)
  const side=await target()
  console.log('Native side panel:',side?.type)
  assert.ok(side,'toolbar action must open the native panel')
  const panel=await attach(side.targetId)
  const ui=panel.evaluate
  const page=source.evaluate
  for (const target of [source,panel]){
    await call('Network.enable',{},target.sessionId)
    await call('Runtime.enable',{},target.sessionId)
  }
  const status=()=>ui('document.querySelector("p").textContent')
  async function search(q,k=5){
    await ui('query.value='+JSON.stringify(q)+';limit.value="'+k+'";document.querySelector("form").requestSubmit()')
    await wait(async()=>await status()!=='Searching…')
    return ui('document.querySelectorAll("li").length')
  }
  const manifest=await ui('chrome.runtime.getManifest()')
  assert.deepEqual(manifest.permissions.sort(),['activeTab','scripting','sidePanel'])
  assert.equal(manifest.host_permissions,undefined)
  if(paired){
    const rows=await study.run({ui,page,wait,call})
    assert.deepEqual(exceptions,[])
    assert.ok(network.every(u=>new URL(u).origin===url))
    study.finish(rows)
    break trial
  }
  if(context){
    const records=await contextAudit({ui,page,wait,call})
    assert.deepEqual(exceptions,[])
    assert.ok(network.every(u=>new URL(u).origin===url))
    if(records){
      const record=process.argv.includes('--record')
      const name=process.argv.includes('--reverse')?'context-reverse-v1':'context-v1'
      writeFileSync(record?'experiments/mvp02a/'+name+'.jsonl':'dist/context-repeat.jsonl',
        records.map(row=>JSON.stringify(row)).join('\n')+'\n',{flag:record?'wx':'w'})
    }
    break trial
  }
  if(relevance){
    const records=await relevanceAudit({ui,page,wait})
    assert.deepEqual(exceptions,[])
    assert.ok(network.every(u=>new URL(u).origin===url))
    const log=records.map(r=>JSON.stringify(r)).join('\n')+'\n'
    if(process.argv.includes('--record')){
      writeFileSync('experiments/mvp02a/relevance-v1.jsonl',log,{flag:'wx'})
    }else{
      mkdirSync('dist',{recursive:true})
      writeFileSync('dist/relevance-repeat.jsonl',log)
    }
    console.log('PASS paired panel ranks, evidence, navigation, local interactions')
    break trial
  }
  if(content){
    await contentAudit({content,ui,page,search,wait})
    assert.deepEqual(exceptions,[])
    assert.ok(network.every(u=>new URL(u).origin===url))
    break trial
  }
  if(tabsTest){
    const a=await ui('panelTab')
    const activate=t=>call('Target.activateTarget',{targetId:t.targetId})
    const selected=i=>wait(()=>ui('!!list.children['+i+']?.querySelector("[aria-current]")'))
    const snapshot=()=>ui('[query.value,semantic.checked,limit.value,list.textContent]')
    const highlight=t=>t.evaluate('Array.from(CSS.highlights.values(),h=>[...h][0].toString())')
    await ui(`window.started=0;window.live=0;window.Worker=class extends Worker{
      constructor(...args){super(...args);started++;live++}
      terminate(){live--;super.terminate()}
    };semantic.click();query.value="trial";limit.value="3";document.querySelector("form").requestSubmit()`)
    async function completed(){
      for(let i=0;i<1200 && await ui('!cancelSearch.hidden');i++)await new Promise(ok=>setTimeout(ok,100))
      assert.equal(await ui('cancelSearch.hidden'),true)
    }
    await completed()
    assert.equal(await ui('list.children.length'),3,await status())
    await ui('list.children[0].firstChild.click()')
    await selected(0)
    const first=await snapshot(),mark=await highlight(source),workers=await ui('started')
    assert.equal(mark.length,1)
    const b=await tab(url+'/b')
    await wait(()=>ui('panelTab!=='+a))
    const secondId=await ui('panelTab')
    assert.equal(await ui('query.value'), '')
    assert.equal(await search('Alpha trial',4),0)
    const targets=await call('Target.getTargets',{filter:[{type:'tab'}]})
    await call('Extensions.triggerAction',{id:extension,targetId:targets.targetInfos.find(t=>t.url===url+'/b').targetId})
    assert.equal(await search('Alpha trial',4),4,await status())
    await ui('list.children[1].firstChild.click()')
    await selected(1)
    const second=await snapshot()
    await activate(source)
    await selected(0)
    assert.deepEqual(await snapshot(),first)
    assert.deepEqual(await highlight(source),mark)
    assert.deepEqual(await ui('[started,live]'),[workers,0])
    await ui('query.value="Orbit";document.querySelector("form").requestSubmit()')
    await completed()
    assert.equal(await ui('list.children.length'),3,await status())
    assert.equal(await ui('live'),1)
    await activate(b)
    await selected(1)
    assert.deepEqual(await snapshot(),second)
    assert.deepEqual(await highlight(b),['Alpha trial'])
    await page('document.querySelector("#first").textContent="edited"')
    await activate(source)
    await wait(()=>ui('panelTab==='+a+' && statusLine.textContent.startsWith("Page changed")'))
    assert.equal(await ui('list.children.length'),0)
    const before=await b.evaluate('performance.timeOrigin')
    await call('Page.reload',{},b.sessionId)
    await wait(()=>b.evaluate('performance.timeOrigin!=='+before+' && document.readyState==="complete"').catch(()=>false))
    await activate(b)
    await wait(()=>ui('panelTab==='+secondId+' && statusLine.textContent.startsWith("Page changed")'))
    assert.equal(await ui('list.children.length'),0)
    await activate(source)
    await wait(()=>ui('tabStates.has('+secondId+')'))
    await call('Target.closeTarget',{targetId:b.targetId})
    await wait(()=>ui('!tabStates.has('+secondId+')'))
    assert.deepEqual(exceptions,[])
    console.log('PASS tab isolation, activation, selections, highlights, worker release, stale revision and close')
    break trial
  }
  if(stability){
    await stabilityAudit({ui,page,call,wait,stability})
    if(stability==='dynamic')assert.ok(network.every(u=>new URL(u).origin===url))
    assert.deepEqual(exceptions,[])
    break trial
  }
  if(scale){
    await indexTest.run({ui,page,panel,call})
    assert.deepEqual(network,[])
    assert.deepEqual(exceptions,[])
    break trial
  }
  if(lab)await lab.run({ui,call,search,panel,extension})
  if(process.argv.includes('--timing')){
    await page(`document.body.insertAdjacentHTML('beforeend','<main id="perf">'+
      '<p>Research notes: a <strong>sample</strong> of 42 people participated in this study.</p>'.repeat(1000)+'</main>')`)
    for(const term of ['unmatched-term','sample of 42']){
      const times=await ui(`(async()=>{
        const times=[]
        query.value=${JSON.stringify(term)}
        for(let i=0;i<33;i++){
          const start=performance.now()
          await new Promise(done=>{
            const observer=new MutationObserver(()=>{
              if(document.querySelector('p.error'))throw Error('search failed')
              if(document.querySelector('#counts').textContent){observer.disconnect();done()}
            })
            observer.observe(document.querySelector('#counts'),{childList:true})
            document.querySelector('form').requestSubmit()
          })
          if(i>=3)times.push(performance.now()-start)
        }
        return times.sort((a,b)=>a-b)
      })()`)
      console.log(term,'P50/P95 ms',times[14],times[28])
    }
    await page('document.querySelector("#perf").remove()')
  }
  assert.equal(await search('   '),0)
  assert.match(await status(),/Enter text/)
  const counts=()=>ui('document.querySelector("#counts").textContent')
  async function toggleCase(){
    await ui('document.querySelector("#match-case").click()')
    await wait(async()=>await status()!=='Searching…')
  }
  assert.equal(await ui('document.querySelector("#match-case").checked'),false)
  assert.equal(await search('alpha trial'),4)
  assert.equal(await ui('document.querySelector("mark").textContent'),'Alpha trial')
  await toggleCase()
  assert.match(await status(),/No matches/)
  assert.equal(await counts(),'Total: 0 · Showing: 0')
  assert.equal(await search('Alpha trial'),4)
  await toggleCase()
  for(const q of ['InvisibleText','separate blocks','no such phrase']){
    assert.equal(await search(q),0,q)
    assert.match(await status(),/No matches/)
    assert.equal(await ui('document.querySelector("p").className'),'')
  }
  for(const q of ['😀 연구','[A+B] 3.14','a spaced phrase','<button>']){
    assert.equal(await search(q),1,q)
    assert.equal(await ui('document.querySelector("mark").textContent'),q)
  }
  assert.equal(await ui('document.querySelectorAll("li button").length'),1)
  for(let k=1;k<=10;k++){
    assert.equal(await search('item',k),k)
    assert.equal(await counts(),'Total: 12 · Showing: '+k)
  }
  assert.equal(await search('Archived'),1)
  console.log('PASS permissions, empty, no-match, case, hidden, block boundaries, whitespace, Unicode, inert markup, K=1..10')
  const original=await page('document.body.innerHTML')
  assert.equal(await search('alpha trial',10),4)
  async function click(i){
    await ui('document.querySelectorAll("li button")['+i+'].click()')
    await wait(async()=> (await status()).startsWith('Highlighted match '+(i+1)+' ')||await ui('!!document.querySelector("p.error")'))
  }
  for(const [i,id,offset] of [[0,'first',8],[1,'first',5],[2,'last',0],[3,'repeat',0]]){
    if(i===0){
      await ui('document.querySelector("li button").focus()')
      for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',text:type==='keyDown'?'\r':'',windowsVirtualKeyCode:13},panel.sessionId)
      await wait(async()=> (await status()).startsWith('Highlighted match 1 '))
    }else await click(i)
    const range=await page(`(()=>{
      const h=CSS.highlights.get('sensefind-mvp01')
      if(!h)return null
      const [r]=h
      return [r.startContainer.parentElement.id,r.startOffset,r.toString(),r.getBoundingClientRect().top<innerHeight]
    })()`)
    assert.deepEqual(range,[id,offset,'Alpha trial',true])
  }
  assert.equal(await page('document.body.innerHTML'),original)
  assert.equal(await page('getComputedStyle(document.querySelector("#repeat"),"::highlight(sensefind-mvp01)").backgroundColor'),'rgb(255, 218, 85)')
  assert.ok(await page('scrollY>0'))
  console.log('PASS repeated ranges, highlighting, scroll and unchanged DOM')
  const selection=()=>page(`(()=>{
    const [r]=CSS.highlights.get('sensefind-mvp01')
    return [r.startContainer.parentElement.closest('[id]').id,r.startOffset,r.toString()]
  })()`)
  assert.equal(await search('orbit',1),1)
  assert.equal(await counts(),'Total: 7 · Showing: 1')
  await click(0)
  assert.deepEqual(await selection(),['body-hit',0,'ORBIT'])
  assert.equal(await counts(),'Total: 7 · Showing: 1')
  assert.equal(await search('orbit',10),7)
  assert.deepEqual(await ui('Array.from(document.querySelectorAll("li button"),b=>b.lastChild.textContent.trim())'),
    ['body','article','appendix','context','sidebar','contents','links'])
  await click(4)
  assert.deepEqual(await selection(),['sidebar',0,'Orbit'])
  await toggleCase()
  assert.equal(await counts(),'Total: 1 · Showing: 1')
  await click(0)
  assert.deepEqual(await selection(),['article-hit',0,'orbit'])
  await toggleCase()
  assert.equal(await search('éCOLE σΣ k'),1)
  await click(0)
  assert.deepEqual(await selection(),['unicode','İ😀 자료 '.length,'École Σς K'])
  assert.equal(await page('document.body.innerHTML'),original)
  console.log('PASS match case, original spelling, Unicode offsets, totals and landmark ordering')
  assert.equal(await search('Alpha trial',10),4)
  await page('document.querySelector("#last").textContent="edited"')
  await click(2)
  assert.match(await status(),/Page changed/)
  assert.equal(await search('Alpha trial'),3)
  await page(`document.body.innerHTML = '<aside>Sample sidebar</aside><main><h2>Methods</h2>'+
    '<p>😀 참가자  <strong>Sample</strong> size 42</p>'+
    '<aside><h2>Related</h2><p hidden>Secret</p></aside>'+
    '<div><p id="second">😀 참가자  <strong>Sample</strong> size 42</p></div></main>'`)
  const inspect=fn=>ui(`(async()=>{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
    const [frame]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:${fn}})
    return frame.result
  })()`)
  assert.equal(await search('참가자 Sample size',10),2)
  await click(1)
  assert.deepEqual(await selection(),['second',3,'참가자  Sample size'])
  const records=await inspect(()=>{
    const a=globalThis.senseFindSource.capture()
    const b=globalThis.senseFindSource.capture()
    const p=a.paragraphs.at(-1)
    const r=b.resolve(p.id,3,p.text.indexOf(' 42'))
    return [a.paragraphs,b.paragraphs.map(x=>x.id),r.startOffset,r.endOffset,r.endContainer.parentElement.id,
      b.resolve(p.id,-1,2),b.resolve(p.id,0,999)]
  })
  const [paragraphs,ids,...offsets]=records
  assert.deepEqual(paragraphs.map(p=>p.id),ids)
  assert.equal(new Set(ids).size,5)
  assert.deepEqual(paragraphs.map(p=>p.priority),[2,0,0,2,0])
  assert.deepEqual(paragraphs.map(p=>p.headingLevel),[0,2,0,2,0])
  for(const p of [paragraphs[2],paragraphs[4]]){
    assert.deepEqual(p.headingPath,['Methods'])
    assert.equal(p.original,'😀 참가자  Sample size 42')
    assert.equal(p.text,'😀 참가자 Sample size 42')
  }
  assert.deepEqual(offsets,[3,5,'second',null,null])
  assert.deepEqual(await inspect(()=>{
    const source=globalThis.senseFindSource
    const a=source.capture()
    const id=a.paragraphs.at(-1).id
    const p=document.getElementById('second')
    p.replaceWith(p.cloneNode(true))
    const stale=a.resolve(id,0,2)
    const b=source.capture()
    document.getElementById('second').hidden=true
    return [stale===null,b.resolve(id,0,2)===null,b.resolve(b.paragraphs.at(-1).id,0,2)===null,
      source.capture().paragraphs.length]
  }),[true,true,true,4])
  assert.equal(await page('CSS.highlights.has("sensefind-mvp01")'),false)
  // The previous successful click used this same index. Wait for the new error
  // instead of letting click(1) accept the existing "Highlighted match 2" status.
  await ui('document.querySelectorAll("li button")[1].click()')
  await wait(()=>ui('!!document.querySelector("p.error")'))
  assert.match(await status(),/Page changed/)
  assert.equal(await page('CSS.highlights.has("sensefind-mvp01")'),false)
  assert.equal(await search('참가자 Sample size'),1)
  console.log('PASS shared paragraph IDs, headings, hidden text, inline UTF-16 ranges and stale anchors')
  if(indexTest)await indexTest.run({ui,page,panel,call,search})
  if(chunks){
    await call('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:false,flatten:true},panel.sessionId)
    await testChunks({page,ui,inspect,call,worker:()=>chunkSession})
  }
  if(panelTest)await panelTest.run({ui,page,panel,call,search,status})
  await call('Target.createTarget',{url:'chrome://version/'})
  await wait(()=>ui('query.value===""'))
  if(panelTest){
    assert.ok(await ui('!list.children.length && cancelSearch.hidden'))
    await ui('document.querySelector("#exact").click()')
  }
  assert.equal(await search('Chrome'),0)
  assert.match(await status(),/unavailable/)
  assert.equal(await ui('document.querySelector("p").className'),'error')
  assert.deepEqual(exceptions,[])
  assert.deepEqual(network,[])
  console.log('PASS keyboard, highlight style, no observed HTTP(S) requests or uncaught errors during interactions')
  console.log('PASS stale result, refresh, tab change and restricted page')
}finally{
  clearTimeout(timer)
  server.close()
  browser.kill()
}
