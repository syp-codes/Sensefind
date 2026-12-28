// Only installed by an explicitly opened experimental session.
(() => {
  if (globalThis.senseFindIndexSource) return true
  if (document.contentType!=='text/html' || !document.body ||
      document.querySelector('embed[type="application/pdf"]')) return false
  globalThis.senseFindIndexSource=true
  chrome.runtime.onConnect.addListener(port=>{
    if(port.name!=='sensefind-index' || port.sender.id!==chrome.runtime.id) return
    const source=globalThis.senseFindSource
    const start=performance.now()
    let snapshot=source.capture({mapOriginal:true})
    const url=location.href.split('#')[0]
    const key='sensefind-semantic'
    let hits=[],highlight
    function clear(){
      if(highlight && CSS.highlights.get(key)===highlight)CSS.highlights.delete(key)
      highlight=null
    }
    let canRefresh=true,closed=false
    function invalidated(){
      clear()
      release()
      // A responsive sidebar may collapse while the first model is loading.
      // Never carry its old anchors or vectors into the replacement snapshot.
      if(canRefresh && document.body && location.href.split('#')[0]===url){
        canRefresh=false
        const t=performance.now()
        const next=source.capture({mapOriginal:true})
        if(snapshot.matches(next,true)){
          snapshot=next
          release=source.subscribe(invalidated,snapshot.unchanged)
          port.postMessage({refresh:true,revision:next.revision,paragraphs:next.paragraphs,extractMs:performance.now()-t})
          return
        }
      }
      closed=true
      port.disconnect()
    }
    let release=source.subscribe(invalidated,snapshot.unchanged)
    port.onDisconnect.addListener(()=>{clear();release()})
    function resolve(hit){
      if(!hit || hit.revision!==snapshot.revision || location.href.split('#')[0]!==url)return null
      const r=snapshot.resolveOriginal(hit.paragraphId,hit.start,hit.end)
      return r && r.toString()===hit.text ? r : null
    }
    port.onMessage.addListener(data=>{
      canRefresh=false
      clear()
      if(data?.clear){ hits=[]; return }
      if(Number.isInteger(data?.select)){
        const hit=hits[data.select]
        const r=resolve(hit)
        // resolve() also drains mutations queued in the current task.
        if(closed)return
        if(!r || data.id!==hit.id || !r.getClientRects().length)return port.postMessage({ok:false})
        highlight=new Highlight(r)
        CSS.highlights.set(key,highlight)
        r.startContainer.parentElement.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
        const rect=r.getBoundingClientRect()
        if(rect.top<0 || rect.top>=innerHeight)window.scrollBy({top:rect.top-innerHeight/3,behavior:'instant'})
        port.postMessage({selected:data.select,id:hit.id})
        return
      }
      const ok=Array.isArray(data) && data.length<=10 && data.every(resolve)
      if(closed)return
      hits=ok?data:[]
      port.postMessage({ok})
    })
    port.postMessage({revision:snapshot.revision,paragraphs:snapshot.paragraphs,extractMs:performance.now()-start})
  })
  return true
})()
