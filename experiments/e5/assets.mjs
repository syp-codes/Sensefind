import {readFileSync,mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const dist='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/'
const model='https://huggingface.co/intfloat/multilingual-e5-small/resolve/614241f622f53c4eeff9890bdc4f31cfecc418b3/'
export const files=[
 ['vendor/transformers.min.js',871803,'SJrp+j3q5O7Sj4O5+UoyNCxjz/2r1WrZkPdtKMhYocI='],
 ['vendor/ort-wasm-simd-threaded.jsep.wasm',21596019,'xGZV6KlK/EUzjUyyuEBHX4jlAS1SRQmRblBQecAL+jk='],
 ['models/config.json',655,'60a2a84020f1d74cc53ea9e8c4e91cf4af6c2b68'],
 ['models/tokenizer_config.json',443,'059214673d9d6d2ee319411e2ffec8c024b816d5'],
 ['models/tokenizer.json',17082730,'0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39'],
 ['models/onnx/model.onnx',470268510,'ca456c06b3a9505ddfd9131408916dd79290368331e7d76bb621f1cba6bc8665']
]
for(const [path,size,id] of files){
 const dest=new URL(path,import.meta.url)
 let data
 if(existsSync(dest))data=readFileSync(dest)
 else if(process.argv.includes('--fetch')){
   let url=(path.startsWith('vendor/')?dist:model)+path.slice(7)
   async function part(start,end){
    let target=url
    for(let i=0;i<6;i++){
     const url=target
     if(!/^https:\/\/(cdn\.jsdelivr\.net|huggingface\.co|[\w.-]+\.hf\.co)\//.test(url))throw Error('unexpected host')
     const headers=end?{Range:'bytes='+start+'-'+end}:{}
     const reply=await fetch(url,{redirect:'manual',headers,signal:AbortSignal.timeout(120000)})
     if(!end&&reply.status===200)return Buffer.from(await reply.arrayBuffer())
     if(end&&reply.status===206&&reply.headers.get('content-range')==='bytes '+start+'-'+end+'/'+size)return Buffer.from(await reply.arrayBuffer())
     if(!reply.headers.has('location'))throw Error(path+' '+reply.status)
     target=new URL(reply.headers.get('location'),url).href
    }
    throw Error('redirects')
   }
   if(size<100000000)data=await part()
   else{
     const step=8*1024*1024, parts=[]
     let next=0
     await Promise.all(Array.from({length:5},async()=>{
       while(next<size){
         const start=next;next+=step
         const end=Math.min(size,start+step)-1
         const tmp=new URL(path+'.'+start+'.part',import.meta.url)
         mkdirSync(new URL('.',tmp),{recursive:true})
         for(let n=0;n<3;n++){
           try{
             const buf=existsSync(tmp)?readFileSync(tmp):await part(start,end)
             if(buf.length!==end-start+1)throw Error('short range')
             if(!existsSync(tmp))writeFileSync(tmp,buf,{flag:'wx'})
             parts[start/step]=buf
             console.log('range',start)
             break
           }catch(e){if(n===2)throw e}
         }
       }
     }))
     data=Buffer.concat(parts)
   }
 }
 if(data?.length!==size)throw Error(path+' size')
 const hash=id.length===40?createHash('sha1').update('blob '+size+'\0'):createHash('sha256')
 if(hash.update(data).digest(id.endsWith('=')?'base64':'hex')!==id)throw Error(path+' integrity')
 if(!existsSync(dest)){mkdirSync(new URL('.',dest),{recursive:true});writeFileSync(dest,data,{flag:'wx'})}
 console.log(path,size,'verified')
}
