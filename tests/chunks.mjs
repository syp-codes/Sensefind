import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

export function packageChunks(){
  const root='dist/chunk-test'
  for(const dir of ['models','vendor'])mkdirSync(root+'/'+dir,{recursive:true})
  for(const f of ['background.js','panel.js','panel.html','panel.css','highlight.css','source.js','page.js','chunks.js'])
    copyFileSync('extension/'+f,root+'/'+f)
  for(const f of ['vendor/transformers.min.js','models/tokenizer_config.json','models/tokenizer.json'])
    copyFileSync('experiments/e5/'+f,root+'/'+f)
  copyFileSync('tests/baselines/chunks-02a3.js',root+'/chunks-02a3.js')
  copyFileSync('tests/chunk-worker.js',root+'/chunk-worker.js')
  const manifest=JSON.parse(readFileSync('extension/manifest.json'))
  manifest.content_security_policy.extension_pages =
    "default-src 'self'; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"
  writeFileSync(root+'/manifest.json',JSON.stringify(manifest))
  return root
}

export async function testChunks({page,ui,inspect,call,worker}){
  await ui(`window.chunkWorker=new Worker('chunk-worker.js',{type:'module'});true`)
  async function send(data){
    const result=await ui(`new Promise((ok,fail)=>{
      chunkWorker.onmessage=e=>ok(e.data)
      chunkWorker.onerror=e=>fail(Error(e.message))
      chunkWorker.postMessage(${JSON.stringify(data)})
    })`)
    assert.ok(!result.error,result.error)
    return result
  }
  const {counts,boundaries,overhead}=await send(null)
  console.log('Boundary counts',counts,'overhead',overhead)
  assert.deepEqual(counts,[511,512,513])
  const sessionId=worker()
  assert.ok(sessionId)
  await call('Network.enable',{},sessionId)
  await call('Runtime.enable',{},sessionId)
  async function heap(){
    await call('HeapProfiler.collectGarbage',{},sessionId)
    return (await call('Runtime.getHeapUsage',{},sessionId)).usedSize
  }
  const before=await heap()
  const sentence='The participants completed the study. '
  const repeated='  😀 참가자  <strong>Sample</strong> size 42  '
  const html=['<h2>Methods</h2>',...[repeated,repeated,...boundaries,
    sentence.repeat(200),'한국어 논문을 검토합니다. '.repeat(120),
    '이 study의 sample size는 42명입니다. '.repeat(100),
    '👩🏽‍🔬é실험'.repeat(240),'<b>'+('연구 '.repeat(350))+'</b>  '+('case '.repeat(500))
  ].map(s=>'<p>'+s+'</p>')].join('')
  await page('document.body.innerHTML='+JSON.stringify(html)+';true')
  const paras=await inspect(()=>{
    globalThis.chunkSnapshot=globalThis.senseFindSource.capture({mapOriginal:true})
    return chunkSnapshot.paragraphs
  })
  assert.equal(paras.length,11)
  const modes=['original','optimized','balanced']
  const samples={original:[],optimized:[],balanced:[]}
  const expected={}
  for(const mode of modes){
    const {groups}=await send({paras,mode,verify:true})
    await validate(groups)
    expected[mode]=groups
    console.log(mode,'post-GC heap bytes relative to',before,(await heap())-before,
      'tokens',JSON.stringify(groups.map(g=>g.map(c=>c.tokens))))
  }
  assert.ok(expected.balanced[5][1].tokens>expected.optimized[5][1].tokens)
  assert.ok(expected.balanced[5][0].text.endsWith(' '))
  const orders=['012','210','120','021','201','102']
  for(let i=0;i<20;i++)for(const key of orders[i%orders.length]){
    const mode=modes[key]
    const {groups,...stats}=await send({paras,mode})
    assert.deepEqual(groups,expected[mode])
    samples[mode].push(stats)
  }
  function percentile(values,q=.5){
    values.sort((a,b)=>a-b)
    const i=Math.ceil(values.length*q)-1
    const value=q===.5 && values.length%2===0 ? (values[i]+values[i+1])/2 : values[i]
    return +value.toFixed(2)
  }
  for(const [mode,rows] of Object.entries(samples)){
    console.log(mode,JSON.stringify({
      calls:rows[0].calls,encodeMs:percentile(rows.map(r=>r.encodeMs)),
      p50:percentile(rows.map(r=>r.ms)),p95:percentile(rows.map(r=>r.ms),.95),
      perParagraph:paras.map((_,i)=>[rows[0].profile[i][0],percentile(rows.map(r=>r.profile[i][1]))]),
      times:rows.map(r=>+r.ms.toFixed(1))
    }))
  }
  async function validate(groups){
    const chunks=groups.flat()
    assert.equal(new Set(chunks.map(c=>c.id)).size,chunks.length)
    assert.deepEqual(groups.slice(0,6).map(g=>g.length),[1,1,1,1,1,2])
    const segmenter=new Intl.Segmenter('en',{granularity:'grapheme'})
    for(const [i,p] of paras.entries()){
      const group=groups[i]
      if(i>=6)assert.ok(group.length>1)
      assert.equal(group.map(c=>c.text).join(''),p.original)
      const starts=new Set(Array.from(segmenter.segment(p.original),s=>s.index))
      let offset=0
      for(const c of group){
        assert.equal(c.paragraphId,p.id)
        assert.deepEqual(c.headingPath,['Methods'])
        assert.equal(c.headingLevel,p.headingLevel)
        assert.equal(c.start,offset)
        assert.ok(starts.has(c.start))
        assert.equal(c.text,p.original.slice(c.start,c.end))
        if(i===6)assert.equal(c.end%sentence.length,0)
        offset=c.end
      }
      assert.equal(offset,p.original.length)
    }
    const spans=groups.flatMap(g=>g.map((c,i)=>[c.paragraphId,c.start,c.end,
      (g[i-1]??c).start,(g[i+1]??c).end]))
    const check=async()=>ui(`(async()=>{
      const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
      const [frame]=await chrome.scripting.executeScript({target:{tabId:tab.id},args:[${JSON.stringify(spans)}],
        func:spans=>spans.map(([id,a,b,l,r])=>[chunkSnapshot.resolveOriginal(id,a,b)?.toString(),
          chunkSnapshot.resolveOriginal(id,l,r)?.toString()])})
      return frame.result
    })()`)
    const actual=await check()
    for(const [i,[id,,,l,r]] of spans.entries())
      assert.deepEqual(actual[i],[chunks[i].text,paras.find(p=>p.id===id).original.slice(l,r)])
    console.log('PASS',paras.length,'paragraphs',chunks.length,'chunks, coverage and context')
  }
  await page('document.querySelector("h2").textContent="Updated"')
  assert.ok(await inspect(()=>{const s=chunkSnapshot;delete globalThis.chunkSnapshot
    return s.resolveOriginal(s.paragraphs[1].id,0,1)===null}))
  await ui('chunkWorker.terminate()')
  console.log('PASS deterministic chunking and stale anchors')
}
