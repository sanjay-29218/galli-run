// Shared by the local player and each friend on Phewa. No boat meshes,
// timers or water disturbances until a boat is actually in view.
import {offer,hires,hire} from './rules.js'
import {jacket,models} from './models.js'
import {docks} from '../activities.js'
const {sin,cos,PI,abs,min,max}=Math

function view({scene,Group,part,hull,oars,rider,rise,host}){
  const group=new Group(),wet=new Set(),drops=[]
  scene.add(group)
  let rig,kind,remote,local
  const fixed=draw=>{
    const item=part(group,draw)
    item.update()
    return item.mesh
  }
  function clear(){
    if(rig?.spray){rig.spray.mesh.removeFromParent();rig.spray.mesh.geometry.dispose()}
    for(const child of group.children)child.geometry.dispose()
    group.clear()
    wet.clear();drops.length=0
  }
  function build(r){
    clear()
    kind=r.kind
    if(kind==='doonga'){
      fixed(b=>hull(b))
      const moving=part(group,(b,q)=>{oars(b,q);rider(b,q)})
      moving.mesh.frustumCulled=false
      return {pose:moving.update}
    }
    const rig=models[kind](fixed)
    rig.jacket=fixed(jacket)
    rig.mount={kind,seat:rig.seat,steer:0,lean:0,lift:0,v:0,roll:0,fit(female,scale){
      rig.jacket.scale.set(scale.x*(female?.88:1.04),scale.y*(female?.99:1.18),scale.z*(female?.99:1.19))
    }}
    return rig
  }
  function update(r,hide,dt,guest=false){
    group.visible=!hide
    if(hide){if(rig?.spray)rig.spray.mesh.visible=false;return}
    if(r.kind!==kind)rig=build(r)
    if(!guest&&r!==local){local=r;drops.length=0;wet.clear()}
    const [x,z]=r.pos,s=sin(r.heading),c=cos(r.heading),water=globalThis.galliWater
    const speed=abs(r.v)
    if(speed>.1)water?.stir(x+s*.6,z-c*.6,{radius:.71,power:min(.3,.09*speed),vx:s*r.v,vz:-c*r.v})
    // Transform the blade tip through the same roll and heading as the hull.
    // Drops leave the blade on extraction and fall back in world space.
    const dip=(id,u,y,v)=>{
      const a=u*cos(r.roll)-y*sin(r.roll),h=y*cos(r.roll)+u*sin(r.roll)
      const X=x-a*c+v*s,Z=z-a*s-v*c
      if(h<0){
        water?.stir(X,Z,{radius:.29,power:min(.22,.08-h),spray:.13})
        if(!guest&&!wet.has(id))host?.audio?.play('splash',{gain:.115,pan:-id*.34})
        wet.add(id)
      }else if(wet.delete(id)&&h<.31){
        for(let i=0;i<4;i++)drops.push({x:X,z:Z,h:.04+h,v:1.08+i*.27,u:s*r.v*.26+i*.14-.2,w:-c*r.v*.26+.2-i*.17})
      }
    }
    rig.pose(r,dip,dt)
    if(rig.seat){
      const seat=rig.seat
      rig.jacket.position.set(0,seat.hip[0],seat.hip[1])
      rig.jacket.rotation.set(seat.lean*.76,seat.twist??0,0,'YXZ')
      // The very same player model, clothes, hand IK and leg IK as on a bike.
      r.mount=rig.mount
      r.mount.lean=r.roll
    }
    group.position.set(x,r.y,z)
    group.rotation.set(0,PI-r.heading,r.roll,'YXZ')
    group.updateMatrixWorld(true)
    if(drops.length){
      if(!rig.spray){
        rig.spray=part(scene,b=>{
          for(const d of drops)b.blob(d.x,d.z,.03+d.h,.011,.024,.011,0xd9f5fc,50,4)
        })
        rig.spray.mesh.frustumCulled=false
      }
      for(let i=drops.length-1;i>=0;i--){
        const d=drops[i]
        d.x+=dt*d.u;d.z+=dt*d.w;d.h+=dt*d.v;d.v-=9.81*dt
        if(d.h<0)drops.splice(i,1)
      }
      rig.spray.mesh.visible=drops.length>0
      if(drops.length)rig.spray.update()
    }
  }
  // Heading and heel come from the movement buffer. Animate between packets
  // using the sender's effort. Never integrate position a second time.
  function peer(s,dt){
    if(remote?.kind!==s.ride){
      const craft=hires.find(q=>q.kind===s.ride)
      remote=craft?hire(craft):{kind:'doonga',phase:'rowing',stroke:0}
      remote.heading=s.heading
    }
    const r=remote,d=s.heading-r.heading
    r.heading=s.heading;r.pos=[s.x,s.z];r.y=s.y+rise(s.x,s.z)
    r.pull=s.stale?0:s.pitch
    r.helm=max(-1,min(1,Math.atan2(sin(d),cos(d))/dt))
    if(r.craft)r.craft.drive(r,dt,false)
    else r.stroke=(r.stroke+dt*4.15*abs(r.pull))%(2*PI)
    r.roll=s.roll;r.v=s.stale?0:s.speed
    update(r,false,dt,true)
    return r
  }
  function hide(){
    group.visible=false
    if(rig?.spray)rig.spray.mesh.visible=false
  }
  function dispose(){
    clear();group.removeFromParent()
  }
  return {update,peer,hide,dispose}
}
function chase(camera,r,yaw,pitch,inside){
  const [x,z]=r.pos,s=sin(yaw),c=cos(yaw)
  if(inside){
    // Keep the eye in the seat even while looking sideways. Leave both
    // hands in shot at the bottom of the view, as on a motorbike.
    const [hip,seat]=r.mount.seat.hip,forward=seat+.022,left=(r.craft.eye??0)-(hip+.86)*sin(r.roll)
    const X=x+forward*sin(r.heading)-left*cos(r.heading),Z=z-forward*cos(r.heading)-left*sin(r.heading)
    camera.position.set(X,r.y+hip+.87,Z)
    camera.lookAt(X+s,r.y+hip+.68-pitch,Z-c)
    return
  }
  const [back,height,aim]=r.craft.camera??[4.95,2.04,.57]
  camera.position.set(x-back*s,r.y+max(.55,height+back*pitch),z+back*c)
  const short=innerHeight<=410&&innerWidth>innerHeight
  camera.lookAt(x+1.15*s,r.y+(short?min(.7,aim):aim),z-1.15*c)
}
function nearest([x,z]){
  let best=Infinity,name
  for(const d of docks){
    const distance=Math.hypot(x-d.water[0],z-d.water[1])
    if(distance<best){best=distance;name=d.name}
  }
  return Math.round(best)+' m to '+name
}
// Alongside the stick on a narrow phone. The old position above the stick
// put Step ashore over the paddler's head. Keep the taxi and jobs usable.
let styled=false
function layout(ui,offer){
  ui.classList.toggle('hireBoat',!!offer?.craft)
  if(!offer?.craft||styled)return
  styled=true
  const style=document.createElement('style')
  style.textContent=`
    @media(max-width:600px) and (orientation:portrait){
      .touch.excursion #lower:has(#excursions.hireBoat){bottom:calc(var(--foot) + 6px)}
      .touch.excursion #excursions.hireBoat div{box-sizing:border-box;margin:0 4px 0 auto;max-width:calc(100% - 8px);translate:none;padding:6px 8px}
      .touch #lower:has(#excursions.hireBoat:not([hidden])) #jobOffer{min-height:44px;padding:8px 13px 5px;font-size:16px}
    }
    @media(max-height:410px) and (orientation:landscape){
      .touch.excursion #excursions.hireBoat div{max-width:calc(100vw - 328px);padding:5px 7px}
      .touch.excursion #excursions.hireBoat small{font-size:12px}
    }`
  ui.append(style)
}
export const boats={offer,view,chase,layout,nearest}
