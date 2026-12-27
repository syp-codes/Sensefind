import {chunkParagraph, passageTokens} from './chunks.js'

const root = new URL('./',location.href)
const assets = new Set(['models/config.json','models/tokenizer_config.json','models/tokenizer.json',
  'models/onnx/model.onnx','vendor/ort-wasm-simd-threaded.jsep.wasm'].map(path=>new URL(path,root).href))
const localFetch = self.fetch.bind(self)
let failure
self.fetch = async (input,options) => {
  const url = new URL(input.url ?? input,root)
  if (!assets.has(url.href) || (options?.method ?? input.method ?? 'GET') !== 'GET') {
    failure = 'blocked request'
    throw Error(failure)
  }
  try {
    const r = await localFetch(input,{...options,redirect:'error'})
    if (!r.ok) throw Error()
    return r
  } catch {
    failure = 'missing asset'
    throw Error(failure)
  }
}

let pipeline, index
const now = () => performance.now()
async function encode(input) {
  const output = await pipeline(input,{pooling:'mean',normalize:true})
  const v = output.data
  if (v.length!==384 || !v.every(Number.isFinite) || Math.abs(Math.hypot(...v)-1)>.001)
    throw Error('Invalid embedding')
  return v
}

async function initialize(device) {
  if (device==='webgpu' && !await navigator.gpu?.requestAdapter()) throw Error('No adapter')
  const {env,pipeline:create} = await import('./vendor/transformers.min.js')
  env.allowRemoteModels=false
  env.allowLocalModels=true
  env.localModelPath=root.href
  env.useBrowserCache=false
  Object.assign(env.backends.onnx.wasm,{numThreads:1,proxy:false,
    wasmPaths:{wasm:new URL('vendor/ort-wasm-simd-threaded.jsep.wasm',root).href}})
  pipeline=await create('feature-extraction','models',{device,dtype:'fp32',local_files_only:true})
}

async function build(paragraphs,revision,metrics) {
  let start=now()
  const chunks=paragraphs.flatMap(p=>chunkParagraph(p,pipeline.tokenizer))
  metrics.chunkMs=now()-start
  start=now()
  const vectors=new Float32Array(chunks.length*384)
  postMessage({phase:'embedding'})
  for(const [i,c] of chunks.entries()){
    if(passageTokens(pipeline.tokenizer,c.text)!==c.tokens || c.tokens>512) throw Error('Token mismatch')
    vectors.set(await encode('passage: '+c.text),384*i)
  }
  metrics.documentMs=now()-start
  return {revision,chunks,vectors}
}

function rank(query,k) {
  // Dot product equals cosine for the unit-length outputs checked above.
  return index.chunks.map((_,i)=>{
    let score=0
    for(let d=0;d<384;d++) score+=query[d]*index.vectors[384*i+d]
    return {i,score}
  }).sort((a,b)=>b.score-a.score || a.i-b.i).slice(0,k)
    .map(({i,score})=>({...index.chunks[i],ordinal:i,score,revision:index.revision}))
}

self.onmessage=async ({data:{device,revision,paragraphs,query,k}})=>{
  try {
    const metrics={reused:!!index}
    if (!pipeline) {
      const start=now()
      await initialize(device)
      metrics.initMs=now()-start
    }
    const input='query: '+query
    if (pipeline.tokenizer.encode(input,{add_special_tokens:true}).length>512)
      return postMessage({error:'query too long'})
    if (!index) index=await build(paragraphs,revision,metrics)
    if (index.revision!==revision) return postMessage({error:'stale'})
    const start=now()
    const hits=rank(await encode(input),k)
    postMessage({hits,metrics:{...metrics,device,queryMs:now()-start,dimension:384,
      bytes:index.vectors.byteLength,count:index.chunks.length}})
  } catch {
    postMessage({error:failure || 'backend failed'})
  }
}
