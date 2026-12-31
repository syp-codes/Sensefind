import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pages, queries, languages } from './relevance-data.mjs'
import { digest, verifySet } from './relevance-audit.mjs'

const mean=xs=>xs.reduce((sum,x)=>sum+x,0)/xs.length
const dcg=grades=>grades.slice(0,5).reduce((sum,g,i)=>sum+(2**g-1)/Math.log2(i+2),0)
const round=x=>Math.round((x+Number.EPSILON)*10000)/10000
function metric(grades,order){
  const top=order.slice(0,5).map(id=>grades[id])
  // Each passage is a single distinct evidence unit, including any pre-index loss.
  const n=grades.filter(Boolean).length
  if(!n)return {falseReturn:Number(top.length>0)}
  const first=top.findIndex(Boolean)
  const hits=top.filter(Boolean).length
  return {
    h1:Number(Boolean(top[0])),h3:Number(top.slice(0,3).some(Boolean)),h5:Number(hits>0),
    p5:hits/5,r5:hits/n,mrr:first<0?0:1/(first+1),
    ndcg:dcg(top)/dcg(grades.toSorted((a,b)=>b-a)),
    direct1:Number(top[0]===2),direct5:Number(top.includes(2))
  }
}

function distribution(xs){
  const sorted=xs.toSorted((a,b)=>a-b)
  const at=p=>sorted[Math.ceil(p*sorted.length)-1]
  const mid=Math.floor(sorted.length/2)
  const median=sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2
  return [xs.length,at(.05),median,at(.95)].map(round)
}

// Fixed arithmetic cases, independent of model output.
assert.deepEqual(metric([0,0],[1]),{falseReturn:1})
assert.deepEqual(metric([0,0],[]),{falseReturn:0})
assert.deepEqual(metric([2,1,0],[2,1]),{
  h1:0,h3:1,h5:1,p5:.2,r5:.5,mrr:.5,ndcg:(1/Math.log2(3))/(3+1/Math.log2(3)),direct1:0,direct5:0
})
assert.equal(metric([2,1,0],[0,1,2]).ndcg,1)
assert.equal(metric([0,0,0,0,0,2],[0,1,2,3,4,5]).mrr,0)
assert.deepEqual(distribution([4,2,1,3]),[4,1,2.5,4])
assert.equal(round(.8437499999999999),.8438)
verifySet()

function load(path){
  const [meta,...rows]=readFileSync(path,'utf8').trim().split(/\r?\n/).map(line=>JSON.parse(line))
  assert.equal(meta.digest,digest)
  assert.equal(meta.backend,'webgpu')
  assert.equal(meta.batch,8)
  const results=[],cold=[]
  for(const doc of pages){
    const tasks=queries(doc)
    const page=rows.find(r=>r.page===doc.id)
    assert.ok(page.coldMs>0)
    cold.push(page.coldMs)
    const kept=doc.units.map((_,i)=>i).filter(i=>!page.excluded.includes(i))
    assert.equal(kept.length,10)
    for(const q of tasks){
      const row=rows.find(r=>r.id===q.id)
      const order=row.ranks.map(([id])=>id)
      assert.deepEqual(order.toSorted((a,b)=>a-b),kept)
      assert.ok(row.warmMs>0)
      row.ranks.forEach(([,s],i)=>assert.ok(Number.isFinite(s)&&Math.abs(s)<=1.001&&(!i||s<=row.ranks[i-1][1])))
      results.push({...row,...q,doc,order,scores:metric(q.grades,order)})
    }
  }
  assert.equal(rows.length,results.length+pages.length)
  return {results,cold}
}

const {results,cold}=load('experiments/mvp02a/relevance-v1.jsonl')
if(process.argv[2]){
  const repeat=load(process.argv[2])
  let changed=0,delta=0
  results.forEach((r,i)=>{
    const other=repeat.results[i]
    assert.equal(r.id,other.id)
    assert.deepEqual(r.order.toSorted(),other.order.toSorted())
    if(r.order.some((id,j)=>id!==other.order[j]))changed++
    for(const [id,s] of r.ranks)delta=Math.max(delta,Math.abs(s-other.ranks.find(h=>h[0]===id)[1]))
  })
  console.log({changed,delta,repeatCold:repeat.cold,repeatWarm:distribution(repeat.results.map(r=>r.warmMs))})
}
console.log('cold ms',cold,'warm [n,p05,median,p95]',distribution(results.map(r=>r.warmMs)))
const answer=results.filter(r=>r.scores.h5!==undefined)
const absent=results.filter(r=>r.scores.falseReturn!==undefined)
function summary(label,rows){
  const positive=rows.filter(r=>r.scores.h5!==undefined)
  const negative=rows.filter(r=>r.scores.falseReturn!==undefined)
  console.log(label,positive.length,...Object.keys(answer[0].scores).map(k=>round(mean(positive.map(r=>r.scores[k])))),
    negative.length,negative.length?mean(negative.map(r=>r.scores.falseReturn)):'unavailable')
}
console.log('slice n h1 h3 h5 p5 r5 mrr ndcg direct1 direct5 nAbsent falseReturn')
summary('all',results)
for(const lang of languages){
  const rows=results.filter(r=>r.lang===lang)
  summary(lang,rows)
  for(const target of ['en','ko'])summary(lang+'>'+target,rows.filter(r=>r.doc.lang===target))
}
summary('cross',results.filter(r=>r.lang!=='mixed'&&r.lang!==r.doc.lang))
for(const d of pages)summary(d.id,results.filter(r=>r.doc===d))
console.log('cosines [n,p05,median,p95] relevant / irrelevant (answerable) / absent / absent top1')
for(const lang of languages){
  const scores=(rows,test)=>distribution(rows.filter(r=>r.lang===lang)
    .flatMap(r=>r.ranks.filter(([id],i)=>test(r.grades[id],i)).map(h=>h[1])))
  console.log(lang,scores(answer,Boolean),scores(answer,g=>!g),scores(absent,()=>true),scores(absent,(_,i)=>!i))
}
const heading=r=>/^h[1-6]$/.test(r.doc.units[r.order[0]][0])
const gap=r=>{
  const best=g=>r.ranks.find(([id])=>g(r.grades[id]))?.[1]
  return best(Boolean)-best(g=>!g)
}
console.log('best relevant minus best irrelevant',distribution(answer.map(gap).filter(Number.isFinite)))
console.log('heading top1',answer.filter(heading).length,'irrelevant',answer.filter(r=>heading(r)&&!r.scores.h1).length)
const indexed=answer.filter(r=>r.order.some(id=>r.grades[id]===2))
summary('direct-indexed',indexed)
for(const lang of languages){
  const rows=answer.filter(r=>r.lang===lang)
  const top=rows.map(r=>r.ranks[0][1])
  const direct=rows.flatMap(r=>r.ranks.filter(([i])=>r.grades[i]===2).map(h=>h[1]))
  console.log(lang,'answerable top1',distribution(top),'direct',distribution(direct))
}
for(const target of ['ko','mixed']){
  const en=answer.filter(r=>r.lang==='en')
  const paired=answer.filter(r=>r.lang===target)
  const difference=en.map((r,i)=>{
    assert.equal(r.id.replace(/-en$/,'-'+target),paired[i].id)
    return paired[i].scores.h1-r.scores.h1
  })
  console.log(target,'vs en, hit1 gains / losses',difference.filter(d=>d>0).length,difference.filter(d=>d<0).length)
}
for(const r of answer.filter(r=>!r.scores.direct5||!r.scores.h1||heading(r))){
  console.log(r.id,'top',r.order[0],'direct rank',r.order.findIndex(i=>r.grades[i]===2)+1||'excluded',
    'hit5',r.scores.h5,'gap',Number.isFinite(gap(r))?round(gap(r)):'unavailable')
}
