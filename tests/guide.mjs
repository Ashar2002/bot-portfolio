import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { guide,dialogue } from '../scripts/personal-copy.mjs'
import { routes } from '../src/reference.ts'
import { parse } from 'parse5'

const baseURL = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4322'
const manifest = await (await fetch(baseURL+'/guide/manifest.json')).json()
const intro = dialogue.N8445a119e745
const reading = [...guide.bio,guide.handoff].join(' ')
function validateVoice() {
  const lines = new Set([...Object.values(dialogue),...Object.values(guide.jobs),guide.documentAI])
  assert.deepEqual(new Set(Object.keys(manifest)),lines)
  for (const line of Object.values(guide.skills)) assert(lines.has(line))
  for (const route of routes()) {
    const html=readFileSync('.local-public/'+(route?route+'/':'')+'index.html','utf8')
    assert(html.includes('src="/_astro/ashar-buddy.js"'),route)
    function check(node) {
      for (const attr of node.attrs??[]) {
        if (attr.name==='data-guide-line' || (attr.name==='data-line' && node.attrs.some(a=>a.name==='data-buddy-say')))
          assert(lines.has(attr.value) || attr.value===guide.handoff,route+' '+attr.value)
      }
      node.childNodes?.forEach(check)
    }
    check(parse(html))
  }
  for (const [line,{src,ms,words}] of Object.entries(manifest)) {
    assert.doesNotMatch(line,/\bAdam\b|Perlis/i)
    assert.match(src,/^\/guide\/[0-9a-f]{16}\.wav$/)
    const wav=readFileSync('.local-public'+src)
    assert.equal(wav.toString('ascii',0,4),'RIFF')
    assert.equal(wav.readUInt32LE(24),24000)
    assert.equal(Math.round(wav.readUInt32LE(40)/48),ms)
    assert.equal(words.length,line.split(' ').length,line)
    assert.equal(words[0],0)
    assert(words.every((v,i)=>v<ms && (!i || v>words[i-1])),line)
  }
  console.log(lines.size,'verified recordings with word offsets')
}
if (process.argv.length===2 || process.argv.includes('--validate')) validateVoice()
const browser = await chromium.launch({ channel:'chrome',args:['--enable-unsafe-swiftshader'] })
const errors = []
async function pageFor(options={}) {
  const page = await browser.newPage({baseURL,viewport:{width:1440,height:900},...options})
  page.setDefaultTimeout(35000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{ if (r.status()>=400) errors.push(r.url()) })
  page.on('request',r=>{ if (r.url().includes('/buddy/voice/')) errors.push(r.url()) })
  await page.route('**/*',r=>r.request().url().startsWith(baseURL+'/') ? r.continue() : r.abort())
  // Observe real media playback, including preloaded blob URLs, without forcing play().
  await page.addInitScript(()=>{
    window.takes=[]
    window.readings=[]
    addEventListener('buddy-seated',()=>window.buddySeated=true)
    const files = new WeakMap()
    const sources = new Map()
    const blob = Response.prototype.blob
    Response.prototype.blob=async function(){
      const result=await blob.call(this)
      files.set(result,this.url)
      return result
    }
    const url = URL.createObjectURL
    URL.createObjectURL=function(file){
      const result=url.call(URL,file)
      if (files.has(file)) sources.set(result,files.get(file))
      return result
    }
    window.Audio=class extends Audio {
      constructor(...args) {
        super(...args)
        this.addEventListener('playing',()=>{
          const src=this.currentSrc.split('#')[0]
          window.takes.push({src:sources.get(src)??src,ms:Math.round(this.duration*1000)})
        })
      }
    }
    addEventListener('buddy-reads',e=>window.readings.push(e.detail.at))
  })
  return page
}

async function played(page,line,timeout=30000) {
  const take=manifest[line]
  assert.ok(take,'Missing clip for '+line)
  await page.waitForFunction(({src,ms})=>window.takes.some(t=>t.src.endsWith(src)&&Math.abs(ms-t.ms)<2),take,{timeout})
  console.log('Playing',line.slice(0,64))
}
async function waypoint(page,name) {
  if (new URL(page.url()).pathname==='/') {
    await page.waitForFunction(()=>window.buddySeated || document.querySelector('[data-buddy].is-docked'))
  }
  await page.evaluate(name=>{
    const seat=document.querySelector('[data-waypoint="'+name+'"]')
    const section=seat.closest('.pin-spacer')??seat
    window.scrollTo({top:scrollY+section.getBoundingClientRect().top+4,behavior:'instant'})
  },name)
}

let page
async function home() {
  page=await pageFor()
  await page.goto('/')
  await page.waitForSelector('html.motion-ready [data-run]')
  await page.click('[data-sound-choice=on]')
  await page.keyboard.press('Enter')
  await played(page,intro,50000)
  assert.equal(await page.locator('[data-buddy-stage]').textContent(),intro)
  await page.waitForSelector('html:not(.intro-on):not(.lenis-stopped)')
  await page.waitForTimeout(1600)
  await waypoint(page,'Fifteen years')
  await played(page,reading)
  await page.waitForFunction(()=>window.readings.length>0)
  const count=guide.bio.join(' ').split(' ').length
  assert.deepEqual(await page.evaluate(()=>window.readings.at(-1)),manifest[reading].words.slice(0,count))
  const card=page.locator('[data-bounce-card]')
  const caption=page.locator('[data-buddy-seat="Fifteen years"] [data-buddy-say]')
  await caption.locator('span.said').first().waitFor({state:'attached'})
  await page.waitForTimeout(900)
  assert.equal(await caption.textContent(),guide.handoff)
  await page.screenshot({path:'artifacts/guide-handoff.jpg'})
  assert.equal(await card.getAttribute('target'),'_blank')
  const url=await card.getAttribute('href')
  const response=await page.request.get(url)
  assert.equal(response.headers()['content-type'].split(';')[0],'application/pdf')
  assert.deepEqual(await response.body(),readFileSync('deployment-assets/guide/Ashar-Rashid-Resume.pdf'))
  const [popup]=await Promise.all([page.waitForEvent('popup'),card.click()])
  await popup.waitForURL(baseURL+url)
  await popup.close()
  console.log('Read-along and PDF passed')
  await page.close()
}
async function projects() {
    page=await pageFor()
    await page.goto('/work/')
    await page.waitForSelector('html.motion-ready')
    await page.keyboard.press('Shift')
    const project=page.locator('main a[href="/work/walkie/"]').first()
    await project.hover()
    await played(page,dialogue.N360e6f12e130)
    await page.locator('main a[href="/work/gaia/"]').first().click()
    await page.waitForURL('**/work/gaia/')
    await page.waitForSelector('html.motion-ready')
    await page.mouse.click(24,270)
    await played(page,dialogue.Nf89c94877ca5)
    await page.close()
}
async function experience() {
  page=await pageFor()
  await page.goto('/work/')
  await page.waitForSelector('html.motion-ready')
  await waypoint(page,'Selected clients')
  await page.waitForTimeout(1200)
  await page.keyboard.press('Shift')
  await page.mouse.click(20,270)
  const employer=page.locator('main figure[data-guide-line^="At WeUno"]:visible').first()
  await employer.hover({position:{x:120,y:100}})
  await played(page,guide.jobs.WeUno,11000)
  await page.close()
}
async function skills() {
  page=await pageFor()
  await page.goto('/')
  await page.waitForSelector('html.motion-ready [data-run]')
  await page.click('[data-sound-choice=on]')
  await page.click('[data-skip]')
  await page.waitForSelector('html:not(.intro-on):not(.lenis-stopped)')
  await page.waitForTimeout(900)
  await waypoint(page,'Select client work')
  await played(page,dialogue.Nc72861bc1a7b)
  await page.waitForTimeout(manifest[dialogue.Nc72861bc1a7b].ms+250)
  await page.screenshot({path:'artifacts/guide-skills.jpg'})
  await page.mouse.wheel(0,640)
  const skillLines=Object.values(guide.skills)
  await page.waitForFunction(sources=>window.takes.some(t=>sources.some(s=>t.src.endsWith(s))),
    skillLines.map(line=>manifest[line].src),{timeout:12000})
  await page.close()
  console.log('Skill dial reaction passed')
}

async function mobile() {
  page=await pageFor({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  await page.goto('/')
  await page.waitForSelector('html.motion-ready [data-run]')
  await page.tap('[data-sound-choice=off]')
  await page.tap('[data-skip]')
  await page.waitForSelector('html:not(.intro-on):not(.lenis-stopped)')
  await page.waitForTimeout(1000)
  await waypoint(page,'Fifteen years')
  const card=page.locator('[data-bounce-card]')
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-bounce-card]')).opacity>0.9)
  assert.deepEqual(await page.evaluate(()=>window.takes.filter(t=>t.src.includes('/guide/'))),[])
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  const bounds=await card.boundingBox()
  assert(bounds.x>=0 && bounds.x+bounds.width<=390)
  await page.screenshot({path:'artifacts/guide-mobile.jpg'})
  await page.close()
  console.log('Muted mobile résumé card passed')
}

try {
  if (process.argv.length===2 || process.argv.includes('--home')) await home()
  if (process.argv.length===2 || process.argv.includes('--projects')) await projects()
  if (process.argv.length===2 || process.argv.includes('--experience')) await experience()
  if (process.argv.length===2 || process.argv.includes('--skills')) await skills()
  if (process.argv.length===2 || process.argv.includes('--mobile')) await mobile()
  assert.deepEqual(errors,[])
} catch (e) {
  if(page && !page.isClosed()) {
    console.log(errors,await page.evaluate(()=>({scrollY,takes:window.takes.slice(-7),captions:[...document.querySelectorAll('.buddy-say.is-on')].map(el=>el.textContent)})))
    await page.screenshot({path:'artifacts/guide-error.jpg'})
  }
  throw e
} finally {
  await browser.close()
}
