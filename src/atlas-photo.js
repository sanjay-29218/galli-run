import {presets,timeLabel} from './weather.js'

const $=id=>document.getElementById(id)
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const filter={natural:'none',warm:'sepia(.32) saturate(1.27) contrast(1.06)',mono:'grayscale(1) contrast(1.17)'}
const skies=Object.keys(presets)

// Sweep both the pan and the boom. A wall can't be skipped even with a
// single large drag. Above the roofs the lens can orbit a flying aircraft.
function sweep(index,a,b,foot){
  const n=Math.ceil(Math.hypot(...a.map((v,i)=>v-b[i]))/.2)
  let point=a
  for(let i=1;i<=n;i++){
    const [x,y,z]=a.map((v,j)=>v+(b[j]-v)*i/n)
    // The aircraft height map treats a spire as a solid column to the
    // street. Within the tower use actual interior walls and terraces.
    const inside=foot!=null&&index.interior?.(x,z)
    if(inside?y<foot+.25||index.inside(x,z,.2,null,foot):y<index.level(x,z)+.29||index.hit(x,z,y-.18,.23)!==null)break
    point=[x,y,z]
  }
  return point
}
export function studio({world,session,index,prefs,weather,place,release,resume}){
  const dialog=$('photo'),pad=$('viewfinder'),canvas=$('world'),live=$('livePhoto')
  const pointers=new Map(),lens={}
  let state,original,mode,yaw,tilt,dist,across,lift,pan=false,caption
  function edit(open){
    $('photoPanel').hidden=!open
    $('editPhoto').setAttribute('aria-expanded',String(open))
  }
  function compose(){
    const [x,z]=state.pos,y=state.y+(state.ride?.type==='air'?1.5:1.04)
    const sn=Math.sin(yaw),cs=Math.cos(yaw),radius=dist*Math.cos(tilt)
    const foot=state.interior?state.y:null
    const at=sweep(index,[x,y,z],[x+across*cs,y+lift,z+across*sn],foot)
    const end=[at[0]-radius*sn,Math.min(y+18,at[1]+dist*Math.sin(tilt)),at[2]+radius*cs]
    lens.eye=sweep(index,at,end,foot)
    // When standing flush against a wall, turn in place.
    lens.at=lens.eye===at?[at[0]+sn,at[1]-Math.sin(tilt),at[2]-cs]:at
    lens.changed=true
  }
  function reset(){
    const type=state.ride?.type
    dist=type==='air'?16:type==='car'?8:type==='bike'?5:3.8
    if(innerWidth<innerHeight&&type)dist*=1.35
    yaw=world.yaw;tilt=.23;across=lift=0
    $('fov').value=48;$('fov').oninput();compose()
  }
  function look(){
    canvas.style.filter=filter[prefs.look]
    for(const b of $('looks').children)b.setAttribute('aria-pressed',String(b.dataset.look===prefs.look))
  }
  function clock(h){
    $('photoTime').value=Math.floor(h*60+1e-7)
    $('photoHour').textContent=timeLabel(h)
  }
  function setSky(i){
    $('photoWeather').value=i
    const key=skies[i]
    $('weatherLabel').textContent=key==='sun'?'Clear':key[0].toUpperCase()+key.slice(1)
  }
  function open(){
    if(dialog.open)return
    $('guide').close()
    if($('skyControls').matches(':popover-open'))$('skyControls').hidePopover()
    release();state=session.state();original=world.clock();mode=weather()
    caption=place(state).split(' · ').at(-1)
    live.checked=false;$('hidePlayer').checked=lens.hide=false
    $('photoStatus').textContent='';pan=false;$('panPhoto').setAttribute('aria-pressed','false')
    world.setTime(original.hour,'paused',true);clock(original.hour)
    setSky(Math.max(0,skies.indexOf(mode)))
    reset();look();edit(innerWidth>=1000&&innerHeight>=590)
    $('stage').classList.add('shooting');dialog.showModal();pad.focus()
  }
  function close(){
    if(!dialog.open)return
    pointers.clear();dialog.close();$('stage').classList.remove('shooting')
    canvas.style.filter=''
    world.restoreSky(original,presets[mode])
    resume()
  }
  function draw(dt){
    world.draw(state,live.checked?dt:0,lens)
    if(live.checked)clock(world.clock().hour)
  }
  function zoom(k){dist=clamp(dist*k,1,36);compose()}
  function move(dx,dy,shift){
    if(shift){
      const unit=dist*Math.tan(lens.fov*Math.PI/360)*2/canvas.clientHeight
      across=clamp(across-dx*unit,-7,7);lift=clamp(lift+dy*unit,-5,8)
    }else{
      yaw-=dx*.007;tilt=clamp(tilt+dy*.006,-1.24,1.44)
    }
    compose()
  }
  const span=()=>{
    const [a,b]=pointers.values()
    return Math.max(2,Math.hypot(a.x-b.x,a.y-b.y))
  }
  pad.oncontextmenu=e=>e.preventDefault()
  pad.onpointerdown=e=>{
    if(pointers.size>=2)return
    pad.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  }
  pad.onpointermove=e=>{
    const p=pointers.get(e.pointerId)
    if(!p)return
    const dx=e.clientX-p.x,dy=e.clientY-p.y,prev=pointers.size===2&&span()
    p.x=e.clientX;p.y=e.clientY
    if(prev){zoom(prev/span());move(dx/2,dy/2,true)}
    else move(dx,dy,pan||e.shiftKey||e.buttons===2)
  }
  pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>pointers.delete(e.pointerId)
  pad.addEventListener('wheel',e=>{
    e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.0016,-.5,.5)))
  },{passive:false})
  pad.onkeydown=e=>{
    const step={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key]
    if(step){move(...step,pan||e.shiftKey);e.preventDefault()}
    if(['+','=','-'].includes(e.key))zoom(e.key==='-'?1.14:1/1.14)
  }
  $('panPhoto').onclick=()=>{pan=!pan;$('panPhoto').setAttribute('aria-pressed',String(pan));pad.focus()}
  $('editPhoto').onclick=()=>edit($('photoPanel').hidden)
  $('resetPhoto').onclick=reset
  $('exitPhoto').onclick=close
  dialog.oncancel=e=>{e.preventDefault();close()}
  $('hidePlayer').onchange=e=>{lens.hide=e.target.checked;lens.changed=true}
  $('fov').oninput=()=>{
    lens.fov=+$('fov').value;lens.changed=true;$('fovLabel').textContent=lens.fov+'°'
  }
  $('photoTime').oninput=e=>{
    const hour=+e.target.value/60
    world.setTime(hour,live.checked?'cycle':'paused',true);clock(hour);lens.changed=true
  }
  live.onchange=()=>world.setTime(world.clock().hour,live.checked?'cycle':'paused',true)
  $('photoWeather').oninput=e=>{
    const i=+e.target.value
    setSky(i);world.setWeather(presets[skies[i]],true);lens.changed=true
  }
  for(const b of $('looks').children)b.onclick=()=>{prefs.look=b.dataset.look;look()}
  $('savePhoto').onclick=async()=>{
    const btn=$('savePhoto'),status=$('photoStatus')
    btn.disabled=true;status.textContent='Saving…'
    try{
      const w=canvas.clientWidth,h=canvas.clientHeight,ratio=world.stats().scale
      const scale=matchMedia('(pointer:coarse)').matches?ratio:2
      const print=document.createElement('canvas'),was=world.inner(1)
      try{
        if(scale!==ratio)world.resize(w,h,scale)
        // Copy before WebGL discards the drawing buffer at frame end.
        lens.changed=true;draw(0);print.width=canvas.width;print.height=canvas.height
        const c=print.getContext('2d',{alpha:false})
        const native='filter' in c
        if(native)c.filter=filter[prefs.look]
        c.drawImage(canvas,0,0)
        if(native)c.filter='none'
        else if(prefs.look!=='natural')grade(c,prefs.look)
        if($('caption').checked){
          const px=Math.max(12,Math.round(Math.min(w,h)*.019))*scale
          c.font='600 '+px+'px DM, sans-serif';c.fillStyle='#fff6e0'
          c.shadowColor='#110a05';c.shadowBlur=px*.28;c.shadowOffsetY=px*.06
          c.fillText('Galli Run · '+caption,px*1.35,print.height-px*1.25,print.width-px*3)
        }
      }finally{
        world.inner(was)
        if(scale!==ratio){world.resize(w,h,ratio);draw(0)}
      }
      const blob=await new Promise(resolve=>print.toBlob(resolve,'image/png'))
      const url=URL.createObjectURL(blob),link=document.createElement('a')
      link.download='Galli Run - '+caption.replace(/[/\\]/g,'-')+'.png';link.href=url;link.click()
      setTimeout(()=>URL.revokeObjectURL(url),30000)
      status.textContent=print.width+' × '+print.height+' PNG'
    }catch(err){status.textContent='Could not save. Try again.';console.error(err)}
    finally{btn.disabled=false}
  }
  return {open,close,draw,get active(){return dialog.open},lens}
}

// Older WebKit builds support CSS filters but omit Canvas2D.filter. Apply
// the matching monochrome or sepia/saturation matrix only at export.
function grade(c,style){
  const frame=c.getImageData(0,0,c.canvas.width,c.canvas.height),p=frame.data
  for(let i=0;i<p.length;i+=4){
    const r=p[i],g=p[i+1],b=p[i+2]
    if(style==='mono'){
      p[i]=p[i+1]=p[i+2]=(.2126*r+.7152*g+.0722*b-127.5)*1.17+127.5
    }else{
      const x=.68*r+.32*(.393*r+.769*g+.189*b)
      const y=.68*g+.32*(.349*r+.686*g+.168*b)
      const z=.68*b+.32*(.272*r+.534*g+.131*b)
      const d=.27*(.213*x+.715*y+.072*z)
      p[i]=(1.27*x-d-127.5)*1.06+127.5
      p[i+1]=(1.27*y-d-127.5)*1.06+127.5
      p[i+2]=(1.27*z-d-127.5)*1.06+127.5
    }
  }
  c.putImageData(frame,0,0)
}
