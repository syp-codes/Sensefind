import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

// Optional offline replay. Accept only the two pinned public test-cache entries.
export function contentFixture(mode){
  if(mode==='synthetic')return readFileSync('tests/content.html')
  assert.equal(mode,'cached')
  function asset(name,digest){
    const bytes=gunzipSync(readFileSync(join(process.env.SENSEFIND_REPLAY,name)))
    assert.equal(createHash('sha256').update(bytes).digest('hex'),digest)
    return bytes.toString()
  }
  const html=asset('f_000001','a6a3dd479d1b1c64c5c846c81e25be6db5153e889a40df04a8e8615705e5466e')
  const css=asset('f_000002','e844db6abe44cde79be91eb52987bb7bc5031c49c2e7b076b23eddf64267f922')
  return html.replace(/<link\b[^>]*>/gi,'').replace('</head>',()=>'<style>'+css+
    '*{transition:none!important;animation:none!important}</style></head>')
}

const queries=[
  ['mixed','Precision과 Recall의 차이'],
  ['ko','검색 결과의 정확도를 어떻게 평가해?'],
  ['en','How is the effectiveness of a retrieval system evaluated?'],
  ['absent','CMU 대학원 등록금은 얼마인가요?']
]

// Development anchors only. A mention of the two metrics does not define their difference.
function evidence(text,kind){
  if(kind==='absent')return '-'
  if(text.includes('Precision measures the fraction'))return 'D'
  if(kind!=='mixed' && /관련성 판정을 기준으로|To evaluate a retrieval system/.test(text))return 'D'
  if(text.includes('The evaluation of an information retrieval system'))return kind==='mixed'?'C':'D'
  return '-'
}

export async function contentAudit({content,ui,page,search,wait}){
  const synthetic=content==='synthetic'
  const exact=await search('Log in',10)
  assert.ok(exact>0)
  const capture=()=>ui(`(async()=>{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
    const [frame]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>{
      const src=globalThis.senseFindSource
      const t=performance.now()
      const raw=src.capture({mapOriginal:true})
      const extractMs=performance.now()-t
      const filtered=src.capture({semantic:true})
      let split=0
      const valid=filtered.paragraphs.every(p=>{
        const full=raw.paragraphs[Number(p.id.split(':').at(-1))]
        const ranges=filtered.verifiedRanges(p.id,0,p.original.length,p.original)
        if(ranges?.length>1)split++
        return full.id===p.id && full.original===p.original && ranges?.join('')===p.original
      })
      return {raw:raw.paragraphs,ids:filtered.paragraphs.map(p=>p.id),valid,split,extractMs,revision:raw.revision}
    }})
    window.captured=frame.result
    return captured
  })()`)
  const {raw,ids,valid,extractMs,revision,split}=await capture()
  assert.ok(valid,'original ranges')
  const kept=new Set(ids)
  const excluded=raw.filter(p=>!kept.has(p.id))
  assert.ok(excluded.some(p=>p.text.includes('Log in')))
  console.log({exact,raw:raw.length,kept:ids.length,excluded:excluded.length,split})
  if(synthetic){
    assert.equal(split,1)
    assert.deepEqual(raw.filter(p=>kept.has(p.id)).map(p=>p.text.trim()),[
      'Evaluation','n=42','Robotics','Methods',...raw.filter(p=>/^(😀 Precision|검색 결과의 정확도는|To evaluate)/.test(p.text)).map(p=>p.text.trim()),
      'Log in','Read the Log in instructions in the study.','Results','F1','0.91','N=7','Dataset DOI','p < .05','아니요.','😀',
      'Related links','Reference','Paper reports 42 participants.','Kim, 2026','Limitations'
    ])
    assert.equal(exact,3)
  }
  const positions=new Map(raw.map((p,i)=>[p.id,i]))
  for(const filtered of process.argv.includes('--reverse')?[true,false]:[false,true]){
    await ui(filtered?`(async()=>{
      const {createSession}=await import(chrome.runtime.getURL('index-session.js'))
      window.auditSession=createSession('webgpu',{batchSize:8})
      window.ask=q=>auditSession.search(q,5)
    })()`:`(()=>{
      window.baseline=new Worker('index-worker.js',{type:'module'})
      let first=true
      window.ask=query=>new Promise((resolve,reject)=>{
        baseline.onerror=()=>reject(Error('Worker error'))
        baseline.onmessage=({data})=>{
          if(data.error)reject(Error(data.error))
          if(data.hits)resolve({...data,revision:captured.revision})
        }
        baseline.postMessage({query,k:5,device:'webgpu',batchSize:8,revision:captured.revision,
          paragraphs:first?captured.raw:undefined})
        first=false
      })
    })()`)
    for(const [kind,query] of queries){
      const {hits,metrics:m,revision:rev}=await ui('ask('+JSON.stringify(query)+')')
      assert.equal(rev,revision)
      assert.equal(m.device,'webgpu')
      assert.equal(m.count,filtered?ids.length:raw.length)
      assert.equal(hits.length,5)
      if(!m.reused)console.log(filtered?'filtered':'raw',m.count,'extract/chunk/embed ms',
        [filtered?m.extractMs:extractMs,m.chunkMs,m.documentMs].map(n=>n.toFixed(1)))
      const labels=hits.map(h=>{
        assert.ok(positions.has(h.paragraphId))
        if(filtered)assert.ok(kept.has(h.paragraphId))
        assert.equal(raw[positions.get(h.paragraphId)].original.slice(h.start,h.end),h.text)
        return positions.get(h.paragraphId)+':'+(kept.has(h.paragraphId)?evidence(h.text,kind):'X')
      })
      console.log(kind,labels.join(' '))
      if(synthetic && kind!=='absent')assert.equal(evidence(hits[0].text,kind),'D')
      if(!synthetic && !filtered && kind==='mixed')assert.equal(hits[0].text.trim(),'Log in')
      if(filtered){
        await ui('auditSession.select(0,'+JSON.stringify(hits[0].id)+')')
        await wait(async()=>await page('Array.from(CSS.highlights.get("sensefind-semantic")??[]).join("")')===hits[0].text)
      }
    }
    if(synthetic && filtered){
      const {hits}=await ui('ask("Dataset DOI")')
      const i=hits.findIndex(h=>h.text.trim()==='Dataset DOI')
      assert.ok(i>=0)
      await ui('auditSession.select('+i+','+JSON.stringify(hits[i].id)+')')
      await wait(async()=>await page('Array.from(CSS.highlights.get("sensefind-semantic")??[]).join("")')==='Dataset DOI')
    }
    await ui(filtered?'auditSession.dispose()':'baseline.terminate()')
  }
  if(synthetic){
    await page('document.body.innerHTML="<nav>Only controls</nav>"')
    assert.equal(await search('Only controls'),1)
    assert.equal((await capture()).ids.length,0)
  }
  console.log('PASS content, source ranges, navigation, Exact and paired local retrieval')
}
