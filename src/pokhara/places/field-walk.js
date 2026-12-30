// The open stretch between Love Garden and the ghat. Source dates, observed
// forms and estimated intervals are recorded in docs/lakeside-path.md.
import {rect,site} from './site.js'
import {frame,craft,pi,signs,hash,dim,rod,layers,someone,buffalo,net,netHeap,catchOf,board,parasol} from './lakeside-kit.js'
import {walk,lamp,cables,head,seat,grass,bankLevel} from './walk.js'
import {postZ,boats} from './promenade.js'
import {path} from '../life/places.js'

const W=pi/2,white=0xe2e3df,slate=0x475967,wood=0x705044,steel=0xaeb9c1
const here=(edge,z,dx)=>frame(edge(z)+dx,z,Math.atan2(1,edge(z+.5)-edge(z-.5)))
// A round recess off the path, open on the land side. The low wall stops
// short of its ends. The outer rail and curved seat share a set of posts.
const arc=(f,a,r)=>f(r*Math.sin(a),r*Math.cos(a))
function bay(b,f,roof,near){
  const p=f(0,0),fine=near&&globalThis.galliLevel!==0,n=fine?12:6
  const count=near?20:10,rim=Array.from({length:count},(_,i)=>arc(f,i*2*pi/count,1.66))
  for(let i=0;i<count;i++)b.wall(rim[i],rim[(i+1)%count],0,.115,0xbcb6a7,49)
  b.flat(rim,.115,0xbdbab0,49,Array.from({length:count-2},(_,i)=>[0,i+1,i+2]).flat(),2)
  if(roof){
    rod(b,p,.11,p,2.94,.066,white,56,.054,near?7:4)
    if(near)b.drum(...p,.115,.135,.17,0x92918c,49,.1,7)
    // Flat facets with seams, a shallow rolled eave and a small cap.
    for(let i=0;i<8;i++){
      const a=i*pi/4,e=a+pi/4,q=arc(f,a,1.95),r=arc(f,e,1.95)
      b.quad([[q,2.37],[r,2.37],[arc(f,e,.22),2.97],[arc(f,a,.22),2.97]],dim(slate,.92+hash(i)*.16),57,1.2,.9)
      b.wall(q,r,2.29,2.37,slate,50)
      if(!near)continue
      rod(b,q,2.37,p,3.07,.018,0x838d8e,56,.018,4)
      rod(b,p,2.34,arc(f,a,1.03),2.64,.023,white,56,.021,4)
      if(fine)for(let j=1;j<9;j++){
        const at=(a,c)=>a.map((x,k)=>x+(c[k]-x)*j/9)
        b.beam(at(q,r),at(arc(f,a,.22),arc(f,e,.22)),2.38,2.98,.012,0x647380,56)
      }
    }
    b.lathe(...p,[[.28,2.96],[.105,3.09],[.04,3.09],[0,3.24]],slate,56,8)
  }
  for(let i=0;i<=n;i++){
    const a=4.4*(i/n-.5),q=arc(f,a,1.54)
    if(i%(n/6)===0){
      rod(b,q,.11,q,1.07,.032,white,56,.032,4)
      if(near){
        const u=arc(f,a,1.12)
        rod(b,u,.11,u,.53,.023,white,56,.023,4)
        rod(b,u,.49,q,.49,.025,white,56,.025,4)
      }
    }
    if(i===n)break
    const e=a+4.4/n,r=arc(f,e,1.54)
    if(near){
      rod(b,q,1.065,r,1.065,.039,white,56,.039,5)
      rod(b,q,.68,r,.68,.025,white,56,.025,4)
      if(fine)rod(b,q,1.097,r,1.097,.015,slate,56,.015,4)
    }else b.wall(q,r,1,1.07,white,50)
    if(roof&&(i===n/2-1||i===n/2))continue
    const d=i%(n/3)===0?a+.055:a,t=(i+1)%(n/3)===0?e-.055:e
    const m=fine?3:1
    for(let j=0;j<m;j++){
      const l=1.05+j*.42/m,h=l+.42/m-.012
      b.flat([arc(f,d,l),arc(f,t,l),arc(f,t,h),arc(f,d,h)],.562,dim(wood,1+.06*j),30)
    }
    if(near){
      b.wall(arc(f,d,1.05),arc(f,t,1.05),.51,.562,wood,30)
      if(!roof)b.wall(arc(f,d,1.49),arc(f,t,1.49),.77,.91,wood,30)
    }
  }
}

// The two small yellow-topped displays have rows of pictures, suggested
// here by scraps of colour on white card. No photographs or real names.
function display(b,f,y){
  const {box,panel}=craft(b,f)
  box(0,0,.78,.06,y,1.21,white,50)
  for(const s of signs)box(s*.28,-.04,.047,.17,y,.047,slate,50)
  panel(0,.036,.74,y+1,.192,0xe4b936)
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){
    const x=(j-1.5)*.174,h=y+.03+i*.193,k=11*i+7*j
    panel(x,.037,.159,h,.18,[0x663431,0x425779,0x846c43,0x315c53,0x693e67][k%5])
    if(globalThis.galliLevel===0)continue
    panel(x,.042,.083,h+.012,.069,[0xe0956d,white,0xab3f35][k%3])
    panel(x+.03*(hash(k)-.5),.043,.051,h+.081,.059,0xd2ad8f)
  }
}

// The western side of the field follows way 257763927. The widths of
// the worn shoulder and the gates in the wire fence are visual estimates.
const fence=[[-1247,21.6],[-1259.6,43.7],[-1257.6,104.2],[-1260.4,159.4]]
function boundary(z){
  if(z<21.6)return -1244.2-2.8*z/21.6
  const i=z<43.7?0:z<104.2?1:2,a=fence[i],b=fence[i+1]
  return a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1])
}
function railing(b,a,e,near){
  const length=Math.hypot(e[0]-a[0],e[1]-a[1]),n=Math.ceil(length/3.35)
  if(!near){
    b.wall(a,e,1.24,1.29,0x647166,50,length,1)
    return
  }
  b.box((a[0]+e[0])/2,(a[1]+e[1])/2,length,.18,0,.215,0xaaa695,Math.atan2(e[1]-a[1],e[0]-a[0]),53,49)
  for(let i=0;i<=n;i++){
    const q=a.map((x,j)=>x+(e[j]-x)*i/n)
    rod(b,q,0,q,1.43,.042,0x5a6d63,56,.032,4)
    if(i%4===0)b.drum(...q,0,.105,.29,0xb0afa6,49,.09,5)
  }
  for(const y of [.28,.63,.93,1.26])b.beam(a,e,y,y,.015,0x55544a,56)
}

// Beside the field, a row of seats under a curved sheet roof, with a
// narrower sign shelter further north. Both face the lake.
const covered=f=>Math.abs(f(0,0)[1]-105.3)<3.5
const shade=frame(-1261.74,105.3,W),sign=frame(-1261.57,95.3,W)
function canopy(b,near){
  const {box}=craft(b,shade),n=near?9:3
  box(0,0,7.54,2.05,0,.155,0xc6bfb1,49)
  for(const s of signs){
    for(const v of [-.72,.72])box(s*3.38,v,.08,.08,0,2.24,white,56)
    box(s*3.38,0,.1,1.63,2.12,.08,0x547591,56)
    box(s*3.38,-.67,.18,.2,0,.32,0xb3afa6,49)
  }
  for(let j=0;j<n;j++){
    const line=(u,i)=>[shade(u,2.1*(i/n-.5)),2.15+.53*Math.sin(pi*i/n)]
    b.quad([line(-3.59,j),line(3.59,j),line(3.59,j+1),line(-3.59,j+1)],j===0||j===n-1?0x337fb7:0xbfd6dc,57,4,1)
    if(near)for(const u of [-3.4,-1.2,1.2,3.4]){
      const [p,h]=line(u,j),[q,k]=line(u,j+1)
      rod(b,p,h,q,k,.028,0x397eb4,56,.028,4)
    }
  }
  box(0,-.735,6.78,.04,1.15,.06,white,56)
  const g=craft(b,sign)
  for(const s of signs)g.box(s*1.42,0,.07,.07,0,2.24,slate,56)
  g.box(0,0,2.92,.11,.9,1.16,0x2d414b,50)
  g.box(0,0,3.34,.96,2.25,.08,0x35597b,57)
  if(near){
    for(const s of signs)g.panel(.68*s,.06,1.2,1.03,.89,0x9fb5af)
    for(let j=0;j<12;j++)g.panel(-.69,.065,.74+.27*hash(j),1.16+.058*j,.018,0x45576a)
    for(const s of signs)g.box(s*1.27,0,.05,.9,2.16,.1,slate,56)
  }
}

// Two gaps either side of a narrow divider. The open leaf beside the
// surveyed centreline folds back so two walkers still pass at the gate.
const gate=frame(-1270.29,150.64,-.055),piers=[[-4.45,.84],[-1.65,.39],[1.93,.84]]
const threshold=[[-1.28,-.83,.186],[-.83,1.1,.302],[1.1,1.55,.184]]
function gateLevel(x,z){
  if(z<148.8||z>152.7)return null
  const dx=x+1270.29,dz=z-150.64,c=Math.cos(gate.a),s=Math.sin(gate.a)
  if(Math.abs(dx*c+dz*s+1.26)>3.59)return null
  const v=dz*c-dx*s
  for(const [a,e,h] of threshold)if(v>=a&&v<e)return h
  return null
}
function entrance(b,near){
  const {box,line,ball}=craft(b,gate)
  for(const [a,e,h] of threshold)box(-1.26,(a+e)/2,7.18,e-a,0,h,0x86857f,49)
  for(const [u,w] of piers){
    box(u,0,w,1.29,0,2.42,0x777977,49)
    if(near)for(let j=0;j<15;j++){
      const y=.307+j*.142,n=w>.5?2:1
      for(const s of signs){
        const n1=n===2&&j%2?3:n
        for(let i=0;i<n1;i++)box(u+w*((i+.5)/n1-.5),s*.653,w/n1-.011,.034,y,.13,dim(0xc6bfb1,.81+.34*hash(i*3+j+u)),49)
        for(let i=0;i<4;i++)box(u+s*(w/2+.009),.32*(i-1.5),.032,.31,y,.13,dim(0xb2aa9e,.85+.32*hash(i-j+u)),49)
      }
    }
  }
  for(const [x,d] of [[-3.88,1.22],[-1.9,1.06],[-1.36,1.31],[1.38,1.28]]){
    const g=craft(b,frame(...gate(x,0),gate.a+W)),n=near?7:3
    for(const h of [.37,.97,1.59,2.21])g.box(d/2-.6,0,d,.064,h,.061,white,56)
    for(let i=0;i<=n;i++)g.box(d*i/n-.6,0,.045,.045,.36,1.91,white,56)
  }
  for(const u of [-4.64,-2.33]){
    for(let j=0;j<=3;j++)box(u,-.81-1.62*j,.06,.06,.03,1.28-.08*j,steel,56)
    for(const y of [.76,1.31])line(u,-.81,y,u,-5.67,y-.24,.048,steel,56)
  }
  if(!near)return
  // Blue wheelchair plaque on the stone facing north.
  const x=1.93,z=-.699
  box(x,z+.01,.79,.035,1.55,.67,0x2864a7,50)
  ball(x+.047,z-.017,2.055,.042,.042,.012,white,50)
  for(const [u,y,v,h] of [[.04,2,.01,1.85],[.01,1.85,-.1,1.85],[-.1,1.85,-.15,1.755],[-.15,1.755,-.19,1.765]])
    line(x+u,z-.021,y,x+v,z-.021,h,.024,white)
  for(let i=0;i<10;i++){
    const a=i*.45
    line(x+.046+.108*Math.cos(a),z-.02,1.815+.108*Math.sin(a),x+.046+.108*Math.cos(a-.45),z-.02,1.815+.108*Math.sin(a-.45),.022,white)
  }
}

const fish=frame(-1264.42,129.2,W),kiosk=frame(-1262.16,124.7,W)
function stall(b,near){
  // Keep the fish seller from the previous scene. The shed and umbrella
  // are visible in the panorama, the day's wares cannot be distinguished.
  const g=craft(b,kiosk)
  g.box(0,0,4.46,2.36,0,2.36,0x506e80,57)
  g.box(0,.6,4.88,3.87,2.37,.13,0x9a4d31,57)
  g.panel(0,1.2,3.82,.91,1.23,0x302d29)
  g.box(0,1.34,4.22,.37,.89,.085,0xa28b6f,30)
  for(const s of signs)g.box(s*2.11,2.19,.07,.07,0,2.38,slate,56)
  g.box(2.5,1.48,.7,.11,0,1.43,0xe3e0d9,50)
  if(!near)return
  for(let i=0;i<10;i++){
    g.panel(2.5,1.545,.44+.13*hash(i),.28+i*.1,.032,i%4?slate:0xaf432d)
    g.box(-1.84+.178*i,1.32,.112,.135,.98,.19+.17*hash(3*i),[0xc78a44,0x406c57,0x72544c][i%3],50)
  }
  const {box}=craft(b,fish)
  for(const s of signs)for(const t of signs)box(s*.9,t*.35,.07,.07,0,.7,0x7d6a55,50)
  box(0,0,2,.9,.7,.05,0x9c8a72,50)
  if(globalThis.galliLevel!==0)for(const u of [-.6,.25])catchOf(b,fish,u,.05,.75)
  box(.8,-.1,.26,.26,.75,.22,0x3f6f7a,50)
  b.drum(...fish(.8,-.1),.97,.14,.02,0xb9bcbc,56,.16,10)
  board(b,fish,'ताजा माछा',0,.47,.38,1.3,0x2c5f7d,0xf6ecd2)
  parasol(b,fish,0,-.6,0,1.67,2,true,2.32)
}

// The two crown meshes and their wind bend stay off the paving (promenade-check).
const willows=[
  [-3.38,4.13,0.98],[4.8,3.96,1.1],[14.21,4.56,0.92],[22.5,4.48,0.82],
  [28.72,3.75,1.05],[38.33,4.42,1.13],[49.56,4,0.96],[59.1,4.27,1.08],
  [67.85,3.72,0.94],[76.55,4.28,0.99],[89.63,4.11,1.06],[95.77,4.54,1.15],
  [104.65,4.01,1.17],[114.83,4.67,0.81],[126.98,3.91,0.92],[131.22,3.8,0.98],
  [140.41,4.01,0.84],[146.14,4.69,0.89]
]
const bays=[[.39,1],[9.8,1],[18.36,0],[33.14,1],[44.68,1],[54.4,0],[72.81,1],
  [85.09,1],[100.16,1],[109.71,0],[121.7,1],[135.71,1]]
const herd=[[-1245.7,18.94,.93],[-1245.28,26.8,-.74]]
const goal=frame(-1251.12,47.25),rack=frame(-1262.76,72.09,W)
export function fieldWalk(edge,bank,shore){
  const posts=postZ.map(z=>[edge(z)+2.02,z])
  function part(first,name,ne,at,radius,z0,z1,stop){
    const local=z=>z>=z0&&z<z1
    const trees=willows.filter(([z])=>local(z)).map(([z,a,s])=>{
      // Leave room on the lake side of the gate's long handrails.
      const x=edge(z)-4.25-.94*hash(z)-(z>144?.79:0)
      return [x,z,'willow',s,(bankLevel(x-bank(z),z)??.036)-.018,a]
    })
    const lamps=posts.filter(([,z])=>local(z))
    const visitors=[],solids=lamps.map(p=>rect(p,.33,.33))
    const photos=first?frame(edge(6.99)-2.5,6.99,-W+.38):frame(-1263.91,131.48,W-.34)
    if(!first)solids.push(rect(photos(0,0),.78,.19,photos.a))
    const alcoves=bays.filter(([z])=>local(z)).map(([z,roof])=>[here(edge,z,-3.87),roof])
    for(const [i,[f,roof]] of alcoves.entries()){
      if(roof)solids.push(rect(f(0,0),.17,.17))
      for(let j=0;j<6;j++){
        const a=4.4*(j/6-.5),e=a+4.4/6
        solids.push([arc(f,a,1.07),arc(f,e,1.07),arc(f,e,1.58),arc(f,a,1.58)])
      }
      if(i%3!==2){
        const a=i%2?-1.47:1.47
        visitors.push(someone(f,Math.sin(a)*1.23,Math.cos(a)*1.23,i%2?'talk':'phone',
          {level:.115,seat:.447,fixed:true,night:true,turn:pi-a}))
      }
    }
    // Interrupt the sitting wall at the bays, the campfire, the corn cart
    // and short passages for reaching boats between groups of trees.
    const gaps=[...bays.map(([z])=>[z,1.84]),[25.3,1.12],[47.5,1.04],[63.56,1.76],[80.83,1.88],[92.06,1.04],[116.72,.96],[143.3,1.07]]
    const cuts=[z0,...[...gaps.flatMap(([z,w])=>[z-w,z+w]),...path.map(q=>q[1])].filter(z=>z>z0&&z<Math.min(144.46,z1)),Math.min(144.46,z1)].sort((a,b)=>a-b)
    const wall=[]
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],e=cuts[i],z=(a+e)/2
      if(gaps.some(([u,w])=>Math.abs(z-u)<w))continue
      const dx=edge(e)-edge(a),l=Math.hypot(dx,e-a),p=[(edge(a)+edge(e))/2-2.48,z],angle=Math.atan2(e-a,dx)
      solids.push(rect(p,l,.39,angle))
      wall.push([p,l,angle])
      if(first)for(const t of [28.1,50.2,51.04,60.4])if(t>a+.36&&t<e-.36){
        visitors.push(someone(here(edge,t,-2.54),0,0,'listen',{seat:.294,level:.036,fixed:true,night:t===50.2}))
      }
    }
    const boundaryParts=first?[[1.3,16.35],[21.6,43.7],[43.7,52.44],[56.11,78]]:[[78,101.46],[104.81,136],[143.8,159]]
    const wire=boundaryParts.map(range=>range.map(z=>[boundary(z),z]))
    for(const [a,e] of wire)solids.push(rect(a.map((u,i)=>(u+e[i])/2),Math.hypot(e[0]-a[0],e[1]-a[1]),.05,Math.atan2(e[1]-a[1],e[0]-a[0])))
    const benches=[76,80.27,84.48,90.24,103.14,105.3,107.46,115.48].filter(local).map(z=>
      frame(z>102&&z<109?-1261.74:boundary(z)-1.9,z,W))
    for(const [i,f] of benches.entries()){
      solids.push(rect(f(0,0),1.78,.52,W))
      if(i%2||covered(f))visitors.push(someone(f,-.27,.02,covered(f)?'talk':'read',{level:covered(f)?.155:.039,seat:covered(f)?.48:.44,fixed:true,night:true}))
    }
    for(const z of [2.2,5.1,11.5,15.6,32.2,39,49.8,57,59.3,69.1,83.76,96.6,112.5,115.2,153.9])if(local(z)){
      const x=boundary(z)-.54
      trees.push([x,z,'shrub',.53+hash(z)*.6,.01])
      if(z<21||z===59.3||z===115.2)trees.push([x+.12,z+.44,'camphor',.25+hash(z+8)*.14])
    }
    if(first){
      trees.push([-1242.2,32.6,'pipal',1.32],[-1256.88,56.74,'camphor',1.07],[-1260.91,46.13,'pipal',1.01])
      for(const [x,z,a] of herd)solids.push(rect([x,z],.81,2.38,a))
      for(const s of signs)solids.push(rect(goal(s*3.42,0),.1,.1))
      solids.push(rect(rack(0,0),2.88,.35,W))
    }else{
      for(const z of [78.15,87.37,98.55,112.15,118.93,133.7])trees.push([boundary(z)-1.56,z,'palm',.58+.24*hash(z),.02])
      trees.push([-1262.34,154.1,'camphor',1.13])
      for(const [u,w] of piers)solids.push(rect(gate(u,0),w,1.31,gate.a))
      for(const u of [-3.88,-1.9,-1.36,1.38])solids.push(rect(gate(u,0),.08,1.33,gate.a))
      for(const u of [-4.64,-2.33])solids.push(rect(gate(u,-3.24),.1,4.86,gate.a))
      solids.push(rect(sign(0,0),2.94,.15,W),rect(kiosk(0,.16),4.52,2.73,W),rect(fish(0,0),2,.92,W))
      for(const s of signs)for(const v of [-.72,.72])solids.push(rect(shade(s*3.38,v),.12,.12))
      visitors.push(someone(fish,0,-1.11,'sort',{night:true}),someone(fish,-.7,1.13,'call',{turn:pi,night:true}))
    }
    function* draw(b,near){
      yield* walk(b,edge,bank,shore,z0,z1,near,boundary)
      if(first&&near)cables(b,posts[posts.indexOf(lamps[0])-1],lamps[0])
      for(const p of lamps)lamp(b,p,near,posts[posts.indexOf(p)+1])
      for(const [p,l,a] of wall){
        b.box(...p,l+.02,.385,.014,.239,0xb7b5ac,a,49,49)
        if(near){
          const n=Math.ceil(l/1.65),f=frame(...p,a)
          for(let i=0;i<n;i++)b.box(...f(l*((i+.5)/n-.5),0),l/n-.009,.458,.252,.078,dim(0xdcd6c4,.88+.2*hash(p[1]+i)),a,49,49)
        }
      }
      for(const [a,e] of wire)railing(b,a,e,near)
      yield
      if(first){
        // A strip of loose gravel from the opening in the field fence.
        const start=edge(54)+1.21,gate=boundary(54)
        b.flat([[start,53.26],[gate,52.58],[gate,56.01],[start,55.07]],.045,0x999893,55,undefined,1.1)
        if(near){
          const x=boundary(56.15)
          for(let i=0;i<9;i++)b.box(x,56.24+.146*i,.071,.055,.03,1.26,0x38433d,0,56)
          for(const y of [.12,1.14])b.box(x,56.83,.08,1.26,y,.072,0x38433d,0,56)
          for(let i=0;i<85;i++){
            const u=hash(i+17),v=54.21+(hash(i+5)-.5)*(1.77+1.46*u)
            const d=.023+.069*hash(i*9.1),p=start+(gate-start)*u
            b.flat([[p-d,v],[p+.32*d,v-.8*d],[p+d,v],[p,v+.72*d]],.048,dim(0xa7a399,.6+.67*hash(i*7)),49)
          }
        }
        const g=craft(b,goal)
        for(const s of signs)g.box(s*3.42,0,.101,.101,0,2.35,white,56)
        g.box(0,0,6.94,.1,2.35,.107,white,56)
      }else{
        entrance(b,near)
        canopy(b,near)
      }
      for(const f of benches)seat(b,f,near&&globalThis.galliLevel!==0,covered(f)?0x3d7eba:wood,white,covered(f)?.155:0)
    }
    function* details(b,near){
      for(const [f,roof] of alcoves){bay(b,f,roof,near);yield}
      if(near)display(b,photos,first?.33:.039)
      if(!first)stall(b,near)
      else if(near){
        for(const [i,[x,z,a]] of herd.entries()){
          buffalo(b,x,z,a,0,0,i+3);yield
        }
        net(b,rack,0,0,.04,2.8,1.71,3)
        if(globalThis.galliLevel!==0)netHeap(b,rack,1.91,.26,.04)
      }
    }
    const green=grass(edge,bank,z0,z1),centres=alcoves.map(([f])=>f(0,0))
    const p=site(name,ne,at,radius,[edge(stop),stop,'Foot path'],(b,near)=>{for(const _ of draw(b,near)){}},{
      trees,visitors,solids,near:57,flood:[0,0],pathLights:lamps.map(head),
      grassyBank:(x,z)=>local(z)&&Math.abs(x-bank(z))<.1,
      fieldGrass:(x,z)=>green(x,z)&&x<edge(z)-2.68&&Math.hypot(x+1272.71,z-63.56)>2.5&&
        !centres.some(([u,v])=>(x-u)**2+(z-v)**2<3.24),
      floor(x,z){
        if(!local(z))return null
        if(Math.abs(x+1261.74)<1.025&&Math.abs(z-105.3)<3.77)return .155
        const step=gateLevel(x,z)
        if(step!==null)return step
        const dx=x-edge(z)
        if(Math.abs(dx)<1.19)return .064
        if(dx< -2&&dx> -5.64)for(const [u,v] of centres){
          if((x-u)**2+(z-v)**2<1.66**2)return .115
        }
        if(dx>0)return x<boundary(z)?.039:null
        return bankLevel(x-bank(z),z)??(dx>-2.6?.04:null)
      }
    })
    p.draw.steps=draw
    return layers(p,[
      [at,radius,40,b=>details(b,true),b=>details(b,false)],
      [[bank(at[1])-4,at[1]],radius,35,b=>boats(b,bank,z0,z1,true),b=>boats(b,bank,z0,z1,false)]
    ])
  }
  return [
    part(true,'Lakeside Pasture','भैंसी घाट',[-1261,36],51,-6,78,20.5),
    part(false,'Lakeside Fishers','माझी घाट',[-1270,118],46,78,159,101)
  ]
}
