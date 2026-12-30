// The hills round Pokhara: villages, sport sites and viewpoints as places of the game. Only what the
// game must know before it starts stands here: walls, floors, stops, people. The drawings, the rules of
// the sports and what the screen says come after Play in a pack of their own (draw.js, `hills`).
import {villages,trail,river,banks,peaks,views} from '../../../data/pokhara/hills.js'
import {buffalo,people} from '../../../data/pokhara/life.js'
import {rise} from '../../terrain.js'
import {airport} from '../places/airport.js'
import {crossings,seti,shape} from '../seti.js'
import {frame,rect,hash,house,seat,outline,platform,back,PORCH,PI,cos,sin,abs,min,max,hypot,floor} from './shape.js'
export const kit={ready:null,host:null} // filled by load.js
const lazy=f=>{let v;return ()=>v??=f()}
const draw=(name,data)=>(b,near)=>kit.ready?.[name](b,near,data)
// What takes longer comes in steps, one for each picture (src/places.js).
const slowly=(name,data)=>Object.assign((b,near)=>{for(const _ of kit.ready?.[name](b,near,data)??[]);},{steps:(b,near)=>kit.ready?.[name](b,near,data)})
// Floors as small patches in an 8 m grid: height above the lake for whoever stands on them, or null.
function floors(make){
  const cells=lazy(()=>{
    const map=new Map()
    for(const p of make()){
      for(let i=floor((p.x-p.r)/8);i<=floor((p.x+p.r)/8);i++)for(let j=floor((p.z-p.r)/8);j<=floor((p.z+p.r)/8);j++){
        const k=i*8192+j;if(!map.has(k))map.set(k,[]);map.get(k).push(p)}
    }
    return map
  })
  return (x,z)=>{
    const list=cells().get(floor(x/8)*8192+floor(z/8))
    if(!list)return null
    let top=null
    for(let i=0;i<list.length;i++){const h=list[i].at(x,z);if(h!==null&&(top===null||h>top))top=h}
    return top===null?null:max(0,top-rise(x,z))
  }
}
const slab=(x,z,w,d,a,h)=>{const o=[x,z],W=w/2,D=d/2;return {x,z,r:hypot(W,D),at(X,Z){const [u,v]=back(o,a,[X,Z]);return abs(u)<=W&&abs(v)<=D?h:null}}}
export const STEPS=.36 // tread of the village stairs
export function stair([x,z,X,Z]){
  const L=hypot(X-x,Z-z),n=Math.round(L/STEPS),a=Math.atan2(Z-z,X-x),P=frame([x,z],a)
  const top=lazy(()=>Array.from({length:n},(_,i)=>rise(...P((i+1)*L/n,0))+.05))
  return {L,n,a,P,top,w:1.5,at:(X,Z)=>{const [u,v]=back([x,z],a,[X,Z]);return u<0||u>=L||abs(v)>.75?null:top()[floor(u*n/L)]}}
}
const post=(p,r=.12)=>rect(p,r*2,r*2)

export const settled=villages.map(v=>{
  const houses=v.house.map(house),stairs=v.stairs.map(stair),[X,Z]=v.at
  const solids=houses.map(h=>outline(h,0,4)),trees=[]
  if(v.bar){const [x,z]=v.bar;solids.push(Array.from({length:8},(_,i)=>[x+.5*cos(i*PI/4),z+.5*sin(i*PI/4)]));trees.push([x,z,'pipal',1.02,.66])}
  if(v.tap)solids.push(rect(v.tap,.34,.34,v.tap[2]))
  if(v.dhara){const P=frame(v.dhara,v.dhara[2]);solids.push(rect(P(0,-1.15),4.2,.5,v.dhara[2]));for(const s of [-1,1])solids.push(rect(P(s*1.95,-.35),.36,1.5,v.dhara[2]))}
  for(const s of v.sheds){const P=frame(s,s[2]);solids.push(rect(P(0,-1.75),3.7,.26,s[2]),...[-1,1].map(k=>post(P(k*1.75,1.5))))}
  for(const s of v.stacks)solids.push(Array.from({length:8},(_,i)=>[s[0]+1.05*cos(i*PI/4),s[1]+1.05*sin(i*PI/4)]))
  for(const s of v.racks)solids.push(Array.from({length:6},(_,i)=>[s[0]+.6*cos(i*PI/3),s[1]+.6*sin(i*PI/3)]))
  for(const f of v.flags)solids.push(post(f,.07))
  // One pillar post in three verandas out of four is enough to feel solid.
  for(const h of houses)if(h.porch)for(const s of [-1,1])solids.push(post(h.P(s*(h.w/2-.18),h.d/2+PORCH-.14),.08))
  for(const s of v.sheds){const [x,z]=frame(s,s[2])(0,.15);buffalo.push([x,z,s[2]+PI/2+.2*hash(x)])}
  // Who is about, and when. Children wait at the school before the bell and play in the breaks.
  const add=(p,yaw,type,kind,from,to)=>people.push([Math.round(p[0]*10)/10,Math.round(p[1]*10)/10,Math.round(yaw*100)/100,type,kind,from,to])
  if(v.bar){const [x,z]=v.bar;for(const [t,type,kind] of [[.5,'talk','M15'],[.95,'listen','M08'],[2.6,'tea','M17'],[4.1,'talk','F05']])add([x+3.75*cos(t),z+3.75*sin(t)],Math.atan2(-cos(t),-sin(t)),type,kind,6,18.5)}
  if(v.tap){const P=frame(v.tap,v.tap[2]);add(P(-.9,1),PI-v.tap[2],'talk','F14',6,10);add(P(.8,1.2),PI-v.tap[2]-.5,'call','F02',16,18.5)}
  const school=houses.find(h=>h.kind===2)
  if(school){
    const at=(u,v)=>school.P(u,school.d/2+(school.porch?PORCH:0)+v),turn=PI-school.a
    for(const [u,w,q,type,kind,from,to] of [[-2.4,1.3,.4,'talk','C01',9.2,16],[-1.5,1.6,-2.6,'listen','C02',9.2,16],[1.2,1.8,1.5,'talk','C03',9.4,10.2],[2.1,1.5,-1.4,'talk','C04',9.4,10.2],[1.2,2.2,.6,'read','C03',13,14.2],[3,1.4,0,'read','C04',13,15.8],[0,1.2,PI,'call','F06',9.4,16.2]])add(at(u,w),turn+q,type,kind,from,to)
  }
  const patches=()=>[
    ...houses.filter(h=>h.porch).map(h=>{const [x,z]=h.P(0,h.d/2+PORCH/2);return slab(x,z,h.w,PORCH,h.a,seat(h,rise))}),
    ...stairs.map(s=>{const [x,z]=s.P(s.L/2,0);return {x,z,r:s.L/2+1,at:s.at}}),
    ...(v.bar?[(([x,z,,r=3])=>{const y=ring(v.bar);return {x,z,r,at(X,Z){const d=hypot(X-x,Z-z);return d>3?null:y+(d>2?.36:.7)}}})(v.bar)]:[])
  ]
  return {name:v.name,ne:v.ne,at:v.at,radius:v.r+8,far:1700,near:70,hill:'village',kind:['sight','walk'],ids:v.house.map(h=>h[6]),solids,trees,floor:floors(patches),budget:45000,
    bare:(x,z)=>false,stops:[[...v.stop,'Chautari']],fact:'Slate roofs and ochre walls on the terraces. Rest at the chautari, everybody does.',
    draw:slowly('village',{v,houses,stairs}),v,houses,stairs}
})
// The low side of a round platform decides its height, or the uphill step would be buried.
export function ring([x,z]){let lo=1e9,hi=-1e9;for(let i=0;i<8;i++){const h=rise(x+2.9*cos(i*PI/4),z+2.9*sin(i*PI/4));lo=min(lo,h);hi=max(hi,h)}return max(lo,hi-.32)}

// ---- Bungee on the Seti Bridge.
const span=crossings.find(c=>c.i===301),stage=platform(span),S=stage
const deckAt=lazy(()=>rise(...S.at(S.t,S.first))+S.high)
export const jumpSite=lazy(()=>{
  const {st}=seti(),lip=S.at(S.t,S.lip-.05),n=shape().near(...S.at(S.t,S.lip+1.5))
  return {at:lip,heading:S.heading,top:deckAt(),water:st[n.i].level}
})
const bar=(t0,o0,t1,o1)=>{const p=S.at(t0,o0),q=S.at(t1,o1);return rect([(p[0]+q[0])/2,(p[1]+q[1])/2],hypot(q[0]-p[0],q[1]-p[1])+.06,.1,Math.atan2(q[1]-p[1],q[0]-p[0]))}
export const MATE=[.92,.75] // where the man of the crew waits, from the middle of the platform and from its first edge
export const bungeePlace={name:'Seti Bridge Bungee',ne:'सेती पुल बन्जी',at:S.at(S.t,S.first).map(v=>Math.round(v*10)/10),radius:15,far:700,hill:'bungee',kind:['sight','bridge'],ids:[],trees:[],budget:20000,
  bare:()=>false,fact:'Fifty-six metres from the platform to the white water of the Seti. The gorge is narrow, the cord is not long. Press E on the platform.',
  solids:[bar(S.t-S.half,S.foot,S.t-S.half,S.lip),bar(S.t+S.half,S.foot,S.t+S.half,S.lip),bar(S.t-S.half,S.lip,S.t+S.half,S.lip),post(S.at(S.t+MATE[0],S.first+MATE[1]),.15)],
  floor(x,z){
    const [t,o]=back([span.x,span.z],S.yaw,[x,z])
    if(abs(t-S.t)>S.half||o<span.w/2-.3||o>S.lip+.05)return null
    // Between the roadway and the first step one still stands on the bridge, not in the river below it.
    if(o<S.foot)return 0
    const share=o>=S.first?1:min(S.steps,1+floor((o-S.foot)/(S.first-S.foot)*S.steps))/S.steps
    return deckAt()-S.high*(1-share)-rise(x,z)
  },
  stops:[[...S.at(S.t-4,span.w/2-.7),'Steps to the platform']],
  visitors:[[-3,.75,'photo','F08'],[-2.1,1.1,'talk','M03'],[3.2,.8,'listen','F06'],[4.3,.9,'phone','M07']].map(([t,o,type,kind])=>{const [x,z]=S.at(S.t+t,span.w/2+o);return {x,z,type,kind,yaw:PI-S.heading+(t<0?-.5:.5)}}),
  draw:draw('bungee',{span,stage,site:jumpSite,deck:deckAt})}

// ---- Rafting on the Seti below the gorge: the put-in, and the stones of the rapids in parts.
const mid=k=>[river[k*4]*.1,river[k*4+1]*.1],stations=river.length/4
const reach=Math.max(...Array.from({length:stations},(_,k)=>hypot(mid(k)[0]-mid(stations>>1)[0],mid(k)[1]-mid(stations>>1)[1])))
export const raftPlace={name:'Seti Rafting',ne:'सेती र्‍याफ्टिङ',at:mid(stations>>1),radius:Math.ceil(reach+45),hill:'raft',kind:['sight','boat'],ids:[],trees:[],budget:45000,bare:()=>false,
  fact:'1.8 km of grey glacier water with stones in the wrong places. Hold the raft straight and paddle.',
  solids:[rect(frame(banks[0],.6)(3.2,0),.24,.24),rect(frame(banks[0],.6)(-3.2,0),.24,.24)],stops:[[...banks[0],'Put-in'],[...banks[1],'Take-out']],
  sections:Array.from({length:Math.ceil(stations/15)},(_,k)=>{const from=k*15,to=min(stations-1,from+15),at=mid(min(stations-1,from+7));return {name:'Seti Rafting',at,radius:150,far:300,near:90,draw:draw('rapids',{river,from,to,banks:k===0?[banks[0],0]:to===stations-1?[banks[1],1]:null})}}),
  draw:draw('rapids',{river,from:0,to:0})}

// ---- The trail from Sarangkot: a gate of two bamboos at every checkpoint.
const start=[trail.line[0]*.1,trail.line[1]*.1],polesOf=([x,z,a,h])=>{const P=frame([x,z],a);return [P(0,-h),P(0,h)]}
export const trailPlace={name:'Sarangkot Downhill',ne:'सराङकोट डाउनहिल',at:[(start[0]+trail.checks.at(-1)[0])/2,(start[1]+trail.checks.at(-1)[1])/2],hill:'trail',kind:['sight','bicycle'],ids:[],trees:[],budget:20000,bare:()=>false,
  radius:Math.ceil(hypot(start[0]-trail.checks.at(-1)[0],start[1]-trail.checks.at(-1)[1])/2+260),fact:'4.4 km and 740 m of height on village paths, stairs of roots and one road. The clock starts at the top.',
  solids:trail.checks.flatMap(c=>polesOf(c).map(p=>post(p,.07))),stops:[[...start,'Start']],
  sections:[[...start,trail.gate[2],trail.gate[3]],...trail.checks].map((c,i,all)=>({name:'Sarangkot Downhill',at:[c[0],c[1]],radius:9,far:260,near:60,draw:draw('gate',{c,i,last:i===all.length-1})})),
  draw(){}}

// ---- Viewpoints.
export const lookouts=views.map(v=>{
  const P=frame(v.at,v.turn)
  return {name:v.name,ne:v.ne,at:v.at,radius:9,far:380,hill:'view',kind:['sight','viewpoint'],ids:[],trees:[],budget:12000,bare:(x,z)=>hypot(x-v.at[0],z-v.at[1])<3.4,
    fact:'The board names what stands behind it: '+v.sees.map(k=>peaks[k][0]).join(', ')+'.',
    solids:[rect(P(0,-1.1),3.5,.7,v.turn),rect(P(0,2.35),1.9,.46,v.turn)],stops:[[...P(1.7,1.1),'Board']],
    visitors:[{x:P(-2.3,.3)[0],z:P(-2.3,.3)[1],type:'photo',kind:'M03',yaw:PI-v.turn+PI}],draw:draw('view',{v,peaks}),v}
})
// ---- The ultralight stands at the old airport and starts towards the lake.
export const hangar=airport.stops[0].slice(0,2)
const ends=[[1743.7,399.4],[816.5,1509.9]],run=(k,m)=>{const [p,q]=[ends[k],ends[1-k]],l=hypot(q[0]-p[0],q[1]-p[1]);return [p[0]+(q[0]-p[0])*m/l,p[1]+(q[1]-p[1])*m/l]}
export const strip=[run(0,60),run(1,60)]
export const hillPlaces=[...settled,bungeePlace,raftPlace,trailPlace,...lookouts]
export const herd=villages.flatMap(v=>v.herd)
export const baked={villages,trail,river,banks,peaks,views}
export {S as stage,span}
