import {portal} from './pashupatinath-portal.js'
import {inscription} from './pashupatinath-signs.js'
import {gorakhnath,gorakhSolids} from './pashupatinath-gorakhnath.js'
import {bell,festoon,linga,torana} from './pashupatinath-craft.js'
import {statue as carve,withStatues} from '../statues.js'
// Pashupati, Deopatan. Local u runs along the axis of Nandi and the sanctum,
// v downstream. Survey, height and photo references in research/landmarks/pashupatinath.
const A=Math.atan2(.6,.8)
const P=(u,v)=>[3912+.8*u-.6*v,-495+.6*u+.8*v]
const mix=(a,b,t)=>a+(b-a)*t
function frame(u,v,a=0){
  const c=Math.cos(a),s=Math.sin(a)
  return (x,z)=>P(u+c*x-s*z,v+s*x+c*z)
}
const rect=(f,w,d)=>[f(-w/2,-d/2),f(w/2,-d/2),f(w/2,d/2),f(-w/2,d/2)]
const white=0xffffff,stone=0xb9c3cc,shade=0x969ca2,gold=0xe8b040,brass=0xc08a50
const wood=0xd8b8a7,red=0x9a4940,cream=0xf4ead4
const deck=1.76,step=.176,court=4.4,apron=court-3*step
// The eastern retaining wall still carries fifteen risers. To the west,
// three facets rise from the square and its two side paths. The perimeter
// is just above the street mesh and clear of the adjacent shops.
const forecourt=(u,v)=>.065+(apron-.065)*Math.min(1,(u+79)/34,(v+23)/16,(17-v)/7.5)
const threshold=-43.1
const west=[[-60.3,32.6],[-49.84,36.73],[-24.02,36.75],[-10.82,38.21],[19.53,37],[34.84,37.42],[47.59,40.54],[66.8,40.87],[143.69,72.09]]
const east=[[-74.78,41.49],[-27.77,51.37],[19.45,54.41],[67.5,59.74],[83.33,67.29],[97.92,74.14],[114.17,81.84]]
function edge(bank,v){
  let i=1
  while(i<bank.length-1&&bank[i][0]<v)i++
  const [a,x]=bank[i-1],[b,y]=bank[i]
  return mix(x,y,(v-a)/(b-a))
}
const foot=v=>67+.2*(v-27)
// Keep a continuous promenade behind the ghats. The steps project
// riverwards from it, leaving the crossing paths level with the bridge ends.
const terraces=[ // bank, v limits, inland boundary, tread, projection
  [west,-55,47,v=>24,.34,3.5],
  [west,56,99,v=>edge(west,v)-5.06,.33,1],
  [east,-60,96,v=>Math.max(foot(v),edge(east,v)+6),.34,3.45]
]
const bridges=[[37,26.72,54.7,-.046,2.05],[40.54,50.98,58,-.23,1.82]]
const platforms=[60,66,72,78,84,90,96].map(v=>[edge(west,v)-1.1,v])
const climbV=t=>26.52-.15*t
const pyres=[0,2,3,5,6]
const aarti=[-15.9,-9.1,-2.1].map(v=>[edge(east,v)+1.83,v])
const row=v=>64.35+.199*v
const seats=[-37,-30.2,-18.2,3.6,7.8].map(v=>[row(v)-4.82,v])
const stairV=t=>27-.18*t
// Mrigasthali rises to a saddle, then descends to the eastern approach.
// The north and south shoulders taper back to the surrounding streets.
const ridge=t=>t<=27.2?deck+t*9.68/27.2:t<=40.8?11.44:11.44*(63-t)/22.2
const hillT=[0,6.8,13.6,20.4,27.2,34,40.8,63],hillV=[-60,-38,44,60]
function grade(t,v){
  const i=hillT.findIndex(x=>x>t)-1,a=hillT[i],b=hillT[i+1]
  const k=(t-a)/(b-a),m=v< -38?(v+60)/22:v>44?(60-v)/16:1
  // Same diagonal as the two triangles in each strip.
  return v>44?ridge(a)*m+(ridge(b)-ridge(a))*Math.max(0,k+m-1):
    ridge(a)*m+(ridge(b)-ridge(a))*Math.min(k,m)
}
const arch=t=>4*t*(1-t)
const level=t=>deck+1.08*arch(t)
const solids=[...gorakhSolids]
function block(u,v,w,d,a=0){solids.push(rect(frame(u,v,a),w,d))}
for(const i of pyres)block(...platforms[i],1.56,2.12,i*.19)
for(const p of aarti)block(...p,1.45,2.42,-.07)
for(const p of seats)block(...p,1.08,2.24,-.196)
// Two mapped paths end at the west portal. Recess the wall inside the
// north bay to leave the last tread of way 185567049 clear of the jamb.
block(-6,-1,60,50)
block(-36.75,11.38,1.5,25.24)
block(-36.75,-15.37,1.5,21.26)
block(-41.38,-2.44,.53,1.88)
block(-41.38,5.7,.53,3)
block(-37.75,1.5,.5,4.5)
for(const s of [-1,1])block(-38.6,s<0?-.98:4.16,5.1,.57)
block(-38.6,-4.89,4.8,.38)
block(-39.5,-15.5,3,21)
block(-39.5,14.5,3,19)
for(const [u,v,end,k,w] of bridges)for(const s of [-1,1]){
  const z=v+s*(w-.1)
  solids.push([P(u,z-.1),P(end,z+k*(end-u)-.1),P(end,z+k*(end-u)+.1),P(u,z+.1)])
}
// The shared walker placer tests solids, but excludes the OSM water
// polygon. Clip the open channel against each parapet, keeping the
// bridge decks and the upper five ghat steps available to pedestrians.
function dryBanks(){
  const cuts=[-60,-55,...east.map(([v])=>v),...west.map(([v])=>v),47,56,96,99]
    .filter(v=>v>=-60&&v<=99).sort((a,b)=>a-b)
  function clip(poly,[x,z,,k,w],side){
    const distance=([u,v])=>side*(v-z-k*(u-x))-w+.1
    const out=[]
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],p=distance(a),q=distance(b)
      if(p>=0)out.push(a)
      if(p*q<0)out.push([mix(a[0],b[0],p/(p-q)),mix(a[1],b[1],p/(p-q))])
    }
    return out
  }
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i],l=a>=-55&&b<=47?1.8:a>=56?.34:0,r=b<=96?1.75:0
    const bank=v=>[[edge(west,v)+l,v],[edge(east,v)-r,v]]
    const strip=[...bank(a),...bank(b).reverse()]
    for(const part of [clip(strip,bridges[0],-1),clip(clip(strip,bridges[0],1),bridges[1],-1),clip(strip,bridges[1],1)])
      if(part.length>=3)solids.push(part.map(([u,v])=>P(u,v)))
  }
}
dryBanks()
// Two raised stone promenades in front of the Pandra Shivalaya. The
// front lip is also the perch used by the resident macaques.
const ledge=deck+18*step
const benchCut=[[-5.85,-3.98,9],[-3.98,3.23,18]]
const flights=[-44.21,-23.415,-2.625,11.235]
function promenade(d,v){
  if(v< -57||v>24.3||d< -5.85||d>3.23)return null
  if(v>=18){
    if(d< -4.9||d> -2.75)return null
    return deck+step*Math.ceil((24.3-v)/.35)
  }
  if(v>=17&&d>=-4.9)return ledge
  for(const a of flights)if(Math.abs(v-a)<.97&&d< -1.35)
    return deck+step*Math.min(18,1+Math.floor((d+5.85)*4))
  return d< -3.98?deck+9*step:ledge
}
const shrines=[]
for(let i=0;i<11;i++){
  const v=14.7-6.93*i,u=64.35+.199*v
  shrines.push([u,v,ledge,-.196,4.36])
  block(u,v,4.4,4.4,-.196)
}
for(let i=0;i<6;i++){
  const t=i*6.8+4.4,v=stairV(t)-4.95,u=foot(v)+t
  shrines.push([u,v,ridge(Math.min(40.8,t+2.55)),-.196,5.12])
  block(u,v,5.18,5.18,-.196)
}
const houses=[ // u,v,width,depth,rotation,base,storeys,facade
  [-18,-21.45,33,8.6,0,court,2,2],[-15,19.65,26,7.6,-.05,court,2,0],
  [-37,-15,20.6,7,Math.PI/2,court,2,2],[-37,15.5,15.8,7.5,Math.PI/2,court,2,2],
  [20,-17.55,14.9,7,Math.PI/2,court,2,2],[27.45,-26,20,6.7,Math.PI/2,deck,3,2],
  [27,17.85,11.7,5.8,Math.PI/2,deck,3,0],[26.9,37.3,14.2,5.2,Math.PI/2,deck,2,0],
  [63.65,34.15,8.7,5.1,1.37,deck,1,0]
]
for(const [u,v,w,d,a,y] of houses)if(y===deck)block(u,v,w,d,a)
for(const v of [-.95,3.35,7.65])block(26.15,v,3.62,3.62)
// Surveyed forks of the path to the eastern saddle, in (t,v).
const paths=[
  [[.2,26.52],[24.71,22.8],[38.44,24.42],[47.85,27.66],[63,25.31]],
  [[0,42.76],[37.55,30.51],[47.85,27.66]],
  [[23.88,.59],[63,-5.54]]
]
// A narrow stone flight climbs beside the upper fork, parallel to
// the grade. Stations follow the two bends of the ramp.
const tread=22.2/66,riser=11.44/66
function flightV(t){
  return (t<47.85?mix(24.42,27.66,(t-38.44)/9.41):mix(27.66,25.31,(t-47.85)/15.15))-3.35
}
const landings=[[45,34],[56,17]].map(([t,v])=>[t,v,ridge(t-1.5)+.08])
function onPath(t,v){
  if(t>60&&v> -8&&v<28)return true // east connector just beyond the toe
  return paths.some(path=>path.some(([b,w],i)=>{
    if(!i)return false
    const [a,z]=path[i-1]
    return t>=a-3&&t<=b+3&&Math.abs(v-mix(z,w,(t-a)/(b-a)))<3.2
  }))||Math.abs(t-23.88-.032*(v-.59))<2.6&&v<3
}
const trees=[]
const stalls=[[-59.25,-5.54,0],[-62.6,-5.42,0],[-66,-5.47,0],[-60.1,8.32,Math.PI]]
for(const [u,v,a] of stalls){
  block(u,v,3.01,1.56,a)
  for(let j=-2;j<=2;j++)if(v>0||u===-59.25)
    trees.push([...frame(u,v,a)(j*.48,.48),'marigold',.94+.13*Math.cos(j+u),forecourt(u,v)+.88])
}
for(const [u,v] of [[-68,9],[-73,-7],[-59,-10],[-30,36],[12,34],[25,67],[31,79],[38,92],[68.9,65],[72,75],[82,85],[85,91],[69,-36],[62,-48]]){
  trees.push([...P(u,v),'pipal',1+.11*Math.cos(u),floor(...P(u,v))??0]);block(u,v,.57,.57)
}
function plant(u,v,kind,scale){
  const t=u-foot(v)
  // Preserve the view from the upper fork between mature trees.
  if(t>0&&t<43&&Math.abs(v)<7&&kind!=='shrub')return
  if(t>=0&&v<22&&t<7.6||onPath(t,v)||t>=39&&Math.abs(v-flightV(t))<3.7||
    landings.some(([a,b])=>Math.abs(t-a)<3&&Math.abs(v-b)<3.5))return
  const p=P(u,v)
  trees.push([...p,kind,scale,floor(...p)])
  if(kind!=='shrub')block(u,v,.5,.5)
}
for(let i=0;i<48;i++){
  const t=4+i%6*6.8+1.4*Math.sin(i*8)
  // Keep the first terrace clear behind the row of white shikharas.
  if(i<36&&t<6.8)continue
  const v=i>=36?stairV(t)+8.8+Math.floor((i-36)/6)*7+Math.sin(i*4):
    -54+Math.floor(i/6)*11.7+3*Math.sin(i*4)
  plant(foot(v)+t,v,['pipal','silkoak','camphor','silkoak','camphor'][i%5],.98+.16*Math.cos(i*7))
  plant(foot(v)+t-1.7,Math.min(43.4,v+2.26),'shrub',1+.2*Math.sin(i*6))
}
// Broken bands of mature trees and understory on the east-facing slope.
for(let i=0;i<78;i++){
  const t=39+i%5*5.35+1.45*Math.sin(37*i),v=-34+Math.floor(i/5)*5.65+2.5*Math.cos(19*i)
  if(i%3!==1)plant(foot(v)+t,v,['pipal','pine','camphor','silkoak'][i%4],.92+.13*Math.sin(17*i))
  for(const s of [-1,1]){
    const z=v+s*1.48
    plant(foot(z)+t-s,z,'shrub',.9+.21*Math.cos(i*3+s))
  }
}
for(const [t,v,kind] of [[40,35,'camphor'],[43,18,'pipal'],[47,32,'shrub'],[48,33,'shrub'],[48.7,31.7,'shrub'],[42,33,'shrub'],[40,20,'shrub'],[44,19,'shrub'],[53,32,'silkoak']])
  plant(foot(v)+t,v,kind,1)
for(const [u,v] of [[-32,-10],[-29,11],[12,-13],[-10,-13],[-28,-16],[12,20]])plant(u,v,v>0?'camphor':'pipal',.91+.08*Math.sin(u))
function floor(x,z){
  const u=.8*(x-3912)+.6*(z+495),v=.8*(z+495)-.6*(x-3912)
  if(u>=-41&&u<=24&&v>=-26&&v<=24)return court
  if(u>=-79&&u< -41&&v>=-23&&v<=17){
    if(u>=threshold&&v>=-5&&v<=8)return apron+step*Math.min(3,1+Math.floor((u-threshold)/.5))
    return forecourt(u,v)
  }
  if(u>24&&u<34&&v>=-9&&v<=-3.5)return deck+step*Math.min(15,Math.ceil((34-u)*1.5))
  if(v>47&&v<=50.6&&u>=27&&u<=32)return step*Math.ceil((50.6-v)/.36)
  if(u>=20.48&&u<24&&v>=25&&v<=28.8)return step*(1+Math.floor((u-20.48)/.352))
  if(v>=47&&v<56&&u>=32&&u<=40.54)return step*Math.min(10,1+Math.floor((u-32)/.4))
  for(const [a,b,end,k,w] of bridges)
    if(u>=a&&u<=end&&Math.abs(v-b-k*(u-a))<=w)return level((u-a)/(end-a))
  const t=u-foot(v)
  const walk=promenade(u-row(v),v)
  if(walk!==null)return walk
  if(t>=0&&t<27.2&&Math.abs(v-climbV(t))<1.63)return deck+.04+(1+Math.floor(t/.425))*(9.68/64)
  if(t>=40.8&&t<63&&Math.abs(v-flightV(t))<=1)return Math.ceil((63-t)/tread)*riser+.025
  for(const [a,b,h] of landings)if(Math.abs(t-a)<=1.5&&Math.abs(v-b)<=2)return h
  if(t>=0&&t<63&&v>=-60&&v<=60)return grade(t,v)
  if(v>=-59&&v< -55&&u>=25&&u<=32)return step*(1+Math.floor((v+59)/.4))
  if(v>=99&&v<103&&u>=49.1&&u<=50.76)return step*Math.ceil((103-v)/.4)
  if(v>=96&&v<100&&u>=72&&u<=85)return step*Math.ceil((100-v)/.4)
  // Batch.drum is a regular 20-gon in world space. Use its apothem so
  // the floor stops precisely at the edge above the lower waterside steps.
  if(v>=58&&v<=98)for(const [a,b] of platforms){
    const d=(u-a)**2+(v-b)**2
    if(d>1.88**2)continue
    const angle=Math.atan2(v-b,u-a)+A,sector=Math.PI/10
    const distance=Math.sqrt(d)*Math.cos(angle-(Math.floor(angle/sector)+.5)*sector)
    if(distance<=1.88*Math.cos(sector/2))return deck+(distance<=1.52*Math.cos(sector/2) ? .25 : .21)
  }
  for(const [bank,start,end,back,tread,project] of terraces){
    if(v<start||v>end)continue
    const s=bank===west?-1:1,d=s*(u-edge(bank,v))+project
    if(d>=0&&s*(back(v)-u)>=0)return step*Math.min(10,1+Math.floor(d/tread))
  }
  if(v>=47&&v<=56&&u<=edge(west,v)&&u>=edge(west,v)-.42)return .19
  return null
}

function* draw(batch,detail){
  const box=(u,v,w,d,y,h,c,id=c===gold||c===brass?56:50,top=id,k=1,a=0)=>batch.box(...P(u,v),w,d,y,h,c,A+a,id,top,k)
  const drum=(u,v,y,r,h,c,id=c===gold||c===brass?56:50,rt=r,n=8)=>batch.drum(...P(u,v),y,r,h,c,id,rt,n)
  function wall(p,q,y,h,c,id=53){
    batch.wall(p,q,y,h,c,id,Math.hypot(p[0]-q[0],p[1]-q[1])/2,(h-y)/2)
  }
  function slab(r,y,h,c,id=54,side=stone,sid=53){
    for(let i=0;i<4;i++)wall(r[i],r[(i+1)%4],y,h,side,sid)
    batch.flat(r,h,c,id,undefined,id===62?3:id===46?2.5:2)
  }
  yield* gorakhnath(batch,detail)
  yield
  // One surveyed cross-section at each change of either shoreline.
  const cuts=[-60,...[...east,...west].map(p=>p[0]).filter(v=>v>-60&&v<99),99].sort((a,b)=>a-b)
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i],L=v=>P(edge(west,v),v),R=v=>P(edge(east,v),v)
    batch.flat([L(a),R(a),R(b),L(b)],.06,0xb3d5c9,44,undefined,4)
  }
  for(const [bank,start,end,back,tread,project] of terraces){
    const s=bank===west?-1:1,stops=[start,...bank.map(p=>p[0]).filter(v=>v>start&&v<end),end]
    for(let j=1;j<stops.length;j++){
      const a=stops[j-1],b=stops[j],at=(v,i)=>P(i===10?back(v):edge(bank,v)+s*(tread*i-project),v)
      for(let i=detail?0:9;i<10;i++){
        const n=detail?i:0,h=(i+1)*step,p=at(a,n),q=at(b,n),r=at(b,i+1),t=at(a,i+1)
        wall(p,q,n*step,h,i<3?0x867f72:shade)
        batch.flat([p,q,r,t],h,i<2?0x6b7277:i<5?0x8e999d:i===9?stone:0xa5b1b9,54,undefined,2)
        if(j===1)wall(p,t,0,h,stone)
        if(j===stops.length-1)wall(q,r,0,h,stone)
        if(i===9)wall(t,r,0,h,stone)
      }
    }
  }
  yield
  // Brass lamps on the upper tread. Keep them clear of the two crossings.
  for(const bank of [west,east])for(let v=-44;v<47;v+=5.4){
    if(Math.abs(v-27)<3)continue
    const p=P(edge(bank,v)+(bank===west?-.46:.46),v)
    if(detail)batch.lathe(...p,[[.17,deck],[.13,deck+.06],[.054,deck+.26],[.15,deck+.36],[0,deck+.4]],brass,56,12)
    else batch.drum(...p,deck,.17,.39,brass,56,.09,4)
    batch.drum(...p,deck+.39,.071,.15,0xffcf86,bank===west?89:89.1,.035,5)
  }
  // Cap the narrow downstream retaining wall beside the pilgrim path.
  if(detail){
    const at=v=>P(edge(west,v)-5.06,v)
    for(const [a,b] of [[56,66.8],[66.8,99]]){
      batch.beam(at(a),at(b),deck+.08,deck+.08,.24,0xd4cab9,54)
      for(let v=a+.3;v<b;v+=4.5){
        batch.box(...at(v),.36,.52,0,deck,shade,A,53,54)
        batch.box(...at(v),.48,.67,deck-.17,.25,stone,A,54,54)
      }
    }
  }
  // Stone edging along the low gap at the service-road crossing.
  for(const [a,b] of [[47,47.59],[47.59,56]]){
    const w=v=>edge(west,v)
    slab([P(w(a)-.42,a),P(w(a),a),P(w(b),b),P(w(b)-.42,b)],0,.19,stone)
  }
  for(const [u,v] of platforms){
    drum(u,v,0,1.64,deck-.12,shade,53,1.76,detail?20:6)
    if(detail){
      drum(u,v,deck-.12,1.88,.33,stone,53,1.88,20)
      drum(u,v,deck+.21,1.52,.04,0x756e65,54,1.52,20)
    }
  }
  yield
  if(detail){
    // Unoccupied wood stacks. Alternate the bearing of each course,
    // catching the end grain separately on the sawn tips.
    for(const i of pyres){
      const [u,v]=platforms[i],f=frame(u,v,.19*i)
      for(let j=0;j<5+i%3;j++){
        const y=deck+.43+.167*j
        for(let k=-2;k<=2;k++){
          const dir=j%2,r=.19*k,a=.97+.12*Math.sin(9*k+j+i),d=.61+.06*Math.cos(k*j+3*i)
          const p=dir?f(-d,r*1.43):f(r,-a),q=dir?f(d,r*1.43):f(r,a)
          const w=.181+.017*Math.sin(13*k+10*j),c=(i===2||i===5)&&j>3?0x6b584f:k%3?0xbb8558:0xe4b581
          batch.beam(p,q,y,y+.028,w,c,30)
          const a0=A+.19*i+(dir?Math.PI/2:0),dx=.5*w*Math.cos(a0),dz=.5*w*Math.sin(a0)
          for(const [x,z] of [p,q])batch.wall([x-dx,z-dz],[x+dx,z+dz],y-w+.02,y+.01,0xc48b58,49)
        }
      }
      // Fine, interrupted grey threads diverge above the smouldering logs.
      if(i===2||i===5)for(let k=0;k<6;k++)for(let j=0;j<18-k;j++){
        const at=t=>[f(.08*k+.27*Math.sin(t*.54+k)+.12*t,.28*Math.cos(t*.78+k)+.03*t),deck+1.36+.31*t]
        const [p,h]=at(j),[q,t]=at(j+.88)
        const w=.022*(1-j/23)
        batch.quad([[p,h],[q,t],[[q[0]+w,q[1]+w],t],[[p[0]+w,p[1]+w],h]],j>9?0xe4e0d8:0xafaca8,50)
      }
    }
    for(const [u,v] of seats){
      const h=deck+9*step
      box(u,v,1.08,2.24,h,.41,stone,53,54,1,-.196)
      box(u,v,.98,1.63,h+.41,.045,v>0?0x893627:0xbe5933,50,50,1,-.196)
      drum(u,v+.73,h+.46,.1,.17,brass,56,.15,12)
      drum(u,v+.73,h+.63,.15,.07,gold,56,.09,12)
    }
    yield
    for(const [u,v] of aarti){
      box(u,v,1.45,2.42,deck,.47,0xad4a30,37,54,1,-.07)
      box(u,v,1.53,2.46,deck+.47,.12,0xb63226,50,50,1,-.07)
      for(const s of [-1,1]){
        const p=P(u-.38,v+s*.87)
        batch.lathe(...p,[[.22,2.35],[.22,2.41],[.08,2.48],[.035,2.94],[.09,3],[.27,3.13],[.27,3.16],[0,3.16]],brass,56,24)
        for(let k=0;k<8;k++)batch.drum(p[0]+.22*Math.cos(k*.785),p[1]+.22*Math.sin(k*.785),3.16,.049,.16+.03*Math.cos(k),0xffbb53,89.1,0,6)
      }
      batch.lathe(...P(u,v),[[.26,2.35],[.12,2.46],[.23,2.52],[.24,2.66],[.13,2.75],[.17,2.78],[0,2.79]],gold,56,24)
    }
    for(let j=0;j<85;j++){
      const v=-47+j*1.08,bank=j%3?west:east,i=j%7+1
      const f=frame(edge(bank,v)+(bank===west?1:-1)*((bank===west?3.5:3.45)-.34*i-.15),v,bank===west?0:-.08)
      batch.flat(rect(f,.235,.61),step*(i+1)+.016,j%4?0x899080:0x665c50,54,undefined,2)
    }
  }
  yield
  function bridge(u,v,end,k,w){
    const N=detail?16:6,at=(t,d)=>P(mix(u,end,t),v+k*(end-u)*t+d)
    wall(at(0,-w),at(0,w),0,deck,stone)
    wall(at(1,-w),at(1,w),0,deck,stone)
    for(let i=0;i<N;i++){
      const a=i/N,b=(i+1)/N,l=level(a),h=level(b),low=t=>.09+2.18*Math.sqrt(arch(t))
      batch.quad([[at(a,-w),l],[at(b,-w),h],[at(b,w),h],[at(a,w),l]],stone,54,(end-u)/N/2,w)
      batch.quad([[at(a,-w),low(a)],[at(b,-w),low(b)],[at(b,w),low(b)],[at(a,w),low(a)]],shade,53,1,2)
      for(const s of [-1,1]){
        const p=at(a,s*w),q=at(b,s*w)
        batch.quad([[p,low(a)],[q,low(b)],[q,h],[p,l]],stone,53,1,.6)
        if(detail){
          const x=at(a,s*(w-.12)),z=at(b,s*(w-.12))
          batch.beam(x,z,l+.78,h+.78,.29,0xbbb3a3,53)
          batch.beam(x,z,l+.56,h+.56,.28,0xaba291,53)
          batch.beam(x,z,l+.31,h+.31,.29,shade,53)
          batch.beam(x,z,l+.92,h+.92,.34,0xb95242,50)
          batch.beam(x,z,l+1.01,h+1.01,.39,cream,54)
          if(i%4===0||i===N-1){
            const t=i===N-1?1:a
            batch.box(...at(t,s*(w-.12)),.46,.45,level(t),1.09,0xb75343,A,37,53)
            batch.box(...at(t,s*(w-.12)),.56,.52,level(t)+1.09,.17,cream,A,54,54,.76)
          }
        }
      }
    }
  }
  for(const b of bridges)bridge(...b)
  yield
  function stairs(n,f,y,h){
    if(!detail){
      const top=y+n*step
      batch.quad([[f(0,-1),y],[f(0,1),y],[f(n,1),top],[f(n,-1),top]],stone,54,2,n/5)
      for(const s of [-1,1])batch.quad([[f(0,s),h],[f(n,s),h],[f(n,s),top],[f(0,s),y]],shade,53,n/5,2)
      wall(f(n,-1),f(n,1),h,top,stone)
      return
    }
    for(let i=0;i<n;i++){
      const j=i+1,p=f(i,-1),q=f(i,1),r=f(j,1),t=f(j,-1),top=y+j*step
      batch.flat([p,q,r,t],top,stone,54,undefined,2)
      wall(p,q,y+i*step,top,shade)
      batch.beam(p,q,top+.006,top+.006,.084,0xc5c6bd,53)
      wall(p,t,h,top,stone)
      wall(q,r,h,top,stone)
      if(j===n)wall(t,r,h,top,stone)
    }
  }
  stairs(10,(i,s)=>P(29.5+2.5*s,50.6-.36*i),0,0)
  stairs(10,(i,s)=>P(20.48+.352*i,26.9+1.9*s),0,0)
  stairs(10,(i,s)=>P(32+.4*i,51.5+4.5*s),0,0)
  slab([P(36,47),P(40.54,47),P(40.54,56),P(36,56)],0,deck,stone)
  stairs(10,(i,s)=>P(28.5+3.5*s,-59+.4*i),0,0)
  stairs(10,(i,s)=>P(49.93+.83*s,103-.4*i),0,0)
  stairs(10,(i,s)=>P(78.5+6.5*s,100-.4*i),0,0)
  // Paving follows the same three intersecting planes as floor().
  const pave=(uv,c,id,w,d)=>batch.quad(uv.map(([u,v])=>[P(u,v),forecourt(u,v)]),c,id,w,d)
  pave([[-79,-23],[-45,-7],[-45,9.5],[-79,17]],0xdccbbc,54,16,13)
  pave([[-79,-23],[-41,-23],[-41,-7],[-45,-7]],0xc6bdb1,36,15,8)
  pave([[-45,9.5],[-41,9.5],[-41,17],[-79,17]],0xc6bdb1,36,13,4)
  pave([[-45,-7],[-41,-7],[-41,9.5],[-45,9.5]],stone,54,2,8)
  stairs(3,(i,s)=>P(threshold+.5*i,1.5+6.5*s),apron,apron)
  slab([P(-41.6,-5),P(-41,-5),P(-41,8),P(-41.6,8)],apron,court,stone)
  stairs(15,(i,s)=>P(34-i/1.5,-6.25+2.75*s),deck,deck)
  const enclosure=[P(-41,-26),P(24,-26),P(24,24),P(-41,24)]
  for(let i=0;i<4;i++)wall(enclosure[i],enclosure[(i+1)%4],0,court,cream,51)
  for(const [a,b,id] of [[-26,-3,36],[-3,4.8,54],[4.8,24,36]])
    batch.flat([P(-41,a),P(24,a),P(24,b),P(-41,b)],court,stone,id,undefined,2)

  if(detail){
    for(const [a,b] of [[-26,-5],[8,24]]){
      const f=v=>P(-41.06,v)
      wall(f(a),f(b),0,court,0xfff9ec,51)
      for(const h of [.36,court-.08])batch.beam(f(a),f(b),h,h,.18,0xbd6652,50)
    }
    // Stone plinth, limewash panels and a cap of red tile on the outside wall.
    for(const v of [-26.04,24.04]){
      const a=P(-41,v),b=P(24,v)
      wall(a,b,0,2.28,stone)
      for(const h of [2.5,court-.18,court+2.49])batch.beam(a,b,h,h,.49,h>court?0xeeb9a1:stone,h>court?58:53)
      for(let i=0;i<13;i++){
        const x=-38.5+i*5
        box(x,v,.42,.45,2.46,court-2.5,white,51)
        const face=v<0?v-.06:v+.06
        batch.wall(P(x-1.05,face),P(x+1.05,face),court-2.49,court-1.07,wood,29,2,1)
        batch.beam(P(x-1.25,face),P(x+1.25,face),court-1,court-1,.23,wood,27)
      }
    }
  }

  yield
  // Stone ramps between the shrine plinths and the wooded slopes.
  for(let i=1;i<hillT.length;i++){
    const a=hillT[i-1],b=hillT[i]
    for(let j=1;j<hillV.length;j++){
      const start=hillV[j-1],end=hillV[j]
      const at=(t,v)=>[P(foot(v)+t,v),v===-60||v===60?0:ridge(t)]
      const row=(t,k)=>j===2?[start,stairV(t)-9,stairV(t)-2.75,stairV(t)+2.75,44][k]:[start,end][k]
      for(let k=0;k<(j===2?4:1);k++){
        const paved=j===2&&b<=40.8&&(k===1||k===2)
        batch.quad([at(a,row(a,k)),at(b,row(b,k)),at(b,row(b,k+1)),at(a,row(a,k+1))],
          paved?stone:0xbcca98,paved?54:45,(b-a)/2,(row(a,k+1)-row(a,k))/2)
      }
    }
    if(i===1)for(const v of [-60,-38,44]){
      const w=v===-60?-38:v===44?60:44
      batch.quad([[P(foot(v),v),0],[P(foot(w),w),0],[P(foot(w),w),w===60?0:deck],[P(foot(v),v),v===-60?0:deck]],stone,53,(w-v)/2,1)
    }
  }
  // Split each strip at changes of grade so the stone follows both
  // faces exactly. The two paths meet at a common paved landing.
  for(const path of paths)for(let i=1;i<path.length;i++){
    const [a,z]=path[i-1],[b,w]=path[i]
    if(path===paths[0]&&a<24)continue
    const cuts=[a,...hillT.filter(t=>t>a&&t<b),b]
    for(let j=1;j<cuts.length;j++){
      if(path===paths[0]&&cuts[j]<=27.2)continue
      const t=cuts[j-1],u=cuts[j]
      const pt=(k,s)=>{
        const v=mix(z,w,(k-a)/(b-a))+s
        return [P(foot(v)+k,v),ridge(k)+(path===paths[1]?.075:.045)]
      }
      for(const s of [-1,1]){
        const verge=(k,r)=>{
          const v=mix(z,w,(k-a)/(b-a))+s*r
          return [P(foot(v)+k,v),ridge(k)+.022]
        }
        batch.quad([verge(t,.94),verge(u,.94),verge(u,1.47+.17*Math.sin(u)),verge(t,1.47+.17*Math.sin(t))],0xbda887,46,(u-t)/2,.26)
      }
      batch.quad([pt(t,-1),pt(u,-1),pt(u,1),pt(t,1)],0xdacbb9,54,(u-t)/2,1)
      if(detail)for(const s of [-1,1]){
        // Stop the inner edging where the two branches join.
        if(t>=40.8&&u<=47.85&&(path===paths[0]&&s>0||path===paths[1]&&s<0))continue
        const [p,h]=pt(t,s),[q,y]=pt(u,s)
        batch.beam(p,q,h+.055,y+.055,.14,shade,53)
      }
    }
  }
  const stair=(t,s)=>P(foot(flightV(t)+s)+t,flightV(t)+s)
  if(detail)for(let i=0;i<66;i++){
    const t=63-i*tread,y=.025+(i+1)*riser
    const p=stair(t,-1),q=stair(t,1),r=stair(t-tread,1),s=stair(t-tread,-1)
    batch.flat([p,q,r,s],y,stone,54,undefined,2)
    wall(p,q,y-riser-.03,y,shade)
    for(const [a,b] of [[p,s],[q,r]])wall(a,b,y-riser-.03,y,shade)
  }
  else for(const [a,b] of [[40.8,47.85],[47.85,63]])
    batch.quad([[stair(a,-1),ridge(a)+.08],[stair(b,-1),ridge(b)+.08],[stair(b,1),ridge(b)+.08],[stair(a,1),ridge(a)+.08]],stone,54,(b-a)/2,1)
  for(const [a,b] of [[41,46],[48,54],[55,61]]){
    const p=stair(a,-1.16),q=stair(b,-1.16)
    batch.beam(p,q,ridge(a)+.63,ridge(b)+.63,.82,shade,53)
    batch.beam(p,q,ridge(a)+.73,ridge(b)+.73,.91,stone,54)
    for(const [t,pt] of [[a,p],[b,q]]){
      batch.box(...pt,1,1,ridge(t)-.36,1.19,stone,A,53,54)
      batch.box(...pt,1.13,1.13,ridge(t)+.83,.13,shade,A,54,54)
    }
  }
  for(const [t,v,h] of landings){
    const pt=(x,z)=>P(foot(v+z)+t+x,v+z)
    slab([pt(-1.5,-2),pt(1.5,-2),pt(1.5,2),pt(-1.5,2)],h-1.8,h,stone)
    batch.beam(pt(1.3,-2),pt(1.3,2),h+.45,h+.45,.5,shade,53)
    batch.beam(pt(1.3,-2),pt(1.3,2),h+.55,h+.55,.59,stone,54)
  }
  // Northern fork along the grain of the wooded slope.
  for(let i=0;i<60;i++){
    const point=(j,s)=>{
      const v=.59-j,t=23.88-.032*j+s
      return [P(foot(v)+t,v),grade(t,v)+.085]
    }
    batch.quad([point(i,-1),point(i,1),point(i+1,1),point(i+1,-1)],0xc2b79e,54,1,.5,0,i*.5)
  }
  for(const [u,v,y,a,w] of shrines)if(w===5.12){
    box(u,v,w+.12,w+.12,y-2.1,2.1,shade,53,54,1,a)
    box(u,v,w+.26,w+.26,y-.21,.21,stone,54,54,1,a)
  }

  yield
  // Treads on the mapped rise to Mrigasthali. Keep the side path
  // smooth where the second route rejoins the saddle.
  if(detail){
    const at=(i,s)=>{
      const t=i*.425,v=climbV(t)+s*1.63
      return P(foot(v)+t,v)
    }
    for(let i=0;i<64;i++){
      const h=deck+.04+(i+1)*(9.68/64)
      const p=at(i,-1),q=at(i,1),r=at(i+1,1),s=at(i+1,-1)
      batch.flat([p,q,r,s],h,i%7===1?0xb9ada1:0xccc6b7,54,undefined,2)
      for(const [a,b] of [[p,q],[q,r],[s,p]])wall(a,b,h-.2,h,shade)
      if(i%8===0)for(const dir of [-1,1]){
        const a=at(i,dir),b=at(i+8,dir)
        batch.beam(a,b,h+.16,h+1.37,.26,0xa58473,53)
        batch.box(...a,.37,.37,h-.15,.74,0x9f9485,A-.196,53,54)
      }
    }
  }
  const pt=(d,v)=>P(row(v)+d,v)
  for(const [l,r,n] of benchCut){
    const h=deck+n*step
    let start=-57
    for(const end of [...flights.map(v=>v-.97),18]){
      const p=pt(l,start),q=pt(l,end)
      slab([p,q,pt(r,end),pt(r,start)],0,h,0xc9bda9,54,shade)
      if(detail){
        wall(pt(l-.024,start),pt(l-.024,end),h-1.58,h-1.27,0x646758,34)
        batch.beam(p,q,h,h,.21,stone,54)
        for(let v=start+.43;v<end-.38;v+=2.86){
          batch.box(...pt(l-.08,v),.19,.29,h-1.6,1.49,0x93867a,A-.196,53)
          batch.wall(pt(l-.04,v+.16),pt(l-.04,v+.5),h-.79,h-.18,0xa7a395,34)
        }
      }
      start=end+1.94
    }
  }
  for(const v of flights){
    stairs(18,(i,s)=>pt(-5.85+i*.25,v+s*.97),deck,0)
    slab([pt(-1.35,v-.97),pt(3.23,v-.97),pt(3.23,v+.97),pt(-1.35,v+.97)],0,ledge,stone)
  }
  slab([pt(-4.9,17),pt(-3.98,17),pt(-3.98,18),pt(-4.9,18)],deck,ledge,stone)
  stairs(18,(i,s)=>pt(-3.825+1.075*s,24.3-i*.35),deck,0)
  yield
  // Turned fruit, neck rings and the pointed kalasha.
  function finial(u,v,y,h,r,c){
    if(!detail){drum(u,v,y,r,h,c,56,.015,5);return}
    const profile=h<1.5?[[1,0],[.65,.2],[.9,.3],[.41,.48],[.49,.55],[0,1]]:[[1,0],[.63,.14],[.88,.21],[.96,.29],[.46,.46],[.46,.46],[.7,.53],[.39,.6],[.15,.91],[0,1]]
    batch.lathe(...P(u,v),profile.map(([k,t])=>[k*r,y+t*h]),c,56,h>2?32:24,1)
  }
  function shrine(u,v,y,a,w,i){
    const f=frame(u,v,a),s=w/4.36,body=i%3?stone:0xe3d9ca
    const layer=(r,t,h,c,id,k=1)=>box(u,v,r*s,r*s,y+t*s,h*s,c,id,id,k,a)
    layer(4.38,0,.38,stone,53)
    const open=detail&&y===ledge
    if(!open)layer(3.85,.38,2.59,body,53)
    else{
      for(const sign of [-1,1])for(const side of [-1,1])
        batch.box(...f(1.35*sign,1.35*side),1.15,1.15,y+.38,2.59,body,A+a,53,53)
      batch.flat(rect(f,3.88,3.88),y+2.69,shade,53)
      linga(batch,f(0,0),y+.38,1.42)
      batch.box(...f(-.58,0),.55,.19,y+.65,.11,0x6a6058,A+a,49,49)
    }
    if(detail){
      if(!open)layer(4.03,.4,.27,shade,53)
      layer(4.04,2.7,.31,white,28)
      for(let j=0;j<4;j++){
        const at=(d,r)=>[f(-r,d),f(d,r),f(r,d),f(d,-r)][j]
        const panel=(w,r,l,h,c,id)=>batch.wall(at(-w*s,r*s),at(w*s,r*s),y+l*s,y+h*s,c,id)
        if(!open){
          panel(.95,1.96,.41,2.69,white,31)
          panel(.55,1.99,.41,2.1,0x413c36,30)
        }else{
          panel(1.1,1.975,2.41,2.7,shade,27)
          for(const k of [-1,1]){
            batch.box(...at(k*.843,1.955),.17,.17,y+.39,2.14,0xa39881,A+a,27)
            batch.beam(at(k*.78,1.95),at(k*.43,1.95),y+2.14,y+2.5,.2,shade,53)
          }
        }
        for(const l of [-1,1])batch.box(...at(l*1.69*s,1.95*s),.24*s,.24*s,y+.65*s,2.07*s,stone,A+a,53,54)
      }
      layer(4.46,2.98,.18,white,53)
    }else layer(4.46,2.97,.19,stone,53)
    if(open){
      const profile=[[2.16,3.16],[1.76,3.39],[1.69,3.62],[1.79,3.69],[1.52,3.87],[1.15,4.18],[.87,4.64],[.67,5.27],[.51,5.49]]
      for(let k=0;k<4;k++){
        const face=frame(u,v,a+k*Math.PI/2)
        for(let m=1;m<profile.length;m++){
          const [r,h]=profile[m-1],[l,t]=profile[m]
          batch.wall(face(-r,r),face(r,r),y+h,y+t,m===3?0x989487:i%3?0xeee7d7:white,51,1.6,.41,face(-l,l),face(l,l))
          batch.beam(face(-r,r),face(-l,l),y+h+.052,y+t+.052,.127,m<4?0x928c7f:0xcccfc0,34)
        }
        for(let j=-2;j<=2;j++){
          const x=.58*j,t=.16+.28*Math.sin(i+j)**2
          batch.wall(face(x-.11,1.77),face(x+.12,1.77),y+3.73,y+3.73+t,0xbdbfb0,34,1,1,face(.79*x-.05,1.68-t),face(.79*x+.05,1.68-t))
        }
      }
      layer(1.12,5.49,.14,shade,53)
      batch.lathe(...f(0,0),[[.49,y+5.63],[.35,y+5.75],[.39,y+5.89],[.21,y+6.04],[.23,y+6.14],[0,y+6.66]],i%3?0x6e665b:brass,56,24)
      return
    }
    const lime=y===deck&&i!==0?i===1?0x76786b:0x9e978e:white
    layer(4.38,3.16,.51,lime,51,.81)
    layer(3.9,3.64,.17,0xe9e4d6,53)
    layer(3.68,3.81,.53,lime,51,.72)
    layer(2.65,4.34,1.07,lime,51,.62)
    if(detail){
      layer(1.64,5.41,.32,white,51,.71)
      layer(1.22,5.73,.12,shade,53)
    }
    finial(u,v,y+(detail?5.85:5.41)*s,1.28*s,.48*s,i>=11?brass:0x736851)
  }
  for(const [i,p] of shrines.entries()){
    shrine(...p,i)
    if(i%4===3)yield
  }
  for(const [i,v] of [-.95,3.35,7.65].entries())shrine(26.15,v,deck,0,3.62,i)
  yield
  // Tile hips over the long pati galleries, with recessed arcades.
  function roof(f,w,d,y,h,c,id,ridge){
    const base=rect(f,w,d),up=rect(f,ridge,.22)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      const scale=id===56?1:2
      batch.wall(base[i],base[j],y,y+h,c,id,(i%2?d:w)/scale,Math.hypot(h,d/2)/scale,up[i],up[j])
      if(detail)batch.beam(base[i],up[i],y+.13,y+h+.13,.17,c,id)
      if(detail)batch.wall(base[i],base[j],y-.24,y,wood,27,(i%2?d:w)/.8)
    }
    if(detail){
      batch.beam(f(-ridge/2-.14,0),f(ridge/2+.14,0),y+h+.19,y+h+.19,.35,c,id)
      batch.flat(base,y-.24,wood,30)
    }
  }
  function pati(u,v,w,d,a,y,n,id){
    const f=frame(u,v,a),h=y+n*3.12
    const ring=rect(f,w,d)
    for(let i=0;i<4;i++){
      const l=i%2?d:w,N=Math.max(2,Math.round(l/3)),p=ring[i],q=ring[(i+1)%4]
      const at=t=>[mix(p[0],q[0],t),mix(p[1],q[1],t)]
      if(detail){
        batch.wall(p,q,y,y+3.12,id===2?white:wood,31,N)
        for(let j=0;j<N;j++){
          batch.box(...at(j/N),.3,.3,y,3.12,id===2?cream:wood,A+a,id===2?51:27)
          batch.box(...at(j/N),.5,.5,y,.5,stone,A+a,53,54)
        }
        if(n>1)batch.beam(p,q,y+3.26,y+3.26,.3,id===2?cream:wood,28)
      }
      if(n>1||!detail)batch.wall(p,q,detail?y+3.12:y,h,white,id,N,detail?n-1:n)
    }
    if(detail){
      for(const s of [-1,1]){
        const z=s*d/2
        for(let i=0;i<Math.ceil(w/.69);i++){
          const x=-w/2+i*w/Math.ceil(w/.69)
          batch.beam(f(x,z),f(x,z+s*.92),h-.77,h-.2,.117,wood,27)
        }
        for(let i=0;i<w/3;i++){
          const x=-w/2+i*3
          batch.wall(f(x,z+s*.025),f(x+.24,z+s*.025),y+.08,y+.96,0x918c75,34)
          if(n>1&&id===2){
            batch.wall(f(x,z+s*.029),f(x+.4,z+s*.029),h-.9,h,0xb3a99c,34)
            batch.wall(f(x-.08,z+s*.034),f(x+.05,z+s*.034),h-1.46,h,0x9d9688,34)
          }
        }
        batch.beam(f(-w/2,z),f(w/2,z),y+.15,y+.15,.27,0x918573,53)
      }
    }
    roof(f,w+1.8,d+1.9,h,2.27,id===2?0x9f756b:0x8e7065,id===2?57:58,w-d+1)
    if(detail&&n>1){
      const e=rect(f,w+1.28,d+1.28)
      for(let i=0;i<4;i++)batch.wall(e[i],e[(i+1)%4],h-3.25,h-2.63,0x86817e,58,(i%2?d:w)/2,1,ring[i],ring[(i+1)%4])
    }
  }
  for(const [i,house] of houses.entries()){
    if(i===2||i===3){
      // The west wings are white lime with small dark shuttered openings.
      const [,v,w,d,a]=house,f=frame(-37,v,a)
      box(-37,v,d,w,court,7.9,0xfffbf4,51)
      roof(f,w+1.8,d+1.9,court+7.9,2.17,0xd18d83,57,w-d+1)
      if(detail){
        const at=(u,z)=>P(-37-d/2-u,v+z)
        for(const h of [.35,3.7,7.69])batch.beam(at(.08,-w/2),at(.08,w/2),court+h,court+h,.17,0xe0d5c6,51)
        for(let j=0;j<5;j++){
          const x=w*((j+.5)/5-.5)
          for(const h of [1.2,4.84]){
            batch.wall(at(.07,x-.62),at(.07,x+.62),court+h,court+h+1.98,0xd7c7bd,i===2?29:27)
            batch.beam(at(.12,x-.76),at(.12,x+.76),court+h,court+h,.118,wood,27)
            for(const s of [-1,1])batch.beam(at(.094,x+.77*s),at(.094,x),court+h+2.09,court+h+2.31,.126,0xebdfca,51)
          }
        }
      }
    }else pati(...house)
    if(i===4)yield
  }
  yield
  // Open Mukti Mandap above the east retaining wall.
  function pavilion(u,v,y,w,h,c,id){
    const f=frame(u,v),r=w/2
    box(u,v,w,w,y,.48,stone,53)
    if(detail){
      for(let i=0;i<4;i++){
        const j=-r+i*w/4
        for(const p of [f(j,-r),f(r,j),f(-j,r),f(-r,-j)])
          batch.box(...p,.31,.31,y+.48,h-.48,wood,A,27)
      }
      box(u,v,w+.4,w+.4,y+h-.48,.48,white,28)
    }else box(u,v,w,w,y+.48,h-.48,wood,31)
    roof(f,w+2.4,w+2.4,y+h,3,c,id,.36)
    finial(u,v,y+h+3,1.5,.48,gold)
  }
  pavilion(19,5,court,7.6,3.9,0x74716c,57)
  pavilion(4.8,17.7,court,6.4,4.1,0xa48b82,58)
  if(detail){
    for(const u of [2,7,12])for(const v of [-18.6,-23.4])shrine(u,v,court,0,3.52,0)
    yield
    for(const [a,b] of [[-26,-9],[-3.5,24]]){
      wall(P(24.03,a),P(24.03,b),deck,court,white,51)
      for(const h of [-.62,-.16,1.08])batch.beam(P(24,a),P(24,b),court+h,court+h,.34,h>0?red:cream,51)
      wall(P(24.08,a),P(24.08,b),court,court+1,cream,51)
      for(let v=a;v<b;v+=1.12){
        box(24.08,v,.42,.24,court-.29,1.53,red,50)
        box(24.08,v,.39,.33,court+1.24,.24,red,50,50,.24)
      }
    }
    for(const v of [-25.7,23.7])box(-8.5,v,65,.54,court,2.4,cream,51)
    for(const s of [-1,1]){
      const v=-6.25+s*2.64
      batch.beam(P(34,v),P(24,v),deck+.5,court+.5,.27,cream,53)
      batch.beam(P(34,v),P(24,v),deck+.56,court+.56,.32,red,50)
      for(let j=0;j<6;j++){
        box(33.8-j*1.86,v,.42,.42,deck+j*.49,.72,cream,51)
        box(33.8-j*1.86,v,.48,.48,deck+j*.49+.72,.16,red,54)
      }
    }
    box(23.5,-6.25,1,5.6,court,5.53,white,51)
    batch.wall(P(24.07,-8.13),P(24.07,-4.37),court,court+3.83,white,31)
    const at=a=>[P(24.17,-6.25+1.85*Math.cos(a)),court+3.83+1.24*Math.sin(a)]
    for(let j=0;j<16;j++){
      const p=at(Math.PI*j/16),q=at(Math.PI*(j+1)/16)
      batch.quad([p,q,[P(24.17,-6.25),court+3.83],[P(24.17,-6.25),court+3.83]],j%2?0x467e94:0x658899,50)
      batch.beam(p[0],q[0],p[1]+.1,q[1]+.1,.14,wood,27)
    }
    box(23.5,-6.25,1.36,5.98,court+5.53,.23,red,50)
    box(23.5,-6.25,1.22,4.64,court+5.76,1.09,white,51,51,.31)
    finial(23.5,-6.25,court+6.85,1.68,.7,gold)
    for(const v of [-8.74,-3.76])finial(23.5,v,court+5.76,1,.38,gold)
  }

  if(detail){
    // Stained lime just below the wall copings. Pigment pools in the
    // hollows of the base course near the river.
    for(let j=0;j<62;j++){
      const v=-24.91+.775*j
      if(v>-9.28&&v< -3.41)continue
      const k=.4+.37*Math.cos(j*18),w=.22+.18*Math.sin(j*5)
      batch.wall(P(24.09,v),P(24.09,v+w),court-.71-k*1.38,court-.5,j%4?0xbca688:0x8c826b,34,1,1,P(24.09,v-.04),P(24.09,v+w+.09))
      batch.wall(P(24.095,v),P(24.095,v+.77),deck,deck+.21+k,0x8a816c,34)
    }
    for(const v of [-.95,3.35,7.65]){
      const f=frame(26.15,v)
      for(let j=0;j<10;j++){
        const a=j*.6283
        batch.flat(rect(frame(28.29+.2*Math.sin(a),v+.28*Math.cos(a),a),.12,.13),deck+.024,0xa44232,50)
      }
      festoon(batch,t=>f(1.78,t-.77),deck+2.12,1.54,.38,v>2?0xc3542a:0xe88e32,.085)
    }
  }
  yield
  // Two broad folded sheets, dark lattice drums, pitched carved struts.
  box(0,0,13.4,13.4,court,1,stone,53)
  box(0,0,13.4,13.4,court+1,4.7,cream,51)
  for(const [r,inner,base,spring,eave,peak] of [[10.9,4.55,6.7,5.7,9.32,11.96],[7.34,1.12,4.42,11.94,16.12,18.45]]){
    const ring=rect(P,2*base,2*base)
    for(let j=0;j<4;j++){
      const p=ring[j],q=ring[(j+1)%4]
      batch.wall(p,q,court+spring,court+eave,0x988479,29,Math.round(2*base),3)
      if(detail)for(const h of [.96,eave-spring-.96])batch.beam(p,q,court+spring+h,court+spring+h,.17,wood,27)
    }
    box(0,0,2*base+.72,2*base+.72,court+spring,.55,white,28)
    for(let i=0;i<4;i++){
      if(i%2===0)yield
      const f=frame(0,0,i*Math.PI/2)
      const lo=court+eave,hi=court+peak
      const p=f(-r,r),q=f(r,r),l=f(-inner,inner),m=f(inner,inner)
      if(!detail)batch.wall(p,q,lo,hi,gold,56,2*r,Math.hypot(peak-eave,r-inner),l,m)
      else{
        const count=r>8?22:16
        for(let j=0;j<count;j++){
          const left=2*j/count-1,right=2*(j+1)/count-1
          const sheet=(x,t)=>[f(x*mix(r,inner,t),mix(r,inner,t)),mix(lo,hi,t)-.21*arch(t)]
          for(let k=0;k<6;k++){
            const a=k/6,b=(k+1)/6
            const tint=[0xd19743,0xe3b662,0xf3c773,0xc5893f,0xe8b850][(j*13+7*k+i)%5]
            batch.quad([sheet(left,a),sheet(right,a),sheet(right,b),sheet(left,b)],k===0?0xa7723e:tint,56,1,1)
            if(k%2)continue
            const [p,h]=sheet(left,a),[q,y]=sheet(left,a+1/3)
            const w=j===0?.164:.052
            batch.beam(p,q,h+w,y+w,w,j%4?brass:gold,56)
          }
          if(j%2){
            const p=f(left*r,r)
            batch.wall(f(left*r-.167,r+.033),f(left*r+.167,r+.033),lo-.55,lo-.22,0xd68739,32)
            batch.beam(f(left*base,base),p,lo-.85,lo-.35,.156,0xbb8455,27)
          }
        }
      }
      batch.wall(p,q,lo-.35,lo,gold,28,r,1)
      batch.wall(f(-base,base),f(base,base),lo-.85,lo-.35,wood,30,r*1.2,1,p,q)
      if(!detail)continue
      const n=r>8?22:16
      for(let j=0;j<n;j++){
        const t=2*j/n-1,a=f(r*t,r)

        if(j%2===0){
          batch.beam(f(base*t,base),f((r-.24)*t,r-.24),court+spring+.65,lo-.31,.28,white,27)
          batch.beam(a,f((r+.1)*t,r+.1),lo-.3,lo-.59,.06,brass)
          batch.box(...f((r+.1)*t,r+.1),.125,.125,lo-.73,.17,gold,A,32,32,.55)
        }
      }
      batch.beam(p,f(-r-.24,r+.24),lo+.1,lo+.48,.16,gold)
      if(base<5)continue
      for(const s of [-1,1]){
        batch.wall(f(4.54*s,6.78),f(6.51*s,6.78),court+2.07,court+4.68,white,27,1,2)
        batch.wall(f(4.81*s,6.85),f(6.22*s,6.85),court+2.34,court+4.38,white,32)
      }
      batch.wall(f(-6.74,6.9),f(6.74,6.9),court+5.12,court+5.67,white,28,9)

      const panel=(w,d,y,h,c,id,rep=1)=>batch.wall(f(-w,d),f(w,d),court+y,court+h,c,id,rep)
      panel(4.45,6.74,1,5.68,white,31,3)
      torana(batch,(x,t)=>f(x,7.06+t),court+4.52,1.77,1.21)
      if(i===1)carve(batch,'mask',f(0,7.17),court+4.5,A+i*Math.PI/2,.59,gold,56,2)
      for(let k=-1;k<=1;k++){
        const x=k*2.93
        batch.wall(f(x-1,6.8),f(x+1,6.8),court+1,court+4.48,0x796e5e,56,2,3.48)
        for(const s of [-1,1]){
          batch.box(...f(x+s*1.04,6.83),.22,.22,court+1,3.6,white,A,27)
          for(let j=0;j<4;j++){
            const u=x+s*.5,h=court+1.09+j*.84
            batch.wall(f(u-.41,6.86),f(u+.41,6.86),h,h+.76,0xb9a795,56)
            const petal=t=>[f(u+.21*Math.cos(t),6.89),h+.38+.21*Math.sin(t)]
            for(let k=0;k<8;k++){
              const a=k*Math.PI/4
              batch.quad([petal(a),petal(a+.38),petal(a+.786),[f(u,6.979),h+.38]],k%2?0xbaac97:0x827c72,56)
            }
          }
        }
        batch.wall(f(x-1.24,6.92),f(x+1.24,6.92),court+4.36,court+5.01,white,28)
      }
      for(const s of [-1,1]){
        const p=f(s*6.15,7.5)
        batch.box(...p,4.3,1.63,court,1,stone,A+i*Math.PI/2,53,54)
      }
      for(let j=1;j<=5;j++){
        const t=8.3-.33*j
        batch.wall(f(-4,t+.33),f(4,t+.33),court+(j-1)*.2,court+j*.2,stone,53,4,.25)
        batch.flat([f(-4,t),f(4,t),f(4,t+.33),f(-4,t+.33)],court+j*.2,stone,54)
      }
    }
  }
  yield
  box(0,0,2.36,2.36,court+18.44,.45,white,32)
  box(0,0,1.97,1.97,court+18.89,1.57,gold,56,56,.52)
  finial(0,0,court+20.46,3.14,.69,gold)
  if(detail)for(const x of [-1,1])for(const z of [-1,1])finial(x,z,court+18.85,1.28,.27,gold)

  if(detail){
    for(const v of [-47,-32,-13,10,31,42,65,86]){
      const u=edge(west,v)-(v>=56?4.72:3.65)
      drum(u,v,deck-.23,.19,.68,stone,53)
      drum(u,v,deck+.45,.067,4.3,0xb98833)
      drum(u,v,deck+4.73,.27,.46,cream,51,.35)
      drum(u,v,deck+5.19,.47,.36,red,50,.04)
      if(v<45){
        batch.beam(P(u,v),P(u+.85,v),deck+4.23,deck+4.23,.065,brass)
        batch.wall(P(u+.07,v),P(u+.77,v),deck+2.69,deck+4.2,v%2?0xc54b41:0xdf8841,50)
      }
    }
  }
  yield
  if(detail){
    for(const [i,[u,v,a]] of stalls.entries()){
      const h0=forecourt(u,v),f=frame(u,v,a),color=[0xb73523,0xe0a441,0x444e5d,0xae4440][i]
      batch.box(...f(0,0),3,1.54,h0-.24,1.12,color,A+a,30,30)
      batch.wall(f(-1.5,.79),f(1.5,.79),h0+.18,h0+.85,color,50)
      batch.wall(f(-1.5,-.75),f(1.5,-.75),h0+.87,h0+2.74,0x93453a,50)
      for(const j of [-1,1])batch.box(...f(j*1.46,.61),.074,.074,h0-.22,2.67,brass,A,56)
      batch.quad([[f(-1.68,1.14),h0+2.35],[f(1.68,1.14),h0+2.35],[f(1.68,-1.05),h0+2.86],[f(-1.68,-1.05),h0+2.86]],color,57,2,1)
      for(let j=0;j<14;j++){
        const x=-1.68+j*.24
        batch.wall(f(x,1.14),f(x+.24,1.14),h0+2.18,h0+2.36,j%2?color:cream,50)
      }
      if(i===1||i===2){
        batch.wall(f(-1.21,1.17),f(1.21,1.17),h0+2.07,h0+2.67,i===1?0x823725:0x9b3524,50)
        inscription(batch,x=>f(x,1.201),i===1?'रुद्राक्ष':'पूजा सामग्री',h0+2.37,i===1?1.05:1.89)
      }
      if(i===1)for(let j=0;j<6;j++){
        const x=-1.25+.49*j
        for(let k=0;k<17;k++){
          const at=t=>[f(x+.19*Math.sin(t*Math.PI/8.5),.53),h0+2.43-.91*Math.sin(t*Math.PI/17)]
          const [p,h]=at(k),[q,t]=at(k+1)
          batch.quad([[p,h-.04],[q,t-.04],[q,t+.04],[p,h+.04]],k%4?0x74361e:0xc39346,50)
        }
      }
      if(i===2)for(let j=0;j<8;j++){
        const pt=f(-1.24+j*.357,.4)
        batch.drum(...pt,h0+.88,.12,.17,brass,56,.178,12)
        batch.drum(...pt,h0+1.05,.161,.205,[0xcf291c,0xed8e22,0xb71d26,0xecc23b][j%4],50,.018,16)
      }
      festoon(batch,t=>f(t-1.38,-.52),h0+2.62,2.76,.45,0xe49326)
    }
  }
  yield
  // West gate and the view into the restricted courtyard.
  for(const s of [-1,1]){
    const z=1.5+s*4.2
    box(-38.6,z,4.8,3.32,court+3.59,3.61,cream,51)
    box(-38.6,s<0?-4.89:7.17,4.8,.38,court,4.1,cream,51)
    box(-38.6,s<0?-.98:4.16,5.1,.57,court,6.35,wood,27)
    if(detail){
      carve(batch,s>0?'singha':'singhini',P(-41.65,z),court+.07,A+Math.PI/2,.61,0xe39b44,32,2)
      for(const k of [-1,1]){
        const post=s<0&&k<0?-4.89:z+k*1.18
        box(-41.18,post,.33,.26,court,6.18,cream,51)
        box(-41.24,post,.41,.38,court+5.86,.48,white,27)
      }
      for(const h of [3.02,5.57])box(-41.22,z,.33,2.34,court+h,.15,wood,28)
    }
  }
  box(-38.6,1.5,5.1,11.8,court+6.15,.9,white,28)
  box(-38.6,1.5,4.82,11.61,court+7.05,3.44,white,31)
  roof(frame(-38.6,1.5,Math.PI/2),13.7,7.25,court+10.48,2.12,gold,56,5.7)
  if(detail){
    for(const s of [-1,1]){
      box(-41.26,1.5+s*2.16,.27,.34,court+7,3.6,cream,51)
      finial(-38.6,1.5+s*2.05,court+14.14,1.25,.32,gold)
      box(-38,1.5+s*2.18,.22,.22,court,1.16,brass)
    }
    box(-41.67,1.5,1.32,4.42,court+7.06,3.64,cream,51)
    box(-38.6,1.5,2.52,5.53,court+12.56,1.09,cream,51)
    box(-38.6,1.5,2.84,5.93,court+13.65,.49,0xf1d287,56,56,.62)
    for(const s of [-1,1])batch.wall(P(-39.87,1.5+s*.09),P(-39.87,1.5+s*2.48),court+12.76,court+13.49,0xe8d1ad,29,3)
    box(-41.65,1.5,1.6,4.82,court+6.98,.19,0xb58957,28)
    for(const s of [-1,1]){
      box(-41.67,1.5+2.26*s,1.48,.16,court+7.06,3.54,wood,27)
      batch.wall(P(-41.08,1.5+2.38*s),P(-41.08,1.5+4.4*s),court+7.04,court+10.32,0xd3b492,29,2,2)
    }
    for(const z of [-4.64,-1.32])box(-36,z,.14,.16,court,1.06,brass)
    for(const h of [.47,.92])batch.beam(P(-36,-4.64),P(-36,-1.32),court+h,court+h,.087,brass)
    yield
    box(-41.52,1.5,.18,4.72,court+6.19,.95,0x602d24,50)
    inscription(batch,x=>P(-41.64,1.5+x),'श्री पशुपतिनाथ',court+6.66,3.39)
    portal(batch,P,court)
    finial(-38.6,1.5,court+14.14,1.63,.42,gold)
    for(const s of [-1,1]){
      const z=1.5+s*1.68
      batch.beam(P(-40.98,z),P(-37.2,z),court+5.04,court+5.04,.09,brass)
      for(const u of [-40.6,-38.1]){
        drum(u,z,court+4.15,.046,2,brass)
        bell(batch,P(u,z),court+3.76,.31)
      }
    }
    for(const y of [.48,.9])batch.beam(P(-38,-.72),P(-38,3.72),court+y,court+y,.11,brass)
  }
  yield
  if(detail){
    // Nandi looks east along the sanctum axis.
    box(-19,.87,6,3.72,court,.52,stone,53)
    box(-19,.87,5.38,3.27,court+.52,.81,shade,53)
    box(-19,.87,5.67,3.55,court+1.33,.27,stone,53)
    box(-19,.87,5.73,3.59,court+1.6,.11,0xcd8858,28)
    carve(batch,'nandi',P(-19,.87),court+1.71,A-Math.PI/2,2,gold,56)
    for(const s of [-1,1]){
      const z=.87+s*2.32
      for(let j=0;j<6;j++)drum(-22.5+1.4*j,z,court,.07,1.12,brass,56,.07,6)
      for(const h of [.55,1.14])batch.beam(P(-22.5,z),P(-15.5,z),court+h,court+h,.08,gold)
    }
    for(const s of [-1,1]){
      const v=.87+s*3.7
      for(const u of [-26,-12]){
        box(u,v,.74,.74,court,.46,stone,53)
        drum(u,v,court+.46,.19,2.94,brass,56,.09,12)
        box(u,v,.47,.47,court+3.4,.47,0xffc283,89)
        box(u,v,.79,.79,court+3.87,.56,brass,56,56,.13)
      }
      festoon(batch,x=>P(-26+x,v),court+3.46,14,1.04,0xbf4629,.16)
      for(let j=0;j<20;j++){
        const u=-25.2+.63*j
        batch.drum(...P(u,v),court,.13,.16,brass,56,.18,8)
        batch.drum(...P(u,v),court+.16,.072,.15,0xffb43d,89.1,0,6)
      }
    }
    drum(-13,-6,court,.6,1.26,stone,53,.45)
    drum(-13,-6,court+1.26,.14,9.69,gold)
    for(const s of [-1,0,1]){
      if(s)batch.beam(P(-13,-6),P(-13,-6+s*1.13),court+9.1,court+9.94,.17,gold)
      drum(-13,-6+s*1.13,court+9.8,.11,1.13,gold)
      drum(-13,-6+s*1.13,court+10.93,.31,s?1.19:1.88,gold,56,.01)
    }
  }
}
export const pashupatinath={
  name:'Pashupatinath',ne:'पशुपतिनाथ',at:P(0,0),radius:290,far:550,
  ids:[112664329,913170315,913170307,913170308,913170309,913170310,913170311,913170312,913170313,
    913170316,913170317,913217411,913217412,913217416,913244097,913244101,
    1094633491,1094633492,1094633493,1094633496,1368994740,1368994741,
    258616171,258616175,258616178,258616183,258616185,258616192,
    ...Array.from({length:11},(_,i)=>1032548353+i)],
  trees,solids,floor,stops:[[...P(-58,1.5),'West gate'],[...P(34,52),'Bagmati footbridge']],draw:withStatues(draw,90000)
}
