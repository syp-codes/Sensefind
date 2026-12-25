const tokens=text=>text.toLowerCase().match(/[\p{L}\p{N}_-]+/gu)??[]
const sort=items=>items.sort((a,b)=>b[1]-a[1]||a[0]-b[0])
export function rankers(docs,query,dense){
 const terms=[...new Set(tokens(query))]
 const words=docs.map(tokens)
 const avg=words.reduce((s,w)=>s+w.length,0)/docs.length
 const weights=terms.map(t=>{
   const df=words.filter(w=>w.includes(t)).length
   return Math.log(1+(docs.length-df+.5)/(df+.5))
 })
 const bm=sort(words.map((w,i)=>[i+1,terms.reduce((s,t,j)=>{
   const f=w.filter(x=>x===t).length
   return s+weights[j]*f*2.2/(f+1.2*(.25+.75*w.length/avg))
 },0)]).filter(x=>x[1]>0))
 const literal=docs.flatMap((d,i)=>d.includes(query)?[[i+1,1]]:[])
 const fused=Array(docs.length).fill(0)
 for(const list of [bm,dense])list.forEach(([id],i)=>fused[id-1]+=1/(61+i))
 return [literal.slice(0,10),bm.slice(0,10),sort(fused.map((v,i)=>[i+1,v])).slice(0,10)]
}
