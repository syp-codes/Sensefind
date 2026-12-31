import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { pages, queries } from './relevance-data.mjs'

export const digest='bc07ae1c23017b6b84a3ddc88ed923a9d8b9cea45398ba46691a54488f8fee4e'

export function verifySet(){
  assert.equal(createHash('sha256').update(JSON.stringify(pages)).digest('hex'),digest)
  const ids=new Set()
  for(const doc of pages){
    for(const [direct,support,...texts] of doc.tasks){
      assert.equal(texts.length,3)
      assert.ok(direct.length||!support.length)
      const labels=[...direct,...support]
      assert.equal(new Set(labels).size,labels.length)
      for(const i of labels)assert.ok(Number.isInteger(i)&&doc.units[i])
    }
    for(const q of queries(doc)){
      assert.ok(q.text.trim()&&!ids.has(q.id))
      ids.add(q.id)
    }
  }
  assert.equal(ids.size,72)
}

// The clock covers the panel's search entry point through DOM population.
// Run a second K=10 pass after timing to observe every indexed score.
export async function relevanceAudit({ui,page,wait,documents=pages,reusePage=false,onCold,onRanked}){
  verifySet()
  const records=[{digest,browser:await ui('navigator.userAgent'),backend:'webgpu',batch:8}]
  for(const doc of documents){
    if(!reusePage)await page(`(()=>{
      document.documentElement.lang=${JSON.stringify(doc.lang)}
      document.body.replaceChildren(...${JSON.stringify(doc.units)}.map(([tag,text])=>{
        const el=document.createElement(tag)
        el.textContent=text
        return el
      }))
    })()`)
    await ui('semantic.click()')
    const tasks=queries(doc)
    async function ask(q,k,reused){
      const result=await ui(`(async()=>{
        query.value=${JSON.stringify(q.text)}
        limit.value="${k}"
        const t=performance.now()
        await search()
        const ms=performance.now()-t
        if(!displayed)throw Error(statusLine.textContent)
        const {metrics,hits}=displayed.result
        if(list.children.length!==hits.length)throw Error('render mismatch')
        return {ms,metrics,hits:hits.map(h=>[Number(h.paragraphId.split(':').at(-1)),h.score,h.text,h.start,h.end])}
      })()`)
      const {metrics:m,hits}=result
      assert.equal(m.device,'webgpu')
      assert.equal(m.reused,reused)
      assert.equal(m.count,10)
      assert.equal(hits.length,k)
      assert.equal(new Set(hits.map(h=>h[0])).size,k)
      hits.forEach(([id,score,text,start,end],i)=>{
        assert.equal(text,doc.units[id][1])
        assert.deepEqual([start,end],[0,text.length])
        assert.ok(Number.isFinite(score)&&Math.abs(score)<=1.001)
        if(i)assert.ok(score<=hits[i-1][1])
      })
      return {ms:+result.ms.toFixed(3),ranks:hits.map(([i,s])=>[i,+s.toFixed(8)])}
    }
    const cold=await ask(tasks[0],5,false)
    if(onCold)await onCold()
    const warm=[]
    for(const q of tasks)warm.push(await ask(q,5,true))
    assert.deepEqual(cold.ranks.map(h=>h[0]),warm[0].ranks.map(h=>h[0]))
    let retained
    for(const [i,q] of tasks.entries()){
      const {ranks}=await ask(q,10,true)
      const ids=ranks.map(h=>h[0])
      assert.deepEqual(ids.slice(0,5),warm[i].ranks.map(h=>h[0]))
      const sorted=ids.toSorted((a,b)=>a-b)
      retained??=sorted
      assert.deepEqual(sorted,retained)
      records.push({id:q.id,warmMs:warm[i].ms,ranks})
    }
    await ui('list.firstChild.firstChild.click()')
    await wait(()=>ui('!!list.querySelector("[aria-current]")'))
    assert.equal(await page('Array.from(CSS.highlights.get("sensefind-semantic")).join("")'),
      doc.units[records.at(-1).ranks[0][0]][1])
    if(onRanked)await onRanked()
    await ui('document.querySelector("#exact").click()')
    const excluded=doc.units.map((_,i)=>i).filter(i=>!retained.includes(i))
    records.push({page:doc.id,coldMs:cold.ms,excluded})
    console.log(doc.id,'cold ms',cold.ms,'warm queries',warm.length,'excluded',excluded)
  }
  return records
}
