const root = new URL('./',self.location.href)
const allowed = new Set(['models/config.json','models/tokenizer_config.json','models/tokenizer.json',
  'models/onnx/model.onnx','vendor/ort-wasm-simd-threaded.jsep.wasm'].map(p=>new URL(p,root).href))
const fetchLocal = self.fetch.bind(self)
const seen = []
let blocked = false, submits = 0
self.fetch = (input, options) => {
  const url = new URL(input.url ?? input, root)
  if (!allowed.has(url.href) || (options?.method ?? input.method ?? 'GET') !== 'GET') {
    blocked = true
    throw Error('blocked fetch')
  }
  seen.push(url.pathname)
  return fetchLocal(input,{...options,redirect:'error'})
}
if (self.GPUQueue) {
  const submit = GPUQueue.prototype.submit
  GPUQueue.prototype.submit = function(...args) {
    submits++
    return submit.apply(this,args)
  }
}
onmessage = async ({data:mode}) => {
  const start = performance.now()
  try {
    if (mode !== 'wasm') {
      const adapter = mode === 'fallback' ? null : await navigator.gpu?.requestAdapter()
      if (!adapter) return postMessage({error:'no adapter'})
    }
    const device = mode === 'auto' ? 'webgpu' : 'wasm'
    const {env,pipeline} = await import('./vendor/transformers.min.js')
    env.allowRemoteModels = false
    env.allowLocalModels = true
    env.localModelPath = root.href
    env.useBrowserCache = false
    Object.assign(env.backends.onnx.wasm,{numThreads:1,proxy:false,
      wasmPaths:{wasm:new URL('vendor/ort-wasm-simd-threaded.jsep.wasm',root).href}})
    postMessage({phase:'Loading assets'})
    const embed = await pipeline('feature-extraction','models',{device,dtype:'fp32',local_files_only:true})
    const ready = performance.now()
    const norms = []
    for (const sentence of ['query: How many volunteers joined?', 'passage: The study recruited twenty volunteers.']) {
      const vector = (await embed(sentence,{pooling:'mean',normalize:true})).data
      const norm = Math.hypot(...vector)
      if (vector.length !== 384 || !Number.isFinite(norm) || Math.abs(norm-1)>.001) throw Error('invalid vector')
      norms.push(norm)
    }
    const inferenceMs = performance.now()-ready
    await embed.dispose()
    if (blocked) throw Error('blocked fetch')
    if (device==='webgpu' && !submits) throw Error('unverified GPU')
    postMessage({device,dimension:384,norms,initMs:ready-start,inferenceMs,submits,seen})
  } catch (error) {
    postMessage({error:blocked?'blocked fetch':String(error).slice(0,180)})
  }
}
