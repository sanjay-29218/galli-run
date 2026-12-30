// What carries the streets over the Seti: slab, girders and masonry abutments keyed into the
// rock, the water pipes and cables hung on their flanks, and the mesh that keeps rubbish and
// people from going over. The deck, its pavements and its rails are the city's own.
import {rise} from '../terrain.js'
import {crossings,shape} from './seti.js'
import {frame as craftFrame} from '../places/ktm-craft.js'
import {stall} from '../places/devotion.js'
import {fence} from './fence.js'
import {rect} from './places/site.js'
import {lerp,shade} from './rock.js'
import {GATE} from './hills/shape.js'
const GREY=0xb9b3a6,PIPE=0x5e6a6e
function plan(c){
  const at=(t,o=0)=>[c.x+c.u*t-c.v*o,c.z+c.v*t+c.u*o],half=c.w/2+1.62
  let a=1e9,b=-1e9
  for(let t=-4;t<=c.l+4;t+=.4)for(const o of [-half,0,half]){const p=at(t,o);if(shape().holeAt(...p)){a=Math.min(a,t);b=Math.max(b,t)}}
  return {at,half,a,b,yaw:Math.atan2(c.v,c.u)}
}
function draw(b,near,c){
  const {at,half,a,b:e,yaw}=plan(c)
  if(e<a)return
  const from=a-1.6,to=e+1.6,span=to-from,n=near?Math.max(3,Math.round(span/2.2)):2,foot=c.k===0
  // A level chord under the draped street, never above it.
  const under=(t,o)=>{const k=(t-from)/span,y=Math.min(lerp(rise(...at(from,o)),rise(...at(to,o)),k),rise(...at(t,o)));return y-rise(...at(t,o))}
  const bar=(t0,t1,o,w,top,h,col,id=49)=>{
    for(let i=0;i<n;i++){
      const s=lerp(t0,t1,i/n),t=lerp(t0,t1,(i+1)/n),y=under(s,o)+top,z=under(t,o)+top,A=at(s,o-w/2),B=at(s,o+w/2),C=at(t,o+w/2),D=at(t,o-w/2)
      b.quad([[A,y-h],[D,z-h],[D,z],[A,y]],col,id,2,1);b.quad([[C,z-h],[B,y-h],[B,y],[C,z]],col,id,2,1);b.quad([[B,y-h],[C,z-h],[D,z-h],[A,y-h]],shade(col,.7),id,2,1)
    }
  }
  if(foot){
    for(const s of [-1,1]){bar(from,to,s*(c.w/2+.05),.14,-.02,.34,0x6f3d2c,56);bar(from,to,s*(c.w/2+.05),.05,1.12,.05,0x6f3d2c,56)}
    fence(b,[at(from,-c.w/2-.05),at(to,-c.w/2-.05)],near,{tint:0x6f3d2c,h:1.05});fence(b,[at(from,c.w/2+.05),at(to,c.w/2+.05)],near,{tint:0x6f3d2c,h:1.05})
    return
  }
  bar(from,to,0,half*2,-.03,.42,GREY)
  const m=near?Math.max(3,Math.round(half/1.3)):2
  for(let i=0;i<m;i++)bar(from,to,lerp(-half+.6,half-.6,i/(m-1)),.42,-.4,1.15,shade(GREY,.8))
  if(near)for(let t=from+2;t<to-1;t+=3.2)b.beam(at(t,-half+.6),at(t,half-.6),under(t,0)-.75,under(t,0)-.75,.26,shade(GREY,.72),49)
  // Edge beams with drip stains, abutments of coursed stone.
  for(const s of [-1,1])bar(from-1.5,to+1.5,s*(half-.1),.26,.02,.62,0xd2cbbb)
  for(const [t,d] of [[a-.5,-1],[e+.5,1]]){
    const p=at(t+d*.9,0),y=under(t,0);b.box(...p,2.6,half*2+.2,y-4.4,4.0,0xaaa599,yaw,49,49)
    if(near)for(const s of [-1,1])b.box(...at(t+d*1.4,s*(half+.75)),3.0,1.0,y-3.1,2.85,0xaaa599,yaw,49,49)
  }
  // Two water mains, a sewer and a bundle of cables.
  const pipe=(o,y,r,col)=>{const k=near?8:4;for(let i=0;i<n;i++){const s=lerp(a-2.6,e+2.6,i/n),t=lerp(a-2.6,e+2.6,(i+1)/n);b.beam(at(s,o),at(t,o),under(Math.max(from,Math.min(to,s)),o)+y+r,under(Math.max(from,Math.min(to,t)),o)+y+r,r*2,col,56)}
    if(near)for(let t=a-1;t<e+1;t+=2.6)b.box(...at(t,o),.05,r*2.6,under(t,o)+y-r*1.3,r*2.6,0x3f4547,yaw,56,56)}
  pipe(half+.34,-.75,.17,PIPE);pipe(half+.62,-1.05,.11,0x2d5f86);pipe(-half-.36,-.8,.22,0x7a5a44)
  if(near){
    for(let t=a-1;t<e+1;t+=2.6)for(const s of [-1,1])b.beam(at(t,s*(half-.1)),at(t,s*(half+.8)),under(t,0)-1.12,under(t,0)-1.12,.07,0x3f4547,56)
    for(let k=0;k<3;k++)b.beam(at(a-2,-half-.12-.05*k),at(e+2,-half-.12-.05*k),-.34-.07*k,-.36-.05*k,.035,0x17181a,56)
  }
  // Mesh above the parapet, posts bent inward.
  const g=0x2f6a4c,h=1.95
  // HILLS: the steps of the bungee platform go through the mesh of the Seti Bridge.
  for(const [s,from,to] of c.i===301?[[-1,a-2.5,e+2.5],[1,a-2.5,46.4-GATE],[1,46.4+GATE,e+2.5]]:[[-1,a-2.5,e+2.5],[1,a-2.5,e+2.5]]){
    const o=s*(half-.06),L=to-from,q=Math.round(L/2.3)
    for(let i=0;i<=q;i++){const p=at(from+L*i/q,o);b.box(...p,.06,.06,.1,h,g,yaw,56,56);if(near)b.beam(p,at(from+L*i/q,o-s*.4),h+.1,h+.42,.05,g,56)}
    const A=at(from,o),B=at(to,o)
    for(const y of [1.2,h])b.beam(A,B,y,y,.04,g,56)
    if(!near)continue
    for(let y=1.35;y<h;y+=.12)b.quad([[A,y],[B,y],[B,y+.012],[A,y+.012]],g,56)
    for(let t=0;t<L;t+=.12){const p=at(from+t,o),r=at(from+.012+t,o);b.quad([[p,1.2],[r,1.2],[r,h],[p,h]],g,56)}
  }
}
export const bridges=crossings.map(c=>{
  const m=[c.x+c.u*c.l/2,c.z+c.v*c.l/2]
  return {name:'Seti bridge',at:m,radius:c.l/2+14,near:80,far:900,decor:true,flood:[0,0],draw:(b,near)=>draw(b,near,c)}
})
// The rim of the gorge as a walkable line: stations from..to, `gap` metres back from the edge.
export function rimLine(from,to,side,gap){
  const {st}=shape(),list=[]
  for(let i=from;i<=to;i++){const s=st[i],k=side<0?s.l:s.r;list.push([k[0]+s.nx*side*gap,k[1]+s.nz*side*gap])}
  return list
}
// Market stalls [x, z, kind, tint] that face the point or line they serve.
export function market(name,list,toward,roof='sheet'){
  const spots=list.map(([x,z,kind,k])=>{const [u,v]=toward(x,z),a=Math.atan2(-(u-x),v-z);return {x,z,kind,k,a,f:craftFrame(x,z,a)}})
  const c=[0,1].map(i=>list.reduce((s,p)=>s+p[i]/list.length,0)),r=Math.max(...list.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1])))+3
  function* steps(b,near){
    for(const {x,z,kind,k,f} of spots){
      if(near){stall(b,f,0,0,0,kind,k,k%4===3?'umbrella':roof,2.2);yield}
      else{b.box(x,z,2.2,.9,0,.7,0x9c5a3c,f.a,50,50);b.box(x,z,2.6,1.6,2.3,.08,[0x2f5f94,0xd8762a,0xb23a2c,0x3f7a57][k%4],f.a,50,50)}
    }
  }
  return {solids:spots.map(s=>rect([s.x,s.z],2.2,.9,s.a)),section:{name,at:c,radius:r,near:55,far:260,decor:true,draw:Object.assign((b,near)=>{for(const _ of steps(b,near));},{steps})}}
}
export const onto=c=>(x,z)=>{const t=(x-c.x)*c.u+(z-c.z)*c.v;return [c.x+c.u*t,c.z+c.v*t]}
export {crossings}
