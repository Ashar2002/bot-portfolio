;(()=>{
 const options=[['original','Original'],.../* PALETTES */[]]
 const root=document.documentElement
 let index=0
 try{index=Math.max(0,options.findIndex(([id])=>id===localStorage.getItem('preview.palette')))}catch{/* keep original */}
 function apply(){
 const [id,label]=options[index]
 if(index)root.dataset.palette=id
 else delete root.dataset.palette
 const button=document.querySelector('[data-local-theme]')
 if(button){button.textContent='Theme · '+label+' ↻';button.setAttribute('aria-label','Switch color theme. Current theme '+label)}
 }
 apply()
 document.addEventListener('DOMContentLoaded',apply)
 document.addEventListener('click',e=>{
 if(!e.target.closest?.('[data-local-theme]'))return
 e.preventDefault();e.stopImmediatePropagation()
 index=(index+1)%options.length
 apply()
 try{localStorage.setItem('preview.palette',options[index][0])}catch{/* keep tab preference */}
 },true)
})()
