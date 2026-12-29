import {chromium} from 'playwright'
import {routes} from '../src/reference.ts'
import {readdirSync,writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const paths=[...routes().map(x=>x?'/'+x+'/':'/'),...readdirSync('snapshot/playground').filter(x=>x.endsWith('.html')&&x!=='index.html').map(x=>'/playground/'+x)]
const stats={},errors=[]
try{
for(const width of [1440,390]){
 const p=await browser.newPage({viewport:{width,height:width===390?844:900},reducedMotion:'reduce',baseURL:'http://127.0.0.1:4321'})
 p.on('pageerror',e=>errors.push([p.url(),e.message.slice(0,100)]))
 p.on('console',m=>{if(m.type()==='error')errors.push([p.url(),m.text().slice(0,120)])})
 p.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
 await p.addInitScript(()=>{window.shifts=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.shifts+=e.value}).observe({type:'layout-shift',buffered:true})})
 for(const path of paths){
  const response=await p.goto(path,{waitUntil:'domcontentloaded',timeout:30000})
  await p.evaluate(async()=>{for(const i of document.images)i.loading='eager';await document.fonts.ready})
  await p.waitForTimeout(440)
  const result=await p.evaluate(()=>{
    const text={},media={}
    for(const e of document.querySelectorAll('h1,h2,h3,h4,p,button,a,li,dt,dd,blockquote,figcaption,label,span,img,video')){
      const r=e.getBoundingClientRect(),s=getComputedStyle(e)
      if(!r.width||!r.height)continue
      if(e.currentSrc||e.src)media[new URL(e.currentSrc||e.src).pathname]=[Math.round(r.width),Math.round(r.height),s.objectFit]
      const t=e.innerText?.trim().replace(/\s+/g,' ')
      if(!t||t.length>1600)continue
      const range=document.createRange();range.selectNodeContents(e)
      const boxes=Array.from(range.getClientRects())
      text[t]=[Math.round(range.getBoundingClientRect().width),Math.round(r.width),new Set(boxes.map(b=>Math.round(b.y))).size,s.fontSize,s.lineHeight]
    }
    return {text,media,cls:window.shifts,overflow:document.documentElement.scrollWidth-innerWidth,broken:[...document.images].filter(i=>i.complete&&i.currentSrc&&!i.naturalWidth).map(i=>i.currentSrc)}
  })
  stats[path]??={}
  stats[path][width]={status:response.status(),...result}
  if(path==='/work/'||path==='/work/walkie/')await p.screenshot({path:'artifacts/placeholders-'+path.split('/').join('-')+width+'.jpg'})
  writeFileSync('artifacts/layout.json',JSON.stringify(stats))
 }
 await p.close()
}
}finally{await browser.close();writeFileSync('artifacts/media-errors.json',JSON.stringify(errors))}
console.log(Object.keys(stats).length,errors.slice(0,5))
if(errors.length)process.exitCode=1
