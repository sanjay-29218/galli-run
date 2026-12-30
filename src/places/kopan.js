import {courtLife} from './court-life.js'
import {statue as carve,withStatues} from '../statues.js'
// Main gompa, 206085866. Its short west end faces the garden.
import {facets} from '../terrain.js'
import {precinct} from './golden-temple.js'
import {flags} from './charumati.js'
const site=precinct(5445.94,-4035.19,1.356),{p,frame,block,steps,solids,floor}=site
const gold=0xeeb742,red=0x8d3333,white=0xfaf3e5,teal=0x318c8c,ink=0x403034,cream=0xf4d5a8,pi=Math.PI

// The path along the front (OSM 143591) passes the foot of the stairs and the lions.
const front=15.92,lion={v:front-.6,d:1.2}
for(let i=0;i<4;i++)steps.push([0,13,9.84,2*(front-13)-.7*i,.31+i*.21,0xeed7bc,52])
block(0,-1.49,19.8,27.42)
for(const s of [-1,1]){
  block(s*2.04,12.39,4.08,.42)
  block(s*2.71,(front+13.64)/2,.22,front-13.64)
  block(s*3.73,lion.v,1.88,lion.d)
  block(s*5.83,front-.36,1.76,.72)
  block(s*7.44,13.66,4.92,3.06)
  block(s*3.89,14.61,.48,.48)
}
const stupas=[[5408.8,-4031.28,1.32],[5399,-4035,1],[5400,-4030,.85],[5401,-4025,.75],[5388.89,-4063.67,1.63]]
for(const [x,z,k] of stupas)solids.push([[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>[x+(u*Math.cos(p.a)-v*Math.sin(p.a))*1.12*k,z+(u*Math.sin(p.a)+v*Math.cos(p.a))*1.12*k]))
const trees=[]
for(const s of [-1,1]){
  for(const u of [5.25,5.84,6.39])trees.push([...p(s*u,front-.36),'marigold',1.05,.52])
  for(let j=0;j<6;j++)trees.push([...p(s*10.64,17.3+2.45*j),j%3?'rose':'ashoka',.91+.14*Math.sin(j*5),.106])
  trees.push([...p(s*12.8,30),'camphor',.86,0])
}
for(let i=0;i<8;i++)trees.push([5393+Math.sin(i)*1.7,-4049+i*3.4,i%2?'shrub':'pine',.83+.13*Math.cos(i),0])
function* draw(b,d){
  const {box,masonry,crown}=site.tools(b,d)
  // Match the terrain triangles even where the court straddles the grid.
  if(d)facets([p(-12,14),p(12,14),p(12,32),p(-12,32)],poly=>{
    for(let i=2;i<poly.length;i++)b.flat([poly[0],poly[i-1],poly[i]],.107,white,52,[0,1,2],2)
  })
  masonry(0,-1.49,19.8,27.42,.03,11.24,cream,50)
  for(const s of [-1,1]){
    if(d){
      box(p,s*5.83,front-.36,1.76,.72,.107,.308,red,59)
      box(p,s*5.83,front-.36,1.84,.79,.415,.08,0xccb08a,53)
      box(p,s*5.83,front-.36,1.63,.62,.48,.041,0x6b4633,46)
    }
    masonry(s*7.44,13.66,4.92,3.06,.03,11.24,cream,50)
    box(p,s*3.89,14.61,.48,.48,.94,3.88,red,50)
    box(p,s*3.89,14.61,1.11,1.07,4.08,.47,teal,28)
    box(p,s*3.89,14.61,.62,.62,.94,.55,white,52)
  }
  masonry(0,13.7,10,3,4.5,6.77,cream,50)
  masonry(0,0,20.18,30.8,10.29,1.81,red,50)
  for(const [y,h,w,c,id] of [[10.14,.18,.21,gold,28],[11.85,.21,.31,ink,30],[12.06,.17,.47,gold,56],[12.23,.13,.56,white,51]]){
    box(p,0,0,19.8+w*2,30.4+w*2,y,h,c,id)
  }
  for(let j=0;j<4;j++){
    if(d&&j%2===0)yield
    const f=frame(0,0,j*pi/2),D=j%2?9.9:15.2,W=j%2?15.2:9.9
    const window=(x,y,w,h)=>{
      box(f,x,D+.07,w+.45,.23,y-.21,h+.43,ink,30)
      box(f,x,D+.216,w,.09,y,h,0xbcbac1,64)
      box(f,x,D+.29,w+.74,.65,y+h+.15,.18,white,51)
      if(d){
        box(f,x,D+.31,w+.68,.42,y+h+.34,.11,teal,28)
        box(f,x,D+.27,.077,.1,y,h,ink,30)
        box(f,x,D+.27,w,.1,y+h*.73,.086,ink,30)
      }
    }
    for(let i=j%2?-3:-2;i<=(j%2?3:2);i++){
      if(!j&&Math.abs(i)<2)continue
      for(const y of [1.62,6.67])window(i*(j%2?4.19:3.66),y,2.31,2.43)
    }
    if(!d)continue
    for(let i=0;i<2*W-.4;i++){
      box(f,i-W+.4,D+.22,.21,.12,10.44,.2,white,51)
      box(f,i-W+.4,D+.22,.19,.12,11.54,.19,white,51)
    }
  }
  for(const s of [-1,1]){
    for(const t of [-1,1])crown(s*9.54,t*14.81,12.36,.95)
    box(p,s*2.31,12.26,3.54,.18,1.01,3.4,ink,30)
    if(d){
      yield
      // Guardian lions stand on the broad returns to the entrance stair.
      box(p,s*3.73,lion.v,1.88,lion.d,.04,.91,0xe3ceb2,52)
      box(p,s*3.73,lion.v,1.81,lion.d-.04,.95,.102,white,54)
      for(const [y,h,w,id,c] of [[.13,.155,1.92,53,0xf1d296],[.716,.08,1.91,28,0xefca8c],[.796,.104,1.94,52,white]])
        box(p,s*3.73,lion.v,w,lion.d+.08,y,h,c,id)
      box(p,s*3.73,front+.01,1.47,.026,.33,.34,0xc59871,53)
      box(p,s*3.73,front+.03,1.39,.022,.367,.26,0xffdeb1,52)
      carve(b,s<0?'singha':'singhini',p(s*3.73,lion.v-.02),1.052,p.a+s*.16,.56,white,51,0)
      yield
      b.beam(p(s*2.71,front),p(s*2.71,13.64),.57,1.46,.237,0xada496,52)
      box(p,s*2.71,front+.007,.219,.069,.108,.462,0x71605a,53)
      for(const u of [-.108,.108])b.quad([[p(s*2.71+u,front),.107],[p(s*2.71+u,13.64),.107],[p(s*2.71+u,13.64),1.44],[p(s*2.71+u,front),.56]],0x494144,53)
      for(let i=0;i<4;i++)box(p,s*1.31,front+.01-.35*i,2.62,.041,.251+i*.21,.055,0xd5ba94,54)
      for(const [y,h,c,id] of [[1.1,.25,0x347278,50],[1.38,.14,gold,28],[3.71,.41,0xdbc596,27],[4.12,.23,gold,28]]){
        box(p,s*3,12.48,2.18,.17,y,h,c,id)
      }
      box(p,s*2.932,12.54,2.08,.11,1.55,2.1,0x255b59,50)
      box(p,s*2.932,12.608,1.72,.068,1.66,1.91,red,29)
      carve(b,'buddha',p(s*2.932,12.697),1.79,p.a,.858,0xe3b662,32,1,true)
      for(const x of [1.83,4.07])box(p,s*x,12.62,.18,.22,.94,3.52,0xe6bd7e,27)
      for(const [y,h,w,c,id] of [[1.36,.18,.58,gold,32],[3.28,.14,.58,teal,50],[3.43,.13,.65,gold,28],[3.56,.31,.78,0xf2b895,27],[3.86,.15,.94,0x30777d,50],[4.02,.08,1.06,gold,56]]){
        box(p,s*3.89,14.61,w,w,y,h,c,id)
      }
    }
    box(p,s*.94,12.4,1.82,.25,.94,3.51,red,29)
  }
  if(d){
    yield
    box(p,0,13.74,9.92,3.1,4.408,.135,0x742f23,30)
    for(let i=-5;i<=5;i++)box(p,i*.855,13.77,.142,3.15,4.27,.14,0xc49557,27)
    for(const s of [-1,1]){
      box(p,s*1.774,12.6,.164,.29,.94,3.46,gold,32)
      for(const y of [1.29,2.03,3.62])box(p,s*.908,12.571,1.587,.091,y,.098,0xbc8046,56)
      b.blob(...p(s*.21,12.693),2.18,.104,.107,.093,gold,56,12)
    }
    box(p,0,12.536,3.65,.33,3.99,.238,0xffdba2,28)
  }
  box(p,0,15.36,10.24,.56,4.45,1.57,white,51)
  for(let i=-1;i<=1;i++){
    box(p,i*3.24,15.39,3.09,.45,6.04,3.53,ink,30)
    box(p,i*3.24,15.67,2.8,.16,6.21,3.1,0xcdc8be,64)
    if(d)for(let j=-2;j<=2;j++)box(p,i*3.24+j*.57,15.79,.49,.08,8.84,.38,cream,89)
    if(d){
      for(const x of [-1.612,1.612])box(p,i*3.24+x,15.69,.063,.062,4.52,1.47,0x304777,50)
      for(let j=0;j<24;j++){
        const x=i*3.24-1.62+.135*j
        b.wall(p(x,15.753),p(x+.135,15.753),5.71+.025*Math.sin(3*j+i),5.986,j%2?white:0xd2c5aa,51)
      }
      for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
        if(Math.abs(j)+Math.abs(k)>2)continue
        const x=i*3.24+j*.24,y=5.25+k*.235
        const pts=r=>[[p(x,15.68),y-r],[p(x+r,15.68),y],[p(x,15.68),y+r],[p(x-r,15.68),y]]
        const outer=pts(.174),inner=pts(.056)
        for(let m=0;m<4;m++)b.quad([outer[m],outer[(m+1)%4],inner[(m+1)%4],inner[m]],0x274982,50)
      }
      for(const s of [-1,1])box(p,i*3.24+s*.52,15.8,.079,.1,6.21,3.1,red,30)
    }
  }
  for(const [y,c,w,h] of [[4.33,teal,10.48,.15],[5.99,red,10.48,.22],[6.73,gold,10.45,.1],[9.35,red,10.62,.32],[9.67,teal,10.94,.15],[9.82,white,11.23,.21],[10.03,gold,11.51,.34]]){
    box(p,0,15.83,w,.65,y,h,c,c===gold?56:50)
  }
  for(let j=-10;j<=10;j++)box(p,j*.5,15.88,.082,.08,6.18,.57,j%2?gold:red,56)
  if(d){
    for(let j=-10;j<=10;j++){
      box(p,j*.518,16.158,.22,.29,9.64,.182,0xf3cb85,27)
      box(p,j*.519,16.19,.413,.09,10.075,.242,j%2?0xffd25b:0xe6ad48,32)
    }
    box(p,0,16.223,11.68,.31,10.316,.124,0xf3c162,56)
    box(p,0,16.224,10.38,.11,4.445,.065,0x2a406e,50)
    yield
  }
  box(p,0,14.73,7.71,1.56,12.36,.62,red,50)
  box(p,0,14.73,8.04,1.83,12.98,.14,gold,56)
  // The two deer flanking the eight-spoked wheel of Dharma.
  const wheel=a=>[p(.69*Math.cos(a),15.07),14.1+.69*Math.sin(a)]
  box(p,0,15.07,.18,.18,13.12,1,gold,56)
  for(let i=0;i<24;i++){
    const [a,y]=wheel(i*pi/12),[q,h]=wheel((i+1)*pi/12)
    b.beam(a,q,y,h,.103,gold,56)
    if(i%3===0)b.beam(p(0,15.07),a,14.1,y,.064,gold,56)
  }
  for(const s of [-1,1]){
    const deer=(x,y,w,h)=>b.blob(...p(s*x,15),y,w,h,.19,gold,56,d?10:6,p.a)
    deer(1.97,13.36,.69,.26)
    deer(1.57,13.69,.16,.44)
    deer(1.42,14.04,.3,.16)
    for(const t of [-1,1])b.beam(p(s*1.55,15),p(s*(1.6+t*.14),15),14.15,14.53,.08,gold,56)
  }
  for(const [x,z,k] of stupas){
    if(d)yield
    for(let i=0;i<3;i++)b.box(x,z,(2.18-i*.28)*k,(2.18-i*.28)*k,.02+i*.22*k,.22*k,white,p.a,51,51)
    b.lathe(x,z,[[.74,.65],[.57,1],[.76,1.58],[.62,1.87],[.29,2.04]].map(([r,h])=>[r*k,h*k]),white,51,d?28:8)
    if(d){
      for(const [y,w,c,id] of [[.16,2.24,0xcdae67,28],[.4,1.986,teal,50],[.568,1.74,red,28],[.655,1.733,0xe1b764,32],[1.958,.96,red,28],[2.071,.81,gold,56]]){
        b.box(x,z,w*k,w*k,y*k,.089*k,c,p.a,id,id)
      }
      const spin=(profile,c)=>b.lathe(x,z,profile.map(([a,t])=>[a*k,t*k]),c,56,24)
      spin([[.29,2.11],[.092,3.14]],0x915233)
      for(let j=0;j<11;j++){
        const r=.319-.019*j,h=2.164+.086*j
        spin([[r-.042,h-.034],[r,h],[r-.015,h+.03]],gold)
      }
      spin([[.104,3.08],[.368,3.108],[.357,3.219],[.151,3.33],[.097,3.48],[.143,3.56],[0,3.73]],gold)
    }else{
      b.drum(x,z,k*2,.31*k,1.09*k,gold,56,.084*k,6)
      b.drum(x,z,k*3.09,.36*k,.45*k,gold,56,0,8)
    }
    if(d){
      const f=Object.assign((u,v)=>[x+k*(u*Math.cos(p.a)-v*Math.sin(p.a)),z+k*(u*Math.sin(p.a)+v*Math.cos(p.a))],{a:p.a})
      box(f,0,.762,1.02*k,.52*k,.56*k,.174*k,0xdcb769,32)
      box(f,0,.67,.87*k,.19*k,.725*k,.946*k,red,29)
      for(const s of [-1,1])box(f,s*.464,.7,.104*k,.21*k,.73*k,.94*k,0xefd59b,27)
      box(f,0,.673,1.17*k,.43*k,1.649*k,.122*k,0xf8d67a,32)
      carve(b,'buddha',f(0,.819),.734*k,p.a,.43*k,gold,56,1)
    }
  }
  if(d)for(const s of [-1,1]){
    for(const x of [1.61,4.27]){
      const a=p(s*x,16.05)
      b.drum(...a,3.99,.027,.46,gold,56,.027,6)
      b.blob(...a,3.82,.17,.25,.17,white,89,10)
      b.drum(...a,4,.23,.13,red,56,.064,8)
    }
    const q=p(s*10,33)
    b.drum(...q,0,.07,5.9,red,56,.046,8)
    flags(b,p(s*9.54,14.81),q,13.46,5.86,43)
  }
}
export const kopan={name:'Kopan Monastery',ne:'कोपन गुम्बा',at:p(0,0),radius:69,far:760,ids:[206085866],trees,solids,draw:withStatues(draw,45000),
  floor(x,z){
    const u=x-5445.94,v=z+4035.19,c=Math.cos(p.a),s=Math.sin(p.a)
    return floor(x,z)??(Math.abs(u*c+v*s)<12&&Math.abs(v*c-u*s-23)<9?.107:null)
  },
  stops:[[...p(-2,31),'Gompa courtyard'],[5405,-4034,'Stupa garden']]}
// Daily life in the court. See court-life.js for the fields.
courtLife(kopan,[5445.94,-4035.19,1.356],[
  ['bench',9.2,20.6,1.571],['bench',9.2,26.6,1.571],['bench',-9.2,23.4,-1.571],['shoes',7.98,17.81,0],['lamps',-8.07,18.22,0,2.4],['plant',4.9,17.1,0,3,1.2],['plant',-4.9,17.1,0,3,1.2],
  ['mast',7.6,30.6,0],['mast',-7.6,30.6,0],['stall',9.4,30.4,1.571,'cloth',2,'umbrella'],['bowl',2.9,18.4,0],['bowl',-2.9,18.4,0],['chaitya',-5.2,30.2,3.142,.95,2],['litter',0,24,0,14,10,26],['rope',0,31.6,0,4]
],[
  [7.9,20.4,-1.571,'read'],[-7.7,23.2,.9,'talk',{kind:'M14'}],[-6.9,24,-2.2,'listen',{kind:'M14'}],[8.2,30.2,-1.571,'offer'],[-7.9,17.4,3.142,'offer'],[2.1,25.6,3.142,'photo']
])
