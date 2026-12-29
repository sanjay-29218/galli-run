import {courtLife} from './court-life.js'
import {figure} from './swayambhunath-figures.js'
import {statue,withStatues} from '../statues.js'

// The three individual OSM statue footprints stand on the east side of
// the court, facing west across the Ring Road. Local +z points towards it.
const a=Math.PI/2+.119,cos=Math.cos(a),sin=Math.sin(a)
const at=(x,z,u,v)=>[x+u*cos-v*sin,z+u*sin+v*cos]
const corners=(x,z,w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>at(x,z,u*w/2,v*d/2))
const seats=[[-2446.06,-1123.68,6.7],[-2446.685,-1114.645,7.98],[-2448.43,-1105.06,6.7]]
const gate=[-2479.4,-1125.76]
const pillars=[-3.5,3.5].map(u=>at(...gate,u,0))
const gold=0xedb950,rim=0xf5c96c,brass=0xc58d4e,blue=0x16496a,red=0xab3634,wood=0x512d23

function* draw(b,detail){
  for(const [i,[x,z,w]] of seats.entries()){
    const centre=i===1,scale=centre?4.91:4.06
    const p=(u,v)=>at(x,z,u,v)
    const level=(y,h,width,color,id,k=1)=>b.box(x,z,width,width*.83,y,h,color,a,id,56,k)
    level(.04,1.19,w,0xd79c87,37)
    if(!detail){
      level(1.23,2.34,w,gold,32)
      statue(b,'buddha',[x,z],3.57,a,scale,gold,56,2)
      yield
      continue
    }
    yield
    for(const s of [-1,1]){
      const u=s*w*.44
      b.box(...p(u,w*.409),.42,.46,.13,1.15,0xd1bfac,a,53,54)
      b.drum(...p(u,w*.409),1.28,.18,.51,brass,56,.03,12)
    }
    for(let j=-5;j<=5;j++){
      const u=j*w*.08
      b.box(...p(u,w*.426),.05,.05,.07,.99,0xb2ada1,a,56)
    }
    for(const h of [.38,.79,1.08])b.beam(p(-w*.45,w*.426),p(w*.45,w*.426),h,h,.062,0xc9b8a3,56)
    level(1.23,.23,w+.24,rim,56)
    level(1.46,.38,w+.19,brass,32,.88)
    level(1.84,1.24,w*.84,red,50)
    level(3.08,.33,w*.86,brass,32,1.17)
    level(3.41,.4,w+.28,gold,56)
    level(3.81,.12,w+.44,rim,32)
    // Polychrome panels, raised lozenges and the continuous lotus frieze.
    for(let side=0;side<4;side++){
      const angle=a+side*Math.PI/2
      const front=(u,v)=>[x+u*Math.cos(angle)-v*Math.sin(angle),z+u*Math.sin(angle)+v*Math.cos(angle)]
      const size=side%2?.83:1,depth=side%2?1:.83
      for(const [y,h,width,id,c] of [[1.46,.29,w+.24,28,0xffce80],[1.87,1.17,w*.85,32,brass],[3.43,.36,w+.34,28,0xffdfa0]]){
        const r=width*.5
        b.wall(front(-r*size,r*depth),front(r*size,r*depth),y,y+h,c,id,8,1)
      }
      for(let j=-2;j<=2;j++){
        const u=j*size*w*.165,r=w*.429*depth
        for(const [d,c] of [[.54,j%2?red:blue],[.41,gold],[.34,0x218688],[.24,red]]){
          const point=(v,h)=>[front(u+v,r+(.55-d)*.12),2.45+h]
          b.quad([point(-d,0),point(0,d),point(d,0),point(0,-d)],c,c===gold?32:50)
        }
        for(let k=0;k<8;k+=side===0?2:4){
          const t=k*Math.PI/4
          const v=u+.317*Math.cos(t),h=2.45+.317*Math.sin(t)
          const point=(x,y)=>[front(v+x,r+.099),h+y]
          b.quad([point(-.073,0),point(0,.08),point(.073,0),point(0,-.08)],rim,56)
        }
        b.blob(...front(u,r+.074),2.45,.134,.134,.075,rim,56,6,angle)
      }
      if(side===0||side===2)yield
    }
    const bowl=centre?[[3.37,3.93],[3.56,4.13],[3.53,4.79],[3.37,4.91],[0,4.91]]:
      [[1.94,3.93],[2.58,4.28],[3.19,4.83],[3.23,5.03],[0,5.03]]
    b.lathe(x,z,bowl,gold,32,40,.96)
    // Overlapping petal relief in two colours, curving out from the seat.
    yield
    for(let j=0;j<24;j++){
      if(j===12)yield
      const t=j*Math.PI/12
      const petal=(d,l,h)=>[[x+Math.cos(t)*d-l*Math.sin(t),z+Math.sin(t)*d+l*Math.cos(t)],h]
      const [r,y]=centre?[3.55,4.13]:[2.62,4.29]
      const row=(u,v,d)=>petal(r+(centre?-.05:.602)*v+d,u*.394,y+v*.633)
      const ring=[[-.94,1],[-.91,.41],[-.69,.17],[0,0],[.69,.17],[.91,.41],[.94,1],[0,.91]]
      for(let k=0;k<8;k++){
        const [u,v]=ring[k],[l,m]=ring[(k+1)%8]
        const A=row(u,v,.016),B=row(l,m,.016),a=row(u*.78,.49+.76*(v-.49),.102),d=row(l*.78,.49+.76*(m-.49),.102)
        b.quad([A,B,d,a],rim,56)
        b.quad([a,d,row(l*.38,.49+.36*(m-.49),.129),row(u*.38,.49+.36*(v-.49),.129)],j%2?brass:gold,32)
      }
      const centrePoint=petal(r+(centre?.11:.396),0,0)[0]
      b.blob(...centrePoint,y+.304,.091,.17,.166,rim,56,8,t)
    }
    yield
    const foot=centre?4.91:5.03
    yield* figure(b,i,p,a,foot)
    yield
  }
  for(const s of [-1,1]){
    const pole=at(seats[1][0],seats[1][1],s*13.68,3.89)
    b.drum(...pole,0,.085,10.55,brass,56,.05,10)
    if(detail){
      const colors=[0x3a5686,0xf1bc47,red,0xffebde,0xeb8834]
      for(let j=0;j<5;j++){
        const q=t=>[at(...pole,-s*t*.47,-t*.12-.19*Math.sin(t*1.2)),10.3-.32*Math.sin(t*.5)]
        const [l,y]=q(j),[r,h]=q(j+1)
        b.quad([[l,y-1.87],[r,h-1.87],[r,h],[l,y]],colors[j],50)
      }
      b.lathe(...pole,[[.16,10.57],[.13,10.84],[0,11.12]],rim,56,24)
    }
  }
  for(const p of pillars){
    b.box(...p,1.52,1.59,.03,1,0xd8bbaa,a,53,54)
    b.box(...p,.95,1.1,1,3.45,red,a,50)
    if(detail)for(const h of [1.03,1.29,3.87,4.19])b.box(...p,1.13,1.27,h,.16,gold,a,32)
  }
  b.box(...gate,8.68,1.58,4.39,.92,blue,a,50)
  b.box(...gate,10.32,3.05,5.31,.29,wood,a,28)
  b.box(...gate,10.36,3.12,5.6,1.06,0xb67044,a,58,56,.56)
  if(!detail)return
  const point=(u,v)=>at(...gate,u,v)
  for(const s of [-1,1]){
    b.wall(point(-4.24,s*.81),point(4.24,s*.81),4.56,5.17,0xffe1aa,28,12,1)
    for(const j of [-1,1]){
      const u=j*3.5
      for(const h of [1.48,3.55])b.wall(point(u-.48,s*.58),point(u+.48,s*.58),h,h+.28,0xffedbd,28,2,1)
      b.beam(point(u,s*.51),point(j*1.94,s*.76),3.57,4.48,.22,brass,32)
      b.beam(point(u,s*.51),point(j*4.78,s*.99),4,5.47,.25,brass,32)
    }
    b.wall(point(-5.19,s*1.58),point(5.19,s*1.58),5.26,5.61,0xffdc93,28,16,1)
    for(let i=-10;i<=10;i++)b.beam(point(i*.51,s*1.55),point(i*.286,s*.875),5.66,6.73,.064,gold,56)
    for(const j of [-1,1])b.beam(point(4.6*j,1.54*s),point(5.64*j,1.8*s),5.59,6.27,.17,brass,56)
  }
  b.lathe(...gate,[[.52,6.63],[.24,7.06],[.39,7.34],[0,8.24]],gold,56,24)
  b.flat(corners(-2475.4,-1124.6,5.66,12.2),.094,0xe9d4c1,54,undefined,2)
  b.flat(corners(-2461,-1116.5,27,22),.071,0xcfbfb2,54,undefined,2)
  b.flat(corners(-2447,-1114.4,31.6,13),.087,0xe1cec1,54,undefined,2)
}
export const buddhaPark={
  name:'Amideva Buddha Park',ne:'अमिदेवा बुद्ध पार्क',at:[-2446.685,-1114.645],radius:44,far:580,
  ids:[619948098,619948099,619948100],
  solids:[...seats.map(([x,z,w])=>corners(x,z,w,w*.83)),...pillars.map(p=>corners(...p,1.52,1.59))],
  stops:[[-2467,-1120,'Buddha Park court'],[-2486,-1126.6,'Western gate']],
  trees:[[-2434,-1103,'pipal',1.23,0],[-2431,-1117,'pine',1.1,0],[-2430,-1124,'camphor',1.13,0],
    [-2439,-1135,'pine',1.25,0],[-2447,-1136,'pipal',1.18,0],[-2456,-1137,'camphor',1,0],
    [-2467,-1130.8,'pine',1.14,0],[-2467,-1110,'pine',1.12,0],[-2454,-1099,'pipal',.92,0],
    [-2477,-1116,'pipal',1,0],[-2473,-1131,'camphor',.95,0],
    ...[-1127.1,-1124.6,-1121.6,-1110.5,-1104.7].map((z,i)=>[-2459.2-.13*(z+1115),z,'shrub',.78+i*.09,0])],
  draw:withStatues(draw,44000)
}
// Daily life in the court. See court-life.js for the fields.
courtLife(buddhaPark,[-2446.685,-1114.645,Math.PI/2+.119],[
  ['lamps',-0.12,5.11,0,2.6],['lamps',-9.65,5.15,0,2.4],['lamps',9.55,5.15,0,2.4],['bowl',-2.4,6.4,0],['bowl',2.4,6.4,0],['rope',-4.9,8,0,3],['rope',4.9,8,0,3],
  ['stall',-14.56,15.22,-1.571,'beads',0,'umbrella'],['stall',-13.2,17.3,-1.571,'puja',2,'sheet'],['stall',14.19,13.08,1.571,'tea',3,'umbrella'],['stall',13.2,17,1.571,'cloth',1,'sheet'],
  ['corn',6.96,20.94,3.142],['litter',6,17.6,0,5,4,46],['mast',-15.2,9.4,0],['mast',15.12,8.70,0],['bench',-13.72,20.41,-1.571],['plant',-6.9,5.4,0,2,1.4],['plant',6.9,5.4,0,2,1.4]
],[
  [0,7.6,3.142,'offer'],[-9.8,7.2,3.142,'offer'],[-11.9,13.4,1.571,'offer'],[11.9,16.8,-1.571,'offer'],[5.5,18.9,0,'offer'],[1.2,14,3.142,'photo'],[-3.4,12.5,3.142,'photo']
],{y:.075})
