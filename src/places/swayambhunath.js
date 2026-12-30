import {prayerWheel} from '../life-wheels.js'
import {statue as carve,withStatues} from '../statues.js'
import {ShapeUtils,Vector2} from 'three'

// Swayambhu. Local metres east/south from the centre of OSM 201223707.
// Measurements, photographs and contour assumptions in research/landmarks/swayambhunath.
const X=-1835.35,Z=-989.75,H=77,step=H/365,pi=Math.PI,tau=2*pi
const P=(x,z)=>[X+x,Z+z], polar=(x,z,r,a)=>[x+r*Math.cos(a),z+r*Math.sin(a)]
const turn=(x,z,a,u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
const rect=(x,z,w,d,a=0)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>turn(x,z,a,u*w/2,v*d/2))
const circle=(x,z,r,n=16)=>Array.from({length:n},(_,i)=>polar(x,z,r,i*tau/n))
const mix=(a,b,t)=>a+(b-a)*t
const white=0xf2eee7,gold=0xe8b040,brass=0xc08a50,red=0xac3020,wood=0x573123,ink=0x191921

// East steps (24707651), from the top down. Each station gives x, centreline z,
// and the remaining number of risers. More than half the rise is on the straight run.
const stairs=[[35,7,365],[57,11,309],[99,17,205],[111,18.5,180],[121,23,165],
  [129,27,153],[138,41,136],[168,49,95],[200,56,57],[232,63,25],[256,54,6],[264,53,0]]
const width=3
// Corresponding points of the upper precinct (115379177) and the forest perimeter
// (3158938). Stop short of Manjushri Marg, the parikrama road and the NW parking.
const contours=[
  [35,4,264,50],[38,-10,242,12],[45,-31,233,-65],[31,-37,213,-136],
  [25,-51,201,-159],[30,-61,192,-200],[25,-83,169,-218],[7,-91,86,-220],
  [-11,-91,25,-224],[-24,-77,-55,-208],[-38,-68,-142,-185],[-49,-61,-124,-130],
  [-55,-51,-125,-94],[-54,-37,-165,-60],[-54,-25,-174,-29],[-55,-10,-181,2],
  [-46,6,-144,39],[-42,14,-130,61],[-28,27,-101,111],[-16,34,-94,148],
  [-6,39,-72,187],[13,39,-3,192],[18,34,65,168],[25,35,128,148],
  [30,33,197,128],[32,26,239,114],[34,21,257,98],[35,16,264,73],[35,10,264,56]
]
const court=contours.map(([x,z])=>[x,z])
const ground=[],skyline=[],cells=new Map(),tile=x=>Math.floor(x/16)
function triangle(a,b,c,shared=true){
  const [x,z]=a,u=b[0]-x,v=b[1]-z,s=c[0]-x,t=c[1]-z,k=1/(u*t-v*s)
  // Average the local slope for lighting. The courtyard retains its own
  // vertical normal, so the rim stays crisp against the wooded banks.
  if(a[2]!==H||b[2]!==H||c[2]!==H){
    const dx=((b[2]-a[2])*t-(c[2]-a[2])*v)*k
    const dz=((c[2]-a[2])*u-(b[2]-a[2])*s)*k
    const weight=1/Math.hypot(1,dx,dz)
    for(const p of [a,b,c]){
      p.normal??=[0,0,0]
      p.normal[0]-=dx*weight;p.normal[1]+=weight;p.normal[2]-=dz*weight
    }
  }
  const face={a,b,c,u,v,s,t,k,verge:a.verge||b.verge||c.verge}
  ground.push(face)
  if(shared)skyline.push(face)
  for(let i=tile(Math.min(x,b[0],c[0]));i<=tile(Math.max(x,b[0],c[0]));i++)
    for(let j=tile(Math.min(z,b[1],c[1]));j<=tile(Math.max(z,b[1],c[1]));j++){
      const key=i*64+j
      if(!cells.has(key))cells.set(key,[])
      cells.get(key).push(face)
    }
}
for(const indices of ShapeUtils.triangulateShape(court.map(p=>new Vector2(...p)),[]))
  triangle(...indices.map(i=>[...court[i],H]))
// Break up the flank with broad ridges and smaller gullies. Shared edge
// midpoints keep the relief continuous across strips and away from the steps.
const midpoints=new Map()
function midpoint(a,b){
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,y=(a[2]+b[2])/2,key=x+','+z
  if(midpoints.has(key))return midpoints.get(key)
  const f=flight(x),edge=f?Math.min(1,Math.max(0,(Math.abs(z-f[0])-width)/12)):1
  const noise=Math.sin(x*.076+z*.05)*2.2+Math.cos(z*.13-x*.035)*1.8+Math.sin(z*.32+x*.21)
  const size=Math.min(1,Math.hypot(b[0]-a[0],b[1]-a[1])/22,y/8,(H-y)/8)
  // Smooth the NW approach where the parikrama cuts diagonally across the flank.
  const point=[x,z,y+size*edge*noise*(x< -50&&z< -22?0:1)]
  midpoints.set(key,point)
  return point
}
function hillside(a,b,c){
  // At skyline range omit the midpoint displacements. Keep the boundary
  // shared with the stair verges and the summit to avoid holes.
  skyline.push({a,b,c})
  const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a)
  triangle(a,ab,ca,false);triangle(ab,b,bc,false);triangle(ca,bc,c,false);triangle(ab,bc,ca,false)
}
let last
for(const [x,z,n] of stairs){
  const t=(x-35)/229
  const row=contours.map(([u,v,U,V],i)=>{
    if(!i||i===contours.length-1)return [x,z+(i?width:-width),n*step]
    if(i===contours.length-2)return [x,z+mix(9,20,t),n*step]
    const shoulder=Math.min(i,contours.length-1-i,3)/3
    const h=n===0?0:mix(n*step,H*(1-t)+Math.sin(t*pi)*(2+4*Math.sin(i*2.34+t*3)),shoulder)
    // Ease the lower north-west flank into Manjushri Marg. Reserve the
    // steeper rise for the final metres below the court, above the paths.
    const X=mix(u,U,t),Z=mix(v,V,t)
    const cap=.63*(X+125)+.46*Math.max(0,Z+94)+.47*Math.max(0,X+60)+.1*Math.max(0,-130-Z)
    return [X,Z,t>0&&X< -40&&Z<20?Math.max(0,Math.min(h,cap)):h]
  })
  // A narrow strip of trodden earth follows the masonry instead of
  // switching material halfway across the larger triangles of the slope.
  for(const side of [-1,1]){
    const i=side<0?0:row.length-1,next=row[i-side]
    const verge=[x,z+side*(width+1.64+.46*Math.sin(x*.12)),n*step]
    if(t===0||t===1){
      // Stay exactly on the mapped outer edge and court boundary.
      verge[0]=mix(x,next[0],(verge[1]-row[i][1])/(next[1]-row[i][1]))
    }
    row[i].verge=true
    row.splice(side<0?1:i,0,verge)
  }
  if(last)for(let i=1;i<row.length;i++){
    const surface=i===1||i===row.length-1?triangle:hillside
    surface(last[i-1],row[i-1],row[i])
    surface(last[i-1],row[i],last[i])
  }
  last=row
}
midpoints.clear()
// The same triangles are used for the ground mesh, tree roots and foot contact.
function terrain(x,z){
  const bucket=cells.get(tile(x)*64+tile(z))
  if(bucket)for(const {a,b,c,u,v,s,t,k} of bucket){
    const dx=x-a[0],dz=z-a[1],l=(dx*t-dz*s)*k,r=(dz*u-dx*v)*k
    if(l>=-1e-7&&r>=-1e-7&&l+r<=1.0000001)return a[2]+l*(b[2]-a[2])+r*(c[2]-a[2])
  }
  return null
}
function flight(x){
  if(x<35||x>264)return null
  for(let i=1;i<stairs.length;i++){
    const [u,v,n]=stairs[i-1],[U,V,N]=stairs[i]
    if(x<=U){
      const t=(x-u)/(U-u)
      return [mix(v,V,t),Math.ceil(mix(n,N,t))*step]
    }
  }
}
// Bench the path into the cross-slope. Meet the natural ground at
// both ends and retain the exposed downhill side in dressed stone.
const trail=Array.from({length:13},(_,i)=>{
  const x=mix(-1919.38,-1920.96,i/12)-X,z=mix(-1038.75,-1018.13,i/12)-Z
  const h=terrain(x,z),top=terrain(x+1,z)+.07
  return [x,z,mix(h,top,Math.min(1,i/2,(12-i)/2))]
})
function floor(x,z){
  x-=X;z-=Z
  if(z>=trail[0][1]&&z<=trail[12][1]&&Math.abs(x+85)<3){
    const t=12*(z-trail[0][1])/(trail[12][1]-trail[0][1]),i=Math.min(11,Math.floor(t))
    const [a,,h]=trail[i],[b,,y]=trail[i+1]
    if(Math.abs(x-mix(a,b,t-i))<=1)return Math.max(terrain(x,z),mix(h,y,t-i))
  }
  const f=flight(x)
  return f&&Math.abs(z-f[0])<=width?f[1]:terrain(x,z)
}

// OSM ancillary buildings. Clockwise corners rounded to decimetres, height in metres.
const houses=[
  [115376612,10,[[-31.3,-20.6],[-25.5,-19.3],[-28.4,-7.0],[-34.2,-8.1]]],
  [115376619,3,[[-43.8,-52.7],[-45.6,-47.7],[-39.1,-45.4],[-37.4,-50.4]]],
  [115376620,6,[[15.5,-66.2],[14.4,-61.4],[8.1,-62.8],[9.1,-67.6]]],
  [255881416,3.5,[[-28.9,20.0],[-43.1,8.0],[-38.8,3.0],[-24.6,14.9]]],
  [257590740,6,[[-11.4,19.7],[-2.9,21.0],[-3.7,26.3],[-12.2,24.9]]],
  [257590741,4,[[8.2,24.0],[7.7,28.0],[0.2,27.0],[0.7,23.1]]],
  [257593927,6,[[28.3,-9.0],[36.8,-6.3],[35.0,-0.6],[26.5,-3.2]]],
  [257736697,8,[[-5.5,-72.3],[-1.8,-88.8],[9.6,-86.2],[5.8,-69.7]]],
  [257747924,3.3,[[-23.6,19.1],[-19.6,19.3],[-19.7,21.6],[-23.8,21.4]]],
  [619948056,3,[[-19.9,-57.7],[-25.1,-60.0],[-27.2,-55.3],[-22.0,-53.0]]],
  [619948057,6,[[-8.4,-63.7],[-11.5,-55.3],[-17.6,-57.6],[-14.4,-66.0]]],
  [619948058,9,[[-7.5,-67.9],[-9.0,-64.5],[-17.2,-68.1],[-15.7,-71.5]]],
  [619948060,6,[[-24.9,-70.0],[-23.0,-67.0],[-28.7,-63.5],[-30.6,-66.6]]],
  [619948061,9,[[-48.0,-31.0],[-38.8,-29.9],[-39.6,-25.4],[-48.4,-26.3]]],
  [619948079,9,[[-4.5,-30.8],[-4.2,-34.3],[7.1,-33.3],[6.8,-29.8]]],
  [619948081,6,[[0.0,-46.6],[6.0,-46.2],[5.6,-38.9],[-0.4,-39.3]]],
  [619948082,9,[[-4.0,-47.3],[-0.7,-46.7],[-2.3,-37.6],[-5.6,-38.2]]],
  [619948083,3,[[0.7,-53.2],[9.7,-51.0],[8.7,-47.3],[-0.2,-49.5]]],
  [904424687,9,[[-41,-22],[-35,-20],[-37,-13],[-42,-14]]],
  [904424688,3,[[-39.4,-10.4],[-34.0,-9.2],[-35.1,-4.4],[-40.5,-5.6]]],
  [904424689,6,[[-0.6,28.8],[5.2,29.6],[4.8,32.5],[-1.0,31.7]]],
  [904424690,9,[[-9.1,27.9],[-2.3,29.3],[-3.5,35.2],[-10.3,33.9]]],
  [904432981,6,[[-38.9,-61.4],[-36.2,-59.5],[-39.9,-54.1],[-42.7,-56.0]]],
  [904432982,9,[[-36.5,-58.4],[-33.5,-56.5],[-36.6,-51.6],[-39.5,-53.5]]],
  [904432983,3,[[-47.7,-46.8],[-44.9,-45.8],[-46.1,-42.5],[-48.9,-43.5]]],
  [904433241,3,[[-30.3,-54.3],[-17.0,-49.3],[-19.2,-43.6],[-32.5,-48.7]]],
  [904433286,3,[[-18.0,-56.8],[-13.0,-54.6],[-15.1,-49.7],[-20.2,-51.9]]],
  [904433491,6,[[-6.7,-55.3],[-0.6,-53.4],[-2.2,-49.4],[-8.3,-51.4]]],
  [904434122,9,[[10.8,-57.8],[13.8,-57.1],[12.5,-51.9],[9.4,-52.7]]],
  [904434123,3,[[4.1,-60.5],[9.4,-59.0],[7.6,-53.35],[2.4,-54.6]]],
  [904938035,9,[[5.2,-38.2],[4.9,-34.2],[-1.0,-34.6],[-0.7,-38.6]]],
  [904938036,3,[[9.5,-45.4],[12.9,-40.3],[9.3,-38.0],[6.1,-43.1]]],
  [904938037,6,[[-38.5,-41.2],[-35.9,-40.6],[-36.8,-36.8],[-39.4,-37.4]]],
  [906619390,3.3,[[19.9,-15.2],[25.9,-13.1],[24.3,-8.7],[18.4,-10.8]]],
  [906619391,9,[[-49.0,-26.1],[-41.5,-25.4],[-42.0,-19.8],[-49.4,-20.4]]],
  [906619392,3,[[-17.6,15.2],[-13.3,15.5],[-13.6,20.1],[-18.0,19.8]]],
  [1179993856,3,[[9.1,-28.1],[23.7,-23.3],[23.1,-21.4],[8.5,-26.2]]],
  [1179998662,6,[[-18.9,-58.4],[-22.3,-59.9],[-18.6,-68.0],[-15.2,-66.5]]],
  [1180013244,3,[[196.2,44.0],[205.5,46.9],[206.3,44.6],[197.0,41.6]]],
  [1450736648,3,[[128.5,21.8],[130.6,19.6],[134.3,24.0],[132.8,26.0]]],
]
const towers=[[18.65,-6,3.93],[9.2,19.2,4.4]]
const votives=[[-13,-20,1],[-22, -33,.88],[-23.5,-5,1.08],[-19.6,-3.55,.63],[-20,2,1],[-24,2,.82],
 [-27,0,.67],[-21,6,.76],[-24,7,.9],[-18,10,.81],[-15,-24,1.2],[-9,-21,.63],[-6,-22,.9],
 [-2,-19.8,.75],[7,-20,1.04],[11,-17,.6],[20,17,.93],[24,18,.68],[19,21,.72],[26,15,.77],[-1,18.6,.61],
 [-26.5,-4,.63],[-27.7,-2.1,.51],[-25.3,-1.7,.53],[-21.6,-1.45,.46],[-22.4,3.9,.59],
 [-22.6,6,.39],[-17.8,7.6,.45],[-20.6,8.55,.61],[-24.85,4.55,.44],
 [-10.8,-23,.55],[-7.4,-20,.44],[-4.2,-19.1,.43],[4.9,-18.9,.49],[22,19.6,.56],[26.1,18.25,.53]]
const anchors=[[-55,-2,18],[-47,13,16],[-26,31,18],[14,43,17],[35,26,15],
 [39,-15,18],[33,-40,15],[-18,-39,16],[-48,-36,17]]
const shrines=[.18,-.16,.18+pi/2,pi+.02,-pi/2+.08]
const solids=[circle(0,0,13.52,48),...shrines.map(a=>rect(...polar(0,0,13.47,a),1.23,1.64,a)),...towers.map(([x,z,r])=>circle(x,z,r)),rect(-17.58,-12.6,6.6,6.6,.22),
  rect(33.5,-25.3,16,10,.26),rect(26,9.1,2.8,4.6,.2),...houses.map(h=>h[2]),...votives.map(([x,z,s])=>rect(x,z,2*s,2*s,.17))]
const rail=(p,q,w)=>rect((p[0]+q[0])/2,(p[1]+q[1])/2,Math.hypot(q[0]-p[0],q[1]-p[1]),w,Math.atan2(q[1]-p[1],q[0]-p[0]))
const lookout=[[35,10],[35,16],[34,21],[32,26],[30,33],[25,35],[18,34],[13,39],[-6,39],[-16,34],[-28,27]]
for(let i=1;i<lookout.length;i++)solids.push(rail(lookout[i-1],lookout[i],.42))
const guardians=[]
for(const side of [-1,1])for(const [x,buddha] of [[258,false],[249,true],[114.6,true],[108,false]]){
  const z=flight(x)[0]+side*(buddha?5.5:4.6)
  guardians.push([x,z,buddha])
  solids.push(rect(x,z,buddha?3:1.9,buddha?3:1.65))
}
// Leave the north fork of 1437106374 open at the bend.
function edges(i,side){
  const [x,z,n]=stairs[i-1],[u,v,m]=stairs[i]
  // A second approach (83344) meets the foot of the stairs from the north.
  // The path up from the south (83116) joins them at the bend below the last flight.
  return (i===10&&side===1?[[.13,1]]:i===11&&side===-1?[[0,.28],[.84,1]]:i===4&&side===-1?[[0,.59],[.92,1]]:[[0,1]]).map(pair=>pair.map(t=>
    [mix(x,u,t),mix(z,v,t)+side*width,mix(n,m,t)*step]))
}
for(let i=1;i<stairs.length;i++){
  const [x,z]=stairs[i-1],[u,v]=stairs[i]
  if(i<=3)solids.push(rail([x,z-.89],[u,v-.89],.32))
  for(const s of [-1,1])for(const [p,q] of edges(i,s))solids.push(rail(p,q,.17))
}

// Stable mixed forest. Sample the actual faceted ground, including beneath
// each flag anchor. Clear the shrine court and both sides of the approach.
function plantHill(){
  let seed=421
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const list=[]
  // Preserve a clear strip through the trees along the other two mapped
  // stairways (135461252 and 1437106374). Heights follow the hillside.
  const paths=[
    [[-80.21,-66.01],[-81.93,-56.52],[-76.54,-44.47],[-67.89,-24.49],[-55.76,-7.53],[-45.92,5.73]],
    [[119.03,21.88],[117.75,14.38],[114.44,9.7],[108.08,3.62],[104.52,-1.06],[99.56,-9.79],
      [93.07,-17.89],[81.61,-29.28],[71.95,-34.6],[57.18,-40.54],[45.86,-41.3],[27.67,-43.96]]]
  const clear=paths.flatMap(points=>points.slice(1).map(([u,v],i)=>{
    const [x,z]=points[i],a=u-x,b=v-z,k=1/(a*a+b*b)
    return (p,q)=>{
      const dx=p-x,dz=q-z,t=Math.min(1,Math.max(0,(dx*a+dz*b)*k))
      return (dx-t*a)**2+(dz-t*b)**2<2.1**2
    }
  }))
  function plant(x,z,kind,size){
    const [u,v]=P(x,z),h=floor(u,v)
    if(x>-85&&x<123&&z>-71&&z<26&&clear.some(near=>near(x,z)))return
    if(Math.abs(u+1920)<4&&Math.abs(v+1029)<14)return
    if(h!=null)list.push([u,v,kind,size,h])
  }
  for(const [x,z,h] of anchors)plant(x,z,h>16?'silkoak':'pipal',h/(h>16?17:14))
  for(let x=43;x<254;x+=6+rand()*5){
    for(const s of [-1,1]){
      if(Math.abs(x-114)<9||Math.abs(x-130)<6||Math.abs(x-201)<7)continue
      plant(x,flight(x)[0]+s*(7+rand()*3),rand()<.5?'pipal':'camphor',.85+.32*rand())
    }
  }
  const kinds=['pine','camphor','pipal','silkoak','pipal','shrub']
  for(let j=0;j<1410;j++){
    const x=rand()*438-178,z=rand()*407-219,y=terrain(x,z),f=flight(x)
    if(y===null||y<1||y>74)continue
    const near=f&&Math.abs(z-f[0])<12
    if(near&&(Math.abs(z-f[0])<4.4||Math.abs(x-114)<12||Math.abs(x-130)<7||Math.abs(x-201)<8||x>245))continue
    plant(x,z,near?'shrub':kinds[Math.floor(rand()*kinds.length)],.8+.4*rand())
  }
  return list
}
const trees=plantHill()

function* draw(b,detail){
  const box=(x,z,w,d,y,h,c,a=0,id=40,top=id,k=1)=>b.box(X+x,Z+z,w,d,y,h,c,a,id,top,k)
  const post=(x,z,y,r,h,c,id=40,R=r,n=8)=>b.drum(X+x,Z+z,y,r,h,c,id,R,n)
  const beam=(p,q,y,Y,w,c,id)=>b.beam(P(...p),P(...q),y,Y,w,c,id)
  const face=(p,q,y,h,c,id,u,v,A=p,B=q)=>b.wall(P(...p),P(...q),y,y+h,c,id,u,v,P(...A),P(...B))
  // Group adjacent courses into one smooth profile per material.
  function lathe(x,z,y,n,profile,c,id=53){
    let start=0
    for(let i=1;i<profile.length;i++){
      const col=profile[i][2]??c,tex=profile[i][3]??id,next=profile[i+1]
      if(next&&(next[2]??c)===col&&(next[3]??id)===tex)continue
      const pts=profile.slice(start,i+1).map(([h,r])=>[r,y+h])
      b.lathe(X+x,Z+z,pts,col,tex,n,tex===56?1:tex===51?3:2)
      start=i
    }
  }
  function* courtAndHill(){
    // Irregular stone repairs set into the older square pavers.
    if(detail)for(let j=0;j<98;j++){
      const x=j*17%55-26,z=j*23%47-21
      if(x*x+z*z<14*14||terrain(x,z)!==H)continue
      b.flat(rect(x+.5,z+.5,.973,.973).map(q=>P(...q)),H+.021,j%3?0xb4aaa1:0xd6c9bb,54,undefined,2)
    }
    for(let i=1;i<trail.length;i++){
      const [x,z,y]=trail[i-1],[u,v,h]=trail[i]
      const a=P(x-1,z),c=P(u-1,v)
      b.quad([[a,y],[P(x+1,z),y],[P(u+1,v),h],[c,h]],0xd3c7b4,54,1,.86)
      b.quad([[a,y-1.65],[c,h-1.65],[c,h],[a,y]],0xb4aa92,53,.86,.82)
      if(detail){
        b.beam(a,c,y+.13,h+.13,.18,0xb8aea4,54)
        if(i%2)b.box(...a,.16,.16,y,.94,red,50)
        b.beam(a,c,y+.96,h+.96,.09,red,50)
      }
    }
    if(detail)yield
    let count=0
    for(const {a,b:d,c,verge} of detail?ground:skyline){
      if(detail&&++count%650===0)yield
      const x=(a[0]+d[0]+c[0])/3,z=(a[1]+d[1]+c[1])/3
      const paved=a[2]===H&&d[2]===H&&c[2]===H
      const grass=Math.sin(x*.09+z*.07)+Math.cos(z*.12-x*.04)>.78
      const id=paved?(z< -30||x< -28?36:54):verge?46:grass?45:62
      const tint=paved?(id===54?0xc5c1bc:0xe7cdb5):verge?0x797956:grass?0xadba87:0x9dac83
      const k=paved?2:id===62?3:2.5
      for(const p of [a,d,c])b.vert(P(...p),p[2],tint,id,p[0]/k,p[1]/k,p.normal)
    }
    yield
    for(let i=1;i<stairs.length;i++){
      const [x,z,n]=stairs[i-1],[u,v,m]=stairs[i],count=n-m
      const at=(j,s)=>[mix(x,u,j/count),mix(z,v,j/count)+s]
      if(!detail){
        b.quad([[P(...at(0,-width)),n*step],[P(...at(0,width)),n*step],[P(...at(count,width)),m*step],[P(...at(count,-width)),m*step]],0xbdb9b0,54,3,10)
        continue
      }
      for(let j=0;j<count;j++){
        const y=(n-j)*step,L=at(j,-width),R=at(j,width),l=at(j+1,-width),r=at(j+1,width)
        b.flat([L,R,r,l].map(p=>P(...p)),y,0xbdb9b0,54,undefined,2)
        face(l,r,y-step,step,0xcbbdae,53,3,.105)
        for(const s of [-width,width]){
          const p=at(j,s),q=at(j+1,s)
          for(const [pt,h] of [[p,y],[q,y],[q,y-step]])b.vert(P(...pt),h,0x968775,53,0,0)
        }
      }
      // Paired stainless rails on the steep section, slightly north of centre.
      if(i<=3){
        for(const s of [-1.02,-.76]){
          for(const h of [.55,1.07])beam(at(0,s),at(count,s),n*step+h,m*step+h,.088,0xd8dce0,56)
          for(let j=0;j<count;j+=8)lathe(...at(j,s),(n-j)*step,4,[[0,.055],[1.05,.055]],0xd8dce0,56)
          if(i===3)lathe(...at(count,s),m*step,4,[[0,.055],[1.05,.055]],0xd8dce0,56)
        }
      }
      for(const s of [-1,1])for(const [p,q] of edges(i,s)){
        const y=p[2],h=q[2]
        beam(p,q,y+.32,h+.32,.31,0xb3a698,53)
        beam(p,q,y+1.13,h+1.13,.09,0xd8dce0,56)
        const posts=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/3)
        for(let j=0;j<=posts;j++){
          if(j===posts&&m&&q[0]===edges(i+1,s)[0][0][0])continue
          const t=j/posts
          lathe(mix(p[0],q[0],t),mix(p[1],q[1],t),mix(y,h,t),4,[[.28,.065],[1.125,.065]],0xd8dce0,56)
        }
      }
      if(i===3)yield
    }
    if(!detail)return
    for(let i=1;i<lookout.length;i++){
      const p=lookout[i-1],q=lookout[i]
      const count=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/2.8)
      beam(p,q,H+.42,H+.42,.45,0xc8b299,37)
      for(const h of [.52,.84,1.27])beam(p,q,H+h,H+h,.09,0x675a4d,56)
      for(let j=0;j<=count;j++)box(mix(p[0],q[0],j/count),mix(p[1],q[1],j/count),.15,.15,H+.39,.88,0x675a4d,0,56)
    }
  }

  // Blue lids, fine black liner, vermilion corners, urna and Nepali numeral one.
  function eyes(a){
    const slices=detail?14:6
    const F=(u,d)=>turn(0,0,a,d,u)
    const panel=(pts,d,c)=>b.quad(pts.map(([u,y])=>[P(...F(u,d)),H+y-.44]),c)
    const strip=(pts,d,c,w)=>{
      for(let j=1;j<pts.length;j++){
        const [u,h]=pts[j-1],[v,k]=pts[j],s=w/Math.hypot(v-u,k-h),dx=(k-h)*s,dy=(u-v)*s
        panel([[u+dx,h+dy],[v+dx,k+dy],[v-dx,k-dy],[u-dx,h-dy]],d,c)
      }
    }
    const dot=(x,y,r,d,c)=>{
      const ring=circle(x,y,r,16)
      for(let j=0;j<16;j+=2)panel([[x,y],ring[j],ring[j+1],ring[(j+2)%16]],d,c)
    }
    for(const s of [-1,1]){
      const arc=(u,t)=>[s*(.14+2.23*u),10.97+.035*u-.048*Math.sin(2*pi*u)+t*Math.sin(pi*u)]
      for(let i=0;i<slices;i++){
        const u=i/slices,v=(i+1)/slices
        for(const [k,l,d,c] of [[-.28,.26,3.04,ink],[-.24,.21,3.07,i===0||i===slices-1?red:white],[.29,.41,3.07,0x214088],[.51,.69,3.07,ink]])
          panel([arc(u,k),arc(v,k),arc(v,l),arc(u,l)],d,c)
      }
      dot(s*1.23,11.02,.228,3.1,ink)
      dot(s*1.17,11.09,.052,3.13,white)
    }
    dot(0,11.68,.22,3.04,ink);dot(0,11.68,.157,3.07,red);dot(0,11.68,.065,3.1,white)
    strip([[.05,10.13],[.06,10.33],[-.15,10.36],[-.31,10.2],[-.26,9.99],[-.04,9.91],[.29,10.04],[.36,10.33],[.23,10.54],[-.08,10.6],[-.39,10.43]],3.05,0x152b6f,.07)
    strip([[-.04,9.91],[-.13,9.73],[.12,9.52],[.22,9.3]],3.05,0x152b6f,.07)
  }

  const gilt=0xf4c460,shadow=0x765236,copper=0xc59259
  // Project the turmeric-water petals into the plaster itself. Uneven
  // runs follow the meridians, sharing vertices and normals with the dome.
  function* lime(){
    const count=168
    function column(i){
      const a=tau*i/count,c=Math.cos(a),s=Math.sin(a)
      const stain=.55+.43*Math.abs(Math.sin(7*a+.31))**.62+.018*Math.sin(31*a)
      const drip=.051+.103*rand()**4
      const row=[[.24,white],[stain-.062,0xfffcec],[stain-.025,0xffda69],
        [stain+.014,rand()<.32?0xe49735:0xf3bc47],[stain+drip,0xffefc6],
        [1.19,rand()<.18?0xe0d5c2:0xfffdf6],[1.29,0xfffdf6],[1.38,rand()<.25?0xe7dac7:0xfaf9f5],
        [1.5,0xc8bdaa],[pi/2,0x91826c]]
      return row.map(([t,color])=>{
        const u=Math.sin(t),v=Math.cos(t)
        return [P(12.1*u*c,12.1*u*s),H+1.48+7.1*v,color,51,i/count*24,t*3.9,[u*c,1.7*v,u*s]]
      })
    }
    const first=column(0)
    let prev=first
    for(let i=1;i<=count;i++){
      const next=i===count?first.map(p=>[...p.slice(0,4),24,p[5],p[6]]):column(i)
      for(let j=1;j<next.length;j++)
        for(const p of [prev[j],next[j],next[j-1],next[j-1],prev[j-1],prev[j]])b.vert(...p)
      prev=next
      if(i===84)yield
    }
  }

  function harmika(a){
    const at=(u,d=3)=>turn(0,0,a,d,u)
    const Q=(u,v,h)=>[P(...at(u,v)),H+h]
    // Hammered copper sheets with a folded return and darker nail lines.
    for(let i=-4;i<4;i++)for(let j=0;j<6;j++){
      const x=i*.75,y=8+j*.77
      face(at(x),at(x+.742),H+y,.75,[0xebb450,0xe1a757,0xdca04b,0xe8ae57][Math.floor(rand()*4)],56,1,1)
    }
    for(const x of [-3,2.53])face(at(x,3.03),at(x+.47,3.03),H+8.26,4.18,gilt,32,1,6)
    for(const [h,r,w,c,id] of [[8.4,3.1,.22,copper,32],[11.92,3.06,.11,0x224e4e,50],
      [12.05,3.1,.12,gilt,56],[12.18,3.18,.45,0xffedca,28],[12.66,3.24,.12,gilt,56]])
      face(at(-r,r),at(r,r),H+h,w,c,id,12,1)
    for(let j=0;j<24;j++){
      const swag=u=>{
        const t=Math.abs(u/3)
        return 12.03-.75*Math.sin(t*1.69)-.035*Math.cos(7*u)
      }
      const u=j/4-3,v=u+.25
      b.quad([Q(u,3.21,swag(u)),Q(v,3.21,swag(v)),Q(v,3.13,12.1),Q(u,3.13,12.1)],
        j%3?0xba2431:0x901729,50)
    }
    for(let i=-4;i<4;i++){
      const u=i*.64,v=u+.64,h=t=>15.24-.77*Math.abs(t)
      b.quad([Q(u,2.88,12.82),Q(v,2.88,12.82),Q(v,2.88,h(v)),Q(u,2.88,h(u))],i%2?gold:copper,32,1,3)
      beam(at(u,2.96),at(v,2.96),H+h(u),H+h(v),.14,gilt,56)
    }
    for(let j=-2;j<=2;j++)face(at(j*.68-.25,2.92),at(j*.68+.25,2.92),H+13.13,.64,0xffdeb4,28,1,1)
    for(const u of [-2.86,2.86])post(...at(u,2.99),H+12.8,.13,.86,copper,56,0,8)
    beam(at(0,2.17),at(0,.79),H+15.15,H+23.44,.19,gilt,32)
  }

  function* stupa(){
    if(detail){yield* lime();yield}
    else lathe(0,0,H,20,[[0,13.25],[1.48,12.1],[4.2,11.2],[6.5,8.56],[8.58,3]],white,51)
    box(0,0,5.98,5.98,H+7.96,4.79,detail?shadow:gold,.18,56)
    box(0,0,6.54,6.54,H+12.56,.35,brass,.18,56,56)
    for(let i=0;i<4;i++){
      const a=i*pi/2+.18
      eyes(a)
      if(detail){harmika(a);if(i===1)yield}
    }
    yield
    const spire=[[12.88,2.93]]
    if(detail)for(let i=0;i<13;i++){
      const y=12.88+i*.8,r=2.93-i*.166
      spire.push([y+.32,r-.1,0x352926,50],[y+.39,r+.08,shadow,56],
        [y+.47,r+.08,gilt,56],[y+.77,r+.013,i%3?gold:copper,56],[y+.8,r-.166,brass,32])
    }
    else spire.push([23.28,.77])
    spire.push([23.54,1.16,copper],[24.41,1.16,0xd87825,50],[24.52,1.48,shadow,32],[24.8,1.48,gilt,32],
      [25.37,.55,copper],[25.56,.31],[26.13,.46],[27.7,0])
    lathe(0,0,H,detail?32:10,spire,gold,56)
    if(!detail)return
    for(let j=0;j<24;j++){
      const a=j*tau/24
      beam(polar(0,0,1.48,a),polar(0,0,.19,a),H+24.8,H+26.77,.063,gilt,56)
      face(polar(0,0,1.28,a),polar(0,0,1.28,a+tau/24),H+23.61+.16*Math.cos(a*4),.84,0xe98a24,50,1,1)
    }
    yield
    // Black iron wheel gallery on a stepped, whitewashed masonry drum.
    lathe(0,0,H,72,[[0,13.38],[.25,13.38,0x9b8b79],[.31,13.29],[.88,13.24,white,51],
      [.96,13.36],[1.06,13.36],[1.06,12.45],[1.68,12.45,0x4a3930,30],
      [1.68,13.37,ink,56],[1.76,13.37,0x464448,56],[2.07,12,0x62636a,35]],0xc8bdae,53)
    for(let j=0;j<144;j++){
      if(j&&j%36===0)yield
      const a=j*tau/144
      if(shrines.some(t=>Math.cos(a-t)>.989))continue
      prayerWheel(b,P(...polar(0,0,13.05,a)),H+1.085,.203,.54)
      if(j%3===0)box(...polar(0,0,13.28,a+.021),.075,.075,H+.23,1.53,0x49474a,a,56)
      const pt=(u,r)=>polar(0,0,r,a+u*tau/144)
      // Overlapping iron loops and a dark overhanging slate drip edge.
      for(const [u,v,y,h] of [[-.5,0,.55,.84],[0,.5,.84,.55],[-.5,0,.55,.29],[0,.5,.29,.55]]){
        const l=P(...pt(u,13.33)),r=P(...pt(v,13.33))
        b.quad([[l,H+y],[r,H+h],[r,H+h+.03],[l,H+y+.03]],0x443e37,56)
      }
      face(pt(-.5,13.4),pt(.5,13.4),H+1.68,.105,0xada8a3,28,1,1)
    }
    yield
    for(const a of shrines){
      shrine(a)
      yield
    }
  }

  function shrine(a){
    const at=(d,u=0)=>turn(0,0,a,d,u)
    const course=(w,y,h,c,id,k=1)=>box(...at(12.44),w*.58,w,H+y,h,c,a,id,56,k)
    course(3.55,0,.44,0xbaac98,53)
    course(3.36,.44,.22,shadow,32)
    course(3.14,.66,2.57,copper,32)
    course(3.56,3.23,.21,0xffe6ae,28)
    for(let j=0;j<3;j++){
      const w=3.63-.56*j,y=3.44+.52*j
      course(w,y,.12,gilt,56)
      course(w,y+.12,.31,j%2?gold:copper,56,.79)
      course(w*.79,y+.43,.09,shadow,32)
    }
    course(2.08,5,.48,gold,32,.36)
    lathe(...at(12.53),H,24,[[5.42,.29],[5.6,.16],[5.79,.24],[6.33,0]],gilt,56)
    for(const s of [-1,1]){
      box(...at(13.38,s*1.18),.24,.45,H+.64,2.58,gilt,a,32)
      for(const h of [.7,1.03,2.64,3.08])box(...at(13.4,s*1.18),.31,.53,H+h,.09,brass,a,56)
      post(...at(12.58,.61*s),H+5.05,.14,.85,copper,56,0,8)
    }
    face(at(13.39,-.84),at(13.39,.84),H+.91,1.93,0x675651,31,1,1)
    box(...at(13.62),.89,1.54,H,.88,0x938478,a,53,54)
    box(...at(13.62),.97,1.68,H+.88,.11,0xa6523b,a,56)
    carve(b,'buddha',P(...at(13.67)),H+.99,a-pi/2,.79,0xeab558,56,1)
    // Repousse tympanum and scalloped edge, above the dark niche.
    for(let i=0;i<16;i++){
      const arc=(j,r)=>[P(...at(13.6,r*Math.cos(pi*j/16))),H+2.62+r*Math.sin(pi*j/16)]
      for(const [r,R,t] of [[.43,.9,0x946438],[.9,i%2?1.02:.96,gilt]])
        b.quad([arc(i,r),arc(i+1,r),arc(i+1,R),arc(i,R)],t,32,.45,1)
    }
    for(let j=0;j<9;j++){
      const a=(.5+j)*pi/9,x=.675*Math.cos(a),y=2.62+.675*Math.sin(a)
      face(at(13.64,x-.104),at(13.64,x+.104),H+y-.12,.24,0xfed49b,27,1,1)
    }
    for(const s of [-1,1]){
      const x=1.18*s
      face(at(13.52,x-.137),at(13.52,x+.137),H+1.13,1.5,0xffedb4,28,1,4)
      for(const h of [3.55,4.07,4.59]){
        const r=1.8-(h-3.55)*.54
        face(at(12.48+.58*r,0),at(12.48+.58*r,r*s),H+h-.12,.11,0xffdc93,28,6,1)
      }
    }
    for(let j=0;j<8;j++){
      const t=(j+.5)*pi/8,u=1.048*Math.cos(t),h=2.62+1.048*Math.sin(t)
      b.blob(...P(...at(13.64,u)),H+h,.07,.078,.071,gilt,56,6)
    }
    face(at(13.65,-.99),at(13.65,.99),H+2.57,.15,gilt,32,6,1)
  }

  function shikhara(x,z,r){
    // Recessed corners and projecting central faces, repeated on four
    // sides. The offsets narrow with the curved masonry above the porches.
    const lip=0xb17469,scale=r/4.17
    if(!detail){
      lathe(x,z,H,12,[[0,r],[.77,r-.41],[3.72,r-1.2],[4.1,2.66],[8,2.5],[12,1.94],
        [14.19,1.52],[14.63,1.63,lip],[15.5,.63],[15.76,.76,gold,56],[17,0,gold,56]],white,51)
      return
    }
    const plan=[]
    for(let i=0;i<4;i++)for(const [d,u] of [[1,-.235],[1,.235],[.925,.235],[.925,.425],[.83,.425],[.83,.565],
      [.692,.565],[.692,.692],[.565,.692],[.565,.83],[.425,.83],[.425,.925],[.235,.925]])
      plan.push(turn(0,0,.18+i*pi/2,d*scale,u*scale))
    let prev,y
    for(const [h,w,c=white,id=51] of [[.56,3.02],[.96,2.81,0xd5b9ab,53],[2.06,2.75],[2.17,2.85,0xe6d6c8],
      [2.31,2.73],[3.45,2.7],[3.62,2.9],[3.95,3],[4.07,2.85,lip],[4.25,2.82,0xab6559],[4.38,2.61],
      [7.1,2.56],[9.38,2.4],[11.68,2.06],[13.32,1.63],[13.82,1.4],[14.05,1.47,gilt,28],
      [14.18,1.54,lip],[14.31,1.49],[14.55,1.13],[15.02,.59]]){
      const ring=plan.map(([u,v])=>[x+w*u,z+w*v])
      if(prev)for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length
        const tint=i%13===0||id!==51?c:i%2?0xdad0c2:0xf7f1e7
        face(prev[i],prev[j],H+y,h-y,tint,id,id===28?1:.31,id===28?1:(h-y)/2.86,ring[i],ring[j])
      }
      prev=ring;y=h
    }
    lathe(x,z,H,24,[[0,r],[.23,r],[.31,r-.22],[.48,r-.22],[.58,r-.46],[.74,r-.46],[.76,0]],0xbcb0a0,53)
    lathe(x,z,H,24,[[14.95,.55],[15.12,.62],[15.22,.82,brass],[15.54,.74],[15.68,.44],
      [15.83,.26],[15.97,.355,gilt],[16.19,.29],[16.29,.133,copper],[16.44,.172,gilt],[17,0]],gold,56)
    for(let j=0;j<16;j++){
      const a=j*pi/8
      face(polar(x,z,.806,a-.079),polar(x,z,.806,a+.079),H+15.2,.37,gilt,32,1,1,
        polar(x,z,.73,a-.09),polar(x,z,.73,a+.09))
    }
    for(let i=0;i<4;i++){
      const a=.18+pi*i/2,at=(u,v)=>turn(x,z,a,u,v)
      const f=(w,d,y,h,c,id,k=1)=>box(...at(r-1.04,0),d,w,H+y,h,c,a,id,id,k)
      f(2.46,1.54,.61,2.68,0x9a8276,31)
      f(2.82,1.91,3.27,.31,white,51,1.09)
      f(3.15,2.12,3.58,.37,white,51)
      f(3.25,2.24,3.95,.28,lip,35,.85)
      f(2.33,1.7,4.23,1.79,white,51)
      f(2.49,1.95,6.02,.33,white,51,1.12)
      f(2.88,2.14,6.35,.18,lip,35)
      f(2.64,2.03,6.53,.73,0xe09f6f,32,.58)
      face(at(r-.006,-1.21),at(r-.006,1.21),H+6.53,.5,gilt,28,6,1,at(r-.3,-.91),at(r-.3,.91))
      f(1.78,1.48,7.26,.15,white,51)
      f(1.63,1.32,7.41,.69,lip,35,.15)
      post(...at(r-1.04,0),H+8.09,.15,.34,gold,56,0,8)
      const door=(u,v=.19)=>at(r-v,u)
      face(door(-.33,.153),door(.33,.153),H+4.49,.82,ink,31,1,1)
      face(door(-.33,.153),door(.33,.153),H+5.31,.33,ink,31,1,1,door(-.042,.153),door(.042,.153))
      face(door(-1.16,.15),door(1.16,.15),H+5.8,.22,gilt,28,7,1)
      for(const s of [-1,1]){
        box(...door(.41*s,.14),.14,.13,H+4.38,.98,0xe6d5c0,a,51)
        beam(door(.41*s,.07),door(0,.07),H+5.37,H+5.81,.13,0xe6d5c0,51)
        box(...door(1.08*s,.29),.33,.29,H+.6,2.68,0xb1aaa0,a,27)
        box(...door(1.08*s,.29),.45,.41,H+2.93,.34,0xac9580,a,53)
        for(const [h,d] of [[8.55,2.46],[9.91,2.33],[11.31,2.12],[12.7,1.8],[13.64,1.49]])
          face(at(d*scale+.057,.1*s),at(d*scale+.057,.19*s),H+h,.135,wood,30,1,1)
      }
    }
  }

  function pagoda(){
    const x=-17.58,z=-12.6,a=.22
    const level=(w,y,h,c,id,k=1)=>box(x,z,w,w,H+y,h,c,a,id,id,k)
    level(6.6,0,.51,0xae9681,53)
    level(6.34,.51,.52,0xc6b29b,37)
    level(5.8,1.03,2.84,0xffedcb,31)
    if(detail)for(let j=0;j<4;j++){
      const at=(u,d)=>turn(x,z,a+j*pi/2,u,d)
      for(const s of [-1,1]){
        box(...at(1.04*s,2.97),.2,.21,H+1.03,2.44,gold,a,32)
        face(at(s*1.34,2.94),at(s*2.73,2.94),H+1.36,1.9,white,29,2,2)
      }
      face(at(-1.18,3.13),at(1.18,3.13),H+3,.54,white,28,3,1)
      face(at(-.78,2.94),at(.78,2.94),H+1.04,1.96,0xbb8758,32,2,3)
    }
    if(detail){
      for(let j=0;j<2;j++){
        const u=j===0?-.38:.38
        face(turn(x,z,a,u-.32,2.98),turn(x,z,a,u+.32,2.98),H+1.1,1.82,0xffd285,28,1,3)
      }
    }
    for(const [w,h] of [[9.65,4.13],[6.38,8.22]]){
      if(h>5)level(3.87,6.22,2.06,0xdfaa7d,29)
      level(w*.92,h-.36,.35,wood,28)
      level(w,h,.26,copper,32)
      b.flat(rect(x,z,w,w,a).map(p=>P(...p)),H+h,wood,30)
      level(w,h+.26,1.87,copper,56,.42)
      if(!detail)continue
      for(let i=0;i<4;i++){
        const at=(u,v)=>turn(x,z,a+i*pi/2,u,v)
        for(let j=-5;j<=5;j++){
          const u=w*j/11
          const d=w/22,t=.498*w
          face(at(u-d,t),at(u+d,t),H+h+.28,1.86,[0xe2b971,0xcc9b60,0xdeb06a,0xb18455][Math.floor(rand()*4)],56,1,2,at((u-d)*.42,.21*w),at((u+d)*.42,.21*w))
          const y=H+h-.52+.17*(u/w)**2
          face(at(u-d,t),at(u+d,t),y,.34,0xffe3bc,28,2,1)
          if(h<5)face(at(u-d,t),at(u+d,t),y-.21+.14*Math.abs(Math.cos(u*.68)),.28,j%2?0xb52430:0xa71a29,50,3,1)
          beam(at(u*.53,w*.29),at(u,w*.47),H+h-1.8,H+h,.17,0xe2c5a6,27)
          beam(at(u,w*.5),at(u*.42,w*.21),H+h+.3,H+h+2.2,.082,brass,56)
          if(h<5&&Math.abs(j)>1)box(...at(u*.66,w*.31),.17,.17,H+1,2.9,0xe5c99e,a,27)
        }
        beam(at(w*.5,w*.5),at(w*.56,w*.56),H+h+.23,H+h+.95,.16,brass,56)
        face(at(-w*.46,w*.466),at(w*.46,w*.466),H+h-.57,.28,red,50,9,1)
      }
    }
    lathe(x,z,H,24,[[10.35,1.25],[10.63,.5],[11,.68],[11.4,.32],[12.4,0]],gold,56)
  }

  function monastery(){
    // Karmaraja Mahavihara, low roof and raised central lantern. The
    // OSM centre and 5.5 m parapet are known, the court front is estimated.
    const x=33.5,z=-25.3,a=.26
    const at=(u,v)=>turn(x,z,a,u,v)
    const level=(w,d,y,h,c,id,k=1)=>box(x,z,w,d,H+y,h,c,a,id,54,k)
    level(16,10,0,.58,0xaaa090,53)
    if(detail){
      // INSIDES: four walls and an open door (src/insides/swayambhu.js).
      for(const [u,v,w,d,y,h] of [[0,-4.7,15.6,.3,.58,4.94],[-7.65,0,.3,9.7,.58,4.94],[7.65,0,.3,9.7,.58,4.94],
        [-4.305,4.7,6.99,.3,.58,4.94],[4.305,4.7,6.99,.3,.58,4.94],[0,4.7,1.62,.3,4.26,1.26]])box(...at(u,v),w,d,H+y,h,0xf2c481,a,50,54)
      box(...at(0,5.45),3.2,.9,H,.3,0xaaa090,a,53,54)
    }else level(15.6,9.7,.58,4.94,0xf2c481,50)
    level(16.8,10.9,5.52,.49,red,50)
    level(8.8,6.6,6,1.58,0xc74e39,50)
    level(10.3,7.9,7.58,1.42,gold,56,.46)
    if(!detail)return
    for(let i=-3;i<=3;i++){
      const u=i*2.06
      if(i)face(at(u-.81,4.89),at(u+.81,4.89),H+(i===0?.58:1.04),i===0?3.68:3.22,white,i===0?31:29,1,i===0?1:2)
      for(const d of [-.92,.92])box(...at(u+d,4.97),.19,.23,H+.57,4.68,white,a,27)
      face(at(u-.86,5.06),at(u+.86,5.06),H+4.32,.52,white,28,3,1)
    }
    for(const u of [-7.2,-5.15,-3.09,-1.03,1.03,3.09,5.15,7.2]){
      box(...at(u,5.26),.25,.25,H+.5,4.92,red,a,50)
      box(...at(u,5.26),.48,.48,H+4.92,.49,gilt,a,32)
    }
    for(let j=-7;j<=7;j++){
      beam(at(j*.72,3.98),at(j*.33,1.83),H+7.64,H+9.09,.083,copper,56)
      beam(at(j*.72,-3.98),at(j*.33,-1.83),H+7.64,H+9.09,.083,copper,56)
    }
    face(at(-8.45,5.49),at(8.45,5.49),H+5.51,.42,white,28,22,1)
    face(at(-4.5,3.36),at(4.5,3.36),H+6.38,.88,white,29,8,1)
    for(const u of [-1.8,0,1.8])lathe(...at(u,0),H,24,[[9,.4],[9.18,.22],[9.47,.33],[10,0]],gilt,56)
    // Dev Dharma Mahabihar's gallery faces Harati across the lane.
    const side=(u,v)=>turn(-29.85,-13.8,.22,v,u)
    for(let j=-3;j<=3;j++){
      const u=j*1.73
      box(...side(u,3.14),.31,.24,H,3.15,white,.22,27)
      for(const y of [3.32,6.59,9.8]){
        face(side(u-.865,3.32),side(u+.865,3.32),H+y-.41,.41,white,28,3,1)
        beam(side(u,3.03),side(u,3.44),H+y-1.11,H+y,.14,wood,27)
      }
    }
  }
  function* buildings(){
    monastery()
    yield
    for(const [id,h,pts] of houses){
      const heights=pts.map(p=>terrain(...p)),y=Math.max(...heights),bottom=Math.min(...heights)
      const centre=pts.reduce(([x,z],[u,v])=>[x+u/4,z+v/4],[0,0])
      const scale=k=>pts.map(([x,z])=>[mix(centre[0],x,k),mix(centre[1],z,k)])
      const rim=detail?scale(1.1):pts,top=detail?scale(.49):pts
      for(let i=0;i<4;i++){
        const j=(i+1)%4,p=pts[i],q=pts[j],u=Math.max(1,Math.round(Math.hypot(p[0]-q[0],p[1]-q[1])/3))
        if(bottom<y)face(p,q,bottom-.2,y-bottom+.2,0xbda896,53,u,2)
        face(p,q,y,h,0xffebd2,id===1179993856?13:[0,4,4,1,0,8][id%6],u,Math.round(h/3))
        if(detail){
          face(rim[i],rim[j],y+h-.19,.24,wood,30,u,1)
          face(rim[i],rim[j],y+h+.05,1.15,0xd8beaa,id%4?58:35,u,1,top[i],top[j])
          face(p,q,y+h-.19,0,wood,30,u,1,rim[i],rim[j])
        }
      }
      b.flat(top.map(p=>P(...p)),y+h+(detail?1.2:0),0xccae8f,35)
    }
    yield
    for(const tower of towers){shikhara(...tower);yield}
    pagoda()
    if(!detail)return
    yield
    // Newar votives. Broad stepped feet, carved square niches, a round
    // anda, a tiny square harmika and a tapering stack of stone rings.
    let index=0
    for(const [x,z,s] of votives){
      const a=.17,k=s*(.88+rand()*.4)
      const c=[0xb8bbb9,0x979492,0xc2bdb5,0xb4a49b,0xe3dcd3,0x999fa2][index%6]
      const block=(w,h,t,id,tint=c,r=1)=>box(x,z,w*s,w*s,H+h*k,t*k,tint,a,id,54,r)
      block(2,0,.21,53,0x9b9c91)
      block(1.86,.21,.14,54,c,.88)
      block(1.5,.35,.12,33)
      block(1.24,.47,.63,index%3?33:53)
      block(1.36,1.1,.08,54)
      for(let j=0;j<4;j++){
        const f=u=>turn(x,z,a+pi*j/2,u*s,.637*s)
        face(f(-.26),f(.26),H+.51*k,.57*k,index%4?0xeadaca:0xc99483,27,1,1)
      }
      const shape=index%3===1?[[1.18,.7],[1.32,.77],[1.49,.57],[1.89,.56],[2.05,.28]]:
        [[1.18,.67],[1.33,.56],[1.59,.63],[1.91,.54],[2.06,.31]]
      lathe(x,z,H,24,shape.map(([h,r])=>[h*k,r*s]),c,index%3===0?51:49)
      block(.6,2.03,.23,33)
      block(.78,2.26,.08,54)
      const top=index%3===1?3.66:3.22
      const cap=index%3===0?0x979080:index%3===1?copper:gilt
      b.lathe(X+x,Z+z,[[.34*s,H+2.34*k],[.097*s,H+(top-.294)*k]],index%3?0xffecd2:0xb9c7d8,28,24,.17*s)
      b.lathe(X+x,Z+z,[[.097*s,H+(top-.294)*k],[.114*s,H+(top-.26)*k],[.105*s,H+(top-.203)*k],
        [.049*s,H+(top-.16)*k],[0,H+top*k]],cap,56,24)
      if(++index%4===0)yield
    }
  }

  function* dorje(){
    const at=(u,d=0)=>turn(26,9.1,.2,d,u)
    box(26,9.1,2.8,4.6,H,.5,0xae9884,.2,53,54)
    box(26,9.1,2.6,4.4,H+.5,.52,0xaaa097,.2,33)
    box(26,9.1,2.74,4.45,H+1.02,.17,brass,.2,56)
    for(const side of [-1,1]){
      face(at(-2.2,side*1.32),at(2.2,side*1.32),H+.53,.45,0xffdeac,28,8,1)
      for(const h of [.38,.48,.98,1.12])
        beam(at(-2.25,side*1.38),at(2.25,side*1.38),H+h,H+h,.066,h<.5?0x887360:gilt,56)
      for(let j=-3;j<=3;j++){
        const u=.602*j
        box(...at(u,side*1.36),.095,.086,H+.5,.49,copper,.2,32)
      }
    }
    lathe(26,9.1,H,24,[[1.19,.87],[1.25,.87],[1.31,.62],[1.42,.65]],copper,32)
    const y=H+1.83
    // A turned centre and eight curved prongs per end. Sweep a circular
    // section around each arched centreline, with its own radial normals.
    b.blob(...P(...at(0)),y,.39,.44,.63,copper,32,24,.2)
    for(const s of [-1,1]){
      for(const u of [.27,.56])b.blob(...P(...at(s*u)),y,.47,.47,.14,u>.4?brass:gilt,32,16,.2)
      b.blob(...P(...at(s*1.16)),y,.13,.13,.85,brass,56,12,.2)
      yield
      for(let j=0;j<8;j++){
        const a=tau*j/8,C=Math.cos(a),S=Math.sin(a)
        const ring=t=>{
          const u=s*(.53+1.43*t),r=.22*(1-t)+.49*Math.sin(pi*t)
          const slope=s*(-.22+.49*pi*Math.cos(pi*t))/1.43,k=1/Math.hypot(1,slope),thick=.095-.048*t
          return Array.from({length:6},(_,i)=>{
            const q=Math.cos(i*pi/3)*k,w=Math.sin(i*pi/3)
            const d=C*q-S*w,h=S*q+C*w,l=-slope*q
            const [nx,nz]=turn(0,0,.2,d,l)
            return [P(...at(u+l*thick,C*r+d*thick)),y+S*r+h*thick,t<.23?copper:t>.87?brass:j%2?gilt:gold,56,t,i/6,[nx,h,nz]]
          })
        }
        let prev=ring(0)
        for(let m=1;m<=9;m++){
          const row=ring(m/9)
          for(let i=0;i<6;i++){
            const next=(i+1)%6
            for(const v of [prev[i],row[i],row[next],row[next],prev[next],prev[i]])b.vert(...v)
          }
          prev=row
        }
      }
    }
  }

  function guardian(x,z,buddha){
    const y=terrain(x,z)+1.15,c=buddha?gold:0xb6a294,w=buddha?3:1.65
    box(x,z,w,w,Math.max(.12,y-2.5),Math.min(2.5,y-.12),0xaa8470,0,53,54)
    box(x,z,w+.15,w+.15,y,.32,c,0,buddha?56:53)
    if(buddha)post(x,z,y+.32,1.41,.39,gold,56,1.14,12)
    carve(b,buddha?'buddha':z<flight(x)[0]?'singha':'singhini',P(x,z),y+(buddha?.71:.32),-Math.PI/2,buddha?1.84:1.04,c,buddha?56:53,1)
  }

  function offerings(){
    // Soot-darkened shelves, pools of butter and lit wicks under the
    // cornice, clear of the circumambulation line.
    for(const a of shrines){
      for(const s of [-1,1]){
        const at=(u,d)=>turn(0,0,a,d,u*s)
        box(...at(1.09,13.52),.29,.59,H+.89,.085,0x635045,a,56)
        for(let i=0;i<3;i++){
          const [x,z]=at(.89+i*.19,13.58)
          lathe(x,z,H,24,[[.97,.045],[1.02,.08],[1.04,0]],copper,56)
          post(x,z,H+1.04,.024,.086+rand()*.036,0xffad3b,89,0,6)
        }
      }
    }
    for(const [x,z,s] of votives){
      const y=H+.019
      for(let i=0;i<3;i++){
        const r=.07+.17*rand()
        b.flat(rect(x+s*(rand()-.5),z+1.1*s+rand()*.19,r,r*.49,rand()*3).map(q=>P(...q)),y,.5>rand()?0xac5232:0x746358,54)
      }
    }
  }

  let seed=765
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function flags(){
    const dye=[0x405b9e,0xf4efde,0xc84440,0x418160,0xf4c447]
    function string(p,start,[x,z],y,sag){
      const n=Math.ceil(Math.hypot(x-p[0],z-p[1])/.76)
      const at=t=>[[mix(p[0],x,t),mix(p[1],z,t)],mix(start,y,t)-sag*t*(1-t)]
      for(let j=0;j<n;j++){
        const [L,l]=at(j/n),[R,r]=at((j+.87)/n)
        const flap=(q,k)=>[P(q[0]-.14,q[1]+.17+.45*rand()),k-.63-rand()*.33]
        b.quad([flap(L,l),flap(R,r),[P(...R),r],[P(...L),l]],dye[j%5],50)
      }
      for(let i=0;i<15;i++){
        const [L,l]=at(i/15),[R,r]=at((i+1)/15)
        b.quad([[P(...L),l],[P(...R),r],[P(...R),r+.033],[P(...L),l+.033]],wood)
      }
    }
    for(const [x,z,h] of anchors)string(polar(0,0,1.3,Math.atan2(z,x)),H+24.52,[x,z],terrain(x,z)+h*.72,12+rand()*4)
    for(const x of [61,238]){
      const z=flight(x)[0]
      for(const s of [-1,1])post(x,z+3.1*s,flight(x)[1]-.32,.085,6.55,brass,56,.065,6)
      string([x,z-3.1],flight(x)[1]+6,[x,z+3.1],flight(x)[1]+6,3.5)
    }
  }

  // Keep allocation of the full vertex buffer separate from the first masonry.
  if(detail)yield
  yield* courtAndHill()
  yield
  yield* stupa()
  yield
  yield* buildings()
  yield
  if(detail){
    offerings()
    yield
    yield* dorje()
    yield
    for(const g of guardians){guardian(...g);if(g===guardians[3])yield}
    yield
    flags()
  }
}

export const swayambhunath={
  name:'Swayambhunath',ne:'स्वयम्भूनाथ',at:[X,Z],radius:286,far:1600,
  ids:[201223707,115376623,255752871,257581957,1179992315,1179993484,1179997380,...houses.map(h=>h[0])],
  solids:solids.map(r=>r.map(p=>P(...p))),floor,
  stops:[[-1569,-936.75,'Eastern steps'],[-1802.35,-982.75,'Great Vajra'],[-1813,-962,'Valley viewpoint']],
  draw:withStatues(draw,90000),trees
}
