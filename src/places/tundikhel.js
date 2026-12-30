// From the Shahid Gate end north to Shanti Batika. Mahankal Marg passes
// between two stages which face in opposite directions.
import {facets} from '../terrain.js'
import {withStatues} from '../statues.js'
import {frame,craft,pi,signs,brass} from './ktm-craft.js'
import {lean,level} from './lean.js'
import {common,parade,khula,park,inside,grounds,rect,ring,tree,row,fence,solids,trees,visitors,
  surface,strip,mix,railings,lamp,horizontal} from './tundikhel-ground.js'
import {pavilion,theatre,stageFloor,tower} from './tundikhel-stages.js'
import {garden,parkWalks,seats,furniture} from './ratna-park.js'

// Follow the two mapped service accesses at Sundhara and Shahid Gate.
// Paths are set in from the OSM parcel wherever it touches a through road.
const west=[470,421],east=[722,429]
const rim=[west,[458,607],[460,641],[461,653],[465,660],[557,685],[576,678],[586,676],[605,679],[625,699],[708,717],[715,713],[720,695],[731,678],east]
const south=fence(rim,{1:[.801,9],8:[.477,8],14:[.44,6]})
const review=fence([west,[481,339],...parade.slice(8).reverse().slice(1,-2),[490,166],[712,183],[714,202],[712,217],east],
  {13:[.18,6,true],16:[.5,6,true]})
review.push(...fence([west,east],{},'divider'))
const stageRim=[[527,26],[524,49],[514,65],[496,133],[495,153],[713,170],[699,88]]
const theatreFence=fence(stageRim,{1:[.48,6],3:[.85,5],6:[.6,6]},'brick')
const gardenFence=fence([[527,26],[526,6],[530,-78],[543,-91],[549,-91],[605,-57.8],[620,-51.45],[628,-48.65],[644,-42.55],[668,-31.45],[693,6],[698,47],[699,88],[527,26]],
  {6:[.49,7.6]},'park')

row([473,432],[464,551],6)
row([463,580],[461,604],3)
row([475,662],[557,681],7)
row([623,691],[710,709],9)
row([725,673],[723,582],9)
row([721,552],[715,435],10)
row([714,421],[709,223],18)
row([476,412],[484,342],7)
row([492,257],[515,254],3)
row([498,172],[707,188],22,['pipal','camphor','silkoak'])
row([504,144],[578,149],8,['camphor','pipal'])
row([615,154],[703,159],8)
row([698,99],[705,153],5,['ashoka','camphor'])
tree(695,522,'pipal',1.15)

// The lawn shader reads tread intensity from the blue channel. Interpolate
// through the terrain cuts as well, so a worn edge breaks up into real soil.
function worn(b,ps,y){
  facets(ps,poly=>{
    for(let i=2;i<poly.length;i++)for(const [x,z,k] of [poly[0],poly[i-1],poly[i]])
      b.vert([x,z],y,0xcfd000+Math.round(194-96*k),45,x/2.5,z/2.5)
  })
}
function track(b,ps,w,y){
  for(let i=1;i<ps.length;i++){
    const p=ps[i-1],q=ps[i],a=Math.atan2(q[1]-p[1],q[0]-p[0]),n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/11)
    const part=j=>{
      const f=frame(...mix(p,q,j/n),a),d=w*(1+.18*Math.cos(j*6.8+i)),m=.14*w*Math.sin(j*4)
      return [-1,-.32,.32,1].map((t,k)=>[...f(0,m+d*t),k===0||k===3?0:.93])
    }
    let last=part(0)
    for(let j=1;j<=n;j++){
      const next=part(j)
      for(let k=0;k<3;k++)worn(b,[last[k],next[k],next[k+1],last[k+1]],y)
      last=next
    }
  }
}
function scuff(b,x,z,w,d,i){
  const edge=ring(x,z,1,13).map(([u,v],j)=>{
    const s=.82+.22*Math.sin(i*7+j*17)
    return [x+w*(u-x)*s,z+d*(v-z)*s,0]
  })
  for(let j=0;j<edge.length;j++)worn(b,[[x,z,1],edge[j],edge[(j+1)%edge.length]],.044+.0002*i)
}
const goals=[[564,498],[564,552],[643,466],[643,536]]
for(const [x,z] of goals)for(const s of signs)solids.push(ring(x+s*2.4,z,.09,6))
function goal(b,x,z,dir,near){
  const c=0xf1eee3
  for(const s of signs){
    const X=x+s*2.4
    b.drum(X,z,0,.058,2.11,c,56,.058,6)
    b.beam([X,z],[X,z+dir*1.4],2.08,.08,.068,c,56)
  }
  b.beam([x-2.46,z],[x+2.46,z],2.1,2.1,.115,c,56)
  if(near&&level()>0){
    for(let i=0;i<=20;i++){
      const X=x-2.4+.24*i
      b.beam([X,z],[X,z+dir*1.4],2.1,.08,.014,0xcac5ae,50)
    }
    for(let i=1;i<=9;i++)b.wall([x-2.4,z+dir*.14*i],[x+2.4,z+dir*.14*i],2.1-.202*i,2.113-.202*i,0xcdc6ab,50)
  }
}
// Bronze riders on dressed stone. +u follows the horse's spine towards its head.
export const riders=[[484,442,.55],[705,447,2.57],[697,695,3.78],[481,650,-.64]]
for(const [x,z,a] of riders)solids.push(rect(frame(x,z,a),5.1,3.25))
function rider(b,[x,z,a],near){
  const f=frame(x,z,a),h=horizontal(b,[x,z]),{box,line,ball}=craft(h,f),c=0x839486,patina=0x657d70
  box(0,0,5.1,3.25,-.16,.59,0xc3b29d,53)
  box(0,0,4.56,2.89,.43,.36,0xb29684,54)
  box(0,0,4.04,2.45,.79,2.62,0xbc9883,53,.92)
  box(0,0,4.18,2.64,3.41,.29,0x896557,54)
  box(0,0,4.47,2.86,3.7,.21,0xceb2a0,54)
  box(0,0,3.97,2.39,3.91,.15,patina,56)
  // The southwest horse rises onto its haunches. The rider stays upright.
  const rear=x===481,head=rear?.39:0
  if(rear){
    line(-.98,0,5.14,.78,0,6.02,.86,c)
    ball(-.89,0,5.16,.61,.59,.51,c,56,10)
    ball(.68,0,5.99,.59,.58,.48,c,56,10)
    line(-1.18,0,5.32,-1.91,0,4.92,.32,patina)
    line(-1.91,0,4.92,-1.98,0,4.1,.2,patina)
  }else{
    ball(0,0,5.64,1.29,.54,.48,c,56,10)
    line(-1,0,5.8,-1.57,0,4.53,.23,patina)
  }
  line(.74,0,5.65+head,1.24,0,6.91+head,.63,c)
  ball(1.27,0,6.89+head,.4,.31,.26,c,56)
  line(1.26,0,6.96+head,1.9,0,6.55+head,.36,c)
  line(-.12,0,6.03,.02,0,7.18,.59,patina)
  ball(.04,0,7.49,.218,.31,.226,c,56)
  for(const s of signs){
    for(const t of signs){
      if(rear){
        const front=t>0,knee=front?1.55:-1.24,Y=front?5.96+s*.32:4.54
        const hoof=front?1.68-s*.42:-.9+s*.22,H=front?Y-.64:4.14
        line(t*.84,s*.23,front?5.92:5.16,knee,s*.3,Y,.286,c)
        line(knee,s*.3,Y,hoof,s*.33,H,.16,c)
        ball(hoof,s*.33,H,.16,.12,.105,patina,56)
        continue
      }
      const knee=t*.92+s*.24,lift=t===1&&s===1?.63:0
      line(t*.84,s*.23,5.56,knee+lift*.66,s*.29,4.88+lift,.275,c)
      line(knee+lift*.66,s*.29,4.88+lift,knee-lift*.4,s*.31,4.08+lift,.152,c)
      if(near)ball(knee-lift*.4,s*.31,4.14+lift,.16,.12,.105,patina,56)
    }
    line(-.04,.23*s,6.34,.38,.53*s,5.86,.27,patina)
    line(.38,.53*s,5.86,.15,.54*s,5.21,.196,c)
    line(.02,s*.28,7.06,.24,s*.42,6.65,.18,c)
    line(.24,s*.42,6.65,.73,s*.26,6.69,.15,c)
    if(!near)continue
    line(1.13,.14*s,7.06+head,1.04,.21*s,7.38+head,.107,c)
    line(.73,s*.26,6.69,1.77,s*.24,6.47+head,.033,brass)
    box(0,s*1.2,2.56,.076,1.35,1.51,0x735746,56)
    box(0,s*1.246,2.32,.034,1.46,1.29,patina,56)
    for(let i=0;i<7;i++)box(.08*Math.sin(i),s*1.269,1.1+.65*Math.cos(i*5),.016,1.7+i*.12,.027,brass,56)
  }
  box(.02,0,.61,.52,7.61,.13,c,56)
  if(near){
    line(.01,0,7.66,-.22,0,8.16,.084,brass)
    ball(-.31,0,8.09,.21,.12,.095,patina,56)
    for(let j=0;j<8;j++)ball(.5+.072*j,0,6+head+.12*j,.125,.25,.18,patina,56)
  }
}
const trails=[
  [[[478,432],[572,439],[671,443],[714,448],[719,549],[711,631],[700,683],[609,669],[562,668],[478,649],[470,628],[476,540],[478,432]],2.4,.052],
  [[[479,650],[538,640],[611,648],[709,632]],3,.057],
  [[[593,670],[578,610],[571,550],[584,515],[612,473],[622,441]],1.45,.061],
  [[[474,491],[565,504],[639,538],[727,568]],1.7,.064]
]
const bareSpots=Array.from({length:36},(_,i)=>[494+196*(.5+.5*Math.sin(23*i)),461+147*(.5+.5*Math.sin(9*i)),5+10*(i%5)/5,3+i%7])
function fieldGrass(x,z){
  if(x<464||x>721||z<432||z>658)return false
  for(const [path,w] of trails)for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],dx=path[i][0]-a,dz=path[i][1]-b
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    if((x-a-t*dx)**2+(z-b-t*dz)**2<w*w*.55)return false
  }
  for(const [a,b,w,h] of bareSpots)if(((x-a)/w)**2+((z-b)/h)**2<.31)return false
  return true
}
// Solar heads along the inside of the fence.
const fieldLamps=[[477,454],[473,497],[471,540],[490,661],[536,669],[649,690],[692,683],[712,636],[715,594],[716,547],[714,504],[710,461]]
for(const [x,z] of fieldLamps)solids.push(ring(x,z,.11,5))
function* publicGround(b,near){
  surface(b,common,.031,0xcfd0c2)
  yield
  for(const trail of trails){track(b,...trail);yield}
  for(const [i,spot] of bareSpots.entries()){
    scuff(b,...spot,i)
    if(i%10===9)yield
  }
  for(const [i,[x,z]] of goals.entries()){
    scuff(b,x,z,10,6,i)
    goal(b,x,z,i%2?1:-1,near)
  }
  for(const r of riders){yield;rider(b,r,near)}
  for(const [x,z] of fieldLamps){
    b.drum(x,z,0,.104,6.55,0xd4d1c2,56,.057,6)
    b.box(x,z,1.2,.69,6.55,.074,0x344455,.12,56,64)
    b.beam([x,z],[x,z+.93],5.67,6.15,.073,0xc6c0ba,56)
    b.box(x,z+.91,.27,.56,6.07,.136,0xffe4b0,0,89,56)
  }
  furniture(b,near,2)
  yield* railings(b,south,near)
}
function* armyGround(b,near){
  surface(b,parade,.031,0xc5e1b9)
  yield
  strip(b,[514,222],[705,237],18,.057,0xe5e3d9,48)
  strip(b,[515,222],[704,237],.19,.078,0xfff9dc,50)
  track(b,[[481,405],[502,308],[514,229]],3,.061)
  track(b,[[482,414],[572,418],[680,413],[703,394],[704,243]],2,.056)
  const loop=ring(533,265,21,40)
  track(b,[...loop,loop[0]],3.3,.064)
  yield
  yield* pavilion(b,near)
  yield* railings(b,review,near)
}
const walk=[[526,54],[514,87],[502,138],[569,141],[613,144],[700,151],[693,92],[605,60],[534,39]]
const stageLamps=[[529,63],[519,101],[530,134],[571,136],[649,141],[696,146],[691,98],[631,74],[581,54]]
for(const [x,z] of stageLamps)solids.push(ring(x,z,.12,5))
function* openStage(b,near){
  surface(b,khula,.031,0xc1e2b1)
  surface(b,[[516,69],[524,53],[534,48],[510,143],[498,146]],.046,0xc8bfac,55)
  for(let i=0;i<walk.length;i++)strip(b,walk[i],walk[(i+1)%walk.length],3.4,.074,0xdac8b3)
  strip(b,[527,38],[535,40],4,.076,0xdac8b3)
  strip(b,[692,121],[705,120],4,.076,0xdac8b3)
  for(const [x,z] of stageLamps)lamp(b,x,z)
  yield
  furniture(b,near,1)
  yield* theatre(b,near)
  yield* railings(b,theatreFence,near)
}
function* parkGround(b,near){
  yield* garden(b,near)
  yield* railings(b,gardenFence,near)
}
const sections=[[publicGround,[594,566],199,39000],[armyGround,[602,296],192,34000],[openStage,[604,103],133,18000],
  [parkGround,[613,-13],139,29000],[tower,[815,228],69,9000]]
export const tundikhel={
  name:'Tundikhel',ne:'टुँडिखेल',at:[598,302],radius:440,far:880,
  focus:[594,545],solids,trees,visitors,seats,walks:[walk,...parkWalks,[[484,446],[697,452],[706,620],[609,655],[539,632],[482,599]]],
  passing:[[[558,520],[570,527]],[[638,496],[648,489]]],
  animals:[['dog',540,535],['dog',664,513],['dog',508,446],['dog',633,33],['dog',559,112],
    ['crow',564,498,2.16],['crow',643,536,2.16],['crow',621,20],['crow',627,21],['crow',532,97],['crow',541,503]],
  group:'sight',fact:'Mahankal Marg separates the open-air theatre at Khula Manch from the army pavilion overlooking Tundikhel.',
  draped:true,fieldGrass,
  pedestrian({a,dx,dz,w,name}){
    if(w!==4||a[0]<475||a[0]>718||a[1]<-80||a[1]>180)return false
    return name==='Mahankal Marg'||inside(park,a[0]+dx/2,a[1]+dz/2)||a[0]>610&&a[0]<619&&a[1]<-53
  },
  noTrees:grounds,noStreetProps:grounds,noPoles:grounds,bare:grounds,
  ids:[1414815810,1414815811,1414815812,1471870605,194732121,194732122,194732123,906091979,906091980,
    195516754,906097835,906096225,906096226,184887428,915581574,1373708583,1373708584],
  floor:stageFloor,
  stops:[[485,561,'Tundikhel'],[599,138,'Khula Manch'],[621,-38,'Ratna Park']],
  sections:sections.map(([draw,at,radius,count])=>({name:'Tundikhel',at,radius,far:880,draw:withStatues(lean(draw),count)})),
  draw:withStatues(lean(function*(b,near){for(const [draw] of sections)yield* draw(b,near)}),125000)
}
