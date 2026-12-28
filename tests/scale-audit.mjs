import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {createHash} from 'node:crypto'

const topics=['Sleep duration increased by','혈압 평균 감소량은','Battery life improved by',
  '교통량 변화는','The clinical trial enrolled','서버 latency 감소율은',
  'Ocean temperature rose by','도서관 방문자 수는','Solar generation reached',
  '학습 accuracy 개선은','Rainfall decreased by','대기 오염 농도는']
const queries=['hours of sleep','혈압 변화','배터리 지속 시간','clinical trial participants','서버 응답 속도']
const units=['hours','mmHg','minutes','대','people','percent','degrees','명','kWh','percent','mm','ppm']
const delay=ms=>new Promise(ok=>setTimeout(ok,ms))
function fixture(n){
  return '<main>'+Array.from({length:n},(_,i)=>{
    const t=i%topics.length
    return '<p id="r'+i+'">Study '+(i+1)+'. <strong>'+topics[t]+'</strong> '+(1+(i*37)%97)+' '+units[t]+'.</p>'
  }).join('')+'</main>'
}

export function scaleAudit(size,device,width){
  const n=Number(size),batch=Number(width)
  assert.ok([12,50,100,250,500,1000].includes(n)&&[1,8].includes(batch)&&['wasm','webgpu'].includes(device))
  const workers=new Set(),errors=[]
  let detached
  return {path:'dist/scale',event({method,params:p},call){
    if(method==='Target.attachedToTarget'&&p.targetInfo.type==='worker'){
      const id=p.sessionId
      workers.add(id)
      ;(async()=>{
        await call('Network.enable',{},id)
        await call('Network.setBlockedURLs',{urls:['http://*','https://*','ws://*','wss://*']},id)
        await call('Runtime.runIfWaitingForDebugger',{},id)
      })().catch(e=>errors.push(e.message))
    }
    if(method==='Target.detachedFromTarget'&&workers.delete(p.sessionId))detached=performance.now()
    if(method==='Network.webSocketCreated')errors.push('socket')
  },async run({ui,page,panel,call}){
    const html=fixture(n)
    const row={n,device,batch,hash:createHash('sha256').update(html).digest('hex'),samples:0,peak:0}
    await call('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true,
      filter:[{type:'worker'}]},panel.sessionId)
    await page('document.body.innerHTML='+JSON.stringify(html)+';true')
    let sampling
    async function sample(){
      const ids=new Set((await call('SystemInfo.getProcessInfo')).processInfo.map(p=>p.id))
      const {stdout}=await promisify(execFile)('tasklist.exe',['/FI','IMAGENAME eq chrome.exe','/FO','CSV','/NH'],{windowsHide:true})
      const kib=stdout.split('\n').map(l=>l.split('","')).filter(c=>ids.has(+c[1]))
        .reduce((a,c)=>a+Number(c[4].replace(/\D/g,'')),0)
      const mib=Math.round(kib/1024)
      if(!mib)throw Error('No memory samples')
      row.samples++
      row.peak=Math.max(mib,row.peak)
      return mib
    }
    row.base=await sample()
    const timer=setInterval(()=>{
      if(!sampling)sampling=sample().catch(e=>errors.push(e.message)).finally(()=>{sampling=null})
    },500)
    try{
      // The panel times Exact directly. CDP polling is outside this measurement.
      await ui(`(async()=>{
        window.scaleBatch=${batch}
        const {createSession}=await import(chrome.runtime.getURL('index-session.js'))
        window.session=createSession('${device}')
        window.exactOnce=()=>new Promise(resolve=>{
          query.value='Study'
          const ob=new MutationObserver(()=>{
            if(!counts.textContent)return
            ob.disconnect()
            resolve({ms:performance.now()-t,hits:list.children.length,phase:session.phase})
          })
          ob.observe(counts,{childList:true})
          const t=performance.now()
          document.querySelector('form').requestSubmit()
        })
        window.onScalePhase=()=>{window.concurrent=exactOnce()}
      })()`)
      const cold=await ui('session.search("hours of sleep",5).then(r=>r.metrics).catch(e=>({error:e.message}))')
      Object.assign(row,cold)
      if(cold.error)throw Error(cold.error)
      assert.equal(cold.count,n)
      assert.equal(cold.device,device)
      row.throughput=n*1000/cold.documentMs
      row.exact=await ui('concurrent')
      assert.equal(row.exact.hits,5)
      row.idle=await ui('exactOnce().then(r=>r.ms)')
      const warm=await ui(`(async()=>{
        const queries=${JSON.stringify(queries)}
        const ranks=[],times=[],anchors=[]
        for(let i=0;i<20;i++){
          const {hits,metrics}=await session.search(queries[i%5],5)
          if(!metrics.reused||hits.length!==5)throw Error('reuse')
          times.push(metrics.elapsedMs)
          ranks.push(hits.map(h=>h.ordinal))
          if(i<5)anchors.push(...hits)
        }
        const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
        const [frame]=await chrome.scripting.executeScript({target:{tabId:tab.id},args:[anchors],func:anchors=>{
          const snapshot=globalThis.senseFindSource.capture({mapOriginal:true})
          let verified=0
          for(const h of anchors){
            const range=snapshot.resolveOriginal(h.paragraphId,h.start,h.end)
            const p=document.getElementById('r'+h.ordinal)
            if(!range||!p.contains(range.startContainer)||!p.contains(range.endContainer)||range.toString()!==h.text)continue
            p.scrollIntoView({block:'center',behavior:'instant'})
            const rect=range.getBoundingClientRect()
            if(rect.top<innerHeight&&rect.bottom>0)verified++
          }
          return verified
        }})
        return {ranks,times,verified:frame.result}
      })()`)
      row.ranks=warm.ranks.slice(0,5)
      row.repeats=warm.ranks.filter((r,i)=>String(r)===String(row.ranks[i%5])).length
      row.verified=warm.verified
      row.warm=warm.times.sort((a,b)=>a-b)
      row.p50=(row.warm[9]+row.warm[10])/2
      row.p95=row.warm[18]
      assert.equal(row.verified,25)
      clearInterval(timer)
      await sampling
      // Rebuild with the same initialized model to cancel during inference.
      const t=performance.now()
      const cancel=await ui(`(async()=>{
        let start
        window.onScalePhase=()=>setTimeout(()=>{start=performance.now();session.cancel()},5)
        session.rebuild()
        try{await session.search('trial');return {error:'completed before cancel'}}
        catch(e){return {reason:e.message,ms:performance.now()-start,at:performance.timeOrigin+start}}
      })()`)
      row.cancel=cancel.ms
      row.cancelReason=cancel.reason??cancel.error
      for(let i=0;i<200&&workers.size;i++)await delay(50)
      row.detachMs=detached===undefined||!cancel.at?null:performance.timeOrigin+detached-cancel.at
      row.cancelTrialMs=performance.now()-t
      assert.equal(cancel.reason,'cancelled')
      assert.equal(workers.size,0)
      assert.deepEqual(errors,[])
    }finally{
      clearInterval(timer)
      await sampling
      console.log('RESULT '+JSON.stringify(row))
    }
  }}
}
