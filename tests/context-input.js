// Loaded only in the generated context experiment package.
import { passageTokens, chunkParagraph } from './chunks.js'

export function encoder(paragraphs, tokenizer, strategy, metrics) {
  if (!['A','B','C','D'].includes(strategy)) throw Error('Unknown strategy')
  const positions = new Map(paragraphs.map((p,i)=>[p.id,i]))
  metrics.strategy = strategy
  metrics.inputTokens = []
  metrics.omitted = 0
  return chunk=>{
    const i = positions.get(chunk.paragraphId)
    const p = paragraphs[i]
    if (p.original.slice(chunk.start,chunk.end)!==chunk.text || chunk.tokens>512)
      throw Error('Invalid target')
    const parts = [chunk.text]
    let tokens = chunk.tokens
    function add(text,at=0){
      const next = parts.toSpliced(at,0,text)
      const n = passageTokens(tokenizer,next.join('\n'))
      if(n>512){metrics.omitted++;return}
      parts.splice(at,0,text)
      tokens = n
    }
    // Nearest heading first for budget priority. Never repeat a heading target.
    const titles = p.headingLevel ? p.headingPath.slice(0,-1) : p.headingPath
    if(strategy==='B'||strategy==='D'){
      for(const title of titles.toReversed())add(title)
    }
    if(!p.headingLevel && (strategy==='C'||strategy==='D')){
      const same = q=>q && !q.headingLevel && p.priority===q.priority &&
        JSON.stringify(p.headingPath)===JSON.stringify(q.headingPath)
      const prev=paragraphs[i-1], next=paragraphs[i+1]
      if(chunk.start===0 && same(prev) && p.follows===prev.id)add(prev.original,parts.length-1)
      if(chunk.end===p.original.length && same(next) && next.follows===p.id)add(next.original,parts.length)
    }
    metrics.inputTokens.push(tokens)
    return 'passage: '+parts.join('\n')
  }
}

// Run separately from the timed trials with the packaged E5 tokenizer.
export function checkBudget(tokenizer){
  const check=(ok,msg)=>{if(!ok)throw Error(msg)}
  const unit=(id,original,follows)=>({id,original,follows,headingPath:['Title','Topic'],headingLevel:0,priority:0})
  const x=unit('x','Before'), y=unit('y','한국어 😀','x'), z=unit('z','After','y')
  const input=(variant,list=[x,y,z],p=y)=>encoder(list,tokenizer,variant,{})(chunkParagraph(p,tokenizer)[0])
  check(input('A')==='passage: 한국어 😀','baseline')
  check(input('B')==='passage: Title\nTopic\n한국어 😀','path')
  check(input('C')==='passage: Before\n한국어 😀\nAfter','neighbors')
  check(input('D')==='passage: Title\nTopic\nBefore\n한국어 😀\nAfter','both')
  check(input('C',[{...x,headingPath:['Other']},y,{...z,follows:null}])===input('A'),'scope')
  check(input('C',[{...x,headingLevel:2},y,{...z,priority:2}])===input('A'),'boundaries')
  const heading={...y,headingLevel:2,original:'Topic'}
  check(input('D',[x,heading,z],heading)==='passage: Title\nTopic','heading')
  let full
  for(const word of [' cat',' the',' a',' test']){
    const n=passageTokens(tokenizer,word.repeat(500))
    const sample=word.repeat(Math.max(1,1012-n))
    if(passageTokens(tokenizer,sample)===512){full=sample;break}
  }
  check(full,'missing exact boundary')
  for(const original of [full,full+' additional text 😀 한국어',full.repeat(3)]){
    const target={...y,original}
    const chunks=chunkParagraph(target,tokenizer)
    check(chunks.map(c=>c.text).join('')===original,'source coverage')
    for(const variant of 'ABCD'){
      const metrics={}
      const encode=encoder([x,target,z],tokenizer,variant,metrics)
      for(const c of chunks){
        const before=JSON.stringify(c)
        const text=encode(c)
        const n=tokenizer.encode(text,{add_special_tokens:true}).length
        check(n===metrics.inputTokens.at(-1)&&n<=512,'token count')
        check(text.includes(c.text)&&before===JSON.stringify(c),'target changed')
        if(c.tokens===512)check(text==='passage: '+c.text,'full budget')
      }
    }
  }
  return true
}
