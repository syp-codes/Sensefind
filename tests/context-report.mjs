import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pages,queries,languages} from './relevance-data.mjs'
import {digest,verifySet} from './relevance-audit.mjs'
import {metric,round,mean,distribution} from './relevance-metrics.mjs'

verifySet()
const read=path=>readFileSync(path,'utf8').trim().split(/\r?\n/).map(line=>JSON.parse(line))
const [baseline,...original]=read('experiments/mvp02a/relevance-v1.jsonl')
assert.equal(baseline.digest,digest)
const [meta,...rows]=read(process.argv[2]??'experiments/mvp02a/context-v1.jsonl')
assert.equal(meta.digest,digest)
assert.equal(meta.backend,'webgpu')
assert.equal(meta.batch,8)
assert.equal(rows.length,4*(72+4))
const trials=rows.filter(r=>r.page)
const summary=xs=>distribution(xs).slice(2)
if(process.argv[3]){
  const [repeat,...other]=read(process.argv[3])
  assert.equal(repeat.digest,digest)
  assert.equal(other.length,rows.length)
  assert.deepEqual(repeat.orders,meta.orders.map(order=>[...order].reverse().join('')))
  for(const row of rows){
    const twin=other.find(r=>r.strategy===row.strategy&&r.id===row.id&&r.page===row.page)
    assert.ok(twin)
    if(row.id)assert.deepEqual(row.order,twin.order)
    else{
      assert.deepEqual(row.tokens,twin.tokens)
      assert.deepEqual(row.excluded,twin.excluded)
    }
  }
  console.log('PASS same full ranks, exclusions and token counts in reverse order')
  for(const strategy of 'ABCD'){
    const paired=[...rows,...other].filter(r=>r.strategy===strategy)
    const builds=paired.filter(r=>r.page)
    const mem=builds.map(r=>r.chromeMiB).filter(Number.isFinite)
    console.log(strategy,'index p50/p95',summary(builds.map(r=>r.indexMs)),
      'warm p50/p95',summary(paired.filter(r=>r.id).map(r=>r.warmMs)),
      'WS min/median/max',mem.length?[Math.min(...mem),summary(mem)[0],Math.max(...mem)]:[])
  }
}
const outcomes=new Map()
for(const [i,doc] of pages.entries()){
  const runs=trials.filter(t=>t.page===doc.id)
  assert.equal(runs.map(t=>t.strategy).join(''),meta.orders[i])
  assert.equal(new Set(runs.map(t=>t.strategy)).size,4)
  for(const r of runs){
    assert.deepEqual(r.excluded,original.find(t=>t.page===doc.id).excluded)
    assert.ok(r.indexMs>0&&r.tokens.length===10&&r.tokens.every(n=>n<=512&&n>0))
    assert.equal(r.vectorBytes,15360)
  }
}
console.log('strategy slice n H1 H3 H5 P5 R5 MRR5 nDCG5 Direct1 Direct5 wrongHeading1 nAbsent FRR')
for(const strategy of 'ABCD'){
  const units=trials.filter(t=>t.strategy===strategy)
  const results=[]
  for(const doc of pages)for(const q of queries(doc)){
    const r=rows.find(x=>x.strategy===strategy&&x.id===q.id)
    const expected=original.find(x=>x.id===q.id).ranks.map(h=>h[0])
    assert.deepEqual(r.order.toSorted(),expected.toSorted())
    if(strategy==='A')assert.deepEqual(r.order,expected)
    assert.ok(r.warmMs>0)
    const first=r.order[0]
    results.push({...r,lang:q.lang,doc:doc.id,
      direct:r.order.findIndex(id=>q.grades[id]===2)+1,
      wrongHeading:/^h[1-6]$/.test(doc.units[first][0])&&!q.grades[first],
      metrics:metric(q.grades,r.order)})
  }
  const answer=results.filter(r=>r.metrics.h1!==undefined)
  for(const lang of ['all',...languages]){
    const match=r=>lang==='all'||r.lang===lang
    const positive=answer.filter(match)
    const absent=results.filter(r=>match(r)&&r.metrics.falseReturn!==undefined)
    const averages=Object.keys(positive[0].metrics).map(k=>round(mean(positive.map(r=>r.metrics[k]))))
    console.log(strategy,lang,positive.length,...averages,positive.filter(r=>r.wrongHeading).length,
      absent.length,mean(absent.map(r=>r.metrics.falseReturn)))
  }
  outcomes.set(strategy,answer)
  console.log('clock-2 ranks',answer.filter(r=>r.id.startsWith('clock-2-')).map(r=>r.direct))
  for(const key of ['direct5','h1']){
    const changes=answer.flatMap((r,i)=>{
      const prior=outcomes.get('A')[i]
      assert.equal(prior.id,r.id)
      const d=r.metrics[key]-prior.metrics[key]
      return d?[(d>0?'+':'-')+r.id]:[]
    })
    console.log(key,changes.join(' '))
  }
  const tokens=units.flatMap(t=>t.tokens)
  const mem=units.map(r=>r.chromeMiB).filter(Number.isFinite)
  console.log('tokens total/median/p95/max',tokens.reduce((a,b)=>a+b),...summary(tokens),Math.max(...tokens),
    'skipped',units.reduce((n,t)=>n+t.omitted,0))
  console.log('index ms',units.map(t=>t.indexMs),'median',summary(units.map(t=>t.indexMs))[0],
    'warm p50/p95',summary(results.map(r=>r.warmMs)),'post-query WS MiB',mem)
}
