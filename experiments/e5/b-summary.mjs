// Chart-ready per-device comparisons. Run in the aggregate output directory.
import {readFileSync,writeFileSync} from 'node:fs'
const rows=readFileSync('b-performance.csv','utf8').trim().split('\n').slice(1)
const groups=new Map()
for(const line of rows){
 if(!/^"[^"]+","(webgpu|wasm)",/.test(line))continue
 const [device,mode,n,repeat,error,init,docs,prep,first,p50,p95,max,peak,tokens]=JSON.parse('['+line.replace(/"((?:[^"]|"")*)"/g,(_,s)=>JSON.stringify(s.replaceAll('""','"')))+']')
 if(!['webgpu','wasm'].includes(mode))continue
 const key=JSON.stringify([device,mode,n])
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push({error,init,docs,prep,first,p50,p95,max,peak,tokens})
}
const output=['device,backend,n,attempts,failures,timeouts,tokens,initMedian,docsMedian,prepMedian,firstMedian,warmMedianP50,warmMedianP95,worstMs,maxPeakMiB']
for(const [key,all] of groups){
 const good=all.filter(x=>!x.error)
 const mid=k=>{
   const a=good.map(x=>x[k]).sort((a,b)=>a-b)
   return a.length?((a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2).toFixed(1):''
 }
 output.push([key.slice(1,-1),all.length,all.length-good.length,all.filter(x=>x.error==='timeout').length,good[0]?.tokens,
 ...['init','docs','prep','first','p50','p95'].map(mid),
 good.length?Math.max(...good.map(x=>x.max)).toFixed(1):'',Math.max(...all.map(x=>x.peak))].join(','))
}
writeFileSync('b-summary.csv',output.join('\n')+'\n')
console.log(output.join('\n'))
