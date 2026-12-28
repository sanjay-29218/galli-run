// Tripura Sundari's Mahadev temple. OSM 113693615 outlines the stepped
// platform, not the much smaller triple-door sanctum. +z is the south stair.
import {precinct} from './golden-temple.js'
import {statue,withStatues} from '../statues.js'
const pi=Math.PI,wood=0xc7ac91,carving=0xaa8c73,gilt=0xe4b65f,brass=0xb0814b,brick=0xf1be9f
const site=precinct(545.64,1483.85,.0435)
const {p,frame,block,solids,floor}=site

// The valley temples have tall plinth courses, each exactly three risers.
// Extend each tread into the next course, so collision and stone always meet.
export function terraces(s,width,depth,count,side,wall,tint){
  for(let i=0;i<count;i++)s.steps.push([0,0,width-i*2.1,depth-i*2.1,(i+1)*.66,tint,wall])
  for(let j=0;j<count*3;j++){
    const edge=(side%2?width:depth)/2+1.05-.35*j
    const [u,v]=[[0,1],[-1,0],[0,-1],[1,0]][side]
    s.steps.push([u*(edge-.2),v*(edge-.2),u?.4:2.68,v?.4:2.68,(j+1)*.22,0xccc4b9,54])
  }
}
export function greatBell(b,f,h,detail){
  for(const x of [-.91,.91]){
    b.box(...f(x,0),.34,.4,h,2.24,0xa69c8c,f.a,53,53)
    if(detail)b.box(...f(x,0),.5,.52,h+2,.2,0xbeb19c,f.a,27,53)
  }
  b.box(...f(0,0),2.5,.48,h+2.2,.32,0x948e82,f.a,53,53)
  if(!detail)return
  for(const x of [-.77,.77])b.beam(f(x,0),f(0,0),h+2.26,h+1.64,.052,brass,56)
  b.lathe(...f(0,0),[[.04,.52],[.07,.65],[.035,.82],[.49,.82],[.51,.87],[.49,.92],[.33,1.09],[.27,1.38],[.31,1.43],[.24,1.52],[.11,1.57],[.14,1.7],[.05,1.79],[.045,2.23]].map(([r,y])=>[r,y+h]),0xad8156,56,28,1)
  b.drum(...f(0,0),h+1.32,.302,.05,gilt,32,.302,24)
}
terraces(site,19.6,19.84,4,0,59,brick)
block(0,0,10.48,10.48)
block(-4,8.43,2.53,.52)
block(0,16.2,1.3,1.3)
block(-13.3,0,2.45,1.84)
block(13.6,0,2.18,2.18)
const corners=[[-7.38,7.49],[7.38,7.49],[-7.38,-7.49],[7.38,-7.49]]
for(const q of corners)block(...q,2.65,2.65)
const trees=[[-17,12,'pipal',.9],[18,-15,'jacaranda',1.1],[15,14,'bottlebrush',.98],[-10,-17,'ashoka',.92],
  ...[-1,1].flatMap(t=>[[7.92*t,10.4,'shrub',.86],[6.6*t,10.3,'marigold',1.2],[5.8*t,10.34,'marigold',.94],[9*t,-10.8,'rose',1.1]])].map(([u,v,k,r])=>[...p(u,v),k,r,0])

function* pagoda(b,detail){
  const {box,masonry,roof}=site.tools(b,detail)
  const rect=(u,v,w,d)=>[p(u-w,v-d),p(u+w,v-d),p(u+w,v+d),p(u-w,v+d)]
  b.flat(rect(0,0,16,18.4),.058,0xd7bc9f,36,undefined,2)
  if(detail){
    b.flat(rect(0,14,2.4,4.35),.092,0xded3bd,54,undefined,2)
    for(const k of [-1,1]){
      b.flat(rect(k*7.3,13.5,4.15,3.38),.083,0xd2c594,45,undefined,2.5)
      b.flat(rect(k*6,-13.3,3.6,2.76),.08,0xd6bc94,46,undefined,2.5)
    }
    for(let i=0;i<4;i++){
      const w=19.6-i*2.1,d=w+.24,h=(i+1)*.66
      masonry(0,0,w+.09,d+.09,h-.145,.085,0xbb8464,37)
      masonry(0,0,w+.16,d+.16,h-.065,.041,0xe2c7a4,54)
    }
    for(const x of [-1.28,1.28]){
      b.beam(p(x,10.91),p(x,7.1),1.04,3.38,.048,0x988b76,56)
      for(let j=0;j<4;j++)box(p,x,10.86-j*1.05,.045,.045,.44+j*.66,.68,0x76675a,56)
    }
    yield
  }
  // Three carved door leaves under projecting brackets and a painted cornice.
  masonry(0,0,10.48,10.48,2.64,6.76,brick,59)
  for(let k=0;k<4;k++){
    const f=frame(0,0,k*pi/2)
    box(f,0,5.26,6.68,.19,2.66,3.25,carving,31)
    if(!detail)continue
    for(const u of [-2.07,0,2.07]){
      box(f,u,5.39,1.76,.13,2.75,2.78,0xb68d66,30)
      for(const sign of [-1,1]){
        for(const y of [3.03,4.12])box(f,u+sign*.414,5.476,.7,.07,y,.87,wood,29)
        box(f,u+sign*.835,5.49,.15,.29,2.7,2.87,carving,27)
        b.beam(f(u+sign*.81,5.59),f(u,5.59),5.12,5.69,.23,wood,27)
        box(f,u+sign*.139,5.56,.068,.09,3.72,.27,gilt,56)
      }
      box(f,u,5.53,.09,.14,2.7,2.64,wood,27)
      box(f,u,5.53,1.9,.24,5.53,.23,carving,27)
    }
    for(const sign of [-1,1]){
      for(let i=0;i<3;i++)box(f,sign*(3.17+i*.21),5.45,.21,.34,3.05+i*.66,2.82-i*.66,wood,27)
      box(f,sign*3.39,5.59,1.09,.71,2.66,.19,0x685248,54)
      for(let i=0;i<5;i++){
        const q=f(sign*(3.04+.18*i),5.83)
        b.drum(...q,2.85,.077,.075,i%2?brass:0x975241,56,.085,8)
        b.drum(...q,2.925,.024,.086,0xffc06c,89,0,6)
      }
    }
    box(f,0,5.49,8.42,.58,5.79,.23,wood,27)
    box(f,0,5.39,10.94,.58,6.05,.4,0xe4bd89,28)
    for(let j=-13;j<=13;j++)box(f,j*.388,5.7,.184,.093,6.17,.16,[0x327585,0x9b422d,0x4b7863][(j+15)%3],50)
    for(const u of [-3.58,0,3.58]){
      const w=u?1.18:2
      box(f,u,5.31,w,.24,6.59,1.38,carving,29)
      box(f,u,5.43,w+.38,.42,7.98,.14,wood,27)
    }
    yield
  }
  // The broad lower roof carries clay tiles. Higher hips are seamed metal.
  for(const [w,y,h,neck,wall,col,id] of [[18.8,9.21,2.26,3.16,5.24,0xe4bc99,58],[11.96,13.61,1.91,1.86,3.16,0xb28857,56],[6.84,17.11,1.74,.36,1.86,0xd3a561,56]]){
    if(y>10)masonry(0,0,wall*2,wall*2,y-2.71,2.8,0xd6a782,59)
    roof(0,0,w,w,y,h,neck,0,id,col,Math.ceil(w*1.48))
    if(!detail)continue
    yield
    for(let k=0;k<4;k++){
      const f=frame(0,0,k*pi/2),r=w/2,n=Math.round(w/.32)
      if(y>10)box(f,0,wall+.06,wall*.84,.18,y-1.93,1.21,carving,29)
      box(f,0,wall,2*wall+.34,.5,y-2.12,.2,wood,27)
      for(let i=0;i<n;i++){
        const t=i*2/n-1,T=t+2/n,H=a=>y+.39*a**6
        const l=f(t*r,r),q=f(T*r,r)
        b.beam(l,f(t*(r-1.5),r-1.5),H(t)-.124,y-.067,.11,wood,30)
        if(id===58){
          const fold=f((t+1/n)*r,r+.054),a=H(t)-.19,c=H(T)-.19
          b.quad([[l,a-.29],[fold,a-.31],[fold,a],[l,a]],0xb4322a,50)
          b.quad([[fold,a-.31],[q,c-.29],[q,c],[fold,a]],0xcf4530,50)
          b.beam(l,q,a-.202,c-.202,.023,0xf0cc93,50)
        }
      }
      b.beam(f(r-.08,r-.08),f(r+.18,r+.18),y+.4,y+.68,.11,brass,56)
      for(const t of [-.985,-.71,-.39,-.13,.13,.39,.71,.985]){
        const x=t*(r-.52)
        b.beam(f(t*wall,wall),f(x,r-.5),y-2.52,y-.095,.25,wood,27)
      }
      if(k%2||w>14)yield
    }
  }
  b.lathe(...p(0,0),[[.5,18.83],[.56,18.98],[.24,19.13],[.38,19.46],[.33,19.69],[.14,19.86],[.22,20.02],[.08,20.16],[0,20.96]],gilt,56,detail?28:10)
  for(const q of rect(0,0,.68,.68))b.beam(q,p(0,0),18.74,20.46,.062,brass,56)
  greatBell(b,frame(-4,8.43),1.32,detail)
  yield
  for(const [u,v] of corners){
    masonry(u,v,2.65,2.65,1.32,.91,brick,59)
    masonry(u,v,1.43,1.43,2.2,1.55,brick,59)
    box(p,u,v-Math.sign(v)*.73,.98,.2,2.21,1.39,wood,31)
    roof(u,v,4.1,4.1,3.69,.91,.64,.72,58,0xe3be9a,8)
    masonry(u,v,1.28,1.28,4.41,1.06,brick,59)
    roof(u,v,2.51,2.51,5.41,.81,.12,.61,58,0xd6b598,6)
    b.lathe(...p(u,v),[[.18,6.2],[.22,6.38],[.08,6.5],[0,6.91]],gilt,56,detail?24:6)
    if(detail){
      for(const y of [3.69,5.41]){
        const r=y===3.69?2.05:1.255
        for(let k=0;k<4;k++){
          const f=frame(u,v,k*pi/2)
          b.wall(f(-r*.82,r),f(r*.82,r),y-.38,y-.15,0xbb362a,50,2,.27)
          b.beam(f(-r*.82,r),f(r*.82,r),y-.34,y-.34,.031,0xe6b676,50)
        }
      }
      yield
    }
  }
  masonry(-13.3,0,2.45,1.84,.07,1.58,brick,59)
  masonry(13.6,0,2.18,2.18,.07,.98,brick,59)
  if(detail){
    // Raised lotus mouldings on the queen's pillar and darkened bronze rings.
    for(const y of [.77,3.82,4.13,4.48]){
      const r=y>4.4?.838:y>4?.62:.414
      b.drum(...p(0,16.2),y,r,.084,0x917655,56,r+.019,28)
    }
    for(let i=0;i<24;i++){
      const f=frame(0,16.2,i*pi/12)
      b.beam(f(0,.55),f(0,.84),4.11,4.45,.116,0x987e51,32)
      b.beam(f(0,.37),f(0,.36),.74,3.86,.047,0xb5a694,53)
    }
    yield
  }
  // Iron trishul opposite the bull.
  box(p,13.6,0,.14,.14,1.05,5.48,0x534b43,56)
  for(const s of [-1,1]){
    b.beam(p(13.6,0),p(13.6,.63*s),4.25,4.56,.13,0x524d46,56)
    b.beam(p(13.6,.63*s),p(13.6,.82*s),4.56,6.12,.12,0x524d46,56)
  }
  const q=p(0,16.2)
  masonry(0,16.2,1.3,1.3,.08,.39,0xb5a99a,53)
  b.lathe(...q,[[.52,.47],[.4,.69],[.32,3.88],[.51,4.06],[.83,4.38],[.84,4.58],[.62,4.68],[0,4.68]],0xb1a699,53,detail?28:8)
  if(!detail)return
  yield
  statue(b,'nandi',p(-13.3,0),1.65,p.a-pi/2,.75,0xafaaa1,53,1)
  yield
  statue(b,'king',q,4.68,p.a+pi,.55,0xc29453,56,1,true)
  yield
  for(let i=-3;i<=3;i++){
    const t=i*.29,head=p(.62*Math.sin(t),16.29)
    b.beam(p(0,16.54),head,5.68,6.35-.09*Math.abs(i),.11,brass,56)
    b.blob(...head,6.34-.09*Math.abs(i),.103,.14,.14,brass,56,12)
  }
}
export const tripureshwar={
  name:'Tripureshwar Mahadev',ne:'त्रिपुरेश्वर महादेव मन्दिर',at:p(0,0),radius:26,
  ids:[113693615],solids,floor,trees,stops:[[...p(0,13.8),'South stair'],[...p(15,-7),'Trishul']],draw:withStatues(pagoda,38000)
}
