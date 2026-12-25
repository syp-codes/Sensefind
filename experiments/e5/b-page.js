import {sizes} from './b-data.js'
async function condition(mode,n,repeat,split='dev'){
 const request={mode,n,repeat,split}
 const worker=new Worker('/b-worker.js',{type:'module'})
 const result=await new Promise(resolve=>{
   const timer=setTimeout(()=>resolve({...request,error:'timeout'}),mode==='quality'?420000:240000)
   function finish(row){clearTimeout(timer);resolve(row)}
   worker.onmessage=e=>finish(e.data)
   worker.onerror=e=>{e.preventDefault();finish({...request,error:e.message})}
   worker.postMessage(request)
 })
 worker.terminate()
 await fetch('/metrics',{method:'POST',body:JSON.stringify(result)})
 if(result.blocked)throw Error('network guard')
 return result
}
async function main(){
 const phase=location.hash.slice(1)
 if(phase==='dev'||phase==='test')return condition('quality',1000,1,phase)
 const errors={wasm:0,webgpu:0}
 for(const [j,n] of sizes.entries()){
   for(let i=1;i<=3;i++){
     for(const mode of (j+i)%2?['webgpu','wasm']:['wasm','webgpu']){
       if(errors[mode]>=2)continue
       const r=await condition(mode,n,i)
       errors[mode]=r.error?errors[mode]+1:0
     }
   }
   if(n===10)for(const mode of ['crash','missing','fallback'])await condition(mode,n,1)
 }
}
try{await main()}finally{await fetch('/metrics',{method:'POST',body:'"done"'})}
