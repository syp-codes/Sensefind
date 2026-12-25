import assert from 'node:assert/strict'
import {dataset,sizes} from './b-data.js'
import {rankers} from './b-rank.js'
import {score,calibrate} from './b-report.mjs'
const seen=new Set()
for(const split of ['dev','test']){
 const {docs,queries}=dataset(split)
 assert.equal(docs.length,1000)
 for(const text of [...docs,...queries.map(q=>q.text)]){
   assert(text?.trim()&&!seen.has(text),text)
   seen.add(text)
 }
 for(const lang of ['en','ko','mix']){
   const local=queries.filter(q=>q.lang===lang)
   assert.equal(local.filter(q=>q.ids.length).length,20)
   assert.equal(local.filter(q=>!q.ids.length).length,5)
 }
 for(const q of queries){
   assert(q.ids.every(id=>docs[id-1]))
   if(q.type==='identifier'&&q.lang==='en')assert(docs[q.ids[0]-1].includes(q.text))
 }
 assert.equal(sizes.reduce((s,n)=>s+queries.filter(q=>q.ids.every(i=>i<=n)).length,0),split==='dev'?414:417)
}
const [literal,bm,rrf]=rankers(['A b','A A','b'],'A',[[3,.9],[2,.8],[1,.1]])
assert.deepEqual(literal.map(x=>x[0]),[1,2])
assert.equal(bm[0][0],2)
assert.equal(rrf[0][0],2)
assert.deepEqual(score({ids:[1,2],list:[[3,.7],[1,.4]]},2,0),{hit:1,precision:.5,recall:.5,mrr:.5,ndcg:(1/Math.log2(3))/(1+1/Math.log2(3))})
assert.deepEqual(score({ids:[],list:[[1,.2]]},1,.3),{frr:0})
assert.throws(()=>calibrate([{split:'test'}]),/dev only/)
console.log('PASS: split uniqueness, counts, IDs, literal, BM25, RRF, metric cases and leakage guard')
