import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {dataset,sizes} from './b-data.js'
const here=fileURLToPath(new URL('.',import.meta.url))
const hash=()=>createHash('sha256').update(['b-data.js','b-rank.js','b-worker.js','b-page.js','assets.mjs'].map(f=>readFileSync(join(here,f),'utf8').replaceAll('\r','')).join('\n')).digest('hex')
const modes=['semantic','exact','bm25','hybrid']
const read=file=>readFileSync(file,'utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x))
const pct=(a,p)=>[...a].sort((x,y)=>x-y)[Math.ceil(p*a.length)-1]
function csv(file,rows){
 if(!rows.length)return
 const keys=Object.keys(rows[0])
 const cell=v=>typeof v==='number'?v:'"'+String(v??'').replaceAll('"','""')+'"'
 writeFileSync(file,[keys.join(','),...rows.map(r=>keys.map(k=>cell(r[k])).join(','))].join('\n')+'\n')
}
export function expand(row){
 const qs=dataset(row.split).queries
 return row.results.flatMap(([id,n,...lists])=>{
   const {lang,type,ids}=qs.find(q=>q.id===id)
   return lists.map((list,i)=>({device:row.device,split:row.split,lang,type,id,n,mode:modes[i],ids,list}))
 })
}
export function calibrate(entries){
 if(entries.some(x=>x.split!=='dev'))throw Error('dev only')
 return Object.fromEntries(modes.map(mode=>{
   const all=entries.filter(x=>x.mode===mode)
   const pos=all.filter(x=>x.ids.length),neg=all.filter(x=>!x.ids.length)
   if(!pos.length||!neg.length)throw Error('incomplete development labels')
   let threshold=0,best=-1
   const values=[-1,Number.MAX_VALUE,...new Set(all.flatMap(x=>x.list.map(h=>h[1])))]
   for(const t of mode==='exact'?[1]:values){
     const hit=pos.filter(x=>x.list.slice(0,5).some(([id,s])=>s>=t&&x.ids.includes(id))).length/pos.length
     const reject=neg.filter(x=>!x.list.length||x.list[0][1]<t).length/neg.length
     if(hit+reject>best||hit+reject===best&&t<threshold){best=hit+reject;threshold=t}
   }
   return [mode,threshold]
 }))
}
export function score({list,ids},k,t){
 const ranks=list.filter(h=>h[1]>=t).slice(0,k).map(h=>ids.includes(h[0]))
 if(!ids.length)return {frr:Number(ranks.length>0)}
 const hits=ranks.filter(Boolean).length
 const dcg=arr=>arr.reduce((s,h,i)=>s+Number(h)/Math.log2(2+i),0)
 return {precision:hits/k,recall:hits/ids.length,hit:Number(hits>0),mrr:hits?1/(ranks.indexOf(true)+1):0,ndcg:dcg(ranks)/dcg(ids.slice(0,k).map(()=>1))}
}
function report(input,freeze){
 const perf=[],groups=new Map()
 for(const row of input){
   if(!row.results){
     const a=row.samples??[]
     perf.push({device:row.device,mode:row.mode,n:row.n,repeat:row.repeat,error:row.error,init:row.load,docs:row.docs,prep:row.prep,first:row.first,p50:pct(a,.5),p95:pct(a,.95),max:a.length?Math.max(...a):null,peakMiB:row.peakMiB,tokens:row.tokens,minTokens:row.range?.[0],maxTokens:row.range?.[1],blocked:row.blocked,submits:row.querySubmits})
     continue
   }
   for(const x of expand(row))for(const k of [1,3,5,10])for(const policy of ['raw','filtered']){
     const metrics=score(x,k,policy==='raw'?-Infinity:freeze.thresholds[x.mode])
     for(const [lang,type] of [[x.lang,x.type],[x.lang,'all'],['all',x.type],['all','all']]){
       const fields={device:x.device,split:x.split,n:x.n,mode:x.mode,k,policy,lang,type}
       const key=JSON.stringify(fields)
       if(!groups.has(key))groups.set(key,{...fields,positive:0,negative:0,precision:0,recall:0,hit:0,mrr:0,ndcg:0,frr:0})
       const g=groups.get(key)
       g[x.ids.length?'positive':'negative']++
       for(const [metric,v] of Object.entries(metrics))g[metric]+=v
     }
   }
 }
 for(const g of groups.values())for(const key of ['precision','recall','hit','mrr','ndcg','frr']){
   const count=key==='frr'?g.negative:g.positive
   g[key]=count?+(g[key]/count).toFixed(6):null
 }
 csv('b-performance.csv',perf)
 csv('b-quality.csv',[...groups.values()])
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const [action,...files]=process.argv.slice(2)
 const path=join(here,'b-freeze.json')
 if(action==='freeze'){
   const [row]=read(files[0])
   if(row.split!=='dev'||row.error||row.results.length!==414||row.hash!==hash())throw Error('need complete dev run')
   const record={timestamp:new Date().toISOString(),hash:hash(),thresholds:calibrate(expand(row))}
   writeFileSync(path,JSON.stringify(record,null,2)+'\n',{flag:'wx'})
   console.log(record)
 }else if(action==='aggregate'){
   const freeze=JSON.parse(readFileSync(path))
   if(freeze.hash!==hash())throw Error('protocol changed')
   const rows=files.flatMap(read)
   if(rows.some(x=>x.schema!==1||x.hash!==freeze.hash))throw Error('schema or protocol mismatch')
   const keys=rows.map(x=>[x.device,x.mode,x.split,x.n,x.repeat].join('/'))
   if(new Set(keys).size!==keys.length)throw Error('duplicate run key')
   report(rows,freeze)
 }else throw Error('freeze or aggregate')
}
