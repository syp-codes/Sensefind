import {mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname} from 'node:path'
if(process.argv.length!==2)throw Error('Local assets only')
const {files}=await import('../experiments/e5/assets.mjs')
for(const root of ['dist/index-test','dist/index-missing']){
  mkdirSync(root,{recursive:true})
  for(const f of ['background.js','panel.html','panel.css','panel.js','page.js','source.js',
    'highlight.css','chunks.js','index-worker.js','index-source.js','index-session.js'])
    copyFileSync('extension/'+f,root+'/'+f)
  for(const [file] of files){
    if(root.endsWith('missing') && file.endsWith('.onnx'))continue
    mkdirSync(dirname(root+'/'+file),{recursive:true})
    copyFileSync('experiments/e5/'+file,root+'/'+file)
  }
  const manifest=JSON.parse(readFileSync('extension/manifest.json'))
  manifest.content_security_policy.extension_pages =
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"
  writeFileSync(root+'/manifest.json',JSON.stringify(manifest))
}
