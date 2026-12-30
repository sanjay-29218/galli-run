// Local meshes face +Z. Bake fixed shapes once. Only the articulated parts use pose state.
import {doonga} from './places/dock.js'
import {white,steel,red} from './places/site.js'
import {cable} from './activities.js'
import {rod,signs} from './places/lakeside-kit.js'
import {swingFrame,ROPE} from './swings.js'
const ink=0x263040,amber=0xffb326,blue=0x20719c
export function hull(b,near=true){doonga(b,[0,0],0,0,near)}
export function oars(b,r){
  for(const s of [-1,1]){
    const reach=Math.sin(r.stroke)*.46,dy=Math.cos(r.stroke)*.21
    const end=t=>[[s*(.65+t*Math.cos(reach)),.12+t*Math.sin(reach)],.43+t*(-.22+dy)]
    const [p,y]=end(-.54),[q,h]=end(1.38),[t,k]=end(1.91)
    b.beam(p,q,y,h,.059,0xc69862,30)
    b.beam(q,t,h,k,.14,amber,50)
    b.drum(.65*s,.12,.37,.044,.15,steel,56,.044,6)
  }
}
export function canopy(b,near=true){
  // Arc in span, thicker at the inlet, taper to a common trailing edge.
  const cells=near?38:16,steps=near?7:3
  const at=(u,v,upper)=>{
    const span=6.55*Math.sin(1.12*u),chord=3.21-1.44*u*u
    const camber=Math.sin(Math.PI*v)*.27
    const depth=(1-v)*(.31+.22*Math.sin(v*Math.PI))*(1-.45*u**2)
    return [[span,chord*(.54-v)-.68*u*u],8.7-2.48*u*u+camber+(upper?depth:0)]
  }
  for(let i=0;i<cells;i++){
    const u=2*i/cells-1,w=2*(i+1)/cells-1
    for(let j=0;j<steps;j++){
      const v=j/steps,t=(j+1)/steps
      const c=Math.abs(u)>.84?ink:j===0?amber:j===steps-1?white:Math.abs(u)<.19?0xd33c2c:0xea632e
      for(const face of [true,false])b.quad([at(u,v,face),at(w,v,face),at(w,t,face),at(u,t,face)],c,50)
      if(near||i===0)b.quad([at(u,v,true),at(u,t,true),at(u,t,false),at(u,v,false)],0xbb4225,50)
      if(i===cells-1)b.quad([at(w,v,true),at(w,t,true),at(w,t,false),at(w,v,false)],ink,50)
    }
    b.quad([at(u,0,false),at(w,0,false),at(w,0,true),at(u,0,true)],ink,50)
  }
  for(const s of [-1,1])for(const v of [.13,.69]){
    for(let i=0;i<3;i++){
      const [p,y]=at(s*(i+.5)/3,v,false),hub=[p[0]*.44,p[1]*.5]
      b.beam([s*.39,-.19],hub,1.47,4.06,.018,ink)
      for(let j=-1;j<=1;j++){
        const [q,h]=at(s*(i+.5+j*.42)/3,v,false)
        b.beam(hub,q,4.06,h,.012,j?ink:red)
      }
    }
  }
}
// Original distant riders, plus joint targets for the game's close-up skinned rig.
export function pose(r,pilot=true){
  if(r.kind==='raft'){ // passenger on the bench, ferryman standing at the rope
    const y=pilot?.9:1.23,z=pilot?-.3:0,k=Math.sin(r.haul*2)
    return {hip:[0,y,z],head:[0,y+.84,z+(pilot?-.07:.05)],arms:[-1,1].map(s=>({shoulder:[.21*s,y+.55,z],
      hand:pilot?[.17*s,y+.13,z+.42]:[.3,y+.3,.34+.24*s*k],knee:[.16*s,y-(pilot?.05:.42),z+(pilot?.42:.12*s)],foot:[.18*s,y-(pilot?.5:.85),z+(pilot?.46:.2*s)]}))}
  }
  const running=r.phase==='running',rowing=r.kind==='doonga',zip=r.kind==='zip'
  const z=rowing?-.16:zip?0:pilot?-.48:.34
  const y=running||r.phase==='ready'&&!zip?.89:rowing?.34:.68
  const x=(r.roll??0)*.21
  return {hip:[0,y,z],head:[x,y+.84,z-.07],arms:[-1,1].map(s=>{
    const brake=(r.brake??0)*.32+Math.max(0,s*(r.roll??0))*.31+(r.flare??0)*.36
    const stride=running?s*Math.sin(r.run*2.5):0
    return {shoulder:[x+.21*s,y+.55,z],hand:rowing?[.17*s,.61,.12-.54*Math.sin(Math.sin(r.stroke)*.46)]:
      zip?[.19*s,y+1.21,.18]:pilot?[.41*s,y+.95-brake,z+.3]:[.31*s,y+.36,z+.22],
      knee:[.16*s,y-(running?.42:.14),z+(running?.22*stride:.39)],
      foot:[.18*s,running?.07+Math.max(0,stride)*.21:y-.56,z+(running?.43*stride:.52)]}
  })}
}
export function rider(b,r,pilot=true){
  const {hip,head,arms}=pose(r,pilot),c=pilot?blue:red
  const limb=([x,y,z],[u,v,w],radius,tint)=>{
    for(let i=0;i<=4;i++){
      const t=i/4
      b.blob(x+(u-x)*t,z+(w-z)*t,y+(v-y)*t,radius,radius*1.13,radius,tint,50,6)
    }
  }
  const [x,y,z]=hip
  b.blob(x,z-.13,y+.23,.32,.49,.28,ink,50,10)
  b.blob(head[0],z,y+.41,.26,.36,.2,c,50,10)
  b.blob(head[0],head[2],head[1],.159,.187,.16,0xa86c49,50,10)
  b.blob(head[0],head[2]-.025,head[1]+.087,.183,.154,.191,pilot?amber:white,50,10)
  for(const {shoulder,hand,knee,foot} of arms){
    limb(shoulder,hand,.078,c);limb(hip,knee,.108,ink);limb(knee,foot,.082,ink)
    b.blob(foot[0],foot[2]+.065,foot[1],.089,.071,.16,ink,50,8)
    b.beam([shoulder[0],shoulder[2]],[knee[0],z+.16],shoulder[1],y,.052,amber)
  }
}
// Raft on blue drums, planked, with two benches and a shade of striped cloth. Long side along z.
export function raft(b,near=true){
  b.box(0,0,3.4,6,.22,.12,0xb08a62,0,30,30)
  if(near)for(let i=0;i<12;i++)b.box(0,-2.75+i*.5,3.36,.03,.338,.006,0x5c4632,0,30,30)
  for(const s of [-1,1]){
    b.box(s*1.68,0,.09,6,.24,.18,0x2f6f9f);if(near)for(let i=0;i<5;i++)b.blob(s*1.15,-2.4+i*1.2,.05,.28,.28,.54,0x2f6fae,50,10)
    for(const v of [-2.7,2.7])b.box(s*1.55,v,.07,.07,.3,2.1,white,0,56,56)
    b.beam([s*1.55,-2.7],[s*1.55,2.7],1.18,1.18,.05,white,56)
    const f=[[s*1.9,2.28],[0,2.74]],n=near?8:2
    for(let i=0;i<n;i++){
      const z0=-3.1+i*6.2/n,z1=z0+6.2/n,c=i%2?white:0x2f7f9f,q=[[[f[0][0],z0],f[0][1]],[[f[0][0],z1],f[0][1]],[[0,z1],f[1][1]],[[0,z0],f[1][1]]]
      b.quad(q,c,50);b.quad([...q].reverse(),c,50)
      if(near){const e=[[[f[0][0],z0],f[0][1]],[[f[0][0],z1],f[0][1]],[[f[0][0],z1],f[0][1]-.2],[[f[0][0],z0],f[0][1]-.2]];b.quad(e,c,50);b.quad([...e].reverse(),c,50)}
    }
  }
  for(const v of [-.42,-2.1,1.5]){b.box(0,v,2.4,.42,.76,.06,0x8a6446,0,30,30);if(near)for(const s of [-1,1])b.box(s*1,v,.08,.34,.34,.42,0x5c4632,0,30,30)}
  if(near)for(const [x,z] of [[-1.2,2.6],[-1.2,-2.6]]){for(let i=0;i<10;i++){const t=k=>[x+.26*Math.cos(k*Math.PI/5),z+.02,.95+.26*Math.sin(k*Math.PI/5)],p=t(i),q=t(i+1);b.beam([p[0],p[1]],[q[0],q[1]],p[2],q[2],.09,i%5<2?white:0xe2622b)}}
}
const shifted=(b,x,z)=>({blob:(p,q,...rest)=>b.blob(p+x,q+z,...rest),beam:(p,q,...rest)=>b.beam([p[0]+x,p[1]+z],[q[0]+x,q[1]+z],...rest)})
export function crew(b,r){rider(b,r);rider(shifted(b,r.back?-1.38:1.38,1.1),r,false)}
export function trolley(b){
  b.box(0,0,.19,.84,3.2,.34,red,0,56,56)
  for(const s of [-1,1]){
    b.blob(0,s*.28,3.47,.115,.147,.147,ink,56,10)
    b.beam([s*.28,0],[0,s*.27],.74,3.35,.051,ink)
  }
  b.beam([-.33,.18],[.33,.18],1.92,1.92,.067,steel,56)
}
// World coordinates, absolute height. Submit through the aircraft path without adding terrain.
export function wire(b,r){
  for(let i=0;i<128;i++){
    const [x,h,z]=cable(r,i/128),[u,k,v]=cable(r,(i+1)/128)
    b.beam([x,z],[u,v],h,k,.046,ink,56)
  }
}

// Two timber trestles and a beam. The planks turn about the points where
// the suspension ropes are tied to the beam.
export function trestles(b){
  const {wide,high}=swingFrame,w=wide/2,wood=0x8a6844,n=globalThis.galliLevel===0?5:8
  for(const s of signs){
    const foot=s*(w+.12),top=s*w
    for(const t of signs){
      rod(b,[foot,t*1.05],0,[top,t*.05],high+.1,.075,wood,30,.06,n)
      b.drum(foot,t*1.05,0,.13,.1,0x9b968b,49,.11,n)
      rod(b,[top-.07,t*.05],high-.03,[top+.07,-t*.05],high+.18,.018,0xb9a27a,50,.018,4)
    }
    rod(b,[top+s*.08,-.68],.95,[top+s*.08,.68],.95,.045,0x7c5d3d,30,.045,5)
  }
  rod(b,[-w-.32,0],high+.08,[w+.32,0],high+.08,.085,wood,30,.08,n)
}
export function plank(b){
  b.box(0,0,.78,.34,-ROPE-.064,.064,0xb17741,0,30,30)
  for(const x of [-.32,.32]){
    rod(b,[x,0],0,[x,0],-ROPE,.018,0xcdad7c,50,.018,6)
    b.drum(x,0,-ROPE-.09,.035,.12,0x47443f,56,.035,6)
  }
}
