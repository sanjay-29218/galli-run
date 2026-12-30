import {lookout} from './lookout.js'
// What one can do inside: ring a bell, light a lamp, sit, turn a wheel, look closely.
// main.js asks `update` once per picture and passes the key E on to `act`.
const REST={bell:3,lamp:2,look:1,sit:2,wheel:1.5,glasses:.18,lean:.18,leave:.18}
export function doings(list,Batch){
  const deck=lookout()
  const acts=list.flatMap(p=>p.acts),lit=new Map()
  let button=null,shown=null,now=null,wait=0,kit=null
  function nearest(x,z,y){
    let best=null,score=Infinity
    for(const a of acts){
      const dx=a.at[0]-x,dz=a.at[1]-z
      if(dx>3||dx<-3||dz>3||dz<-3||Math.abs(a.y-y)>1.1)continue
      const d=Math.hypot(dx,dz)
      if(d<=a.r&&d<score){best=a;score=d}
    }
    return best
  }
  function show(a){
    if(a===shown)return
    shown=a
    if(!button){
      if(!a)return
      button=document.createElement('button')
      button.id='insideAct'
      button.style.cssText='pointer-events:auto;min-height:52px;max-width:330px;padding:7px 20px 6px 10px;gap:12px;display:flex;align-items:center;text-align:left;border-radius:4px;font:400 21px/1.15 var(--sign);color:var(--chuna);background:var(--plate-2);border:2px solid var(--brass)'
      const key=document.createElement('kbd')
      key.textContent='E'
      key.style.cssText='font:800 14px/1 DM,sans-serif;color:var(--lac);background:var(--chuna);border-radius:4px;padding:7px 10px 6px'
      if(document.querySelector('.touch'))key.hidden=true
      button.append(key,document.createElement('span'))
      button.onclick=()=>act()
      document.getElementById('actions')?.append(button)
    }
    button.style.display=a?'flex':'none'
    if(a)button.lastChild.textContent=a.label
  }
  // A flame on the lamp stand, in the city's own surface so that nothing has to compile.
  function flame(a){
    const n=lit.get(a)??0
    if(!a.flame||!kit?.flames||n>=12)return
    lit.set(a,n+1)
    const b=new Batch(),t=n*2.4,r=.07+.012*n,[x,z,y]=a.flame
    b.drum(x+r*Math.cos(t),z+r*Math.sin(t),y,.03,.03,0xa06c42,56,.045,8)
    b.drum(x+r*Math.cos(t),z+r*Math.sin(t),y+.03,.014,.07,0xffc650,89,0,5)
    kit.flames(b)
  }
  function act(){
    const a=now
    if(!a||!kit||wait>performance.now())return false
    wait=performance.now()+1000*(REST[a.kind]??1)
    if(deck.use(a,kit))return true
    kit.notify(a.text,a.kind==='look'?7000:3600)
    if(a.kind==='bell'){kit.play('ghanta');kit.gesture('pray')}
    else if(a.kind==='lamp'){flame(a);kit.gesture('namaste')}
    else if(a.kind==='sit')kit.gesture('sit')
    else if(a.kind==='wheel'){kit.play('wheel');for(const w of a.wheels??[])kit.spin(...w)}
    return true
  }
  return {
    acts,nearest,act,
    draw(s,...args){if(kit)deck.draw(s,kit,...args)},
    // `tools` = {notify,play,gesture,flames}; `busy` when E already means something else.
    update(s,busy,tools){
      kit??=tools
      now=busy||s.ride||s.airborne||s.auto||s.speed>5?null:nearest(s.pos[0],s.pos[1],s.y)
      now=deck.prompt(s,busy,now,kit)
      show(now)
    }
  }
}
