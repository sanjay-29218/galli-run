import {body} from '../water-body.js'
import {frame,craft,pi,signs,iron,wood,brass} from './ktm-craft.js'
import {park,ring,rect,tree,row,solids,visitors,horizontal,strip,surface,lamp} from './tundikhel-ground.js'

const west=[[607,-42],[601,-29],[599,-18],[602,-3],[608,8],[617,19],[622,34],[620,43],[619,47],[540,21],[530,0],[536,-74],[557,-65],[565,-62],[574,-59]]
const east=[[607,-42],[646,-25],[672,-17],[686,65],[619,47],...west.slice(1,8).reverse()]
const beds=[[[607,-42],[603,-52],[597,-59],[585,-65],[577,-60],[574,-59],[573,-48],[578,-41],[581,-38],[592,-35]],
  [[607,-42],[628,-46],[643,-40],[646,-25],[630,-17],[614,-25],[609,-28]],
  [[602,-3],[607,-2],[613,2],[619,10],[622,17],[622,34],[617,19],[608,8]]]
const cx=645,cz=15
export const parkWalks=[west,east,ring(cx,cz,9,28)]
const benches=[[563,4,.12],[594,-13,1.47],[591,-31,.42],[639,5,-.38],[655,8,.83],[635,21,-2],[651,25,2.7],[672,35,1.48],[626,34,-1.4],[558,23,3.35],[553,-49,.34],
  [539,67,1.5],[677,145,3.2],[643,80,.29],[489,464,.2],[710,597,1.5]]
export const seats=[]
for(const [i,[x,z,a]] of benches.entries()){
  solids.push(rect(frame(x,z,a),2.15,.58))
  if(i%4!==3)seats.push({x,z,yaw:pi+a,type:['tea','read','phone'][i%3],seat:.444,level:.055})
}
const lamps=[[546,-65],[562,-57],[591,-46],[618,-34],[662,-17],[678,1],[684,30],[675,58],[644,50],[614,40],[585,31],[547,15],[536,-12],[539,-37],[608,-9],[625,13],[634,8],[654,21]]
const stalls=[[590,-28,.42],[521,74,-1.38],[469,562,.22],[605,668,3.1]]
for(const [x,z,a] of stalls){
  const f=frame(x,z,a)
  solids.push(rect(f,2.12,1.14))
  for(const [u,v,type] of [[0,-1.15,'call'],[-.66,1.22,'tea'],[.8,1.34,'talk']]){
    const [x,z]=f(u,v)
    visitors.push({x,z,yaw:v<0?pi+a:a,type})
  }
}
for(const [x,z,yaw,type] of [[644,5,3.1,'photo'],[655,17,-1.37,'listen'],[609,131,-2.6,'photo'],[571,554,-.25,'phone'],[569,554,1.45,'talk'],[638,511,1.5,'talk'],[526,105,2,'phone']])visitors.push({x,z,yaw,type})
solids.push(ring(cx,cz,6.2,24),rect(frame(627,-103),3.15,3.15))
for(const [x,z] of lamps)solids.push(ring(x,z,.12,5))

// Continuous shade along the west and east edges, more open lawns round
// the fountain. Leave the mapped pedestrian loops and flower beds clear.
row([544,-55],[540,9],7)
row([550,-44],[554,15],6)
row([563,-39],[570,-3],4)
row([576,11],[599,23],3)
row([631,-10],[665,-9],4)
row([669,-2],[675,46],5)
row([687,1],[692,42],5)
row([542,-84],[572,-70],4)
row([552,-120],[602,-122],5)
row([572,26],[607,37],4,['bottlebrush','ashoka'])
for(const [x,z] of [[583,-18],[579,4],[562,-49],[653,38],[659,42],[644,35],[589,16],[557,-10],[630,2],[600,12]])tree(x,z,'pipal',.92)
for(const [x,z] of [[584,-46],[631,-39],[572,-20],[566,10],[602,14],[645,15]]){
  const pool=x===645
  for(let j=0;j<24;j++){
    const a=j*pi/12,r=pool?7.2:z< -30?2.2:3.94+.5*Math.cos(4*a)
    tree(x+Math.cos(a)*r,z+Math.sin(a)*r,j%3?'marigold':'rose',.88+.2*Math.sin(j*8),.065)
    if(!(j%4)&&!pool)tree(x+Math.cos(a)*2,z+Math.sin(a)*2,'shrub',.8)
  }
}
function fountain(b,near){
  const h=horizontal(b,[cx,cz]),pink=0xe7a4b2
  const plan=r=>ring(cx,cz,r,48).map(([x,z],j)=>{
    const k=.94-.115*Math.cos(j*pi/6)
    return [cx+(x-cx)*k,cz+(z-cz)*k]
  })
  b.body=body('pool',{colour:0x40716e,depth:.44})
  surface(h,plan(5.58),.51,0x9cc3d0,44)
  const rim=plan(5.67)
  for(let i=0;i<48;i++){
    const p=rim[i],q=rim[(i+1)%48]
    h.wall(p,q,-.36,.62,pink,51)
    h.beam(p,q,.62,.62,.27,pink,50)
    if(!near)continue
    if(i%3===0)h.drum(...p,.62,.128,.7,pink,50,.116,7)
    h.beam(p,q,1.26-.16*Math.cos(i*pi*2/3),1.26-.16*Math.cos((i+1)*pi*2/3),.087,pink,50)
  }
  h.lathe(cx,cz,[[1.1,.5],[1.1,.78],[.64,.97],[.51,1.53],[1.32,1.86],[1.4,2],[.36,1.96],[.28,2.53],[.75,2.86],[.75,2.98],[.14,2.93],[.15,3.28]],0xe6dace,52,24)
  if(near)for(let j=0;j<12;j++){
    const a=j*pi/6
    const pt=t=>[cx+(1.34+t*2.24)*Math.cos(a),cz+(1.34+t*2.24)*Math.sin(a)]
    const y=t=>2+2.18*t-3.72*t*t
    for(let i=0;i<8;i++)h.beam(pt(i/8),pt((i+1)/8),y(i/8),y((i+1)/8),.035,0xbad5e2,56)
  }
}
function tea(b,f,near){
  const {box,line,pot,ball}=craft(b,f)
  box(0,0,2.08,1.08,.24,.66,0x297f81,57)
  box(0,0,2.2,1.16,.9,.1,wood)
  for(const s of signs){
    box(s*.93,0,.065,.068,.97,1.26,iron,56)
    for(const v of signs)ball(.78*s,.48*v,.29,.25,.25,.073,iron,56,9)
    box(s*.59,0,1.25,1.68,2.17,.14,s>0?0xc54530:0xf2c46b,57)
  }
  if(!near)return
  b.lathe(...f(-.69,.08),[[.14,1],[.186,1.06],[.178,1.28],[.13,1.36],[.17,1.39],[0,1.42]],0xd7d3cb,56,12)
  line(-.59,.12,1.12,-.39,.2,1.37,.077,0xcfcac1)
  for(let i=0;i<5;i++)pot(-.32+i*.14,.35,1,.053,.13,0xeac29d,50,7)
  for(let j=0;j<3;j++)for(let i=j;i<6-j;i++)ball(.21+i*.136,.17-j*.12,1.08+j*.103,.087,.088,.079,0xefaf56)
  for(let i=0;i<11;i++)box(-.77+i*.15,-.38,.134,.054,1.79+.08*Math.sin(i),.255,[0xedbe48,0xd83d23,0x49814d][i%3],50)
}
// The 2020 pair at the entrance. Keep the centre walk clear between them.
const ticket=frame(606.7,-54.7,.42)
solids.push(rect(ticket,2.14,1.67))
for(const pos of [[584,-46],[631,-39]])solids.push(ring(...pos,1.23,10))
function entry(b,near){
  const {box,panel}=craft(b,ticket)
  box(0,0,2.14,1.67,.02,2.48,0xe9b49e,59)
  for(const s of signs){
    panel(0,s*.85,1.79,1.12,1.01,0x98b9bf,64,4)
    box(0,s*.91,1.95,.32,1.01,.11,0x264e47,56)
  }
  box(0,0,2.65,2.21,2.5,.36,0x398471,57,.87)
  for(const [x,z,a,bust] of [[584,-46,-2.16,false],[631,-39,2.21,true]]){
    const f=frame(x,z,a),{box,line,ball}=craft(b,f),c=0x56473e
    b.drum(x,z,.021,1.23,.29,0xf1a993,54,1.1,10)
    box(0,0,1.39,1.31,.31,1.16,0x996754,53,.92)
    box(0,0,1.52,1.43,1.47,.16,0xe2c0a3,54)
    box(0,.672,.71,.077,.67,.43,brass,56)
    const y=bust?1.64:2.72
    if(!bust)for(const s of signs){
      line(s*.17,0,1.62,s*.18,0,y,.235,c)
      ball(s*.17,.089,1.72,.13,.076,.23,c,56)
      line(s*.39,0,y+.55,s*.45,.25,y+.1,.16,c)
      line(s*.45,.25,y+.1,s*.04,.41,y+.39,.16,c)
    }
    box(0,0,.84,.54,y-.15,.74,c,56,.84)
    ball(0,.01,y+.61,.41,.19,.24,c,56)
    ball(0,.04,y+.95,.207,.297,.23,c,56,10)
    if(bust)box(0,.013,.46,.46,y+1.09,.19,c,56,.88)
    else ball(0,-.042,y+1.22,.131,.103,.132,c,56)
    if(near){
      ball(0,.253,y+.933,.056,.09,.066,c,56)
      for(const s of signs)line(.16*s,.21,y+.68,0,.293,y+.42,.037,brass)
    }
  }
}
function memorial(b){
  const f=frame(627,-103,.22),{box,line,ball}=craft(b,f),c=0x544e44
  box(0,0,3.1,3.1,0,.44,0xb9aca4,54)
  box(0,0,2.42,2.42,.44,2.25,0x876353,53,.8)
  box(0,0,2.28,2.28,2.69,.23,0xcab69e,54)
  box(0,1.17,.83,.08,1.32,.72,brass,56)
  for(const s of signs){
    line(.22*s,0,2.9,.16*s,0,4.2,.29,c)
    line(.41*s,0,5.03,.53*s,.24,4.19,.23,c)
  }
  box(0,0,.94,.61,3.91,1.32,c,56,.88)
  ball(0,.03,5.51,.26,.35,.29,c,56,10)
  box(0,.03,.56,.53,5.71,.25,c,56,.83)
}
export function* garden(b,near){
  surface(b,park,.031,0xc4e2ae)
  for(const loop of [...parkWalks,...beds]){
    for(let i=0;i<loop.length;i++)strip(b,loop[i],loop[(i+1)%loop.length],loop===parkWalks[2]?2.35:4.18,.082,0xe4ceb5)
    yield
  }
  for(const [p,q] of [[[607,-42],[612,-54]],[[618,16],[636,15]],[[654,15],[678,14]],[[588,37],[579,-8]],[[579,-8],[601,-18]]])strip(b,p,q,3,.083,0xe4ceb5)
  fountain(b,near)
  memorial(b)
  entry(b,near)
  yield
  for(const [x,z] of lamps)lamp(b,x,z)
  furniture(b,near,0)
  yield
  swings(b)
}
export function furniture(b,near,area){
  const zone=z=>z>400?2:z>60?1:0
  for(const [x,z,a] of benches){
    if(zone(z)!==area)continue
    const {box}=craft(b,frame(x,z,a))
    for(const s of signs){
      box(.82*s,0,.11,.49,0,.46,iron,56)
      box(.82*s,-.22,.075,.076,.4,.59,iron,56)
    }
    for(let i=0;i<3;i++)box(0,.16-i*.16,2.14,.145,.43,.069,wood)
    for(let i=0;i<2;i++)box(0,-.22,2.14,.069,.654+i*.174,.145,wood)
  }
  for(const [x,z,a] of stalls)if(zone(z)===area)tea(b,frame(x,z,a),near)
}
function swings(b){
  // Children's swings in the western grove.
  const {line,box}=craft(b,frame(580,-7,.21))
  line(-2.4,0,2.89,2.4,0,2.89,.13,0x397481)
  for(const s of signs){
    for(const t of signs){
      line(2.32*s,1.06*t,0,2.32*s,0,2.88,.1,0xbe4c39)
      line(s+.36*t,0,2.88,s+.36*t,0,.61,.035,iron)
    }
    box(s,0,.86,.46,.56,.09,0xe1b543,50)
  }
}
for(const s of signs)solids.push(rect(frame(580,-7,.21),.14,2.18,2.32*s))
