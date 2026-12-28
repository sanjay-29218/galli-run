import {statue as carve,withStatues} from '../statues.js'
// Main gompa, 206085866. Its short west end faces the garden.
import {facets} from '../terrain.js'
import {precinct} from './golden-temple.js'
import {flags} from './charumati.js'
const site=precinct(5445.94,-4035.19,1.356),{p,frame,block,steps,solids,floor}=site
const gold=0xeeb742,red=0x8d3333,white=0xfaf3e5,teal=0x318c8c,ink=0x403034,cream=0xf4d5a8,pi=Math.PI

for(let i=0;i<4;i++)steps.push([0,13,9.84,6.8-.74*i,.31+i*.21,0xe3ded0,54])
block(0,-1.49,19.8,27.42)
for(const s of [-1,1]){
  block(s*7.44,13.66,4.92,3.06)
  block(s*3.89,14.61,.48,.48)
}
const stupas=[[5408.8,-4031.28,1.32],[5399,-4035,1],[5400,-4030,.85],[5401,-4025,.75],[5388.89,-4063.67,1.63]]
for(const [x,z,k] of stupas)solids.push([[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>[x+u*k,z+v*k]))
const trees=[]
for(const s of [-1,1]){
  for(let j=0;j<6;j++)trees.push([...p(s*10.64,17.3+2.45*j),j%3?'rose':'ashoka',.91+.14*Math.sin(j*5),.106])
  trees.push([...p(s*12.8,30),'camphor',.86,0])
}
for(let i=0;i<8;i++)trees.push([5393+Math.sin(i)*1.7,-4049+i*3.4,i%2?'shrub':'pine',.83+.13*Math.cos(i),0])
function draw(b,d){
  const {box,masonry,crown}=site.tools(b,d)
  // Match the terrain triangles even where the court straddles the grid.
  if(d)facets([p(-12,14),p(12,14),p(12,32),p(-12,32)],poly=>{
    for(let i=2;i<poly.length;i++)b.flat([poly[0],poly[i-1],poly[i]],.107,white,52,[0,1,2],2)
  })
  masonry(0,-1.49,19.8,27.42,.03,11.24,cream,50)
  for(const s of [-1,1]){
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
    box(p,s*2.31,12.26,3.54,.18,1.01,3.4,ink,64)
    box(p,s*.94,12.4,1.82,.25,.94,3.51,red,29)
  }
  box(p,0,15.36,10.24,.56,4.45,1.57,white,51)
  for(let i=-1;i<=1;i++){
    box(p,i*3.24,15.39,3.09,.45,6.04,3.53,ink,30)
    box(p,i*3.24,15.67,2.8,.16,6.21,3.1,0xcdc8be,64)
    if(d)for(let j=-2;j<=2;j++)box(p,i*3.24+j*.57,15.79,.49,.08,8.84,.38,cream,89)
    if(d){
      for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
        if(Math.abs(j)+Math.abs(k)>2)continue
        const x=i*3.24+j*.24,y=5.25+k*.235
        b.quad([[p(x,15.68),y-.14],[p(x+.14,15.68),y],[p(x,15.68),y+.14],[p(x-.14,15.68),y]],0x274982,50)
      }
      for(const s of [-1,1])box(p,i*3.24+s*.52,15.8,.079,.1,6.21,3.1,red,30)
    }
  }
  for(const [y,c,w,h] of [[4.33,teal,10.48,.15],[5.99,red,10.48,.22],[6.73,gold,10.45,.1],[9.35,red,10.62,.32],[9.67,teal,10.94,.15],[9.82,white,11.23,.21],[10.03,gold,11.51,.34]]){
    box(p,0,15.83,w,.65,y,h,c,c===gold?56:50)
  }
  for(let j=-10;j<=10;j++)box(p,j*.5,15.88,.058,.08,6.18,.57,gold,56)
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
    for(let i=0;i<3;i++)b.box(x,z,(2.18-i*.28)*k,(2.18-i*.28)*k,.02+i*.22*k,.22*k,white,p.a,51,51)
    b.lathe(x,z,[[.74,.65],[.57,1],[.76,1.58],[.62,1.87],[.29,2.04]].map(([r,h])=>[r*k,h*k]),white,51,d?18:8)
    b.drum(x,z,k*2,.31*k,1.09*k,gold,56,.084*k,d?12:6)
    b.drum(x,z,k*3.09,.36*k,.45*k,gold,56,0,8)
    if(d)carve(b,'buddha',[x-.73*k*Math.sin(p.a),z+.73*k*Math.cos(p.a)],.46*k+.02,p.a,.43*k,gold,56,1)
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
export const kopan={name:'Kopan Monastery',ne:'कोपन गुम्बा',at:p(0,0),radius:69,far:760,ids:[206085866],trees,solids,draw:withStatues(draw,18000),
  floor(x,z){
    const u=x-5445.94,v=z+4035.19,c=Math.cos(p.a),s=Math.sin(p.a)
    return floor(x,z)??(Math.abs(u*c+v*s)<12&&Math.abs(v*c-u*s-23)<9?.107:null)
  },
  stops:[[...p(-2,31),'Gompa courtyard'],[5405,-4034,'Stupa garden']]}
