import {courtLife} from './court-life.js'
// The small square 906837529 immediately west of the temple pin.
import {precinct} from './golden-temple.js'
import {statue,withStatues} from '../statues.js'
import {votive} from './jana-bahal.js'
const court=precinct(-800.12,-991.75,-.074),{p,frame,steps,block}=court
const stone=0xbfb3a2,lime=0xf3ede6,bronze=0xa7794c,gold=0xe1b863,red=0xbe352f,wood=0x966748,brick=0xe7ae92
const pi=Math.PI,signs=[-1,1],front=frame(0,0,-pi/2),door=frame(7.31,-1.44,-pi/2)
steps.push([2.06,.39,14.2,13.32,.081,0xe7c8b5,54],[0,0,6.17,6.17,.254,stone,54],[0,0,5.84,5.84,.429,stone,54])
block(0,0,5.37,5.37)
for(const s of signs){
  block(7.31,-1.44+s*1.59,.81,.78)
  block(8.18,-1.44+s*1.87,.86,.81)
}
for(const [v,w] of [[-4.85,2.93],[3.79,6.53]])block(7.31,v,.38,w)
block(4.77,3.01,1.29,1.29)
function* draw(b,d){
  const {box,masonry,roof}=court.tools(b,d)
  for(const [w,W,y,Y,rise,neck] of [[5.35,8.3,.429,4.04,1.36,1.45],[2.88,5.76,5.32,7.16,1.27,.12]]){
    masonry(0,0,w,w,y,Y-y+.13,brick,37)
    masonry(0,0,w+.31,w+.31,Y-.39,.23,wood,27)
    roof(0,0,W,W,Y,rise,neck,w/2,56,0xb1a491,12)
    yield
    for(let j=0;j<4;j++){
      const f=frame(0,0,j*pi/2),r=W/2,z=w/2
      const count=d?32:6
      for(let i=0;i<count;i++){
        const t=i*2/count-1,T=t+2/count
        const hem=(u,k)=>[f(r*u,r+.048),Y+.39*u**6-k]
        b.quad([hem(t,.52),hem(T,.52),hem(T,.08),hem(t,.08)],i%2?red:0xa8302c,50)
        if(!d)continue
        b.quad([hem(t,.54),hem((T+t)/2,.64),hem(T,.54),hem(t,.46)],gold,32)
        if(i%2)continue
        b.beam(f(t*z,z),f(r*t,r),Y-.26,Y-.13+.38*t**6,.105,wood,30)
        b.blob(...f(t*r,r+.053),Y-.63+.39*t**6,.041,.055,.041,0xffdfb0,89,7)
      }
      if(!d)continue
      b.beam(f(r,r),f(r+.22,r+.22),Y+.38,Y+.77,.13,bronze,56)
      for(const s of signs){
        box(f,s*(z-.09),z+.08,.22,.25,y,Y-y-.29,wood,27)
        if(w<4)continue
        b.wall(f(s*1.17,z+.057),f(s*2.53,z+.057),y+.2,3.22,0x726151,29,2,4)
        box(f,s*1.82,z+.102,1.51,.18,2.91,.22,wood,27)
        box(f,s*1.13,z+.12,.22,.31,.43,2.87,wood,27)
      }
      box(f,0,z+.07,w<4?1.55:1.96,.18,y+.09,w<4?1.17:2.43,w<4?red:0x704234,30)
      yield
    }
  }
  b.lathe(...p(0,0),[[.31,8.37],[.32,8.53],[.17,8.66],[.23,8.87],[.12,9.08],[.17,9.17],[0,9.65]],gold,56,d?24:8)
  if(d){
    for(const s of signs){
      box(front,s*.97,2.93,.15,.27,.43,2.16,0xddd4b6,32)
      const q=front(s*.71,3.12)
      b.lathe(...q,[[.23,.263],[.14,.38],[.073,.43],[.06,.85],[.19,.92],[.21,1.01],[0,1.01]],bronze,56,24)
      b.drum(...q,1.01,.056,.146,0xffc46f,89,0,8)
    }
    for(let i=0;i<16;i++){
      const pt=j=>[front(1.08*Math.cos(pi*j/16),2.93),2.52+.73*Math.sin(pi*j/16)]
      const [a,h]=pt(i),[q,H]=pt(i+1)
      b.beam(a,q,h,H,.2,gold,32)
    }
    box(front,0,2.93,2.39,.28,2.45,.18,0xe2caa1,32)
    statue(b,'mask',front(0,2.88),2.47,front.a,.42,gold,56,1,true)
    statue(b,'mask',front(0,2.86),.94,front.a,.66,bronze,56,1,true)
  }
  yield
  votive(b,frame(4.77,3.01,-pi/2),.83,d)
  for(const [v,w] of [[-4.85,2.93],[3.79,6.53]]){
    masonry(7.31,v,.38,w,.081,1.63,lime,51)
    masonry(7.31,v,.49,w,1.71,.16,red,50)
    masonry(7.31,v,.43,w,.081,.41,stone,53)
  }
  for(const s of signs){
    box(door,s*1.59,0,.78,.81,.081,3.1,lime,51)
    box(door,s*1.87,.87,.81,.86,.081,.53,stone,53)
    box(door,s*1.87,.87,.92,.95,.61,.135,stone,54)
    if(d){
      statue(b,s>0?'singha':'singhini',door(s*1.87,.87),.745,door.a,.59,0x908477,53,0)
      for(const [x,w,c] of [[1.21,.19,gold],[1.39,.16,bronze],[1.51,.09,gold]])box(door,s*x,.48,w,.21,.081,2.89,c,32)
      box(door,s*1.77,.43,.31,.08,.48,2.23,0x514a45,56)
      for(const y of [.54,1.19,1.85,2.51])box(door,1.23*s,.57,.27,.23,y,.17,gold,28)
    }
    yield
  }
  box(door,0,0,4.14,.89,2.89,.51,wood,27)
  box(door,0,.52,3.64,.21,2.8,.49,gold,32)
  roof(7.31,-1.44,2.65,5.07,3.42,.98,.09,0,56,0xc1b699)
  if(d){
    for(let i=0;i<21;i++){
      const x=(i-10)*.235
      const y=2.99+.21*(x/2.35)**6
      box(door,x,1.357,.233,.066,y,.38,i%2?red:0x952b32,50)
      box(door,x,1.396,.234,.04,y+.328,.094,gold,28)
      b.quad([[door(x-.116,1.39),y+.03],[door(x,1.42),y-.089],[door(x+.116,1.39),y+.03],[door(x,1.39),y+.137]],i%2?red:0xad3028,50)
      b.drum(...door(x,1.42),y-.136,.03,.069,bronze,56,.014,8)
    }
    statue(b,'mask',door(0,.67),2.67,door.a,.37,gold,56,1,true)
    b.lathe(...door(0,0),[[.17,4.36],[.21,4.51],[.087,4.66],[.139,4.78],[0,5.3]],gold,56,24)
  }
  if(d){
    for(const s of signs){
      box(door,s*1.73,.53,.32,.09,.57,2.05,0x515150,56)
      for(let i=0;i<12;i++)box(door,s*1.73,.593,.18+.054*Math.sin(i),.05,.71+.14*i,.027,0xc7ad80,28)
    }
  }
}
export const shobhaBhagwati={name:'Shobha Bhagwati',ne:'शोभा भगवती',at:p(0,0),radius:13,ids:[906837529],
  solids:court.solids,floor:court.floor,
  stops:[[...p(14.82,-3.08),'Golden gateway']],draw:withStatues(draw,38000)}
// Daily life in the court. See court-life.js for the fields.
courtLife(shobhaBhagwati,[-800.12,-991.75,-.074],[
  ['lamps',4.9,-4.2,-1.571,2],['row',3.5,0,-1.571,9,2],['shoes',6.6,4.5,1.571],['litter',4.9,-1.2,0,2.6,3,30],['stall',11.9,.9,-1.571,'flower',1,'umbrella'],['stall',11.9,-6.1,-1.571,'puja',3,'sheet'],['plant',-4.2,4.6,0,3,1.1],['bowl',4.6,1.3,0],['banner',4,5.9,0,5.6,0xc9402c]
],[
  [13.2,.8,1.571,'offer'],[4.9,-.4,1.571,'offer'],[5.8,-3.9,1.571,'offer']
])
