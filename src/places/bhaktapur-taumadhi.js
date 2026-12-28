import {statue} from '../statues.js'
import {court,place,terraces,tower,guardian,signs,ash,stone,gold,wood} from './bhaktapur-craft.js'
// 85470341 includes the projecting staircase at the southern end.
const n=court(11872.83,3830.82,.347),{p}=n
n.steps.push([-3,18,35,57,.077,0xe6cfc1,36])
const plinth=terraces(n,21.6,5,1.46,1.38,6,2.96)
n.block(0,0,6.9,6.9)
for(let i=0;i<5;i++)for(const side of signs)n.block(2.22*side,10.09-i*1.46,1.24,1.23)
const tiers=[[6.9,15.6,11.54,2.51,2.8],[5.54,11.72,15.96,2.23,2.29],[4.5,9.25,19.99,1.99,1.86],[3.65,7.15,23.65,1.76,1.39],[2.75,5.17,26.93,1.55,.21]]
// Winged shardulas: a carved lion body with a fan of three swept feathers
// on either side, so the fourth pair reads apart from the lions below.
function griffin(b,f,y,side,kind){
  const k=.9,p=(x,z)=>f(side*x*k,z*k)
  statue(b,kind,f(0,0),y,f.a-side*.32,.82,ash,53,1)
  for(const w of signs){
    b.blob(...p(.26*w,-.06),y+.98*k,.2*k,.46*k,.28*k,stone,53,6,f.a)
    for(let j=0;j<3;j++)
      b.beam(p((.24+.08*j)*w,.0-.03*j),p((1.02+.19*j)*w,-.16-.05*j),
        y+(.62+.03*j)*k,y+(1.82+.25*j)*k,.155*k-j*.016*k,j===1?0xe8dfcf:0xf0e7d8,53)
  }
}
function* nyatapola(b,near){
  const t=plinth(b,near)
  if(near)yield
  yield* tower(b,near,n,t,6.98,tiers)
  for(let i=0;i<5;i++){
    const z=10.09-i*1.46,y=1.48+i*1.38
    for(const side of signs){
      const x=2.22*side,f=n.frame(x,z)
      t.masonry(x,z,1.34,1.35,y,.32,ash,53)
      t.masonry(x,z,1.43,1.42,y+.32,.13,stone,54)
      if(!near)continue
      if(!i||i===4)guardian(b,f,y+.45,i?.98:1.1,side,!!i)
      else if(i===1)statue(b,'elephant',p(x,z),y+.45,p.a+side*1.38,.84,stone,53,1)
      else if(i===2)statue(b,side<0?'singha':'singhini',p(x,z),y+.45,p.a,.88,ash,53,1)
      else griffin(b,f,y+.45,side,side<0?'singha':'singhini')
    }
    if(near)yield
  }
}
export const nyatapolaTemple=place('Nyatapola Temple','न्यातपोल मन्दिर',p(0,0),52,[85470341],[n],[[...p(-13,24),'Taumadhi Square'],[...p(-6.1,13.7),'Wrestlers']],nyatapola,910)
const bh=court(11881.66,3868.03,1.766),til=court(11861,3904.9,.18)
bh.block(0,0,13.4,9.4)
til.block(0,0,4.2,4.2)
for(let i=0;i<4;i++)bh.steps.push([0,0,17-i*.6,14.45-i*.6,.32+i*.23,stone,54])
til.steps.push([0,0,7,7,.27,stone,54])
function* bhairav(b,near){
  const t=bh.tools(b,near)
  yield* tower(b,near,bh,t,1.01,[[9.4,15,6,2.35,3.33],[6.6,11.25,10.6,2.2,2.3],[4.54,8.25,14.92,2.1,.21]],4)
  if(near){
    for(const side of signs){
      for(let i=0;i<6;i++){
        const x=side*(1.9+i*.86)
        t.box(bh.p,x,4.95,.76,.5,3.7,1.36,wood,29)
        t.box(bh.p,x,5.21,.88,.24,4.99,.17,gold,28)
      }
      t.lamp(side*1.5,5.99,1.01)
    }
    statue(b,'mask',bh.p(0,4.7),2.42,bh.p.a,1.07,gold,56,1)
  }
  yield* tower(b,near,til,til.tools(b,near),.27,[[4.2,7.6,4.12,1.41,1.32],[2.6,5.4,7,1.56,.14]])
}
export const bhairavnath=place('Bhairavnath Temple','भैरवनाथ मन्दिर',bh.p(0,0),49,[185746728,1161658268],[bh,til],[[...bh.p(-7,16),'Bhairav courtyard'],[11853,3905,'Til Madhav Narayan']],bhairav)
