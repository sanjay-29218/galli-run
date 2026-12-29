import {withStatues} from '../statues.js'
import {civic,limewash,rich,visitor} from './civic.js'
import {ShapeUtils,Vector2} from 'three'
// OSM 15885238, locally aligned on the forecourt. The small projecting
// entrance roof is open underneath. Keep the western courtyard hollow.
const a=Math.atan(.15),c=Math.cos(a),s=Math.sin(a),pi=Math.PI
const P=(x,z)=>[2790+c*x-s*z,1884+s*x+c*z]
const rect=(x,z,w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>P(x+u*w/2,z+v*d/2))
const outline=[[-14,-47.5],[-14,-42.4],[-24.3,-42.4],[-24.3,-51.9],[-63.8,-51.9],[-63.8,-60.2],[-66.8,-60.2],[-66.7,-70.2],[-63.7,-70.2],[-63.7,-110.6],[-16.6,-110.6],[-16.6,-122.6],[17,-122.6],[16.9,-110.6],[38.4,-110.6],[38.4,-118.7],[48.2,-118.7],[48.1,-110.6],[64,-110.6],[64,-101.1],[69.7,-101.1],[69.7,-79.1],[71.7,-79.1],[71.7,-69.2],[64,-69.2],[63.9,-51.8],[24.4,-51.9],[24.4,-42.4],[14.3,-42.4],[14.3,-47.5]]
const court=[[-24.1,-97.8],[-24.1,-79],[-32.5,-79],[-32.5,-76.1],[-53.6,-76.1],[-53.6,-97.9]]
const vec=loop=>loop.map(q=>new Vector2(...q))
const faces=ShapeUtils.triangulateShape(vec(outline),[vec(court)]).flat()
const points=[...outline,...court].map(q=>P(...q))
const solids=[rect(5,-64,117.8,24),rect(-59,-81,9.9,58),rect(20,-93.3,88,34.4),
  rect(-39,-104.2,30,12.5),rect(.2,-116.6,33.6,12),rect(43.3,-114.5,9.8,8.1),
  rect(66.8,-85,5.6,32),rect(70.7,-74,2,9.8),rect(-65.2,-65.2,3,10)]
// Only the two flanking blocks project in front of the recessed entry.
solids.push(rect(.1,-49.7,48.5,4.5))
const trees=[]
for(const side of [-1,1]){
  solids.push(rect(side*19.2,-45,10.2,5.3),rect(.35+side*4.65,87.9,1.85,2.12),rect(.35+side*15,87.9,12,5.6))
  for(let i=0;i<36;i++)trees.push([...P(side*(25.8+i),-49.7),'hedge',1,.07,a])
  for(let i=0;i<6;i++)trees.push([...P(side*(27+i*6.5),-48.6),'rose',1+.13*Math.sin(i),.07])
  for(let i=0;i<7;i++)trees.push([...P(side*(17+i*7),6+Math.cos(i*.48)*5),'shrub',1.1,.07])
  trees.push([...P(side*10,-41),'pine',.82,.08],[...P(side*51,22),'camphor',1,.06])
  for(let j=0;j<5;j++)trees.push([...P(side*(29+j*10),74+j*side),'ashoka',.92+.15*Math.cos(j),.06])
}
for(let j=0;j<30;j++)trees.push([...P(5.8*Math.cos(j*pi/15),-7+5.8*Math.sin(j*pi/15)),'marigold',1.18,.19])
// Clipped edges and rows of trees along the two D-shaped lawns.
for(const side of [-1,1]){
  for(let j=0;j<33;j++)trees.push([...P(side*13.4,26+j),'hedge',.9,.05,a+pi/2])
  for(let j=0;j<4;j++)trees.push([...P(side*16.5,30+j*8.4),j%2?'bottlebrush':'ashoka',.9,.05],[...P(side*15,28+j*8.4),j%2?'rose':'marigold',1.4,.05])
  for(let j=0;j<6;j++)trees.push([...P(side*(26+j*4.6),50-j*3.4),j%3?'shrub':'jacaranda',j%3?1.4:.78,.05])
  for(let j=0;j<7;j++)trees.push([...P(side*(36+j*6),6+j*2.2),['shrub','rose','ashoka'][j%3],1,.05])
}
for(const z of [25,40,56])for(const x of [-2.7,2.7])trees.push([...P(x,z),'shrub',1.2,.08])
const stone=0xf1ead8,trim=0xe4cdb0,copper=0x90583e,slate=0x6b6360,glass=0x728998
function* draw(b,detail){
  limewash(b,stone)
  function box(x,z,w,d,y,h,col=stone,id=50,top=id){
    const q=rect(x,z,w,d)
    for(let i=0;i<4;i++)b.wall(q[i],q[(i+1)%4],y,y+h,col,id,(i%2?d:w)/3,h/3)
    b.flat(q,y+h,col,top,undefined,2)
  }
  function roof(x,z,w,d,y,h){
    const tiers=detail?[[1,y],[.82,y+.15*h],[.48,y+.5*h],[.025,y+h]]:[[1,y],[.025,y+h]]
    for(let i=1;i<tiers.length;i++){
      const [u,l]=tiers[i-1],[v,k]=tiers[i],q=rect(x,z,w*u,d*u),r=rect(x,z,w*v,d*v)
      for(let j=0;j<4;j++){
        b.wall(q[j],q[(j+1)%4],l,k,0xe7b184,58,(j%2?d:w)*u/2,(u-v)*d/4,r[j],r[(j+1)%4])
        if(detail)b.beam(q[j],r[j],l+.14,k+.14,.2,copper,57)
      }
    }
    box(x,z,w,d,y-.24,.24,copper,57)
    box(x,z,w*.025,d*.025,y+h-.12,.16,copper,57)
    if(!detail)return
    b.lathe(...P(x,z),[[.29,y+h],[.12,y+h+.5],[.16,y+h+.69],[0,y+h+1.36]],0xe1ad55,56,10)
    for(const side of [-1,1]){
      for(let j=0;j<Math.floor(w/1.25);j++){
        const u=(j+.5)*w/Math.floor(w/1.25)-w/2
        b.beam(P(x+u,z+side*(d/2-1.8)),P(x+u,z+side*d/2),y-1.05,y-.19,.16,trim,51)
      }
    }
  }
  b.flat(points,10,0xb4aaa0,48,faces,3)
  for(const loop of [outline,court])loop.forEach(([x,z],i)=>{
    const [u,v]=loop[(i+1)%loop.length],l=Math.hypot(x-u,z-v),q=P(x,z),r=P(u,v)
    b.wall(q,r,0,10,stone,50,l/3,3.33)
    if(detail){
      b.beam(q,r,10.16,10.16,.28,trim,51)
      b.beam(q,r,.63,.63,.48,slate,53)
      if(l>14&&Math.abs(z+52)>1&&z!==-47.5)for(let k=0;k<Math.floor(l/5);k++){
        const pt=t=>P(x+(u-x)*t+(v-z)*.045/l,z+(v-z)*t-(u-x)*.045/l)
        for(const y of [1,5.9])b.wall(pt((k+.2)/Math.floor(l/5)),pt((k+.8)/Math.floor(l/5)),y,y+2.45,glass,64,3,2)
      }
    }
  })
  box(.15,-95.55,33.6,54.1,10,3,trim,50,48)
  box(.1,-60.3,22.1,21.6,10,4.5)
  roof(.1,-60.3,26,25,14.5,4.5)
  roof(0,-43.15,10.5,10.7,5.1,2.2)
  for(const side of [-1,1]){
    roof(side*19.2,-47.8,13,13,10.6,2.5)
    roof(side*61.8,-65.2,11.8,11.8,11.5,1.5)
    box(side*61.8,-65.2,9.9,10,10,1.5)
    box(side*3.6,-39.5,.54,.54,0,5.1,copper,53)
  }
  yield
  box(0,-48.2,30,6.2,9.7,.9,copper,58)
  if(!detail)return
  yield
  const pane=(x,z,w,y,h,n)=>b.wall(P(x-w/2,z),P(x+w/2,z),y,y+h,glass,64,n,2)
  function arch(x,z,w,y,h){
    pane(x,z,w,y,h,Math.round(w/1.25))
    const pt=t=>P(x+w*(t-.5),z+.03),rise=t=>y+h+.8*Math.sin(pi*t)
    for(let j=0;j<12;j++){
      const t=j/12,u=t+1/12
      b.quad([[pt(t),y+h],[pt(u),y+h],[pt(u),rise(u)],[pt(t),rise(t)]],slate,50)
      b.beam(pt(t),pt(u),rise(t)+.16,rise(u)+.16,.18,trim,51)
    }
  }
  for(let i=-1;i<=1;i++)arch(.1+i*6.5,-49.39,5.6,10.2,2.27)
  for(const y of [4.7,8.68])box(0,-47.33,28.3,.41,y,.19,trim,51)
  for(let j=-4;j<=4;j++)box(j*3,-47.16,.23,.61,.28,4.39,copper,56)
  pane(0,-47.39,27,.22,4.3,22)
  for(let i=-10;i<=10;i++)b.beam(P(i*1.36,-47.5),P(i*1.36,-45.1),8.5,9.88,.16,trim,51)
  for(const side of [-1,1]){
    yield
    for(let i=0;i<6;i++){
      const x=side*(27.62+6.56*i)
      if(i%2)yield
      arch(x,-51.62,5.75,.59,3.03)
      box(x+side*3.22,-51.64,.62,.7,.05,9.87)
      for(let k=-1;k<=1;k++)pane(x+.82*k,-51.68,.44,6.45,1.32,1)
      box(x,-51.52,2.8,.37,6.28,.15,trim,54)
    }
    yield
    for(let j=-1;j<=1;j++)pane(side*19.2+j*1.18,-42.31,.86,6.25,1.34,1)
    for(const k of [-1,1])box(side*19.2+k*4.52,-42.26,.48,.36,.3,9.96,trim,51)
    box(side*19.2,-42.18,4.4,.47,7.63,.24,trim)
    box(side*3.58,-45.7,.48,.48,.18,4.82,copper,53)
    // The mapped 8 m gate piers flank the service drive.
    yield
    const gate=.35+side*4.65,lodge=.35+side*15
    box(gate,87.9,1.85,2.12,0,7.95,stone,53)
    for(const y of [.4,5.7,7.7])box(gate,87.9,2.2,2.4,y,.26,copper,54)
    box(gate,89.04,.61,.22,3.62,.91,0xf2daaf,89)
    if(rich){
      for(let i=0;i<22;i++){
        const z=88.5-i*.21
        box(gate-side*.93,z,.088,.073,.05,3.46,0x333c42,56)
        b.drum(...P(gate-side*.93,z),3.51,.097,.31,0xb59762,56,0,6)
      }
      for(const y of [.38,1.61,3.29])box(gate-side*.93,86.3,.14,4.67,y,.12,slate,56)
      for(const k of [-1,1]){
        const x=lodge+k*4.2
        box(x,90.86,.56,.47,0,3.41,trim,53)
        box(x,91.14,.4,.28,2.14,.66,0xffe3ba,89)
        for(const y of [2.08,2.79,3.34])box(x,91.09,.58,.41,y,.09,slate,56)
      }
      box(lodge,87.9,12.34,5.89,3,.38,trim,53)
      for(let i=0;i<25;i++)box(lodge-5.85+.49*i,90.88,.18,.28,3.11,.26,stone,52)
      for(let i=0;i<14;i++){
        const t=i/14,u=(i+1)/14,edge=t=>P(.35+side*t*5.27,87.81),y=t=>8.37-t*t*.69
        b.quad([[edge(t),y(t)],[edge(u),y(u)],[edge(u),y(u)+.62],[edge(t),y(t)+.62]],stone,51)
        for(const h of [0,.59])b.beam(edge(t),edge(u),y(t)+h,y(u)+h,.143,copper,56)
      }
    }
    box(lodge,87.9,12,5.6,0,3,stone,51)
    for(const v of [85.02,90.78])pane(lodge,v,10.6,.82,1.81,9)
    roof(lodge,87.9,13,6.6,3.38,1.45)
    for(let i=0;i<10;i++){
      const x=.35+side*(21+i*5),z=88+x*.095
      box(x+side*2.5,z,5,.4,0,.52,trim,53)
      box(x,z,.48,.54,0,2.5,stone,53)
      for(let j=1;j<=10;j++)box(x+side*j*.45,z,.058,.058,.52,1.53,slate,56)
      box(x+side*2.5,z,5,.11,1.91,.11,slate,56)
    }
    for(let i=0;i<22;i++){
      const t=.06+i*.058,x=side*69*Math.cos(t),z=54*Math.sin(t)
      b.drum(...P(x,z),.05,.078,8.8,0xd7d9d6,56,.05,6)
      b.drum(...P(x,z),8.85,.11,.17,0xdeaf54,56,.06,7)
      if(i%4===0){
        for(const y of [8.72,7.99])for(const [k,col] of [[0,0x33487b],[.08,0xcb2940]]){
          for(const [u,h] of [[0,0],[0,1],[1,1]])b.vert(P(x+k+u*(1.72-3*k),z+k*.3),y-k*2-h*(1-3*k),col,50,u,h)
        }
      }
    }
  }
  yield
  if(rich)for(let j=0;j<16;j++){
    const t=j*pi/8,edge=u=>P(u*Math.cos(t),-7+u*Math.sin(t)),y=u=>.32+u*1.72+2.3*u*(1-u)
    for(let k=0;k<6;k++)b.beam(edge(4-k*.5),edge(3.5-k*.5),y(k/6),y((k+1)/6),.036,0xb9e1ea,52)
    b.drum(...edge(4),.33,.118,.11,0xf9ebbb,89,.116,7)
  }
  for(const side of [-1,1])for(const x of [7,22,40,58]){
    box(side*x,-41.8,.28,.35,.12,1.43,slate,56)
    box(side*x,-41.8,.32,.38,1.55,.26,0xf2d998,89)
  }
  // Paved drives over the mapped garden lanes.
  for(const path of [[[-7,18],[-7,68]],[[8,18],[7,68]],
      [[30,-2],[28,3],[25,7],[21,11],[16,14],[8,18],[-7,18],[-14,15],[-19,12],[-23,8],[-26,4],[-28,-1]],
      [[79,3],[75,21],[64,39],[50,51],[35,60],[22,66],[12,68],[-12,68],[-22,65],[-36,60],[-50,50],[-64,37],[-75,20],[-79,1]],[[1,68],[-1,91]]])
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],l=Math.hypot(u-x,v-z),dx=(v-z)/l,dz=(x-u)/l,e=.6/l
      const p=[x-(u-x)*e,z-(v-z)*e],q=[u+(u-x)*e,v+(v-z)*e]
      b.flat([P(p[0]+dx*2,p[1]+dz*2),P(p[0]-dx*2,p[1]-dz*2),P(q[0]-dx*2,q[1]-dz*2),P(q[0]+dx*2,q[1]+dz*2)],.092+.002*(i%2),0xd8d2c6,60,undefined,2)
    }
  b.flat(rect(0,-13.8,144,26),.098,0xe0dbd2,60,undefined,2)
  if(rich)yield* civic.forecourt(b,P,detail)
  b.flat([[-10.4,20.5],[10.4,20.5],[10.4,84],[-10.4,84]].map(([x,z])=>P(x,z)),.03,0x9fdc8c,45,undefined,2.5)
  // The two D-shaped lawns inside the ring drive.
  for(const side of [-1,1]){
    const lawn=[[10.4,20.5],[17,17],[23.5,12],[28.5,6.5],[32.5,1.5],[74,1.5],[70.5,20],[61,36],[47.5,48],[33.5,57],[21,63],[10.4,65.4]].map(([x,z])=>P(side*x,z))
    b.flat(lawn,.07,0x9fdc8c,45,ShapeUtils.triangulateShape(vec(lawn),[]).flat(),2.5)
  }
  b.flat(rect(0,-34,145,14),.09,0xdad9d4,47,undefined,3)
  b.flat(rect(0,-44.5,145,7),.103,0xe7dfd2,54,undefined,2)
  for(let i=0;i<5;i++)box(0,-41.1-i*.43,9.4-i*.3,6.4-i*.86,.07+.17*i,.17,trim,54)
  box(0,-45.9,8.2,3.2,.07,.85,trim,54)
  for(const [r,y,col,id] of [[7,.19,trim,53],[5,.29,0xddb4a2,59],[4.6,.32,0xbcd5d4,44]]){
    for(let j=0;j<48;j++){
      const pt=i=>P(r*Math.cos(i*pi/24),-7+r*Math.sin(i*pi/24))
      b.flat([P(0,-7),pt(j),pt(j+1)],y,col,id,[0,1,2],2)
      b.wall(pt(j),pt(j+1),0,y,trim,53,1,.3)
    }
  }
  b.lathe(...P(0,-7),[[.8,.32],[.48,.52],[.28,1.46],[1.6,1.78],[1.6,1.98],[.23,1.94],[.23,2.4],[0,2.61]],trim,52,28)
}
export const conventionCentre={name:'International Convention Centre',ne:'अन्तर्राष्ट्रिय सम्मेलन केन्द्र',at:P(0,-54),radius:176,far:640,
  ids:[15885238,1174359050,1174359043,1174359044,1175285784,1174946551,1174946552,1174359031,1174359036,1412971844],solids,trees,draw:withStatues(draw,30000),
  visitors:[visitor(P(3.26,89.6),0,'listen','M07'),visitor(P(-4,-38),3.1,'phone')],
  floor(x,z){
    const u=c*(x-2790)+s*(z-1884),v=c*(z-1884)-s*(x-2790)
    if(Math.abs(u)<4.7&&v<=-37.9&&v>=-47.5)return .07+.17*Math.min(5,1+Math.floor((-37.9-v)/.86))
    if(u*u+(v+7)**2<49)return .24
    return null
  },stops:[[2789,1898,'Forecourt'],[2775,1982,'Baneshwor gate']]}
