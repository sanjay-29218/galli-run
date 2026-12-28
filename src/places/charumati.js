import {prayerWheel} from '../life-wheels.js'
import {statue as carve,withStatues} from '../statues.js'
// OSM 112144558. The first vertex is at the north rim of the chaitya.
import {precinct} from './golden-temple.js'
const X=3637,Z=-1094.3,site=precinct(X,Z,.16),{p,frame,steps,solids,block,floor}=site
const white=0xf8f2e4,gold=0xf1b536,red=0xb63324,ink=0x211e28,pi=Math.PI
const circle=r=>Array.from({length:40},(_,i)=>p(r*Math.sin(i*pi/20),r*Math.cos(i*pi/20)))
solids.push(circle(7.48))
steps.push([0,1,32,30,.1,0xe8d8bf,54])
const votives=[[-10,8],[-9,10],[-8,8.9],[9,8],[10,10],[9,-8],[-10,-7],[-11,-5]]
for(const q of votives)block(...q,1.2,1.2)
const poles=Array.from({length:8},(_,j)=>frame(0,0,(j+.5)*pi/4)(0,14))
export function flags(b,a,q,h,H,n){
  const point=t=>[a.map((v,i)=>v+(q[i]-v)*t),h+(H-h)*t-3.3*t*(1-t)]
  for(let i=0;i<n;i++){
    const [l,y]=point(i/n),[r,Y]=point((i+1)/n)
    b.beam(l,r,y,Y,.018,ink)
    const hem=([x,z])=>[x+.09+.08*Math.sin(i),z+.075]
    b.quad([[hem(l),y-.39],[hem(r),Y-.34],[r,Y],[l,y]],[0x244890,white,red,0x258158,0xf4c431][i%5],50)
  }
}
function gaze(b,f){
  const mark=(x,y,r,h,v,c)=>b.blob(...f(x,v),y,r,h,.018,c,42,10,f.a)
  for(const s of [-1,1]){
    mark(.83*s,8.57,.65,.26,1.687,ink)
    mark(.83*s,8.55,.59,.208,1.71,white)
    mark(.79*s,8.58,.199,.205,1.734,ink)
    mark(.79*s-.06,8.63,.045,.045,1.756,white)
    for(let i=0;i<12;i++){
      const brow=t=>8.89+.23*Math.sin(t*3.3)
      b.beam(f(s*(.07+i*.125),1.704),f(s*(.195+i*.125),1.704),brow(i/12),brow((i+1)/12),.079,0x20396b)
    }
  }
  mark(0,9.06,.096,.096,1.71,red)
  const curl=[[-.11,8.43],[0,8.52],[.1,8.44],[.06,8.34],[-.12,8.21],[.12,8.02]]
  curl.slice(1).forEach(([x,y],i)=>b.beam(f(curl[i][0],1.71),f(x,1.71),curl[i][1],y,.06,ink))
}
function* draw(b,d){
  const {box,crown,lamp}=site.tools(b,d),n=d?48:20
  for(let i=0;i<3;i++)b.drum(X,Z,.1+i*.2,8.88-i*.41,.2,white,51,8.88-i*.41,n)
  b.drum(X,Z,.7,7.41,1.74,white,51,7.41,n)
  b.drum(X,Z,1.17,7.44,.85,0x63342a,29,7.44,n)
  for(const y of [1.08,2.02,2.32])b.drum(X,Z,y,7.55,.12,white,51,7.55,n)
  b.lathe(X,Z,Array.from({length:13},(_,i)=>[7.37*Math.cos(i*pi/24),2.4+5.62*Math.sin(i*pi/24)]),white,51,n)
  box(p,0,0,3.34,3.34,7.59,1.77,gold,56)
  for(const [y,w,c] of [[9.33,3.64,red],[9.49,3.84,0x225780],[9.65,4,gold]])box(p,0,0,w,w,y,.16,c,50)
  for(let i=0;i<13;i++){
    const w=3.72-i*.233
    box(p,0,0,w,w,9.81+i*.43,.435,gold,56,56,1-.24/w)
    if(d)box(p,0,0,w+.08,w+.08,9.81+i*.43,.07,0xb06f22,28)
  }
  b.lathe(X,Z,[[.33,15.37],[.29,15.7],[.92,15.72],[.96,15.83],[.43,16.11],[.12,16.21]],gold,56,n)
  crown(0,0,16.16,.57)
  if(!d)return
  for(let i=0;i<4;i++){
    if(i===2)yield
    const f=frame(0,0,i*pi/2)
    gaze(b,f)
    box(f,0,7.36,2.58,.85,.67,2.53,white,51)
    box(f,0,7.81,1.39,.12,.79,2.16,0x90332a,29)
    carve(b,'buddha',f(0,7.96),.7,f.a,.85,gold,56,0)
    for(let j=0;j<3;j++)box(f,0,7.28,3-j*.58,1.58-j*.27,3.18+j*.33,.34,gold,56,56,.68)
    for(const s of [-1,1]){
      const a=i*pi/2
      lamp(s*1.8*Math.cos(a)-8.9*Math.sin(a),8.9*Math.cos(a)+s*1.8*Math.sin(a),.1)
    }
  }
  yield
  for(let j=0;j<96;j++){
    const f=frame(0,0,j*pi/48)
    if(j%24<3||j%24>21)continue
    if(j%4===0)box(f,0,7.47,.23,.25,.7,1.67,white,51)
    else prayerWheel(b,f(0,7.55),1.29,.166,.59)
  }
  for(const [x,z] of votives){
    box(p,x,z,1.33,1.33,.1,.49,white,51,51,.8)
    b.lathe(...p(x,z),[[.57,.59],[.47,.68],[.53,.93],[.42,1.22],[.15,1.36]],white,51,12)
    crown(x,z,1.33,.49)
  }
  for(const q of poles){
    b.drum(...q,.09,.062,4.34,0x9e8059,56,.048,7)
    flags(b,p(0,0),q,15.68,4.4,34)
  }
}
export const charumati={name:'Charumati Stupa',ne:'चारुमती स्तूप',at:[X,Z],radius:24,ids:[112144558],solids,draw:withStatues(draw,29000),
  floor(x,z){const r=Math.hypot(x-X,z-Z);return r<=8.06?.7:r<=8.47?.5:r<=8.88?.3:floor(x,z)},
  stops:[[...p(-3,18),'Chabahil courtyard']]}
