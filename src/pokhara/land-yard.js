// Behind a Pokhara garden wall: lawn, flower beds, vegetables, potted plants, a papaya or banana
// in the corner and bougainvillea falling over the wall into the street.
import {yard as plain} from '../land-yard.js'
import {planter} from '../houses-fittings.js'
import {later,bed,bougain,banana,papaya,poinsettia,tuft} from './plants.js'
import {tint} from '../batch.js'
export function yard(b,at,w,d,a,s){
  if(s%5===4)plain(b,at,w,d,a,s)
  if(w<2.6)return
  // Lawns on both sides of the drive.
  for(const k of [-1,1]){
    const x0=k*1.62,x1=k*(w-.24)
    if(Math.abs(x1-x0)>.7){
      const q=[at(x0,d-3.1),at(x1,d-3.1),at(x1,d-.2),at(x0,d-.2)]
      b.cut((k>0?q:q.reverse()).map(p=>[...p,.03,p[0]/2.5,p[1]/2.5]),0xf0ffe0,45)
      later(b,()=>bed(b,(u,v)=>at(k>0?x0+u:x1+u,d-.95+v),0,Math.abs(x1-x0)-.1,0,.68,s+k))
    }
  }
  for(let i=0;i<4;i++)planter(b,(u,v)=>at(-1.62+(i&1)*3.24+u*.1,d-1.4-(i>>1)*.8+v),0,0,.03,s+i)
  // Over the front wall, seen from the road.
  const n=s%3===0?1:s%3===1?2:0
  for(let i=0;i<n;i++){
    const k=i?-1:1,u=k*(w*.62+.4)
    later(b,()=>bougain(b,(x,y)=>at(x,d+y),u,.7,2.35,1.7,s*3+i,true))
  }
  const [x,z]=at((s&1?1:-1)*(w-.8),d-2.7)
  later(b,()=>s%4===0?banana(b,x,z,.95,s):s%4===1?papaya(b,x,z,1,s):s%4===2?poinsettia(b,x,z,1.15,s):tuft(b,x,z,.8,s))
}
