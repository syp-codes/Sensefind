import { chunkParagraph as baseline } from './chunks-02a3.js'
import { chunkParagraph, passageTokens } from './chunks.js'
import { AutoTokenizer, env } from './vendor/transformers.min.js'

env.allowRemoteModels = false
env.allowLocalModels = true
env.localModelPath = new URL('./', location.href).href
env.useBrowserCache = false
const ready = AutoTokenizer.from_pretrained('models', { local_files_only:true })
onmessage = async ({data}) => {
  try {
    const tokenizer = await ready
    if (!data) {
      const overhead = passageTokens(tokenizer, 'the') - 1
      const boundaries = [511,512,513].map(n => 'the '.repeat(n-overhead).trimEnd())
      postMessage({boundaries, counts: boundaries.map(s=>passageTokens(tokenizer,s)), overhead})
      return
    }
    const {mode,paras,verify} = data
    const run = mode === 'original' ? baseline : chunkParagraph
    const profile = []
    let calls = 0, encodeMs = 0
    const meter = {encode(...args) {
      calls++
      const t = performance.now()
      const ids = tokenizer.encode(...args)
      encodeMs += performance.now()-t
      return ids
    }}
    const start = performance.now()
    const groups = paras.map(p=>{
      const t=performance.now(), prev=calls
      const result=run(p,meter,{balanceTail:mode==='balanced'})
      profile.push([calls-prev,performance.now()-t])
      return result
    })
    const ms = performance.now()-start
    if (verify) for (const chunks of groups) for (const c of chunks) {
      const input = tokenizer('passage: '+c.text,{truncation:false,padding:false,return_tensor:false})
      if (input.input_ids.length!==c.tokens || c.tokens>512) throw Error('Token count mismatch')
    }
    self.retained = groups
    postMessage({ms,calls,encodeMs,groups,profile})
  } catch(e) { postMessage({error:String(e)}) }
}
