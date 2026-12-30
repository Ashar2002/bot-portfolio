import {cpSync,readFileSync,writeFileSync,existsSync,mkdirSync,lstatSync} from 'node:fs'
import {parse,serialize} from 'parse5'
import {routes} from '../src/reference.ts'
import {guidePage,writeGuide} from './guide.mjs'
import {data,cases,home,work,serviceCopy,about,contact,jobLine,command} from './personal-copy.mjs'

const base='dist/',out='.local-public/'
const {profile,themes,experience}=data
if(!existsSync(base+'buddy/voice/manifest.json'))throw Error('Build the restored preview first.')
if(existsSync(out)&&lstatSync(out).isSymbolicLink())throw Error('Expected an independent preview directory.')
mkdirSync(out,{recursive:true})
const source=readFileSync(base+'index.html','utf8')
if(!source.includes('data-intro-window')||!source.includes('data-buddy-head'))throw Error('Unexpected baseline')
const attr=(n,key)=>n?.attrs?.find(a=>a.name===key)?.value
function put(n,key,value){
 const a=n.attrs.find(a=>a.name===key)
 if(a)a.value=value
 else n.attrs.push({name:key,value})
}
function ancestor(n,tag){while(n&&n.tagName!==tag)n=n.parentNode;return n}
function visit(n,fn){if(fn(n)!==false)n.childNodes?.forEach(c=>visit(c,fn))}
const clean=t=>t.replace(/; do not (imply|claim).+$/,'.').replace('The reviewed code includes','The application includes')
function caseCopy(project,nodes,set,sequence,routeLink){
 if(!nodes[36].value.includes('/ 11'))throw Error('Unexpected project template '+project.name)
 sequence(37,[project.label,project.name+'.',project.shortDescription])
 const fields={'Role':['Focus',project.chapters[0]?.title??'Pending'],'Built on':['Tools',project.stack.slice(0,2).join(', ')||'Pending'],
 Platform:['Type',project.short],Status:['Status',project.label],Recognition:['Scope',project.chapters[1]?.title],Stack:['Stack',project.stack.join(', ')||'Pending']}
 const chapters=[['Overview',clean(project.solution)],['The problem',project.problem],...project.chapters.map(c=>[c.title,clean(c.body)]),
 ['Technology',project.stack.join(' · ')||'Pending'],['Engineering approach',data.sections['home.engineering'].text[0]],
 ['Media','Screenshots and walkthroughs are pending review.'],['Project status',project.label]]
 let section=-1,paragraph=0,linkIndex=0,figure=0
 const seen=new Set()
 for(let i=40;i<nodes.length;i++){
 const n=nodes[i]
 if(!ancestor(n,'article'))continue
 const parent=n.parentNode,nav=ancestor(n,'nav')
 if(nav){
 const a=ancestor(n,'a'),target=cases.get(attr(a,'href'))
 if(target&&parent.tagName==='p')n.value=target.short
 if(target&&n.value.trim().length===2)n.value=target.short.slice(0,2)
 continue
 }
 if(parent.tagName==='dt'){
 const pair=fields[n.value.trim()]??['Case study',project.label];sequence(i,pair);continue
 }
 if(ancestor(n,'dd')){if(ancestor(n,'a'))routeLink(i,'/work/');continue}
 if(ancestor(n,'header')){
 const path=linkIndex++?'/contact/':'/work/'
 set({[i]:path==='/work/'?'All work ↗':'Contact ↗'});routeLink(i,path);continue
 }
 if(ancestor(n,'figcaption')){
 if(!/^\d+ \/ \d+/.test(n.value.trim()))n.value=project.short+' · '+(['Preview','Workflow','Detail'][figure++%3])+' pending'
 continue
 }
 if(parent.tagName==='h2'){
 section++;paragraph=0
 n.value=chapters[section]?.[0]??'Further details'
 continue
 }
 const block=ancestor(n,'li')??ancestor(n,'p')??parent
 if(seen.has(block)){n.value='';continue}
 seen.add(block)
 if(ancestor(n,'a'))routeLink(i,'/work/')
 if(paragraph++===0)n.value=chapters[section]?.[1]??'Additional details pending review.'
 else if(block.tagName==='li')n.value=project.stack[paragraph-2]??''
 else n.value=''
 }
}
function convert(route,html){
 const doc=parse(html),nodes=[],elements=[]
 visit(doc,n=>{
 if(n.tagName)elements.push(n)
 if(['script','style','svg','noscript','head'].includes(n.tagName))return false
 if(n.nodeName==='#text'&&n.value.trim())nodes.push(n)
 })
 const set=values=>{for(const [i,value] of Object.entries(values)){
 if(!nodes[i]||value==null||ancestor(nodes[i],'canvas'))throw Error('Invalid text slot '+route+' '+i)
 nodes[i].value=String(value)
 }}
 const sequence=(i,arr)=>arr.forEach((v,k)=>set({[i+k]:v}))
 const attribute=(i,k,v)=>put(nodes[i].parentNode,k,v)
 const anchor=i=>ancestor(nodes[i],'a')
 const link=i=>attr(anchor(i),'href')
 const routeLink=(i,path)=>{
 const a=anchor(i)
 if(!a)return
 put(a,'href',path)
 if(path.startsWith('/'))a.attrs=a.attrs.filter(a=>a.name!=='target')
 }
 const project=cases.get(route)
 const active=['/','/work/','/about/','/services/','/contact/'].includes(route)||project
 const menu=nodes.findIndex(n=>n.value==='LinkedIn ↗')
 if(menu<0)throw Error('Missing menu '+route)
 const themeButton=anchor(menu+1)
 put(themeButton,'data-local-theme','')
 routeLink(menu+1,'#theme')
 set({[menu+1]:'Theme · Original ↻'})
 if(active){
 for(const n of nodes){
 if(ancestor(n,'footer')||n.value.includes('© 2026'))n.value=n.value.replaceAll('Adam Perlis',profile.name)
 if(n.value.trim()==='npx start @adamperlis')n.value=' '+command
 if(n.value==="Let's build your app."||n.value.startsWith('Want something'))n.value=contact.title
 if(n.value.startsWith('Consulting, design')||n.value.startsWith('I help founders'))n.value=profile.availability
 if(n.value==='How I built Gaia')n.value='Gaia reference'
 if(n.value.startsWith('How I build with Claude'))n.value='Process reference'
 if(n.value==='How I built this')n.value='Site reference'
 }
 sequence(menu+2,['Projects ↗','Skills ↗','Experience ↗'])
 ;['/work/#work','/about/#speaking','/about/#about'].forEach((url,i)=>routeLink(menu+2+i,url))
 for(const el of elements){
 if(attr(el,'href')?.includes('linkedin.com'))put(el,'href',profile.linkedin)
 if(attr(el,'href')==='https://github.com/adamperlis')put(el,'href',profile.github || 'https://github.com/Ashar2002')
 if(attr(el,'data-cmd'))put(el,'data-cmd',command)
 for(const key of ['aria-label','title','alt']){
 const v=attr(el,key)
 if(v)put(el,key,v.replaceAll('Adam Perlis',profile.name).replaceAll('adamperlis.com','local portfolio'))
 }
 if(attr(el,'data-items')){
 const items=JSON.parse(attr(el,'data-items'))
 items.forEach((item,i)=>{
 if(item.quote){
 const j=experience[i]
 Object.assign(item,{title:j.company,role:jobLine(j),quote:j.summary})
 }else{
 const c=cases.get(item.href)
 Object.assign(item,{title:c.short,summary:c.shortDescription,platform:c.stack.slice(0,2).join(' · '),status:c.label==='In development'?'building':'draft'})
 }
 })
 put(el,'data-items',JSON.stringify(items))
 }
 }
 if(route==='/'){
 if(nodes.length!==337)throw Error('Home structure changed')
 home(set,sequence,attribute)
 routeLink(78,'/work/');routeLink(258,'/contact/')
 }else if(route==='/work/'){
 if(nodes.length!==158)throw Error('Work structure changed')
 work(set,sequence,link);routeLink(128,'/contact/')
 }else if(route==='/about/'){
 if(nodes.length!==393)throw Error('About structure changed')
 about(set,sequence,routeLink)
 }else if(route==='/services/')serviceCopy(set,sequence)
 else if(route==='/contact/'){
 set({37:contact.title,38:profile.availability,41:profile.location,44:'Product engineering',46:'Remote role',52:'Local preview only. Messages are not sent. '})
 }else if(project)caseCopy(project,nodes,set,sequence,routeLink)
 const title=project?project.name+' — '+profile.name:data.pages[route]?.title??'Services — '+profile.name
 const desc=project?.shortDescription??data.pages[route]?.description??profile.subheadline
 visit(doc,n=>{
 if(n.tagName==='title'&&n.parentNode.tagName==='head')n.childNodes[0].value=title
 if(n.tagName==='script'&&attr(n,'type')==='application/ld+json')n.childNodes[0].value='{}'
 if(n.tagName!=='meta')return
 const key=attr(n,'name')??attr(n,'property')
 if(key?.includes('description'))put(n,'content',desc)
 if(key?.includes('title'))put(n,'content',title)
 if(attr(n,'content')?.match(/adamperlis|Adam Perlis/i))put(n,'content','')
 })
 }
 guidePage(route,elements,attr,put)
 return serialize(doc).replace('</head>','<link rel="stylesheet" href="/colors.css"><script src="/colors.js"></script></head>')
}
const pages=new Map()
for(const path of routes()){
 const key=path?path+'/index.html':'index.html'
 pages.set(key,convert(path?'/'+path+'/':'/',readFileSync(base+key,'utf8')))
}
cpSync(base,out,{recursive:true,filter:path=>!pages.has(path.replaceAll('\\','/').replace(/^dist\//,''))})
writeGuide(out)
for(const [key,html] of pages)writeFileSync(out+key,html)
const commit=process.env.VERCEL_GIT_COMMIT_SHA
if(process.argv.includes('--deploy') && /^[0-9a-f]{40}$/.test(commit??'')){
 writeFileSync(out+'version.json',JSON.stringify({commit})+'\n')
}
const colors=themes.options.map(t=>'html[data-palette="'+t.id+'"]{--color-canvas:'+t.background+';--color-wash:'+t.surface+';--color-chip:'+t.surface+';--color-ink:'+t.text+';--color-muted:'+t.muted+';--color-faint:'+t.muted+';--color-rule:color-mix(in srgb,'+t.muted+' 22%,transparent);--color-glass:'+t.accent+';--color-sun:'+t.accentSecondary+';--color-lilac:'+t.surface+';--color-lilac-ink:'+t.accent+';--personal-accent:'+t.accent+'}').join('\n')
writeFileSync(out+'colors.css',colors+'\n'+readFileSync('scripts/colors.css','utf8'))
writeFileSync(out+'colors.js',readFileSync('scripts/colors.js','utf8').replace('/* PALETTES */[]',JSON.stringify(themes.options.map(t=>[t.id,t.label.split(' / ')[0]]))))
console.log('Personalized preview created separately in '+out+' with '+pages.size+' routes.')
