// Experimental panel API. No automatic activation or Exact dependencies.
export function createSession(preferred='webgpu') {
  let current
  function close(reason='cancelled') {
    const s=current
    if(!s)return
    current=null
    clearTimeout(s.timer)
    s.worker?.terminate()
    s.port?.disconnect()
    s.pending?.reject(Error(reason))
    s.pending=s.snapshot=s.result=null
  }
  function fallback(s,error) {
    if(s!==current)return
    if(s.device==='webgpu' && error==='backend failed' && s.pending){
      s.worker?.terminate()
      s.worker=null
      s.ready=false
      s.device='wasm'
      s.reason=error
      run(s)
    } else close(error)
  }
  function run(s) {
    if(s!==current)return
    if(!s.worker){
      const w=s.worker=new Worker('index-worker.js',{type:'module'})
      w.onerror=e=>{
        e.preventDefault()
        if(s.worker===w)fallback(s,'backend failed')
      }
      w.onmessage=({data})=>{
        if(s!==current || s.worker!==w)return
        if(data.error)return fallback(s,data.error)
        if(data.phase){ s.phase=data.phase; return }
        s.result=data
        s.port.postMessage(data.hits)
      }
    }
    const {query,k}=s.pending
    s.worker.postMessage({device:s.device,query,k,revision:s.snapshot.revision,
      paragraphs:s.ready ? undefined : s.snapshot.paragraphs})
  }
  async function open(s){
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
    if(s!==current)return
    if(!tab || !/^https?:/.test(tab.url || ''))throw Error()
    s.tab=tab.id
    const [frame]=await chrome.scripting.executeScript({target:{tabId:s.tab},files:['source.js','index-source.js']})
    if(s!==current)return
    if(!frame.result)throw Error()
    const port=s.port=chrome.tabs.connect(s.tab,{name:'sensefind-index',documentId:frame.documentId})
    port.onDisconnect.addListener(()=>{
      void chrome.runtime.lastError
      if(current===s)close('stale')
    })
    port.onMessage.addListener(data=>{
      if(current!==s)return
      if(!s.snapshot){
        s.snapshot=data
        run(s)
        return
      }
      if(!data.ok || !s.result)return close('stale')
      const {resolve,start}=s.pending
      const {hits,metrics}=s.result
      clearTimeout(s.timer)
      s.result=s.pending=null
      s.ready=true
      s.phase='ready'
      resolve({hits,metrics:{...metrics,reason:s.reason,extractMs:metrics.reused?0:s.snapshot.extractMs,
        elapsedMs:performance.now()-start}})
    })
  }
  async function search(query,k=5){
    if(typeof query!=='string'||!query.trim()||!Number.isInteger(k)||k<1||k>10)throw Error('invalid input')
    if(current?.pending)close()
    const s=current??={device:preferred,phase:'starting'}
    return new Promise((resolve,reject)=>{
      s.pending={query,k,start:performance.now(),resolve,reject}
      s.timer=setTimeout(()=>{if(current===s)close('timeout')},120000)
      if(s.ready)run(s)
      else open(s).catch(()=>{if(current===s)close('unavailable')})
    })
  }
  const cancel=()=>close()
  const changed=(id,info)=>{if(id===current?.tab && (info.url||info.status==='loading'))close('stale')}
  chrome.tabs.onActivated.addListener(cancel)
  chrome.tabs.onUpdated.addListener(changed)
  function dispose(){
    close()
    chrome.tabs.onActivated.removeListener(cancel)
    chrome.tabs.onUpdated.removeListener(changed)
    window.removeEventListener('pagehide',dispose)
  }
  window.addEventListener('pagehide',dispose)
  return {search,cancel,dispose,get phase(){return current?.phase??'idle'}}
}
