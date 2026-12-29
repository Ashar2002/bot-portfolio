import sharp from 'sharp'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync as write,readdirSync,existsSync,copyFileSync,mkdirSync} from 'node:fs'
import {extname} from 'node:path'
const cache='artifacts/placeholders'
export const id=s=>createHash('sha256').update(s).digest('hex').slice(0,12)
function probe(file){
  const info=spawnSync(ffmpeg.path,['-hide_banner','-i',file],{encoding:'utf8'}).stderr
  const [,w,h]=info.match(/Video:.*?\b(\d{2,5})x(\d{2,5})\b/)
  return {width:+w,height:+h,duration:info.match(/Duration: ([\d:.]+)/)[1]}
}
function artwork(w,h,label,logo){
  const s=Math.min(w,h),x=w/2,y=h/2
  const small=s<80||logo
  const size=Math.min(s*.062,w/16)
  return Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+
    (logo?'':'<rect width="100%" height="100%" fill="#eeefef"/>')+
    '<g transform="translate('+x+' '+(y-(small?0:size))+') scale('+Math.min(s*.0038,w*.003)+')" fill="none" stroke="#787c80" stroke-width="2" stroke-linejoin="round"><rect x="-23" y="-18" width="46" height="36" rx="5" stroke-dasharray="5 3"/>'+
    (label==='Demo'?'<path d="M-4 -8L9 0L-4 8Z"/>':'<path d="M-17 10L-6 -2L2 6L8 0L17 10"/><circle cx="10" cy="-8" r="3"/>')+'</g>'+
    (small?'':'<text x="50%" y="'+(y+s*.13)+'" text-anchor="middle" fill="#54585b" font-family="Arial, sans-serif" font-size="'+size+'">'+label+' pending</text>')+'</svg>')
}
export async function prepare(dir){
  mkdirSync(cache,{recursive:true})
  const config=JSON.parse(read('src/assets.json'))
  const index={}
  for(const key of readdirSync('snapshot',{recursive:true}).map(p=>p.replaceAll('\\','/')).filter(p=>/\.(svg|png|jpg|webp|ico|mp4)$/i.test(p)).sort()){
    const file='snapshot/'+key,ext=extname(key),video=ext==='.mp4'
    const {width:w,height:h,hasAlpha,duration}=video?probe(file):ext==='.ico'?{width:read(file)[6]||256,height:read(file)[7]||256}:await sharp(file).metadata()
    const kind=/^(brand|playground)\//.test(key)?'Rendering':video?'Demo':/^(clients|talks|making-of-gaia)\/|icon|favicon/.test(key)?'Logo':/avatar|portrait|adam-perlis|vilatimo|fry-pierce|hardtman|edmondson/.test(key)?'Photo':key.startsWith('videos/')?'Preview':'Image'
    const slot='A'+id(key)
    const item=index[key]={slot,w,h,alpha:hasAlpha,duration,kind}
    if(kind==='Rendering'||!config.placeholders)continue
    const target=new URL(key,dir)
    const final=config.replacements[slot]
    if(final){
      if(!/^approved\/[\w./-]+$/.test(final)||final.includes('..')||extname(final)!==ext)throw Error('Invalid asset '+slot)
      const meta=video?probe(final):await sharp(final).metadata()
      if(meta.width*h!==w*meta.height)throw Error('Aspect ratio mismatch '+slot)
      copyFileSync(final,target)
      item.final=final
      continue
    }
    const dest=item.placeholder=cache+'/'+kind+'-'+w+'x'+h+ext
    if(!existsSync(dest)){
      const svg=artwork(w,h,kind,kind==='Logo'&&ext==='.svg')
      if(ext==='.svg')write(dest,svg)
      else if(video){
        const result=spawnSync(ffmpeg.path,['-loglevel','error','-f','image2pipe','-i','pipe:0','-vf','loop=loop=3:size=1:start=0,setpts=N*1/TB','-r','1','-pix_fmt','yuv420p','-vcodec','libx264','-preset','ultrafast','-movflags','+faststart',dest],{input:await sharp(svg).png().toBuffer()})
        if(result.status)throw Error(String(result.stderr))
      }else if(ext==='.ico'){
        const png=await sharp(svg).png().toBuffer(),header=Buffer.alloc(22)
        header.set([0,0,1,0,1,0,w%256,h%256,0,0,1,0,32,0])
        header.writeUInt32LE(png.length,14);header.writeUInt32LE(22,18)
        write(dest,Buffer.concat([header,png]))
      }else await sharp(svg).toFile(dest)
    }
    copyFileSync(dest,target)
  }
  write('artifacts/assets.json',JSON.stringify(index,null,2))
}
