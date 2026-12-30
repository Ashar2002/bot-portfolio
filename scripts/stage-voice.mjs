import { readFileSync, copyFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dialogue, guide } from './personal-copy.mjs'

const dir = 'deployment-assets/guide/'
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const prior = read(dir+'manifest.json')
const cache = existsSync('private/guide/manifest.json') ? read('private/guide/manifest.json') : {}
const takes = {}
const copies = []
for (const line of new Set([...Object.values(dialogue), ...Object.values(guide.jobs), guide.documentAI])) {
  const file = createHash('sha256').update(line).digest('hex').slice(0,16)+'.wav'
  const path = 'private/guide/'+file
  const local = existsSync(path+'.json') ? read(path+'.json') : cache[line]
  const take = local ?? prior[line]
  if (take?.src !== '/guide/'+file || take.words.length !== line.split(' ').length ||
      !existsSync(local ? path : dir+file)) throw Error('Render this line first: '+line)
  takes[line] = take
  if (local) copies.push([path,dir+file])
}
mkdirSync(dir,{recursive:true})
for (const [src,dest] of copies) copyFileSync(src,dest)
writeFileSync(dir+'manifest.json',JSON.stringify(takes)+'\n')
console.log('Staged', Object.keys(takes).length, 'recordings and word timings.')
