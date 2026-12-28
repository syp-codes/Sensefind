import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const campaign=process.env.SENSEFIND_SCALE_RUN
if(campaign&&!/^[a-zA-Z0-9_-]+$/.test(campaign))throw Error('Invalid campaign name')
const log=campaign?'dist/scale-run-'+campaign+'.jsonl':'experiments/mvp02a/scale-final.jsonl'
const all=readFileSync(log,'utf8').trim().split('\n').map(JSON.parse)
  .filter(r=>!process.argv.includes('--primary')||r.rep<=3)
const good=all.filter(x=>x.status===0)
const median=a=>{
  const b=a.filter(Number.isFinite).sort((x,y)=>x-y)
  return b.length?(b[Math.floor((b.length-1)/2)]+b[Math.floor(b.length/2)])/2:NaN
}
const fmt=n=>Number.isFinite(n)?+n.toFixed(2):'—'
const table=(head,rows)=>console.log(['| '+head.join(' | ')+' |','|'+head.map(()=>'---').join('|')+'|',
  ...rows.map(r=>'| '+r.join(' | ')+' |')].join('\n')+'\n')
const sizes=[12,50,100,250,500,1000]
const perf=[],checks=[],pair=[]
assert.equal(new Set(all.map(r=>r.i)).size,all.length)
assert.equal(new Set(all.map(r=>r.build)).size,1)
for(const n of sizes){
  const records=good.filter(r=>r.n===n)
  if(!records.length)continue
  assert.equal(new Set(records.map(r=>r.hash)).size,1)
  assert.equal(new Set(records.map(r=>r.tokens)).size,1)
  for(const device of ['webgpu','wasm']){
    const groups=[1,8].map(batch=>records.filter(r=>r.device===device&&r.batch===batch))
    for(const [j,group] of groups.entries()){
      const key=[n,device,j?8:1,group.length]
      const med=fn=>fmt(median(group.map(fn)))
      const cols=names=>names.split(' ').map(k=>med(x=>x[k]))
      perf.push([...key,...cols('initMs extractMs chunkMs documentMs throughput elapsedMs p50 p95')])
      checks.push([...key,...cols('base peak'),group.length?Math.max(...group.map(x=>x.peak)):'—',
        med(x=>x.exact.ms),...cols('idle cancel detachMs'),group.reduce((s,x)=>s+x.verified,0)])
    }
    let total=0,ordered=0,top=0,shared=0
    for(const a of groups[0]){
      const b=groups[1].find(r=>r.rep===a.rep)
      if(!b)continue
      a.ranks.forEach((v,i)=>{
        total++
        const w=b.ranks[i]
        ordered+=Number(String(v)===String(w))
        top+=Number(v[0]===w[0])
        shared+=v.filter(x=>w.includes(x)).length
      })
    }
    const matched=groups.map((g,j)=>g.filter(x=>groups[1-j].some(y=>x.rep===y.rep)))
    const ratio=k=>fmt(100*(median(matched[1].map(x=>x[k]))/median(matched[0].map(x=>x[k]))-1))
    pair.push([n,device,total,ordered,top,shared+'/'+total*5,ratio('documentMs'),ratio('peak')])
  }
}
console.log('Attempts',all.length,'passes',good.length,'failures',all.filter(x=>x.status!==0).map(x=>[x.i,x.failure]))
console.log('Unstable repeats',good.filter(x=>x.repeats!==20).map(x=>x.i),'Exact outside embedding',good.filter(x=>x.exact.phase!=='embedding').map(x=>x.i))
console.log('Max Exact ms',fmt(Math.max(...good.map(x=>x.exact.ms))),'Max detach ms',fmt(Math.max(...good.map(x=>x.detachMs))))
let same=0,compared=0
for(const a of good.filter(x=>x.device==='webgpu')){
  const b=good.find(x=>x.device==='wasm'&&x.n===a.n&&x.rep===a.rep&&x.batch===a.batch)
  if(b)a.ranks.forEach((list,i)=>{
    compared++
    same+=Number(String(list)===String(b.ranks[i]))
  })
}
console.log('Cross-provider ordered lists',same,compared)
table(['Chunks','Provider','Batch','Runs','Init','Extract','Chunk','Embed','Chunks/s','Cold','Warm P50','Warm P95'],perf)
table(['Chunks','Provider','Batch','Runs','Base MiB','Peak MiB','Max MiB','Exact busy','Exact idle','Cancel','Detach','Anchors'],checks)
table(['Chunks','Provider','Pairs','Same order','Same first','Shared top 5','Embed Δ %','Peak Δ %'],pair)
