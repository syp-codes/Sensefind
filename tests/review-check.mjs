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
for(const change of [{complete:false},{equivalent:false},{spans:[]},{spans:[{...span,end:4}]},{resolution:''}]){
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
const last=document.querySelector('article:last-child p')
const sel=getSelection()
sel.setBaseAndExtent(last.firstChild,1,last.firstChild,3)
document.onselectionchange()
el('fact').value='emoji'
document.querySelector('article:last-child button').click()
el('task').selectedIndex=1
render()
el('task').selectedIndex=0
render()
const saved=current.spans[0]
if(saved.quote==='😀'&&saved.start===1&&saved.end===3&&!document.querySelector('img')&&
  el('prompts').children.length===3&&el('marks').children.length===1)document.title='Review passed'
</script>`
mkdirSync('dist',{recursive:true})
writeFileSync('dist/review-dev.html',worksheet([d],'dev').replace('</html>',()=>check+'</html>'))
const html=execFileSync(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless=new','--no-first-run','--disable-background-networking','--disable-sync',
   '--user-data-dir='+resolve('tests/.chrome/review-'+Date.now()),'--dump-dom',
   pathToFileURL(resolve('dist/review-dev.html')).href],
  {encoding:'utf8',timeout:30000,windowsHide:true,stdio:['ignore','pipe','pipe']})
assert.ok(html.includes('<title>Review passed</title>'))
console.log('PASS offline Chrome worksheet, inert HTML, selection, UTF-16 and intent switching')
