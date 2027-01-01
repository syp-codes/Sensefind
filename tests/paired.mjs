import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {pages,languages} from './relevance-data.mjs'
import {verifySet} from './relevance-audit.mjs'
import {locked,score} from './review.mjs'

function development(){
  verifySet()
  const docs=pages.map(d=>({...d,tasks:d.tasks.map(t=>t.slice(2))}))
  // Exercise a non-ten candidate pool and repeat an existing paragraph.
  const d=docs[0]
  docs.push({...d,id:'variable',units:[...d.units.slice(0,5),d.units[3]],tasks:d.tasks.slice(0,1)})
  return docs
}

export async function prepare(args){
  assert.ok(args.length===1 && ['dev','sealed'].includes(args[0]),'Specify dev or sealed')
  const dev=args[0]==='dev'
  const {docs,labels,lock}=dev?{docs:development()}:locked()
  return {
    run:env=>run(env,docs),
    finish(rows){
      if(dev){
        const archive=readFileSync('experiments/mvp02a/context-v1.jsonl','utf8').trim().split('\n').map(JSON.parse)
        const known=archive.filter(r=>r.order && ['A','B'].includes(r.strategy))
        assert.equal(known.length,144)
        for(const old of known){
          const row=rows.find(r=>r.id===old.id&&r.strategy===old.strategy)
          assert.deepEqual(row.hits.map(h=>h.unit),old.order)
        }
        assert.equal(rows.filter(r=>r.page==='variable'&&r.hits.length===5).length,6)
        console.log('PASS 144 archived orders and 6 variable-size searches')
        const judgments={}
        for(const d of pages)for(const [i,[direct,support]] of d.tasks.entries()){
          const spans=[...direct,...support].map(unit=>({
            unit,start:0,end:d.units[unit][1].length,grade:direct.includes(unit)?2:1,fact:String(unit)
          }))
          judgments[d.id+'-'+(i+1)]={answer:direct.length?'present':'absent',spans}
        }
        const report=summarize(rows.filter(r=>r.page!=='variable'),judgments)
        assert.equal(report.positivePairs,48)
        assert.equal(report.negativePairs,24)
        assert.deepEqual(report.direct5,[42,44])
        assert.deepEqual(report.falseReturns,[24,24])
        console.log('PASS development Direct@5 and false returns')
        writeFileSync('dist/paired-dev.json',JSON.stringify({report,rows}))
      }else{
        const report=summarize(rows,labels)
        writeFileSync('.review-9a/results.json',JSON.stringify({lock,report,rows}),{flag:'wx'})
      }
    }
  }
}

export function summarize(rows,labels){
  const pairs=[]
  for(const id of new Set(rows.map(r=>r.id))){
    const matches=rows.filter(r=>r.id===id)
    assert.equal(matches.length,2)
    const {page,intent}=matches[0]
    const pair={page,intent,id,lang:id.split('-').at(-1)}
    for(const strategy of ['A','B']){
      const row=matches.find(r=>r.strategy===strategy)
      const pool=rows.find(r=>r.page===page&&r.strategy===strategy).m.targets
      pair[strategy]=score(row,labels[intent],pool)
    }
    if(labels[intent].answer==='present')pair.delta=pair.B.direct5-pair.A.direct5
    pairs.push(pair)
  }
  const positive=pairs.filter(p=>p.delta!==undefined)
  const negative=pairs.filter(p=>p.delta===undefined)
  const totals=(list,key)=>['A','B'].map(s=>list.reduce((n,p)=>n+p[s][key],0))
  return {positivePairs:positive.length,negativePairs:negative.length,direct5:totals(positive,'direct5'),
    falseReturns:totals(negative,'falseReturn'),pairs}
}

async function run({ui,page,wait,call},docs){
  const browser=(await call('Browser.getVersion')).product
  const records=[]
  await ui(`window.Worker=class extends Worker{
    constructor(url,options){
      if(url!=='index-worker.js')throw Error('Unexpected worker')
      super(url+'?paired&variant='+window.variant,options)
    }
  };true`)
  for(const [i,doc] of docs.entries()){
    for(const [tag] of doc.units)assert.match(tag,/^(h[1-6]|p|nav|footer)$/)
    await page(`(()=>{
      document.documentElement.lang=${JSON.stringify(doc.lang)}
      document.body.replaceChildren(...${JSON.stringify(doc.units)}.map(([tag,text])=>{
        const el=document.createElement(tag)
        el.textContent=text
        return el
      }))
      return true
    })()`)
    let pool
    for(const strategy of i%2?'BA':'AB'){
      await ui('window.variant='+JSON.stringify(strategy)+';semantic.click()')
      let reused=false
      for(const [j,task] of doc.tasks.entries()){
        const intent=doc.id+'-'+(j+1)
        for(const [k,text] of task.entries()){
          const id=intent+'-'+languages[k]
          const {ms,m,hits}=await ui(`(async()=>{
            query.value=${JSON.stringify(text)}
            limit.value='10'
            const start=performance.now()
            await search()
            if(!displayed)throw Error('No verified response')
            const {metrics:m,hits}=displayed.result
            return {ms:performance.now()-start,m,hits:hits.map(h=>({
              unit:Number(h.paragraphId.split(':').at(-1)),start:h.start,end:h.end,
              score:h.score,ordinal:h.ordinal,text:h.text
            }))}
          })()`)
          assert.ok(m.device==='webgpu'&&m.reused===reused)
          if(!reused){
            assert.equal(m.strategy,strategy)
            assert.equal(m.inputTokens.length,m.count)
            assert.ok(m.inputTokens.every(n=>n>0&&n<=512))
            assert.equal(m.bytes,m.count*384*4)
            assert.equal(m.targets.length,m.count)
            pool??=m.targets
            assert.deepEqual(pool,m.targets)
          }
          assert.equal(hits.length,Math.min(10,m.count))
          assert.equal(new Set(hits.map(h=>h.ordinal)).size,hits.length)
          for(const [n,h] of hits.entries()){
            assert.deepEqual([h.unit,h.start,h.end],pool[h.ordinal])
            assert.ok(doc.units[h.unit][1].slice(h.start,h.end)===h.text)
            assert.ok(Number.isFinite(h.score))
            const prev=hits[n-1]
            if(n)assert.ok(prev.score>h.score||prev.score===h.score&&prev.ordinal<h.ordinal)
          }
          if(hits.length){
            await ui('list.firstChild.firstChild.click()')
            await wait(()=>ui('!!list.querySelector("[aria-current]")'))
            const anchor=await page(`(()=>{
              const [r]=CSS.highlights.get('sensefind-semantic')
              return [[...document.body.children].indexOf(r.startContainer.parentElement),r.startOffset,r.endOffset]
            })()`)
            assert.deepEqual(anchor,pool[hits[0].ordinal])
          }
          records.push({browser,page:doc.id,strategy,intent,id,ms,m,
            hits:hits.map(({text,...rest})=>rest)})
          reused=true
        }
      }
      await ui('document.querySelector("#exact").click()')
      console.log('Completed',doc.id,strategy)
    }
  }
  return records
}
