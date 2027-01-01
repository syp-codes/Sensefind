import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {metric} from './relevance-metrics.mjs'
import plan from './review-manifest.json' with {type:'json'}

const dir='.review-9a/'
const hash=data=>createHash('sha256').update(data).digest('hex')
const nonempty=s=>typeof s==='string'&&s.trim().length>0
const file=name=>readFileSync(dir+name+'.json')

export function dataset(){
  const bytes=file('dataset')
  assert.equal(hash(bytes),plan.datasetSHA256)
  const docs=JSON.parse(bytes)
  assert.equal(docs.length,6)
  const unique=new Set()
  for(const [i,d] of docs.entries()){
    const f=plan.families[i]
    assert.deepEqual([d.id,d.lang,d.units.length,d.tasks.length],[f.id,f.lang,f.units,2])
    for(const [tag,text] of d.units)assert.ok(/^(h[1-6]|p)$/.test(tag)&&nonempty(text))
    assert.ok(d.sources.length)
    for(const s of d.sources)assert.ok(new URL(s.url).protocol==='https:'&&/^[a-f0-9]{64}$/.test(s.revision))
    for(const task of d.tasks){
      assert.equal(task.length,3)
      for(const q of task){assert.ok(nonempty(q));unique.add(q)}
    }
  }
  assert.equal(unique.size,36)
  return docs
}

export function validate(review,docs,final=false){
  assert.equal(review.dataset,plan.datasetSHA256)
  assert.ok(nonempty(review.reviewer))
  for(const d of docs){
    let positives=0
    for(const i of [1,2]){
      const a=review.labels[d.id+'-'+i]
      assert.ok(a?.complete===true && a.equivalent===true && nonempty(a.notes))
      assert.ok(['present','absent'].includes(a.answer))
      const groups=new Map()
      for(const s of a.spans){
        assert.ok(Number.isInteger(s.unit)&&d.units[s.unit])
        const text=d.units[s.unit][1]
        assert.ok([s.start,s.end].every(Number.isInteger)&&0<=s.start&&s.start<s.end&&s.end<=text.length)
        const quote=text.slice(s.start,s.end)
        assert.ok(nonempty(quote)&&quote.isWellFormed()&&quote===s.quote)
        assert.ok([1,2].includes(s.grade)&&nonempty(s.fact)&&['en','ko','mixed'].includes(s.lang))
        if(groups.has(s.fact))assert.equal(groups.get(s.fact),s.grade)
        groups.set(s.fact,s.grade)
      }
      if(a.answer==='present')positives++
      assert.equal(a.answer==='present',a.spans.some(s=>s.grade===2))
      if(final)assert.ok(nonempty(a.resolution))
    }
    if(final)assert.equal(positives,1)
  }
}

export function disagreements(first,second,docs){
  for(const r of [first,second])validate(r,docs)
  assert.notEqual(first.reviewer.trim().toLowerCase(),second.reviewer.trim().toLowerCase())
  const rows=[]
  for(const d of docs)for(const i of [1,2]){
    const id=d.id+'-'+i
    const [a,b]=[first.labels[id],second.labels[id]]
    const grades=r=>d.units.map((_,unit)=>Math.max(0,...r.spans.filter(s=>s.unit===unit).map(s=>s.grade)))
    const ga=grades(a),gb=grades(b)
    const differing=ga.flatMap((g,j)=>g===gb[j]?[]:[j])
    const keys=r=>r.spans.map(s=>JSON.stringify([s.unit,s.start,s.end,s.grade,s.lang])).sort()
    rows.push({id,sameAnswer:a.answer===b.answer,blocks:ga.length,differing,
      sameSpans:JSON.stringify(keys(a))===JSON.stringify(keys(b))})
  }
  return rows
}

export function locked(){
  assert.ok(existsSync(dir+'approval.json'),'Blocked pending signed human review')
  const lock=JSON.parse(file('approval'))
  assert.equal(lock.protocol,plan.protocol)
  assert.equal(lock.commit,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim())
  execFileSync('git',['diff','--quiet','HEAD','--'])
  assert.ok(lock.sarah===true&&lock.custodian===true&&lock.rights===true&&lock.humanVerified===true)
  assert.ok(nonempty(lock.device)&&nonempty(lock.signedOn))
  const docs=dataset()
  const reviewers=new Set()
  const judgments={}
  for(const key of ['judge1','judge2','final']){
    const bytes=file(key)
    assert.equal(hash(bytes),lock[key])
    const r=JSON.parse(bytes)
    validate(r,docs,key==='final')
    reviewers.add(r.reviewer.trim().toLowerCase())
    judgments[key]=r
  }
  assert.equal(reviewers.size,3)
  assert.ok(!existsSync(dir+'results.json'))
  writeFileSync(dir+'started.json',JSON.stringify(lock),{flag:'wx'})
  return {docs,labels:judgments.final.labels,lock}
}

// Full containment in the returned target only. Canonical fact IDs deduplicate recall.
export function score(row,label,targets){
  if(label.answer==='absent')return {falseReturn:Number(row.hits.length>0)}
  const contained=([unit,start,end])=>label.spans.filter(s=>s.unit===unit&&start<=s.start&&s.end<=end)
  const grades=targets.map(t=>Math.max(0,...contained(t).map(s=>s.grade)))
  const order=row.hits.map(h=>h.ordinal)
  const result=grades.some(Boolean)?metric(grades,order):
    {h1:0,h3:0,h5:0,p5:0,mrr:0,ndcg:null,direct1:0,direct5:0}
  const covered=new Set(order.slice(0,5).flatMap(j=>contained(targets[j]).map(s=>s.fact)))
  result.r5=covered.size/new Set(label.spans.map(s=>s.fact)).size
  result.complete5=Number(label.spans.every(s=>s.grade!==2||covered.has(s.fact)))
  result.missingSpans=label.spans.filter(s=>!targets.some(t=>contained(t).includes(s))).length
  return result
}

export function worksheet(docs,dataset){
  const template=readFileSync('tests/worksheet.html','utf8')
  const data=JSON.stringify({docs,dataset}).replaceAll('<','\\u003c')
  return template.replace('/*DATA*/',()=>data)
}

if(import.meta.main && process.argv[2]==='compare'){
  const report=disagreements(JSON.parse(file('judge1')),JSON.parse(file('judge2')),dataset())
  writeFileSync(dir+'differences.json',JSON.stringify(report,null,2))
  console.log('Review differences.json locally before adjudication.')
}else if(import.meta.main){
  assert.equal(process.argv.length,2)
  writeFileSync(dir+'review.html',worksheet(dataset(),plan.datasetSHA256))
  console.log('Validated 6 families, 12 intents, 36 prompts. Open .review-9a/review.html offline.')
}
