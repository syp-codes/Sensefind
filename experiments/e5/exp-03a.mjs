// Read-only development audit. No inference or held-out input.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {calibrate,expand} from './b-report.mjs'
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
const data=read('b-dev-1798124850995.jsonl')
const lock=read('b-freeze.json')
assert.equal(data.split,'dev')
assert.equal(data.hash,lock.hash)
const entries=expand(data)
assert.deepEqual(calibrate(entries),lock.thresholds)
const gold=(q,list)=>list.filter(([id])=>q.ids.includes(id))
const stats=values=>{
  const v=values.sort((a,b)=>a-b)
  return [v.length,v[0],v[Math.floor((v.length-1)/2)]/2+v[Math.floor(v.length/2)]/2,v.at(-1)]
}
for(const lang of ['en','ko','mix']){
  const slice=entries.filter(q=>q.lang===lang)
  const local=calibrate(slice)
  const rows=slice.filter(q=>q.n===1000&&q.mode==='semantic').map(q=>{
    const get=m=>slice.find(x=>x.id===q.id&&x.n===q.n&&x.mode===m).list
    return {...q,d:q.list.slice(0,5),h:get('hybrid').slice(0,5),lex:get('bm25').length}
  })
  const pos=rows.filter(q=>q.ids.length),neg=rows.filter(q=>!q.ids.length)
  assert.equal(pos.length,20)
  assert.equal(neg.length,5)
  for(const t of [.78,.80,.82]){
    console.log(t,pos.filter(q=>gold(q,q.d).some(h=>h[1]>=t)).length,
      neg.filter(q=>q.d[0][1]>=t).length)
  }
  console.log(lang,local,'BM25 empty on positives',pos.filter(q=>!q.lex).length)
  for(const key of ['d','h']){
    console.log(key,'positive top, negative top, best gold in top five',
      stats(pos.map(q=>q[key][0][1])),stats(neg.map(q=>q[key][0][1])),
      stats(pos.flatMap(q=>gold(q,q[key]).slice(0,1).map(h=>h[1]))))
  }
  const policies={}
  for(const [name,key,t] of [
    ['dense','d',-1],['frozen','d',lock.thresholds.semantic],['language','d',local.semantic],
    ['hybrid','h',-1],['rrf','h',lock.thresholds.hybrid],['localRRF','h',local.hybrid],
    ['gate','h',lock.thresholds.semantic],['localGate','h',local.semantic]
  ]){
    const keep=q=>name.toLowerCase().endsWith('gate')?(q.d[0][1]>=t?q.h:[]):q[key].filter(h=>h[1]>=t)
    const counts=pos.map(q=>gold(q,keep(q)).length)
    policies[name]=[counts.filter(Boolean).length,neg.filter(q=>keep(q).length).length,
      counts.reduce((a,b)=>a+b),pos.filter(q=>!keep(q).length).length]
  }
  console.log('hits, false returns, relevant IDs retained, empty positives',policies)
}
