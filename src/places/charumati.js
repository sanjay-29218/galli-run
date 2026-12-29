import {courtLife} from './court-life.js'
import {tint} from '../batch.js'
import {prayerWheel} from '../life-wheels.js'
import {statue as carve,withStatues} from '../statues.js'
// OSM 112144558. The first vertex is at the north rim of the chaitya.
import {precinct} from './golden-temple.js'
const X=3637,Z=-1094.3,site=precinct(X,Z,.16),{p,frame,steps,solids,block,floor}=site
const white=0xf8f2e4,gold=0xf1b536,red=0xb63324,ink=0x211e28,pi=Math.PI
const circle=r=>Array.from({length:40},(_,i)=>p(r*Math.sin(i*pi/20),r*Math.cos(i*pi/20)))
solids.push(circle(7.59))
for(let i=0;i<4;i++){
  const f=frame(0,0,i*pi/2)
  solids.push([f(-1.27,7.16),f(1.27,7.16),f(1.27,7.97),f(-1.27,7.97)])
}
steps.push([0,1,32,30,.1,0xe8d8bf,54])
const votives=[[-10,8],[-9,10],[-8,8.9],[9,8],[10,10],[9,-8],[-10,-7],[-11,-5]]
for(const q of votives)block(...q,1.2,1.2)
const poles=Array.from({length:8},(_,j)=>frame(0,0,(j+.5)*pi/4)(0,14))
export function flags(b,a,q,h,H,n){
  const point=t=>[a.map((v,i)=>v+(q[i]-v)*t),h+(H-h)*t-3.3*t*(1-t)]
  for(let i=0;i<n;i++){
    const [l,y]=point(i/n),[r,Y]=point((i+1)/n)
    b.quad([[l,y],[r,Y],[r,Y+.021],[l,y+.021]],ink)
    const hem=([x,z])=>[x+.12+.11*Math.sin(i),z+.087*Math.cos(i)]
    const [q1,y1]=point((i+.855)/n)
    b.quad([[hem(l),y-.39],[hem(q1),y1-.34],[q1,y1],[l,y]],[0x244890,white,red,0x258158,0xf4c431][i%5],50)
  }
}
// The eyes here have a blue double lid and pronounced dip over each pupil.
function gaze(b,f){
  const mark=(x,y,r,d,c)=>{
    const p=k=>[f(x+r*Math.cos(k*pi/9),d),y+r*Math.sin(k*pi/9)]
    for(let i=0;i<18;i++)for(const [q,t] of [[f(x,d),y],p(i),p(i+1)])b.vert(q,t,c,40,0,0)
  }
  for(const s of [-1,1]){
    for(let i=0;i<20;i++){
      const pt=(k,d,t)=>{
        const u=k/20,x=.204+1.306*u,a=Math.sin(u*pi),dip=.128*Math.exp(-((u-.46)**2)*68)
        const y=8.436+.279*u
        const top=y+.261*a-dip,bottom=y-.23*a
        return [f(s*x,d),[bottom-.03,bottom,top,top+.043,top+.078,top+.13,8.572+.49*Math.sin(u*2.62)**.55,8.58+.53*Math.sin(u*2.62)**.55][t]]
      }
      for(const [j,c] of [[0,ink],[1,white],[2,ink],[3,0x2f6188],[4,ink],[6,ink]]){
        b.quad([pt(i,1.719,j),pt(i+1,1.719,j),pt(i+1,1.719,j+1),pt(i,1.719,j+1)],c)
      }
    }
    mark(.806*s,8.524,.171,1.742,ink)
    mark(.806*s,8.524,.137,1.76,0x276285)
    mark(.806*s,8.54,.106,1.78,ink)
    mark(.806*s-.041,8.59,.032,1.805,white)
  }
  mark(0,8.85,.125,1.714,gold)
  mark(0,8.85,.078,1.734,0x2e6680)
  mark(0,8.264,.201,1.735,white)
  const spiral=(i,w)=>{
    const a=i*.38,r=.014+.0058*i+w
    return [f(Math.sin(a)*r,1.76),8.254+Math.cos(a)*r]
  }
  for(let i=0;i<31;i++)b.quad([spiral(i,0),spiral(i+1,0),spiral(i+1,.026),spiral(i,.026)],ink)
}
function* draw(b,d){
  const {box,crown,lamp}=site.tools(b,d),n=d?48:20
  yield
  for(let i=0;i<3;i++)b.drum(X,Z,.1+i*.2,8.88-i*.41,.2,white,51,8.88-i*.41,n)
  b.drum(X,Z,.7,7.41,1.74,white,51,7.41,n)
  b.drum(X,Z,1.17,7.44,.85,0x63342a,29,7.44,n)
  for(const y of [1.08,2.02,2.32])b.drum(X,Z,y,7.55,.12,white,51,7.55,n)
  b.lathe(X,Z,Array.from({length:13},(_,i)=>[7.37*Math.cos(i*pi/24),2.4+5.62*Math.sin(i*pi/24)]),white,51,n)
  yield
  box(p,0,0,3.34,3.34,7.59,1.77,gold,56)
  for(const [y,w,c,h] of [[9.17,3.75,red,.39],[9.56,3.82,gold,.08],[9.64,3.87,0x225780,.09],[9.73,3.91,gold,.08]])box(p,0,0,w,w,y,h,c,50)
  if(d){
    for(let i=0;i<4;i++){
      const f=frame(0,0,i*pi/2)
      for(let row=0;row<3;row++)for(let col=0;col<7;col++){
        const x=(col-3)*.46,y=7.655+row*.493
        b.wall(f(x-.226,1.686),f(x+.226,1.686),y,y+.49,tint(gold,.94+.055*Math.cos(col*2+row*4+i)),56,.46,.493)
      }
      for(let j=0;j<38;j++){
        const hem=k=>[f(k*.1-1.9,1.925+.048*(k%2)),9.123+.043*Math.sin(k*1.23)]
        b.quad([hem(j),hem(j+1),[f((j+1)*.1-1.9,1.93),9.56],[f(j*.1-1.9,1.93),9.56]],j%2?0xcb3d39:0x982423,50)
      }
      for(const s of [-1,1])box(f,s*1.599,1.69,.147,.088,7.68,1.49,0xf3cd7a,32)
    }
    // Lime and saffron run from the shoulder of the harmika.
    for(let i=0;i<152;i++){
      const a=i*pi/76,t=.822+.147*Math.sin(i*8)+.153*Math.cos(i)
      const at=(d,u)=>[p((7.37*Math.cos(u)+.027)*Math.cos(a+d),(7.37*Math.cos(u)+.027)*Math.sin(a+d)),2.431+5.62*Math.sin(u)]
      for(let k=0;k<5;k++){
        const h=j=>t+(1.42-t)*j/5
        const v=(j,s)=>at((.001+.004*j)*s,h(j))
        b.quad([v(k,-1),v(k,1),v(k+1,1),v(k+1,-1)],i%4?0xe0be90:0xc8975a,51,.12,.31)
      }
    }
    yield
  }
  for(let i=0;i<13;i++){
    if(d&&i===6)yield
    const w=3.72-i*.233
    box(p,0,0,w,w,9.81+i*.43,.435,d?0x98612f:gold,56,56,1-.24/w)
    if(d)for(let j=0;j<4;j++){
      const f=frame(0,0,j*pi/2),m=Math.ceil(w/.42),y=9.81+i*.43
      const pt=(k,t)=>f((w-t*.24)*(k/m-.5),w/2+.022-t*.12)
      for(let k=0;k<m;k++)b.wall(pt(k,0),pt(k+.954,0),y+.022,y+.423,tint(gold,.91+.086*Math.cos(k*4+i*8+j)),56,.46,.54,pt(k,1),pt(k+.954,1))
    }
    if(d)box(p,0,0,w+.08,w+.08,9.81+i*.43,.07,0xb06f22,28)
  }
  b.lathe(X,Z,[[.33,15.37],[.37,15.5],[.74,15.58],[.72,16.01],[.64,16.23],[.43,16.44],[.12,16.51]],gold,56,n)
  if(d){
    b.lathe(X,Z,[[.765,15.51],[.75,15.89]],red,50,32)
    b.lathe(X,Z,[[.758,15.89],[.742,16.14],[.674,16.25]],0xd4a85d,32,32,.36)
    for(let i=0;i<4;i++)b.beam(frame(0,0,i*pi/2)(0,.43),p(0,0),16.37,17.37,.06,0xc29147,56)
  }
  crown(0,0,16.43,.49)
  if(!d)return
  for(let i=0;i<4;i++){
    yield
    const f=frame(0,0,i*pi/2)
    gaze(b,f)
    yield
    box(f,0,7.36,2.58,.85,.67,2.53,white,51)
    box(f,0,7.81,1.39,.12,.79,2.16,0x90332a,29)
    carve(b,'buddha',f(0,7.872),.872,f.a,.72,gold,56,i?1:0)
    yield
    box(f,0,7.76,2.37,.6,.7,.176,0xc9bda9,53)
    for(const s of [-1,1]){
      box(f,s*1.034,7.803,.31,.33,.83,2.29,white,51)
      for(const y of [1,1.21,2.77,2.91])box(f,s*1.034,7.803,.417,.44,y,.128,0xd6c9b5,51)
      box(f,s*.69,7.948,.083,.146,.878,1.93,gold,32)
    }
    box(f,0,7.95,1.57,.18,2.79,.23,0xf2c677,28)
    for(let j=0;j<3;j++){
      const w=3-j*.58,y=3.18+j*.33
      box(f,0,7.28,w+.075,1.645-j*.26,y,.087,0xcb9745,32)
      for(let k=-3;k<=3;k++)b.beam(f(k*w/6,8.09-j*.135),f(k*w*.68/6,7.827-j*.092),y+.089,y+.371,.048,0xffd67a,56)
    }
    b.lathe(...f(0,7.28),[[.22,4.17],[.29,4.25],[.14,4.36],[.194,4.49],[0,4.78]],gold,56,24)
    for(let j=0;j<3;j++)box(f,0,7.28,3-j*.58,1.58-j*.27,3.18+j*.33,.34,gold,56,56,.68)
    for(const s of [-1,1]){
      const a=i*pi/2
      lamp(s*1.8*Math.cos(a)-8.9*Math.sin(a),8.9*Math.cos(a)+s*1.8*Math.sin(a),.1)
    }
  }
  yield
  b.lathe(X,Z,[[7.43,.707],[7.51,.749],[7.51,.904],[7.46,.956]],0xe8bf7e,28,96,.5)
  b.lathe(X,Z,[[7.44,.964],[7.56,1.017],[7.56,1.116]],white,51,96,2.4)
  for(let j=0;j<96;j++){
    const f=frame(0,0,j*pi/48)
    if(j%24<3||j%24>21)continue
    if(j%4===0){
      box(f,0,7.47,.23,.25,.7,1.67,white,51)
      box(f,0,7.47,.29,.34,2.35,.119,white,51)
      b.lathe(...f(0,7.47),[[.104,2.47],[.115,2.54],[0,2.78]],white,51,12)
    }
    else prayerWheel(b,f(0,7.55),1.29,.166,.59)
  }
  yield
  for(const [i,[x,z]] of votives.entries()){
    if(i===4)yield
    box(p,x,z,1.33,1.33,.1,.49,white,51,51,.8)
    b.lathe(...p(x,z),[[.57,.59],[.47,.68],[.53,.93],[.42,1.22],[.15,1.36]],white,51,24)
    box(p,x,z,1.24,1.24,.47,.085,0xcdc1ac,53)
    box(p,x,z,.6,.6,1.286,.118,0xc39341,28)
    b.lathe(...p(x,z),[[.21,1.38],[.223,1.45],[.137,1.52],[.164,1.59],[.126,1.61],[.14,1.68],[.093,1.73],[.12,1.8],[.07,1.86],[.26,1.88],[.253,1.95],[.115,2.06],[.058,2.24],[0,2.41]],gold,56,24)
  }
  yield
  for(const [j,q] of poles.entries()){
    b.drum(...q,.09,.062,4.34,0x9e8059,56,.048,7)
    flags(b,p(0,0),q,15.68,4.4,34)
    flags(b,p(0,0),q,15.54,3.11+.56*Math.sin(j*2),37)
    flags(b,p(0,0),q,15.41,2.43+.26*Math.sin(j*5),41)
  }
}
export const charumati={name:'Charumati Stupa',ne:'चारुमती स्तूप',at:[X,Z],radius:24,ids:[112144558],solids,draw:withStatues(draw,45000),
  floor(x,z){const r=Math.hypot(x-X,z-Z);return r<=8.06?.7:r<=8.47?.5:r<=8.88?.3:floor(x,z)},
  stops:[[...p(-3,18),'Chabahil courtyard']]}
// Daily life in the court. See court-life.js for the fields.
courtLife(charumati,[X,Z,.16],[
  ['chaitya',-4.7,11.7,0,1.15,1],['chaitya',4.9,11.9,0,.95,3],['chaitya',.1,14.4,0,.8,0],['rope',9.3,12.9,-.35,5],['corn',-8.8,13.2,-.4],['litter',-8.2,11,0,4,2.6,40],
  ['lamps',-13.6,1.4,-1.571,2.4],['stall',13.6,4.2,1.571,'flower',1,'umbrella'],['stall',13.6,7.1,1.571,'puja',3,'sheet'],['bench',-13.8,-4,-1.571],['bench',13.8,-3.4,1.571],
  ['plant',-13.6,5.6,0,2,1.3],['shoes',3.4,-13,0],['row',-1.7,9.4,0,5,1],['row',1.7,9.4,0,5,1],['mast',-14.4,9.4,0]
],[
  [-8.6,11.5,0,'offer'],[12.4,4.2,-1.571,'offer'],[-12.4,1.6,1.571,'offer'],[1.6,13.2,3.142,'photo'],[-6.8,12.6,2.4,'photo']
])
