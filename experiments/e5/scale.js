import {tasks,absent,corpus} from './scale-fixture.js'

export async function measure({r,n,embed,encode,dot,count}){
  const passages=corpus(n)
  const start=performance.now()
  const docs=[]
  for(const text of passages) docs.push(await encode('passage: '+text))
  r.docs=performance.now()-start
  r.docSubmits=count()
  async function search(text){
    const t=performance.now()
    const q=await encode('query: '+text)
    const hits=docs.map((d,i)=>[i+1,dot(q,d)]).sort((a,b)=>b[1]-a[1]).slice(0,5)
    return {ms:performance.now()-t,hits}
  }
  r.first=(await search(tasks[0][1])).ms
  const before=count()
  r.samples=[]
  r.top5=[]
  for(let round=0;round<3;round++){
    for(const [i,[,text]] of tasks.entries()){
      const {ms,hits}=await search(text)
      r.samples.push(ms)
      const ids=hits.map(h=>h[0])
      if(!round)r.top5.push(ids)
      else if(String(ids)!==String(r.top5[i]))r.changed=(r.changed||0)+1
    }
  }
  r.querySubmits=count()-before
  r.absent=(await search(absent)).hits
  const sorted=[...r.samples].sort((a,b)=>a-b)
  const percentile=p=>sorted[Math.ceil(sorted.length*p)-1]
  r.p50=percentile(.5)
  r.p95=percentile(.95)
  r.ranks=tasks.map((task,i)=>r.top5[i].indexOf(task[2])+1)
  r.hit=r.ranks.filter(Boolean).length/tasks.length
  r.mrr=r.ranks.reduce((s,k)=>s+(k?1/k:0),0)/tasks.length
  const tokens=text=>embed.tokenizer(text).input_ids.data.length
  r.tokens=passages.map(p=>tokens('passage: '+p))
  r.queryTokens=tasks.map(t=>tokens('query: '+t[1]))
}
