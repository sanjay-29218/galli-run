// Patale Chhango, Davis Falls: the Phewa's outflow rushes down a slot it has polished into beds
// of pebble rock, drops from pool to pool and goes underground in front of the visitors' rail.
// After photographs of the slot from the south rail and of the pond and the gate:
// https://commons.wikimedia.org/wiki/Category:Devi%27s_Falls
import {rise} from '../../terrain.js'
import {frame as craftFrame} from '../../places/ktm-craft.js'
import {stall} from '../../places/devotion.js'
import {opening,holds} from '../holes.js'
import {sheet,growing,water,boulder,fern,vine,roots,crag,scoop,noise,random,shade,blend,lerp,clamp,step} from '../rock.js'
import {mist} from '../mist.js'
import {signs} from '../boards.js'
import {fence,barrier} from '../fence.js'
import {site,frame,ring,rect,slab,mix,length,tau,white} from './site.js'
const at=[-898,2150]
// The line of the stream, and per metre along it: half width west, half width east, depth of the bed.
const course=[[-877,2117],[-886,2128],[-892,2138],[-897,2148],[-902,2158],[-906.6,2167.5],[-911.3,2176],[-912.6,2179.4]]
const table=[[0,2.6,2.4,.42],[8,3,2.3,.8],[14,3.4,2.1,1.0],[19,3.8,2.1,1.3],[20.6,3.9,2.1,3.0],[31,4.2,2.3,3.6],[32.6,4.3,2.4,6.2],[43,4.6,2.6,7.0],[50,4.6,2.7,7.6],[52,4.6,2.7,12.4],[58,4.2,2.6,13.2],[62,3.3,2.4,14],[64.5,2.7,2.3,19],[69.5,2.5,2.4,23],[72.4,2.3,2.3,23],[73.4,1.5,1.5,23],[73.9,.1,.1,23]]
const runs=course.slice(1).map((p,i)=>length(course[i],p)),LONG=runs.reduce((a,b)=>a+b)
const END=table.at(-1)[0]
function row(s){
  let i=0,l=s*LONG/END
  while(i<runs.length-1&&l>runs[i])l-=runs[i++]
  const t=clamp(l/runs[i]),a=course[Math.max(0,i-1)],p=course[i],q=course[i+1],e=course[Math.min(course.length-1,i+2)]
  const f=d=>.5*(2*p[d]+(q[d]-a[d])*t+(2*a[d]-5*p[d]+4*q[d]-e[d])*t*t+(3*p[d]-a[d]-3*q[d]+e[d])*t**3)
  let k=1
  while(k<table.length-1&&table[k][0]<s)k++
  const u=table[k-1],v=table[k],m=clamp((s-u[0])/(v[0]-u[0])),g=d=>lerp(u[d],v[d],m)
  return {s,x:f(0),z:f(1),L:g(1)+.35*noise(s*.31,1,5)*step(0,6,s)*step(73,68,s),R:g(2)+.3*noise(s*.37,8,5)*step(0,6,s)*step(73,68,s),D:g(3)}
}
function line(ds,fine){
  const list=[]
  for(let s=0;s<END-.01;s+=fine&&table.some((t,i)=>i&&(t[3]-table[i-1][3])/(t[0]-table[i-1][0])>.6&&s>table[i-1][0]-.6&&s<t[0]+.3)?ds*.45:ds)list.push(row(s))
  list.push(row(END))
  list.forEach((q,i)=>{const a=list[Math.max(0,i-1)],b=list[Math.min(list.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z);q.fx=(b.x-a.x)/l;q.fz=(b.z-a.z)/l;q.ex=q.fz;q.ez=-q.fx;q.top=rise(q.x,q.z)})
  return list // ex, ez point east, across the stream
}
let lay=null
function plan(){
  if(lay)return lay
  const st=line(1.2),rim=(q,c)=>[q.x+q.ex*c,q.z+q.ez*c]
  const holes=[]
  for(let i=1;i<st.length;i++)holes.push(opening([rim(st[i-1],-st[i-1].L),rim(st[i],-st[i].L),rim(st[i],st[i].R),rim(st[i-1],st[i-1].R)]))
  return lay={st,holes,rim}
}
const nearest=(x,z)=>{let best=null,r=1e9;for(const q of plan().st){const d=(x-q.x)**2+(z-q.z)**2;if(d<r){r=d;best=q}}return [best,Math.sqrt(r)]}
const inHole=(x,z)=>plan().holes.some(h=>holds(h,x,z))
// Where the map draws the stream below the ground, on its way to the cave.
const hidden=(x,z)=>{const t=clamp(((x+913)*-24+(z-2181)*60)/(24*24+60*60));return Math.hypot(x+913+24*t,z-2181-60*t)<8}
const box=[-948,2110,-868,2250]
const covers=(x,z)=>x>box[0]&&x<box[2]&&z>box[1]&&z<box[3]
const deep={
  box,holes:()=>plan().holes,
  dry(x,z){if(!covers(x,z))return false;if(hidden(x,z))return true;const [q,d]=nearest(x,z);return d<10&&q.s>1.5},
  floor(x,z){
    if(!covers(x,z))return null
    if(inHole(x,z)){const q=nearest(x,z)[0];return q.top-q.D-rise(x,z)}
    if(hidden(x,z))return 0
    const [q,d]=nearest(x,z)
    return d<9&&q.s>1.5?0:null
  },
  torrent:(x,z)=>covers(x,z)&&inHole(x,z),
  bank:(x,z)=>covers(x,z)&&nearest(x,z)[1]<14
}
const STONE=0xcdc1ae,DUSK=0xaca397,PALE=0xe0d7c8
function* channel(b,near){
  const st=line(near?.62:2.6,near),lips=near?[3.9,2.3,1.1,.34]:[1.6],wall=near?12:3,bed=near?3:1,half=lips.length+wall+bed,nu=half*2,nv=st.length-1
  const foot=st.map(()=>[0,0])
  const place=(i,j)=>{
    const q=st[j],side=i<=half?-1:1,k=side<0?i:nu-i,w=side<0?q.L:q.R,wide=q.L+q.R
    const P=(c,y,f=0)=>[q.x+q.ex*c+q.fx*f,y,q.z+q.ez*c+q.fz*f]
    if(k<lips.length){
      // Bare shelves on the western side, a trodden edge below the rail on the eastern.
      const e=lips[k]*(side<0?1.25+.5*noise(q.s*.13,4,4):.36)*step(-1,5,q.s),p=P(side*(w+e),0),g=rise(p[0],p[2])
      return [p[0],g+(k?.06+.05*noise(p[0]*.8,3,p[2]*.8)-.05*(near&&k===3):-.12),p[2]]
    }
    // It winds on its way down, so each wall leans over the water somewhere.
    const sway=d=>.75*Math.sin(q.s*.23+d*.42)*Math.min(1,d/3)*Math.min(1,q.D/5)
    const at=t=>{
      const d=t*q.D,y=q.top-d,p=P(side*w,0),pit=step(60,66,q.s)
      // Benches of harder rock step in towards a slot that is all the water needs.
      const n=t*4.2+.35*noise(q.s*.16,side*5,2),f0=Math.floor(n),bench=clamp((f0+step(.5,.95,n-f0))/4.2)
      let c=w*lerp(lerp(1,clamp(1.5/w,.34,.9),step(0,.72,bench)),1+.45*Math.sin(t*2.6),pit)
      const amp=Math.min(1,q.D/3)*step(0,.9,d)*Math.min(1,wide/3)
      c-=amp*(scoop(p[0]+side*7,y,p[2],2.7,.95)+.55*crag(p[0]*1.6,y,p[2]*1.6,{bed:.62,ledge:.55,bulge:.2,joints:.25}))
      c=Math.max(.42,c)
      // The far end leans forward over the hole into which it all goes.
      const f=step(66,END,q.s)*(1.1*Math.sin(Math.min(1,d/10)*2.2)+.045*d+amp*.8*crag(p[0]*1.2,y,p[2]*1.2,{bed:.7,ledge:.7,bulge:.3}))
      return [side*c+sway(d),y,f]
    }
    if(k<lips.length+wall){const [c,y,f]=at((k-lips.length)/wall);return P(c,y+.03*(k===lips.length),f)}
    const [c,,f]=at(1),o=(k-lips.length-wall)/bed,m=sway(q.D)
    if(!o)foot[j][side<0?0:1]=c
    return P(lerp(c,m,o),q.top-q.D-.28*o+.16*noise(q.s*1.1,c+o*2,2),f)
  }
  yield* growing(b,nu,nv,place,(i,j,p,k)=>{
      const q=st[j],d=Math.max(0,q.top-p[1]),east=i>half,t=noise(p[0]*.12,p[1]*.5,p[2]*.12)
      const dark=.52+.48*Math.exp(-d/(2.2*(q.L+q.R))),low=step(1.7,.1,p[1]-(q.top-q.D))
      const c=blend(t>0?STONE:DUSK,PALE,clamp(.2+t*.7))
      const e=i<lips.length||nu-i<lips.length
      return [shade(c,dark),clamp(.18+.4*noise(p[0]*.21,7,p[2]*.21)+.75*low+.35*step(50,64,q.s)),e?(east?.62:.30+.3*noise(p[0]*.3,1,p[2]*.3)):(east?.40:.20)-.045*d+.3*noise(p[0]*.23,p[1]*.2,p[2]*.23)]
  })
  const nw=near?6:2
  const drop=j=>{const a=st[Math.max(0,j-1)],c=st[Math.min(nv,j+1)];return clamp((c.D-a.D)/(Math.hypot(c.x-a.x,c.z-a.z)+.01)/1.4)}
  water(b,nw,nv,(i,j)=>{
    const q=st[j],[l,r]=foot[j],c=lerp(l-.25,r+.25,i/nw),e=1-Math.abs(i/nw*2-1),f=.35*drop(j)
    return [q.x+q.ex*c+q.fx*f,q.top-q.D+.16+.12*e+(near?.09*noise(q.s*1.7,i*1.3,6)*(1+2*drop(j)):0)+.25*drop(j)*e,q.z+q.ez*c+q.fz*f]
  },(i,j)=>{
    const q=st[j],after=Math.max(...[1,2,3,4].map(k=>drop(Math.max(0,j-k))*(1-k*.18)))
    return [clamp(.30+.75*drop(j)+.5*after+.2*step(8,20,q.s)),1.6+2.4*drop(j)+.7*after,.30+.70*Math.exp(-q.D/(2.6*(q.L+q.R)))]
  })
  if(!near)return
  // Blocks jammed in the slot, potholes' leftovers in the bed.
  for(const [s,c,k] of [[4,-1.2,.45],[9,1,.6],[12.5,-1.6,.7],[17,-.9,.8],[18.6,1.1,.6],[24,.7,.75],[29.8,-.9,.9],[37,.5,.6],[49,-.5,.7],[58,.6,.8]]){
    const q=row(s),j=st.findIndex(v=>v.s>=s),u=st[j]
    boulder(b,q.x+u.ex*c,q.z+u.ez*c,u.top-u.D-.25,k*1.3,k*.8,k,{seed:s*7|0,tint:shade(STONE,.25+.75*Math.exp(-u.D/7)),wet:.8,moss:.1,n:12})
  }
  yield
  for(let j=2;j<nv;j++){
    const q=st[j],r=n=>random(j*17+3,n)
    for(const side of [-1,1]){
      const w=side<0?q.L:q.R,p=[q.x+q.ex*side*w,q.z+q.ez*side*w],yaw=Math.atan2(-q.ex*side,-q.ez*side),k=side<0?0:20
      if(q.D<1.2||q.s>71)continue
      if(r(k+1)<(side<0?.5:.34)){
        const i=lips.length+1+Math.floor(r(k+2)**1.5*5),v=place(side<0?i:nu-i,j)
        fern(b,v[0],v[1],v[2],.28+.42*r(k+3),yaw,j,{light:.7+.3*Math.exp(-(q.top-v[1])/6),n:8})
      }
      if(r(k+4)<(q.s>38?.42:.15))vine(b,p[0]-q.ex*side*.1,q.top+.1,p[1]-q.ez*side*.1,Math.min(q.D*.75,1.4+4*r(k+5)),yaw,j,{n:3,wide:1.1,fine:true})
    }
  }
  const v=st[Math.floor(nv*.72)]
  roots(b,(s,h)=>{const c=-(v.L-.05-.02*h);return [v.x+v.ex*c+v.fx*s,v.top+h,v.z+v.ez*c+v.fz*s]},6,5,3)
}
// Where people stand: along the eastern edge, round the hole and back into the garden.
const edge=s=>lerp(1.15,.45,step(56,64,s))
// The mapped path runs along the east side: the rail stands between it and the slot.
const path=[[-887.7,2137.8],[-896.3,2154.6],[-907.4,2176.4]]
const off=(x,z)=>Math.min(...[0,1].map(i=>{const [a,b]=path[i],u=path[i+1][0]-a,v=path[i+1][1]-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v));return Math.hypot(a+u*t-x,b+v*t-z)}))
const rail=(()=>{
  const st=line(2.2),e=st.filter(q=>q.s>9&&q.s<71).map(q=>{let k=edge(q.s),p;do p=[q.x+q.ex*(q.R+k),q.z+q.ez*(q.R+k)];while(off(...p)<.85&&(k-=.05)>.15);return p}),w=st.filter(q=>q.s>34&&q.s<71).map(q=>[q.x-q.ex*(q.L+edge(q.s)+.3),q.z-q.ez*(q.L+edge(q.s)+.3)]).reverse()
  const t=st.at(-1),end=[-.75,0,.75].map(a=>[t.x+t.fx*1.5*Math.cos(a)+t.ex*2.6*Math.sin(-a)*-1,t.z+t.fz*1.5*Math.cos(a)+t.ez*2.6*Math.sin(-a)*-1]).reverse()
  return [...e,...end,...w]
})()
const PO=[-908.9,2145.4],HILL=[-927.5,2156.5]
function pond(b,near){
  const n=near?28:12
  b.lathe(...PO,[[4.3,0],[4.3,.10],[3.9,.12]],0xcfc6b4,53,n,1.4)
  // Lotus petals of painted cement round the rim.
  for(let r=0;r<(near?2:1);r++)for(let i=0;i<16;i++){
    const a=(i+r*.5)*tau/16,R=3.55-r*.38,Q=(o,s)=>[PO[0]+Math.cos(a)*(R+o)-Math.sin(a)*s,PO[1]+Math.sin(a)*(R+o)+Math.cos(a)*s],c=r?0xc9d3c6:0x9fb5a8
    const e=[[Q(-.5,-.42),.40+r*.10],[Q(-.5,.42),.40+r*.10],[Q(.25,.5),.30+r*.10],[Q(.62,0),.20+r*.13],[Q(.25,-.5),.30+r*.10]]
    b.quad([e[0],e[1],e[2],e[4]],c,49);b.quad([e[4],e[2],e[3],e[3]],c,49)
    for(const [p,q] of [[2,3],[3,4]])b.quad([[e[p][0],.08],[e[q][0],.08],[e[q][0],e[q][1]],[e[p][0],e[p][1]]],shade(c,.8),49)
  }
  b.lathe(...PO,[[2.75,.1],[2.8,.52],[2.7,.60],[2.42,.60],[2.34,.52],[2.34,.12]],0xb27b45,53,n,1.4)
  b.flat(ring(PO,2.36,n),.40,0x2c4038,51,Array.from({length:n-2},(_,i)=>[0,i+1,i+2]).flat(),2)
  // The dish everybody aims at, coins and red petals on the water.
  b.lathe(...PO,[[.5,.3],[.46,.44],[.36,.47],[.3,.42],[0,.41]],0x9a8a63,53,16,.8)
  if(near)for(let i=0;i<46;i++){const r=.5+1.75*Math.sqrt(random(i,3)),a=random(i,4)*tau;b.drum(PO[0]+r*Math.cos(a),PO[1]+r*Math.sin(a),.404,.035+.035*random(i,5),.004,i%3?0xc3222a:0xe8d9b0,50,.03,5)}
}
// The round house of the old hill villages, two storeys under two dark round eaves, on the
// footprint the map gives it.
const HOUSE=[[-925.2,2148.7],[-923.2,2149.3],[-921.1,2149.3],[-919.2,2148.5],[-917.6,2147.1],[-916.7,2145.3],[-916.4,2143.2],[-916.8,2141.2],[-917.9,2139.4],[-919.6,2138.1],[-921.5,2137.5],[-923.6,2137.6],[-925.6,2138.3],[-927.1,2139.7],[-928.1,2141.6],[-928.4,2143.6],[-927.9,2145.6],[-926.8,2147.4]]
function roundhouse(b,near){
  const C=[-922.35,2143.45],n=near?36:18,o=(a,r)=>[C[0]+r*Math.cos(a),C[1]+r*Math.sin(a)],door=Math.atan2(PO[1]-C[1],PO[0]-C[0])
  const RED=0xc4472a,CREAM=0xe9dcc2,DARK=0x3b2a22,ROOF=0x5a4f49
  b.lathe(...C,[[6.0,-.6],[6.0,.42],[5.85,.5],[4.4,.5]],0x9a8f80,53,n,1.6)
  // Lower wall: cream below, red above, then the veranda under its eave.
  b.lathe(...C,[[4.4,.5],[4.4,1.35]],CREAM,50,n);b.lathe(...C,[[4.42,1.35],[4.42,3.2]],RED,50,n)
  b.lathe(...C,[[6.75,2.62],[6.72,2.76],[5.4,3.28],[3.95,3.72]],ROOF,35,n,1.6);b.lathe(...C,[[4.4,3.05],[6.72,2.6]].reverse(),0x4a382c,30,n)
  // Upper storey and the cone.
  b.lathe(...C,[[3.95,3.6],[3.95,5.7]],RED,50,n);b.lathe(...C,[[4.0,3.72],[4.0,3.95]],CREAM,50,n)
  b.lathe(...C,[[5.35,5.28],[5.32,5.42],[3.2,6.35],[1.2,7.15],[.35,7.4],[.3,7.62],[0,7.7]],ROOF,35,n,1.6);b.lathe(...C,[[3.95,5.72],[5.32,5.26]].reverse(),0x4a382c,30,n)
  const at=(a,r)=>{const p=o(a,r);return craftFrame(...p,a-Math.PI/2)}
  for(let i=0;i<12;i++){
    const a=door+(i+.5)*tau/12,p=o(a,5.72)
    b.box(...p,.14,.14,.5,2.2,DARK,a,30,30)
    if(!near)continue
    b.beam(p,o(a,4.4),2.68,3.0,.1,DARK,30)
    // A low rail between the posts, open at the door.
    if(i!==11){const q=o(a+tau/12,5.72);b.beam(p,q,1.28,1.28,.07,DARK,30);b.beam(p,q,.78,.78,.05,DARK,30)}
  }
  for(let i=0;i<9;i++){
    const a=door+i*tau/9,F=at(a,4.42),U=at(a+.2,3.96)
    if(!i){b.box(...F(0,.03),1.25,.12,.5,2.0,DARK,F.a,30,30);b.box(...F(0,.08),1.0,.08,.56,1.84,0x6d4a34,F.a,30,30);for(let k=0;k<2;k++)b.box(...at(door,6.25+k*.36)(0,0),1.7,.4,0,.34-.17*k,0x9a8f80,F.a,53,53)}
    else{b.box(...F(0,.03),1.0,.12,1.3,1.15,DARK,F.a,30,30);b.box(...F(0,.07),.76,.08,1.42,.9,0x34424a,F.a,64,64)}
    b.box(...U(0,.03),.8,.12,4.15,.98,DARK,U.a,30,30);b.box(...U(0,.07),.58,.08,4.26,.76,0x34424a,U.a,64,64)
  }
  // Bulbs under the eave, on from dusk.
  if(near)for(const k of [1.5,4.5,7.5,10.5]){const p=o(door+k*tau/12,5.5);b.blob(...p,2.5,.06,.08,.06,0xffdca8,89,6)}
  // White dots and bands of lime wash, as on the old houses.
  if(near){for(let i=0;i<48;i++){const p=o(i*tau/48,4.44);b.blob(...p,1.42,.07,.05,.07,CREAM,50,5)}b.lathe(...C,[[4.45,2.95],[4.45,3.03]],CREAM,50,n)}
}
// The painted model of the Annapurnas, with Machhapuchhre in front of the row.
function hills(b,near){
  const P=frame(HILL,.35),n=near?34:12,m=near?12:4,peaks=[[-2.7,-.3,1.25,.8],[-1.75,-.5,1.55,.7],[-.7,-.45,1.35,.6],[.15,.12,2.05,.62],[1.05,-.4,1.45,.7],[2.0,-.45,1.7,.75],[2.9,-.3,1.15,.7]]
  const h=(u,v)=>{let t=0;for(const [a,c,k,w] of peaks){const d=Math.hypot((u-a)*(1+.2*Math.sin(v*5)),(v-c)*1.35)/w;t=Math.max(t,k*Math.exp(-d*1.25))}return t+.09*noise(u*4,3,v*4)*Math.min(1,t)}
  slab(b,rect(HILL,7.4,3.1,.35),0,.42,0xb9ab97,53)
  sheet(b,n,m,(i,j)=>{const u=(i/n-.5)*7,v=(j/m-.5)*2.8,e=(i&&i<n&&j&&j<m)?1:0,p=P(u,v),y=.42+e*h(u,v);return [p[0],y+rise(...p),p[1]]},(i,j,p,k)=>{
    const y=p[1]-rise(p[0],p[2])-.42,snow=step(.75,1.05,y+.2*noise(p[0]*5,1,p[2]*5))
    return [snow>.5?0xffffff:blend(0x7f9a5a,0x8d8a86,step(.2,.8,y)),0,-1]
  },{id:49})
  b.beam(P(-3.6,1.65),P(3.6,1.65),.5,.5,.10,0x2d64a8,49)
}
function* drawn(b,near){
  yield* channel(b,near)
  fence(b,rail,near)
  if(near)yield
  pond(b,near);hills(b,near)
  if(near)yield
  roundhouse(b,near)
  if(near)yield
  // Viewing floor at the foot of the falls and a place to sit.
  const t=row(END),P=frame([t.x,t.z],Math.atan2(-t.x+PO[0],t.z-PO[1]))
  for(const [x,z,a] of [[-911.5,2151,.35],[-906.2,2139.4,2.9],[-913.4,2140.4,-2.2]]){
    const F=frame([x,z],a)
    for(const s of [-1,1])b.box(...F(s*.6,0),.12,.42,0,.42,0x8d8578,a,49,49)
    b.box(...F(0,0),1.7,.46,.42,.07,0xb7ab97,a,49,49)
  }
  if(near){
    for(let i=0;i<14;i++){const a=i*tau/14,p=[PO[0]+5*Math.cos(a),PO[1]+5*Math.sin(a)];if(i%7===2)continue;b.lathe(...p,[[.17,0],[.23,.24],[.25,.27],[.2,.27],[0,.24]],0xa9573a,49,8,.6);b.drum(...p,.25,.19,.012,0x4a3a2c,49,.19,8);for(let k=0;k<3;k++)fern(b,p[0],.27+rise(...p),p[1],.4+.12*random(i,k),a+k*2.1,i*3+k,{n:6,light:1.15})}
    signs(b,'falls',[
      {at:[-906.4,2183.6],y:.75,w:1.5,h:.95,yaw:Math.PI*.1,bg:'#1d4f7c',edge:'#e8e2cf',lines:[['पाताले छाँगो',.34,'#fff7df'],['DAVIS FALLS',.24,'#ffffff'],['Do not cross the railing',.14,'#ffd76a']]},
      {at:[-912.9,2149.2],y:.7,w:1.3,h:.75,yaw:-.5,bg:'#8d2a1e',edge:'#f0d9a0',lines:[['मनोकामना पोखरी',.34,'#ffe9b0'],['WISHING POND',.24,'#ffffff']]}
    ])
    for(const [x,z] of [[-906.4,2183.6],[-912.9,2149.2]])b.drum(x,z,0,.04,.8,0x4a4f4c,56,.04,8)
    const st=line(2)
    mist(b,'falls',[[20.6,.7,2.2],[33,.9,3],[52,1,4],[56,.7,4],[65,1,5],[68,1,6]].map(([s,k,size])=>{const q=st.find(v=>v.s>=s);return [q.x,q.z,-q.D+1,k,size]}))
  }
}
// The street front: orange boards, a blue sheet roof, and souvenirs all the way in.
const A=[-973,2241],B=[-950,2198],D=length(A,B),along=(t,o)=>[A[0]+(B[0]-A[0])*t/D-(B[1]-A[1])/D*o,A[1]+(B[1]-A[1])*t/D+(B[0]-A[0])/D*o]
const facing=(x,z)=>Math.atan2(-x,z),dir=[(B[0]-A[0])/D,(B[1]-A[1])/D],away=[-dir[1],dir[0]]
const stalls=[]
for(let i=0;i<9;i++)for(const s of [-1,1]){const t=13.2+i*2.65;if(t<34)stalls.push([t,s,i])}
function* front(b,near){
  const g=along(9.5,0),a=facing(-dir[0],-dir[1]),F=craftFrame(...g,a),W=7.4
  for(const s of [-1,1])b.box(...F(s*(W/2-.25),0),.5,.7,0,3.5,0xc4301f,a,49,49)
  b.box(...F(0,0),W,.62,3.05,1.55,0xe2621f,a,49,49)
  // Low gable of blue sheet over the board.
  for(const s of [-1,1])b.quad([[F(s*(W/2+.35),.75),4.52],[F(0,.75),5.35],[F(0,-1.6),5.35],[F(s*(W/2+.35),-1.6),4.52]],0x2f74b5,56,4,2)
  b.quad([[F(-W/2,.33),4.58],[F(W/2,.33),4.58],[F(0,.33),5.3],[F(0,.33),5.3]],0xe2621f,49)
  for(const s of [-1,1])b.beam(F(s*(W/2+.35),.76),F(0,.76),4.56,5.4,.09,0x2b62a0,49)
  if(near){
    signs(b,'falls-gate',[{at:F(0,.33),y:3.12,w:6.4,h:1.42,yaw:Math.atan2(-dir[0],-dir[1]),bg:'#e2621f',lines:[['WEL-COME',.15,'#fff'],['पाताले छाँगो',.34,'#fff'],["DEVI'S FALL",.30,'#fff'],['POKHARA-17',.11,'#ffe7c8']]}])
    yield
  }
  const kinds=['cloth','beads','brass','cloth','puja','beads','tea','cloth','brass']
  for(const [t,s,i] of stalls){
    const p=along(t,s*2.45),f=craftFrame(...p,facing(-s*away[0],-s*away[1]))
    if(near){stall(b,f,0,0,0,kinds[(i+(s>0?4:0))%9],i*3+(s>0),'sheet',2.3);yield}
    else{b.box(...p,2.4,.9,0,.7,0x9c5a3c,f.a,50,50);b.box(...p,2.8,1.7,2.35,.1,[0x2f5f94,0xd8762a,0xb23a2c][i%3],f.a,50,50)}
  }
}
const whole=steps=>Object.assign((b,near)=>{for(const _ of steps(b,near));},{steps})
const own=site("Devi’s Falls",'पाताले छाँगो',at,40,[-897,2164.5,'Riverside rail'],whole(drawn),{
  near:90,far:900,flood:[0,0],ids:[29414],
  solids:[...barrier(rail),ring(PO,2.9,16),HOUSE,rect(HILL,7.4,3.1,.35)],
  trees:[[-902,2132,'pipal',1.15,0],[-906,2131,'bamboo',1.1,0],[-913.5,2154.5,'bamboo',.9,0],[-883,2143,'pipal',.95,0],[-894.5,2166,'bamboo',1,0],[-920,2177,'pipal',1.05,0],[-901,2180.5,'shrub',1.3,0],[-889,2119,'shrub',1.4,0],[-896,2126,'shrub',1.5,0],[-934,2146,'shrub',1.2,0],[-931,2134,'camphor',.9,0]]
})
const gate={name:"Devi's Falls gate",at:along(22,0),radius:20,near:80,far:500,decor:true,flood:[0,0],draw:whole(front)}
export const falls={...own,sections:[own,gate],deep,
  solids:[...own.solids,...[-1,1].map(s=>rect(along(9.5,s*3.45),.5,.7,facing(-dir[0],-dir[1]))),...stalls.map(([t,s])=>rect(along(t,s*2.45),2.3,.9,facing(-s*away[0],-s*away[1])))]}
