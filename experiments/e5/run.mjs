import {appendFileSync,mkdirSync} from 'node:fs'
import {files} from './assets.mjs'
import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
const scale=process.argv.includes('--scale')
const reverse=scale && process.argv.includes('--reverse')
const output=new URL('../e5-results/scale-'+(reverse?'reverse-':'forward-')+Date.now()+'.jsonl',import.meta.url)
if(scale){
  mkdirSync(new URL('.',output),{recursive:true})
  console.log(output.href)
}
const allowed=new Set([...files.map(([p])=>p),'worker.js','bench.js',...(scale?['scale.js','scale-fixture.js','scale-bench.js']:[])])
const server=createServer((req,res)=>{
  const path=req.url.slice(1)
  console.log('request',allowed.has(path)?path:path===''?'page':'other')
  if(req.headers.host!==new URL(origin).host){res.writeHead(403);res.end();return}
  if(!path)res.setHeader('Content-Type','text/html; charset=utf-8')
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'")
  res.setHeader('Cache-Control','no-store')
  if(!path&&scale)return res.end('<!doctype html><title>EXP-02A</title><body>Local scaling benchmark<script src=/scale-bench.js></script>')
  if(!path)return res.end('<!doctype html><title>EXP-01</title><body>Local EXP-01<script src="/bench.js"></script>')
  if(path==='metrics'&&req.method==='POST'&&req.headers.origin===origin){
    let body=''
    req.on('data',b=>body+=b)
    req.on('end',()=>{
      if(scale && body.startsWith('{')){
        const row={...JSON.parse(body),peakMiB:peak}
        appendFileSync(output,JSON.stringify(row)+'\n')
        console.log(row.n,row.mode,row.error??row.docs,peak)
      }else console.log(body,'peak new Chrome working sets MiB',peak)
      peak=0
      res.end()
      if(body==='"done"'){clearInterval(sampler);clearTimeout(timer);server.close()}
    })
    return
  }
  if(!allowed.has(path)){res.writeHead(404);res.end();return}
  const file=new URL(path,import.meta.url)
  res.writeHead(200,{'Content-Type':path.endsWith('.wasm')?'application/wasm':path.endsWith('.js')?'text/javascript':'application/octet-stream','Content-Length':statSync(file).size})
  createReadStream(file).pipe(res)
})
let browser,origin,peak=0
function processes(){
  return execFileSync('tasklist.exe',['/FI','IMAGENAME eq chrome.exe','/FO','CSV','/NH'],{encoding:'utf8',windowsHide:true})
    .split('\n').filter(s=>s.startsWith('"chrome.exe"')).map(s=>s.split('","'))
}
const baseline=new Set(processes().map(row=>row[1]))
const sampler=setInterval(()=>{
  const mib=processes().filter(row=>!baseline.has(row[1])).reduce((s,row)=>s+Number(row[4].replace(/\D/g,'')),0)/1024
  peak=Math.max(peak,Math.round(mib))
},700)
sampler.unref()
const timer=setTimeout(()=>{server.close();if(scale){browser?.kill();process.exit(1)}},scale?390000:240000)
server.listen(0,'127.0.0.1',()=>{
  origin='http://127.0.0.1:'+server.address().port
  console.log(origin)
  const child=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',
    [...(scale?['--headless=new','--disable-background-networking','--disable-sync','--no-default-browser-check','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']:[]),'--user-data-dir='+resolve('experiments/e5-profile/'+server.address().port),'--no-first-run','--app='+origin+(reverse?'#reverse':process.argv.includes('--recovery')?'#recovery':'')],{windowsHide:true,stdio:'ignore'})
  if(scale){
    browser=child
    server.on("close",()=>child.kill())
  }
  child.unref()
})
