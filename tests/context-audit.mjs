import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { pages } from './relevance-data.mjs'
import { digest, relevanceAudit, verifySet } from './relevance-audit.mjs'

async function workingSet(call){
  if(process.platform!=='win32')return null
  const ids=new Set((await call('SystemInfo.getProcessInfo')).processInfo.map(p=>p.id))
  const csv=execFileSync('tasklist.exe',['/FI','IMAGENAME eq chrome.exe','/FO','CSV','/NH'],{windowsHide:true,encoding:'utf8'})
  const kib=csv.split('\n').map(l=>l.split('","')).filter(c=>ids.has(+c[1]))
    .reduce((sum,c)=>sum+Number(c[4].replace(/\D/g,'')),0)
  return Math.round(kib/1024)||null
}

export async function contextAudit({ui,page,wait,call}){
  verifySet()
  if(process.argv.includes('--check')){
    await page(`document.body.innerHTML='<main><h1>Study</h1>'+
      '<section><p>First</p><p>Second</p></section>'+
      '<section><p>Third</p><nav>Tools</nav><p>Fourth</p>'+
      '<h2>Topic</h2><p>Fifth</p><h2>Topic</h2><p>Sixth</p></section></main>';true`)
    const links=await ui(`(async()=>{
      const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
      const target={tabId:tab.id}
      await chrome.scripting.executeScript({target,files:['source.js']})
      const [frame]=await chrome.scripting.executeScript({target,func:()=>{
        const {paragraphs}=globalThis.senseFindSource.capture({semantic:true})
        return paragraphs.filter(p=>p.follows).map(p=>[paragraphs.find(q=>q.id===p.follows).text,p.text])
      }})
      return frame.result
    })()`)
    assert.deepEqual(links,[['First','Second']])
    const result=await ui(`new Promise((resolve,reject)=>{
      const w=new Worker('index-worker.js?variant=check',{type:'module'})
      w.onerror=e=>reject(Error(e.message))
      w.onmessage=({data})=>{w.terminate();resolve(data)}
      w.postMessage({device:'webgpu'})
    })`)
    assert.deepEqual(result,{ok:true})
    console.log('PASS tokenizer 512, overflow, coverage, headings, adjacency, Unicode')
    return
  }
  await ui(`window.Worker=class extends Worker{
    constructor(url,options){
      if(url!=='index-worker.js')throw Error('Unexpected worker')
      super(url+'?variant='+window.variant,options)
    }
  };true`)
  const orders=['ABDC','BCAD','CDBA','DACB'].map(order=>
    process.argv.includes('--reverse')?[...order].reverse().join(''):order)
  const records=[{digest,orders,backend:'webgpu',batch:8,browser:(await call('Browser.getVersion')).product}]
  for(const [i,doc] of pages.entries()){
    let anchors
    for(const strategy of orders[i]){
      await ui('window.variant='+JSON.stringify(strategy))
      const info={strategy,page:doc.id}
      const rows=await relevanceAudit({ui,page,wait,documents:[doc],reusePage:!!anchors,
        async onCold(){
          const m=await ui('displayed.result.metrics')
          assert.equal(m.strategy,strategy)
          assert.equal(m.inputTokens.length,10)
          assert.ok(m.inputTokens.every(n=>Number.isInteger(n)&&n>0&&n<=512))
          assert.equal(m.bytes,10*384*4)
          Object.assign(info,{tokens:m.inputTokens,omitted:m.omitted,vectorBytes:m.bytes,
            indexMs:+(m.chunkMs+m.documentMs).toFixed(3),initMs:+m.initMs.toFixed(3)})
        },
        async onRanked(){
          info.chromeMiB=await workingSet(call)
          const hits=await ui('displayed.result.hits.map(({id,paragraphId,start,end,text,revision})=>({id,paragraphId,start,end,text,revision}))')
          const sorted=hits.toSorted((a,b)=>a.id.localeCompare(b.id))
          anchors??=sorted
          assert.deepEqual(sorted,anchors)
          for(const [j,h] of hits.entries()){
            assert.equal(h.id,h.paragraphId+':'+h.start+'-'+h.end)
            if(j){
              await ui('list.children['+j+'].firstChild.click()')
              await wait(()=>ui('!!list.children['+j+'].querySelector("[aria-current]")'))
            }
            const source=await page(`(()=>{
              const [r]=CSS.highlights.get("sensefind-semantic")
              return [[...document.body.children].indexOf(r.startContainer.parentElement),r.startOffset,r.endOffset,r.toString()]
            })()`)
            assert.deepEqual(source,[Number(h.paragraphId.split(':').at(-1)),h.start,h.end,h.text])
          }
        }
      })
      const {coldMs,excluded}=rows.at(-1)
      records.push({...info,coldMs,excluded})
      for(const {id,warmMs,ranks} of rows.slice(1,-1)){
        records.push({strategy,id,warmMs,order:ranks.map(h=>h[0])})
      }
      console.log('PASS',strategy,doc.id,info.indexMs,'ms',info.chromeMiB,'MiB')
    }
  }
  return records
}
