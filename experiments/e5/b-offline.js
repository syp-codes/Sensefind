// Dedicated offline test. Browser page provisions local buffers before worker init.
if(typeof document!=='undefined'){
  const files={}
  for(const path of ['models/config.json','models/tokenizer_config.json','models/tokenizer.json','models/onnx/model.onnx','vendor/ort-wasm-simd-threaded.jsep.wasm']){
    files['/'+path]=await (await fetch('/'+path)).arrayBuffer()
  }
  const worker=new Worker('/b-offline.js',{type:'module'})
  const report=await new Promise(resolve=>{
    const timer=setTimeout(()=>resolve({error:'timeout'}),120000)
    worker.onmessage=e=>{clearTimeout(timer);resolve(e.data)}
    worker.onerror=e=>{clearTimeout(timer);resolve({error:e.message})}
    worker.postMessage(files,Object.values(files))
  })
  worker.terminate()
  await fetch('/metrics',{method:'POST',body:JSON.stringify({mode:'offline',device:'wasm',split:'probe',n:1,repeat:1,...report})})
  await fetch('/metrics',{method:'POST',body:'"done"'})
}else{
  onmessage=async ({data})=>{
    let reads=0,unknown=0
    try{
      globalThis.fetch=async input=>{
        const url=new URL(input.url??input,location.href)
        if(url.origin!==location.origin||!Object.hasOwn(data,url.pathname)){
          unknown++
          throw Error('unprovisioned resource')
        }
        reads++
        return new Response(data[url.pathname],{headers:{'Content-Type':url.pathname.endsWith('.wasm')?'application/wasm':'application/octet-stream'}})
      }
      const {env,pipeline}=await import('./vendor/transformers.min.js')
      env.allowRemoteModels=false
      env.allowLocalModels=true
      env.useBrowserCache=false
      env.localModelPath=location.origin+'/'
      Object.assign(env.backends.onnx.wasm,{numThreads:1,proxy:false,wasmPaths:{wasm:location.origin+'/vendor/ort-wasm-simd-threaded.jsep.wasm'}})
      const embed=await pipeline('feature-extraction','models',{device:'wasm',dtype:'fp32',local_files_only:true})
      const v=(await embed('query: When does the synthetic observatory open?',{pooling:'mean',normalize:true})).data
      const norm=Math.sqrt(v.reduce((s,x)=>s+x*x,0))
      await embed.dispose()
      postMessage({reads,unknown,norm,dimension:v.length})
    }catch(e){postMessage({reads,unknown,error:String(e).slice(0,200)})}
  }
}
