import { readFileSync, readdirSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs'
import { parse as parseJS } from 'acorn'
import { createHash } from 'node:crypto'
import { parseFragment } from 'parse5'
import { id } from './placeholders.mjs'
import { cases, guide, dialogue } from './personal-copy.mjs'

const read = path => readFileSync(path, 'utf8')
const json = path => JSON.parse(read(path))
const manifest = json('dist/buddy/voice/manifest.json')
const replacements = new Map()
const projectSlots = {
  walkie:'N360e6f12e130', gaia:'Nf89c94877ca5', b150:'N70f362d408cf',
  openats:'N9de18606263b', transistor:'Nedb147f9be90', camcorder:'N5a7a01c94ef0',
  clicker:'N253edb963641', titan:'Nb543f91372a2', zine:'N9c513f6ff143'
}
const projects = { '/work/open-tributary/': guide.documentAI }
for (const [slug, slot] of Object.entries(projectSlots)) projects['/work/'+slug+'/'] = dialogue[slot]
const titles = Object.fromEntries(Object.entries(projects).map(([url, line]) => [cases.get(url).short, line]))
const content = { projects, titles, skills:guide.skills, jobs:guide.jobs }
const caseIntro = dialogue.N91d5ddbe9aad
const fullBio = [...guide.bio, guide.handoff].join(' ')
if (fullBio !== dialogue.N57152af1b425) throw Error('Read-along and résumé caption must match the recording.')
for (let [line, clip] of Object.entries(manifest)) {
  const key = 'N'+id(clip.src)
  if (!dialogue[key]) throw Error('Missing guide slot '+key)
  if (key === 'N57152af1b425') {
    const parts = line.match(/^(.+?\.)(?: )(.+?\.)(?: )(.+?\.) (.+)$/u)
    parts.slice(1,4).forEach((sentence,i) => replacements.set(sentence,guide.bio[i]))
    replacements.set(parts[4],guide.handoff)
  } else replacements.set(line,dialogue[key])
}

const modules = new Map()
for (const name of readdirSync('dist/_astro').filter(s => s.endsWith('.js'))) {
  const url = '/_astro/'+name
  if (read('dist'+url).includes('/buddy/voice/manifest.json'))
    modules.set(url,name.startsWith('Buddy.') ? '/_astro/ashar-buddy.js' : '/_astro/ashar-demo.js')
}
if (modules.size !== 2) throw Error('Check voice consumers before changing the preview.')
// Two reference-only articles also contain seven unrecorded captions.
const extraSlots = {
  '7b2efcdabbe0':'Nc5d188a712f9', '36dd2b965259':'N1a98ead91ec3',
  a4cbaa10192c:'N8c0cb2bfb1a2', c37c73e773b0:'N57e1cdb68959',
  '7b2a9d967d0c':'Nc5d188a712f9', '38fba75f83b3':'N1a98ead91ec3',
  '40d8f0206564':'N57e1cdb68959'
}
const buddyURL = [...modules.keys()].find(url=>url.includes('/Buddy.'))
for (const [,line] of read('dist'+buddyURL).matchAll(/say:`([^`]+)`/g)) {
  const slot = extraSlots[id(line)]
  if (slot) replacements.set(line,dialogue[slot])
}

// The restored scripts stay byte-identical. Generate preview-only variants with
// localized string literals, plus an adapter to the existing reaction function.
function localize(source, main) {
  const changes = []
  const ast = parseJS(source,{ecmaVersion:'latest',sourceType:'module'})
  function visit(node) {
    if (!node || typeof node !== 'object') return
    if (node.type === 'TemplateLiteral' && !node.expressions.length) {
      const key = node.quasis[0].value.cooked
      const value = replacements.get(key)
      if (value) {
        const expr = value === caseIntro ? '(asharGuide.projects[location.pathname]??'+JSON.stringify(value)+')' : JSON.stringify(value)
        changes.push([node.start,node.end,expr])
      }
    }
    for (const child of Object.values(node)) if (typeof child === 'object') visit(child)
  }
  visit(ast)
  if (changes.length !== (main ? 85 : 5)) throw Error('Unexpected dialogue count '+changes.length)
  for (const [start,end,value] of changes.reverse()) source = source.slice(0,start)+value+source.slice(end)
  function replaceOne(from,to) {
    if (source.split(from).length !== 2) throw Error('Guide adapter needs review at '+from)
    source = source.replace(from,()=>to)
  }
  replaceOne('/buddy/voice/manifest.json','/guide/manifest.json')
  if (!main) {
    replaceOne('"Built with":','"Full stack":')
    replaceOne('Taller:','"Meet Ashar":')
    replaceOne('"Request denied":','"Interfaces":')
    replaceOne('Naked:','"Usual look":')
    return source
  }
  // Aliases keep the original carousel's rotating remarks and facial expressions.
  const previous = ['Walkie','Gaia Baby Tracker','B150','OpenATS','Transistor','Camcorder','Clicker','Titan','Zine']
  for (const [i,slug] of Object.keys(projectSlots).entries()) {
    const key = i === 1 ? JSON.stringify(previous[i]) : previous[i]
    replaceOne(key+':[{say:',JSON.stringify(cases.get('/work/'+slug+'/').short)+':[{say:')
  }
  replaceOne('oe={','oe={'+JSON.stringify(cases.get('/work/open-tributary/').short)+':[{say:'+JSON.stringify(guide.documentAI)+'}],')
  replaceOne(',cite:[m]','')
  replaceOne(',cite:[p]','')
  const dial = source.match(/,ae=e=>\(\{say:.*?\}\),oe=/)?.[0]
  if (!dial) throw Error('Missing skill cue')
  replaceOne(dial,',ae=e=>({say:asharGuide.skills[e]}),oe=')
  const hook = 'if(Tt&&Et){'
  // Long cards can put the section's speech bubble offscreen before the
  // section intro has fired. In that case Buddy is parked next to the menu.
  const react = `line => {
    if (V || Q || D || P || M || z < 0) return false
    if (W !== "perch" || Ze.has(z)) return wt(line)
    const section = z
    // The pending intro would preempt this reaction when the speaker activates.
    clearTimeout(nt)
    R(line,section).then(done => {
      if (done) Ze.add(section)
      else if (z === section && !Ze.has(section)) it(section)
    })
    return true
  }`
  replaceOne(hook,'connectGuide('+react+',asharGuide);'+hook)
  return 'import {connectGuide} from "/guide/events.js";\nconst asharGuide='+JSON.stringify(content)+';\n'+source
}

function escapeHTML(value) {
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}
const textOf = n => n.nodeName === '#text' ? n.value : (n.childNodes??[]).map(textOf).join('')
export function guidePage(route,elements,attr,put) {
  let icon = 0
  for (const el of elements) {
    if (el.tagName === 'script' && modules.has(attr(el,'src'))) put(el,'src',modules.get(attr(el,'src')))
    if (attr(el,'data-buddy-say') != null) {
      const original = el.childNodes.filter(n=>n.tagName==='span').map(textOf).join(' ')
      if (!original) continue
      let say = replacements.get(original)
      if (!say) throw Error('Unknown caption on '+route+' '+original.slice(0,35))
      if (say === caseIntro && projects[route]) say = projects[route]
      const spans = say.split(' ').map(w=>'<span>'+escapeHTML(w)+'</span>').join(' ')
      el.childNodes = parseFragment(spans).childNodes
      for (const node of el.childNodes) node.parentNode = el
      put(el,'data-line',say)
    }
    if (attr(el,'data-bounce-card') != null) {
      put(el,'href','/guide/Ashar-Rashid-Resume.pdf')
      put(el,'aria-label','Read Ashar Rashid’s résumé (PDF, opens in a new tab)')
      put(el,'data-cursor-label','Open PDF')
      put(el,'target','_blank')
      put(el,'rel','noopener')
    }
    if (el.tagName==='img' && attr(el.parentNode?.parentNode?.parentNode,'data-bounce-card') != null) {
      el.attrs = el.attrs.filter(a=>a.name!=='srcset')
      put(el,'src','/guide/resume.svg')
    }
    if (attr(el,'data-dial-logo') != null) put(el,'src','/guide/skill-'+(icon++)+'.svg')
    if (['li','p','figcaption','span','h3'].includes(el.tagName) && el.childNodes.length <= 3) {
      const label = textOf(el).trim().split(/\s*·/)[0].trim()
      const cue = guide.jobs[label] ?? guide.skills[label]
      if (typeof cue === 'string') {
        put(el,'data-guide-line',cue)
        if (el.tagName==='figcaption') {
          let figure=el.parentNode
          while (figure && figure.tagName!=='figure') figure=figure.parentNode
          if (figure) put(figure,'data-guide-line',cue)
        }
      }
    }
  }
}

export function writeGuide(out) {
  const variants = [...modules].map(([url,variant]) => [variant,localize(read('dist'+url),url===buddyURL)])
  const dir = out+'guide/'
  mkdirSync(dir,{recursive:true})
  const deploymentAssets = 'deployment-assets/guide/'
  const recordingManifest = existsSync(deploymentAssets+'manifest.json')
    ? deploymentAssets+'manifest.json'
    : 'private/guide/manifest.json'
  const recordings = existsSync(recordingManifest) ? json(recordingManifest) : {}
  const takes = {}
  let missing = 0
  for (const line of [...Object.values(dialogue),...Object.values(guide.jobs),guide.documentAI]) {
    const hash = createHash('sha256').update(line).digest('hex').slice(0,16)
    const cache = 'private/guide/'+hash+'.wav.json'
    const take = !process.argv.includes('--deploy') && existsSync(cache) ? json(cache) : recordings[line]
    if (!take) { missing++; continue }
    if (take.words.length!==line.split(' ').length || !/^\/guide\/[a-f0-9]{16}\.wav$/.test(take.src))
      throw Error('Render the local voice for: '+line)
    takes[line]=take
    const audio = [deploymentAssets+take.src.slice('/guide/'.length),'private'+take.src].find(existsSync)
    if (!audio) throw Error('Missing guide audio asset '+take.src)
    copyFileSync(audio,out+take.src)
  }
  if (missing && process.argv.includes('--deploy')) throw Error(missing+' missing recordings. Render and stage Buddy before deploying.')
  if (missing) console.warn(missing+' guide lines have captions only. Run scripts/render-guide.py for speech.')
  writeFileSync(dir+'manifest.json',JSON.stringify(takes))
  const resume = [deploymentAssets+'Ashar-Rashid-Resume.pdf','private/Ashar-Rashid-Resume.pdf'].find(existsSync)
  if (!resume) throw Error('Missing Ashar Rashid resume PDF')
  copyFileSync(resume,dir+'Ashar-Rashid-Resume.pdf')
  copyFileSync('scripts/guide-events.js',dir+'events.js')
  const svg = (width,height,inner) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'">'+inner+'</svg>'
  writeFileSync(dir+'resume.svg',svg(64,64,'<rect width="64" height="64" fill="#eef0f3"/><path d="M17 11h22l8 8v34H17z" fill="white" stroke="#191919"/><path d="M39 11v9h8M23 37h18m-18 5h14m-14 5h9" fill="none" stroke="#191919"/><text x="23" y="31" font-family="Arial" font-weight="bold" font-size="11">AR</text>'))
  Object.keys(guide.skills).forEach((name,i)=>{
    const width = Math.max(74,name.length*13)
    writeFileSync(dir+'skill-'+i+'.svg',svg(width,30,'<text x="50%" y="22" text-anchor="middle" font-family="Arial" font-size="21" font-weight="bold">'+escapeHTML(name)+'</text>'))
  })
  for (const [variant,code] of variants) writeFileSync(out+variant,code)
}
