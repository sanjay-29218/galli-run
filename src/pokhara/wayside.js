// What stands beside the road, by district: benches, planters, bicycles for hire and posters at the
// lake, drains in town, dry stone walls, stairs, chautaris and milk cans on the slopes.
import {clear,solid,bridge} from '../streets-edge.js'
import {hash,meshContext} from '../streets-mesh.js'
import {protectedFront} from '../streets-sight.js'
import {rise} from '../terrain.js'
import {tint} from '../batch.js'
import {district,slope} from './districts.js'
import {poster,fascia} from './signs.js'
import {level} from './level.js'
import {later,bed,poinsettia} from './plants.js'
const FLAG=[0x2f58a8,0xf3eddc,0xc23b35,0x3c945c,0xecb738]
function wheel(b,at,a,t,r,sides=12){
  const p=(i,q,o=0)=>[at(a+q*Math.cos(i*6.2832/sides),t+o),r+.02+q*Math.sin(i*6.2832/sides)]
  for(let i=0;i<sides;i++){
    b.quad([p(i,r),p(i+1,r),p(i+1,r*.88),p(i,r*.88)],0x232323)
    b.quad([p(i,r,-.02),p(i+1,r,-.02),p(i+1,r,.02),p(i,r,.02)],0x2b2b2b)
    if(i%2===0)b.quad([p(i-.06,r*.88),p(i+.06,r*.88),p(i+.5,.03),p(i-.5,.03)],0xb9bdbe)
  }
}
export function bicycle(b,at,c){
  wheel(b,at,-.52,0,.33);wheel(b,at,.52,0,.33)
  const bar=(a,y,d,h,w,col,t=0,u=t)=>b.beam(at(a,t),at(d,u),y,h,w,col)
  bar(-.52,.37,-.12,.32,.03,c);bar(-.12,.32,-.24,.86,.035,c);bar(-.24,.72,.34,.8,.035,c);bar(-.12,.32,.36,.72,.04,c);bar(-.52,.37,-.24,.72,.025,c);bar(.52,.37,.32,.98,.035,c)
  b.beam(at(.32,-.26),at(.32,.26),1,1,.03,0x222222);b.box(...at(-.26,0),.24,.13,.87,.05,0x26211e)
}
function people(b,f,s,k,index,near){
  const seed=f.l.id*31+Math.round(s)*7+k,r=hash(seed),{at:frame,angle,r:w}=f,base=w+.18
  const at=(a,t=0)=>frame(s+k*a,k*(base+t)),box=(a,t,x,z,y,h,c,id=40,top=id)=>b.box(...at(a,t),x,z,y,h,c,angle,id,top)
  const room=(a,t,q)=>clear(index,at(a,t),q)
  const y=.156
  if(r<.16){ // bench and bin
    if(!room(0,1.1,.5)||!room(.8,1.1,.4)||!room(-.8,1.1,.4))return
    for(const t of [.95,1.1,1.25])box(0,t,1.6,.11,y+.42,.045,0xa9774c,30)
    for(const t of [1.36,1.4])box(0,t,1.6,.04,y+.62+(t-1.36)*4,.12,0xa9774c,30)
    for(const a of [-.62,.62])box(a,1.13,.07,.44,y,.44,0x3b4346)
    b.drum(...at(1.2,1.2),y,.2,.72,0x2f7a57,50,.23,9);solid(at(0,1.15),.4)
  }else if(r<.42){ // stone planter in full bloom
    if(!room(0,.95,.75))return
    b.box(...at(0,.95),1.5,.62,y-.1,.52,0xd7cdbc,angle,53,49);b.box(...at(0,.95),1.6,.72,y+.42,.07,0xe9e2d4,angle,49,49)
    solid(at(0,.95),.45)
    if(near)later(b,()=>{const u=.68;bedRaised(b,(a,t)=>at(a,.95+t),u,y+.46,seed)})
    else box(0,.95,1.3,.5,y+.46,.32,seed%2?0x7a9a4a:0xb55a72,61)
  }else if(r<.60){ // bicycles for hire under their board
    if(![-1.6,-.8,0,.8,1.6].every(a=>room(a,1.05,.62)))return
    const c=[0xc23a2c,0x2c6fb0,0x2f8a55,0xe0a32a,0x303338]
    if(near)for(let i=0;i<5;i++){const o=-1.5+i*.62;bicycle(b,(a,t)=>at(o+t+a*.34,1.02+a*.92),c[(i+seed%5)%5])}
    else for(let i=0;i<5;i++)box(-1.5+i*.62,1.02,.06,1.3,y+.25,.5,c[i])
    for(const a of [-1.9,1.55])box(a,1.8,.05,.05,0,2.15,0x5a5f62)
    if(room(0,1.8,.2)){const A=at(-1.9,1.78),B=at(1.55,1.78);fascia(b,B,A,1.35,.8,11);fascia(b,at(-1.9,1.83),at(1.55,1.83),1.35,.8,11)}
    solid(at(-.9,1.05),.6);solid(at(.5,1.05),.6)
  }else if(r<.78){ // an A-board with a poster
    if(!room(0,1,.5))return
    const n=Math.floor(hash(seed+5)*8),h=1.05
    for(const m of [-1,1]){
      const P=[at(-m*.36,1+m*.26),at(m*.36,1+m*.26)],T=[at(-m*.36,1+m*.05),at(m*.36,1+m*.05)]
      poster2(b,P[0],P[1],T[0],T[1],y,y+h,n)
    }
    solid(at(0,1),.3)
  }else if(r<.90){ // tall banner of a flying school or a trekking office
    if(!room(0,.8,.3))return
    b.drum(...at(0,.8),0,.045,5.2,0xc9ced0,56,.035,6);solid(at(0,.8),.12)
    const c=[0x1f86bb,0xd9572a,0x2d8c55,0xe0a528][seed&3],n=[0,1,4,2][seed&3]
    b.quad([[at(.05,.8),2.5],[at(.95,.82),2.55],[at(.95,.8),5.05],[at(.05,.8),5.1]],c,115)
    for(const t of [.77,.835]){const A=at(.07,t),B=at(.93,t);t<.8?poster(b,B,A,3.5,1.05,n):poster(b,A,B,3.5,1.05,n)}
  }else{ // iron arch lamp in the old style between the big lights
    if(!room(0,.7,.3))return
    b.drum(...at(0,.7),0,.09,.7,0x23403a,56,.07,8);b.drum(...at(0,.7),.7,.045,2.7,0x23403a,56,.035,7);solid(at(0,.7),.12)
    for(const m of [-1,1]){b.beam(at(0,.7),at(m*.42,.7),3.2,3.42,.035,0x23403a);b.blob(...at(m*.42,.7),3.55,.16,.17,.16,0xfff0cf,89,8)}
    if(near)for(const m of [-1,1])b.drum(...at(m*.3,.7),2.2,.16,.2,0x7c4a34,42,.2,7)
  }
}
function poster2(b,p,q,P,Q,y,h,n){
  const x=n%4*256+1,z=1536+(n>>2)*256+1
  b.quad([[p,y],[q,y],[Q,h],[P,h]],0xffffff,97,254/2048,254/2048,x/2048,z/2048)
}
function bedRaised(b,at,u,y,seed){
  // `bed` grows on the ground; here it stands on the planter.
  const shift=b.vert
  b.vert=function(p,h,...r){return shift.call(this,p,h+y,...r)}
  try{bed(b,at,-u,u,-.24,.24,seed)}finally{b.vert=shift}
}
// ---- slopes ----
function stoneWall(b,f,s0,s1,t,h,index,near,seed){
  const n=Math.max(1,Math.round((s1-s0)/3.2))
  for(let i=0;i<n;i++){
    const a=s0+(s1-s0)*i/n,c=s0+(s1-s0)*(i+1)/n,m=(a+c)/2
    if(!clear(index,f.at(m,t),.4)||!clear(index,f.at(a,t),.3)||!clear(index,f.at(c,t),.3))continue
    const o=Math.sign(t)*.36,y=h*(.86+.22*hash(seed+i)),col=[0xd8cfc0,0xc9c4ba,0xddd2bd][(seed+i)%3]
    const P=f.at(a,t),Q=f.at(c,t),R=f.at(c,t+o),S=f.at(a,t+o)
    b.wall(P,Q,-.4,y,col,53,(c-a)/2,(y+.4)/2);b.flat([P,Q,R,S],y,tint(col,.95),54,undefined,1.6)
    if(near){b.wall(S,R,-.4,y,col,53,(c-a)/2,(y+.4)/2);b.wall(P,S,-.4,y,col,53,.2,y/2);b.wall(Q,R,-.4,y,col,53,.2,y/2)
      for(let q=a+.5;q<c;q+=.9)solid(f.at(q,t+o/2),.3)}
  }
}
function hillside(b,f,index,near){
  const {l,d,r,at}=f,mid=at(d/2)
  // Which side is up the hill, a few metres out.
  const left=rise(...at(d/2,-(r+4))),right=rise(...at(d/2,r+4)),drop=Math.abs(right-left)/(2*r+8),up=right>left?1:-1
  if(l.k===0){
    const [g]=slope(...mid),climb=Math.abs(rise(...l.a)-rise(...l.b))/d
    if(climb<.11||d<1.5||!near)return
    // Stairs of flat stones, each a little askew.
    const step=Math.min(.95,.24/climb),n=Math.floor(d/step),w=Math.min(l.w,2.2)
    for(let i=0;i<n&&i<160;i++){
      const s=(i+.5)*d/n,h=hash(l.id*17+i),p=at(s,(h-.5)*.12)
      b.box(...p,step*.62,w*(.88+.16*h),-.2,.29,[0xe2dacb,0xcfc8bb,0xd9cdb8][i%3],f.angle+(h-.5)*.09,53,54)
    }
    return
  }
  if(drop<.09||l.k>=3||bridge(f,index))return
  const seed=l.id
  if(hash(seed)<.82)stoneWall(b,f,.4,d-.4,up*(r+.55),Math.min(1.5,.45+drop*2.4),index,near,seed)
  // Guard stones with white tops above the drop.
  if(near&&drop>.16)for(let s=1.5-(f.station%2.6);s<d;s+=2.6){
    const t=-up*(r+.5);if(s<0||!clear(index,at(s,t),.3))continue
    b.box(...at(s,t),.34,.3,-.3,.62,0xcfc6b6,f.angle,53,53,.9);b.box(...at(s,t),.32,.28,.32,.24,0xf6f2e8,f.angle,50,50,.92);solid(at(s,t),.25)
  }
}
// Resting place under a pipal: where a road passes the last houses. Shared with the planting.
export function chautari(l,index){
  if(l.k<1||l.d2<196||hash(l.id*7+3)>.075)return null
  const zone=district(...l.a)
  if(zone!=='village'&&zone!=='field')return null
  const d=Math.sqrt(l.d2),u=l.dx/d,v=l.dz/d
  for(const k of [1,-1]){
    const t=k*(l.w/2+3.5),x=l.a[0]+l.dx/2-v*t,z=l.a[1]+l.dz/2+u*t
    if(clear(index,[x,z],3)&&slope(x,z)[0]<.22&&!index.wet(x,z)&&index.raised(x,z)==null&&!protectedFront(index,x,z,4))return {x,z,a:Math.atan2(v,u)}
  }
  return null
}
function rest(b,c,near){
  const top=rise(c.x,c.z)
  // Two rings of dry stone, level, with a slate seat.
  level(b,top,()=>{for(const [w,y,h] of [[5.2,-1.6,2.15],[3.4,.55,.5]]){
    b.box(c.x,c.z,w,w,y,h,0xd5ccbd,c.a,53,54);b.box(c.x,c.z,w+.16,w+.16,y+h,.07,0xb9b4aa,c.a,54,54)
  }})
  for(let a=-2;a<=2;a+=1.3)for(let e=-2;e<=2;e+=1.3)solid([c.x+a,c.z+e],.75)
  if(near)for(let i=0;i<4;i++){const q=c.a+.785+i*1.571,x=c.x+Math.cos(q)*2.1,z=c.z+Math.sin(q)*2.1;b.box(x,z,.13,.09,.62,.42,[0xd8a24a,0xb8402c][i&1],q,42)}
}
function townlane(b,f,index){
  // Open drain with slabs along the wall side of a small lane.
  const {l,d,r,at}=f,k=l.id&1?1:-1
  if(d<4||l.w>5.5||hash(l.id+77)>.6)return
  for(let s=0;s<d-.5;s+=3){
    const e=Math.min(d,s+3),m=(s+e)/2
    if(!clear(index,at(m,k*(r+.28)),.24)||!clear(index,at(s,k*(r+.28)),.2)||!clear(index,at(e,k*(r+.28)),.2))continue
    const P=at(s,k*(r+.06)),Q=at(e,k*(r+.06)),R=at(e,k*(r+.5)),S=at(s,k*(r+.5))
    b.flat([P,Q,R,S],.05,(Math.floor(s/3)+l.id)%4?0xbdb8ae:0x5b5a50,49,undefined,2)
    b.wall(S,R,-.05,.16,0xb3aea4,49,1.5,.1);b.wall(P,Q,-.05,.052,0xa9a49a,49,1.5,.05)
  }
}
export function* wayside(b,i,j,index,data,near){
  const ctx=meshContext(index,data)
  let n=0
  for(const l of index.lanesIn(i,j)){
    if(++n%3===0)yield
    const f=ctx.get(l),mid=f.at(f.d/2),zone=district(...mid)
    if(zone==='village')hillside(b,f,index,near)
    if(zone==='village'||zone==='field'){
      const c=chautari(l,index);if(c)rest(b,c,near)
      if(near&&l.k>=1&&f.d>12&&hash(l.id*5)<.3)for(const k of [-1,1]){const p=f.at(f.d*.4,k*(f.r+1.5));if(clear(index,p,.6))later(b,()=>poinsettia(b,...p,1.2,l.id))}
    }else if(l.k>=2&&!bridge(f,index)){
      if(zone==='lake'&&!protectedFront(index,...mid,2))for(let s=(7-f.station%7)%7;s<f.d-1;s+=7)for(const k of [-1,1])if(s>1.5&&l.way!==k)people(b,f,s,k,index,near)
    }else if(near&&l.k===1)townlane(b,f,index)
    // Prayer flags across a lane of the lake now and then.
    if(zone==='lake'&&f.d>9&&!bridge(f,index)&&hash(l.id*3)<(l.k>=2?.36:.22))strung(b,f,index,l.k>=2)
  }
}
function strung(b,f,index,wide){
  const find=(s,k)=>{for(let t=f.r;t<(wide?17:9);t+=.25){const p=f.at(s,k*t);if(index.inside(...p,.05))return p}return null}
  const p=find(f.d*.35,1),q=find(f.d*.6,-1)
  if(!p||!q)return
  const h=Math.min(index.roof(...p)||6,index.roof(...q)||6)-.4,H=Math.max(4.9,Math.min(6.8,h))
  if(h<4.9)return
  if(wide){ // small square prayer flags over the main road
    const n=Math.round(Math.hypot(p[0]-q[0],p[1]-q[1])/.36),at=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],y=t=>H+.9-1.9*t*(1-t)
    for(let i=0;i<n;i++){const a=(i+.08)/n,c=(i+.84)/n,z=.22+.03*((i*7+l0(f))%3);b.quad([[at(a),y(a)-z],[at(c),y(c)-z],[at(c),y(c)],[at(a),y(a)]],FLAG[(i+l0(f))%5],115)}
    return
  }
  const n=Math.round(Math.hypot(p[0]-q[0],p[1]-q[1])/.42),at=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],y=t=>H-1.6*t*(1-t)
  for(let i=0;i<n;i++){const a=(i+.06)/n,c=(i+.9)/n;b.quad([[at(a),y(a)-.36],[at(c),y(c)-.36],[at(c),y(c)],[at(a),y(a)]],FLAG[i%5],115)}
}
const l0=f=>f.l.id%5
