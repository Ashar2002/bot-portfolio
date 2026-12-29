import {parse} from 'parse5'
import {parse as js} from 'acorn'
import {readFileSync,writeFileSync,readdirSync,statSync,existsSync} from 'node:fs'
import {id} from './placeholders.mjs'
const read=f=>readFileSync(f,'utf8'),json=f=>JSON.parse(read(f))
const assets=json('artifacts/assets.json'), layout=json('artifacts/layout.json')
const clips=json('snapshot/buddy/voice/manifest.json')
const files=readdirSync('snapshot',{recursive:true}).map(f=>f.replaceAll('\\','/')).sort()
const buddy=files.find(f=>f.startsWith('_astro/Buddy.'))
const norm=s=>s.trim().replace(/\s+/g,' ')
const counts=s=>[s.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length||0,[...s].length]
const esc=s=>String(s??'').replace(/[&<>|\x60\\*_[~]/g,c=>'&#'+c.charCodeAt(0)+';').replaceAll('\n','<br>')
const row=(...a)=>'| '+a.map(esc).join(' | ')+' |'
const table=s=>[row(...s.split('|')),row(...s.split('|').map(()=>'---'))]
const pages=[],uses={},reuse=new Map(),vectors=[],miss=new Set(),ids=new Set()
const text=n=>n.nodeName==='#text'?n.value:n.nodeName==='br'?'\n':(n.childNodes||[]).map(text).join('')
function group(path,file,title=''){
 const p={path,file,title,items:[],sections:new Set(),links:new Set(),components:new Set(),narr:[]}
 pages.push(p)
 return p
}
function add(p,s,t,value,l,d=false,m=''){
 if(value==null||!String(value).trim())return
 const v=String(value).trim(),a=norm(v),key='T'+id([p.file,l,t].join('|'))
 if(ids.has(key))throw Error('duplicate '+key+' '+p.file+' '+l+' '+t)
 ids.add(key)
 if(!reuse.has(a))reuse.set(a,new Set())
 reuse.get(a).add(p.path)
 const media=[]
 for(const hit of v.matchAll(/(?:^|[\s"'\x60(=:])((?:https:\/\/adamperlis\.com)?[\w/._%+-]+\.(?:mp4|webp|svg|png|ico|jpg))\b/gi)){
   const k=new URL(hit[1],'https://adamperlis.com'+p.path).pathname.slice(1)
   if(assets[k]){
    media.push(assets[k].slot)
    ;(uses[k]??=new Set()).add([p.path,s,m].filter(Boolean).join(' · '))
   }else if(hit[1].startsWith('/'))miss.add(hit[1])
 }
 const [w,c]=counts(v)
 const risk=/meta|schema|href|src|poster|canonical|\.url|alt$|aria-|manifest/i.test(t)?'L':/^h\d|button|^a$|label|title|cmd|count|data-|say|dialog|script|caption|hero|terminal|intro|menu|carousel|quote/i.test(t+s+m)?'H':'M'
 const band=n=>risk==='L'?'verify':Math.max(1,Math.floor(n*.8))+'–'+Math.ceil(n*(risk==='H'?1:1.1))
 const metric=x=>layout[p.path]?.[x]?.text[a]?.join('/')||''
 const flags=[/adam|perlis|buddy|@|©|career|worked|award|client|years|founder|director|team|testimonial|leadership|consult|linkedin|github|head of|\d[%+]/i.test(a)?'identity':'',
 /walkie|gaia|b150|camcorder|openats|clicker|titan|transistor|zine|tributary|academy|google|verizon|akqa|microsoft|amazon|time inc|airbnb|basic\/dept/i.test(a)?'brand':'',
 /https?:|mailto:|tel:/i.test(v)?'external':'',m].filter(Boolean).join(' ')
 p.sections.add(s)
 p.items.push({key,s,t,v,a,flags,line:row(key,s,t,v,w,c,band(w)+' / '+band(c),risk,metric(1440),metric(390),l,d?'data':'literal',flags,media.join(' '))})
}
function flat(p,s,t,v,l){
 if(v&&typeof v==='object')for(const [k,x] of Object.entries(v))flat(p,s,t+'.'+k,x,l)
 else add(p,s,t,v,l,true)
}
function script(p,src,line,index){
 let ast
 try{ast=js(src,{ecmaVersion:'latest',sourceType:'module',locations:true})}catch{return}
 function visit(n){
  if(!n||typeof n!=='object')return
  if(n.type==='Literal'||n.type==='TemplateElement'){
   const v=n.type==='Literal'?n.value:n.value.cooked
   if(typeof v==='string'&&v.length<4500&&/https?:|mailto:|\.mp4|\.webp|\.png|\.svg|\.jpg|[a-zA-Z]{2} [a-zA-Z]{2}|^[A-Z][a-z]{2,}$|^npx |[!?…]$/u.test(v)&&!/^([.#{}]|uniform |precision |varying )/.test(v))
    add(p,'Conditional UI','script candidate',v,(line+n.loc.start.line-1)+':'+(1+n.loc.start.column)+'@'+index,true)
   return
  }
  for(const [k,v] of Object.entries(n))if(k!=='loc'&&typeof v==='object')visit(v)
 }
 visit(ast)
}
function scan(file){
 const path='/'+file.replace(/index\.html$/,''),p=group(path,file)
 let seq=0
 function walk(n,s,parent,m){
   const t=n.tagName,l=n.sourceCodeLocation
   if(n.nodeName==='#text'){
    if(l)add(p,s,parent,n.value,l.startLine+':'+l.startCol,false,m)
    return
   }
   const at=Object.fromEntries((n.attrs||[]).map(x=>[x.name,x.value]))
   if(t==='style')return
   const loc=l?l.startLine+':'+l.startCol:'generated'
   if(t==='title'&&!p.title)p.title=text(n)
   if(t==='script'){
    if(at.src)p.components.add(at.src.split('/').at(-1))
    else if(at.type==='application/ld+json')flat(p,'SEO','schema',JSON.parse(text(n)),loc)
    else if(!/analyticsOff|modelContext/.test(text(n)))script(p,text(n),l.startTag.endLine,loc)
    return
   }
   if(t==='svg')vectors.push(row('V'+id(file+loc),path,s,file+':'+loc,at.viewBox??at.viewbox,at.width,at.height,at['aria-label']||text(n).trim()||'Decorative / control','Review mark, retain functional paths',''))
   if(t==='video')m=['video',...['autoplay','loop','muted','playsinline','controls'].filter(k=>k in at),at.preload,at.poster].filter(Boolean).join(' ')
   if('data-buddy-seat' in at)m='seat '+at['data-buddy-seat']
   if('data-intro-term' in at)m='terminal'
   if('data-intro' in at)m='sound / skip'
   if('hidden' in at||at['aria-hidden']==='true')m+=' hidden'
   if('data-waypoint' in at||['header','footer','section','article','nav','head','dialog'].includes(t)||at.id==='site-menu'||'data-intro' in at){
     const heading=n.childNodes?.find(x=>/^h[1-6]$/.test(x.tagName))
     s=++seq+' '+(at['data-waypoint']||at['aria-label']||at.id||(heading&&norm(text(heading)).slice(0,55))||t)
     p.sections.add(s)
   }
   if(at.href?.startsWith('/'))p.links.add(at.href)
   for(const [k,v] of Object.entries(at)){
    if(!v||!(/^(aria-label|aria-description|alt|title|role|placeholder|value|href|src|srcset|poster|content|download|data-(?!astro-)\S+)$/.test(k)||k==='style'&&v.includes('url(')))continue
    const pos=l?.attrs?.[k],start=pos?pos.startLine+':'+pos.startCol:loc
    const label=t+'.'+(at.property||at.name||at.rel||'')+'.'+k
    if(/^[{[]/.test(v)&&k.startsWith('data-')){
     try{flat(p,s,label,JSON.parse(v),start);continue}catch(e){if(!(e instanceof SyntaxError))throw e}
    }
    add(p,s,label,v,start,k.startsWith('data-'),m)
   }
   if('data-buddy-say' in at||t==='pre'||t==='code'){
     add(p,s,'data-buddy-say' in at?'caption':t,text(n),loc,false,m);return
   }
   if(t==='br')add(p,s,'manual break','↵',loc)
   for(const c of n.childNodes||[])walk(c,s,t,m)
   if(n.content)walk(n.content,s,t,m)
 }
 walk(parse(read('snapshot/'+file),{sourceCodeLocationInfo:true}),'Document','root','')
}
for(const f of files.filter(f=>f.endsWith('.html')))scan(f)
const htmlPages=[...pages]
for(const file of files.filter(f=>/^_astro\/(?:Buddy|Layout|index|Logo|Glass|sections|start|prompt|intro-geometry)|^playground\/(?:companion-bot\/[^/]+|zine-hero)\.js/.test(f)&&f.endsWith('.js'))){
 script(group('/runtime/'+file,file,'Runtime strings'),read('snapshot/'+file),1,0)
}
script(group('/runtime/local','../public/local.js','Local controls'),read('public/local.js'),1,0)
flat(group('/site.webmanifest','site.webmanifest','App metadata'),'Manifest','manifest',json('snapshot/site.webmanifest'),'1')
const source=read('snapshot/'+buddy)
const narration=[]
const marks={te:'Case study seat',re:'Intro greeting',ie:'Intro ribbon',oe:'Carousel selection',se:'Contact investing',ce:'Carousel default',le:'Reel cue disabled',ue:'Return or interruption',de:'Idle reminder',fe:'Menu',pe:'Wake',me:'Outfit tap'}
for(const [v,clip] of Object.entries(clips)){
 const key='N'+id(clip.src)
 let i=source.indexOf(v)
 const joined=i<0&&v.length>100
 if(joined)i=source.indexOf('His words.')
 const before=source.slice(0,i),obj=source.slice(before.lastIndexOf('{'),source.indexOf('}',i))
 const symbol=Object.keys(marks).filter(k=>before.includes(','+k+'=')).sort((a,b)=>before.lastIndexOf(','+b+'=')-before.lastIndexOf(','+a+'='))[0]
 let route=[...before.matchAll(/"(\/[^"]*)":\[/g)].at(-1)?.[1]||'/'
 let trigger=marks[symbol]||'Seat enter',seat=obj.match(/waypoint:\x60([^\x60]*)/)?.[1]||'active'
 let expr=obj.match(/look:\x60(\w+)/)?.[1]||'default'
 if(i<0){route='/';trigger='Dial logo change';seat='Select client work';expr='default';i=source.indexOf('ae=e=>')}
 else if(symbol==='te')route='/work/*/'
 else if(symbol==='se')route='/contact/'
 else if(['ue','de','fe','pe','me'].includes(symbol))route='shared'
 else if(symbol)route='/'
 if(symbol==='oe'&&trigger.startsWith('Carousel'))seat=[...before.matchAll(/(?:,|\{)"?([\w ]+)"?:\[\{say:/g)].at(-1)?.[1]||'carousel'
 if(trigger==='Reel cue disabled')trigger+=' '+obj.match(/at:([\d.]+)/)?.[1]+'s'
 if(before.endsWith('touch:\x60'))trigger+=' touch'
 const affected=htmlPages.filter(p=>!p.path.endsWith('.html')&&(p.path===route||route==='shared'||route==='/work/*/'&&/^\/work\/.+\/$/.test(p.path)))
 for(const p of affected)p.narr.push(key)
 const [w,c]=counts(v)
 narration.push(row(key,route,seat,trigger,expr,obj.match(/bit:\x60(\w+)/)?.[1]||'word impulse',v,w,c,clip.src,clip.ms,clip.words?.join(' ')||'linear',1+source.slice(0,i).split('\n').slice(1).length+':'+(i-source.lastIndexOf('\n',i)),/Adam|Buddy|he |his |client|app|team|store|project|chrome|company|award|design|built|voice|years|#|\d|!$/i.test(v)?'review identity / claim':'review character',w+' / '+c,''))
}
const totals={routes:htmlPages.length,text:ids.size,script:pages.flatMap(p=>p.items).filter(x=>x.t==='script candidate').length,images:Object.values(assets).filter(a=>!a.duration).length,inline:vectors.length,videos:Object.values(assets).filter(a=>a.duration).length,clips:narration.length,slots:Object.values(assets).filter(a=>a.placeholder).length,files:new Set(Object.values(assets).map(a=>a.placeholder).filter(Boolean)).size}
const out=['# Portfolio content inventory','',read('scripts/blueprint.md'),'',...table('Scope|Count'),...Object.entries(totals).map(e=>row(...e)),'','## Route index','',...table('Route|Original title|Purpose|Source under snapshot|Rows|Narration|Desktop / mobile CLS')]
for(const p of htmlPages){
 const purpose=p.path.endsWith('html')?'Standalone experiment':p.path==='/'?'Portfolio introduction and work tour':/^\/work\/.+/.test(p.path)?'Project case study':p.path==='/work/'?'Project index':p.path.includes('how-i')?'Technical walkthrough':p.path.split('/')[1].replaceAll('-',' ')
 out.push(row(p.path,p.title,purpose,p.file,p.items.length,p.narr.length,[1440,390].map(w=>layout[p.path][w].cls.toFixed(3)).join(' / ')))
}
const prior=existsSync('docs/portfolio-content-inventory.md')?read('docs/portfolio-content-inventory.md'):''
const edits=new Map()
for(const line of prior.split('\n')){
 const key=line.match(/^\| ([TANV][a-f0-9]{12}) \|/)?.[1]
 if(key&&line.split('|').at(-2)?.trim())edits.set(key,line.split('|').at(-2).trim())
}
for(const p of pages){
 out.push('','## '+esc(p.path)+' · '+esc(p.title),'','Source — '+esc('snapshot/'+p.file),'','Order — '+esc([...p.sections].join(' → ')))
 if(p.components.size)out.push('','Page modules — '+esc([...p.components].join(', ')))
 if(p.links.size)out.push('','Local dependencies — '+esc([...p.links].join(', ')))
 if(p.narr.length)out.push('','Guide — '+p.narr.join(', '))
 out.push('',...table('ID|Section|Element|Existing|W|C|Target W / C|Risk|Desktop|Mobile|Line:column|Origin|Audit|Assets|Pages using value|Replacement'))
 for(const x of p.items)out.push(x.line+' '+reuse.get(x.a).size+' |  |')
}
out.push('','## Brand and external link cross-reference','','All original content is unapproved. This keyword index supplements the complete rows above. Review every case study, testimonial, logo and statement even without a keyword match. Keep software notices and legitimate source credits.','',...table('Page or module|Identity, brand or external candidates'))
for(const p of pages)out.push(row(p.path,p.items.filter(x=>/identity|brand|external/.test(x.flags)).map(x=>x.key).join(' ')))
out.push('','## Narration ledger','','Source — snapshot/'+buddy+' and snapshot/buddy/voice/manifest.json. Timing units are milliseconds.','',...table('ID|Page|Anchor|Trigger|Look|Motion|Existing dialogue|W|C|MP3|Duration|Word offsets|Bundle line:column|Audit|Target W / C|Replacement'),...narration)
const gcd=(a,b)=>b?gcd(b,a%b):a
for(const video of [false,true]){
 out.push('',video?'## Video ledger':'## Image ledger','',...table('ID|Original path under snapshot|Usage and context|Class|Format|Pixels|Ratio|Bytes|Alpha|Duration|Desktop|Mobile|Placeholder|Requirement|Replacement'))
 for(const [file,a] of Object.entries(assets)){
  if(Boolean(a.duration)!==video)continue
  const dimensions=width=>[...new Set(Object.values(layout).map(l=>l[width]?.media['/'+file]?.join('/')).filter(Boolean))].join(', ')
  const g=gcd(a.w,a.h)
  const category=a.kind==='Rendering'?(file.startsWith('brand')||/bot|heat/.test(file)?3:2):a.kind==='Logo'?5:1
  out.push(row(a.slot,file,[...(uses[file]||[])].join(' • ')||(/playground/.test(file)?'Playground runtime':file.startsWith('brand')?'Shader / fallback':'Indirect or unassigned'),category+' '+a.kind,file.split('.').at(-1),a.w+'×'+a.h,a.w/g+':'+a.h/g,statSync('snapshot/'+file).size,a.alpha??'—',a.duration,dimensions(1440),dimensions(390),a.placeholder||a.final||'preserved',category===2||category===3?'Protect rendering / review rights':video?'Replace silent H.264 + poster':'Replace with approved '+a.kind.toLowerCase()+' at source ratio',''))
 }
}
out.push('','## Inline vector instances','',...table('ID|Page|Section|Source|ViewBox|Width|Height|Label|Review|Replacement'),...vectors,'','## References without a local media file','',...[...miss].map(x=>'- '+esc(x)))
const result=out.map(line=>{const k=line.match(/^\| ([TANV][a-f0-9]{12}) \|/)?.[1];return edits.has(k)?line.replace(/\|\s*\|$/,'| '+edits.get(k)+' |'):line}).join('\n')
writeFileSync('docs/portfolio-content-inventory.md',result+'\n')
console.log(totals,'unassigned',Object.keys(assets).filter(k=>!uses[k]).length,'missing',miss.size)
