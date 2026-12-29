import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'

const read=path=>readFileSync(path,'utf8')
const json=file=>JSON.parse(read('review/'+file+'.json'))
export const portfolio=json('portfolio'), seo=json('seo'), themes=json('themes')
const lines=json('dialogue')
export const inventory=[], media=[], proposed=[]
const normal=s=>s.replace(/<br>|↵/g,' ').replace(/\s+/g,' ').trim()
let route=''
for(const line of read('docs/portfolio-content-inventory.md').split(/\r?\n/)){
 if(line.startsWith('## /'))route=line.split(' ')[1]
 if(!/^\| [TNA][0-9a-f]{12} /.test(line))continue
 const a=line.split(' | ').map(s=>s.replace(/&#(\d+);/g,(_,v)=>String.fromCharCode(+v)))
 const id=a[0].slice(2)
 if(id.startsWith('A')){
 const kind=a[3].slice(2)
 const placeholder=kind==='Rendering'?null:a[12]
 if(placeholder)assert(placeholder.startsWith('artifacts/placeholders/')&&existsSync(placeholder),id)
 media.push({id,kind,dimensions:a[5],placeholder,action:placeholder?'neutral placeholder':'hold rendering asset'})
 }else if(id.startsWith('T')){
 inventory.push({id,route,section:a[1],element:a[2],original:normal(a[3]),length:+a[5],dimensions:[a[9],a[8]]})
 }else{
 assert(lines[id],id)
 proposed.push({id,route:a[1],field:'Guide · '+a[3],element:'caption',original:a[6],length:+a[8],value:lines[id],kind:'dialogue',recording:null})
 }
}
assert.equal(Object.keys(lines).length,85)
assert.equal(proposed.length,85)
assert.equal(media.length,807)
assert.equal(media.filter(x=>x.placeholder).length,782)
const rows=(r,element)=>inventory.filter(t=>t.route===r&&t.element===element)
const at=(r,el,n=0)=>rows(r,el)[n]
const find=(r,el,start)=>rows(r,el).find(t=>t.original.startsWith(start))
function add(t,field,value,kind='copy'){
 assert(t&&value,field+' missing target or content')
 assert(!proposed.some(p=>p.id===t.id),field+' duplicate '+t.id)
 proposed.push({...t,field,value,kind})
}
const p=portfolio,c=p.contact,d=p.terminal
assert.equal(Object.keys(seo.pages).length,22)
for(const [r,page] of Object.entries(seo.pages)){
 for(const [el,field] of [['title','title'],['meta.description.content','description'],['meta.og:title.content','title'],['meta.og:description.content','description'],['meta.twitter:title.content','title'],['meta.twitter:description.content','description']]){
 const t=at(r,el)
 if(t)add(t,'SEO · '+el,page[field],'metadata')
 }
 if(page.referenceOnly)continue
 const credit=find(r,'span','© ')
 if(credit)add(credit,'Footer credit','© 2026 '+p.name+' ·','rights hold')
 for(const link of rows(r,'a.noopener.href').filter(t=>t.original.includes('linkedin.com/in/')))add(link,'LinkedIn URL',c.linkedin,'link')
 const action=find(r,'p',"Let's build your app.")??find(r,'p','Want something')
 if(action){
 add(action,'Contact heading',c.heading)
 const sub=rows(r,'p')[rows(r,'p').indexOf(action)+1]
 if(sub)add(sub,'Contact summary','Remote roles and consulting.')
 }
}
const home=(el,n,label,value,kind)=>add(at('/',el,n),label,value,kind)
home('h1',0,'Greeting',p.greeting)
add(find('/','span','I design'),'Headline',p.headline)
home('p',0,'Terminal host',d.user,'terminal')
for(const [start,field] of [['@adam','package'],['designer','role'],['TIME ·','companies'],['Walkie ·','projects'],['video-skills','skills'],['available for','availability']])add(find('/','span',start),'Terminal '+field,d[field],'terminal')
home('span..data-cmd',0,'Terminal command',d.command,'terminal')
home('p',2,'Role',p.title)
home('p',3,'Introduction',p.summary)
home('p',4,'First project summary',p.projects[0].card)
;['Years in software','Case studies','Roles','Skill groups'].forEach((label,i)=>{
 home('dt',i,'Counter label '+i,label)
 home('dd',i,'Counter '+i,['5+','10','04','05'][i],'counter')
})
home('p',5,'Overview',p.intro)
home('p',6,'Current role','I work at WeUno.')
home('p',7,'Availability','Open to remote roles.')
home('p',12,'Technical skills','Tools I use')
home('p',13,'Technical area','Frontend engineering')
home('p',14,'Skills heading','My engineering toolkit')
home('p',17,'Work card','Ten web projects, from the UI to the API.')
home('p',21,'Services card','Building a product? See how I can help.')
home('p',23,'About card','From responsive sites to SaaS.')
p.dial.forEach((name,i)=>home('li',i,'Technical dial '+(i+1),name,'rights hold'))
p.jobs.forEach((job,i)=>{
 const date=s=>s?new Date(s+'-01T00:00:00Z').toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'}):'Present'
 const period=date(job.from)+' – '+date(job.to)
 // Existing quote slots must be explicitly repurposed as jobs before use.
 for(const index of [i,i+4])home('blockquote',index,'Employment · '+job.company,job.summary,'rights hold')
 for(const [key,val] of [['title',job.company],['role',job.role+' · '+period],['quote',job.summary]]){
 const t=rows('/','div..data-items.'+i+'.'+key).find(t=>t.section.includes('What people say'))
 add(t,'Employment '+key,val,'rights hold')
 }
 for(const [k,v] of [job.summary,job.company,job.role+' · '+period].entries())add(at('/about/','p',73+i*3+k),'Career '+(i+1)+' · '+k,v,'rights hold')
})
p.bio.forEach((v,i)=>add(i?at('/about/','p',i-1):at('/about/','h1'),'Biography '+(i+1),v))
p.skills.forEach((s,i)=>{
 add(at('/about/','p',12+i*3),'Skill group '+i,s.name)
 add(at('/about/','p',13+i*3),'Skill summary '+i,s.summary)
 add(at('/about/','p',34+i*3),'Toolkit '+i,s.name)
 add(at('/about/','p',35+i*3),'Technologies '+i,s.items.join(' · '))
})
add(at('/services/','h1'),'Services heading','Building a web app?')
add(find('/services/','span','I can help'),'Services introduction','I work on the interface and the APIs.')
p.services.forEach((s,i)=>{
 add(at('/services/','p',1+3*i),'Service '+(i+1),s.name)
 add(at('/services/','p',2+3*i),'Service detail '+(i+1),s.summary)
})
add(at('/contact/','h1'),'Contact heading',c.heading)
add(at('/contact/','p'),'Contact summary',c.summary)
add(at('/contact/','p',2),'Contact location',p.location)
add(at('/contact/','p',3),'Form notice',c.note)
add(find('/contact/','a','Message me'),'LinkedIn',c.linkLabel)
add(at('/contact/','legend'),'Contact prompt',c.prompt)
c.topics.forEach((value,i)=>add(find('/contact/','span',['App design','Consulting','Investing','Something else'][i]),'Contact topic '+i,value,'form hold'))
add(at('/work/','h1'),'Work heading','Selected work,')
add(find('/work/','span','and what'),'Work subtitle','from portals to live tools.')
add(find('/work/','span','Selected clients'),'Career heading','Experience')
add(at('/work/','p',22),'Career overview','Four roles across 5+ years in software.')
const jobs=[25,27,29,32]
jobs.forEach((n,i)=>{
 const job=p.jobs[i],company=at('/work/','p',n)
 add(company,'Employer '+i,job.company)
 const role=inventory.slice(inventory.indexOf(company)+1).find(t=>t.element==='span'&&t.original.startsWith('·'))
 add(role,'Designation '+i,'· '+job.role)
 add(at('/work/','p',n+1),'Start year '+i,job.from.slice(0,4))
})
const order=['walkie','gaia','b150','titan','open-tributary','openats','transistor','camcorder','clicker','zine','home-security']
for(const [i,item] of [...p.projects,p.reserved].entries()){
 const j=order.indexOf(item.slot),r='/work/'+item.slot+'/'
 const label=item.short??item.name
 add(at('/work/','p',j*2),'Work · '+item.slot+' name',label)
 add(at('/work/','p',1+j*2),'Work · '+item.slot+' summary',item.summary)
 const title=at(r,'b')
 add(title,'Case heading',item.name+'.')
 const summary=inventory[inventory.indexOf(title)+1]
 assert.equal(summary.element,'span')
 add(summary,'Case summary',item.summary)
 if(!item.id)continue
 for(const [k,v] of [['title',label],['platform',item.stack.slice(0,2).join(' · ')],['summary',item.card]]){
 home('div..data-items.'+i+'.'+k,0,'Carousel · '+item.name+' '+k,v)
 }
 const headers=rows(r,'h2')
 const paragraphs=rows(r,'p').filter(t=>t.section.includes('article')&&t.length>110)
 assert(paragraphs.length>=3,r)
 ;[item.problem,item.approach,item.workflow].forEach((text,k)=>add(paragraphs[k],['Problem','Approach','Workflow'][k],text,'case review'))
 add(headers[0],'Overview heading','The problem')
 add(headers[1],'Technical heading','The approach')
 const stack=find(r,'dt','Stack')
 if(stack)add(inventory[inventory.indexOf(stack)+1],'Stack',item.stack.join(', '))
 const status=find(r,'dt','Status')
 if(status)add(inventory[inventory.indexOf(status)+1],'Case status',item.status)
}
for(const item of proposed.filter(p=>p.kind==='dialogue')){
 const match=inventory.find(t=>t.element==='caption'&&t.original===item.original&&t.route===item.route)
 if(match){item.dimensions=match.dimensions;item.captionId=match.id}
}
export function saveMedia(){
 const index=JSON.parse(read('artifacts/assets.json'))
 const ids=new Map(Object.entries(index).map(([name,asset])=>[asset.slot,{...asset,name}]))
 for(const row of media){
 const asset=ids.get(row.id)
 assert(asset,row.id)
 if(!row.placeholder)continue
 assert.equal(asset.placeholder,row.placeholder)
 assert(readFileSync('dist/'+asset.name).equals(readFileSync(row.placeholder)),row.id)
 }
 const csv=['asset,kind,dimensions,localPath,decision',...media.map(m=>[m.id,m.kind,m.dimensions,m.placeholder,m.action].join(','))]
 writeFileSync('review/media.csv',csv.join('\n')+'\n')
}
