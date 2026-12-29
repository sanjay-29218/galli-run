// Test flight: a free camera with no walls and no ground, for looking over the map.
// Only offered in the local game, or online with #fly at the end of the address.
import {areas,highlights,historic,junctions} from './atlas-places.js'
import {places} from './places/index.js'

export const flying=/^(file:)$/.test(location.protocol)||/^(localhost|127\.0\.0\.1)$/.test(location.hostname)||location.hash==='#fly'
const LIGHT=[['Morning',7.5],['Day',12],['Evening',17.6],['Night',21]]
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))

export function flyMode({stage,world,index,bounds,session,weather,stats,opened,closed,walk}){
  const eye=[0,0,0],at=[0,0,0],keys=new Set()
  let active=false,yaw=0,pitch=0,pace=24,number=-1,turned=0,drag=null,shown=0,frames=0,since=0,fps=0,last=0
  // Hand-built places first, in the order of the map; then the other names.
  const built=places.map(p=>({name:p.name,at:p.at,radius:p.radius??50,stop:p.stops?.[0]}))
  const known=new Set(built.map(p=>p.name))
  const others=[...historic,...highlights].filter(p=>!known.has(p.name)&&known.add(p.name)).map(p=>({name:p.name,at:p.at,radius:40,stop:p.stop}))
  const list=[...built,...others],towns=[...areas,...junctions].map(p=>({name:p.name,at:p.at,radius:110}))
  const all=[...list,...towns]

  const pad=document.createElement('div');pad.id='flyPad'
  const box=document.createElement('section');box.id='fly';box.setAttribute('aria-label','Test flight')
  box.innerHTML=`<header><b>Test flight</b><button data-do="stop">Back to game <kbd>X</kbd></button></header>
    <p id="flyAt" role="status"></p>
    <div><button data-do="prev">◀ <kbd>B</kbd></button><button data-do="next">Next place <kbd>N</kbd> ▶</button></div>
    <input id="flyFind" type="search" placeholder="Find a place" aria-label="Find a place" autocomplete="off">
    <ul id="flyList"></ul>
    <div id="flyLight"></div>
    <div><button data-do="rain" aria-pressed="false">Rain</button><button data-do="above">From above <kbd>U</kbd></button></div>
    <div><button data-do="walk">Walk here <kbd>F</kbd></button><button data-do="copy">Copy this spot <kbd>C</kbd></button></div>
    <small>Click the view to look with the mouse, Esc frees it. W A S D fly · Space up · Q down · Shift faster · scroll changes speed · Tab hides this</small>`
  stage.append(pad,box)
  pad.hidden=box.hidden=true
  const $=s=>box.querySelector(s),ul=$('#flyList'),find=$('#flyFind'),line=$('#flyAt')
  function fill(){
    const q=find.value.trim().toLowerCase()
    ul.replaceChildren(...all.map((p,i)=>[p,i]).filter(([p])=>p.name.toLowerCase().includes(q)).map(([p,i])=>{
      const li=document.createElement('li'),b=document.createElement('button')
      b.textContent=p.name;b.dataset.place=i;if(i===number)b.setAttribute('aria-current','true')
      li.append(b);return li
    }))
  }
  for(const [name,hour] of LIGHT){
    const b=document.createElement('button');b.textContent=name
    b.onclick=()=>world.setTime(hour,'paused',true)
    $('#flyLight').append(b)
  }
  function aim(){
    const c=Math.cos(pitch)
    at[0]=eye[0]+Math.sin(yaw)*c*20;at[1]=eye[1]+Math.sin(pitch)*20;at[2]=eye[2]-Math.cos(yaw)*c*20
  }
  // Stand back on the side where people arrive and look at the middle.
  function go(i){
    number=(i+all.length)%all.length
    const p=all[number],[x,z]=p.at,r=p.radius,s=p.stop
    const dx=s?s[0]-x:.5,dz=s?s[1]-z:.86,base=index.level(x,z),aimAt=base+clamp(r*.12,4,14)
    const away=clamp(r*1.15,32,170),up=clamp(r*.42,13,75),first=Math.atan2(dx,dz)
    // Turn round the place, then climb, until no house stands in between.
    let best=null
    for(const lift of [1,1.5,2.2])for(let k=0;k<16&&!best?.clear;k++){
      const a=first+(k%2?1:-1)*Math.ceil(k/2)*Math.PI/8
      const ex=x+Math.sin(a)*away,ez=z+Math.cos(a)*away,ey=Math.max(index.level(ex,ez),base)+up*lift
      let hidden=0
      for(let t=0;t<.72;t+=.04){
        const px=ex+(x-ex)*t,pz=ez+(z-ez)*t
        if((index.roof(px,pz)??0)>ey+(aimAt-ey)*t-(t?0:3))hidden++
      }
      if(!best||hidden<best.hidden)best={ex,ey,ez,hidden,clear:!hidden}
    }
    eye[0]=best.ex;eye[1]=best.ey;eye[2]=best.ez
    face(x,aimAt,z);fill()
    ul.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'})
  }
  function face(x,y,z){
    const dx=x-eye[0],dz=z-eye[2]
    yaw=Math.atan2(dx,-dz);pitch=Math.atan2(y-eye[1],Math.hypot(dx,dz));aim();world.fly(eye,at,true)
  }
  function above(){
    eye[1]=index.level(eye[0],eye[2])+260;pitch=-1.45;aim();world.fly(eye,at,true)
  }
  function start(){
    if(active)return
    active=true;opened()
    const s=session.state();number=-1
    yaw=world.yaw;pitch=-.18
    eye[0]=s.pos[0]-Math.sin(yaw)*9;eye[2]=s.pos[1]+Math.cos(yaw)*9;eye[1]=s.y+7
    aim();world.fly(eye,at,true)
    stage.classList.add('flying');pad.hidden=box.hidden=false;fill();last=0
  }
  function stop(land=false){
    if(!active)return
    active=false;keys.clear();drag=null
    if(document.pointerLockElement===pad)document.exitPointerLock()
    stage.classList.remove('flying');pad.hidden=box.hidden=true
    world.fly(null)
    if(land)walk([eye[0],eye[2]],yaw)
    closed()
  }
  function spot(){
    const f=v=>v.map(n=>+n.toFixed(1)).join(',')
    return `Galli Run spot: near ${near()} · eye ${f(eye)} · looking at ${f(at)}`
  }
  function near(){
    let best,far=Infinity
    for(const p of all){const d=Math.hypot(p.at[0]-eye[0],p.at[1]-eye[2]);if(d<far){far=d;best=p}}
    return best.name+(far>best.radius?' ('+Math.round(far)+' m)':'')
  }
  async function copy(){
    try{await navigator.clipboard.writeText(spot());said='Copied. Paste it in the chat to show me this spot.'}
    catch{said=spot()}
    shown=0;hush=performance.now()+3500
  }
  let said='',hush=0
  const rainy=$('[data-do=rain]')
  const acts={stop:()=>stop(),prev:()=>go(number<0?0:number-1),next:()=>go(number+1),above,walk:()=>stop(true),copy,
    rain(){const on=rainy.getAttribute('aria-pressed')!=='true';rainy.setAttribute('aria-pressed',String(on));weather(on?'rain':'sun')}}
  box.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return
    if(b.dataset.place)go(+b.dataset.place)
    else acts[b.dataset.do]?.()
    b.blur()
  })
  find.addEventListener('input',fill)
  function turn(dx,dy){
    const k=+document.getElementById('mouseSpeed').value/100
    yaw+=clamp(dx,-180,180)*.0023*k;pitch=clamp(pitch-clamp(dy,-180,180)*.0021*k,-1.5,1.5)
    turned+=Math.abs(dx)+Math.abs(dy)
  }
  pad.addEventListener('pointerdown',e=>{
    find.blur();drag=[e.clientX,e.clientY];pad.setPointerCapture(e.pointerId)
    if(e.pointerType==='mouse')try{pad.requestPointerLock()?.catch?.(()=>{})}catch{}
  })
  pad.addEventListener('pointermove',e=>{
    if(document.pointerLockElement===pad)turn(e.movementX,e.movementY)
    else if(drag){turn((e.clientX-drag[0])*1.6,(e.clientY-drag[1])*1.6);drag=[e.clientX,e.clientY]}
  })
  pad.addEventListener('pointerup',()=>{drag=null});pad.addEventListener('pointercancel',()=>{drag=null})
  pad.addEventListener('wheel',e=>{e.preventDefault();pace=clamp(pace*Math.exp(-e.deltaY*.002),2,400);shown=0},{passive:false})
  const once={KeyX:'stop',KeyN:'next',KeyB:'prev',KeyU:'above',KeyF:'walk',KeyC:'copy'}
  // First in line, so nothing reaches the game underneath.
  window.addEventListener('keydown',e=>{
    if(!active||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.target===find){
      e.stopImmediatePropagation()
      if(e.key==='Enter'){const b=ul.querySelector('button');if(b)go(+b.dataset.place);find.blur()}
      else if(e.key==='Escape')find.blur()
      return
    }
    e.stopImmediatePropagation();e.preventDefault()
    if(e.code==='Tab')box.hidden=!box.hidden
    else if(e.key==='Escape'){if(!e.repeat&&document.pointerLockElement!==pad)stop()}
    else if(once[e.code]){if(!e.repeat)acts[once[e.code]]()}
    else keys.add(e.code)
  },true)
  window.addEventListener('keyup',e=>{keys.delete(e.code)},true)
  window.addEventListener('blur',()=>keys.clear())
  const on=(...k)=>k.some(c=>keys.has(c))?1:0
  function tick(dt){
    const v=pace*(on('ShiftLeft','ShiftRight')?6:1)*Math.min(dt,.1)
    const ahead=(on('KeyW','ArrowUp')-on('KeyS','ArrowDown'))*v,side=(on('KeyD','ArrowRight')-on('KeyA','ArrowLeft'))*v
    const c=Math.cos(pitch)
    eye[0]=clamp(eye[0]+Math.sin(yaw)*c*ahead+Math.cos(yaw)*side,bounds[0],bounds[2])
    eye[2]=clamp(eye[2]-Math.cos(yaw)*c*ahead+Math.sin(yaw)*side,bounds[1],bounds[3])
    eye[1]=clamp(eye[1]+Math.sin(pitch)*ahead+(on('Space','KeyE')-on('KeyQ'))*v,index.level(eye[0],eye[2])+.4,900)
    aim()
    world.fly(eye,at,turned>14);if(turned>14)turned=0
    world.draw(session.state(),dt)
    const now=performance.now()
    frames++;if(now-since>500){fps=Math.round(frames*1000/(now-since));frames=0;since=now}
    if(now-shown>200){
      shown=now;const s=stats()
      line.textContent=now<hush?said:`${near()} · ${Math.round(eye[1]-index.level(eye[0],eye[2]))} m up · ${Math.round(pace)} m/s · ${fps} fps · ${s.calls} draws · ${(s.tris/1e6).toFixed(2)}M triangles`
    }
  }
  return {start,stop,tick,go,get active(){return active},get list(){return all.map(p=>p.name)},get built(){return built.length},get eye(){return [...eye]},spot}
}
