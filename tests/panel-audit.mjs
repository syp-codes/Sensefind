import assert from 'node:assert/strict'
export function panelAudit(mode){
  assert.ok(['gpu','fallback','missing','failure'].includes(mode))
  return {path:mode==='missing'?'dist/index-missing':'dist/index-test',async run({ui,page,panel,call,search,status}){
    const until=async fn=>{
      const stop=Date.now()+130000
      while(Date.now()<stop){
        if(await fn())return
        await new Promise(ok=>setTimeout(ok,40))
      }
      throw Error('Panel timeout '+await status())
    }
    const choose=id=>ui('document.getElementById("'+id+'").click()')
    const start=()=>ui('document.querySelector("form").requestSubmit()')
    const done=async()=>{
      await until(()=>ui('cancelSearch.hidden'))
      return status()
    }
    await page(`document.body.innerHTML='<main><h2>Clinical research</h2><p id="gold">The trial enrolled <strong>42 participants</strong>.</p>'+
      '<p>도서관은 자정에 문을 닫습니다.</p>'+'<p>Snow falls in winter.</p>'.repeat(11)+'</main>';true`)
    assert.equal(await search('42 participants',5),1)
    await ui(`window.historyLog=[]
      window.sent=[]
      new MutationObserver(()=>historyLog.push(statusLine.textContent)).observe(statusLine,{childList:true})
      window.Worker=class extends Worker{
        postMessage(d){
          sent.push([d.device,d.batchSize,!!d.paragraphs])
          if(${mode==='failure'} || (${mode==='fallback'} && d.device==='webgpu')){
            setTimeout(()=>this.onmessage({data:{error:'backend failed'}}),10)
          }else super.postMessage(d)
        }
      };true`)
    await choose('semantic')
    assert.ok(await ui('query.value==="42 participants" && limit.value==="5" && document.querySelector("#case-option").hidden && sent.length===0'))
    if(mode==='gpu'){
      await start()
      await until(()=>ui('sent.length===1'))
      await choose('exact')
      const startTime=performance.now()
      assert.equal(await search('42 participants'),1)
      console.log('PASS switch to Exact during load, harness ms',performance.now()-startTime)
      await choose('semantic')
      await start()
      await until(()=>ui('sent.length===2'))
      await choose('cancel-search')
      assert.match(await status(),/cancelled/)
      assert.ok(await ui('document.activeElement===query'))
    }
    await ui('query.value="How many volunteers participated in the clinical trial?";historyLog.length=0;sent.length=0')
    const before=performance.now()
    await start()
    const result=await done()
    console.log(mode,result,'cold harness ms',Math.round(performance.now()-before),await ui('historyLog'))
    if(mode==='missing'||mode==='failure'){
      assert.match(result,mode==='missing'?/missing/:/failed/)
      assert.ok(await ui('statusLine.classList.contains("error") && !list.children.length'))
      await choose('exact')
      assert.equal(await search('42 participants'),1)
      return
    }
    assert.match(result,mode==='gpu'?/WebGPU/:/WASM/)
    assert.ok(await ui('historyLog.some(s=>s.includes("Indexing passages… "+(sent.length===1?8:1)+" of 14") || s.includes("Indexing passages… 14 of 14")) && historyLog.includes("Searching this page…")'))
    const rank=await ui('Array.from(list.querySelectorAll("li button")).findIndex(b=>b.lastChild.textContent.includes("42 participants"))')
    console.log('Evidence rank',rank+1)
    assert.ok(rank>=0 && rank<5)
    assert.ok(await ui('list.children.length===5 && list.children['+rank+'].querySelector("b").textContent.includes("Clinical research")'))
    await ui('list.children['+rank+'].querySelector("button").focus()')
    for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',text:type==='keyDown'?'\r':''},panel.sessionId)
    await until(async()=> (await status()).startsWith('Highlighted passage'))
    assert.deepEqual(await page(`(()=>{const [r]=CSS.highlights.get('sensefind-semantic'); return [r.startContainer.parentElement.id,r.toString()]})()`),
      ['gold','The trial enrolled 42 participants.'])
    const latency=await ui(`(async()=>{
      const times=[]
      query.value='도서관 closing time'
      for(let k=1;k<=10;k++){
        const t=performance.now()
        limit.value=String(k)
        limit.dispatchEvent(new Event('change'))
        while(!cancelSearch.hidden)await new Promise(r=>setTimeout(r,5))
        if(list.children.length!==k||!statusLine.textContent.includes('Index reused')||
          !list.firstChild.textContent.includes('자정'))throw Error('K or reuse '+k+' '+statusLine.textContent)
        times.push(Math.round(performance.now()-t))
      }
      return times
    })()`)
    console.log('PASS keyboard, heading, mixed query, K=1..10; warm panel ms',JSON.stringify(latency))
    assert.equal(await ui('sent.filter(x=>x[2]).length'),mode==='gpu'?1:2)
    await page('document.getElementById("gold").remove()')
    await until(async()=> (await status()).includes('Page changed'))
    assert.equal(await ui('list.children.length'),0)
    await start()
    await until(()=>ui('!cancelSearch.hidden && statusLine.textContent.includes("Loading")'))
    console.log('PASS stale anchors, switching tabs while loading')
  }}
}
