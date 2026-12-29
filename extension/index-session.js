// Experimental panel API. Only an explicit search opens the document port.
export function createSession(preferred='webgpu', {batchSize=1,notify=()=>{}}={}) {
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
    if(reason==='stale')notify({progress:'stale'})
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
      s.ready=false
      notify({progress:'loading',device:s.device,fallback:!!s.reason})
      const w=s.worker=new Worker('index-worker.js',{type:'module'})
      w.onerror=e=>{
        e.preventDefault()
        if(s.worker===w)fallback(s,'backend failed')
      }
      w.onmessage=({data})=>{
        if(s!==current || s.worker!==w)return
        if(data.error)return fallback(s,data.error)
        if(data.phase){ s.phase=data.phase; notify({...data,progress:data.phase}); return }
        if(data.progress){ notify(data); return }
        s.result=data
        s.port.postMessage(data.hits)
      }
    }
    const {query,k}=s.pending
    s.worker.postMessage({device:s.device,query,k,batchSize,revision:s.snapshot.revision,
      paragraphs:s.ready ? undefined : s.snapshot.paragraphs})
  }
  async function open(s){
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
    if(s!==current)return
    if(!tab || !/^https?:/.test(tab.url || ''))throw Error()
    if(s.expectedTab!==undefined && tab.id!==s.expectedTab)throw Error()
    s.tab=tab.id
    s.windowId=tab.windowId
    s.address=tab.url.split('#')[0]
    const [frame]=await chrome.scripting.executeScript({target:{tabId:s.tab},files:['source.js','index-source.js']})
    if(s!==current)return
    if(!frame.result)throw Error()
    s.documentId=frame.documentId
    if(s.saved && s.saved.documentId!==frame.documentId)return close('stale')
    await chrome.scripting.insertCSS({target:{tabId:s.tab,documentIds:[frame.documentId]},files:['highlight.css']})
    if(s!==current)return
    const port=s.port=chrome.tabs.connect(s.tab,{name:'sensefind-index',documentId:frame.documentId})
    port.onDisconnect.addListener(()=>{
      void chrome.runtime.lastError
      if(current===s)close('stale')
    })
    port.onMessage.addListener(data=>{
      if(current!==s)return
      if(data.refresh){
        if(!s.pending || s.ready || s.phase!=='starting' || s.result)return close('stale')
        s.worker?.terminate()
        s.worker=null
        s.snapshot=data
        run(s)
        return
      }
      if(Number.isInteger(data.selected)){
        if(!s.pending)notify(data)
        return
      }
      if(!s.snapshot){
        if(!data.paragraphs.length)return close('empty')
        s.snapshot=data
        if(s.saved){
          // Revalidate every saved interval through the live document port.
          if(data.revision!==s.saved.revision)return close('stale')
          s.result=s.saved
          s.saved=null
          port.postMessage(s.result.hits)
          return
        }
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
      resolve({hits,documentId:s.documentId,revision:s.snapshot.revision,metrics:{...metrics,reason:s.reason,extractMs:metrics.reused?0:s.snapshot.extractMs,
        elapsedMs:performance.now()-start}})
    })
  }
  async function search(query,k=5,expectedTab,saved){
    if(typeof query!=='string'||!query.trim()||!Number.isInteger(k)||k<1||k>10)throw Error('invalid input')
    if(current?.pending)close()
    const s=current??={device:preferred,phase:'starting',expectedTab,saved}
    return new Promise((resolve,reject)=>{
      s.pending={query,k,start:performance.now(),resolve,reject}
      s.timer=setTimeout(()=>{if(current===s)close('timeout')},120000)
      if(s.ready)run(s)
      else open(s).catch(()=>{if(current===s)close('unavailable')})
    })
  }
  function select(index,id){
    if(!current?.ready || current.pending)return
    try { current.port.postMessage({select:index,id}) } catch { close('stale') }
  }
  function clear(){
    if(current?.pending)close()
    else if(current) {
      try { current.port.postMessage({clear:true}) } catch { close('stale') }
    }
  }
  const cancel=()=>close()
  // Chrome reports loading even for fragment changes. The document-bound port
  // disconnects on reload, including a new document at the same address.
  const changed=(id,info)=>{
    if(id===current?.tab && info.url && info.url.split('#')[0]!==current.address)close('stale')
  }
  const switched=({tabId,windowId})=>{
    if(current?.windowId===windowId && current.tab!==tabId)close()
  }
  chrome.tabs.onActivated.addListener(switched)
  chrome.tabs.onUpdated.addListener(changed)
  function dispose(){
    close()
    chrome.tabs.onActivated.removeListener(switched)
    chrome.tabs.onUpdated.removeListener(changed)
    window.removeEventListener('pagehide',dispose)
  }
  window.addEventListener('pagehide',dispose)
  return {search,cancel,dispose,select,clear,get phase(){return current?.phase??'idle'}}
}
