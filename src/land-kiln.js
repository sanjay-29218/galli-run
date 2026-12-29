import {tint} from './batch.js'
import {mix} from './houses-plan.js'
// Brick kilns, whose chimneys mark the fields between Thimi and Bhaktapur: a long low
// oval of brick and ash with one tall stack, and rows of raw and fired bricks around it.
// [x, z, bearing]. The spots are open ground 40 m clear of houses, water and streets,
// checked by scripts/kiln-check.mjs; another city lists its own in galliLand.
import {LAND} from './land-tone.js'
export const KILNS=LAND.kilns??[[9108,3221,-.877],[9142,1538,-.465],[9924,4411,2.173],[10536,2626,-2.234],[11556,2269,-2.442],[12474,2269,-2.652]]
const N=20,LONG=21,WIDE=9.5,TALL=27
const place=([x,z,a])=>(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
// A stadium: two straight sides and round ends.
const oval=(k,grow)=>{
  const t=k/N*6.283185,c=Math.cos(t),s=Math.sin(t),e=LONG-WIDE
  return [Math.sign(c)*Math.min(1,Math.abs(c)*3)*e+c*(WIDE+grow),s*(WIDE+grow)]
}
export function kilnSolids(block){
  for(const k of KILNS){
    const at=place(k)
    block(Array.from({length:N},(_,i)=>at(...oval(i,0))),{b:{2:24}})
    block([[-1.6,-1.6],[1.6,-1.6],[1.6,1.6],[-1.6,1.6]].map(p=>at(...p)),{b:{2:TALL*10}})
  }
}
export function kilnsIn(b,i,j){
  for(const k of KILNS){
    if(Math.floor(k[0]/64)!==i||Math.floor(k[1]/64)!==j)continue
    const at=place(k),brick=0xc08a72
    // Trodden, sooty yard with a ragged rim.
    b.cut(Array.from({length:N},(_,q)=>{const p=at(...oval(q,5.5+1.6*Math.sin(q*2.3)));return [...p,.013,p[0]/2.4,p[1]/2.4]}),0xb39c86,46)
    for(let q=0;q<N;q++){
      const A=at(...oval(q,0)),B=at(...oval(q+1,0)),C=at(...oval(q+1,-1.1)),D=at(...oval(q,-1.1)),L=Math.hypot(B[0]-A[0],B[1]-A[1])/2
      const c=tint(brick,.84+(q*7%5)*.05)
      b.cut([[...A,-.2,0,1.3],[...B,-.2,L,1.3],[...C,2.35,L,0],[...D,2.35,0,0]],c,59)
      // The path of the firemen round the top, then the bed of ash.
      const E=at(...oval(q+1,-2.6)),F=at(...oval(q,-2.6))
      b.cut([[...D,2.35,0,0],[...C,2.35,L,0],[...E,2.35,L,.7],[...F,2.35,0,.7]],0xa8866f,46)
    }
    b.cut(Array.from({length:N},(_,q)=>{const p=at(...oval(q,-2.6));return [...p,2.31,p[0]/2.6,p[1]/2.6]}),0x8f857c,46)
    const [x,z]=at(0,0)
    b.box(x,z,3.2,3.2,2.2,3.1,brick,k[2],59,59)
    const s=[[1.42,5.2],[1.28,10],[1.12,17],[1.0,22],[1.0,22],[1.09,22.1],[1.09,22.6],[.98,22.7],[.98,22.7],[.93,TALL-.5],[1.02,TALL-.4],[1.02,TALL],[.72,TALL],[.7,TALL-2]]
    b.lathe(x,z,s.slice(0,9),0xb87f68,59,16,2)
    b.lathe(x,z,s.slice(8,11),0xe7e0d2,42,16,2)
    b.lathe(x,z,s.slice(10),0x5a4a42,59,16,2)
    // Rows under their own lids: grey raw ones to dry, red ones to be fetched.
    for(let r=0;r<11;r++){
      const f=mix(r*97+Math.round(k[0])),side=r%2?1:-1,u=-18+(r>>1)*7.4,v=side*(WIDE+4.4+(f&3)*.35),raw=r%4<2,h=.75+(f>>3&3)*.22
      if(f%6===0)continue
      const [X,Z]=at(u,v),[Y,W]=at(u+(f>>5&1),v+side*1.9)
      b.box(X,Z,5.6,.92,-.1,h+.1,raw?0xb9ab96:0xbd7057,k[2],59,59)
      if(raw)b.box(X,Z,5.9,1.2,h,.07,0xcdb787,k[2],63,63)
      else b.box(Y,W,4.1,.9,-.1,h*.8,0xb4654d,k[2],59,59)
    }
    // Coal dust and a heap of clay.
    b.lathe(...at(LONG+2.4,3),[[2.3,-.05],[1.5,.55],[.6,1.05],[0,1.2]],0x4a4643,46,14)
    b.lathe(...at(-LONG-2.6,-2.5),[[3,-.05],[2.1,.7],[.9,1.35],[0,1.5]],0xb9a084,46,14)
  }
}
