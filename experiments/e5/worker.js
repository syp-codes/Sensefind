const now=()=>performance.now()
let submits=0, blocked=0
const get=globalThis.fetch.bind(globalThis)
globalThis.fetch=(resource,opts)=>{
  const url=new URL(resource.url??resource,location.href)
  if(url.origin!==location.origin || !/^\/(models|vendor)\//.test(url.pathname) || url.search){
    blocked++
    throw Error('blocked fetch')
  }
  return get(resource,opts)
}
if(globalThis.GPUQueue){
  const submit=GPUQueue.prototype.submit
  GPUQueue.prototype.submit=function(...args){submits++;return submit.apply(this,args)}
}
const passages=['The researchers enrolled 42 participants in the trial.',
  'The museum is closed on Mondays.','The train leaves at noon.']
const queries=['How many people took part in the study?', '연구 참여 인원은 몇 명인가요?', '이 study의 sample size는?']
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
onmessage=async ({data})=>{
  const {mode,n}=typeof data==="string"?{mode:data}:data
  const r={mode,n}
  const scale=n?await import("./scale.js"):null
  try{
    const start=now()
    const {env,pipeline}=await import('./vendor/transformers.min.js')
    env.allowRemoteModels=false
    env.allowLocalModels=true
    env.useBrowserCache=false
    env.localModelPath=location.origin+'/'
    Object.assign(env.backends.onnx.wasm,{numThreads:1,proxy:false,wasmPaths:{wasm:location.origin+'/vendor/ort-wasm-simd-threaded.jsep.wasm'}})
    const requestAdapter=mode==='fallback'?async()=>null:()=>navigator.gpu?.requestAdapter()
    const device=mode==='wasm'?'wasm':await requestAdapter()?'webgpu':'wasm'
    if(mode==='webgpu' && device!=='webgpu')throw Error('no adapter')
    r.device=device
    const embed=await pipeline('feature-extraction','models',{device,dtype:'fp32',local_files_only:true})
    r.load=now()-start
    const encode=async text=>{
      const v=(await embed(text,{pooling:'mean',normalize:true})).data
      if(v.length!==384||!Number.isFinite(dot(v,v))||Math.abs(dot(v,v)-1)>0.001)throw Error('invalid embedding')
      return v
    }
    if(scale){
      await scale.measure({r,n,embed,encode,dot,count:()=>submits})
    }else{
    const docs=[],t=now()
    for(const p of passages)docs.push(await encode('passage: '+p))
    r.docs=now()-t
    const before=submits
    r.samples=[]
    r.ranks=[]
    for(let i=0;i<(mode==='fallback'?1:11);i++){
      const s=now()
      const q=await encode('query: '+queries[Math.max(0,i-1)%3])
      const scores=docs.map(d=>dot(q,d))
      r.samples.push(now()-s)
      r.ranks.push(scores.indexOf(Math.max(...scores)))
      if(!i)r.firstScores=scores
    }
    r.querySubmits=submits-before
    }
    r.heap=performance.memory?.usedJSHeapSize
    await embed.dispose()
  }catch(e){r.error=String(e).slice(0,240)}
  postMessage({...r,submits,blocked})
}
