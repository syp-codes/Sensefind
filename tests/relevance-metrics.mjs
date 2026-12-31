import assert from 'node:assert/strict'

const mean=xs=>xs.reduce((sum,x)=>sum+x,0)/xs.length
const dcg=grades=>grades.slice(0,5).reduce((sum,g,i)=>sum+(2**g-1)/Math.log2(i+2),0)
const round=x=>Math.round((x+Number.EPSILON)*10000)/10000
function metric(grades,order){
  const top=order.slice(0,5).map(id=>grades[id])
  // Each passage is a single distinct evidence unit, including any pre-index loss.
  const n=grades.filter(Boolean).length
  if(!n)return {falseReturn:Number(top.length>0)}
  const first=top.findIndex(Boolean)
  const hits=top.filter(Boolean).length
  return {
    h1:Number(Boolean(top[0])),h3:Number(top.slice(0,3).some(Boolean)),h5:Number(hits>0),
    p5:hits/5,r5:hits/n,mrr:first<0?0:1/(first+1),
    ndcg:dcg(top)/dcg(grades.toSorted((a,b)=>b-a)),
    direct1:Number(top[0]===2),direct5:Number(top.includes(2))
  }
}

function distribution(xs){
  const sorted=xs.toSorted((a,b)=>a-b)
  const at=p=>sorted[Math.ceil(p*sorted.length)-1]
  const mid=Math.floor(sorted.length/2)
  const median=sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2
  return [xs.length,at(.05),median,at(.95)].map(round)
}

// Fixed arithmetic cases, independent of model output.
assert.deepEqual(metric([0,0],[1]),{falseReturn:1})
assert.deepEqual(metric([0,0],[]),{falseReturn:0})
assert.deepEqual(metric([2,1,0],[2,1]),{
  h1:0,h3:1,h5:1,p5:.2,r5:.5,mrr:.5,ndcg:(1/Math.log2(3))/(3+1/Math.log2(3)),direct1:0,direct5:0
})
assert.equal(metric([2,1,0],[0,1,2]).ndcg,1)
assert.equal(metric([0,0,0,0,0,2],[0,1,2,3,4,5]).mrr,0)
assert.deepEqual(distribution([4,2,1,3]),[4,1,2.5,4])
assert.equal(round(.8437499999999999),.8438)

export { mean, round, metric, distribution }
