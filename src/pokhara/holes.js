// Openings in the drawn ground. The city lays fields, lawns, paths and water as triangles over
// a 32 m relief; whatever of them lies over a gorge, a shaft or a cave stair is cut away here,
// exactly along the opening, while the tile is built. A place's own rock closes the rim.
import {Batch} from '../batch.js'
const inside=(r,x,z)=>{let odd=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])odd=!odd}return odd}
// hole: {ring: convex polygon [[x,z]…], roads: true where streets go over it on a bridge}
export function opening(ring,roads=false){
  let area=0
  for(let i=0,j=ring.length-1;i<ring.length;j=i++)area+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1]
  const xx=ring.map(p=>p[0]),zz=ring.map(p=>p[1])
  return {ring:area<0?[...ring].reverse():ring,roads,x0:Math.min(...xx),x1:Math.max(...xx),z0:Math.min(...zz),z1:Math.max(...zz)}
}
export const holds=(h,x,z)=>x>=h.x0&&x<=h.x1&&z>=h.z0&&z<=h.z1&&inside(h.ring,x,z)
const V=10
function mix(a,b,t){const v=new Array(V);for(let k=0;k<V;k++)v[k]=a[k]+(b[k]-a[k])*t;v[6]=a[6];v[9]=a[9];return v}
function cut(poly,holes,from,emit){
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity,low=Infinity
  for(const p of poly){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[2]);z1=Math.max(z1,p[2]);low=Math.min(low,p[1])}
  for(let k=from;k<holes.length;k++){
    const h=holes[k]
    if(h.x0>=x1||h.x1<=x0||h.z0>=z1||h.z1<=z0||h.roads&&low>.0305)continue
    const r=h.ring,rest=[]
    let left=poly
    for(let e=0;e<r.length&&left.length>2;e++){
      const a=r[e],b=r[(e+1)%r.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])
      if(l<1e-4)continue
      const far=p=>((b[0]-a[0])*(p[2]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/l
      const inn=[],out=[]
      let p=left[left.length-1],u=far(p)
      for(const q of left){
        const v=far(q)
        if(u>1e-4&&v<-1e-4||u<-1e-4&&v>1e-4){const m=mix(p,q,u/(u-v));inn.push(m);out.push(m)}
        if(v>=-1e-4)inn.push(q)
        if(v<=1e-4)out.push(q)
        p=q;u=v
      }
      if(out.length>2&&out.some(q=>far(q)<-1e-4))rest.push(out)
      left=inn.some(q=>far(q)>1e-4)?inn:[]
    }
    if(left.length<3)continue
    for(const q of rest)cut(q,holes,k+1,emit)
    return
  }
  emit(poly)
}
// `all`: the `deep` parts of the places. Changes the batch only where something is open.
export function carve(b,all,i,j,span){
  const x=i*span,z=j*span,pad=24,holes=[],dry=[]
  for(const d of all){
    for(const h of d.holes?.()??[])if(h.x1>x-pad&&h.x0<x+span+pad&&h.z1>z-pad&&h.z0<z+span+pad)holes.push(h)
    if(d.dry&&(!d.box||d.box[0]<x+span+pad&&d.box[2]>x-pad&&d.box[1]<z+span+pad&&d.box[3]>z-pad))dry.push(d.dry)
  }
  if(!holes.length&&!dry.length)return
  const data=b.data,push=data.push,tri=[]
  let v=[]
  const emit=p=>{for(let k=2;k<p.length;k++)for(const q of [p[0],p[k-1],p[k]])push.apply(data,q)}
  data.push=function(...a){
    tri.push(a)
    if(tri.length<3)return
    v=tri.splice(0,3)
    const cx=(v[0][0]+v[1][0]+v[2][0])/3,cz=(v[0][2]+v[1][2]+v[2][2])/3,id=v[0][6]
    // The mapped river ribbon and streams that run underground.
    if(id===44&&dry.some(d=>d(cx,cz)))return
    // Whole plants, not halves of them.
    if(id>=110&&id<=112){if(!holes.some(h=>holds(h,cx,cz)))emit(v);return}
    if(Math.min(v[0][1],v[1][1],v[2][1])>.45)return emit(v)
    cut(v,holes,0,emit)
  }
}
export {Batch}
