import {cricketGround} from './tu-cricket-art.js'
import {shaft} from './dharahara-art.js'
import {airportArt} from './airport-art.js'
import {lettering} from './lettering.js'
import * as temples from './civic-temples.js'
export default {shaft,cricketGround,airportArt,colonnade,guardhouse,shah,monarch,lettering,...temples}

// Paired banded shafts, scroll capitals and the relief beneath the flag.
function* colonnade(b,p,a){
  const white=0xf3f0ea,stone=0xd4d0c5,bronze=0x75624e
  const box=(x,z,w,d,y,h,c=white,id=51)=>b.box(...p(x,z),w,d,y,h,c,a,id,id)
  for(let i=-3.5;i<=3.5;i++){
    if(i%2===.5||i%2===-1.5)yield
    for(const side of [-1,1]){
      const z=i*4.4+side*.47
      for(let j=0;j<8;j++){
        const y=6.79+j*.79,r=.42-.006*j
        b.drum(...p(215.68,z),y,r,.125,stone,52,r,16)
      }
      for(const k of [-1,1]){
        b.blob(...p(215.23,z+k*.28),13.14,.14,.18,.19,white,52,8,a)
        b.blob(...p(215.09,z+k*.28),13.14,.06,.085,.095,bronze,56,6,a)
      }
      box(215.64,z,1.12,.92,6.06,.19,stone,52)
      b.wall(p(215.07,z-.18),p(215.07,z+.18),4.61,4.89,0xb49254,56)
    }
    for(let j=0;j<5;j++)box(215.16,i*4.4, .17,1.47,.68+j*.76,.054,stone)
  }
  yield
  for(const k of [-1,1]){
    for(let j=1;j<17;j++){
      const z=j*.48*k
      box(214.51,z,.23,.23,16.52-.338*Math.abs(z),.26,stone,52)
    }
    for(let j=0;j<7;j++){
      const z=k*(.72+j*.55)
      b.blob(...p(214.52,z),14.89+.35*Math.sin(j*.55),.21,.27,.4,white,52,8,a)
      b.beam(p(214.4,z),p(214.35,z+k*.36),14.72,15.2,.09,stone,52)
    }
    for(let i=0;i<5;i++){
      const z=k*(20+4*i)
      for(const h of [1.25,6.7,12.15]){
        box(223.85,z,.18,.105,h,3.62,0x494b43,30)
        box(223.84,z,.18,2.1,h+1.31,.096,0x494b43,30)
        box(223.34,z,.36,.36,h+3.53,.47,white,52)
      }
    }
  }
  b.blob(...p(214.43,0),15.38,.26,.85,.79,stone,52,20,a)
  b.blob(...p(214.22,0),15.38,.13,.58,.54,bronze,56,16,a)
  for(let j=0;j<16;j++){
    const t=j*Math.PI/8
    b.blob(...p(214.21,.71*Math.cos(t)),15.38+.75*Math.sin(t),.084,.099,.099,white,52,6)
  }
  for(let j=-11;j<=11;j++)box(214.47,j*1.4,.17,.32,5.28,.18,0xead7b6,89)
}

// Prithvi Narayan Shah on his dark column before the gate, under a parasol.
function shah(b,p,a,detail){
  const [x,z]=p(SHAH,0),stone=0x5a5854,dark=0x4b4a45,gold=0xc89d51
  const tier=(w,y,h,c,id=53,k=1)=>b.box(x,z,w,w,y,h,c,a,id,id===53?54:id,k)
  tier(4.6,0,.24,0xc9c3b6);tier(3.7,.24,.24,0xc9c3b6);tier(2.8,.48,.24,0xc9c3b6)
  tier(1.7,.72,.5,stone);tier(1.3,1.22,2.6,stone,53,.86);tier(1.45,3.82,.2,dark,56)
  if(!detail){tier(.9,4.02,3.4,dark,56);return}
  b.lathe(x,z,[[.5,4.02],[.46,4.6],[.72,4.86],[.86,5.1],[.86,5.34],[.6,5.5]],dark,56,16)
  for(let i=0;i<12;i++){
    const t=i*Math.PI/6
    b.blob(x+.82*Math.cos(t),z+.82*Math.sin(t),5.2,.13,.2,.13,dark,56,6)
  }
  monarch(b,x,z,a,0,true)
}
// A standing king in court dress, 5.5 m up plus `lift`, below a parasol.
function monarch(b,x,z,a,lift,flags,dark=0x4b4a45){
  const gold=0xc89d51,put=b.vert
  if(lift)b.vert=function(p,y,...rest){put.call(this,p,y+lift,...rest)}
  const f=(u,v)=>[x-u*Math.cos(a)-v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]
  for(const k of [-1,1]){
    b.beam(f(0,k*.17),f(0,k*.15),5.5,6.35,.24,dark,56)
    b.blob(...f(.1,k*.17),5.56,.2,.09,.11,dark,56,8,a)
    b.beam(f(0,k*.33),f(.1,k*.44),7.02,6.6,.15,dark,56)
  }
  b.lathe(x,z,[[.4,6.05],[.34,6.4],[.3,6.6],[.37,6.95],[.33,7.1],[.12,7.18],[.11,7.28]],dark,56,14)
  b.blob(x,z,7.44,.16,.2,.15,dark,56,10)
  b.lathe(x,z,[[.2,7.5],[.23,7.56],[.17,7.7],[.05,7.86],[.02,8.05]],gold,56,12)
  b.beam(f(.1,-.44),f(.42,-.42),6.6,7.05,.13,dark,56)
  b.beam(f(.42,-.42),f(.46,-.42),7.05,7.55,.07,dark,56)
  b.beam(f(.1,.44),f(.3,.5),6.6,5.62,.07,gold,56)
  b.drum(...f(-.34,0),5.5,.035,3.05,dark,56,.035,6)
  b.lathe(...f(-.1,0),[[.95,8.36],[.93,8.42],[.6,8.62],[.12,8.76],[.04,9.02]],dark,56,16)
  if(flags)for(const k of [-1,1]){
    const [u,w]=f(-.2,k*.62)
    b.beam(f(-.1,k*.3),[u,w],5.6,7.9,.045,0xb8b0a0,56)
    b.wall([u,w],f(-.25,k*1.12),6.9,7.8,0xc62b3b,50,1,1,[u,w],[u,w])
  }
  b.vert=put
}
const SHAH=-9.5
function guardhouse(b,p,a){
  const box=(x,z,w,d,y,h,c,id=56)=>b.box(...p(x,z),w,d,y,h,c,a,id,id)
  for(const k of [-1,1]){
    const z=k*6.26
    box(8.44,z,.14,1.12,1.25,1.62,0x315555)
    for(let j=-2;j<=2;j++)box(8.35,z,.07,.81-.085*Math.abs(j),2.1+.16*j,.047,0xd7b86a)
    box(8.35,z,.17,.62,3.24,.78,0x3c3b38)
    box(8.24,z,.12,.45,3.36,.51,0xf9dfa4,89)
    for(let i=0;i<16;i++){
      const u=i*.48
      box(9.1+u,k*4.73,.072,.08,1.62,.98,0x564739)
      for(const y of [1.6,2.58])box(9.1+u,k*4.73,.48,.1,y,.068,0xc89d51)
    }
    box(13,k*9.5,7.54,1.46,7.49, .13,0xedddc5,89)
    box(13,k*9.5,4.7,.24,7.12,.28,0x403c38)
  }
}
