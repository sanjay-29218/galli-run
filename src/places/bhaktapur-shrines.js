import {statue} from '../statues.js'
import {court,place,terraces,tower,stone,ash,wood,tile,gold,signs} from './bhaktapur-craft.js'
// OSM temple outlines represent different parts of each shrine. At Shilu
// Mahadev the outline is the whole brick plinth, at Siddhi Laxmi the cella.
const v=court(11813.34,3746.55,1.48),l=court(11805,3755.7,1.657),f=court(11826,3722.4,.026)
const platforms=[terraces(v,8.18,2,.85,.71,3,2.08,true),terraces(l,8.45,4,.69,.63,3,1.94,true),terraces(f,20.8,6,1.12,1.01,5,3.17)]
for(const [j,s] of [v,l,f].entries())s.block(0,0,[4,3.15,6][j],[4,3.15,6][j])
for(let j=0;j<4;j++)for(const a of signs)l.block(a*1.34,3.88-.69*j,.62,.62)
function* shikhara(b,near,s,t,y,k){
  const {box,crown}=t
  const band=(w,h,H,r=1,c=stone)=>box(s.p,0,0,w*k,w*k,y+h*k,H*k,c,53,54,r)
  band(4.07,0,3.56)
  for(const h of [0,.37,2.89,3.31])band(4.58,h,.24,1.07)
  band(5.74,3.55,.43,.92)
  band(4.83,3.98,.36)
  for(let j=0;j<8;j++){
    const w=3.45-.24*j,h=4.34+.67*j
    band(w,h,.67,1-.28/w)
    if(near)band(w+.13,h,.13,1,ash)
  }
  crown(0,0,y+9.69*k,k)
  if(!near)return
  for(let i=0;i<4;i++){
    const face=s.frame(0,0,i*Math.PI/2)
    const detail=(x,z,w,d,h,H,c=stone,id=53)=>box(face,x*k,z*k,w*k,d*k,y+h*k,H*k,c,id)
    for(const u of [-1,0,1]){
      detail(u*1.36,2.04,1.13,.1,.61,1.64,0x665853,31)
      b.blob(...face(1.36*u*k,2.06*k),y+2.17*k,.57*k,.56*k,.11*k,0x665853,31,8,face.a)
    }
    for(const x of [-2.14,-.7,.7,2.14]){
      detail(x,2.34,.32,.34,0,3.57)
      for(const h of [.1,.52,2.49,2.83,3.19])detail(x,2.34,.51,.52,h,.24,ash)
    }
    for(let j=0;j<7;j++){
      detail(0,1.74-j*.126,.8-j*.056,.31,4.34+j*.67,.59,ash)
      detail(0,1.91-j*.126,.41-j*.03,.1,4.4+j*.67,.39,0x827975)
    }
    const q=face(1.72*k,1.72*k)
    b.lathe(...q,[[.59,4.32],[.57,5.14],[.69,5.24],[.42,5.41],[.25,6.07],[0,6.57]].map(([r,h])=>[r*k,y+h*k]),stone,53,9)
    if(i%2)yield
  }
}
function* shrines(b,near){
  for(const [i,s] of [v,l,f].entries()){
    const t=platforms[i](b,near)
    yield* shikhara(b,near,s,t,[1.5,2.6,6.14][i],[1.08,.78,1.53][i])
    if(near&&i)for(let j=0;j<4;j++){
      const a=i===1?.63:1.01,z=i===1?3.88-.69*j:9.83-1.12*j,x=i===1?1.34:2.22
      for(const side of signs){
        t.masonry(x*side,z,a,a,.1+a*(j+1),.25,ash,53)
        statue(b,['singha','elephant','rider','singhini'][j],s.p(x*side,z),.35+a*(j+1),s.p.a,a*.71,stone,53,2)
      }
      yield
    }
  }
}
export const stoneTemples=place('Siddhi Lakshmi and Vatsala Durga','सिद्धिलक्ष्मी र वत्सला दुर्गा',l.p(0,0),59,[211082584,211082585,185750794],[v,l,f],[[11799,3756,'Stone guardians'],[11807.4,3750.7,'Vatsala Durga'],[11826,3736,'Fasidega']],shrines)
const y=court(11779.98,3781.94,1.767),m=court(11787,3757.1,.095)
y.block(0,0,7.6,7.6)
const plinth=terraces(y,14.6,3,1.06,.76,4,2.48)
for(let i=0;i<3;i++)m.steps.push([0,0,7.55-i*.56,7.55-i*.56,.32+i*.24,stone,54])
const ring=r=>Array.from({length:8},(_,i)=>[r*Math.cos(i*Math.PI/4+Math.PI/8),r*Math.sin(i*Math.PI/4+Math.PI/8)])
for(const [x,z] of ring(3.07))m.block(x,z,.27,.27)
function* mandap(b,near){
  yield* tower(b,near,y,plinth(b,near),2.36,[[7.6,14.33,7.21,2.57,2.67],[5.3,9.84,12.07,2.6,.19]])
  const {box,crown}=m.tools(b,near)
  const edge=r=>ring(r).map(q=>m.p(...q))
  for(const [r,R,h,H,c,id] of [[3.45,3.45,3.6,4.27,wood,29],[5.03,2.43,4.27,5.98,tile,58],[2.44,2.44,5.98,8.51,wood,29],[3.88,.24,8.51,10.18,tile,58]]){
    const a=edge(r),d=edge(R)
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      b.wall(a[i],a[j],h,H,c,id,1,1,d[i],d[j])
      if(near&&r!==R){
        b.beam(a[i],d[i],h+.09,H+.09,.14,gold,56)
        b.beam(a[i],a[j],h,h,.21,wood,28)
        b.beam(edge(r-1.85)[i],a[i],h-1.34,h,.19,wood,27)
      }
    }
    if(r!==R)b.flat(a,h-.04,wood,30,[0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7])
  }
  for(const [x,z] of ring(3.07)){
    box(m.p,x,z,.28,.28,.8,3.4,wood,27)
    box(m.p,x,z,.47,.47,.8,.33,stone,53)
    box(m.p,x,z,.57,.57,3.36,.4,wood,30)
  }
  crown(0,0,10.1,.77)
}
export const yaksha=place('Yaksheshwor and Chyasilin Mandap','यक्षेश्वर र च्यासिलिन मण्डप',y.p(0,0),38,[1159652820,495632745],[y,m],[[11769,3780,'Yaksheshwor'],[11781,3756,'Octagonal pavilion']],mandap)
