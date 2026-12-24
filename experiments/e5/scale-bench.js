async function main(){
  const reverse=location.hash==='#reverse'
  for(const n of reverse?[250,100,50,10]:[10,50,100,250]){
    for(const mode of reverse?['wasm','webgpu']:['webgpu','wasm']){
      const worker=new Worker('/worker.js',{type:'module'})
      let timer
      const result=await new Promise(resolve=>{
        timer=setTimeout(()=>resolve({mode,n,error:'45s timeout'}),45000)
        worker.onmessage=e=>resolve(e.data)
        worker.onerror=e=>resolve({mode,n,error:e.message})
        worker.postMessage({mode,n})
      })
      clearTimeout(timer)
      worker.terminate()
      await fetch('/metrics',{method:'POST',body:JSON.stringify(result)})
      if(result.blocked)return
      await new Promise(done=>setTimeout(done,750))
    }
  }
}
main().finally(async()=>{
  await fetch('/metrics',{method:'POST',body:JSON.stringify('done')})
  window.close()
})
