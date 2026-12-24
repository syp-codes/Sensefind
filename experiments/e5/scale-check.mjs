import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {tasks,corpus,absent} from './scale-fixture.js'

const sizes=[10,50,100,250]
const full=corpus(250)
for(const n of sizes)assert.deepEqual(corpus(n),full.slice(0,n))
assert.equal(new Set([...tasks.map(t=>t[1]),absent]).size,13)
for(const lang of ['EN','KO','MIX'])assert.equal(tasks.filter(t=>t[0]===lang).length,4)
for(const [, ,gold] of tasks)assert.ok(corpus(10)[gold-1])

const reverse=process.argv.includes('--reverse')
const file=reverse?'./scale-reverse.jsonl':'./scale-results.jsonl'
const rows=readFileSync(new URL(file,import.meta.url),'utf8')
  .trim().split(/\r?\n/).map(line=>JSON.parse(line))
if(reverse)rows.reverse()
assert.equal(rows.length,8,'Expected one complete run')
for(const [i,r] of rows.entries()){
  assert.equal(r.n,sizes[Math.floor(i/2)])
  assert.equal(r.mode,i%2?'wasm':'webgpu')
  assert.equal(r.error,undefined)
  assert.equal(r.device,r.mode)
  assert.equal(r.blocked,0)
  assert.equal(r.querySubmits>0,r.mode==='webgpu')
  assert.equal(r.samples.length,36)
  assert.equal(r.top5.length,12)
  assert.equal(r.absent.length,5)
  assert.equal(r.tokens.length,r.n)
  assert.deepEqual(r.tokens,rows.at(-1).tokens.slice(0,r.n))
  assert.deepEqual(r.queryTokens,rows[0].queryTokens)
  const times=[...r.samples].sort((a,b)=>a-b)
  assert.equal(times[17],r.p50)
  assert.equal(times[34],r.p95)
  const ranks=r.top5.map((ids,j)=>{
    assert.equal(new Set(ids).size,5)
    assert.ok(ids.every(id=>id>=1&&id<=r.n))
    return ids.indexOf(tasks[j][2])+1
  })
  assert.deepEqual(ranks,r.ranks)
  assert.equal(r.hit,ranks.filter(Boolean).length/12)
  assert.equal(r.mrr,ranks.reduce((sum,v)=>sum+(v?1/v:0),0)/12)
  const total=r.tokens.reduce((a,b)=>a+b)
  console.log(r.n,r.mode,'tokens',total,Math.min(...r.tokens),Math.max(...r.tokens),
    'ranks',ranks.join(','),'repeat changes',r.changed??0,'absent',r.absent[0],
    'paired top5 diffs',i%2?r.top5.filter((ids,j)=>String(ids)!==String(rows[i-1].top5[j])).length:'-')
}
