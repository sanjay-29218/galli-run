// Iron railings and small stone works round the falls, the caves and the gorge.
import {length,mix} from './places/site.js'
// Posts, two rails and upright bars along a line of points. `y(p)` lifts it off the ground.
export function fence(b,points,near,{h=1.15,tint=0x33463e,gap=.15,post=1.8,y=0,id=56}={}){
  const at=typeof y==='function'?y:()=>y
  for(let i=1;i<points.length;i++){
    const p=points[i-1],q=points[i],d=length(p,q),n=Math.max(1,Math.round(d/post)),dx=(q[0]-p[0])/d,dz=(q[1]-p[1])/d
    for(let k=i===1?0:1;k<=n;k++){const c=mix(p,q,k/n);b.box(...c,.055,.055,at(c)-.15,h+.2,tint,Math.atan2(dz,dx),id,id)}
    for(const [r,w] of near?[[h,.045],[.14,.03]]:[[h,.05]])for(let k=0;k<n;k++){const a=mix(p,q,k/n),c=mix(p,q,(k+1)/n);b.beam(a,c,at(a)+r,at(c)+r,w,tint,id)}
    if(!near)continue
    const m=Math.round(d/gap)
    for(let k=0;k<m;k++){
      const c=mix(p,q,(k+.5)/m),f=at(c),w=.011
      b.quad([[[c[0]-dx*w,c[1]-dz*w],f+.13],[[c[0]+dx*w,c[1]+dz*w],f+.13],[[c[0]+dx*w,c[1]+dz*w],f+h],[[c[0]-dx*w,c[1]-dz*w],f+h]],tint,id)
      b.quad([[[c[0]+dz*w,c[1]-dx*w],f+.13],[[c[0]-dz*w,c[1]+dx*w],f+.13],[[c[0]-dz*w,c[1]+dx*w],f+h],[[c[0]+dz*w,c[1]-dx*w],f+h]],tint,id)
    }
  }
}
// The same line as thin footprints nobody walks through.
export const barrier=(points,w=.16)=>points.slice(1).map((q,i)=>{
  const p=points[i],l=length(p,q)||1,x=-(q[1]-p[1])/l*w/2,z=(q[0]-p[0])/l*w/2
  return [[p[0]-x,p[1]-z],[q[0]-x,q[1]-z],[q[0]+x,q[1]+z],[p[0]+x,p[1]+z]]
})
