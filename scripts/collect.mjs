import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {dirname, resolve, sep} from 'node:path'
const origin='https://adamperlis.com'
const root=resolve('snapshot')
const queue=new Map()
const media=new Set()
const errors=[]
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
function add(ref,base=origin){
  const u=new URL(ref,base)
  if(u.origin!==origin||!/^\/[\w./%+~-]*$/.test(u.pathname)||queue.has(u.pathname))return
  if(/\.(?:mp3|mp4|wav|m4a|webm|ogg)$/i.test(u.pathname)){media.add(u.pathname+u.search);return}
  queue.set(u.pathname,u)
}
function parse(body,url){
  if(url.pathname==='/sitemap.xml')
    for(const m of body.matchAll(/<loc>(.*?)<\/loc>/g)) add(m[1])
  const decoded=body.replaceAll('&quot;','"').replaceAll('&amp;','&').replaceAll(origin,'')
  for(const m of decoded.matchAll(/<iframe src="(\/playground\/[\w-]+\.html)"/g))add(m[1],url)
  for(const m of decoded.matchAll(/(?:^|[\s"'=(\x60])((?:\/|\.\/|\.\.\/)[\w./%+~-]+\.(?:woff2?|ttf|otf|js|mjs|css|svg|jpe?g|webp|avif|png|gif|ico|webmanifest|json|mp3|mp4|wav|m4a|webm|ogg|pdf|webmanifest|hdr|glb|bin)(?:\?[\w=.&-]+)?)(?=[\s"'\x60),#]|$)/gi)){
    if(!m[1].includes('//'))add(m[1],url)
  }
}
async function get(url,attempt=0){
  try{
    let response=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(35000)})
    if(response.status>=300&&response.status<400){
      const location=new URL(response.headers.get('location'),url)
      if(location.origin!==origin||!url.pathname.endsWith('.html')||location.pathname!==url.pathname.slice(0,-5))throw Error('unexpected redirect')
      response=await fetch(location,{redirect:'error',signal:AbortSignal.timeout(35000)})
    }
    if(!response.ok)throw Error(String(response.status))
    const data=Buffer.from(await response.arrayBuffer())
    if(!/\/$|\.html$/.test(url.pathname)&&response.headers.get('content-type')?.includes('text/html'))throw Error('unexpected html')
    return data
  }catch(e){
    if(attempt<2&&e.message!=='404'){await pause(1200*(attempt+1));return get(url,attempt+1)}
    errors.push([url.pathname,e.message]);return null
  }
}
async function collect(url){
  const path=resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''))
  if(!path.startsWith(root+sep))throw Error('path outside snapshot')
  let data
  if(existsSync(path))data=readFileSync(path)
  else{
    data=await get(url)
    if(!data)return
    mkdirSync(dirname(path),{recursive:true})
    writeFileSync(path,data,{flag:'wx'})
    await pause(130)
  }
  if(/\/$|\.(?:js|css|json|xml|webmanifest|html)$/.test(url.pathname))parse(data.toString(),url)
}
add('/sitemap.xml')
let offset=0
while(queue.size>offset){
  const batch=Array.from(queue.values()).slice(offset,offset+5)
  await Promise.all(batch.map(collect))
  offset+=batch.length
  writeFileSync('artifacts/media.json',JSON.stringify([...media].sort(),null,2))
  if(offset%50<5)console.log(offset,queue.size,media.size)
}
console.log('Found',queue.size,'media',media.size,'issues',errors)
writeFileSync('artifacts/issues.json',JSON.stringify(errors))
