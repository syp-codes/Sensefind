import {appendFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {files} from './assets.mjs'
import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import os from 'node:os'
const phase=process.argv[2]
if(!['perf','dev','test','offline'].includes(phase))throw Error('choose perf, dev, test or offline')
const hash=createHash('sha256').update(['b-data.js','b-rank.js','b-worker.js','b-page.js','assets.mjs'].map(f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r','')).join('\n')).digest('hex')
if(phase==='test'&&JSON.parse(readFileSync(new URL('./b-freeze.json',import.meta.url))).hash!==hash)throw Error('protocol changed')
const output=new URL('./b-'+phase+'-'+Date.now()+'.jsonl',import.meta.url)
console.log(output.href)
const mac=process.platform==='darwin'
const meta={schema:1,device:process.argv[3]||'local',os:os.release(),cpu:os.cpus()[0].model,ram:os.totalmem(),node:process.version}
const allowed=new Set([...files.map(([p])=>p),'b-page.js','b-worker.js','b-data.js','b-rank.js'])
const server=createServer((req,res)=>{
  const path=req.url.slice(1)

  if(req.headers.host!==new URL(origin).host){res.writeHead(403);res.end();return}
  if(!path)res.setHeader('Content-Type','text/html; charset=utf-8')
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'")
  res.setHeader('Cache-Control','no-store')
  if(phase==='offline'){
    if(!path)return res.end('<!doctype html><script type=module src=/b-offline.js></script>')
    allowed.add('b-offline.js')
    if(path==='b-offline.js'&&req.headers['sec-fetch-dest']==='worker'){
      res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'")
    }
  }
  if(!path)return res.end('<!doctype html><script type=module src=/b-page.js></script>')
  if(path==='metrics'&&req.method==='POST'&&req.headers.origin===origin){
    let body=''
    req.on('data',b=>body+=b)
    req.on('end',()=>{
      if( body.startsWith('{')){
        const payload=JSON.parse(body)
        const row={...payload,...meta,backend:payload.device,hash,peakMiB:peak}
        appendFileSync(output,JSON.stringify(row)+'\n')
        console.log(row.n,row.mode,row.error??row.docs,peak)
      }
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
  if(mac)return execFileSync('ps',['-axo','pid=,rss=,comm='],{encoding:'utf8'}).split('\n').filter(x=>x.includes('Google Chrome')).map(x=>{const [pid,kb]=x.trim().split(/ +/);return ['',pid,'','',kb]})
  return execFileSync('tasklist.exe',['/FI','IMAGENAME eq chrome.exe','/FO','CSV','/NH'],{encoding:'utf8',windowsHide:true})
    .split('\n').filter(s=>s.startsWith('"chrome.exe"')).map(s=>s.split('","'))
}
const baseline=new Set(processes().map(row=>row[1]))
const sampler=setInterval(()=>{
  const mib=processes().filter(row=>!baseline.has(row[1])).reduce((s,row)=>s+Number(row[4].replace(/\D/g,'')),0)/1024
  peak=Math.max(peak,Math.round(mib))
},700)
sampler.unref()
const timer=setTimeout(()=>{server.close();browser?.kill();process.exit(1)},phase==='perf'?10800000:480000)
server.listen(0,'127.0.0.1',()=>{
  origin='http://127.0.0.1:'+server.address().port
  console.log(origin)
  const child=spawn(mac?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'C:/Program Files/Google/Chrome/Application/chrome.exe',
    [...['--headless=new','--disable-background-networking','--disable-sync','--no-default-browser-check','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],'--user-data-dir='+resolve('experiments/e5-profile/'+server.address().port),'--no-first-run','--app='+origin+'#'+phase],{windowsHide:true,stdio:'ignore'})
  {
    browser=child
    server.on("close",()=>child.kill())
  }
  child.unref()
})
