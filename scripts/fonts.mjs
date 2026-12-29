import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
const css=readFileSync('snapshot/vendor/fonts.googleapis.com/css2','utf8')
const urls=Array.from(css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/s\/bricolagegrotesque\/[\w./-]+)\)/g),m=>m[1])
urls.push('https://adamperlis.com/playground/fonts/OT2049-Bold.ttf')
for (const url of urls){
  const response=await fetch(url,{redirect:'error'})
  if (!response.ok) throw Error(String(response.status))
  const u=new URL(url)
  const path='snapshot'+(u.hostname==='fonts.gstatic.com'?'/vendor/'+u.hostname:'')+u.pathname
  const data=Buffer.from(await response.arrayBuffer())
  mkdirSync(dirname(path),{recursive:true})
  writeFileSync(path,data)
  console.log(data.length)
}
