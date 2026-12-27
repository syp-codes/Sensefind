// Development build only. No references to the page, query or Exact port.
(() => {
  const box = document.createElement('fieldset')
  box.innerHTML = `<legend>Experimental · synthetic E5 probe</legend>
    <button id="auto">WebGPU first</button>
    <button id="wasm">WASM</button>
    <button id="fallback">Simulate no GPU</button>
    <button id="cancel">Cancel</button>
    <div role="status" id="probe">Idle</div>`
  document.body.append(box)
  const status = box.querySelector('#probe')
  let current, timer
  function stop() {
    clearTimeout(timer)
    current?.terminate()
    current = null
  }
  function finish(result) {
    stop()
    status.textContent = JSON.stringify(result)
  }
  function run(mode, reason = '') {
    stop()
    status.textContent = 'Starting ' + mode
    const worker = new Worker('lab-worker.js',{type:'module'})
    current = worker
    const fail = error => {
      if (current !== worker) return
      if (mode !== 'wasm' && error !== 'blocked fetch') run('wasm',error)
      else finish({error,reason})
    }
    worker.onerror = e => { e.preventDefault(); fail('worker error') }
    worker.onmessage = ({data}) => {
      if (current !== worker) return
      if (data.phase) status.textContent = data.phase
      else if (data.error) fail(data.error)
      else finish({...data,reason})
    }
    timer = setTimeout(()=>fail('timeout'),90000)
    worker.postMessage(mode)
  }
  for (const mode of ['auto','wasm','fallback']) box.querySelector('#'+mode).onclick = ()=>run(mode)
  box.querySelector('#cancel').onclick = ()=>finish({cancelled:true})
  window.addEventListener('pagehide',stop)
})()
