import {readFileSync} from 'node:fs'
import {argv} from 'node:process'
export const data=JSON.parse(readFileSync(argv.includes('--deploy')?'baseline/portfolio.json':'private/portfolio.json','utf8'))
const {profile:p,sections,experience:jobs,skills,services}=data
const slots={
 walkie:'learning-saas',gaia:'music-operations',b150:'simulation-frontend',
 openats:'assessment-platform',transistor:'creator-platform',camcorder:'template-designer',
 clicker:'publishing-platform',titan:'venue-booking',zine:'guided-development','open-tributary':'document-ai'
}
const aliases=['Learning SaaS','Music workspace','Simulation','Assessments','Creator platform','Template designer','Publishing','Reservations','Guided learning','Document AI']
export const cases=new Map(Object.entries(slots).map(([slug,id],i)=>{
 const project=data.projects.find(item=>item.id===id)
 if(!project)throw Error('Missing project '+id)
 return ['/work/'+slug+'/',{...project,short:aliases[i],label:project.status==='In development'?'In development':'Draft'}]
}))
// The original has eleven detail routes. Keep its last slot as an explicitly pending item.
cases.set('/work/home-security/',{short:'Next project',name:'Next project',label:'Pending',stack:[],shortDescription:'This space is reserved for a future case study.',problem:'Scope pending.',solution:'Details pending.',chapters:[]})
export const featured=[...cases.values()].slice(0,10)
const tech=skills.flatMap(s=>s.items)
export const jobLine=j=>j.role+' · '+j.from.slice(0,4)+' – '+(j.to?.slice(0,4)??'Present')
const process=sections['home.engineering']
export const dialogue=JSON.parse(readFileSync('review/dialogue.json','utf8'))
const cues=JSON.parse(readFileSync('scripts/guide.json','utf8'))
export const guide={...cues,skills:Object.fromEntries(Object.entries(cues.skills).map(([name,slot])=>[name,dialogue[slot]]))}
const groups=JSON.parse(readFileSync('review/portfolio.json','utf8')).skills
const roleDate=j=>j.from.slice(0,4)+' – '+(j.to?.slice(0,4)??'Present')
export const contact=sections['contact.hero']
export const command='npx start @asharrashid'
export function home(set,sequence,attr){
 set({
 26:"Hello, I'm Ashar.",27:p.headline,45:'ashar@rashid ~ zsh',49:'@asharrashid/start@2026.1',52:'engineer',
 53:jobs.map(j=>j.company).join(' · '),55:'projects',56:featured.slice(0,3).map(x=>x.short).join(' · '),
 59:'React · TypeScript · Node.js',62:'open to remote roles',68:'Ashar Rashid',74:p.role+' · '+p.location,75:p.subheadline,
 78:p.experience+' in software',79:'Explore my work',82:'Years in software',84:'Case studies',86:'Engineering roles',88:'Skill groups',
 104:'Selected projects',105:featured[0].short,106:'Building',107:featured[0].shortDescription,
 120:p.bio,121:p.currentRole+'.',122:p.availability+' ',124:p.positioning,
 125:guide.bio.join(' '),126:guide.bio[0],127:guide.bio[1],128:guide.bio[2],129:'Read Ashar’s résumé',130:'Senior Software Engineer · PDF',
 197:'Technologies I work with',198:skills[0].title,221:'Tools and technologies',237:'Experience',257:p.availability,258:'Get in touch ↗',
 275:'Explore my portfolio.',276:'Projects, technical skills, services and experience.',278:'· 10 case studies',279:sections['home.work'].title,
 286:'· Reference library',287:'Tools and technical references from the original collection.',293:'· Engineering services',294:sections['engineering.services'].text[0],
 300:'· Experience',301:p.currentRole,324:contact.title,325:p.availability
 })
 for(const [i,v] of [[83,parseInt(p.experience)],[85,featured.length],[87,jobs.length],[89,skills.length]]){
 attr(i,'data-count',String(v));attr(i,'data-prefix','');set({[i]:String(v).padStart(i===83?1:2,'0')+(i===83?'+':'')})
 }
 sequence(110,featured.map(x=>x.name+' · '+x.label))
 const dial=Object.keys(guide.skills).map(skill=>[skill,groups.find(g=>g.items.includes(skill)).name])
 dial.forEach(([name,group],i)=>{set({[176+i]:name,[199+i]:name});attr(199+i,'data-detail',group)})
 jobs.forEach((job,i)=>{
 sequence(238+2*i,[job.summary,job.company+' · '+jobLine(job)])
 sequence(249+2*i,[job.summary,job.company+', '+jobLine(job)])
 })
 sequence(280,featured.slice(0,4).map(x=>x.short))
 sequence(288,['Skills','Plugins','Themes'])
 sequence(295,services.map(x=>x.title))
 sequence(302,jobs.map(j=>j.company))
}
export function work(set,sequence,link){
 set({37:'Selected work, ',38:'from interfaces to systems.',43:'Multi-tenant SaaS',48:'Rights workflows',100:'Experience',101:sections['home.experience'].text[0],102:p.availability})
 const starts=[39,44,49,53,57,61,65,69,73,77,81]
 starts.forEach(i=>{
 const project=cases.get(link(i))
 if(!project)throw Error('Unexpected work slot '+i)
 sequence(i,[project.name+' ',project.stack.length?'· '+project.stack.slice(0,2).join(', '):'· Pending',project.label,project.shortDescription])
 })
 sequence(103,[jobs[0].company,'· '+jobs[0].role,roleDate(jobs[0])])
 ;[106,109,112,116].forEach((i,k)=>sequence(i,[jobs[k].company,'· '+jobs[k].role,roleDate(jobs[k])]))
 set({115:jobs[2].summary,119:jobs[3].summary,127:p.availability,128:'Get in touch ↗'})
 sequence(120,tech.slice(0,7))
}
export function about(set,sequence,routeLink){
 set({39:sections['about.hero'].title,40:p.bio,41:p.currentRole+'.',42:p.availability,45:'Work ↗',46:'Services ↗',47:'Contact ↗',
 48:'Skills ↓',49:'Work ↓',50:'Location ↓',65:p.role,66:p.headline,67:p.location,68:p.positioning,69:'Explore my work',72:'Portrait pending',
 87:'Technical skills',88:process.title,89:process.text[0],90:p.role,126:'Explore my work',
 145:'Selected projects',146:sections['home.work'].title,147:sections['home.work'].text[0],155:'',211:'Engineering',212:p.positioning,213:p.subheadline,
 214:jobs[0].company,215:jobs[0].summary,216:jobs[1].company,217:jobs[1].summary,218:'Technical focus',219:process.text[0],
 235:'Based in',236:'Karachi',237:'· Pakistan',238:p.name,239:p.role,240:'Availability',241:p.availability.replace(/\.$/,''),242:'.',243:'Current role at',244:jobs[0].company,245:'Get in touch',
 261:'My engineering approach',262:process.title,263:process.text[0],264:'Areas of practice',280:'Project decisions',310:'Tools and technologies across the stack.',311:'Core tools',321:'Engineering',336:'Systems',344:'Delivery',
 353:sections['home.work'].title,354:p.availability,355:'Explore my work',356:'Experience'})
 sequence(51,[jobs[0].company,'· '+jobs[0].role,roleDate(jobs[0]),jobs[1].company,'· '+jobs[1].role,roleDate(jobs[1]),p.role,'· '+p.experience,jobs[2].company,'· '+jobs[2].role,roleDate(jobs[2]),jobs[3].company,'· '+jobs[3].role,roleDate(jobs[3])])
 ;[45,46,47,69,126,245,355].forEach((i,k)=>routeLink(i,['/work/','/services/','/contact/','/work/','/work/','/contact/','/work/'][k]))
 ;[...skills,...services.slice(0,2)].forEach((s,i)=>{
 sequence(91+i*5,[String(i+1).padStart(2,'0'),s.title,'· '+(s.items??s.deliverables).slice(0,2).join(', '),'Details'])
 routeLink(92+i*5,'/services/')
 })
 const entries=[...cases.entries()].slice(0,10)
 ;[148,152,157,161,165,169,173,177,181,185,189].forEach((i,k)=>{
 const [path,project]=entries[k]??['/work/',{label:'Index',name:'All projects',stack:['Work']}]
 sequence(i,[project.label,project.name,'· '+project.stack[0]])
 routeLink(i+1,path)
 })
 skills.forEach((s,i)=>{sequence(221+3*i,[s.title,s.description]);sequence(266+3*i,[s.title,s.items.join(' · ')])})
 ;[282,288,293,298,302,306].forEach((i,k)=>sequence(i,[featured[k].name,featured[k].chapters[0].body]))
 ;[284,285,286,290,291,295,296,300,304,308].forEach((i,k)=>{set({[i]:entries[k][1].short+' →'});routeLink(i,entries[k][0])})
 let n=0
 for(const [start,length] of [[312,9],[322,14],[337,7],[345,8]])sequence(start,Array.from({length},()=>tech[n++%tech.length]))
 jobs.forEach((j,i)=>sequence(357+3*i,[j.summary,j.company,jobLine(j)]))
}
export function serviceCopy(set,sequence){
 set({40:sections['engineering.services'].title,41:sections['engineering.services'].text[0]})
 ;[...services,skills[0],skills[1],skills[4]].forEach((s,i)=>sequence(43+i*3,[s.title,s.body??s.description]))
}
