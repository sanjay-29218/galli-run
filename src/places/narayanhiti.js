import {limewash,rich,visitor} from './civic.js'
import {statue as carve,withStatues} from '../statues.js'
import {glazing} from '../houses-glass.js'
// The Durbar Marg axis runs through the carriage loop to way 169444000.
// The separately named museum building is in the eastern court.
const a=.12,C=Math.cos(a),S=Math.sin(a)
const P=(x,z)=>[894+C*x-S*z,-974+S*x+C*z]
const world=(x,z)=>[x,z]
const cream=0xf6e3d6,rose=0xeda893,blush=0xf2c2ab,stone=0xeee8de,
  slate=0x888e93,bronze=0x644f42,glass=0xcbd7df,gold=0xe8b040,white=0xf4f2ec
const sides=[-1,1]
const wings=[[-35,-15,40,21,10],[30,-14,30,20,11],[-26,-2,9,25,6],
  [-17,-17,24,24,15],[17,-17,23,24,15],[0,-15,32,26,17],
  [0,-26,15,20,13],[0,-6.65,18,10.7,10]]
const solid=(fn,x,z,w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>fn(x+i*w/2,z+j*d/2))
const east=(x,z)=>[1088.78+C*x-S*z,-1038.46+S*x+C*z]
const annex=[[0,-10.6,19.2,21.2,11],[2,-37.7,15,33,13],[13.4,-40.8,8,22.4,8]]
const solids=[...wings.map(b=>solid(P,...b)),...annex.map(b=>solid(east,...b)),
  solid(P,22,-6,6.2,6.2)]
const fences=[[[648,-855],[820,-820],[854,-813]],[[891,-816],[972,-836]],
  [[984,-840],[1022,-853],[1068,-858]],[[1090,-858],[1170,-858]],
  [[648,-855],[656,-911]],[[661,-938],[692,-1120]]]
for(const path of fences)for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],k=.36/Math.hypot(u-x,v-z)
  solids.push([1,-1].flatMap(s=>(s===1?[path[i-1],path[i]]:[path[i],path[i-1]]).map(([m,n])=>[m+s*k*(v-z),n-s*k*(u-x)])))
}
for(const s of sides){
  solids.push(solid(P,s*14.7,-1.3,11.2,3.6),solid(P,s*37,-4.5,29,2),solid(P,s*6,7,1.1,14),solid(P,-2+s*12,150,11,25),
    solid(P,-2+s*5.7,161,1.5,1.5))
}
function floor(x,z){
  if(x>864&&x<918&&z>=-973&&z<=-950){
    const u=C*(x-894)+S*(z+974),v=C*(z+974)-S*(x-894)
    if(Math.abs(u)<=21&&v>=5&&v<=19&&(v>14||Math.abs(u)>5.5))return .109
  }
  if(z>=-956&&z<=-877&&Math.abs(x-882+(z+877)*.1375)<4.5)return .087
  if(x>867&&x<890&&z>=-877&&z<=-810&&Math.abs(x-873+(z+808)*.13)<4.5)return .087
  if(z>-952||z< -977||x<884||x>904)return null
  const u=C*(x-894)+S*(z+974),v=C*(z+974)-S*(x-894)
  if(Math.abs(u)<=5.5&&v>=-1.3&&v<=14)return .09+.2*Math.min(20,1+Math.floor((14-v)/.5))
  return null
}
const trees=[]
for(const s of sides){
  for(let i=0;i<11;i++)trees.push([...P(-2+s*5.55,138.4+i*2),i%2?'shrub':'marigold',i%2?.8:1.1,.05])
  for(let i=0;i<8;i++)trees.push([...P(s*(52+Math.sin(i)*2),27+11*i),i%3?'silkoak':'pine',1+.15*Math.cos(i*3),0])
  for(let i=0;i<2;i++)trees.push([...P(s*(19+i*7),120+i*5),'camphor',1+i*.12,0])
  for(const x of [7,39])for(let j=0;j<66;j++)trees.push([...P(x*s,25.5+j),'hedge',1,.053,a+Math.PI/2])
  for(let i=0;i<12;i++){
    trees.push([...P(s*8.7,28+i*5.4),'shrub',.82,.053])
    trees.push([...P(s*9,30+i*5.4),'marigold',1,.053])
  }
}
for(let i=0;i<7;i++)trees.push([666+i*20,-869+i*4,'camphor',1+.13*Math.sin(i),0])

function* draw(b,detail){
  limewash(b,white,cream,rose,blush)
  let point=P,angle=a
  const material=c=>c===gold||c===bronze?56:c===white?51:c===stone?52:50
  const metres=id=>id===56?1:id>=47&&id<=51?3:2
  // Physical repeats on both long compound walls and small trim.
  function masonry(x,z,w,d,y,h,c,t,id=material(c),roof=id,k=1){
    const corners=solid((u,v)=>[x+u*Math.cos(t)-v*Math.sin(t),z+u*Math.sin(t)+v*Math.cos(t)],0,0,w,d)
    const top=k===1?corners:corners.map(([u,v])=>[x+k*(u-x),z+k*(v-z)])
    for(let i=0;i<4;i++){
      const j=(i+1)%4,len=i%2?d:w,rise=Math.hypot(h,(i%2?w:d)*(1-k)/2)
      b.wall(corners[i],corners[j],y,y+h,c,id,len/metres(id),rise/metres(id),top[i],top[j])
    }
    b.flat(top,y+h,c,roof,undefined,metres(roof))
  }
  const box=(x,z,w,d,y,h,c,...args)=>masonry(...point(x,z),w,d,y,h,c,angle,...args)
  const drum=(x,z,y,r,h,c,t=r,n=10)=>b.drum(...point(x,z),y,r,h,c,material(c),t,n)
  const rod=(x,z,u,v,y,h,w,c)=>b.beam(point(x,z),point(u,v),y,h,w,c,material(c))
  const panel=(x,z,w,y,h,c,id=81,n=id===81?Math.round(w/1.3):1)=>{
    const p=point(x-w/2,z),q=point(x+w/2,z)
    if(id===81)glazing(b,p,q,y,y+h,c,n)
    else b.wall(p,q,y,y+h,c,id,n,1)
  }
  const hip=(x,z,w,d,y,h,k)=>{
    box(x,z,w,d,y,.27,bronze)
    box(x,z,w,d,y+.27,h,slate,57,57,k)
    if(detail){
      box(x,z,w+.18,d+.18,y+.17,.12,0xaca090,56)
      b.flat(solid(point,x,z,w,d),y,bronze,30,undefined,2)
    }
    if(detail)for(const s of sides)for(const t of sides)
      rod(x+s*w*.5,z+t*d*.5,x+s*w*k*.5,z+t*d*k*.5,y+.43,y+h+.39,.17,0xa6a49b)
  }
  function block([x,z,w,d,h]){
    box(x,z,w,d,0,h,rose)
    if(z===-6.65)return
    hip(x,z,w+1.6,d+1.6,h,1.85,.64)
    if(!detail)return
    const bays=Math.round(w/(point===east?6:3.7))
    for(const s of sides){
      const f=z+s*(d/2+.06)
      for(let y=1;y+2.5<h;y+=4.45){
        panel(x,f,w-.7,y,2.25,glass,81,bays*4)
        box(x,f,w-.5,.43,y-.23,.24,blush)
        box(x,f,w-.5,.72,y+2.25,.2,cream)
        for(let j=0;j<=bays*2;j++)box(x+(w-.7)*(j/(bays*2)-.5),f,j%2?.11:.48,.25,y,2.25,j%2?bronze:rose)
      }
      for(let y=1;y+2.5<h;y+=4.45){
        const side=x+s*(w/2+.05)
        glazing(b,point(side,z-d/2+.5),point(side,z+d/2-.5),y,y+2.25,glass,Math.round((d-1)/1.2),1)
        box(side,z,.66,d-.7,y+2.25,.2,cream)
      }
    }
  }
  for(const w of wings){block(w);yield}
  // Gorkha Baithak, with its tall, narrowing curtain wall and clerestory.
  box(0,-10,15,16,16,10,cream)
  box(0,-10,16,17,25.8,2.1,blush)
  box(0,-10,15.4,16.4,27.9,2,bronze)
  hip(0,-10,23,24,29.9,1.55,.46)
  box(0,-10,10,11,31.72,2.16,bronze)
  hip(0,-10,11,12,33.88,2.32,.13)
  drum(0,-10,36.47,.72,1.9,bronze,.23)
  drum(0,-10,38.37,.32,1.3,gold,0)
  // Recess the front roof under the glazing.
  box(0,-1.8,14.9,1.6,10,15.7,cream,52)
  const widths=[3.55,3.44,3.22,2.82,2.28,1.72]
  for(let i=0;i<5;i++){
    yield
    const w=widths[i],t=widths[i+1],y=10+i*3
    glazing(b,P(-w,-.92),P(w,-.92),y,y+3,glass,8,1,0,0,P(-t,-.92),P(t,-.92))
    if(detail){
      for(let j=-4;j<=4;j++){
        const u=j*w/4,v=j*t/4
        b.wall(P(u-.08,-.74),P(u+.08,-.74),y,y+3,Math.abs(j)===4?bronze:stone,56,1,3,P(v-.08,-.74),P(v+.08,-.74))
      }
      box(0,-.8,w*2,.18,y,.12,stone)
    }
  }
  if(detail){
    for(let i=-7;i<=7;i++)box(i, -1.72,.15,.3,27.9,2,blush)
    for(const s of sides)for(let j=-7;j<8;j++)box(s*7.71,j-10,.32,.16,27.9,2,blush)
    for(const y of [25.65,27.72])box(0,-10,16.6,18.5,y,.21,bronze)
  }
  // The separate fluted pink spire is taller than the throne room.
  yield
  for(let i=0;i<5;i++){
    const w=6.2-i*.89
    box(22,-6,w,w,i*5,i===4?21:5,blush)
    if(detail)for(const s of sides)for(let j=-1;j<=1;j++)
      box(22+j*w*.35,-6+s*w/2,.19,.24,i*5,i===4?21:5,cream)
  }
  box(22,-6,2.6,2.6,41,2.8,bronze,56,56,.08)
  drum(22,-6,43.8,.15,.8,gold,0)
  yield
  // Kaski entrance and stone steps
  box(0,1.35,11,5.3,0,4.09,stone,52,54)
  for(let i=0;i<20;i++){
    const z=13.75-i*.5
    box(0,z,11,.5,0,.29+i*.2,stone,52,54)
    if(detail)box(0,z+.26,11,.06,.22+i*.2,.065,0xb6aea3,53,54)
  }
  box(0,-1.14,18.1,.4,4.09,6,rose)
  panel(0,-.9,11,4.09,4.75,bronze,31)
  hip(0,2.4,13,5.2,8.85,1.1,.28)
  for(const s of sides){
    yield
    box(s*6,2,1.1,4,0,4.8,cream)
    b.quad([[P(s*5.45,14),0],[P(s*6.55,14),0],[P(s*6.55,4),4.1],[P(s*5.45,4),4.1]],stone,52,1,5)
    for(const x of [5.45,6.55])b.quad([[P(s*x,14),0],[P(s*x,4),0],[P(s*x,4),4.1],[P(s*x,14),.2]],stone,52,5,2)
    rod(s*6,14,s*6,4,1.25,5.15,1.13,cream)
    box(s*5,4,.45,.45,4.09,4.76,bronze)
    if(!detail)continue
    panel(s*6.98,-.89,2.85,4.09,4.27,white,33)
    panel(s*3.8,-.86,1.45,4.2,4.4,white,27)
    box(s*1.33,-.86,2.6,.12,4.1,4.55,bronze,30)
    for(let i=0;i<4;i++)panel(s*1.33,-.785,2.1,4.4+i, .8,0xe7bc83,28)
    for(const z of [13.4,4]){
      const x=s*6,y=z===4?5.3:1.54
      box(x,z,1.5,1.7,0,y,stone,52,54)
      box(x,z,1.67,1.87,y,.18,cream)
      carve(b,s<0?'singha':'singhini',P(x,z),y+.18,a,1,0x936c48,56,detail?1:2)
    }
  }
  yield
  for(const s of sides){
    box(s*14.7,-1.3,11.2,3.6,0,9.85,rose)
    box(s*14.7,-1.3,11.5,3.9,9.85,.24,blush)
    if(detail){
      panel(s*14.7,.56,8.6,1,5.9,white,29,5)
      box(s*14.7,.68,9,.57,6.9,.23,cream)
      for(let j=-2;j<=2;j++)box(s*14.7+j*2,.77,.24,.54,0,6.9,cream)
    }
  }
  point=east
  for(const w of annex){block(w);yield}
  point=P
  // Low garden wings and the open screen on the east terrace.
  for(const s of sides){
    box(s*37,-4.5,29,2,0,7,blush)
    if(detail){
      panel(s*37,-3.45,28,.6,5.6,white,29,14)
      for(let i=0;i<15;i++)box(s*(23+2*i),-3,.38,.65,0,6.65,cream)
    }
  }
  point=world;angle=0
  function strip(p,q,w,y,c,id=54){
    const [x,z]=p,[u,v]=q,l=Math.hypot(u-x,v-z),dx=(v-z)*w/(2*l),dz=(x-u)*w/(2*l)
    b.flat([[x+dx,z+dz],[u+dx,v+dz],[u-dx,v-dz],[x-dx,z-dz]],y,c,id,undefined,id===45?2.5:metres(id))
  }
  function drive(path,w,y){
    for(let i=1;i<path.length;i++)strip(path[i-1],path[i],w,y,0xeee9e4,82)
  }
  strip(P(0,22),P(0,95),14,.062,stone,60)
  drive([[873,-808],[882,-877],[893,-957]],9,.087)
  drive([[882,-877],[845,-885],[836,-898],[843,-963],[938,-951],[929,-886],[917,-875],[882,-877]],7,.075)
  strip(P(-21,12),P(21,12),14,.109,stone,54)
  for(const s of sides){
    strip(P(s*23,25),P(s*23,91),32,.053,0xbfe3ab,45)
    if(detail)for(let i=0;i<12;i++){
      const [x,z]=P(s*8.7,28+i*5.4)
      b.drum(x,z,0,.085,7.6,0xc2beb2,56,.064,6)
      drum(x,z,7.6,.19,.37,gold,.05)
    }
  }
  for(const path of fences)for(let j=1;j<path.length;j++){
    const [x,z]=path[j-1],[u,v]=path[j],l=Math.hypot(u-x,v-z),t=Math.atan2(v-z,u-x)
    yield
    const h=2.2
    const course=(w,y,d,c)=>masonry((x+u)/2,(z+v)/2,l,w,y,d,c,t)
    course(.66,0,h,blush)
    course(.84,h,.19,cream)
    if(!detail)continue
    course(.76,0,.49,0x89796d)
    const n=Math.ceil(l/5)
    for(let k=0;k<n;k++){
      const m=x+(u-x)*k/n,r=z+(v-z)*k/n
      masonry(m,r,.89,.89,0,3.28,cream,t)
      masonry(m,r,1.13,1.13,3.28,.19,stone,t)
      for(let i=1;i<=9;i++){
        const bar=d=>[m+(u-x)*(i/(10*n)+d/l),r+(v-z)*(i/(10*n)+d/l)]
        b.wall(bar(-.03),bar(.03),h+.18,h+1.06,bronze,56)
      }
    }
    course(.11,3.12,.1,bronze)
  }
  // South gate and sentry lodges. Clear passage down the middle.
  point=P;angle=a
  for(const s of sides){
    const x=-2+s*12,g=-2+s*5.7
    box(x,150,11,25,0,4.3,blush)
    hip(x,150,12,26,4.3,1.45,.59)
    box(g,161,1.5,1.5,0,6.4,cream)
    box(g,161,2,2,6.4,.43,rose)
    drum(g,161,6.83,.58,1,gold,.06)
    if(!detail)continue
    // Shaded gallery of windows and piers along the drive.
    const face=x-s*5.56
    for(let j=0;j<6;j++){
      const z=140+j*4
      glazing(b,point(face,z-1.5),point(face,z+1.5),1,3.3,glass,4)
      box(face,z,.2,3.3,.82,.18,cream)
      box(face,z,.34,3.4,3.3,.2,cream)
      box(face,z+2,.32,.62,0,4.3,cream)
    }
    box(face,150,.24,25,0,.6,0x9c8a80,53)
    if(rich){
      for(let j=-5;j<=5;j++){
        box(x+j*.92,163.05,.066,.08,.69,3.07,cream)
        for(const y of [1.18,3.23])box(x+j*.92,163.09,.84,.08,y,.085,gold)
      }
      for(let i=0;i<15;i++){
        const z=156.7+i*.29
        box(g-s*.81,z,.08,.075,1.07,1.46,cream)
        box(g-s*.81,z,.12,.11,1.68,.2,gold)
      }
      for(const y of [1.07,2.51])box(g-s*.81,158.76,.11,4.6,y,.09,gold)
      box(g,162.16,.77,.49,2.57,.37,bronze)
      b.drum(...P(g,162.14),2.94,.27,.74,0xffe3af,89,.34,8)
      box(g,162.16,.88,.76,3.68,.11,bronze)
      for(const k of [-1,1]){
        box(g+k*.26,162.38,.062,.062,2.94,.74,bronze)
        box(x+k*3,163.05,1.66,.1,3.6,.16,0xffdfa3,89)
      }
    }
    box(x,162.71,11.4,.8,.13,.54,stone,33)
    box(x,162.71,11.7,1,3.76,.32,cream)
    box(g,161,1.84,1.84,0,.86,stone,33)
    panel(g,161.77,1.1,1.25,2.65,white,27)
    panel(g,161.77,.97,4.44,1.16,white,32)
    for(const y of [4.28,5.82,6.72])box(g,161,1.92,1.92,y,.1,gold)
    for(const j of [-1,1]){
      box(x+j*4,163,.73,.73,4.09,1.3,bronze)
      drum(x+j*4,163,5.39,.36,.53,gold,0)
    }
    for(const s of sides)box(x+4*s,162.72,1.03,1.4,3.94,.22,bronze)
    panel(x,162.55,10,1,2.6,glass,81,10)
    for(let j=0;j<5;j++)box(x-4+j*2,162.8,.28,.51,0,4.3,cream)
    for(const y of [.4,4.1,5.9])box(g,161,1.74,1.74,y,.23,bronze)
    for(let j=0;j<=13;j++){
      box(g-s*.75,161-j*.35,.08,.08,0,3.8,white)
      drum(g-s*.75,161-j*.35,3.8,.11,.32,0xcfd3d2,0)
    }
    for(const y of [.35,2.9,3.61])box(g-s*.75,158.72,.14,4.8,y,.13,white)
  }
}
export const narayanhiti={
  name:'Narayanhiti Palace Museum',ne:'नारायणहिटी दरबार सङ्ग्रहालय',
  at:[845,-951],focus:P(0,-10),radius:350,far:600,
  ids:[169444000,206868352,680355308,239546404],
  visitors:sides.map(k=>visitor(P(-2+k*4.2,163.2),0,'listen','M07')),
  solids,floor,trees,draw:withStatues(draw,52000),stops:[[873,-807,'Durbar Marg gate'],[890,-941,'Grand staircase']]
}
