import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'

const passages=[
  'The clinical trial enrolled forty-two adult volunteers.',
  '도서관은 시험 기간에 자정까지 연장 운영합니다.',
  'The engineering team reduced server latency by caching database queries.',
  '태양광 패널은 햇빛을 전기 에너지로 변환합니다.',
  'University scholarships cover tuition for students with financial need.',
  '해양 오염의 주요 원인 중 하나는 플라스틱 쓰레기입니다.',
  'A bicycle helmet protects the head during a crash.',
  '김치 발효에는 유산균과 적절한 온도가 중요합니다.',
  'The telescope detected a planet orbiting a distant star.',
  '철새는 겨울이 되면 따뜻한 남쪽으로 이동합니다.',
  'The piano recital starts at seven in the concert hall.',
  '환자는 수술 전에 여덟 시간 동안 금식해야 합니다.'
]
const tasks=[
  ['en','How many people participated in the medical study?',0],
  ['en','What can protect a cyclist in an accident?',6],
  ['ko','시험 기간 도서관 마감 시간은?',1],
  ['ko','김치를 발효시키는 미생물은?',7],
  ['mixed','서버 latency를 낮춘 caching 방법은?',2],
  ['mixed','플라스틱 waste가 ocean에 미치는 영향',5],
  ['ko-en','학비를 지원하는 장학금',4],
  ['ko-en','멀리 있는 별의 행성 관측',8],
  ['en-ko','How is sunlight converted to electricity?',3],
  ['en-ko','How long should I avoid eating before surgery?',11]
]
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms))
async function until(check){
  for(let i=0;i<1000;i++){if(await check())return;await sleep(30)}
  throw Error('timeout '+check)
}
export function indexAudit(mode){
  assert.ok(['auto','wasm','missing','fallback','failure'].includes(mode))
  const path=mode==='missing'?'dist/index-missing':'dist/index-test'
  const workers=new Set(),errors=[]
  let attached=0
  return {path,event({method,params:p},call){
    if(method==='Target.attachedToTarget'&&p.targetInfo.type==='worker'){
      const id=p.sessionId
      workers.add(id)
      attached++
      ;(async()=>{
        await call('Network.enable',{},id)
        await call('Network.setBlockedURLs',{urls:['http://*','https://*','ws://*','wss://*']},id)
        await call('Runtime.runIfWaitingForDebugger',{},id)
      })().catch(e=>errors.push(e.message))
    }
    if(method==='Target.detachedFromTarget')workers.delete(p.sessionId)
    if(method==='Network.webSocketCreated')errors.push('socket')
  },async run({ui,page,panel,call,search}){
    await call('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true,
      filter:[{type:'worker'}]},panel.sessionId)
    await page('document.body.innerHTML='+JSON.stringify(passages.map((s,i)=>
      '<p id="p'+i+'"><strong>'+s.slice(0,3)+'</strong>'+s.slice(3)+'</p>').join(''))+';true')
    assert.equal(await search('clinical trial'),1)
    assert.equal(attached,0)
    await ui(`(async()=>{
      const {createSession}=await import(chrome.runtime.getURL('index-session.js'))
      window.idx=createSession('${mode==='wasm'||mode==='missing'?'wasm':'webgpu'}')
    })()`)
    if(mode==='missing')assert.ok(!existsSync(path+'/models/onnx/model.onnx'))
    if(mode==='fallback'||mode==='failure'){
      // Simulate a backend error at the worker boundary, before inference.
      await ui(`window.Worker=class extends Worker {
        postMessage(d){
          if(d.device==='webgpu'||${mode==='failure'})setTimeout(()=>this.onmessage({data:{error:'backend failed'}}),150)
          else super.postMessage(d)
        }
      };true`)
    }
    const query=(q,k=5)=>ui('idx.search('+JSON.stringify(q)+','+k+').catch(e=>({error:e.message}))')
    if(mode==='missing'||mode==='failure'){
      const result=await query(tasks[0][1])
      console.log(mode,result)
      assert.equal(result.error,mode==='missing'?'missing asset':'backend failed')
      assert.equal(await ui('idx.phase'),'idle')
      await until(()=>workers.size===0)
      assert.equal(await search('clinical trial'),1)
      await ui('idx.dispose()')
      return
    }
    let peak=0,samples=0,busy=false
    async function sample(){
      if(busy)return
      busy=true
      try {
        const ids=new Set((await call('SystemInfo.getProcessInfo')).processInfo.map(p=>p.id))
        const rows=execFileSync('tasklist.exe',['/FI','IMAGENAME eq chrome.exe','/FO','CSV','/NH'],
          {encoding:'utf8',windowsHide:true}).split('\n')
        const mib=Math.round(rows.map(l=>l.split('","')).filter(c=>ids.has(+c[1]))
          .reduce((n,c)=>n+Number(c[4].replace(/\D/g,'')),0)/1024)
        peak=Math.max(peak,mib)
        samples++
        return mib
      } finally {busy=false}
    }
    const base=await sample()
    const timer=setInterval(()=>sample().catch(e=>errors.push(e.message)),400)
    try{
      const cold=await query(tasks[0][1])
      console.log(mode,'cold',JSON.stringify(cold.metrics??cold.error))
      assert.ok(cold.metrics)
      assert.equal(cold.metrics.device,mode==='auto'?'webgpu':'wasm')
      assert.equal(cold.metrics.reused,false)
      assert.equal(cold.metrics.bytes,12*384*4)
      if(mode==='fallback')assert.equal(cold.metrics.reason,'backend failed')
      const times=[],ranks=[]
      for(const [slice,q,gold] of tasks){
        const {hits,metrics}=await query(q)
        assert.ok(metrics.reused && !metrics.documentMs)
        assert.equal(hits.length,5)
        for(const h of hits)assert.equal(h.text,passages[h.ordinal])
        times.push(metrics.elapsedMs)
        ranks.push([slice,hits.findIndex(h=>h.ordinal===gold)+1])
      }
      const all=await query(tasks[0][1],10)
      assert.equal(all.hits.length,10)
      for(const [i,h] of all.hits.entries()){
        assert.ok(Number.isFinite(h.score)&&Math.abs(h.score)<=1.001)
        if(i)assert.ok(h.score<=all.hits[i-1].score)
      }
      for(let k=1;k<=10;k++){
        const r=await query(tasks[0][1],k)
        assert.ok(r.metrics.reused)
        assert.deepEqual(r.hits.map(h=>h.id),all.hits.slice(0,k).map(h=>h.id))
        times.push(r.metrics.elapsedMs)
      }
      assert.deepEqual(cold.hits.map(h=>h.id),all.hits.slice(0,5).map(h=>h.id))
      clearInterval(timer)
      times.sort((a,b)=>a-b)
      console.log(JSON.stringify({ranks,hit:ranks.filter(r=>r[1]).length/10,
        mrr:ranks.reduce((s,[,r])=>s+(r?1/r:0),0)/10,warmP50:(times[9]+times[10])/2,warmP95:times[18],
        base,peak,samples,attached}))
      await page('document.querySelector("p").append(" Updated.")')
      await until(async()=>await ui('idx.phase')==='idle'&&workers.size===0)
      if(mode==='wasm'){
        const long='the '.repeat(509).trimEnd()
        await page('document.body.innerHTML='+JSON.stringify('<h2>Methods</h2><p>'+long+
          '</p><p>😀 참가자  <strong>Sample</strong> size 42</p>')+';true')
        const fresh=await query(tasks[0][1])
        assert.equal(fresh.metrics.reused,false)
        assert.notEqual(fresh.hits[0].revision,cold.hits[0].revision)
        const ordered=fresh.hits.toSorted((a,b)=>a.ordinal-b.ordinal)
        assert.equal(ordered.length,4)
        assert.equal(ordered[1].paragraphId,ordered[2].paragraphId)
        assert.equal(ordered[1].end,ordered[2].start)
        assert.equal(ordered[1].text+ordered[2].text,long)
        assert.equal(ordered[3].text,'😀 참가자  Sample size 42')
        assert.deepEqual(ordered[3].headingPath,['Methods'])
        for(const k of [0,11,2.5])assert.equal((await query('study',k)).error,'invalid input')
        assert.equal((await query('the '.repeat(600))).error,'query too long')
        await until(()=>workers.size===0)
        await page('document.body.innerHTML='+JSON.stringify('<p>clinical trial</p>'.repeat(40))+';true')
        const exactTiming=()=>ui(`new Promise(resolve=>{
          query.value="clinical trial"
          const start=performance.now()
          const observer=new MutationObserver(()=>{
            if(!counts.textContent)return
            observer.disconnect()
            resolve([performance.now()-start,list.children.length,idx.phase])
          })
          observer.observe(counts,{childList:true})
          document.querySelector("form").requestSubmit()
        })`)
        const idle=await exactTiming()
        await ui('window.pendingIndex=idx.search("trial").catch(e=>e.message);true')
        await until(()=>workers.size===1)
        const busyTiming=await exactTiming()
        console.log('Exact panel idle vs concurrent',idle,busyTiming)
        assert.equal(busyTiming[1],5)
        assert.equal(busyTiming[2],'starting')
        await until(async()=>await ui('idx.phase')==='embedding')
        await ui('idx.cancel()')
        assert.equal(await ui('pendingIndex'),'cancelled')
        await until(()=>workers.size===0)
        await ui('window.staleIndex=idx.search("trial").catch(e=>e.message);true')
        await until(()=>workers.size===1)
        await page('document.querySelector("p").remove()')
        assert.equal(await ui('staleIndex'),'stale')
        await until(()=>workers.size===0)
        console.log('PASS rebuild, split + inline anchors, invalid K, query limit, Exact during load, cancel and stale in-flight')
      }
      await ui('idx.dispose()')
      assert.deepEqual(errors,[])
      console.log('PASS top-k, mapped spans, reuse, invalidation, live workers',workers.size)
    }finally{clearInterval(timer)}
  }}
}
