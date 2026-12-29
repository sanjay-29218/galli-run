// Elbow room: nobody walks through the player or through one another.
// `w.at` is the place on someone's own line; `w.shove` carries them off it and
// fades once the way is clear. It is kept from frame to frame, so a person who
// is bumped goes round and never swaps sides through the body.
import {alongBody} from './death.js'
import {footfall} from './footwork.js'
import {progress} from './bump.js'
export const TOUCH=.62,CLEAR=.8
const PAIR=.5,SLOW=1.7,FAST=4.6
const settled=w=>!!w.job?.seat
// Squared distance to the nearest other person.
function room(w,list,x,z){
  let best=1e9
  for(const o of list)if(o!==w&&o.live&&o.at)best=Math.min(best,(x-o.at[0])**2+(z-o.at[1])**2)
  return best
}
// Sweep each recovery step. Try the other shoulder, then the length of
// the lane. At a dead end the walker must be able to plant a foot and stop.
function stagger(w,list,p,open,b,dt,x,z){
  const retreat=b.retreat?Math.min(dt,Math.max(0,b.t-b.retreat))*1.95:0
  let left=b.distance*(progress(b,b.t)-progress(b,Math.max(0,b.t-dt)))+retreat
  while(left>1e-6){
    const step=Math.min(.085,left)
    let k=0
    for(;k<5;k++){
      const across=k===2?0:k>2?1:retreat?.22:b.down?.64:b.rank?.72:.92
      const side=b.laneSide||b.side,sign=k===1||k===4?-side:side,along=Math.sqrt(1-across*across)
      const u=x+(b.fx*along+b.fz*sign*across)*step,v=z+(b.fz*along-b.fx*sign*across)*step
      if((u-p[0])**2+(v-p[1])**2<.59**2||!open(u,v)||room(w,list,u,v)<.43**2)continue
      if(b.down){
        // The prone body extends beyond its standing footprint.
        const dx=.84*b.fx,dz=.84*b.fz
        if(!open(u+dx,v+dz)||!open(u-dx,v-dz)||
          room(w,list,u+dx,v+dz)<.43**2||room(w,list,u-dx,v-dz)<.43**2)continue
      }
      b.laneSide=sign;x=u;z=v;break
    }
    if(k===5)break
    left-=step
  }
  w.at[0]=x;w.at[1]=z
}
export function elbow(w,list,p,walking,dt,open,manual=false){
  const s=w.shove??=[0,0],a=w.at
  const base=w.base??=[a[0],a[1]],sx=a[0]-base[0],sz=a[1]-base[1],hop=Math.hypot(sx,sz)
  // Where they stood a moment ago: with no room to step aside they wait there.
  const fresh=w.newPose||hop>5,wx=base[0]+s[0],wz=base[1]+s[1]
  if(w.held>-1)w.held-=dt
  // Someone who was given a new place starts there afresh. A corner where one
  // line ends beside the next is walked, not hopped.
  if(fresh)s[0]=s[1]=w.side=0
  else if(hop>.09+dt*2.5){s[0]-=sx;s[1]-=sz}
  base[0]=a[0];base[1]=a[1]
  if(settled(w)||dt<=0){a[0]+=s[0];a[1]+=s[1];return}
  const far=Math.hypot(s[0],s[1]),fade=far?Math.max(0,1-dt*Math.min(3,1.4/far)):0,bx=a[0],bz=a[1]
  let x=bx+s[0]*fade,z=bz+s[1]*fade
  const b=w.reaction
  if(b&&!b.watch){
    stagger(w,list,p,open,b,dt,bx+s[0],bz+s[1])
    x=a[0];z=a[1]
  }else if(b){
    x=bx+s[0];z=bz+s[1]
    if(b.shock&&b.t>.35){
      const dx=x-b.x,dz=z-b.z,r=Math.hypot(dx,dz)||1
      const k=Math.min(1.65*dt,Math.max(0,2.85-r))/r
      if(k&&open(x+dx*k,z+dz*k)){x+=dx*k;z+=dz*k}
    }
  }
  // Do not drift back onto someone still in the way.
  if(!b&&walking&&(x-p[0])**2+(z-p[1])**2<CLEAR**2){x=bx+s[0];z=bz+s[1]}
  const x0=x,z0=z
  let close=false
  for(const o of list){
    if(o===w||!o.live||!o.at)continue
    let dx=x-o.at[0],dz=z-o.at[1]
    if(o.dead){
      const a=alongBody(o.dead,x,z)
      dx-=a*o.dead.dx;dz-=a*o.dead.dz
    }
    const d2=dx*dx+dz*dz,need=o.dead?.69:w.beside&&o.beside?.4:PAIR
    if(d2>=need*need)continue
    close=true
    const d=Math.sqrt(d2)||.001,push=Math.min((need-d)*(o.dead||settled(o)?1:.55),(o.dead?2.45:SLOW)*dt)
    // Two who meet head on both keep left.
    const nx=d2?dx/d:Math.sin(w.id),nz=d2?dz/d:Math.cos(w.id),turn=.8
    x+=(nx-turn*nz)*push;z+=(nz+turn*nx)*push
  }
  let touching=false
  if(walking){
    const dx=x-p[0],dz=z-p[1],d=Math.hypot(dx,dz)
    const reach=b&&!b.watch ? .6 : manual?TOUCH:TOUCH+.1
    if(d<reach){
      touching=true
      const nx=d>.001?dx/d:Math.sin(w.id),nz=d>.001?dz/d:Math.cos(w.id)
      // The side is chosen once: the one they already lean to, seen along
      // the way the two are moving past each other.
      const mx=walking[0]*dt-sx,mz=walking[1]*dt-sz
      if(!w.side)w.side=b&&!b.watch?-b.side:nx*mz-nz*mx>0?1:-1
      const pace=Math.min(FAST,.9+Math.hypot(walking[0],walking[1])*.75)*dt
      const lean=d<TOUCH?1.1:.6
      let free=false
      for(let k=0;k<2&&!free;k++){
        const side=k?-w.side:w.side,u=nx-nz*side*lean,v=nz+nx*side*lean,l=pace/Math.hypot(u,v)
        let a=x+u*l,b=z+v*l
        const r=Math.hypot(a-p[0],b-p[1])
        if(r<TOUCH){a=p[0]+(a-p[0])*TOUCH/r;b=p[1]+(b-p[1])*TOUCH/r}
        if(open(a,b)&&room(w,list,a,b)>=.38**2){free=true;w.side=side;x=a;z=b}
      }
      if(!free){
        x=x0;z=z0
        if(!fresh&&(wx-p[0])**2+(wz-p[1])**2>(x-p[0])**2+(z-p[1])**2){x=wx;z=wz}
        w.held=.6
      }
    }
  }
  if(!touching){
    if((x-p[0])**2+(z-p[1])**2>1.7)w.side=0
    if((x!==x0||z!==z0)&&!open(x,z)){
      x=x0;z=z0
      if(!fresh&&open(wx,wz)&&room(w,list,wx,wz)>room(w,list,x,z)){x=wx;z=wz;w.held=.6}
      // Side by side on one line with a wall next to them: the other goes first.
      else if(!w.still){
        for(let i=0;i<list.length;i++){
          const o=list[i]
          if(o.id<w.id&&o.live&&o.at&&!o.still&&!o.job&&!(o.held>0)&&(x-o.at[0])**2+(z-o.at[1])**2<.09){w.held=.6;break}
        }
      }
    }
  }
  // A safe offset at one street corner can run into the next facade.
  if(!fresh&&walking&&(x-wx)**2+(z-wz)**2>(8*dt)**2){
    const k=8*dt/Math.hypot(x-wx,z-wz)
    const u=wx+(x-wx)*k,v=wz+(z-wz)*k
    if((u-p[0])**2+(v-p[1])**2>=.55**2&&open(u,v)&&room(w,list,u,v)>=.34**2){x=u;z=v}
  }
  if(!fresh&&(s[0]||s[1])&&!open(x,z)&&open(wx,wz)){
    x=wx;z=wz;w.held=.4
  }
  // Two companions can both choose the same gap beside a stopped player.
  // If the wall/player correction undid their separation, wait at the last
  // clear footfall or take a short step into the widest remaining gap.
  if(close&&!fresh&&room(w,list,x,z)<.35**2){
    let best=room(w,list,x,z)
    const step=Math.min(.09,dt*3)
    for(let k=0;k<=8;k++){
      const u=k?wx+step*Math.cos(k*Math.PI/4):wx,v=k?wz+step*Math.sin(k*Math.PI/4):wz
      if(walking&&(u-p[0])**2+(v-p[1])**2<.58**2)continue
      const gap=room(w,list,u,v)
      if(gap<=best||!open(u,v))continue
      x=u;z=v;best=gap;w.held=.25
      if(gap>=.35**2)break
    }
  }
  w.footstep=!fresh&&!b&&!w.job?.route&&w.root?._rotY!=null&&
    (!walking||w.rest>0||w.jump>0||Math.abs(w.off2?.[0]||0)+Math.abs(w.off2?.[1]||0)>.01)
  if(w.footstep){
    footfall(w,x,z,dt,open,walking?p:null,TOUCH)
    x=a[0];z=a[1]
  }else{
    if(w.pace!=null&&!b&&!fresh&&!w.cross&&!w.job)w.player.crossFade(w.still||w.waiting?'idle':'walk',.15,(w.speed||w.natural)/w.natural)
    w.pace=null
  }
  s[0]=x-bx;s[1]=z-bz
  a[0]=x;a[1]=z
}
