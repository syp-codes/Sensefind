async function run(mode){
  const worker=new Worker('/worker.js',{type:'module'})
  const result=await new Promise(resolve=>{
    const timer=setTimeout(()=>resolve({mode,error:'worker timeout'}),60000)
    worker.addEventListener('message',()=>clearTimeout(timer))
    worker.onmessage=e=>resolve(e.data)
    worker.onerror=e=>resolve({mode,error:e.message})
    worker.postMessage(mode)
  })
  worker.terminate()
  await fetch('/metrics',{method:'POST',body:JSON.stringify(result)})
  return result
}
async function main(){
  if(location.hash==='#recovery'){
    const r=await run('wasm')
    if(!r.blocked&&!r.error)await run('fallback')
    await fetch('/metrics',{method:'POST',body:JSON.stringify('done')})
    window.close()
    return
  }
  const failed=new Set()
  const warm={webgpu:[],wasm:[]}
  for(let n=0;n<3;n++){
    for(const mode of ['webgpu','wasm']){
      if(failed.has(mode))continue
      const r=await run(mode)
      if(r.error||r.blocked)failed.add(mode)
      else warm[mode].push(...r.samples.slice(1))
      if(r.blocked)return
      await new Promise(done=>setTimeout(done,750))
    }
  }
  if(!failed.has('wasm'))await run('fallback')
  for(const [mode,times] of Object.entries(warm)){
    times.sort((a,b)=>a-b)
    const percentile=p=>times[Math.ceil(p*times.length)-1]
    await fetch('/metrics',{method:'POST',body:JSON.stringify({mode,n:times.length,p50:percentile(.5),p95:percentile(.95)})})
  }
  await fetch('/metrics',{method:'POST',body:JSON.stringify('done')})
  document.body.textContent='EXP-01 finished'
  window.close()
}
main()
