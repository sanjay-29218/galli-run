// Level ground on a slope. The game lifts every corner by the terrain under it, which would
// tilt a wide court. `leveled` gives a batch whose y=0 lies at one height above the lake
// everywhere; `over` gives a floor at such a height as metres above the local ground.
import {rise,terrainOn} from '../../terrain.js'
export const over=(x,z,H,flat)=>H-(terrainOn?rise(x,z):flat)
export function leveled(b,H,flat){
  const o=Object.create(b),lift=(x,z)=>H-(terrainOn?rise(x,z):flat)
  o.vert=(p,h,...rest)=>b.vert(p,h+lift(p[0],p[1]),...rest)
  // Carvings go straight into the stream.
  o.data={push:(x,y,z,...rest)=>b.data.push(x,y+lift(x,z),z,...rest),get length(){return b.data.length}}
  return o
}
// A straight flight between two heights. Draws solid steps down to `foot`.
export function flight(from,to,w,y0,y1,n){
  const dx=to[0]-from[0],dz=to[1]-from[1],L=Math.hypot(dx,dz),t=[dx/L,dz/L],a=Math.atan2(dz,dx)
  const at=(u,v=0)=>[from[0]+t[0]*u-t[1]*v,from[1]+t[1]*u+t[0]*v]
  return {at,a,L,
    height(x,z){
      const X=x-from[0],Z=z-from[1],u=X*t[0]+Z*t[1],v=Z*t[0]-X*t[1]
      return u<0||u>L||Math.abs(v)>w/2?null:y0+(y1-y0)*Math.min(n,1+Math.floor(u*n/L))/n
    },
    draw(b,near,foot,c=0xc9c6be){
      const m=near?n:Math.min(n,5)
      for(let i=1;i<=m;i++){
        const y=y0+(y1-y0)*i/m,u=(i-.5)*L/m
        b.box(...at(u),L/m,w,foot,y-foot,i%2?c:0xbdbab2,a,53,54)
        if(near)b.wall(at((i-1)*L/m-.012,-w/2),at((i-1)*L/m-.012,w/2),y-.045,y,0xe4e0d6,54,w,.05)
      }
    }
  }
}
