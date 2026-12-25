import {dataset,sizes} from './b-data.js'
let sealed=false
const now=()=>performance.now()
let submits=0, blocked=0
const get=globalThis.fetch.bind(globalThis)
globalThis.fetch=(resource,opts)=>{
  const url=new URL(resource.url??resource,location.href)
  if(sealed||url.origin!==location.origin || !/^\/(models|vendor)\//.test(url.pathname) || url.search){
    blocked++
    throw Error('blocked fetch')
  }
  return get(resource,opts)
}
if(globalThis.GPUQueue){
  const submit=GPUQueue.prototype.submit
  GPUQueue.prototype.submit=function(...args){submits++;return submit.apply(this,args)}
}
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
onmessage=async ({data})=>{
  const {mode,n}=typeof data==="string"?{mode:data}:data
  const r={...data}
  if(mode==='crash'){setTimeout(()=>{throw Error('injected')},0);return}
  const {docs,queries}=dataset(data.split)
  const tasks=queries.filter(q=>q.ids.every(x=>x<=n))

  try{
    const start=now()
    const {env,pipeline}=await import('./vendor/transformers.min.js')
    env.allowRemoteModels=false
    env.allowLocalModels=true
    env.useBrowserCache=false
    env.localModelPath=location.origin+(mode==='missing'?'/models/absent/':'/')
    Object.assign(env.backends.onnx.wasm,{numThreads:1,proxy:false,wasmPaths:{wasm:location.origin+'/vendor/ort-wasm-simd-threaded.jsep.wasm'}})
    const requestAdapter=mode==='fallback'?async()=>null:()=>navigator.gpu?.requestAdapter()
    const device=['wasm','missing','quality'].includes(mode)?'wasm':await requestAdapter()?'webgpu':'wasm'
    if(mode==='webgpu' && device!=='webgpu')throw Error('no adapter')
    r.device=device
    const embed=await pipeline('feature-extraction','models',{device,dtype:'fp32',local_files_only:true})
    r.load=now()-start
    const encode=async text=>{
      const v=(await embed(text,{pooling:'mean',normalize:true})).data
      if(v.length!==384||!Number.isFinite(dot(v,v))||Math.abs(dot(v,v)-1)>0.001)throw Error('invalid embedding')
      return v
    }

    if(mode==='missing')throw Error('unexpected model load')
    sealed=true
    const index=[],startDocs=now()
    for(const p of docs.slice(0,n))index.push(await encode('passage: '+p))
    r.docs=now()-startDocs
    const search=async(q,count)=>{
      const t=now(),v=await encode('query: '+q.text)
      const scores=index.map(d=>dot(v,d))
      const rank=scores.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a])
      return {ms:now()-t,top:rank[0]+1,scores}
    }
    const first=await search(tasks[0])
    r.first=first.ms
    r.prep=now()-start
    const before=submits
    r.samples=[]
    if(mode==='quality'){
      // Keep vectors in worker. Export only scalar rankings keyed by synthetic IDs.
      r.results=[]
      for(const q of tasks){
        const {scores,ms}=await search(q)
        r.samples.push(ms)
        for(const size of sizes){
          if(q.ids.some(i=>i>size))continue
          const ranking=scores.slice(0,size).map((v,i)=>[i+1,v]).sort((a,b)=>b[1]-a[1])
          r.results.push([q.id,size,ranking.slice(0,10)])
          // RRF uses the full semantic ordering, fused locally below.
          const {rankers}=await import('./b-rank.js')
          r.results.at(-1).push(...rankers(docs.slice(0,size),q.text,ranking))
        }
      }
    }else{
      r.top=[]
      const common=tasks.filter(q=>q.ids.length&&q.ids.every(i=>i<=10))
      for(let i=0;i<(mode==='fallback'?1:30);i++){
        const hit=await search(common[i%common.length])
        r.samples.push(hit.ms)
        r.top.push(hit.top)
      }
    }
    r.querySubmits=submits-before
    const tok=t=>embed.tokenizer(t).input_ids.data.length
    const lengths=docs.slice(0,n).map(p=>tok('passage: '+p))
    r.tokens=lengths.reduce((a,b)=>a+b)
    r.range=[Math.min(...lengths),Math.max(...lengths)]
    if(mode==='quality')r.queryTokens=tasks.map(q=>tok('query: '+q.text))
    await embed.dispose()
  }catch(e){r.error=String(e).slice(0,180)}
  postMessage({...r,submits,blocked})
}
