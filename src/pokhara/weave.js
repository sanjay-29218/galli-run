// Auto among the traffic of Pokhara: it follows what drives, passes what stands and waits for
// what comes the other way. `clear(from,to,r)` says whether the way there is free of walls.
const clip=(n,a,b)=>Math.max(a,Math.min(b,n))
export function weave(cars,s,to,width,length,clear){
  const [x,z]=s.pos,h=Math.atan2(to[0]-x,z-to[1]),fx=Math.sin(h),fz=-Math.cos(h),v=Math.max(0,s.ride.v),reach=7+v*1.7
  let first=null,gap=reach
  const spots=[]
  for(const c of cars){
    const dx=c.x-x,dz=c.z-z
    if(dx*dx+dz*dz>45**2)continue
    const along=dx*fx+dz*fz,side=-dx*fz+dz*fx,same=c.fx*fx+c.fz*fz,half=Math.abs(same)*c.w+(1-Math.abs(same))*c.l
    const o={c,along,side,same,half,speed:c.speed??0,free:along-c.l-length/2};spots.push(o)
    if(along>0&&o.free<gap&&Math.abs(side)<width/2+half+.3){gap=o.free;first=o}
  }
  if(!first)return null
  const {along,side,half,speed,same}=first
  if(speed>.8&&same>.3)return {to,want:Math.max(0,speed*same+(gap-2.5)*.7)}
  // Past it on the right, or on the left where the right is walled or taken.
  for(const dir of [1,-1]){
    const u=side+dir*(half+width/2+.55),ahead=Math.max(2.5,along-first.c.l*.4),p=[x+fx*ahead-fz*u,z+fz*ahead+fx*u]
    if(!clear(s.pos,p,width/2+.1))continue
    if(spots.some(o=>o!==first&&o.along>0&&o.along<along+first.c.l+(o.same<-.3&&o.speed>.8?10+o.speed*2.6:length+2)&&Math.abs(o.side-u)<o.half+width/2+.15))continue
    return {to:p,want:clip(1.6+gap*.8,1.8,5)}
  }
  return {to,want:gap<2.2?0:clip((gap-1.8)*.8,0,6),waits:true}
}
// Lamp posts, trees and stalls near the vehicle. `near(x,z)` tells of those within two metres
// of a point, as [x, z, radius]; the answer is kept until the vehicle has moved on.
export function standing(near){
  let list=[],x0=1e9,z0=1e9
  return {
    look([x,z]){
      if((x-x0)**2+(z-z0)**2<9)return
      const seen=new Set();list=[];x0=x;z0=z
      for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)if(i*i+j*j<40)for(const o of near(x+i*2.4,z+j*2.4)){
        const k=Math.round(o[0]*8)*1e6+Math.round(o[1]*8)
        if(!seen.has(k)){seen.add(k);list.push([o[0],o[1],o[2]])}
      }
    },
    // Does one of them stand in the lane `r` to either side of the line from a to b?
    hit(a,b,r){
      const dx=b[0]-a[0],dz=b[1]-a[1],d2=dx*dx+dz*dz
      for(const [x,z,w] of list){
        const t=d2>.01?((x-a[0])*dx+(z-a[1])*dz)/d2:0
        if(d2>.01&&t<=0)continue
        const u=Math.min(1,t)
        if((a[0]+dx*u-x)**2+(a[1]+dz*u-z)**2<(r+w)**2)return true
      }
      return false
    }
  }
}
