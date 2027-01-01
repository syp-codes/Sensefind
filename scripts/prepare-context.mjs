// Generate an isolated, disposable copy. Fail if the production integration points drift.
import './prepare-index.mjs'
import {cpSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs'
import {verifySet} from '../tests/relevance-audit.mjs'
verifySet()
const root='dist/context-test/'
cpSync('dist/index-test',root,{recursive:true})
copyFileSync('tests/context-input.js',root+'context-input.js')
function insert(file,marker,replacement){
  const src=readFileSync(root+file,'utf8')
  if(src.split(marker).length!==2)throw Error('Unexpected source '+file)
  writeFileSync(root+file,src.replace(marker,()=>replacement))
}
// Require consecutive sibling <p> elements, in addition to path/priority checks.
insert('source.js','let sourceCount = 0','let sourceCount = 0, previousBlock')
insert('source.js','paragraphs.push({',`
      const block = semantic ? originals[0].node.parentElement.closest('p') : null
      const prior = paragraphs.at(-1)
      const follows = block && previousBlock && block.previousElementSibling === previousBlock &&
        Number(prior.id.split(':').at(-1)) === sourceCount-2 ? prior.id : null
      previousBlock = block
      paragraphs.push({ follows,`)
const worker='index-worker.js'
insert(worker,'let pipeline, index',`import { encoder, checkBudget } from './context-input.js'
const strategy = new URL(location.href).searchParams.get('variant')
let pipeline, index`)
insert(worker,'const vectors=new Float32Array',`if(new URL(location.href).searchParams.has('paired')){
    metrics.targets=chunks.map(c=>[Number(c.paragraphId.split(':').at(-1)),c.start,c.end])
  }
  const embedInput=encoder(paragraphs,pipeline.tokenizer,strategy,metrics)
  const vectors=new Float32Array`)
insert(worker,"return 'passage: '+c.text",'return embedInput(c)')
insert(worker,"const input='query: '+query",`if(strategy==='check')return postMessage({ok:checkBudget(pipeline.tokenizer)})
    const input='query: '+query`)
console.log('Prepared context-only package with frozen development labels')
