import {mkdirSync,existsSync,writeFileSync,readFileSync} from 'node:fs'
import {dirname} from 'node:path'
const base = 'https://adamperlis.com'
const voice=Object.values(JSON.parse(readFileSync('snapshot/buddy/voice/manifest.json')))
const jobs=['/buddy/silence.mp3','/buddy/sound-on.mp3',...new Set(voice.map(v=>v.src)),...JSON.parse(readFileSync('artifacts/media.json')).filter(x=>/^\/videos\/[\w./-]+\.mp4/.test(x))]
const skipped={}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function request(path,headers={}){
  const url=new URL(path,base)
  if(url.origin!==base||!/^\/(?:videos|buddy)\/[\w./-]+\.(mp3|mp4)$/.test(url.pathname))throw Error('invalid path')
  const res=await fetch(url,{headers,signal:AbortSignal.timeout(90000),redirect:'error'})
  if(!res.ok)throw Error('HTTP '+res.status)
  return res
}
// Inspect MP4 box headers and the track table. Only video-only files are eligible.
async function metadata(path,start,count){
  const response=await request(path,{Range:'bytes='+start+'-'+(start+count-1)})
  if(response.status!==206&&start){await response.body.cancel();throw Error('no range support')}
  const reader=response.body.getReader(),out=Buffer.alloc(count)
  let used=0
  try{
    while(used<count){
      const {done,value}=await reader.read()
      if(done)break
      used+=Buffer.from(value).copy(out,used)
    }
  }finally{await reader.cancel()}
  return out.subarray(0,used)
}
async function silent(path){
  let pos=0
  for(let n=0;n<10;n++){
    const head=await metadata(path,pos,16)
    const size=head.readUInt32BE(0),type=head.toString('ascii',4,8)
    if(size<8)break
    if(type==='moov'&&size<4000000){
      const box=await metadata(path,pos,size)
      return box.length===size&&box.includes('vide')&&!box.includes('soun')
    }
    pos+=size
  }
  throw Error('missing video metadata')
}
async function download(path){
  const file='snapshot'+new URL(path,base).pathname
  if(existsSync(file))return
  for(let attempt=0;attempt<2;attempt++){
    try{
      if(file.endsWith('.mp4')&&!await silent(path)){skipped[path]='contains audio or unverified';return}
      const response=await request(path)
      const data=Buffer.from(await response.arrayBuffer())
      if(!data.length||response.status!==200||response.headers.get('content-type')?.includes('html'))throw Error('unexpected response')
      mkdirSync(dirname(file),{recursive:true})
      writeFileSync(file,data,{flag:'wx'})
      return
    }catch(e){if(attempt)skipped[path]=e.message;else await sleep(800)}
  }
}
for(let i=0;i<jobs.length;i+=4){
  await Promise.all(jobs.slice(i,i+4).map(download))
  await sleep(150)
  writeFileSync('artifacts/excluded.json',JSON.stringify(skipped,null,2))
}
console.log(jobs.length,skipped)

