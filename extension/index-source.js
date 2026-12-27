// Only installed by an explicitly opened experimental session.
(() => {
  if (globalThis.senseFindIndexSource) return true
  if (document.contentType!=='text/html' || !document.body) return false
  globalThis.senseFindIndexSource=true
  chrome.runtime.onConnect.addListener(port=>{
    if(port.name!=='sensefind-index' || port.sender.id!==chrome.runtime.id) return
    const source=globalThis.senseFindSource
    const start=performance.now()
    const snapshot=source.capture({mapOriginal:true})
    const url=location.href
    const release=source.subscribe(()=>{release();port.disconnect()})
    port.onDisconnect.addListener(release)
    port.onMessage.addListener(hits=>{
      const ok=location.href===url && Array.isArray(hits) && hits.length<=10 && hits.every(hit=>{
        const r=snapshot.resolveOriginal(hit.paragraphId,hit.start,hit.end)
        return hit.revision===snapshot.revision && r && r.toString()===hit.text
      })
      port.postMessage({ok})
    })
    port.postMessage({revision:snapshot.revision,paragraphs:snapshot.paragraphs,extractMs:performance.now()-start})
  })
  return true
})()
