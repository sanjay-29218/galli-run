// Surfaces of Pokhara's streets: asphalt and paved lanes in town, gravel and earth tracks in the
// fields, flagstone paths and stairs in the hill villages. Shapes and joints stay src/streets-mesh.js.
import * as base from '../streets-mesh.js'
import {facets} from '../terrain.js'
import {crossings} from '../junctions-map.js'
import {district,slope} from './districts.js'
import {part} from './strip.js'
export const {split,hash,frame,meshContext}=base
// The paved squares of the shared list are Kathmandu's.
export const courtSurface=()=>0
const known=new WeakMap()
export function material(l,brick){
  let id=known.get(l)
  if(id)return id
  const x=(l.a[0]+l.b[0])*.5,z=(l.a[1]+l.b[1])*.5,zone=district(x,z),r=hash((l.road??l.id)+23),steep=slope(x,z)[0]
  if(l.k>=2)id=zone==='village'&&l.w<7&&l.k===2&&r<.3?93:90
  else if(brick)id=r<.8||l.w===10?96:95
  else if(zone==='village')id=l.k===0?steep>.1||r<.6?96:94:r<.45?93:r<.7?94:r<.86?92:95
  else if(zone==='field')id=l.k===0?94:r<.32?93:r<.44?94:r<.6?95:92
  else if(zone==='lake')id=l.w>=4.45?91:l.k===0?r<.7?96:95:r<.45?96:r<.7?95:91
  else id=l.k===0?r<.4?96:95:l.w>=4.45?r<.08?93:91:r<.12?93:r<.3?91:r<.7?92:95
  known.set(l,id)
  return id
}
const side=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
export function pave(b,f,ctx,brick){
  const {l,along,across,h,d,at}=f,id=material(l,brick)
  // Lakeside's street has two lanes with one broken line whatever its width: 100 more tells the shader.
  const cafes=part(l),n=cafes?2:l.w<5.4?1:l.w>=11?4:l.way&&l.w>=9?3:2
  const paint=(Math.round(l.w*10)<<16)|((n+(cafes?100:0)+(l.way?10:0)+(l.k===3?20:0))<<8)
  let junction=0
  if(id===90)for(let j=0;j<crossings.length;j++){
    const [x,z,r]=crossings[j]
    if(Math.abs(x-l.a[0])>d+r+f.r+2||Math.abs(z-l.a[1])>d+r+f.r+2)continue
    const p=at(Math.min(d,Math.max(0,along([x,z]))))
    if(Math.hypot(x-p[0],z-p[1])<r+f.r+2){junction=(j+1)*2;break}
  }
  const draw=(poly,mark)=>facets(poly,q=>{
    const c=paint+junction+mark
    for(let i=2;i<q.length;i++){
      if(Math.abs(side(q[0],q[i-1],q[i]))<1e-7)continue
      for(const p of [q[0],q[i-1],q[i]])b.vert(p,h,c,id,across(p),along(p)+f.station)
    }
  })
  for(let poly of ctx.pieces(f)){
    if(id===90)for(const [w,s,dir] of [[f.start.width,0,-1],[f.end.width,d,1]])if(w&&poly.length>2){
      const t=s-dir*(w*.5+1),off=[]
      poly=split(poly,at(t),at(t,dir),off)
      for(const p of off)draw(p,0)
    }
    if(poly.length>2)draw(poly,1)
  }
}
