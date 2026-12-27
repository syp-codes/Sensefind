import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'

const sleep = ms=>new Promise(ok=>setTimeout(ok,ms))
async function until(check,ms=10000){
  const deadline=Date.now()+ms
  do {
    if(await check())return
    await sleep(40)
  }while(Date.now()<deadline)
  throw Error('timeout: '+check)
}
export function audit(mode){
  assert(['auto','wasm','fallback','cancel','control'].includes(mode))
  const path=mode==='control'?'dist/exact-control':'dist/sensefind'
  const workers=new Set(),requests=[],errors=[]
  let attached=0,restricted=0
  const offlineOptions={offline:true,latency:0,downloadThroughput:0,uploadThroughput:0}
  async function configure(call,session){
    await call('Network.enable',{},session)
    await call('Network.setBlockedURLs',{urls:['http://*','https://*','ws://*','wss://*']},session)
    restricted++
    await call('Runtime.runIfWaitingForDebugger',{},session)
  }
  return {
    path,
    event({method,params:p},call){
      if(method==='Target.attachedToTarget'&&p.targetInfo.type==='worker'){
        workers.add(p.sessionId)
        attached++
        configure(call,p.sessionId).catch(e=>errors.push(e.message))
      }
      if(method==='Target.detachedFromTarget')workers.delete(p.sessionId)
      if(method==='Network.requestWillBeSent')requests.push(p.request.url)
      if(method==='Network.webSocketCreated')errors.push('socket')
    },
    async run({ui,call,search,panel,extension}){
      const result=()=>ui('document.getElementById("probe").textContent')
      const click=id=>ui('document.getElementById("'+id+'").click()')
      await call('Network.emulateNetworkConditions',offlineOptions,panel.sessionId)
      await call('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true,filter:[{type:'worker'}]},panel.sessionId)
      assert.equal(await search('Alpha trial'),4)
      assert.equal(attached,0)
      assert(!requests.some(u=>/\/models\/|\/vendor\//.test(u)))
      if(mode==='control')assert(!existsSync(path+'/models'))
      let peak=0, samples=0, busy=false
      async function sample(){
        if(busy)return
        busy=true
        try{
          const {processInfo}=await call('SystemInfo.getProcessInfo')
          const ids=new Set(processInfo.map(p=>p.id))
          const lines=execFileSync('tasklist.exe',['/FI','IMAGENAME eq chrome.exe','/FO','CSV','/NH'],{encoding:'utf8',windowsHide:true}).split('\n')
          const kib=lines.map(l=>l.split('","')).filter(cols=>ids.has(+cols[1]))
            .reduce((s,cols)=>s+Number(cols[4].replace(/\D/g,'')),0)
          const mib=Math.round(kib/1024)
          peak=Math.max(peak,mib)
          samples++
          return mib
        }finally{busy=false}
      }
      const baseline=await sample()
      const interval=setInterval(()=>sample().catch(e=>errors.push(e.message)),500)
      try{
        await click(['control','cancel'].includes(mode)?'wasm':mode)
        if(mode==='cancel'){
          await until(async()=>await result()==='Loading assets')
          assert(workers.size>0)
          assert.equal(await search('item'),5)
          await click('cancel')
        }
        await until(async()=> (await result()).startsWith('{')||errors.length,110000)
        assert.deepEqual(errors,[])
        const row=JSON.parse(await result())
        console.log('probe',mode,JSON.stringify(row))
        await until(()=>workers.size===0)
        await sleep(800)
        assert.equal(await result(),JSON.stringify(row))
        assert.equal(await search('Alpha trial'),4)
        const external=requests.filter(u=>!u.startsWith('chrome-extension://'+extension+'/'))
        console.log(JSON.stringify({baseline,peak,samples,attached,restricted,live:workers.size,requests:requests.length,external:external.length}))
        assert.equal(external.length,0)
        assert.equal(attached,restricted)
        assert(attached>0)
        if(mode==='control')assert.match(row.error,/transformers\.min\.js/)
        else if(mode==='cancel')assert(row.cancelled)
        else{
          assert.equal(row.dimension,384)
          assert.equal(row.norms.length,2)
          assert(row.norms.every(n=>Math.abs(n-1)<.001))
          assert.equal(new Set(row.seen).size,5)
          assert.equal(row.device,mode==='auto'?'webgpu':'wasm')
          assert.equal(row.submits>0,mode==='auto')
          if(mode==='fallback'){
            assert.equal(row.reason,'no adapter')
            assert.equal(attached,2)
          }
        }
      }finally{clearInterval(interval)}
    }
  }
}
