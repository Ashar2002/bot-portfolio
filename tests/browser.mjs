import { chromium } from 'playwright'
import { writeFileSync, mkdirSync } from 'node:fs'
import { routes } from '../src/reference.ts'
import assert from 'node:assert/strict'

const baseURL='http://127.0.0.1:4321'
mkdirSync('artifacts',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const report={pages:{},sizes:{},errors:[],voice:[],interactions:[],requests:[]}
const save=()=>writeFileSync('artifacts/browser.json',JSON.stringify(report,null,2))
const pause=ms=>new Promise(r=>setTimeout(r,ms))
const viewports=[[1440,900],[1920,1080],[1280,720],[1024,768],[768,1024],[430,932],[390,844],[360,800]]
async function open(options={}){
  const page=await browser.newPage({baseURL,viewport:{width:1440,height:900},...options})
  page.setDefaultTimeout(8000)
  await page.route('**/*',route=>{
    if(route.request().url().startsWith(baseURL+'/'))return route.continue()
    report.requests.push(route.request().url().split('?')[0])
    return route.abort()
  })
  page.on('pageerror',err=>report.errors.push([page.url(),err.message.slice(0,150)]))
  page.on('console',msg=>{if(msg.type()==='error')report.errors.push([page.url(),msg.text().slice(0,190)])})
  page.on('response',r=>{
    if(r.status()>=400)report.errors.push([r.status(),r.url()])
    if(r.url().includes('/buddy/voice/')&&r.url().includes('.mp3'))report.voice.push(r.url().split('/').at(-1))
  })
  await page.addInitScript(()=>{
    window.metrics={lcp:0,cls:0,event:0,playing:0,peak:0,plays:0}
    const m=window.metrics, playing=new Set()
    for(const type of ['largest-contentful-paint','layout-shift','event']){
      new PerformanceObserver(list=>list.getEntries().forEach(e=>{
        if(type==='largest-contentful-paint')m.lcp=e.startTime
        if(type==='layout-shift'&&!e.hadRecentInput)m.cls+=e.value
        if(type==='event')m.event=Math.max(m.event,e.duration)
      })).observe({type,buffered:true,durationThreshold:16})
    }
    const play=HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play=function(){
      if(this.tagName==='AUDIO'&&!this.dataset.monitored){
        this.dataset.monitored='true'
        this.addEventListener('playing',()=>{playing.add(this);m.plays++;m.peak=Math.max(m.peak,playing.size)})
        for(const e of ['pause','ended','emptied'])this.addEventListener(e,()=>playing.delete(this))
      }
      return play.call(this)
    }
  })
  return page
}
const shot=(p,name)=>p.screenshot({path:'artifacts/'+name+'.jpg',quality:88,timeout:15000})
async function state(p){
  return p.evaluate(()=>{
    const b=document.querySelector('[data-buddy]')?.getBoundingClientRect()
    return {width:document.documentElement.scrollWidth,canvases:document.querySelectorAll('canvas').length,head:!!document.querySelector('[data-buddy-head] canvas'),guide:b&&[b.x,b.y,b.width,b.height].map(Math.round),mode:document.documentElement.className,metrics:window.metrics}
  })
}
async function check(name,fn){
  try{await fn();report.interactions.push(name)}catch(e){report.errors.push([name,e.message.slice(0,250)])}
  save()
}
try{
  const p=await open()
  await p.goto('/',{waitUntil:'domcontentloaded'})
  await pause(2500);await shot(p,'intro')
  await check('sound and run',async()=>{
    await p.locator('[data-sound-choice=on]').click()
    await p.keyboard.press('Enter')
    await pause(1250);await shot(p,'run')
    await pause(5000);await shot(p,'emergence')
    await p.waitForFunction(()=>!document.documentElement.classList.contains('lenis-stopped'),null,{timeout:25000})
    await pause(1200);await shot(p,'home')
    report.home=await state(p)
    assert.ok(report.home.head)
    assert.ok(report.home.metrics.plays>0)
  })
  await check('mute, unmute and change outfit',async()=>{
    const sound=p.locator('[data-buddy-sound]')
    await sound.click();await pause(180)
    assert.equal(await sound.getAttribute('aria-pressed'),'false')
    await sound.click()
    await p.locator('[data-buddy-toggle]').click()
    await pause(850)
  })
  await check('scroll, hover, carousel and reverse',async()=>{
    for(const n of [130,240,490,370]){await p.mouse.wheel(0,n);await pause(240)}
    const next=p.locator('[data-carousel-next]').first()
    await next.scrollIntoViewIfNeeded()
    await pause(1250)
    const title=p.locator('[data-carousel-title]').first()
    const before=await title.textContent()
    await next.hover();await next.click();await pause(950)
    assert.notEqual(await title.textContent(),before)
    await shot(p,'carousel')
    await p.mouse.wheel(0,3600);await pause(400)
    await p.mouse.wheel(0,-4900);await pause(1100)
  })
  report.afterScroll=await state(p)
  await check('menu, navigation and history',async()=>{
    const menu=p.locator('[data-menu-toggle]')
    await menu.click();await pause(900);await shot(p,'menu')
    await p.keyboard.press('Escape');await pause(700)
    assert.equal(await menu.getAttribute('aria-expanded'),'false')
    await menu.click();await p.locator('#site-menu a[href="/work/"]').click()
    await p.waitForURL('**/work/');await pause(700)
    await p.goBack();await p.goForward()
    assert.equal(p.url(),baseURL+'/work/')
  })
  await p.close()
  const mobile=await open({hasTouch:true,isMobile:true,viewport:{width:390,height:844}})
  await mobile.goto('/')
  await check('mobile off, skip, menu',async()=>{
    await mobile.waitForFunction(()=>document.documentElement.classList.contains('motion-ready'))
    await mobile.locator('[data-sound-choice=off]').tap()
    await mobile.locator('[data-skip]').tap()
    await pause(800)
    const skipLine=mobile.locator('[data-buddy-skip]')
    if(await skipLine.isVisible())await skipLine.tap()
    await mobile.waitForFunction(()=>!document.documentElement.classList.contains('lenis-stopped'),null,{timeout:25000})
    await pause(1600);await shot(mobile,'mobile')
    await mobile.locator('[data-menu-toggle]').tap()
    await pause(850);await shot(mobile,'mobile-menu')
    await mobile.locator('[data-menu-toggle]').tap()
    await pause(800)
    assert.equal(await mobile.evaluate(()=>localStorage.getItem('buddy-voice')),'0')
  })
  for(const [width,height] of viewports){
    await mobile.setViewportSize({width,height});await pause(500)
    report.sizes[width]=await state(mobile)
    if(report.sizes[width].width>width+1)report.errors.push(['overflow',width])
    await shot(mobile,'view-'+width)
  }
  save();await mobile.close()
  const q=await open({reducedMotion:'reduce',viewport:{width:1280,height:720}})
  for(const path of routes()){
    const url='/'+(path?path+'/':'')
    const r=await q.goto(url,{waitUntil:'domcontentloaded'})
    await q.evaluate(()=>window.scrollTo(0,document.body.scrollHeight/2))
    await pause(450)
    if(['playground','work','work/walkie'].includes(path))await shot(q,path.replace('/','-'))
    report.pages[url]={status:r.status(),...await state(q)}
    if(path==='contact')await check('local form',async()=>{
      await q.locator('form').evaluate(f=>f.requestSubmit())
      assert.match(await q.locator('[data-contact-status]').textContent(),/No message/)
    })
    save()
  }
  await q.close()
  const demo=await open()
  report.demos={}
  await demo.goto('/playground/')
  for(const src of await demo.locator('iframe').evaluateAll(frames=>frames.map(f=>f.getAttribute('src')))){
    const response=await demo.goto(src)
    await pause(750)
    report.demos[src]=response.status()
  }
  await demo.close()
  const basic=await open({javaScriptEnabled:false})
  await basic.goto('/');report.noScript=await basic.locator('h1').isVisible();await basic.close()
  const fallback=await open()
  await fallback.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.includes('webgl')?null:getContext.call(this,type,...args)
    }
  })
  await fallback.route('**/buddy/voice/*.mp3',route=>route.abort())
  const boundary=report.errors.length
  await fallback.goto('/');await pause(850)
  await check('fallback',async()=>{
    await fallback.locator('[data-skip]').click();await pause(1200)
    await fallback.waitForFunction(()=>!document.documentElement.classList.contains('lenis-stopped'),null,{timeout:25000})
    assert.ok(await fallback.locator('h1').isVisible())
    await fallback.locator('[data-menu-toggle]').click()
    await fallback.locator('#site-menu a[href="/work/"]').waitFor({state:'visible'})
  })
  const issues=report.errors.splice(boundary)
  report.fallbackDiagnostics=issues.filter(e=>/WebGL|ERR_FAILED/i.test(e[1]))
  report.errors.push(...issues.filter(e=>!report.fallbackDiagnostics.includes(e)))
  await fallback.close()
}finally{save();await browser.close()}
console.log(report.interactions,report.errors.slice(0,10),report.requests.length,report.home)
if(report.errors.length||report.requests.length||!report.noScript||report.interactions.length!==7)process.exitCode=1
