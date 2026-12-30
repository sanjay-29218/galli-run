import {statue,withStatues} from '../statues.js'
import {civic,rich,visitor} from './civic.js'
import {ShapeUtils,Vector2} from 'three'

const domestic=[[4946,394],[4932,379],[4928,382],[4914,364],[4908,364],[4902,367],[4895,375],[4895,379],[4915,405],[4921,417],[4925,430],[4928,452],[4941,449],[4940,442],[4953,438],[4955,446],[5015,449],[5015,430],[5020,430],[5020,423],[5015,423],[5016,416],[5020,416],[5020,409],[5016,409],[5015,395],[5014,395],[5008,373]]
const boundary=[[4748,662],[4827,473],[4803,464],[4837,370],[4914,364],[4876,271],[4839,260],[4849,126],[4899,114],[4874,-9],[4925,-21],[4903,-95],[4810,-107],[4780,-133],[4814,-218],[4651,-277],[4675,-341],[4700,-364],[4817,-346],[4946,-423],[4982,-461],[4994,-584],[5047,-618],[5080,-623],[5220,-550],[5312,-527],[5438,-572],[5513,-559],[5532,-528],[5509,-506],[5696,-385],[5798,-377],[5823,-347],[5866,-368],[5897,-287],[5885,-102],[5897,-54],[5810,142],[5725,191],[5614,393],[5570,419],[5467,440],[5440,476],[5458,661],[5509,815],[5643,1036],[5576,1088],[5270,1198],[5196,1443],[5152,1494],[5157,1701],[5058,1854],[5010,1819],[4983,1831],[4980,1857],[4897,1889],[4818,1824],[4736,1847],[4488,2447],[4517,2480],[4439,2641],[4412,2637],[4293,2908],[4320,2936],[4301,3018],[4181,3308],[4154,3343],[4126,3334],[4056,3255],[4033,3178],[4018,2772],[3992,2519],[4014,2529],[4028,2498],[3991,2482],[4004,2308],[4075,2140],[4258,1783],[4311,1710],[4568,1183],[4587,922],[4572,827]]

const angle=Math.atan2(1245.8,3073.84)
function frame([x,z],a=angle){
  const c=Math.cos(a),s=Math.sin(a)
  return (u,v)=>[x+c*u-s*v,z+s*u+c*v]
}
const T=frame([4692.52,655.67])
const C=Math.cos(angle),S=Math.sin(angle)
const local=(x,z)=>[C*(x-4692.52)+S*(z-655.67),C*(z-655.67)-S*(x-4692.52)]
function paving(b,poly,y,tint,id,pitch){
  for(const i of faces(poly)){
    const p=poly[i],[u,v]=local(...p)
    b.vert(p,y,tint,id,u/pitch,v/pitch)
  }
}
const rect=(f,x,z,w,d)=>[f(x-w/2,z-d/2),f(x+w/2,z-d/2),f(x+w/2,z+d/2),f(x-w/2,z+d/2)]
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const bearing=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])
const faces=p=>ShapeUtils.triangulateShape(p.map(q=>new Vector2(...q)),[]).flat()
const halls=[
  [-30,203,5,9,3],[34.5,92,69,184,5],[86,23,34,72,6],[82,69,26,20,5],[82,125,26,20,5],
  [41,190.5,18,13,5],[89.5,166,6,52,3],[78,146.5,18,5,3],[97,189.5,9,5,3],[97,171,9,5,3],
  [18,-65,16,82,12],[44,-42,15,40,10],[45,-7.5,18,15,6]
]
const hangars=[[4951,359,20,19],[4914,319,42,40],[4875.6,270.8,64,49]]
const shedAngle=-.319
// Break the rendered and solid fence together at the two service drives
// that terminate on its surveyed line (lanes 56056 and 71197).
const fence=[]
for(let i=0;i<boundary.length;i++){
  const p=boundary[i]
  if(p[0]===4311||p[0]===5270){
    const a=boundary[i-1],b=boundary[i+1],f=frame(p,bearing(p,b))
    if(p[0]===4311)fence.push(frame(p,bearing(p,a))(2.6,0),null,f(2.6,0))
    else fence.push(p,f(7.5,0),null,f(14,0))
  }else fence.push(p)
}
fence.push(T(-44,192),T(-32,192),null,T(-19,192),T(0,184))
// A gate in the fence wherever a mapped way crosses it: where, and how wide.
const gates=[[4138,2017.8,5.4],[4900.6,365.1,3.4],[5462.3,446.4,5.4],[5517,-513,5.4],[5827.5,-349.1,5.4],[5858.7,32.1,3.4]]
const gateposts=[]
for(const [x,z,w] of gates)for(let i=1;i<fence.length;i++){
  const p=fence[i-1],q=fence[i]
  if(!p||!q)continue
  const l=distance(p,q),f=frame(p,bearing(p,q)),u=((x-p[0])*(q[0]-p[0])+(z-p[1])*(q[1]-p[1]))/l
  if(u<w/2||u>l-w/2||distance(f(u,0),[x,z])>1)continue
  const ends=[f(u-w/2,0),f(u+w/2,0)]
  gateposts.push(...ends.map(p=>[p,bearing(p,q)]))
  fence.splice(i,0,ends[0],null,ends[1])
  break
}
const solids=[domestic,...halls.map(h=>rect(T,...h)),...hangars.map(([x,z,w,d])=>rect(frame([x,z],shedAngle),w/2,d/2,w,d))]
// Islands sit on the terminal side of the longitudinal public walkway.
const counters=[15,31,39,55,63,79,103,151]
const benches=[24,52,70,96,120,142,165],carts=[10,58,75,114.7,158]
for(const z of counters)solids.push(rect(T,-3.05,z,1.4,5.65))
for(const z of benches)solids.push(rect(T,-13.2,z,.72,3.18))
for(const z of carts)solids.push(rect(T,-13.2,z,1.3,1.5))
for(let i=1;i<fence.length;i++){
  const p=fence[i-1],q=fence[i]
  if(p&&q)solids.push(rect(frame(p,bearing(p,q)),distance(p,q)/2,0,distance(p,q),.35))
}
for(const [p,a] of gateposts)solids.push(rect(frame(p,a),0,0,.5,.5))
const stands=[[152,-221,.61,0x457c79],[152,-178,.61,0xb45842],[152,-135,.61,0x495d88],
  [155,-84,1,0x43777e],[155,-23,1,0xb95747],[158,47,1.63,0x426889],[158,119,1.63,0x944859],
  [155,191,1,0xc27b44],[155,267,1.63,0x48776e],[155,333,1,0x5d5081]]
// Match the ramp mesh. Keep the gaps between the engines, landing
// gear and the fuselage open, including the space beneath high wings.
const equipment=(...args)=>solids.push(Object.assign(rect(T,...args),{enabled:()=>rich}))
for(const [x,z,s] of stands){
  solids.push(rect(T,x,z,36*s,3.8*s))
  for(const k of [-1,1]){
    solids.push(rect(T,x+1.7*s,z+3*k*s,1.08*s,.63*s))
    if(s>=.8)solids.push(rect(T,x-3.55*s,z+5.6*k*s,4.9*s,2.19*s))
  }
  for(let i=0;i<3;i++)solids.push(rect(T,x-(20+i*3)*s,z-6*s,2.36*s,1.48*s))
  for(const k of [-1,1])solids.push(rect(T,x+(-14+k*.94)*s,z+5.45*s,.11*s,6.8*s))
  equipment(x-27.9*s,z-6*s,1.68,3.1)
}
for(const [x,z] of [[115,-190],[116,15],[99,258]])equipment(x,z,2.62,11.2)
for(const [x,z] of [[120,-53],[112,110]])equipment(x,z,2.4,8.4)
for(let i=0;i<3;i++)equipment(111.4+i*21,-259,5.25,2.2)
for(const z of [-5,13,30,46,62,106])solids.push(rect(T,-33,z,.36,.36))
for(let z=-230;z<=340;z+=65)solids.push(rect(T,z>230?79:106,z,.52,.52))
for(const x of [-32,-19])solids.push(rect(T,x,192,.7,.7))
solids.push(Array.from({length:24},(_,i)=>[4680+3.8*Math.cos(i*Math.PI/12),605+3.8*Math.sin(i*Math.PI/12)]))
// The planted strip lies between the pick-up lane and the car park. Mapped
// crossings at 37, 111 and 132 m stay open.
const beds=[[-33,13.5,41,4.6],[-33,74,68,4.6],[-66.6,20,40,6]]
const trees=[]
for(const [x,z,d,w] of beds){
  for(const k of [-1,1])for(let j=z-d/2+.8;j<z+d/2-.4;j+=1.02)
    if(Math.abs(j-74)>7.3)trees.push([...T(x+k*(w/2-.55),j),'hedge',.86,.2,angle+Math.PI/2])
  for(let j=z-d/2+3;j<z+d/2-2;j+=3.7){
    if(Math.abs(j-74)<7.8)continue
    const n=Math.round(j)%3
    trees.push([...T(x+.4*Math.sin(j),j),n?'shrub':'rose',n?1.15+.2*Math.cos(j):1.3,.2])
  }
  for(let j=z-d/2+5;j<z+d/2-2;j+=11.5)
    if(x<-60||j<60)trees.push([...T(x,j),x<-60?'bottlebrush':'palm',x<-60?.9:.62+.06*Math.sin(j),.2])
}
for(let i=-9;i<=9;i++)trees.push([...T(-31.15,74+i*.72),i%2?'marigold':'rose',1.05,.2])
solids.push(rect(T,-33.7,74,2.3,13.6))
// Two rows of parking either side of the mapped aisle, and the taxi queue.
const cars=[]
for(const x of [-38.6,-50.1])for(let i=0;i<33;i++)
  // Two mapped footpaths cross the far row between z 34 and 62.
  if((i*7+(x<-40?3:0))%11<6&&!(x<-40&&i>8&&i<19))cars.push([x,7+i*3,i%2?Math.PI:0,i+(x<-40?2:0),0])
for(const z of [6,12,18,24,45,51,57,63,69,75,81,87,93,99,105,119,125])cars.push([-20.2,z,-Math.PI/2,z,1])
// Traffic owns them (src/traffic.js): empty, solid when near, and free to take.
const parked=cars.map(([x,z,turn,i,queue],n)=>{
  const kind=queue?'taxi':['hatch','suv','sedan','hatch','jeep','hatch','pickup','suv','sedan','micro','hatch'][n%11]
  const at=T(x,z),nose=frame(at,angle+turn)(-1,0)
  return [kind,...at,Math.atan2(nose[0]-at[0],at[1]-nose[1]),n*7+(n>>2)]
})
// Straddle both gatehouse footpaths, clear of the covered walkways.
const entry=frame(frame([4433,537],-.44)(6,-1),-.44)
for(const k of [-1,1])solids.push(rect(entry,0,k*10.5,1.6,1.6))
const gate=T(-25,192)
export const airport={
  name:'Tribhuvan International Airport',ne:'त्रिभुवन अन्तर्राष्ट्रिय विमानस्थल',
  at:T(40,90),radius:2690,far:700,
  ids:[327224048,327212841,185408474,1034702531,1032574600,1032574597,211751537,211751543,211751500,207258307,909296381,909296374],
  // Fourteen treads beside each aircraft, up to its forward door.
  floor(x,z){
    if(x<4650||x>5000||z<470||z>1060)return null
    const [u,v]=local(x,z)
    for(const [a,b,s] of stands){
      if(Math.abs(u-a+14*s)>.95*s)continue
      const i=Math.floor(((v-b)/s-2.06)/.48)
      if(i>=0&&i<14)return (3.47-i*.22)*s
    }
    return null
  },
  // Nothing grows on the airfield itself.
  bare(x,z){
    let odd=false
    for(let i=0,j=boundary.length-1;i<boundary.length;j=i++){
      const [ax,az]=boundary[i],[bx,bz]=boundary[j]
      if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)odd=!odd
    }
    return odd||Math.hypot(x-4692,z-740)<150
  },
  noStreetProps(x,z,r=0){
    if(x<4500||x>5100||z<285||z>970)return false
    const [u,v]=local(x,z)
    return u>=(v>-14&&v<176?-57:-20)-r&&u<=220+r&&v>=-285-r&&v<=192+r
  },
  noPoles(x,z){return airport.noStreetProps(x,z)},
  visitors:[
    ...[15,39,63,79,103,151].flatMap(z=>[0,1,2].map(i=>
      visitor(T(-4.84-i*1.33,z+1.75),angle+1.57,i===1?'phone':'listen',undefined,i===0))),
    ...[21,48,54,66,84,96,122].map((z,i)=>visitor(T(-18.55,z+(i%2)*.7),angle+(i%2?1.57:-1.57),i%3?'talk':'phone',i%2?'M02':'M08')),
    ...Array.from({length:11},(_,i)=>visitor(T(-11.9-(i%3)*.95,117.6+i*1.9),angle+1.57+.3*Math.sin(i*5),['listen','talk','phone','listen'][i%4],undefined,i%4===0)),
    ...[0,2,4].map(i=>visitor(T(-34-i,190.7),angle+3.14,'photo')),
    ...[43,129].map(z=>visitor(T(-14.5,z+1.3),angle-1.57,'listen','M07',true))
  ],
  trees,solids,parked,stops:[[...T(-26,82),'International departures'],[...T(-25,174),'Service gate'],[...T(112,78),'Apron']],

  draw:withStatues(function*(b,d){
    for(const section of airport.sections)yield* section.paint(b,d)
  },106000)
}

// Keep the original single-place API for missions and obstacle surveys.
// Only the renderer needs the spatial split, including the distant runway.
let art
function section(name,at,radius,far,capacity,lo,hi){
  function* paint(b,d){
    art??=civic.airportArt({T,angle,frame,rect,distance,bearing,faces,paving,domestic,boundary,halls,hangars,
      shedAngle,fence,gateposts,counters,benches,carts,beds,entry,gate,stands,statue})
    yield* art[name](b,d,rich,lo,hi)
  }
  return {name:airport.name,at,radius,far,paint,draw:withStatues(paint,capacity)}
}
airport.sections=[
  section('airfield',airport.at,airport.radius,airport.far,8700),
  section('buildings',T(28,-28),275,1180,19000),
  section('landside',T(-47,86),166,520,46000),
  section('ramp',T(158,-153),124,900,22000,0,5),
  section('ramp',T(158,182),191,900,24000,5,10)
]
