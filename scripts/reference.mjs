import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
mkdirSync('artifacts',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const root="https://adamperlis.com/"
const page=await browser.newPage({viewport:{width:1440,height:900}})
const capture=async name=>{await page.waitForTimeout(850);await page.screenshot({path:'artifacts/ref-'+name+'.jpg',quality:82})}
const measure=()=>page.evaluate(()=>[...document.querySelectorAll('h1,h2,canvas,button,section,main p,header,video')].filter(e=>e.offsetWidth).map(e=>{
 const {x,y,width,height}=e.getBoundingClientRect(),s=getComputedStyle(e)
 return [e.tagName+'.'+e.classList[0],e.innerText?.trim().slice(0,18),...[x,y,width,height].map(Math.round),s.fontFamily,s.fontSize,s.fontWeight,s.lineHeight,s.letterSpacing,s.color,s.backgroundColor,s.borderRadius,s.transitionDuration]
}))
await page.goto(root,{waitUntil:'domcontentloaded'})
await page.waitForTimeout(1800);await capture('intro')
console.log((await measure()).slice(0,8))
await page.keyboard.press('Enter')
await capture('run');await page.waitForTimeout(5100);await capture('home')
const report={desktop:await measure(),resources:[...new Set(await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>e.name.split('?')[0].split('.').at(-1).slice(0,12))))]}
await page.mouse.wheel(0,780);await page.waitForTimeout(500);await capture('work')
await page.setViewportSize({width:390,height:844});await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(850);await capture('mobile')
report.mobile=await measure()
await page.getByRole('button',{name:/menu/i}).first().click({timeout:2000}).catch(()=>{});await capture('menu')
const paths=new Set(['/'])
const scan=async p=>{for(const href of await p.locator('a[href]').evaluateAll(a=>a.map(el=>el.href))){if(href.startsWith(root)&&!href.includes('?')){const u=new URL(href);if(!u.pathname.includes('.'))paths.add(u.pathname)}}}
await scan(page)
const pages={}
for(const path of paths){
 if(path==='/'||paths.size>90)continue
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 await p.route('**/*',r=>['image','media','font'].includes(r.request().resourceType())?r.abort():r.continue())
 try{const res=await p.goto(root.slice(0,-1)+path,{waitUntil:'domcontentloaded',timeout:12000})
 pages[path]=[res.status(),await p.locator('h1,h2').allTextContents(),(await measurePage(p)).slice(0,3)];await scan(p)}catch{pages[path]='unavailable'}
 await p.close()
 writeFileSync('artifacts/reference.json',JSON.stringify({...report,pages},null,2))
}
async function measurePage(p){return p.locator('h1,h2').evaluateAll(a=>a.map(el=>getComputedStyle(el).fontSize))}
console.log(Object.keys(pages));await browser.close()
