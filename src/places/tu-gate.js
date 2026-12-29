// The eastern mouth of TU Road, just inside the Ring Road bus stop
// (OSM 913398284). Keep the entire seven metre carriageway clear.
import {front,ivory,steel,slate} from './valley-fronts.js'
import {signs} from './ktm-craft.js'
const s=front(-1178.7,3010.35,Math.atan2(-201.24,79.11)),{p,block,plant,guest}=s
for(const k of signs){
  for(const x of [4.38,6.97])block(k*x,0,.76,1.32)
  block(k*13.55,0,12.4,.37)
  for(let i=0;i<7;i++)plant(k*(8.7+.92*Math.sin(i)),-7-i*7.8,i%3?'camphor':'pipal',1.07+.14*Math.sin(i*7))
  plant(k*11,-2.6,'shrub',1.18)
  guest(k*5.55,2.7,k>0?'phone':'listen',k*.35)
}
function* draw(b,near){
  const {box,panel,line,label,perch}=s.tools(b,near)
  for(const k of signs){
    for(const x of [4.38,6.97]){
      const u=x*k
      box(u,0,.78,1.33,0,.43,0x8a837a,53)
      if(x<5)b.lathe(...p(u,0),[[.45,.42],[.45,.58],[.36,.67],[.34,3.57],[.44,3.68],[.47,3.9]],ivory,51,near?28:10)
      else box(u,0,.58,1.17,.42,3.48,ivory,51)
      if(near)for(const y of [.58,.77,3.44,3.65])box(u,0,.83,1.29,y,.073,steel,56)
    }
    box(k*5.67,0,3.68,1.85,3.85,.32,ivory,51)
    box(k*4.38,0,1.04,1.36,4.16,1.48,0xe2b59d,59)
    box(k*6.06,0,2.3,1.21,4.16,.7,slate,50)
    panel(k*6.06,.63,2.13,4.25,.45,0xad302d,89)
    box(k*13.55,0,12.4,.37,.01,.94,0xe7bfa6,59)
    box(k*13.55,0,12.5,.46,.95,.13,ivory,49)
    for(let j=0;j<=5;j++)box(k*(7.48+j*2.4),0,.19,.31,1,2.04,ivory,51)
    for(const h of [1.2,2.87])box(k*13.55,0,12.4,.09,h,.073,slate,56)
    yield
    if(near)for(let j=1;j<80;j++){
      if(j===40)yield
      box(k*(7.48+j*.15),0,.036,.045,1.07,1.91,slate,56)
    }
    yield
  }
  for(const k of signs){
    b.wall(p(k*5,-.91),p(k*5,.91),5.6,5.835,0xb24239,50)
    box(k*5.67,.11,2.41,.21,3.65,.1,0x6f655a,49)
  }
  // Shallow red segment above the V-shaped soffit, faced on both sides.
  const roof=x=>7.06-.049*x*x,base=x=>5.04+Math.abs(x)*.112,n=near?32:10
  for(let i=0;i<n;i++){
    const x=10*i/n-5,u=x+10/n
    if(i===16)yield
    for(const k of signs){
      b.quad([[p(x,k*.91),base(x)],[p(u,k*.91),base(u)],[p(u,k*.91),roof(u)],[p(x,k*.91),roof(x)]],0xc53c35,50)
      for(const f of [roof,base])line(x,k*.94,f(x),u,k*.94,f(u),.106,ivory)
    }
    for(const f of [roof,base])b.quad([[p(x,-.91),f(x)],[p(x,.91),f(x)],[p(u,.91),f(u)],[p(u,-.91),f(u)]],steel,49)
  }
  if(!near)return
  yield
  for(const k of signs){
    label(k<0?'त्रिभुवन विश्वविद्यालय':'TRIBHUVAN UNIVERSITY',k*2.38,.972,5.89,3.63,k<0?.39:.26,ivory)
    label('ESTD 1959',k*6.06,.666,4.47,1.72,.23,ivory)
    yield
    for(let i=0;i<12;i++){
      const t=i*Math.PI/12,u=t+Math.PI/12
      line(k*.28*Math.sin(t),1,6+.67*Math.cos(t),k*.28*Math.sin(u),1,6+.67*Math.cos(u),.089,ivory)
    }
  }
  for(const k of signs){
    box(k*6.02,-.27,2.65,1.07,3.99,.18,0x93624d,59)
    box(k*5.71,0,1.52,.26,3.76,.1,ivory,89)
    for(const u of [-1,1])line(k*4.38,u*.53,4.29,k*3.21,u*.53,5.32,.15,slate,49)
  }
  b.lathe(...p(0,0),[[.22,7.04],[.24,7.16],[.11,7.32],[.18,7.51],[0,7.66]],0xc9a05d,56,24)
  for(const k of signs){
    line(0,1,5.01,k*5,1,5.58,.19,slate,49)
    box(k*6.02,0,2.91,1.61,4.89,.09,steel,56)
  }
  yield
  for(const i of [0,1,2])perch(-6.63+.51*i,.29,4.98,i)
  for(const k of signs){
    box(k*5.98,0,2.43,1.46,4.97,.094,0x536d79,57)
    box(k*4.38,0,.92,1.44,4.18,.11,0x8d7765,53)
  }
  box(0,.97,.15,.08,5.54,.96,0xe5b459,56)
  for(const x of [-3,3])box(x,0,1.22,.32,base(x)-.053,.063,ivory,89)
}
export const tuGate=s.place('Tribhuvan University Gate','त्रिभुवन विश्वविद्यालय प्रवेशद्वार',p(0,0),62,[],[1,5.2],
  'TU Road leads into the Kirtipur campus of Tribhuvan University.',draw)
