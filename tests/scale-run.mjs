import {spawnSync} from 'node:child_process'
import {appendFileSync,readFileSync,existsSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const campaign=process.env.SENSEFIND_SCALE_RUN
if(!campaign || !/^[a-zA-Z0-9_-]+$/.test(campaign))throw Error('Set SENSEFIND_SCALE_RUN to a new campaign name')
const log='dist/scale-run-'+campaign+'.jsonl'
const lock='dist/scale.lock'
if(existsSync(lock)&&readFileSync(lock,'utf8'))throw Error('Scale run active')
const prior=existsSync(log)?readFileSync(log,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[]
const hash=createHash('sha256')
for(const file of ['index-worker.js','index-session.js','index-source.js','source.js','chunks.js','manifest.json'])
  hash.update(readFileSync('dist/scale/'+file))
const build=hash.digest('hex')
if(prior.some(r=>r.build!==build))throw Error('Different package')
const sizes=[12,50,100,250,500,1000]
const plan=[]
for(let rep=1;rep<=3;rep++)for(const n of sizes){
  const widths=rep===2?[8,1]:[1,8]
  for(const batch of widths)for(const device of rep===2?['wasm','webgpu']:['webgpu','wasm'])
    plan.push({rep,n,device,batch})
}
// Supplement the entire 1,000-chunk block after two serial failures.
if(process.argv.includes('--supplement')){
  if(prior.length<72)throw Error('Finish the primary plan first')
  for(const batch of [8,1])for(const device of ['wasm','webgpu'])
    plan.push({rep:4,n:1000,device,batch})
}
writeFileSync(lock,String(process.pid))
try{
  for(const [i,condition] of plan.entries()){
    if(prior.some(r=>r.i===i))continue
    const {n,device,batch}=condition
    const started=new Date().toISOString()
    const task=spawnSync(process.execPath,['tests/chrome.mjs','--scale',String(n),device,String(batch)],
      {encoding:'utf8',windowsHide:true})
    const lines=task.stdout.split(/\r?\n/)
    const measured=JSON.parse(lines.find(l=>l.startsWith('RESULT '))?.slice(7)??'{}')
    const result={i,started,build,chrome:lines[0],...condition,...measured,status:task.status,
      failure:task.status===0?null:measured.error||task.stderr.split(/\r?\n/).filter(l=>/Error|timeout/.test(l)).slice(-3).join(' ').slice(0,240)||'process failure or harness watchdog'}
    appendFileSync(log,JSON.stringify(result)+'\n')
    console.log(i+1,n,device,batch,result.failure||Math.round(result.elapsedMs),result.verified)
    if(task.status!==0)console.error(task.stderr.slice(-650))
    if(task.status!==0 && !measured.n)break
    if(process.argv.includes('--pilot'))break
  }
}finally{writeFileSync(lock,'')}
