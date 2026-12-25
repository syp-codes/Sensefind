import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {dataset,sizes} from './b-data.js'
const read=file=>readFileSync(file,'utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x))
const [perf,dev,test]=process.argv.slice(2)
const rows=read(perf)
const freeze=JSON.parse(readFileSync(new URL('./b-freeze.json',import.meta.url)))
const original=rows.every(r=>!r.hash)
if(original){
 assert(perf.endsWith('b-perf-1798124285948.jsonl'))
 const normalized=rows.map(r=>({...r,device:'win01',backend:r.device==='win01'?undefined:r.device,hash:freeze.hash}))
 writeFileSync('b-win01-perf.jsonl',normalized.map(x=>JSON.stringify(x)).join('\n')+'\n')
}
let changed=0,diffs=0
for(const n of sizes){
 for(let i=1;i<=3;i++){
   const pair=rows.filter(r=>r.n===n&&r.repeat===i&&['webgpu','wasm'].includes(r.mode))
   assert.equal(pair.length,2)
   assert.equal(pair[0].tokens,pair[1].tokens)
   for(const r of pair){
     assert.equal(r.samples.length,30)
     assert.equal(r.blocked,0)
     assert.equal(r.querySubmits>0,r.mode==='webgpu')
     changed+=r.top.slice(24).filter((id,k)=>id!==r.top[k]).length
   }
   diffs+=pair[0].top.filter((id,k)=>id!==pair[1].top[k]).length
 }
}
assert.match(rows.find(r=>r.mode==='missing').error,/not found/)
assert.match(rows.find(r=>r.mode==='crash').error,/injected/)
assert.equal(rows.find(r=>r.mode==='fallback').top[0],1)
console.log({changed,diffs})
for(const file of [dev,test]){
 const [r]=read(file)
 assert.equal(r.hash,freeze.hash)
 assert.equal(r.blocked,0)
 const {queries}=dataset(r.split)
 const expected=new Set(queries.flatMap(q=>sizes.filter(n=>q.ids.every(id=>id<=n)).map(n=>q.id+'/'+n)))
 for(const [id,n,...lists] of r.results){
   assert(expected.delete(id+'/'+n))
   assert.equal(lists.length,4)
   for(const list of lists){
     assert(list.length<=10)
     assert.equal(new Set(list.map(h=>h[0])).size,list.length)
     assert(list.every(([i,s],j)=>i>0&&i<=n&&Number.isFinite(s)&&(!j||list[j-1][1]>=s)))
   }
 }
 assert.equal(expected.size,0)
 console.log(r.split,r.tokens,r.range,r.queryTokens.reduce((a,b)=>a+b),Math.min(...r.queryTokens),Math.max(...r.queryTokens))
}
