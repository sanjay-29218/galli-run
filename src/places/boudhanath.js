import {counter,bayCount} from '../shop-bays.js'
import {shops as tenants,base as shopBase,title} from '../shop-data.js'
import {tint} from '../batch.js'
import {statue,withStatues} from '../statues.js'
import {prayerWheel} from '../life-wheels.js'
// Boudha. The mandala axes follow way 56688295, slightly west of the centre
// of the enclosure (56688296). Reference photos in research/landmarks/boudhanath.
import {shopDoor} from '../life-shops.js'
import {ShapeUtils,Vector2} from 'three'
import {ringSections,ringSolids,visitors} from './boudhanath-ring.js'

const X=5224.5,Z=-1715.4,angle=.16,cos=Math.cos(angle),sin=Math.sin(angle),tau=2*Math.PI
const P=(u,v)=>[X+cos*u-sin*v,Z+sin*u+cos*v]
const radial=(i,r)=>P(Math.cos(i)*r,Math.sin(i)*r)
const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
const circle=(p,r,n)=>Array.from({length:n},(_,i)=>[p[0]+r*Math.cos(i*tau/n),p[1]+r*Math.sin(i*tau/n)])
const faces=pts=>ShapeUtils.triangulateShape(pts.map(([x,z])=>new Vector2(x,z)),[]).flat()
const white=0xf4f3f0,stone=0xc8c3c7,red=0x944340,dark=0x55413b,gold=0xe8b040,bronze=0xc08a50
const silks=[0x32499c,0xfff9eb,0xcc363a,0x268162,0xf2c335]
const frame=(p,a)=>{
  const c=Math.cos(a),s=Math.sin(a)
  return (u,v)=>[p[0]+u*c-v*s,p[1]+u*s+v*c]
}
const rect=(f,x,z,w,d)=>[f(x-w/2,z-d/2),f(x+w/2,z-d/2),f(x+w/2,z+d/2),f(x-w/2,z+d/2)]
const edge=(p,q)=>{
  const a=Math.atan2(q[1]-p[1],q[0]-p[0])
  return {f:frame(p,a),a,w:Math.hypot(q[0]-p[0],q[1]-p[1])}
}

// OSM ways, storeys (estimated where untagged), decimetre precision east/south
// offsets in world axes. Include the two houses either side of the approach.
const streets=[
  [520755992,3,[[1.9,-66.6],[15.6,-65.2],[14.7,-57.1],[1,-58.5]]],
  [520756005,3,[[27.7,-64.1],[26.9,-58],[15.6,-59.3],[16.4,-65.5]]],
  [517234573,3,[[31,-73],[29.4,-61.3],[36.2,-60.8],[38.1,-69.8],[35.9,-70],[36.2,-72.3]]],
  [911869006,3,[[42,-59.6],[36.2,-60.8],[38.1,-69.8],[42.9,-68.8],[42.6,-67.6],[43.6,-67.4]]],
  [911869007,3,[[47.8,-57.7],[42,-59.6],[43.6,-67.4],[49.6,-66.1]]],
  [911869008,4,[[47.8,-57.4],[47.8,-57.7],[49.6,-66.1],[53.7,-65.3],[52,-56.8],[51.5,-54.6],[47.3,-55.5]]],
  [911869009,4,[[52,-56.8],[53.7,-65.3],[59.3,-63.3],[57.3,-53.5],[51.6,-54.9]]],
  [911869010,5,[[59.3,-63.3],[68.2,-60.6],[66.2,-51.9],[57.3,-53.5]]],
  [209312611,3,[[47,-51.5],[56.1,-50.6],[55.1,-41.3],[50.1,-41.8],[50.4,-44.3],[46.3,-44.7]]],
  [912264293,5,[[52.6,-39.4],[52.4,-31.3],[44.1,-31.5],[44.2,-39.6]]],
  [912264291,4,[[53.1,-16.7],[48.1,-16.3],[46.8,-16.2],[46.1,-24.8],[52.5,-25.3],[53,-18.6]]],
  [912264292,4,[[48.1,-16.3],[53.1,-16.7],[54.4,-16.8],[54.6,-12.2],[48.3,-11.9]]],
  [912264454,5,[[62.3,-17.5],[79.6,-14.3],[81.1,-14.1],[80.1,-8.4],[63.5,-11.6],[61.3,-12]]],
  [912264453,4,[[63.5,-11.6],[80.1,-8.4],[78.8,-1.9],[63.8,-4.8],[62.3,-5.1]]],
  [912264591,3,[[63.8,-4.8],[78.8,-1.9],[80.5,-1.7],[79.1,6.2],[62.3,2.9]]],
  [912264590,3,[[79.1,6.2],[77.4,14.4],[60.7,11.3],[62.3,2.9]]],
  [912264589,4,[[77.4,14.4],[76.3,20.1],[72.3,19.3],[65.5,18],[64.3,17.8],[59.6,16.9],[60.7,11.3]]],
  [912264741,5,[[64.3,17.8],[63,27],[56.9,26.2],[58.4,16.8],[59.6,16.9]]],
  [619732766,4,[[65.5,18],[72.3,19.3],[75.2,19.9],[75.1,21],[79.2,21.8],[78.2,28],[79.9,28.4],[79.1,33],[71.5,31.5],[63.7,29]]],
  [912269948,4,[[56.4,27],[60,27.8],[58.3,35.6],[54.7,34.8]]],
  [912269941,4,[[50.6,33.5],[55.7,36.5],[53.3,42.5],[49.6,40.1],[47.3,38.9]]],
  [912269942,5,[[46.7,45],[44.6,43.7],[47.3,38.9],[49.6,40.1],[49.2,40.8]]],
  [211905448,3,[[55,44.2],[51.8,49.5],[46,46.1],[46.7,45],[49.2,40.8]]],
  [912269936,3,[[43.2,44.3],[48.4,48.2],[43.9,54.1],[41.6,52.4],[38.7,50.2]]],
  [912270787,4,[[35.5,56.8],[41.5,63.2],[40,64],[37,65.7],[35.6,64.2],[33.3,63.8],[30.9,62.9],[29.5,58.8]]],
  [912276969,4,[[25.6,56.7],[26.1,60.8],[22.5,61.1],[22.5,64.1],[23.2,69.4],[23.7,74.5],[25.1,80.7],[16.4,80],[17,64.2],[12.1,64.5],[11.8,58]]],
  [912276521,4,[[-4.7,62.3],[10.1,62.5],[10.1,64.7],[9.9,77],[-4.9,76.8],[-4.8,70.7]]],
  [912276520,4,[[-4.7,60.7],[-4.7,62.3],[-4.8,70.7],[-11.1,70.6],[-11,60.7]]],
  [912276519,3,[[-12.1,70.6],[-11.1,70.6],[-4.8,70.7],[-7.7,83.5],[-15.8,81.1]]],
  [911869018,3,[[-35.9,81.9],[-31.2,71],[-26.1,60.2],[-16.2,64.8],[-25.4,84.6]]],
  [911869019,4,[[-48,78.2],[-44.3,71],[-40.6,64],[-37.8,58.8],[-35.9,55.3],[-26.1,60.2],[-31.2,71],[-35.9,81.9]]],
  [517160028,1,[[-26.7,54.9],[-25.9,53.6],[-20,57],[-20.8,58.3]]],
  [912278963,4,[[-35.9,55.3],[-37.8,58.8],[-44.3,55.1],[-41.7,51.4]]],
  [912278964,4,[[-44.3,55.1],[-50.1,52.2],[-46.4,46.8],[-41.1,50.4],[-41.7,51.4]]],
  [912278965,5,[[-55.3,48.7],[-53.3,45.8],[-51.1,42.5],[-45.9,46],[-46.4,46.8],[-50.1,52.2]]],
  [912280177,3,[[-57.3,35.5],[-53.2,41.6],[-55,42.4],[-53.3,45.8],[-57.2,49.6],[-62.7,46.1],[-65.5,39.3],[-61.9,37.2]]],
  [912280176,5,[[-64.7,30.1],[-60,28.3],[-57.3,35.5],[-61.9,37.2]]],
  [911869026,4,[[-90.4,30.2],[-67.3,24.3],[-65,29.3],[-86.4,37.6]]],
  [911869027,3,[[-93.7,22.9],[-67.8,17.8],[-67.3,24.3],[-90.4,30.2]]],
  [911869028,3,[[-95.3,21.1],[-97.8,21.2],[-98.2,10.5],[-65.8,9.3],[-65.5,16.7],[-77.9,17.1],[-78,14.8],[-90.7,15.2],[-90.4,21]]],
  [912280174,4,[[-64.2,-29.9],[-54.1,-26.7],[-59,-11.2],[-69,-14.8]]],
  [912280388,4,[[-65.5,-38.5],[-52.9,-31.8],[-55.5,-27.7],[-68.6,-32.8]]],
  [209312596,3,[[-53.1,-46.7],[-43.8,-38.2],[-46.8,-35],[-48.4,-33.2],[-57.7,-41.7]]],
  [517236636,3,[[-51.6,-46.7],[-42.9,-38],[-39.5,-41.3],[-48.1,-50.1]]],
  [517236635,3,[[-46.2,-49.5],[-41.5,-53.2],[-35.2,-44.3],[-39,-41]]],
  [912261800,4,[[-37.6,-57],[-31.6,-48.1],[-31,-47.1],[-35.2,-44.3],[-41.9,-53.8]]],
  [912261799,4,[[-37.9,-57.7],[-31,-62],[-27.7,-63.8],[-23.4,-53.4],[-31.6,-48.1]]],
  [912262363,4,[[-27.7,-63.8],[-23.3,-66],[-22.7,-64.8],[-21.2,-61.5],[-17.2,-52.9],[-21.9,-50.8]]],
  [912262534,4,[[-18.5,-57.9],[-3.4,-60.4],[-2,-60.6],[-1.1,-55.6],[-17.2,-52.9]]],
]
// Set back four ground floors where the mapped pedestrian routes pass
// beneath upper storeys. Preserve both the kora and the southeast passage.
const setbacks={
  912264589:[[62,11.6],[77.4,14.4],[76.3,20.1],[65.5,18],[62,17.4]],
  912264741:[[62,17.4],[64.3,17.8],[63,27],[56.9,26.2],[57.2,25.7],[62,19.9]],
  912269948:[[56.4,27],[60,27.8],[58.7,33],[55.3,32.1]],
  912280174:[[-64.9,-27.6],[-54.8,-24.5],[-59,-11.2],[-69,-14.8]]
}
const world=([x,z])=>[X+x,Z+z]
export const houses=streets.map(([id,n,points])=>{
  const poly=points.map(world),ground=setbacks[id]?.map(world)??poly
  return {id,n,poly,ground,roof:faces(poly)}
})
const gateAngle=.315,gate=frame([5205.77,-1632.75],gateAngle)
const solids=[...houses.map(h=>h.ground),...ringSolids,circle([X,Z],18.65,56),rect(P,0,-47.64,6.5,3.22)]
for(const s of [-1,1])solids.push(rect(gate,3.18*s,0,1.14,1.78))
// The guardian pair faces visitors approaching through either side of Harati.
const seats=[[-24,39],[24,39],[-39,-24],[39,24],[-25,-39],[25,-39]]
for(const [u,v] of seats)solids.push(rect(P,u,v,2.32,.56))
for(const s of [-1,1]){
  solids.push(rect(P,3.99*s,-42.45,1.53,2.59),rect(P,s*2.19,-45.54,1.78,.69))
}
solids.push(rect(P,0,-45.8,1.53,1.54),rect(P,0,-49.56,6.62,.86))
const corners=[]
for(const x of [-1,1])for(const z of [-1,1]){
  const p=P(29.3*x,28.65*z)
  corners.push(p)
  solids.push(rect(frame(p,angle),0,0,3.15,3.15))
}
// Clockwise path along the wall, leaving twin entrances beside Ajima.
export const perimeter=[[-6.5,-48],[-18,-45],[-30,-38],[-40,-28],[-46,-17],[-48,-6],[-48,10],[-44,24],[-36,36],[-24,45],[-10,49],[10,49],[24,46],[36,38],[46,26],[50,13],[50,-4],[44,-14],[41.1,-21],[34,-33.8],[25,-43],[13,-48],[6.5,-48]].map(([x,z])=>P(x,z))
const walls=perimeter.slice(1).map((p,i)=>{
  const e=edge(perimeter[i],p)
  solids.push(rect(e.f,e.w/2,.03,e.w+.14,.84))
  return e
})
const tiers=[
  // arm, intermediate corner, half-width, riser count, finished height
  [40.3,32.7,20.4,9,2.16],[33.6,26.1,15.8,7,3.84],[27,21.5,11.2,7,5.52]
]
// A shorter first flight leaves a landing between the wheel and stair toes.
const run=[.35,.43,.43]
function floor(x,z){
  const dx=x-X,dz=z-Z,u=Math.abs(dx*cos+dz*sin),v=dz*cos-dx*sin
  const outer=Math.max(u,Math.abs(v)),inner=Math.min(u,Math.abs(v))
  for(let i=2;i>=0;i--){
    const [a,b,c,count,h]=tiers[i]
    if(outer<=a&&(outer<=b||inner<=c))return h
    const tread=run[i]
    if(inner<=3.21&&outer<=a+count*tread){
      const rise=h-.24*Math.floor((outer-a)/tread)
      return inner>2.65?rise+.38:rise
    }
  }
  if(outer<33)return .103
  if(outer<=50&&contains(perimeter,x,z)){
    if(Math.abs(u-13.5)<=4&&Math.abs(Math.abs(v)-43.1)<=1.3||
       Math.abs(u-43)<=1.15&&Math.abs(Math.abs(v)-10.4)<=3.65)return .12
    return .103
  }
  const gx=x-5205.77,gz=z+1632.75,ga=Math.cos(gateAngle),gb=Math.sin(gateAngle)
  if(Math.abs(gx*ga+gz*gb)<=4.65&&Math.abs(gz*ga-gx*gb+12.1)<=14.55)return .107
  return outer<=72&&contains(pavement,x,z)?.081:null
}

function contains(poly,x,z){
  let inside=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j]
    if((a[1]>z)!==(b[1]>z)&&x<a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))inside=!inside
  }
  return inside
}

function mandala(batch,detail){
  for(const [i,[a,b,c,count,h]] of tiers.entries()){
    const tread=run[i]
    const base=h-count*.24
    const shape=[]
    for(let j=0;j<4;j++){
      const f=frame([X,Z],angle+j*tau/4)
      shape.push(f(-c,-a),f(c,-a),f(c,-b),f(b,-b),f(b,-c))
    }
    const split=batch.subdivide
    batch.subdivide=true
    batch.flat(shape,h,0xd2aca1,54,faces(shape),2)
    batch.subdivide=split
    for(let j=0;j<shape.length;j++){
      const p=shape[j],q=shape[(j+1)%shape.length],{f,w}=edge(p,q)
      batch.wall(p,q,base,h,white,51,w/2.5)
      if(!detail)continue
      batch.wall(f(0,-.04),f(w,-.04),base,base+.24,stone,53,w/1.75,.3)
      const lip=(l,r)=>{
        batch.wall(f(l,-.1),f(r,-.1),h-.32,h,white,51,(r-l)/2)
        batch.wall(f(l,0),f(r,0),h-.42,h-.32,stone,50,(r-l)/3,.05,f(l,-.1),f(r,-.1))
        batch.flat([f(l,-.1),f(r,-.1),f(r,.49),f(l,.49)],h+.035,white,51)
      }
      if(j%5===0){lip(0,c-2.65);lip(c+2.65,w)}
      else lip(0,w)
    }
    if(!detail)continue
    for(let j=0;j<4;j++){
      const a0=angle+j*tau/4,f=frame([X,Z],a0)
      for(let k=0;k<count;k++){
        const y=h-k*.24,z=-a-(k+1)*tread
        batch.flat(rect(f,0,z+tread/2,5.3,tread),y,stone,54,undefined,1.55)
        batch.wall(f(-2.65,z),f(2.65,z),y-.24,y,k%3?0xe6e2d9:0xccc8bb,51,2,.12)
        batch.wall(f(-2.65,z-.024),f(2.65,z-.024),y-.049,y,0xeee5d6,54,2,.045)
        for(const s of [-1,1])batch.box(...f(s*2.93,z+tread/2),.56,tread,base,y-base+.38,white,a0,51,50)
      }
    }
  }
  for(const p of corners){
    batch.box(...p,3.15,3.15,2.16,.65,white,angle,51,50,.9)
    if(detail)batch.lathe(...p,[[1.22,2.81],[1.27,3.08],[1.14,3.44],[.85,3.93],[.57,4.18]],white,51,24)
    else batch.drum(...p,2.81,1.2,1.38,white,51,.65,8)
    batch.box(...p,1.23,1.23,4.18,.62,white,angle,51)
    batch.box(...p,1.35,1.35,4.8,1.65,gold,angle,56,56,.1)
    if(detail){
      batch.box(...p,2.8,2.8,2.81,.17,stone,angle,54,54)
      for(let j=0;j<5;j++){
        const w=1.4-j*.245
        batch.box(...p,w,w,4.81+.33*j,.071,bronze,angle,32,56)
      }
      batch.drum(...p,6.42,.31,.17,gold,56,.24,10)
      batch.drum(...p,6.59,.14,.46,gold,56,0,8)
    }
  }
}

// Rings follow a flattened hemisphere, truncated just inside the harmika.
// Draw each lotus arch directly on that surface, in angular coordinates.
function* bowl(b,detail){
  const n=detail?84:32,rows=detail?16:6
  const r=t=>18*Math.cos(t),height=t=>6.87+11.03*Math.sin(t)
  b.drum(X,Z,5.52,18.65,1.35,white,51,18.28,n)
  if(detail){
    // The limewash runs out over the paving at the foot of the dome.
    const apron=i=>radial(i*tau/n,20.65+.31*Math.cos(i*5)+.55*Math.cos(i*1.12))
    for(let i=0;i<n;i++)b.flat([radial(i*tau/n,18.5),apron(i),apron((i+1)%n),radial((i+1)*tau/n,18.5)],5.554,0xf1e7d6,51)
    for(let i=0;i<108;i++){
      const a=tau*(i+.5)/108
      const niche=(w,y,h,d,c,id)=>b.wall(radial(a-w,d),radial(a+w,d),y,y+h,c,id)
      niche(.019,5.66,.94,18.66,stone,53)
      niche(.014,5.76,.74,18.71,0xa99e90,31)
      niche(.006,5.86,.5,18.75,0xc0955e,27)
    }
  }
  const profile=Array.from({length:rows+1},(_,j)=>{
    const t=j*1.36/rows
    return [r(t),height(t)]
  })
  b.lathe(X,Z,profile,white,51,n,3)
  // The narrow masonry ladder embedded in the northern face of the dome.
  if(detail)for(let i=0;i<42;i++){
    const t=.165+i*.027,T=t+.027
    const step=(s,t)=>[P(s*.51,-r(t)-.055),height(t)]
    b.quad([step(-1,t),step(1,t),step(1,T),step(-1,T)],0x9d8d79,53,1,.33)
    b.wall(P(-.51,-r(t)-.056),P(.51,-r(t)-.056),height(t),height(t)+.075,white,51)
  }
  // Vary the angular spacing along the arch so its steep ends don't
  // chord through the underlying bowl. Feather the edges of the wash.
  if(detail)yield
  for(let i=0;i<12;i++){
    if(detail&&i===6)yield
    const m=detail?23:9
    // Uneven fingers of saffron where the liquid runs down from each scallop.
    if(detail)for(let j=0;j<16;j++){
      const a=(j+.42)/16*Math.PI,s=.018+(.635+.042*Math.sin(5*i))*Math.sin(a)
      const v=(i-.5*Math.cos(a))*tau/12
      const drop=(t,d)=>[radial(v+d,r(t)+.072),height(t)+.021]
      const end=Math.max(.01,s-.057-.13*Math.cos(i*7+j*15)**4)
      b.quad([drop(end,-.0007),drop(end,.001),drop(s,.003),drop(s,-.002)],j%3?0xd9b57f:0xc69961,51,.06,.35)
    }
    const line=(k,offset,c)=>{
      const t=k/m*Math.PI
      const a=(i-.5*Math.cos(t))*tau/12
      const h=.018+(.635+.042*Math.sin(5*i))*Math.sin(t)+.011*Math.sin(2*k+i)
      const width=(.57+.21*Math.sin(k*3+i)+.29*Math.sin(t))*Math.min(1,Math.sin(t)*5+.04)
      const u=h+offset*width*Math.sin(t),v=a-offset*width*.29*Math.cos(t)
      const normal=[Math.cos(v+angle)*11.03*Math.cos(u),18*Math.sin(u),Math.sin(v+angle)*11.03*Math.cos(u)]
      return [radial(v,r(u)+(detail?.042:.22)),height(u)+(detail?.039:.17),c,51,(v+angle)*38/tau,-u*4.8,normal]
    }
    const bands=detail?[[-.074,white],[-.04,0xe4c699],[-.018,0xd69a54],[.018,0xd0984d],[.055,0xe4c08d],[.091,white]]:[[-.045,0xe6ad60],[.045,0xe6ad60]]
    for(let j=0;j<m;j++){
      let p=line(j,...bands[0]),q=line(j+1,...bands[0])
      for(let k=1;k<bands.length;k++){
        const r=line(j+1,...bands[k]),s=line(j,...bands[k])
        for(const v of [p,q,r,r,s,p])b.vert(...v)
        p=s;q=r
      }
    }
  }
}

// Gilt toranas stand out from the limewash at the cardinal points.
const altars=Array.from({length:4},(_,i)=>{
  const a=angle+i*tau/4,f=frame([X,Z],a)
  solids.push(rect(f,0,18.4,3.24,1.94))
  return {a,f}
})
function toranas(b){
  for(const {a,f} of altars){
    const box=(x,z,w,d,y,h,c,id=56)=>b.box(...f(x,z),w,d,y,h,c,a,id,id)
    box(0,18.4,3.24,1.94,5.52,.35,stone,54)
    box(0,17.96,2.89,2.24,5.87,2.36,gold,56)
    b.wall(f(-.69,19.12),f(.69,19.12),5.93,7.84,0xf2cfa3,31)
    b.wall(f(-.49,19.16),f(.49,19.16),6.02,7.63,0xb28245,29,3,4)
    for(const s of [-1,1]){
      box(s*.87,19.13,.3,.24,5.87,2.09,0xe4c6a3,27)
      box(s*1.31,19.13,.25,.21,5.87,2.09,gold,56)
    }
    box(0,18,3.35,2.69,7.98,.31,gold,56)
    box(0,18,3.62,2.8,8.29,.14,0xd4a556,32)
    for(const s of [-1,1]){
      for(const y of [6,7.62,7.84])box(s*1.31,19.13,.334,.31,y,.113,0xf2c175,32)
      b.wall(f(s*.72,19.25),f(s*1.06,19.25),5.89,6.06,0xb94832,51)
    }
    box(0,18,2.78,2.45,8.43,.25,gold,56)
    for(let j=0;j<12;j++){
      const arc=(i,r)=>[f(r*Math.cos(i*tau/24),19.43),7.82+r*Math.sin(i*tau/24)]
      b.quad([arc(j,.6),arc(j+1,.6),arc(j+1,1.02),arc(j,1.02)],j%2?0xf4ce81:0xdca358,32)
      b.quad([arc(j,.51),arc(j+1,.51),arc(j+1,.6),arc(j,.6)],bronze,56)
    }
    b.drum(...f(0,18),8.68,.53,.38,gold,56,.24,10)
    b.drum(...f(0,18),9.06,.17,.47,gold,56,0,8)
  }
}

// Painted on each of the four gilded faces. Almond lids, blue irises,
// urna, and the curling Nepali numeral one.
function eyes(b,side,detail){
  const f=frame([X,Z],angle+side*tau/4),ink=0x0f101a,blue=0x14436e
  const disc=(x,y,r,d,c)=>{
    const n=detail?14:8
    const p=i=>[f(x+r*Math.cos(i*tau/n),d),y+r*Math.sin(i*tau/n)]
    for(let i=0;i<n;i++)for(const [q,h] of [[f(x,d),y],p(i),p(i+1)])b.vert(q,h,c,40,0,0)
  }
  for(const s of [-1,1]){
    const band=(d,n,c,fn)=>{
      const point=(i,t)=>{const [x,y,w]=fn(i/n);return [f(s*x,d),y+t*w]}
      for(let i=0;i<n;i++)b.quad([point(i,-1),point(i+1,-1),point(i+1,1),point(i,1)],c)
    }
    const lid=(t,k)=>[.42+3.61*t,18.93+.19*t+.055*Math.sin(t*tau),Math.sin(t*Math.PI)**.68*k]
    band(4.87,detail?16:6,0x8c302b,t=>lid(t,.536))
    band(4.9,detail?16:6,ink,t=>lid(t,.466))
    band(4.93,detail?16:6,white,t=>[.73+2.85*t,19.028+.039*t,.34*Math.sin(t*Math.PI)**.64])
    disc(s*2.04,19.095,.421,4.96,ink)
    disc(s*2.04,19.095,.338,4.99,blue)
    if(detail){
      disc(s*2.04,19.095,.204,5.02,ink)
      disc(s*2.04-.085,19.16,.061,5.05,white)
      band(5.08,18,ink,t=>[.24+4.13*t,19.01+.73*(1-(1-t)**7)+.09*t**9,.144*(1-t**3)])
      band(5.11,14,ink,t=>[.45+3.65*t,18.945+.17*t+.43*Math.sin(Math.PI*t)**.74,.068*(1-t*t)])
    }
  }
  if(!detail)return
  disc(0,19.84,.218,4.91,red)
  disc(0,19.84,.145,4.95,blue)
  const stroke=[[0,18.55],[.06,18.64],[0,18.73],[-.14,18.71],[-.22,18.57],[-.18,18.41],[-.06,18.31],[-.12,18.03],[0,17.68],[.03,18.04],[.3,18.48],[.29,18.75],[.14,18.9],[-.07,18.94],[-.29,18.83],[-.37,18.6],[-.3,18.38],[-.2,18.3]]
  for(const [d,w,c] of [[4.89,.108,white],[4.94,.029,ink]]){
    for(let i=0;i<stroke.length-1;i++){
      const [x,y]=stroke[i],[u,v]=stroke[i+1],a=Math.atan2(v-y,u-x),dx=Math.sin(a)*w,dy=Math.cos(a)*w
      b.quad([[f(x-dx,d),y+dy],[f(u-dx,d),v+dy],[f(u+dx,d),v-dy],[f(x+dx,d),y-dy]],c)
    }
  }
}

// Slightly overlapping courses over dark folded joints, with a different
// hammer finish on each sheet. Keep the upper rim visible from below.
function copper(b,w,y,h,t,row){
  const count=Math.round(w/.79)
  for(let j=0;j<4;j++){
    const f=frame([X,Z],angle+j*tau/4)
    const p=(i,k)=>f((i/count-.5)*(w-t*k),(w-t*k)/2+.018)
    for(let i=0;i<count;i++){
      const light=.896+.086*Math.cos(i*4+j*21+row*6.79)+.044*Math.sin(i*1.4+row)
      b.wall(p(i,0),p(i+.958,0),y+.022,y+h-.022,tint(0xf5bf5f,light),56,.91,.8,p(i,1),p(i+.958,1))
    }
  }
}
function* crown(b,detail){
  const block=(w,y,h,c,id=50,s=1)=>{
    const lower=rect(P,0,0,w,w),upper=rect(P,0,0,w*s,w*s),scale=id===56?1:3
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      b.wall(lower[i],lower[j],y,y+h,c,id,w/scale,h/scale,upper[i],upper[j])
    }
    b.flat(upper,y+h,c,id,undefined,scale)
  }
  block(10.25,17.06,.57,white,51)
  block(9.66,17.63,3.82,detail?0x805432:gold,56)
  if(detail)for(let j=0;j<4;j++)copper(b,9.66,17.63+.64*j,.64,0,j)
  for(let j=0;j<4;j++)eyes(b,j,detail)
  if(detail)yield
  block(10.55,20.12,1.06,0x411f24)
  for(let j=0;j<4;j++){
    const f=frame([X,Z],angle+j*tau/4),n=detail?42:1
    for(let i=0;i<n;i++){
      const pt=k=>[f(10.6*(k/n-.5),5.36+.085*(k%2)),19.986+.043*Math.sin(k*2.3)+.12*Math.sin(k*.215)]
      const [p,h]=pt(i),[q,t]=pt(i+1)
      b.quad([[p,h],[q,t],[q,20.98],[p,20.98]],tint(j%2?0xbe423e:0x34715c,i%2?1:.73),50)
      if(detail)b.quad([[p,h-.108],[q,t-.108],[q,t],[p,h]],i%3?0x74332e:bronze,50)
    }
  }
  for(let i=0;i<3;i++)block(10.98-i*.08,20.98+.16*i,.16,[0xb14240,0xe9ac4e,0x41466a][i])
  for(let i=0;i<13;i++){
    const w=9.56-.58*i,y=21.46+.7*i
    block(w,y,.7,detail?0x7f5026:gold,56,1-.21/w)
    if(detail){
      copper(b,w+.028,y,.7,.21,i+4)
      block(w+.08,y,.071,0xc68a43,32)
      block(w-.09,y+.59,.075,0xffd677,56)
    }
  }
  block(2.76,30.56,.43,gold,56)
  const hat=(y,r,h,t,c,id=50)=>b.drum(X,Z,y,r,h,c,id,t,detail?32:12)
  hat(30.99,1.06,.53,1.86,gold,56)
  hat(31.52,2.15,.84,2.03,0xe6912f,50)
  if(detail){
    for(let i=0;i<48;i++){
      const hem=k=>[radial(k*tau/48,2.18+.045*(k%2)),31.41+.086*Math.sin(k*1.9)]
      b.quad([hem(i),hem(i+1),[radial((i+1)*tau/48,2.06),32.36],[radial(i*tau/48,2.06),32.36]],i%2?0xf8bc39:0xd68c2c,50)
    }
    b.lathe(X,Z,[[1.9,32.89],[2.18,32.95],[2.14,33.08],[2.2,33.14],[2.18,33.31],[1.98,33.42]],0xf3cb89,32,40,.64)
    b.lathe(X,Z,[[.54,34.1],[.42,34.48],[.25,34.57],[.28,34.77],[0,35.34]],gold,56,24,1)
  }
  hat(32.36,2.03,.16,2.02,red)
  hat(32.52,2.02,.15,2,white)
  hat(32.67,2,.27,2,0x424c75)
  if(!detail)hat(32.94,2.06,.35,2.06,gold,56)
  hat(33.29,2.06,.48,1.55,gold,56)
  hat(33.77,1.55,.35,.72,gold,56)
  hat(34.12,.59,.56,.23,gold,56)
  for(let i=0;i<4;i++)b.beam(radial(i*tau/4,1.22),radial(i*tau/4,.12),33.92,35.57,.108,gold,56)
  hat(35.48,.34,.18,.25,gold,56)
  hat(35.66,.16,.34,0,gold,56)
}

// Four broad fans of separate sagging lines. Keep the flags clear of the
// bowl, and high enough to cross the stairs and the circuit underneath.
function* lungta(b,detail){
  for(let j=0;j<4;j++)for(let i=-3;i<=3;i++){
    if(detail&&i===-3&&j===2)yield
    if(!detail&&i%3)continue
    const theta=(j+.5)*tau/4,wall=walls[[13,7,2,18][j]]
    const base=wall.f(wall.w*(.5-.138*i),0),peak=radial(theta+i*.055,1.64)
    const top=5.52+.94*Math.cos(i*2),sag=1.96+1.32*Math.sin(2*i+j)
    const at=t=>[mix(peak,base,t),31.44*(1-t)+top*t-4*sag*t*(1-t)]
    if(detail){
      b.drum(...base,2.48,.066,top-2.38,dark,30,.055,5)
      b.drum(...base,top,.12,.27,gold,56,0,6)
    }
    const n=detail?56:14
    for(let k=0;k<n;k++){
      const [p,y]=at(k/n),[q,h]=at((k+(detail?.82+.09*Math.cos(i*7+k):1))/n)
      const flap=(v,g,r)=>[[v[0]+.24+.16*Math.sin(r*2.6+i),v[1]+.14*Math.cos(r+i)],g-(detail?.53:.31)-.14*Math.sin(i+r)]
      b.quad([flap(p,y,k),flap(q,h,k+1),[q,h],[p,y]],silks[(k+i*3+10+j)%5],50,.25,.25)
      if(detail&&k%4===0){
        const [v,g]=at(Math.min(1,(k+4)/n))
        b.quad([[p,y],[v,g],[v,g+.028],[p,y+.028]],dark)
      }
    }
  }
}

// The eastern arc flares out around the entrance to Phulbari.
const pavement=[[-69,-16],[-55,-38],[-28,-57],[2,-62],[25,-60],[42,-52],[49,-33],[48,-21],[64,-17],[64,22],[54,42],[35,57],[14,64],[-15,64],[-39,56],[-62,35],[-68,14]].map(world)
function* circuit(b,detail){
  // Follow the same terrain grid as the mapped pedestrian streets. Large
  // unsplit triangles otherwise dip under the asphalt on the south side.
  const split=b.subdivide
  b.subdivide=true
  b.flat(pavement,.081,0xd0b7a8,54,faces(pavement),2.25)
  b.flat(rect(gate,0,-12.1,9.3,29.1),.107,0xb5a196,54,undefined,2)
  b.flat(perimeter,.103,0xc6bcb5,54,faces(perimeter),2.1)
  b.subdivide=split
  if(detail)for(const s of [-1,1])for(const t of [-1,1]){
    b.flat(rect(P,s*13.5,t*43.1,8,2.6),.12,0xd6bda5,46,undefined,2.5)
    b.flat(rect(P,s*43,t*10.4,2.3,7.3),.12,0xd6bda5,46,undefined,2.5)
  }
  // Close the outside wedges where neighbouring lengths of coping turn.
  if(detail)for(let i=1;i<walls.length;i++){
    const prev=walls[i-1],next=walls[i],p=perimeter[i]
    const l=d=>prev.f(prev.w,d),r=d=>next.f(0,d)
    b.wall(l(.32),r(.32),.22,2.24,white,51,.12,.72)
    b.wall(l(.485),r(.485),2.24,2.59,white,51,.12,.18,l(.23),r(.23))
    b.flat([p,l(.255),r(.255)],2.65,white,51,[0,1,2])
    b.wall(l(.255),r(.255),2.59,2.65,white,51)
  }
  // Distribute exactly 108 recessed galleries along the surveyed bends.
  const length=walls.reduce((sum,e)=>sum+e.w,0)
  let distance=0
  for(const [i,{f,w,a}] of walls.entries()){
    if(detail&&i%2===0)yield
    const box=(d,y,h,c,id=51)=>b.box(...f(w/2,0),w+.07,d,y,h,c,a,id,id)
    for(const s of [-1,1])b.wall(f(0,s*.32),f(w,s*.32),0,2.15,white,51,w/3,.72)
    for(const x of [0,w])b.wall(f(x,-.32),f(x,.32),0,2.15,white,51,.22,.72)
    b.flat(rect(f,w/2,0,w,.64),2.15,white,51)
    if(!detail)continue
    box(.9,0,.25,stone,54)
    box(.84,2.08,.16,stone)
    for(const s of [-1,1])b.wall(f(0,s*.485),f(w,s*.485),2.24,2.59,white,51,w/2,.4,f(0,s*.23),f(w,s*.23))
    box(.51,2.57,.08,white)
    b.wall(f(0,.347),f(w,.347),.23,.58,0xe4dfd6,51,w/1.5,.24)
    const n=Math.round(108*(distance+w)/length)-Math.round(108*distance/length)
    distance+=w
    for(let j=0;j<n;j++){
      const x=(j+.5)*w/n,pair=(i+j)%5!==0,half=pair?.59:.802,l=x-half,r=x+half
      const strip=(d,y,t,c,id=50,u=1)=>b.wall(f(l,d),f(r,d),y,t,c,id,u)
      // Soot in the recess, lime on the cheeks and a rubbed stone sill.
      b.box(...f(x,.424),2*half+.18,.41,.62,.15,j%3?stone:0xb0a396,a,54,54)
      strip(.346,.765,1.72,0x271814,30,3)
      for(const u of [l,r]){
        b.wall(f(u,.339),f(u,.58),.77,1.74,0xb9aa94,51,.19,.48)
        b.wall(f(u-.038,.58),f(u+.038,.58),.77,1.74,white,51)
      }
      for(const [y,h,c] of [[1.56,.18,0xbe3633],[1.74,.05,0xe9b943],[1.79,.062,0x294773]]){
        strip(.612,y,y+h,c)
      }
      b.wall(f(l,.61),f(r,.61),1.85,1.97,0x9d968b,51,1,.18,f(l,.32),f(r,.32))
      for(let k=pair?-.5:-1;k<=1;k++)prayerWheel(b,f(x+.49*k,.405),.83,.201,.68)
      for(let k=0;k<7;k++){
        const u=l+k*half*2/7
        b.wall(f(u,.622),f(u+half*.274,.622),1.51+.048*Math.sin(i+k+j),1.603,k%2?red:0xc44136,50)
      }
      const mid=f(x-w/n/2,.35)
      b.box(...mid,.24,.18,.24,1.81,white,a,51,51)
      b.box(...mid,.32,.27,1.88,.14,stone,a,51,51)
    }
  }
}

// Shallow hipped copper roofs with swept corners, ribs and a crest finial.
function roof(b,p,a,w,d,y,h,detail){
  const f=frame(p,a),n=detail?8:2
  for(let j=0;j<4;j++){
    const at=(u,t)=>{
      const v=(u-.5)*(j%2?-1:1),end=j>1?1:-1
      const x=(j%2?end*.5:v)*w*(1-.81*t),z=(j%2?v:end*.5)*d*(1-.86*t)
      return [f(x,z),y+h*t+.31*(1-t)*(2*u-1)**8]
    }
    for(let k=0;k<n;k++){
      const l=at(k/n,0),r=at((k+1)/n,0),s=at((k+1)/n,1),t=at(k/n,1)
      b.quad([l,r,s,t],tint(0xf6bf58,.92+.08*Math.sin(k*8+j)),56,w/n,2)
      b.quad([[l[0],l[1]-.29],[r[0],r[1]-.29],r,l],0xe5aa54,32,2)
      if(detail&&k%2===0)b.beam(l[0],t[0],l[1]+.08,t[1]+.08,.09,gold,56)
    }
  }
  b.flat(rect(f,0,0,w-.14,d-.14),y-.21,0x703329,30,undefined,1.8)
  b.box(...p,w*.2,d*.15,y+h-.07,.21,gold,a,56)
  if(detail)b.lathe(...p,[[.38,.13],[.41,.21],[.22,.27],[.17,.39],[.29,.57],[.24,.77],[.11,.86],[.16,.99],[0,1.32]].map(([r,v])=>[r,y+h+v]),gold,56,24,1)
  else b.drum(...p,y+h+.13,.44,1.16,gold,56,0,8)
}
// Painted and gilded arcade. The two rising lobes end in a pointed central cusp.
function arch(b,f,x,z,w,base,rise,depth,paint){
  const profile=[[0,1],[.18,.89],[.36,.80],[.48,.69],[.52,.56],[.66,.54],[.79,.48],[.89,.39],[.97,.25],[1,.11],[1,0]]
  for(const side of [-1,1]){
    for(let i=1;i<profile.length;i++){
      const pt=(k,offset,d)=>{
        const [u,t]=profile[k]
        return [f(x+side*u*(w/2+offset),z+d),base+t*(rise+offset)]
      }
      const L=pt(i-1,0,0),R=pt(i,0,0)
      b.quad([L,R,[R[0],base+rise+.27],[L[0],base+rise+.27]],paint,50)
      b.quad([L,R,pt(i,0,-depth),pt(i-1,0,-depth)],dark,30)
      for(const [r,c,id] of [[0,gold,56],[.048,0x27667a,50],[.132,0xefd28c,32]]){
        b.quad([pt(i-1,r,.024),pt(i,r,.024),pt(i,r+.048,.024),pt(i-1,r+.048,.024)],c,id)
      }
    }
  }
}
function rosette(b,f,x,z,y,r,c,id=32){
  const p=(k,t,d)=>[f(x+r*t*Math.cos(k*tau/16),z+d),y+r*t*Math.sin(k*tau/16)]
  for(let i=0;i<16;i++){
    b.quad([p(i,.67,0),p(i+1,.67,0),p(i+1,1,0),p(i,1,0)],gold,56)
    if(i%2===0)b.quad([p(i,0,.01),p(i-1,.43,.01),p(i,.88,.01),p(i+1,.43,.01)],c,id)
  }
}
function* entries(b,detail){
  const box=(x,z,w,d,y,h,c,id=50)=>b.box(...P(x,z),w,d,y,h,c,angle,id,id)
  box(0,-47.64,6.5,3.22,0,3.75,0xc89373,30)
  roof(b,P(0,-47.25),angle,8.64,5.71,4.04,1.33,detail)
  for(const s of [-1,1]){
    box(4.95*s,-47.98,3.6,1,2.88,.81,white,51)
    box(6.59*s,-47.98,.67,1.14,0,3.66,white,51)
    box(4.95*s,-47.98,3.87,1.31,3.69,.19,stone,53)
    if(detail){
      arch(b,P,s*4.755,-47.335,3,2.38,.71,1.35,white)
      arch(b,P,s*4.755,-48.64,3,2.38,.71,-1.35,white)
      box(4.95*s,-47.98,3.29,1.33,3.17,.12,white,51)
      b.drum(...P(6.59*s,-47.98),3.88,.52,.55,white,51,.24,10)
      b.drum(...P(6.59*s,-47.98),4.43,.27,.58,gold,56,0,8)
      for(let i=0;i<2;i++)box(s*(1.19+i*1.76),-49.37,.4,.35,.25,3.47,0xe4c6a3,27)
    }
  }
  if(detail){
    b.wall(P(3.2,-49.31),P(-3.2,-49.31),.42,3.24,0xfadaab,29,6,3)
    b.wall(P(1,-49.45),P(-1,-49.45),.42,3.24,0xe9d6bc,31)
    box(0,-49.39,6.81,.95,0,.44,stone,54)
    for(const s of [-1,1]){
      box(1.3*s,-49.55,.29,.31,.45,2.83,red,50)
      for(const y of [.65,2.68,2.96])box(1.3*s,-49.55,.34,.36,y,.12,gold,32)
    }
    for(let i=-19;i<=19;i++){
      const x=i*.209,h=3.26+.04*Math.sin(2.32*i)
      b.wall(P(x-.106,-50.078),P(x+.106,-50.078),h,3.67,i%2?0xf4bc3b:0xc98e2c,50)
    }
    box(0,-50.1,8.25,.08,3.62,.093,0x7c241f)
    box(0,-50.1,8.27,.09,3.715,.081,0x235979)
    box(0,-47.25,7.46,4.78,3.29,.49,gold,56)
    box(0,-47.25,8.15,5.42,3.55,.23,0xb3692a,32)
    box(0,-50.07,.35,.21,2.76,1.36,gold,56)
    b.wall(P(-3,-45.986),P(3,-45.986),.38,3.23,0xdfaf8a,29,7,3)
    box(0,-46.03,6.6,.33,.12,.41,stone,54)
    for(const x of [-3,-1.42,1.42,3])box(x,-46,.27,.28,.49,2.89,0xe4c6a3,27)
    // Recessed shrine wheel. This oversized drum is fixed: the shared
    // turning shader assumes a single radius across a whole gallery.
    yield
    const wheel=P(0,-45.8)
    b.lathe(...wheel,[[.16,.08],[.18,.45],[.76,.53],[.76,.68],[.69,.73],[.69,2.44],[.77,2.49],[.77,2.64],[.16,2.76],[.16,3.3]],0x94422c,56,36,.9)
    for(let i=0;i<3;i++){
      const h=.77+i*.55
      b.lathe(...wheel,[[.705,h],[.705,h+.079],[.715,h+.288],[.705,h+.416]],0xf3d18b,28,32,.39)
    }
    for(const h of [.57,.75,1.26,1.81,2.35,2.54])b.lathe(...wheel,[[.7,h],[.79,h+.04],[.77,h+.088],[.7,h+.11]],gold,56,24)
    for(const s of [-1,1]){
      const u=s*2.19
      for(const a of [-.73,.73])box(u+a,-45.54,.1,.48,.08,.77,dark,56)
      box(u,-45.54,1.78,.69,.81,.12,0x63392b,56)
      for(let k=-3;k<=3;k++){
        const q=P(u+k*.235,-45.43+.05*Math.sin(k*7))
        b.lathe(...q,[[.086,.93],[.025,.98],[.023,1.08],[.085,1.13],[.098,1.18],[0,1.18]],gold,56,9,.56)
        b.drum(...q,1.18,.03,.098+.034*Math.sin(k*4),0xffb643,89,0,6)
      }
      const p=P(s*2.24,-49.78)
      for(const [y,r,h,t,c] of [[0,.29,.29,.31,stone],[.29,.23,.76,.17,gold],[1.05,.34,.14,.27,gold],[1.19,.26,.59,.26,bronze],[1.78,.39,.32,.068,gold],[2.1,.082,.22,.02,gold]])
        b.drum(...p,y,r,h,c,56,t,8)
      box(6.6*s,-47.98,.9,1.41,0,.41,stone,54)
      box(6.6*s,-47.98,.86,1.32,2.64,.18,white,51)
    }
    for(let i=-11;i<=11;i++){
      const p=P(i*.334,-50.02)
      b.drum(...p,3.36,.057,.23,gold,56,.025,5)
    }
  }
  if(detail){
    yield
    for(const s of [-1,1]){
      const p=P(s*3.99,-42.45)
      box(s*3.99,-42.45,1.53,2.59,.08,.26,stone,54)
      box(s*3.99,-42.45,1.43,2.46,.34,.16,white,51)
      statue(b,'rider',p,.5,angle+Math.PI,.94,white,51,0)
      yield
    }
    for(const [u,v] of seats){
      for(const t of [-1,1])box(u+t*.86,v,.19,.49,.1,.38,stone,53)
      for(let j=-1;j<=1;j++)box(u,v+j*.18,2.32,.165,.48,.092,0xbb8063,30)
    }
  }
  if(detail)yield
  const span=(x,w,d,y,h,c,id=50)=>b.box(...gate(x,0),w,d,y,h,c,gateAngle,id,id)
  const blue=0x214361,claret=0x6b3031
  for(const s of [-1,1]){
    const x=3.18*s
    span(x,1.14,1.78,0,6.27,claret)
    if(detail){
      span(x,1.29,1.94,.025,.49,stone,54)
      span(x,1.21,1.86,.49,.23,blue,32)
      for(const t of [-1,1]){
        b.wall(gate(x-.56,.92*t),gate(x+.56,.92*t),.72,6.28,blue,50,1,3)
        for(const a of [-1,1])b.wall(gate(x+a*.53-.053,.95*t),gate(x+a*.53+.053,.95*t),.72,6.28,gold,56,1,7)
        for(let i=0;i<5;i++)rosette(b,gate,x,.98*t,1.19+i*1.06,.364,i%2?0x47ad9d:0xf8d57c,i%2?50:32)
      }
      for(const y of [2.89,5.99,6.21])span(x,1.24,2,y,.088,gold,32)
    }
  }
  span(0,5.24,1.84,5.29,.98,claret)
  span(0,8.12,2.49,6.24,.39,blue)
  if(detail){
    arch(b,gate,0,1.01,5.22,2.96,2.43,1.95,blue)
    arch(b,gate,0,-.98,5.22,2.96,2.43,-1.9,blue)
    for(const s of [-1,1]){
      b.wall(gate(-2.59,1.04*s),gate(2.59,1.04*s),5.64,6.13,0xe5b46c,28,9)
      for(const x of [-1.99,-1.39,1.39,1.99])rosette(b,gate,x,1.075*s,5.25,.226,0x79a78b,50)
      b.lathe(...gate(s*3.11,0),[[.28,7.24],[.32,7.38],[.18,7.49],[.25,7.7],[0,8.02]],gold,56,24)
    }
    for(let i=-12;i<=12;i++)b.box(...gate(i*.33,1.22),.16,.51,6.19,.21,i%2?gold:0xe6c9a1,gateAngle,28,30)
    span(0,8.6,2.76,6.56,.17,gold,32)
  }
  roof(b,gate(0,0),gateAngle,9.31,3.46,6.88,1.14,detail)
}

// Find the principal shopfront on each irregular parcel, keeping the
// building polygon and its rear/party walls independent of the decoration.
export function shopfront(poly){
  let best=-Infinity,front
  const area=poly.reduce((sum,[x,z],i)=>{const [u,v]=poly[(i+1)%poly.length];return sum+x*v-u*z},0)
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],e=area<0?edge(p,q):edge(q,p)
    const [x,z]=e.f(e.w/2,0),r=Math.hypot(x-X,z-Z)
    const facing=((x-X)*Math.sin(e.a)-(z-Z)*Math.cos(e.a))/r
    const score=20*facing-r+Math.min(e.w,12)
    if(score>best){best=score;front={...e,index:i}}
  }
  return front
}
const paint=[0xeae4d7,0xd2ac82,0xe6d0b0,0xbe8c76,0xa7b9b6,0xe3d6bf]
const fabric=[0x9b4643,0xbd8c54,0x446b61,0x774041,0x445564]
// Boudha-specific signs 48–63. Keep each business and shop interior
// paired, even when the two sides of the approach have opposite winding.
const interiors=[13,11,16,19,16,12,14,13,23,13,11,17,13,16,19,13]
function shops(b,p,q,len,id,i,tint,approach,front,mapped){
  const bays=bayCount(len,true),w=len/bays
  const start=id===911869018?0:id===912276519?3:id===912276520?2:(id+5*i)%16
  for(let k=0;k<bays;k++){
    const a=mix(p,q,k/bays),d=mix(p,q,(k+1)/bays),slot=(start+k*5)%16
    if(slot%4===1)shopDoor(mix(a,d,.63),(q[1]-p[1])/len,(p[0]-q[0])/len,id+k,true)
    const y=3.28-Math.min(.86,w*.246)
    const tenant=mapped?.find(r=>r.i===i&&r.j===k)
    const name=tenant?.name??'',scroll=/thanka|thangka/i.test(name)||(!mapped&&slot===0)
    const tea=/cafe|restaurant|coffee/i.test(name)
    const tile=scroll?16:tea?11:tenant?counter(tenant,name):interiors[slot]
    const sign=front?Math.sign((q[0]-p[0])*Math.cos(front.a)+(q[1]-p[1])*Math.sin(front.a)):1
    const [l,r]=sign>0?[a,d]:[d,a]
    b.quad([[l,0],[r,0],[r,y],[l,y]],0xfff4e3,tile,1,.787,0,.213)
    if(front){
      const {f,a:az}=edge(l,r)
      // Brocade borders, painted mandala and the lower dowel of a scroll.
      if(scroll){
        for(const [v,h,H,c,wide] of [[.06,.52,2.31,red,.52],[.085,.82,2.21,0xf5ba50,.44],[.11,.87,2.16,0x244f65,.396]]){
          b.wall(f(.69*w-wide,v),f(.69*w+wide,v),h,H,c,50)
        }
        rosette(b,f,.69*w,.13,1.55,.34,0xf5be50)
        b.box(...f(.69*w,.1),1.19,.104,.48,.067,gold,az,56,56)
      }else if(tile===16){
        b.box(...f(w*.27,.127),1.29,.253,.65,.083,dark,az,30,30)
        for(let j=0;j<3;j++){
          const radius=.146+.023*j
          b.lathe(...f(w*.27+(j-1)*.404,.12),[[.08,.732],[radius,.82],[radius*.96,.91],[radius*.84,.91],[0,.81]],j===1?bronze:gold,56,10,.65)
        }
      }
      if(tea||scroll)b.box(...f(w*.5,.07),.46,.11,y-.19,.061,0xffd08d,az,89,89)
    }
    if(mapped)b.wall(a,d,y,3.28,tint,50)
    else b.quad([[l,y],[r,y],[r,3.28],[l,3.28]],0xfff9ed,79,.998,1,48.001+slot)
    if(approach)b.box(...a,.13,.14,0,3.32,tint,Math.atan2(q[1]-p[1],q[0]-p[0]),30)
  }
}
function* street(b,detail){
  for(const [index,{id,n,poly,ground,roof:indices}] of houses.entries()){
    if(detail&&(index<3||index%9===0))yield
    // The standalone game hydrates shop data after module evaluation.
    // Resolve bays here so the visible stock and the streamed signs agree.
    const mapped=tenants.get(shopBase+index)?.map(r=>({...r,name:title(r)}))
    const monastery=id===520755992||id===520756005,h=3.28+(n-1)*3.12,top=shopfront(poly)
    const {f,a,w}=top,tint=monastery?0xf5d79d:id===912276520?paint[1]:paint[id%6]
    const windows=monastery?4:id===911869018?67:id===912276519?69:id===912276520?66:[66,67,4,8,69,68,8][id%7]
    const approach=id===912276519||id===911869018||id===912276520
    const count=Math.max(1,Math.round(w/3.22)),color=fabric[id%5]
    for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length],repeat=Math.max(1,Math.round(edge(p,q).w/3.2))
      if(n===1||detail&&i===top.index)continue
      if(detail&&approach){
        const side=edge(p,q)
        const [x,z]=side.f(side.w/2,0)
        const frontage=(x-5205.77)*Math.sin(side.a)-(z+1632.75)*Math.cos(side.a)
        if(side.w>4&&frontage<0){
          bays(b,edge(q,p).f,side.w,n,windows,tint,color,false)
          continue
        }
      }
      b.wall(p,q,3.28,h,windows>=66?tint:0xeadfd1,windows,repeat,n-1)
    }
    b.flat(poly,h,0xd5c8b5,48,indices,3)
    if(ground!==poly)b.flat(poly,3.28,0xb8a38e,48,indices,3)
    for(let i=0;i<ground.length;i++){
      const p=ground[i],q=ground[(i+1)%ground.length],len=edge(p,q).w
      if(monastery&&detail&&id===520755992&&i===top.index){
        // INSIDES: two bays of the porch stand open to the hall (src/insides/boudha.js).
        for(const [l,r] of [[0,w/4],[w*.75,w]])b.wall(f(l,0),f(r,0),0,3.28,0xe8dfd4,31,1)
        b.wall(f(w/4,0),f(w*.75,0),2.72,3.28,0xc8923c,28,8)
      }else if(monastery)b.wall(p,q,0,3.28,0xe8dfd4,31,Math.max(1,Math.round(len/3.25)))
      else if(detail&&len>2.28&&(approach||i===top.index||ground!==poly)){
        shops(b,p,q,len,id,i,tint,approach,i===top.index&&poly===ground?top:null,mapped)
      }else if(len>2.28){
        // Rear shutters and side entrances have no street-facing fascia.
        b.quad([[p,0],[q,0],[q,3.28],[p,3.28]],tint,id%2?17:15,Math.max(1,Math.round(len/3.2)),.79,0,.21)
      }else b.wall(p,q,0,3.28,tint,50,len/3,1)
    }
    if(!detail&&!monastery)continue
    const strip=(d,y,t,c,id=50,r=1)=>b.wall(f(0,d),f(w,d),y,t,c,id,r)
    const span=(u,v,width,depth,y,height,c,id=50)=>b.box(...f(u,v),width,depth,y,height,c,a,id,id)
    if(monastery){
      span(w/2,.22,w+.57,1.31,3.3,.58,gold,56)
      span(w/2,.16,w+.88,1.46,h-.51,.83,red,50)
      span(w/2,.13,w+1,1.65,h+.32,.51,gold,56)
      roof(b,f(w/2,-3.7),a,w+.87,10.43,h+1,2.26,detail)
      if(detail){
        for(let j=0;j<=count;j++){
          span(j*w/count,.31,.47,.58,0,h-.51,red)
          span(j*w/count,.31,.72,.84,2.62,.67,0xe4c6a3,27)
          span(j*w/count,.31,.71,.79,h-1.15,.64,gold,56)
        }
        strip(.74,3.92,4.45,0x46695d)
        const m=w/2
        for(const [y,l,c,id] of [[3.16,.16,0x358d8c,50],[3.32,.32,0xf7d69a,28],[3.64,.18,red,50],[3.82,.12,gold,56],[4.43,.14,0x753e31,30],[h-.2,.47,0xffdda2,28],[h+.31,.18,0x218585,50]]){
          strip(1.02,y,y+l,c,id,Math.round(w/.54))
        }
        for(let j=0;j<8;j++)rosette(b,f,(j+.5)*w/8,1.05,4.16,.192,0xe5bb67)
        for(let j=0;j<count;j++){
          const x=(j+.5)*w/count
          b.wall(f(x-w/count*.5,.69),f(x+w/count*.5,.69),2.82,3.13,0xead9ae,28,6)
        }
        if(id===520755992){
          b.wall(f(m-3.11,.67),f(m+3.11,.67),4.48,h-.25,0x251819,31)
          for(const s of [-1,1]){
            span(m+s*3.15,.65,.39,.54,4.46,h-4.45,red,50)
            span(m+s*3.15,.66,.67,.65,h-1.09,.79,0xe9c49b,27)
          }
          arch(b,f,m,.98,5.91,7.81,1.03,.34,red)
          span(m,.52,6.63,1.47,4.44,.3,bronze,32)
          statue(b,'buddha',f(m,1.08),4.74,a,1.47,gold,56,1)
          rosette(b,f,m,1.23,8.49,.38,0xfac568)
        }
      }
    }else if(detail){
      if(id%4!==1&&poly===ground){
        const p=f(.09,1.14),q=f(w-.09,1.14),lift=mapped?1.06:.26
        b.quad([[p,2.91+lift],[q,2.91+lift],[f(w-.09,0),3.38+lift],[f(.09,0),3.38+lift]],color,50,count,.4)
        b.wall(p,q,2.68+lift,2.91+lift,color,50,count,.2)
        b.wall(f(.09,1.166),f(w-.09,1.166),2.7+lift,2.74+lift,0xe4cc93,50,count,.1)
      }
      const cafe=mapped?.some(t=>/cafe|restaurant|coffee/i.test(t.name))
      if(n>1&&(cafe||id%3!==1)){
        span(w/2,.06,w,.62,h-.12,.24,stone,54)
        strip(.17,h+.12,h+.92,0xc6ae97,29,count*3)
        span(w/2,.17,w,.19,h+.92,.12,dark)
        if(cafe||id%2===0){
          for(const x of [.3,w-.3])for(const d of [0,-2.2])span(x,d,.12,.12,h,2.62,dark)
          span(w/2,-1.1,w+.28,2.97,h+2.61,.2,color,57)
          if(cafe){
            for(let i=0;i<=count;i++)span(w*i/count,.16,.11,.13,h,.97,dark,30)
            for(let i=0;i<count;i++)span((i+.5)*w/count,-.48,.22,.22,h+2.31,.3,0xffcf7c,89)
            span(w/2,.41,w+.23,.15,h+2.4,.24,red,28)
          }
        }
      }
    }
    if(!detail)continue
    bays(b,f,w,n,windows,tint,color,monastery)
  }
}
function bays(b,f,w,n,windows,tint,color,monastery){
  const count=Math.max(1,Math.round(w/3.22))
  const strip=(d,y,t,c,id,r)=>b.wall(f(0,d),f(w,d),y,t,c,id,r,(t-y)/3)
  // Leave actual openings in the plaster. Each traditional casement
  // sits 23 cm back, behind a timber-lined reveal and a painted lintel.
  for(let k=1;k<n;k++){
    const y=3.28+k*3.12,lo=y-2.49,hi=y-.63
    strip(0,y-3.12,lo,tint,50,count)
    strip(0,hi,y,tint,50,count)
    strip(.045,hi,hi+.19,monastery?gold:color,monastery?56:50,count)
    strip(.068,hi+.19,hi+.25,0xd9b677,50,count)
    const pitch=w/count,margin=pitch*(monastery?.086:.14)
    for(let j=0;j<=count;j++){
      const left=Math.max(0,j*pitch-margin),right=Math.min(w,j*pitch+margin)
      b.wall(f(left,0),f(right,0),lo,hi,tint,50,(right-left)/3,.62)
      if(j===count)break
      const x=right,r=(j+1)*pitch-margin
      for(const u of [x,r])b.wall(f(u,-.23),f(u,0),lo,hi,dark,30,.22,1)
      for(const t of [lo,hi])b.flat([f(x,-.23),f(r,-.23),f(r,0),f(x,0)],t,dark,30)
      const back=(u,t)=>[f(u,-.23),t]
      const panel=[back(x,lo),back(r,lo),back(r,hi),back(x,hi)]
      if(windows>=66)b.quad(panel,0xfff4e4,windows+8,1,1,j+3*k)
      else b.quad(panel,0xe6d5bb,windows,.79,.57,.105,.225)
    }
  }
}

// Plant the small beds between the arms and the enclosure. The kora
// itself and the landing behind Ajima stay open.
const trees=[]
for(const s of [-1,1]){
  for(const t of [-1,1]){
    for(const [u,v,kind,k] of [[11,43.7,'bottlebrush',.82],[16.3,42.8,'shrub',1.15],[13.8,43.2,'rose',1],[43.1,9.6,'shrub',1.08],[43,7.8,'marigold',1.16],[42.7,12.4,'shrub',.92]]){
      trees.push([...P(s*u,t*v),kind,k,.12])
    }
  }
}
export const boudhanath={
  name:'Boudhanath',ne:'बौद्धनाथ',at:[X,Z],radius:102,far:900,
  ids:[56688296,56688295,...houses.map(h=>h.id)],solids,floor,trees,
  stops:[[5205.1,-1630.1,'Main gate'],[5232,-1769,'Ajima shrine'],[5172,-1711,'Western kora']],
  draw:withStatues(function* (b,d){
    yield* circuit(b,d)
    yield
    mandala(b,d)
    yield
    yield* bowl(b,d)
    yield
    if(d)toranas(b)
    yield* crown(b,d)
    yield
    yield* lungta(b,d)
    yield
    yield* entries(b,d)
    yield* street(b,d)
  },90000)
}
boudhanath.visitors=visitors
boudhanath.sections=[{name:'Boudhanath',at:boudhanath.at,radius:102,far:900,draw:boudhanath.draw},
  ...ringSections({houses,shopfront})]
