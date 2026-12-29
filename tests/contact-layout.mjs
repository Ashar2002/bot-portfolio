import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
for(const original of [true,false]){
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 if(original)await page.route('**/*',r=>r.request().resourceType()==='image'&&r.request().url().startsWith('http://127.0.0.1:4321/')?r.fulfill({path:'snapshot'+new URL(r.request().url()).pathname}):r.continue())
 await page.addInitScript(()=>{
  window.deltas=[]
  new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.deltas.push([e.value,...e.sources.map(s=>s.node?.nodeName)])}).observe({type:'layout-shift',buffered:true})
 })
 await page.goto('http://127.0.0.1:4321/contact/')
 await page.waitForTimeout(1200)
 console.log(original,await page.evaluate(()=>window.deltas))
 await page.close()
}
await browser.close()
