// A mown winter field with the places where people run, stand and pack worn down to red earth.
// The mapped outline is cut into three-metre pieces so that the wear can change inside it; the
// shader (torrent.js, id 125) breaks its edge up into tufts.
import {ShapeUtils,Vector2} from 'three'
// Keeps the part of a polygon on one side of an axis-parallel line.
const half=(poly,d,at,s)=>{
  const out=[]
  poly.forEach((p,i)=>{
    const q=poly[(i+1)%poly.length],a=(p[d]-at)*s,b=(q[d]-at)*s
    if(a>=0)out.push(p)
    if(a>=0!==b>=0){const t=a/(a-b);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
  })
  return out
}
// `wear(x,z)`: 0 grass, 1 bare earth.
export function field(b,ring,wear,{y=.05,cell=3,tint=0xffffff}={}){
  const [xs,zs]=[0,1].map(d=>ring.map(p=>p[d])),x0=Math.min(...xs),x1=Math.max(...xs),z1=Math.max(...zs)
  for(let x=x0;x<x1;x+=cell){
    const strip=half(half(ring,0,x,1),0,x+cell,-1)
    if(strip.length<3)continue
    for(let z=Math.min(...zs);z<z1;z+=cell){
      const p=half(half(strip,1,z,1),1,z+cell,-1)
      if(p.length<3)continue
      const list=p.map(q=>new Vector2(...q))
      if(!ShapeUtils.isClockWise(list)){p.reverse();list.reverse()}
      for(const t of ShapeUtils.triangulateShape(list,[]))for(const k of t){const q=p[k];b.vert(q,y,tint,125,wear(...q),0,[0,1,0])}
    }
  }
}
// Rounded patches [x, z, half length, half width, angle, how bare].
export const patches=(list,base=.1)=>(x,z)=>{
  let w=base
  for(const [u,v,l,h,a,k=1] of list){const dx=x-u,dz=z-v,C=Math.cos(a),S=Math.sin(a);w=Math.max(w,k*Math.exp(-1.1*(((dx*C+dz*S)/l)**2+((dz*C-dx*S)/h)**2)))}
  return w
}
