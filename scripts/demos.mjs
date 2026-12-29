import { chromium } from 'playwright'
import { mkdirSync, readdirSync, writeFileSync,existsSync } from 'node:fs'
import { dirname,resolve,sep } from 'node:path'
const origin='https://adamperlis.com'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const dir=resolve('snapshot')
const pending=[]
const allowed=['adamperlis.com','cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com']
function save(url,data){
  const u=new URL(url)
  if(!allowed.includes(u.hostname))return
  const local=u.origin===origin?u.pathname:'/vendor/'+u.hostname+u.pathname
  const file=resolve(dir,'.'+local)
  if(!file.startsWith(dir+sep)||existsSync(file))return
  mkdirSync(dirname(file),{recursive:true})
  writeFileSync(file,data)
  console.log(local)
}
const ctx=await browser.newContext()
await ctx.route('**/*',r=>{
  const req=r.request(),u=new URL(req.url())
  if(!allowed.includes(u.hostname)||req.method()!=='GET'||!['script','image','font','stylesheet','document'].includes(req.resourceType()))return r.abort()
  return r.continue()
})
ctx.on('response',r=>{
  if(r.status()===200&&r.request().resourceType()!=='document')pending.push(r.body().then(data=>save(r.url(),data)).catch(()=>console.log('unavailable',r.url())))
})
for(const f of readdirSync(dir+'/playground').filter(f=>f.endsWith('.html')&&f!=='index.html')){
  const page=await ctx.newPage()
  await page.goto(origin+'/playground/'+f,{waitUntil:'load',timeout:25000}).catch(()=>console.log('timeout',f))
  await page.waitForTimeout(1250)
  await Promise.all(pending)
  await page.close()
}
for(const f of readdirSync(dir+'/brand').filter(f=>f.endsWith('-liquid.png')).map(f=>'/brand/'+f.replace('-liquid','-still')).concat(['/playground/pthelp-hero-portrait.webp'])){
  const res=await ctx.request.get(origin+f,{maxRedirects:0})
  if(res.ok())save(origin+f,await res.body())
}
await browser.close()
