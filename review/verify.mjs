import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve,sep,extname} from 'node:path'
import {proposed,seo,themes,saveMedia} from './prepare.mjs'

saveMedia()
const root=resolve('dist'),widths=[390,1440]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[],report=[],layouts=[]
const read=p=>readFileSync(p,'utf8')
const html=read('dist/index.html')
assert(html.includes('data-buddy-head')&&html.includes('data-intro-window'))
assert(read('.local-public/index.html').includes('Ashar Rashid'))
const mediaType={'.woff2':'font/woff2','.ttf':'font/ttf','.webmanifest':'application/manifest+json','.js':'application/javascript','.css':'text/css','.html':'text/html'}
function localAssets(route){
 const url=new URL(route.request().url())
 const path=resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''))
 if(url.origin!=='http://review.test'||!path.startsWith(root+sep)||!existsSync(path)){
 errors.push(url.pathname);return route.abort()
 }
 return route.fulfill({path,contentType:mediaType[extname(path)]})
}
function reference(item,width){
 const mobile=width===390
 const metric=item.dimensions?.[mobile?0:1]?.split('/')
 if(+metric?.[1]>=24)return {w:+metric[1],size:parseFloat(metric[3]),line:parseFloat(metric[4]),originalLines:+metric[2],source:'inventory'}
 const terminal=item.kind==='terminal'
 const caption=item.kind==='dialogue'
 const narrow=item.field.includes('Carousel')||item.field.startsWith('Work ·')
 const w=terminal?(mobile?184:310):caption?(mobile?210:285):narrow?(mobile?210:285):(mobile?305:500)
 return {w,size:terminal?10:15,line:terminal?15:22.5,source:'estimated'}
}
try{
 const sandbox=await browser.newPage()
 for(const width of widths){
 const viewport={width,height:width===390?844:900}
 const page=await browser.newPage({viewport,reducedMotion:'reduce'})
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',localAssets)
 await sandbox.setViewportSize(viewport)
 const measured=new Map()
 for(const r of Object.keys(seo.pages)){
 const response=await page.goto('http://review.test'+r,{waitUntil:'domcontentloaded'})
 assert.equal(response.status(),200)
 const wanted=proposed.filter(t=>t.route===r&&!['metadata','link'].includes(t.kind))
 // Only observe the restored page. All candidate strings go into a separate blank tab.
 const info=await page.evaluate(async items=>{
 await document.fonts.ready
 const normal=s=>s.replace(/\s+/g,' ').trim()
 const nodes=new Map()
 const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
 let n
 while((n=walk.nextNode())){
 const el=n.parentElement
 if(!el||el.closest('script,style,noscript,svg')||!normal(n.data))continue
 const key=normal(n.data)
 if(!nodes.has(key))nodes.set(key,[])
 nodes.get(key).push(el)
 }
 const out={}
 for(const item of items){
 const matches=nodes.get(item.original)??[]
 const el=matches.find(e=>e.localName===item.element&&e.getBoundingClientRect().width>0)
 if(!el)continue
 const style=getComputedStyle(el)
 const block=style.display==='inline'?el.parentElement:el
 const b=getComputedStyle(block)
 const w=block.clientWidth-parseFloat(b.paddingLeft)-parseFloat(b.paddingRight)
 if(w<25||style.visibility==='hidden'||!parseFloat(style.lineHeight))continue
 out[item.id]={w:Math.floor(w),size:parseFloat(style.fontSize),line:parseFloat(style.lineHeight),family:style.fontFamily,weight:style.fontWeight,letterSpacing:style.letterSpacing,source:'browser'}
 }
 return {out,scroll:document.documentElement.scrollWidth,h1:document.querySelectorAll('h1').length}
 },wanted.map(({id,element,original})=>({id,element,original})))
 layouts.push([r,width,info.scroll])
 if(info.scroll>width+1)errors.push(r+' overflow '+width)
 for(const [id,v] of Object.entries(info.out))measured.set(id,v)
 }
 const candidates=proposed.map(t=>{
 const ref=reference(t,width), found=measured.get(t.id)
 let spec=found??ref
 if(t.kind==='terminal')spec=ref
 if(t.kind==='metadata')spec={source:'search estimate',w:width===390?340:560,size:t.field.endsWith('title')?20:14,line:t.field.endsWith('title')?25:20}
 if(t.kind==='link')spec={source:'URL'}
 if(found&&ref.originalLines&&Math.abs(ref.w-found.w)<4)spec.originalLines=ref.originalLines
 return {id:t.id,kind:t.kind,field:t.field,route:t.route,original:t.original,value:t.value,oldChars:t.length,chars:[...t.value].length,...spec}
 })
 const results=await sandbox.evaluate(items=>{
 const el=document.createElement('div')
 document.body.replaceChildren(el)
 return items.map(t=>{
 const {original,...rest}=t
 if(!t.w)return {...rest,result:'not rendered'}
 el.style.cssText='width:'+t.w+'px;font-family:'+(t.family??(t.kind==='terminal'?'monospace':'Arial, sans-serif'))+';font-size:'+t.size+'px;line-height:'+t.line+'px;letter-spacing:'+(t.letterSpacing??'-.21px')+';font-weight:'+(t.weight??400)
 const inspect=text=>{
 el.textContent=text
 const range=document.createRange()
 range.selectNodeContents(el)
 const rects=Array.from(range.getClientRects())
 return {lines:Math.round(el.getBoundingClientRect().height/t.line),px:Math.ceil(Math.max(0,...rects.map(r=>r.width)))}
 }
 const prev=inspect(original),next=inspect(t.value)
 const old=t.originalLines??prev.lines
 const result=next.px>t.w+1?'overflow':next.lines>old?'extra line':t.source==='estimated'?'check width':'within lines'
 return {...rest,old,lines:next.lines,px:next.px,result}
 })
 },candidates)
 report.push(...results)
 await page.close()
 }
}finally{await browser.close()}
const quote=v=>'"'+String(v??'').replaceAll('"','""')+'"'
const keys=['id','route','kind','field','oldChars','chars','source','w','old','px','lines','result','value']
const rows=report.map((t,i)=>[widths[Math.floor(i/proposed.length)],...keys.map(k=>quote(t[k]))].join(','))
writeFileSync('review/fit.csv','viewport,'+keys.join(',')+'\n'+rows.join('\n')+'\n')
const contrast={}
function luminance(hex){
 return hex.slice(1).match(/../g).reduce((sum,v,i)=>{
 const c=parseInt(v,16)/255
 return sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
 },0)
}
for(const [name,t] of Object.entries(themes)){
 contrast[name]={}
 for(const [fg,bg] of [['text','background'],['muted','surface'],['accent','surface'],['accentSecondary','surface'],['onAccent','accent']]){
 const [a,b]=[luminance(t[fg]),luminance(t[bg])].sort((a,b)=>b-a)
 const ratio=(a+.05)/(b+.05)
 assert(ratio>=4.5)
 contrast[name][fg+'/'+bg]=Number(ratio.toFixed(2))
 }
}
const count=(records,key)=>Object.fromEntries(Object.entries(Object.groupBy(records,x=>x[key])).map(([k,v])=>[k,v.length]))
const flags=report.filter(t=>['overflow','extra line'].includes(t.result))
const summary={measurements:count(report,'source'),results:count(report,'result'),items:count(proposed,'kind'),layoutChecks:layouts.length,errors,contrast,flags:flags.map(t=>[t.id,t.field,t.w,t.old,t.lines])}
writeFileSync('review/results.json',JSON.stringify(summary,null,2)+'\n')
console.log(summary.measurements,summary.results,errors.slice(0,5),summary.flags.slice(0,6))
assert.equal(errors.length,0)
