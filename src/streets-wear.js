import {hash,frame,material,courtSurface} from './streets-mesh.js'
import {clear,bridge} from './streets-edge.js'
import {oldTown} from './towns.js'

// Speed humps and the drain slabs beside a lane: where they lie and how high. The street is
// drawn from this (streets-furniture.js) and feet and wheels stand on it (`level` in
// spatial.js). Worked out for one lane when somebody first comes to it, then kept there.
export const HUMP={half:.46,crown:.1,high:.062,low:.002,verge:.12}
export const SLAB={step:.98,first:1.5,half:.25,out:.27,high:.026}

const plain=(l,index)=>l.wear??=(()=>{
  const d=Math.sqrt(l.d2),kind=material(l,oldTown(...l.a))
  // No repairs in gravel, on the squares or on a bridge.
  return l.k===0||d<10||l.w<3||courtSurface(l)||kind===93||kind===94||bridge(frame(l),index)?{}:{kind}
})()
// Metres along the lane to the middle of its hump, or null.
export function hump(l,index){
  if(l.hump!==undefined)return l.hump
  const {kind}=plain(l,index),d=Math.sqrt(l.d2)
  if(!(l.k<3&&d>26&&hash(l.id*57+5)<.24&&(kind===90||kind===91||kind===92)))return l.hump=null
  const s=d*(.35+.3*hash(l.id+77))
  return l.hump=clear(index,frame(l).at(s,0),l.w*.45,l)?s:null
}
// The slabs: which side of the lane, how far out, and what lies on each step: 0 nothing,
// 1 the open drain, 2 a slab, 3 one tilted up at its near end. `roll` picks its colour.
export function drain(l,index){
  if(l.drain!==undefined)return l.drain
  const {kind}=plain(l,index),d=Math.sqrt(l.d2),r=l.w/2
  if(!(kind&&l.k===1&&l.w>=2.8&&d>12&&hash(l.id*31+9)<.62&&kind!==96&&kind!==36))return l.drain=null
  const {at}=frame(l),side=l.id%2?1:-1,t=side*(r+SLAB.out),n=Math.floor((d-3)/SLAB.step)
  const free=Array.from({length:n},(_,i)=>{const p=at(SLAB.first+.45+i*SLAB.step,t);return clear(index,p,.24,l)&&!index.wet(...p)})
  const lie=new Uint8Array(n)
  for(let i=0;i<n;i++){
    // No single slab lying about: only runs of at least three.
    if(!free[i]||!(free[i-1]&&(free[i-2]||free[i+1])||free[i+1]&&free[i+2]))continue
    const roll=hash(l.id*131+i)
    lie[i]=roll<.045?1:roll>.86?3:2
  }
  return l.drain=lie.some(Boolean)?{side,t,lie}:null
}
export const TILT=.05
// How much higher than the lane's surface a point on it or on its drain lies. `s` metres
// along the lane, `t` across. Null beside both.
export function worn(l,index,s,t){
  const out=Math.abs(t)-l.w/2
  if(out<=0){
    const m=hump(l,index)
    if(m===null)return 0
    const a=Math.abs(s-m)
    return a>=HUMP.half||out>-HUMP.verge?0:HUMP.high*Math.min(1,(HUMP.half-a)/(HUMP.half-HUMP.crown))
  }
  if(out>SLAB.out+SLAB.half||l.k!==1||l.w<2.8)return null
  const q=drain(l,index)
  if(!q||q.t*t<0)return null
  const u=(s-SLAB.first)/SLAB.step,i=Math.floor(u),lie=q.lie[i]
  return lie?lie===1?.004:SLAB.high+(lie===3?TILT*Math.max(0,1-(u-i)):0):null
}
