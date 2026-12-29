import {BIKES} from './ride.js'

// Distance to the segment from heels to shoulders. The player and traffic
// ignore it, but a walker needs the full length when choosing a side.
export function alongBody(d,x,z){
  return Math.max(-.75,Math.min(.74,(x-d.x)*d.dx+(z-d.z)*d.dz))
}
export function vehicleDamage(kind,car,speed,hp){
  const cycle=kind==='cycle'||kind==='rickshaw'||BIKES[kind]?.family==='cycle'
  if(speed<6)return 0
  if(!cycle&&speed*3.6>=(car?40:48))return hp
  return Math.min(cycle?hp-1:hp,Math.round((speed-4)*(cycle?2.2:car?5.6:4.4)))
}

// Pick the landing once, in the direction of travel if there's room. At
// walls or stair risers try shorter throws and turn along the contour.
export function landing(index,at,yaw,h,range,ground=index.level){
  const x0=at[0],z0=at[1],start=ground(x0,z0),side=Math.random()<.5?-1:1
  let best=Infinity,x=x0,z=z0,angle=h,y=start
  for(const turn of [0,.34,-.34,.72,-.72,1.08,-1.08,1.57,-1.57,2,-2,2.6,-2.6,Math.PI]){
    const a=h+turn*side,dx=Math.sin(a),dz=-Math.cos(a)
    let far=0,prev=start
    for(let i=1,n=Math.max(1,Math.ceil(range/.19));i<=n;i++){
      const d=i*range/n,u=x0+d*dx,v=z0+d*dz
      if(index.inside(u,v,.27)||index.wet(u,v))break
      const level=ground(u,v)
      if(Math.abs(level-prev)>.35)break
      far=d;prev=level
    }
    for(let k=0;k<=3;k++){
      const r=far*(1-k/3),u=x0+r*dx,v=z0+r*dz,base=ground(u,v)
      let score=Math.abs(turn)*.18+(range-r)*.26
      if(score>=best)continue
      for(let j=-3;j<=3;j++){
        const px=u+dx*j*.28,pz=v+dz*j*.28
        if(index.inside(px,pz,j===0||j===1?.53:.26)||index.wet(px,pz)){score+=10;break}
        score+=Math.abs(ground(px,pz)-base)*3
      }
      if(score<best){best=score;x=u;z=v;angle=a;y=base}
    }
    if(best<.045)break
  }
  const front=Math.cos(angle-yaw)>.35,face=front?angle:angle+Math.PI
  const dx=Math.sin(angle),dz=-Math.cos(angle),across=front?1:-1
  const support=s=>{
    const u=x+dx*.24+dz*.42*s*across,v=z+dz*.24-dx*.42*s*across
    return Math.max(-.2,Math.min(.23,ground(u,v)-y))
  }
  const left=support(1),right=support(-1)
  return {left,right,steps:Math.max(Math.abs(left),Math.abs(right))>.1,x0,z0,x,z,y,start,dx,dz,side,front,
    yaw,turn:Math.atan2(Math.sin(face-yaw),Math.cos(face-yaw)),roll:Math.random(),bend:Math.random(),
    action:'dead',weight:1,t:0,thrown:range>1.5,fall:.55+Math.min(.38,range*.09),lift:Math.max(0,range-.54)*.21}
}
export function settle(w,dt){
  const d=w.dead
  d.t+=dt
  if(d.rest)return
  // Clear the bonnet at impact, then lose horizontal speed as the body rolls.
  const t=Math.min(1,d.t/d.fall),k=d.thrown?1-(1-t)**4:t*(1.74-.74*t)
  w.at[0]=d.x0+(d.x-d.x0)*k;w.at[1]=d.z0+(d.z-d.z0)*k
  w.yaw=d.yaw+d.turn*t*t*(3-2*t)
  d.level=d.start+(d.y-d.start)*k
  if(t===1)d.rest=true
}
export function recycle(w){
  w.dead=w.reaction=w.lastLine=w.shove=w.base=w.escape=w.cross=w.task=w.sees=null
  w.stained=w.live=w.root.visible=w.contact=false;w.newPose=true
  w.injury=null;w.immune=w.bumps=w.jump=w.hop=w.twist=w.skip=0;w.lastBump=-Infinity
}
