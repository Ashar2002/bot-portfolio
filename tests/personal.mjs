import {chromium} from 'playwright'
import {readFileSync, readdirSync,writeFileSync} from 'node:fs'
import {routes} from '../src/reference.ts'
import assert from 'node:assert/strict'
const files=readdirSync('dist',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&!f.name.endsWith('.html'))
for(const f of files){
 const source=f.parentPath+'/'+f.name
 assert(readFileSync(source).equals(readFileSync(source.replace(/^dist/,'.local-public'))),source)
}
for(const route of routes()){
 const path=(route?route+'/':'')+'index.html'
 const tags=dir=>Array.from(readFileSync(dir+'/'+path,'utf8').matchAll(/<(?:section|main|article|header|footer|figure|canvas|video|iframe)\b/g),m=>m[0])
 assert.deepEqual(tags('dist'),tags('.local-public'),route)
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const results={matchingFiles:files.length,pages:0,errors:[],themes:[],titles:[]}
const baseURL='http://127.0.0.1:4322'
async function open(options={}){
 const p=await browser.newPage({baseURL,...options})
 p.setDefaultTimeout(8000)
 p.on('pageerror',e=>results.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')results.errors.push(m.text().slice(0,130))})
 p.on('response',r=>{if(r.status()>=400)results.errors.push(r.url())})
 return p
}
async function shot(page,name,ms=700){
 await page.waitForTimeout(ms)
 await page.screenshot({path:'artifacts/ashar-'+name+'.jpg',quality:88})
}
try{
 const p=await open({viewport:{width:1440,height:900}})
 await p.goto('/')
 await p.waitForSelector('html.motion-ready [data-run]')
 await shot(p,'intro',1400)
 await p.click('[data-sound-choice=off]')
 await p.click('[data-skip]')
 await p.waitForSelector('html:not(.intro-on):not(.lenis-stopped)',{timeout:25000})
 await shot(p,'home',1500)
 assert(await p.locator('[data-buddy-head] canvas').count())
 await p.click('[data-menu-toggle]')
 await shot(p,'menu',900)
 const toggle=p.locator('[data-local-theme]')
 for(let i=0;i<4;i++){
 await toggle.click()
 await p.waitForTimeout(450)
 results.themes.push(await p.getAttribute('html','data-palette'))
 if(!i)await shot(p,'theme-menu')
 }
 assert.deepEqual(results.themes,['graphite-sapphire','midnight-ice','charcoal-emerald',null])
 await toggle.click()
 await p.keyboard.press('Escape')
 await shot(p,'graphite',1300)
 const next=p.locator('[data-carousel-next]').first()
 await next.scrollIntoViewIfNeeded()
 await p.waitForTimeout(3200)
 const title=p.locator('[data-carousel-title]').first()
 results.titles.push(await title.textContent())
 await next.hover();await next.click()
 await p.waitForFunction(old=>document.querySelector('[data-carousel-title]').textContent!==old,results.titles[0],{timeout:6000}).catch(()=>{})
 results.titles.push(await title.textContent())
 await shot(p,'carousel')
 if(results.titles[0]===results.titles[1])results.errors.push('carousel did not advance')
 await p.click('[data-menu-toggle]')
 await p.click('#site-menu a[href="/work/"]')
 await p.waitForURL('**/work/')
 await shot(p,'work',1400)
 assert.equal(await p.getAttribute('html','data-palette'),'graphite-sapphire')
 await p.close()
 for(const width of [390,1440]){
 const q=await open({viewport:{width,height:width===390?844:900},reducedMotion:'reduce'})
 for(const route of routes()){
 const path='/'+(route?route+'/':'')
 const response=await q.goto(path,{waitUntil:'domcontentloaded'})
 assert.equal(response.status(),200)
 await q.evaluate(()=>document.fonts.ready)
 await q.waitForTimeout(180)
 if(await q.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))results.errors.push([route,width,'overflow'])
 if(['','work/walkie','contact','about','work'].includes(route))await shot(q,(route||'home').replace('/','-')+width,280)
 results.pages++
 }
 await q.close()
 }
 assert.deepEqual(results.errors,[])
}finally{
 console.log(results)
 writeFileSync('artifacts/ashar-results.json',JSON.stringify(results,null,2))
 await browser.close()
}
