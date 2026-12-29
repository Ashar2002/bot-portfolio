import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs'
import {localize,routes} from '../src/reference.ts'

test('every canonical route is present in the build',()=>{
  const sitemap=readFileSync('snapshot/sitemap.xml','utf8')
  const paths=Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),m=>new URL(m[1]).pathname.slice(1,-1))
  assert.deepEqual(routes().sort(),paths.sort())
  for(const path of paths)assert.ok(existsSync('dist/'+path+'/index.html'),path)
})

test('local adaptations retain interaction code and suppress tracking, contact and soundtracks',()=>{
  const home=localize(readFileSync('snapshot/index.html','utf8'))
  assert.match(home,/data-buddy-head/)
  assert.match(home,/data-intro-window/)
  assert.match(home,/form-action 'none'/)
  assert.doesNotMatch(home,/cloudflareinsights|googletagmanager|modelContext|data-music=/)
  assert.doesNotMatch(localize(readFileSync('snapshot/work/index.html','utf8')),/data-film-play/)
})

test('all rendered documents use local scripts and their local asset URLs resolve',()=>{
  const all=readdirSync('dist',{recursive:true}).filter(f=>f.endsWith('.html'))
  assert.equal(all.length,29)
  for(const file of all){
    const html=readFileSync('dist/'+file,'utf8')
    assert.match(html,/Content-Security-Policy/,file)
    assert.doesNotMatch(html,/<(?:iframe|script|img|video)\b[^>]*src="https?:/i,file)
    for(const [,url] of html.matchAll(/(?:\s(?:href|src|poster))="(\/[^"?#]*)/g)){
      assert.ok(existsSync('dist'+decodeURIComponent(url)),file+' '+url)
    }
  }
})

test('each narration entry has audio and valid duration or word times',()=>{
  const clips=Object.values(JSON.parse(readFileSync('dist/buddy/voice/manifest.json','utf8')))
  assert.equal(clips.length,85)
  assert.equal(clips.filter(c=>c.words).length,83)
  for(const clip of clips){
    assert.ok(statSync('dist'+clip.src).size>1000)
    assert.ok(clip.ms>0)
    clip.words?.forEach((time,i)=>assert.ok(time>=(clip.words[i-1]??0)&&time<clip.ms))
  }
})

test('video outputs contain no audio tracks',()=>{
  const videos=readdirSync('dist/videos',{recursive:true}).filter(f=>f.endsWith('.mp4'))
  assert.equal(videos.length,38)
  for(const file of videos){
    const data=readFileSync('dist/videos/'+file)
    assert.ok(data.includes('vide'))
    assert.ok(!data.includes('soun'),file)
  }
})

test('media slots resolve to their selected assets and preserve rendering files',()=>{
  const index=JSON.parse(readFileSync('artifacts/assets.json','utf8'))
  const config=JSON.parse(readFileSync('src/assets.json','utf8'))
  const slots=new Set()
  for(const [path,asset] of Object.entries(index)){
    assert.ok(!slots.has(asset.slot))
    slots.add(asset.slot)
    const protectedAsset=asset.kind==='Rendering'
    if(config.placeholders&&!protectedAsset)assert.ok(asset.placeholder||asset.final,path)
    const source=protectedAsset?'snapshot/'+path:asset.final||asset.placeholder||'snapshot/'+path
    assert.ok(readFileSync('dist/'+path).equals(readFileSync(source)),path)
  }
  for(const key of Object.keys(config.replacements))assert.ok(slots.has(key),key)
})
