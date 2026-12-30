// One continuous walk, two streaming areas. See docs/lakeside-path.md for
// reference dates, site interpretations and the parts still to verify.
import {rect,site} from './site.js'
import {frame,craft,pi,signs,hash,dim,rod,layers,someone,bulbs,slack,boat,ferry,mooring,parasol} from './lakeside-kit.js'
import {walk,stepping,lamp,head,seat,grass,bankLevel} from './walk.js'
import {hall,highTide,lakeYard,pair,slates} from './sheds.js'
import {lookout} from './lookout.js'
import {swingFrame as swing} from '../swings.js'
const W=pi/2
// Only the footprint and the place points are mapped. The front extensions,
// divisions of the sheet-roofed row and all its seating are inferred.
const tide=frame(-1243.6,-109.2,W),yard=frame(-1253.2,-138.55,W-.0107)
// Pot rims at the tea stand and the hatches. Use the same points for steam.
const kitchens=[[...tide(-3.01,5.7),1.36],[...tide(7.6,6.3),1.26],[...yard(-4.73,2.04),1.26]]
const buildings=[
  [415115124,[[-1243.6,-118.3],[-1235.7,-118.3],[-1236.1,-100],[-1243.6,-100.1]]],
  [415115183,[[-1244.3,-148],[-1244.1,-129.3],[-1253.1,-129.2],[-1253.3,-147.9]]]
]
const tables=[
  [-1258.04,-143.59,.04,'yard'],[-1258.12,-140.45,-.025,'yard'],[-1257.86,-137.24,.015,'yard'],
  [-1258.69,-133.65,.04,'dark'],[-1258.58,-130.8,-.026,'dark'],
  [-1254.78,-116.8,.055,'tide'],[-1251.32,-115.75,-.035,'tide'],[-1254.46,-113.1,-.035,'tide'],
  [-1254.91,-120.35,.046,'tide'],[-1250.46,-120.45,-.09,'tide']
].map(([x,z,a,kind])=>[frame(x,z,a),kind])
const trestle=frame(...swing.at,swing.heading)
const poles=[[-1256.96,-121.61],[-1256.36,-115.49],[-1255.9,-110.4]]
// Stand back from both the walkway and the lane that joins it by the stair.
const menus=frame(-1261.99,-159.12,2.39),lowBench=frame(-1262.64,-155.63,1.414)
function cafes(solids,visitors,trees){
  solids.push(...buildings.map(b=>b[1]),rect(tide(4.33,3.1),9.4,6.2,W),rect(tide(-4.75,1.9),8.62,3.8,W),
    rect(tide(-1.24,5.83),1.32,.18,W),rect(tide(-2.94,5.7),1.78,.7,W),
    rect(yard(0,.96),18.22,1.94,yard.a),rect(yard(-8.52,4.17),1.03,4.16,yard.a))
  for(const s of signs)solids.push(rect(trestle(s*1.58,0),.21,2.23,trestle.a))
  solids.push(rect(menus(0,0),2.51,.55,menus.a),rect(lowBench(0,0),1.44,.48,lowBench.a))
  for(let i=-3;i<=3;i++)trees.push([...lowBench(i*.82,-1.12),'hedge',.86+.05*hash(i),.02,lowBench.a])
  for(const [i,[f]] of tables.entries()){
    solids.push(rect(f(0,0),1.5,2.39,f.a))
    if(i===2||i===8)continue
    visitors.push(someone(f,.17,-.94,i%2?'talk':'tea',{seat:.45,level:.04,fixed:true,night:true}))
    if(i%3!==0)visitors.push(someone(f,-.09,.94,'listen',{turn:pi,seat:.45,level:.04,fixed:true,night:true}))
  }
  for(const [x,z] of poles){
    solids.push(rect([x,z],.26,.26))
    trees.push([x,z,'marigold',.76,.36])
  }
  visitors.push(someone(tide,-2.6,6.82,'call',{turn:pi,night:true}),someone(tide,4.44,7.5,'phone',{turn:pi,night:true}),
    someone(yard,-5.85,3.41,'phone',{turn:pi,night:true}),someone(yard,5.3,2.81,'call',{turn:pi,night:true}))
}
function* drawCafes(b,near){
  hall(b,buildings[0][1],2.77,0x696666)
  hall(b,buildings[1][1],2.79,0x48627b)
  highTide(b,tide,near)
  yield
  lakeYard(b,yard,near)
  yield
  for(let i=0;i<poles.length;i++){
    const p=poles[i],a=i===0?2.84:3.12
    rod(b,p,.02,p,a+.06,.033,0x35383b,50,.033,5)
    b.drum(...p,.02,.135,.34,0xa35234,50,.193,near?9:5)
    if(near){
      const q=i<2?tide(-8.87+6.7*i,4.82):tide(.08,6.31)
      bulbs(b,q,i<2?2.7:3.31,p,a,9,.31,.72)
      if(i)bulbs(b,poles[i-1],i===1?2.84:3.12,p,a,7,.23,.71)
    }
  }
  if(near){
    slates(b,frame(-1251.49,-110.27,W-.46),2,15)
    slates(b,menus,3,22)
    const {box}=craft(b,lowBench)
    box(0,0,1.44,.48,.43,.047,0xa64730,30)
    for(const s of signs)for(const t of signs)box(s*.59,t*.186,.044,.044,.01,.42,0x873f2b,50)
    for(const [x,z,y] of kitchens.slice(1)){
      b.drum(x,z,1.125,.17,y-1.125,0xa19580,56,.178,8)
      b.drum(x,z,y-.01,.16,.013,0x936a42,50,.16,8)
    }
  }
  yield
  for(const [i,[f,kind]] of tables.entries()){
    pair(b,f,kind,i,near)
    if(i===6)parasol(b,f,0,0,.02,1.43,4,true,2.44)
    if(i%4===3)yield
  }
}

// Bow towards the shore. A metre of water between each bow and the bank,
// with clear stretches for walking down between the groups.
const moored=[-197,-194.6,-191.8,-172.6,-169.6,-155.4,-152.8,-150.1,-135.4,-132.8,-110.3,-107.9,-105.2,
  -86.3,-83.7,-80.8,-71.5,-47.8,-45.5,-43.2,-25.2,-22.5,-20.2,-13.8,
  2.1,4.73,7.1,21.8,24,26.2,44.1,46.3,53.9,56.5,58.7,70.1,72.3,74.6,
  81.4,84,86.3,97.4,99.6,101.8,104.1,111.6,113.9,116.1,118.3,120.6,122.9,125.2,
  130.7,133,135.2,137.4,139.7,142,144.3,146.6]
// The white twin floats sit in a second row behind the open boats.
const roofs=[[-177.3,6.3,.15],[-124.8,7.4,-.27],[-92.6,15,.87],[-77.1,13.4,-.9],[-65.4,15.1,.94],[-32.6,7.7,-.36],
  [13.7,6.2,.1],[50,7.3,.23],[90.5,6.1,-.15],[108,7.4,.12],[128.1,6.8,-.03]]
export function* boats(b,bank,z0,z1,near){
  const rich=near&&globalThis.galliLevel!==0
  for(const [i,z] of moored.entries()){
    if(z<z0||z>=z1||!near&&i%3===0)continue
    // The later groups splay out towards the lake. Keep an open channel
    // next to the water buffaloes and leave the fire circle clear.
    const a=-W+(z>110?.22*Math.sin(z*.49):.33*(hash(i*3)-.5)),p=[bank(z)-3.76-.31*hash(i),z]
    const paint=z>68?[0,0,6,0,1,0,0,3,0]:[0,6,1,0,3,5,4]
    boat(b,p,a,i+74,rich,0,{paint:paint[i%paint.length],distant:!near,moored:true})
    if(near){
      const q=[bank(z)+.59,z]
      mooring(b,q,0,.51)
      slack(b,q,.39,frame(...p,a)(0,2.84),.53,.13,4)
    }
    if(i%3===2)yield
  }
  for(const [z,d,turn] of roofs)if(z>=z0&&z<z1){
    const p=[bank(z)-d,z],a=-W+turn
    ferry(b,p,a,8,rich,0,true,!near)
    if(near){
      const q=[bank(z)+.42,z]
      mooring(b,q,0,.57)
      for(const s of signs)slack(b,q,.41,frame(...p,a)(s*.98,3.38),.57,.18,4)
    }
    yield
  }
}
// z, heading and scale. Turn the longest sprays out over the bank so
// neither foliage model sweeps across the paving in a gust.
const willows=[
  [-201,4.33,1.06],[-194.4,4.74,1.11],[-187.2,4.98,0.86],[-179,4.78,1.24],[-172.4,4.06,0.92],
  [-166.1,3.63,0.83],[-159.9,4.11,1.25],[-151.4,4.19,1.16],[-144.2,4.76,1.24],[-137.7,3.89,1.2],
  [-131.1,3.82,0.85],[-124.3,4.97,0.86],[-110.8,4.79,1.07],[-104.9,3.5,0.79],[-98.2,4.6,1.03],
  [-91.4,4.01,0.9],[-84.3,4.25,0.84],[-77.9,4.15,1.21],[-70.7,3.63,0.86],[-64.4,4.95,0.86],
  [-49.3,4.73,1.21],[-43.6,3.71,1.02],[-37.1,5.09,0.89],[-28.9,3.98,1.15],[-21.6,3.61,1.14],
  [-14.3,5.16,0.86],[-8.35,4.91,0.91]
]
export const postZ=[-198.4,-180,-162,-143.5,-125.1,-106.9,-87.8,-68.57,-49.46,-30.2,-11.8,7.2,26,44,63,82,103,123,144]
const benchZ=[-191,-174.6,-157.4,-129.1,-96.4,-81.4,-67.36,-44.7,-33,-17.4]

// A timber raft on blue drum floats. The small landing and its loose boards
// are an interpretation of the shoreline photo, not a new boat trip.
const raftZ=-89.9,deck=.34
function pontoon(b,x,near){
  const z=raftZ,wood=0x978574
  for(const side of signs)for(const off of [-.97,0,.97]){
    const q=[x+side*1.12,z+off]
    b.drum(...q,-.26,.39,.53,0x286fb4,50,.39,near?10:5)
    if(near)b.drum(...q,.136,.405,.037,0x215d99,50,.405,10)
  }
  for(const s of signs)b.box(x+s*1.07,z,.17,2.78,.26,.038,0x51473e,0,30)
  const n=near?10:1
  for(let i=0;i<n;i++)b.box(x-1.55+3.1*(i+.5)/n,z,3.1/n-.009,2.81,.295,.045,dim(wood,.87+.29*hash(i)),0,30,30)
  b.box(x+3.68,z,.22,.94,0,.284,0x665649,0,30,30)
  for(const s of signs){
    b.box(x+2.7,z+s*.235,2.35,.462,.281,.059,wood,0,30,30)
    if(near){
      const peg=[x+3.77,z+s*1.65]
      b.drum(...peg,0,.055,.32,0x665649,30,.055,6)
      rod(b,[x+1.29,z+s*1.19],.34,peg,.26,.019,0x927353,30,.019,4)
    }
  }
}

export function promenade(edge,bank,shore){
  const raftX=bank(raftZ)-2.55
  const posts=postZ.map(z=>[edge(z)+2.02,z])
  function part(north,name,ne,at,radius,z0,z1,stop){
    const here=z=>z>=z0&&z<z1
    const trees=willows.filter(([z])=>here(z)).map(([z,a,s])=>[edge(z)-3.92-hash(z)*1.06,z,'willow',s,.018,a])
    const benches=benchZ.filter(here).map(z=>frame(edge(z)-2.31,z,W-.11))
    const lamps=posts.filter(p=>here(p[1]))
    const visitors=[],solids=lamps.map(p=>rect(p,.33,.33))
    for(const [i,f] of benches.entries()){
      solids.push(rect(f(0,-.035),1.74,.51,f.a))
      visitors.push(someone(f,-.38,.005,i%2?'phone':'read',{seat:.45,level:.036,fixed:true,night:true}))
      if(i%2===0)visitors.push(someone(f,.37,.005,'talk',{seat:.45,level:.036,fixed:true,night:true}))
    }
    if(north)cafes(solids,visitors,trees)
    else{
      solids.push(...lookout.solids)
      visitors.push(...lookout.visitors)
      trees.push(...lookout.trees)
    }
    function* draw(b,near){
      yield* walk(b,edge,bank,shore,z0,z1,near)
      for(const p of lamps)lamp(b,p,near,north||p!==lamps.at(-1)?posts[posts.indexOf(p)+1]:null)
      for(const f of benches)seat(b,f,near)
      if(!north)pontoon(b,raftX,near)
      if(north&&near)for(const [z,x] of [[-145.62,-1255.52],[-135.5,-1255.9],[-109.01,-1249.96],[-101.41,-1249.86]])
        stepping(b,edge,z,x)
    }
    // Throw light out onto the gravel from the open hatches. Share the
    // existing near street-light map with the lamps on the other side.
    const pathLights=lamps.map(head)
    if(north)for(const [x,z] of [[-1257,-145],[-1257,-140],[-1258,-132],[-1254,-118],[-1253,-113],[-1254,-106],[-1254,-102]])
      pathLights.push({x,z,y:2.4,hidden:true,look:1,seed:.3,wide:21})
    const p=site(name,ne,at,radius,[edge(stop),stop,'Foot path'],(b,near)=>{for(const _ of draw(b,near)){}},{
      flood:[0,0],trees,visitors,solids,near:61,fieldGrass:grass(edge,bank,z0,z1),pathLights,ids:north?buildings.map(a=>a[0]):[],
      grassyBank:(x,z)=>here(z)&&Math.abs(x-bank(z))<.1,
      floor(x,z){
        if(!here(z))return null
        if(Math.abs(x-edge(z))<1.19)return .064
        if(north)return bankLevel(x-bank(z),z)
        const d=Math.abs(z-raftZ),u=x-raftX
        if(d<1.398&&Math.abs(u)<1.55||d<.46&&u>1.5&&u<=3.87)return deck
        return lookout.floor(x,z)??bankLevel(x-bank(z),z)
      }
    })
    if(north){
      // The life pack reuses these pot locations for steam. Pairs linger
      // beside the counters, on the gravel and at the moorings, off the walk.
      p.kitchens=kitchens
      p.supper=[
        [-1255.03,-103.06,.86],[-1254.19,-103.91,-2.32],
        [-1260.83,-146.89,2.42],[-1260.04,-146.15,-.86],
        [bank(-112.3)+1.48,-112.3,-2.27],[bank(-113.43)+1.86,-113.43,-2.74],
        [-1251.49,-101.83,1.44],[-1251.04,-102.7,1.75],
        [-1260.01,-140.55,2.66],[-1259.68,-139.56,-.47],
        [-1252.31,-111.4,.56],[-1251.82,-112.18,-2.53],
        [bank(-129.68)+1.04,-129.68,-1.19],[bank(-128.94)+1.86,-128.94,-.92]
      ]
    }
    p.draw.steps=draw
    const feature=function*(b,near){
      if(north)yield* drawCafes(b,near)
      else lookout.draw(b,near,bank)
    }
    const [centre,size]=north?[[-1249,-124],31]:[[-1265,-56],14]
    return layers(p,[
      [centre,size,54,b=>feature(b,true),b=>feature(b,false)],
      [[bank(at[1])-4,at[1]],radius,38,b=>boats(b,bank,z0,z1,true),b=>boats(b,bank,z0,z1,false)]
    ])
  }
  return [
    part(true,'Lakeside Cafés','लेकसाइड क्याफे',[-1267,-150],65,-206,-94,-131),
    part(false,'Phewa Lake Love Garden','फेवाताल',[-1261,-50],54,-94,-6,-56)
  ]
}
