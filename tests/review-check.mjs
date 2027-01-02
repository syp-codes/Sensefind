import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {pages} from './relevance-data.mjs'
import {worksheet,score,validate,disagreements} from './review.mjs'
import plan from './review-manifest.json' with {type:'json'}
import {prepare} from './paired.mjs'

await assert.rejects(prepare([]))
await assert.rejects(prepare(['dev','sealed']))
const d={...pages[0],tasks:pages[0].tasks.slice(0,2).map(t=>t.slice(2)),
  sources:[{url:'https://example.invalid',revision:'dev'}],attribution:'Dev',captured:'dev'}
const quote=d.units[2][1].slice(0,5)
const span={unit:2,start:0,end:5,quote,grade:2,lang:'en',fact:'event'}
const positive={answer:'present',spans:[span],complete:true,equivalent:true,notes:'test',resolution:'test'}
const negative={...positive,answer:'absent',spans:[]}
const review={dataset:plan.datasetSHA256,reviewer:'fixture',labels:{'orbit-1':positive,'orbit-2':negative}}
validate(review,[d],true)
assert.throws(()=>disagreements(review,review,[d]))
const other=structuredClone(review)
other.reviewer='other'
other.labels['orbit-1']=negative
const [difference,agreement]=disagreements(review,other,[d])
assert.deepEqual(difference.differing,[2])
assert.ok(!difference.sameAnswer&&!difference.sameSpans&&agreement.sameAnswer&&agreement.sameSpans)
for(const change of [{complete:false},{answer:''},{notes:''},{equivalent:false},{spans:[]},{spans:[{...span,end:4}]},{resolution:''}]){
  const copy=structuredClone(review)
  Object.assign(copy.labels['orbit-1'],change)
  assert.throws(()=>validate(copy,[d],true))
  if('spans' in change)assert.throws(()=>validate(copy,[d]))
}
const row={hits:[{ordinal:0}]}
assert.equal(score(row,positive,[[2,0,4]]).direct5,0)
assert.equal(score(row,positive,[[2,0,5]]).direct5,1)
assert.equal(score(row,{...positive,spans:[span,{...span,unit:3}]},[[2,0,5]]).r5,1)
assert.equal(score(row,{...positive,spans:[span,{...span,unit:3,fact:'second'}]},[[2,0,5]]).complete5,0)
assert.equal(score(row,negative,[]).falseReturn,1)
assert.equal(score({hits:[]},negative,[]).falseReturn,0)
console.log('PASS review completeness, span boundaries, equivalent evidence, absence and multiple facts')

d.units.push(['p','한😀글</script><img src=x>'])
const check=`<script>
function expect(ok,label){
  if(!ok)throw Error(label)
}
function input(id,value){
  el(id).value=value
  el(id).dispatchEvent(new Event('input'))
}
function select(node,start,end){
  getSelection().setBaseAndExtent(node,start,node,end)
  document.onselectionchange()
}
;(async()=>{
try{
  window.confirm=()=>true
  const practiceLine=document.querySelector('article p').firstChild
  const start=practiceLine.data.indexOf('opens')
  select(practiceLine,start,start+13)
  expect(el('preview').textContent.includes('opens at noon'),'preview')
  el('register').click()
  input('answer','present')
  input('notes','Time is explicit')
  el('equivalent').click()
  el('complete').click()
  expect(el('feedback').textContent.startsWith('Practice complete'),'practice')
  input('alias','one')
  el('start').click()
  expect(!current.spans.length&&!current.notes&&!localStorage.length,'isolation')
  const last=document.querySelector('article:last-child p').firstChild
  select(last,1,2)
  expect(el('register').disabled,'split surrogate')
  select(last,1,3)
  el('lang').value='mixed'
  el('register').click()
  const saved=current.spans[0]
  expect(saved.quote==='😀'&&saved.start===1&&saved.end===3&&saved.fact==='F1'&&
    saved.lang==='mixed'&&saved.grade===2&&!document.querySelector('img'),'offsets')
  expect(el('receipt').textContent.includes('Evidence added')&&el('register').disabled,'confirmation')
  select(last,3,4)
  el('fact').value='F1'
  el('register').click()
  expect(current.spans[1].fact==='F1','reuse')
  el('grade').value='1'
  el('grade').onchange()
  expect(el('fact').options.length===1&&el('fact').value==='F2','grade isolation')
  select(last,0,1)
  el('register').click()
  expect(current.spans[2].grade===1&&current.spans[2].fact==='F2','support')
  el('auto').click()
  input('answer','present')
  input('notes','reason')
  input('resolution','agreement')
  el('equivalent').click()
  el('complete').click()
  expect(el('progress').textContent.includes('1 / 2'),'progress')
  el('task').selectedIndex=1
  render()
  input('notes','pending')
  const json=serialize()
  let exported
  URL.createObjectURL=blob=>{exported=blob;return 'blob:fixture'}
  HTMLAnchorElement.prototype.click=function(){}
  el('save').click()
  const file=new File([exported],'review.json')
  expect(await file.text()===json,'export bytes')
  expect(localStorage.getItem(key())===json,'autosave')
  el('auto').click()
  input('notes','changed')
  el('restore').click()
  expect(serialize()===json,'resume')
  const draftKey=key()
  reviewer='two'
  labels={}
  render()
  el('restore').click()
  expect(el('status').textContent.includes('No local draft'),'alias isolation')
  begin(json)
  expect(!current.notes&&el('status').textContent.includes('Nothing loaded'),'foreign file')
  el('auto').click()
  el('clear').click()
  expect(!localStorage.getItem(key())&&localStorage.getItem(draftKey)===json,'clear')
  reviewer='one'
  labels={}
  await el('resume').onchange({target:{files:[file]}})
  expect(serialize()===json,'JSON round trip')
  el('task').selectedIndex=0
  render()
  expect(el('prompts').children.length===3&&el('marks').children.length===3,'intent')
  input('answer','')
  expect(el('progress').textContent.includes('0 / 2'),'not sure')
  input('answer','absent')
  expect(el('progress').textContent.includes('0 / 2'),'conflict')
  const bad=JSON.parse(json)
  bad.labels['orbit-1'].spans[0].end=2
  begin(JSON.stringify(bad))
  expect(current.answer==='absent'&&el('status').textContent.includes('Nothing loaded'),'bad import')
  document.title='Review passed'
}catch(error){document.title=error.message}
})()
</script>`
mkdirSync('dist',{recursive:true})
writeFileSync('dist/review-dev.html',worksheet([d],'dev').replace('</html>',()=>check+'</html>'))
const html=execFileSync(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless=new','--no-first-run','--disable-background-networking','--disable-sync',
   '--user-data-dir='+resolve('tests/.chrome/review-'+Date.now()),'--virtual-time-budget=3000','--dump-dom',
   pathToFileURL(resolve('dist/review-dev.html')).href],
  {encoding:'utf8',timeout:30000,windowsHide:true,stdio:['ignore','pipe','pipe']})
assert.equal(html.match(/<title>(.*?)<\/title>/)?.[1],'Review passed')
console.log('PASS Chrome practice, inert HTML, UTF-16, facts, progress, draft isolation and JSON resume')
