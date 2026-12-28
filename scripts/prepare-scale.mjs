// Build one isolated experiment package before launching any Chrome processes.
import {mkdirSync,readFileSync,writeFileSync,copyFileSync,existsSync} from 'node:fs'
import {dirname} from 'node:path'
if(process.argv.length!==2 || (existsSync('dist/scale.lock') && readFileSync('dist/scale.lock','utf8')))throw Error('Cannot package during a run')
const {files}=await import('../experiments/e5/assets.mjs')
const root='dist/scale'
for(const [path] of files){
  mkdirSync(dirname(root+'/'+path),{recursive:true})
  copyFileSync('experiments/e5/'+path,root+'/'+path)
}
for(const f of ['panel.html','panel.js','panel.css','page.js','source.js','background.js','highlight.css','index-source.js','chunks.js'])
  copyFileSync('extension/'+f,root+'/'+f)
const manifest=JSON.parse(readFileSync('extension/manifest.json'))
manifest.content_security_policy.extension_pages =
  "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"
writeFileSync(root+'/manifest.json',JSON.stringify(manifest))
function instrument(file,changes){
  let src=readFileSync('extension/'+file,'utf8').replaceAll('\r','')
  for(const [key,value] of changes){
    if(src.split(key).length!==2)throw Error('Unexpected baseline: '+key)
    src=src.replace(key,value)
  }
  writeFileSync(root+'/'+file,src)
}
instrument('index-session.js',[
  ['if(s.ready)run(s)','if(s.snapshot)run(s)'],
  ["s.device==='webgpu'","false"], // Never mix providers.
  ["new Worker('index-worker.js'","new Worker('index-worker.js?batch='+window.scaleBatch"],
  ["if(data.phase){","if(data.phase){ window.onScalePhase(data.phase);"],
  ["return {search,cancel,dispose,","return {search,cancel,dispose,rebuild(){current.ready=false},"]
])
instrument('index-worker.js',[
  ['if (!index) index=await build','if (paragraphs) index=await build'],
  ["device==='webgpu'&&batchSize===8?8:1","Number(new URL(location.href).searchParams.get('batch'))"],
  ['metrics.chunkMs=now()-start','metrics.chunkMs=now()-start; metrics.tokens=chunks.reduce((sum,c)=>sum+c.tokens,0)']
])
console.log('Packaged scale fixture, serial and batch-8, local assets only')
