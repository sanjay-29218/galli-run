// The two pages of the game and what lies between them. A page finds the other by its own name:
//   index.html ↔ pokhara.html    X.html ↔ X-pokhara.html    X-kathmandu.html ↔ X-pokhara.html
export const here=()=>/*city*/globalThis.POKHARA?'pokhara':/*end*/'kathmandu'
export const other=()=>/*city*/globalThis.POKHARA?'kathmandu':/*end*/'pokhara'
// The original ten-letter codes always belong to Kathmandu, including those starting in pkr.
export const roomCity=id=>id?.length===13&&id.startsWith('pkr')?'pokhara':'kathmandu'
export function page(to,path=location.pathname){
  // The online server drops the ending: /pokhara.html is answered at /pokhara.
  const file=path.split('/').pop().replace(/^[^.]+$/,'$&.html')
  if(to==='pokhara')return /-kathmandu\.html$/.test(file)?file.replace(/-kathmandu\.html$/,'-pokhara.html'):
    !file||file==='index.html'?'pokhara.html':file.replace(/\.html$/,'-pokhara.html')
  return file==='pokhara.html'?'index.html':file.replace(/-pokhara\.html$/,'.html')
}
export function unavailable(){
  const name=other()==='pokhara'?'Pokhara':'Kathmandu'
  return name+' unavailable. '+(location.protocol==='file:'?'Keep both files together.':'Please try again.')
}
// file: blocks fetch even for a neighbouring file. A preload checks the
// local resource without executing it or applying it to the current page.
export async function available(to){
  const url=page(to)+location.search
  if(location.protocol==='file:'){
    const link=document.createElement('link')
    if(!link.relList.supports?.('preload'))return true
    return new Promise(resolve=>{
      const done=ok=>{clearTimeout(timer);link.remove();resolve(ok)}
      const timer=setTimeout(()=>done(true),5000)
      link.rel='preload';link.as='style';link.href=url
      link.onload=()=>done(true);link.onerror=()=>done(false)
      document.head.append(link)
    })
  }
  try{
    const r=await fetch(url,{method:'HEAD',cache:'no-store',signal:AbortSignal.timeout?.(5000)})
    return r.ok||r.status===405||r.status===501
  }catch{return false}
}
// Each city remembers where one stood last.
export function keepPlace(at,city=here()){
  try{localStorage.setItem('galli-place-'+city,JSON.stringify(at.map(n=>+n.toFixed(2))))}catch{}
}
export function lastPlace(city){
  try{
    const at=JSON.parse(localStorage.getItem('galli-place-'+city))
    return at?.length===3&&at.every(Number.isFinite)?at:null
  }catch{return null}
}

// Decide before the first byte of the map is requested. A named link always wins.
// The second standalone file and pokhara.html are explicit destinations too.
export function linked(hash){
  const q=new URLSearchParams(hash.slice(1)),room=q.get('room'),city=q.get('city')
  if(room)return roomCity(room)
  if(city==='pokhara'||city==='kathmandu')return city
  const place=q.get('place')??q.get('start')??hash.slice(1)
  if(['lakeside','ghat','sarangkot','pagoda','bindhyabasini','bazaar'].includes(place))return 'pokhara'
  if(['basantapur','swayambhu','boudha','pashupati','patan','thamel'].includes(place))return 'kathmandu'
}
let resume
export function route(event){
  resume?.();resume=null
  let target=linked(location.hash)
  try{
    if(!target&&!location.hash&&here()==='kathmandu'&&localStorage.getItem('galli-city')==='pokhara')target='pokhara'
    if(!target||target===here())localStorage.setItem('galli-city',here())
  }catch{}
  if(!target||target===here())return false
  const hash=location.hash
  // A room link can change the hash while the previous title is still
  // interactive. Don't let a second selection or Play race that transition.
  const box=event&&document.getElementById('cityPick')
  if(box&&document.getElementById('welcome').open){
    const cards=[...box.children],play=document.getElementById('play')
    const disabled=play.disabled
    play.disabled=true
    box.textContent=target==='pokhara'?'Checking Pokhara…':'Checking Kathmandu…'
    resume=()=>{box.replaceChildren(...cards);play.disabled=disabled}
  }
  available(target).then(ok=>{
    if(location.hash!==hash)return
    if(ok)return location.replace(page(target)+location.search+hash)
    try{localStorage.setItem('galli-city',here())}catch{}
    if(event){
      resume?.();resume=null
      history.replaceState(null,'',event.oldURL)
      alert(unavailable())
      return
    }
    // Startup skipped this city's data while following the link. Read it
    // afresh without following the same invitation or saved choice again.
    history.replaceState(null,'','#city-unavailable')
    location.reload()
  })
  return true
}
