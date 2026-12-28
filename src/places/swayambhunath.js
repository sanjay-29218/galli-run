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
const ground=[],cells=new Map(),tile=x=>Math.floor(x/16)
function triangle(a,b,c){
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
  const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a)
  triangle(a,ab,ca);triangle(ab,b,bc);triangle(ca,bc,c);triangle(ab,bc,ca)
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
  [257747924,3.3,[[-23.6,18.4],[-19.6,18.6],[-19.7,21.6],[-23.8,21.4]]],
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
  [904433491,6,[[-6.7,-56.2],[-0.6,-54.3],[-2.2,-49.4],[-8.3,-51.4]]],
  [904434122,9,[[10.8,-57.8],[13.8,-57.1],[12.5,-51.0],[9.4,-51.6]]],
  [904434123,3,[[4.1,-60.5],[9.4,-59.0],[7.6,-52.6],[2.4,-54.0]]],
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
const votives=[[-13,-20,1],[-22, -33,.88],[-22.8,-5,1.08],[-20,-4,.68],[-20,2,1],[-24,2,.82],
 [-27,0,.67],[-21,6,.76],[-24,7,.9],[-18,10,.81],[-15,-24,1.2],[-9,-21,.63],[-6,-22,.9],
 [1,-19.8,.75],[7,-20,1.04],[11,-17,.6],[20,17,.93],[24,18,.68],[19,21,.72],[26,15,.77],[-1,18.6,.61]]
const anchors=[[-52,-2,18],[-47,13,16],[-26,31,18],[14,43,17],[35,26,15],
 [39,-15,18],[33,-40,15],[-18,-39,16],[-48,-36,17]]
const shrines=[.18,-.16,.18+pi/2,pi+.02,-pi/2+.08]
const solids=[circle(0,0,13.52,48),...shrines.map(a=>rect(...polar(0,0,13.47,a),1.16,1.15,a)),...towers.map(([x,z,r])=>circle(x,z,r)),rect(-17.9,-12.6,7,7,.22),
  rect(26,9.1,2.8,4.6,.2),...houses.map(h=>h[2]),...votives.map(([x,z,s])=>rect(x,z,2*s,2*s,.17))]
const rail=(p,q,w)=>rect((p[0]+q[0])/2,(p[1]+q[1])/2,Math.hypot(q[0]-p[0],q[1]-p[1]),w,Math.atan2(q[1]-p[1],q[0]-p[0]))
const lookout=[[35,10],[35,16],[34,21],[32,26],[30,33],[25,35],[18,34],[13,39],[-6,39],[-16,34],[-28,27],[-42,14]]
for(let i=1;i<lookout.length;i++)solids.push(rail(lookout[i-1],lookout[i],.42))
const guardians=[]
for(const side of [-1,1])for(const [x,buddha] of [[258,false],[249,true],[117,true],[108,false]]){
  const z=flight(x)[0]+side*(buddha?5.5:4.6)
  guardians.push([x,z,buddha])
  solids.push(rect(x,z,buddha?3:1.9,buddha?3:1.65))
}
for(let i=1;i<stairs.length;i++){
  const [x,z]=stairs[i-1],[u,v]=stairs[i]
  if(i<=3)solids.push(rail([x,z-.89],[u,v-.89],.32))
  for(const s of [-1,1])solids.push(rail([x,z+s*3],[u,v+s*3],.17))
}

// Stable mixed forest. Sample the actual faceted ground, including beneath
// each flag anchor. Clear the shrine court and both sides of the approach.
function plantHill(){
  let seed=421
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const list=[]
  function plant(x,z,kind,size){
    const [u,v]=P(x,z),h=floor(u,v)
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
    for(const {a,b:d,c,verge} of ground){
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
          for(const h of [.55,1.07])beam(at(0,s),at(count,s),n*step+h,m*step+h,.088,0xcbd1ce)
          for(let j=0;j<count;j+=8)lathe(...at(j,s),(n-j)*step,4,[[0,.055],[1.05,.055]],0xd8dce0,56)
          if(i===3)lathe(...at(count,s),m*step,4,[[0,.055],[1.05,.055]],0xd8dce0,56)
        }
      }
      for(const s of [-1,1]){
        const p=at(0,s*width),q=at(count,s*width)
        beam(p,q,n*step+.32,m*step+.32,.31,0xb3a698,53)
        beam(p,q,n*step+1.13,m*step+1.13,.09,0xd8dce0,56)
        const posts=Math.ceil(Math.hypot(x-u,z-v)/3)
        for(let j=0;j<=posts;j++){
          if(j===posts&&m)continue
          const t=j/posts
          const [u,v]=at(count*t,s*width)
          lathe(u,v,mix(n,m,t)*step,3,[[.28,.073],[1.125,.073]],0xd8dce0,56)
        }
      }
    }
    if(!detail)return
    for(let i=1;i<lookout.length;i++){
      const p=lookout[i-1],q=lookout[i],count=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/2.8)
      beam(p,q,H+.42,H+.42,.45,0xc8b299,37)
      for(const h of [.52,.84,1.22])beam(p,q,H+h,H+h,.09,0x675a4d,56)
      for(let j=0;j<=count;j++)box(mix(p[0],q[0],j/count),mix(p[1],q[1],j/count),.15,.15,H+.39,.93,0x675a4d,0,56)
    }
  }

  // Blue lids, fine black liner, vermilion corners, urna and Nepali numeral one.
  function eyes(a){
    const F=(u,d)=>turn(0,0,a,d,u)
    const panel=(pts,d,c)=>b.quad(pts.map(([u,y])=>[P(...F(u,d)),H+y]),c)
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
      const arc=(u,t)=>[s*(.14+2.23*u),10.94+.13*u+.1*Math.sin(2*pi*u)+t*Math.sin(pi*u)]
      for(let i=0;i<14;i++){
        const u=i/14,v=(i+1)/14
        for(const [k,l,d,c] of [[-.39,.35,3.04,ink],[-.29,.21,3.07,i===0||i===13?red:white],[.35,.49,3.07,0x214088],[.64,.82,3.07,ink]])
          panel([arc(u,k),arc(v,k),arc(v,l),arc(u,l)],d,c)
      }
      dot(s*1.23,10.98,.268,3.1,ink)
      dot(s*1.17,11.06,.064,3.13,white)
    }
    dot(0,11.77,.22,3.04,ink);dot(0,11.77,.157,3.07,red);dot(0,11.77,.065,3.1,white)
    strip([[.05,10.13],[.06,10.33],[-.15,10.36],[-.31,10.2],[-.26,9.99],[-.04,9.91],[.29,10.04],[.36,10.33],[.23,10.54],[-.08,10.6],[-.39,10.43]],3.05,0x152b6f,.07)
    strip([[-.04,9.91],[-.13,9.73],[.12,9.52],[.22,9.3]],3.05,0x152b6f,.07)
  }

  function* stupa(){
    const n=detail?64:20
    const dome=[[0,13.25],[.54,13.25],[.63,12.3],[1.48,12.1]]
    for(let i=1,k=detail?14:5;i<=k;i++){
      const a=i*pi/(2*k)
      dome.push([1.48+7.1*Math.sin(a),i===k?0:12.1*Math.cos(a)])
    }
    lathe(0,0,H,n,dome,0xf1ede6,51)
    box(0,0,6,6,H+7.96,5.18,gold,.18,56)
    box(0,0,6.54,6.54,H+12.68,.54,brass,.18,56,56)
    for(let i=0;i<4;i++){
      const a=i*pi/2+.18
      eyes(a)
      if(!detail)continue
      const relief=(u,v,y,Y,id)=>face(turn(0,0,a,3.02,u),turn(0,0,a,3.02,v),H+y,Y-y,gold,id,Math.ceil(v-u),1)
      relief(-3,3,8.58,9.15,56);relief(-3,3,11.99,12.53,56)
      for(const u of [-3,2.56])relief(u,u+.44,9.15,11.99,56)
      const Q=(u,v,h)=>[P(...turn(0,0,a,v,u)),H+h]
      for(const [u,v] of [[-2.95,-1.45],[-1.45,0],[0,1.45],[1.45,2.95]]){
        const h=t=>13.22+2.22*(1-Math.abs(t)/3)
        b.quad([Q(u,3.07,13.21),Q(v,3.07,13.21),Q(v,3.07,h(v)),Q(u,3.07,h(u))],gold,56)
        beam(turn(0,0,a,3.12,u),turn(0,0,a,3.12,v),H+h(u),H+h(v),.12,brass,56)
      }
      for(const h of [8.75,12.5])beam(turn(0,0,a,3.12,-3.1),turn(0,0,a,3.12,3.1),H+h,H+h,.18,red)
    }
    const spire=[[13.2,2.86]]
    if(detail)for(let i=0;i<13;i++){
      const y=13.2+i*.78,r=2.86-i*.166
      spire.push([y+.34,r-.08,0x574440,56],[y+.38,r+.07],[y+.69,r+.02],[y+.78,r-.166])
    }
    else spire.push([23.34,.7])
    spire.push([23.48,1.22],[24.35,1.22,red,50],[24.5,1.46],[24.7,1.46],[25.37,.55],[25.59,.34],[26.13,.46],[27.7,0])
    lathe(0,0,H,detail?48:12,spire,gold,56)
    if(!detail)return
    // Saffron water thrown in scallops just below the harmika.
    for(let i=0;i<112;i++){
      const mark=(j,offset)=>{
        const a=.59+.078*Math.sin(j*pi/8)**2+offset
        return [P(...polar(0,0,12.1*Math.sin(a)+.028,j*tau/112)),H+1.51+7.1*Math.cos(a)]
      }
      b.quad([mark(i,0),mark(i+1,0),mark(i+1,.021),mark(i,.021)],0xd79541,50)
    }
    yield
    // Wheel galleries punctuated by the five Buddha shrines.
    lathe(0,0,H,72,[[.44,13.36],[.6,13.36],[.6,12.58],[1.43,12.58,wood,30],[1.48,13.4],[1.64,13.4],[1.98,12]],0xc3ac8c,53)
    for(let j=0;j<144;j++){
      const a=j*tau/144
      if(shrines.some(t=>Math.cos(a-t)>.989))continue
      const p=polar(0,0,12.98,a)
      prayerWheel(b,P(...p),H+.62,.201,.84)
      if(j%4===0)box(...polar(0,0,13.26,a+.021),.13,.12,H+.59,.91,wood,a)
    }
    yield
    for(const a of shrines){
      const at=(d,u=0)=>turn(0,0,a,d,u)
      box(...at(12.46),1.88,3.22,H+.42,3.45,wood,a,31)
      for(const s of [-1,1])box(...at(13.45,1.37*s),.32,.34,H+.5,3.35,gold,a,56)
      box(...at(12.53),2.2,3.66,H+3.79,.42,gold,a,56)
      box(...at(12.53),2.14,3.58,H+4.21,1.16,gold,a,56,56,.42)
      post(...at(12.53),H+5.37,.38,.94,gold,56,0)
      box(...at(13.45),.18,1.8,H+.5,2.99,0x493d38,a,30)
      lathe(...at(13.53),H,12,[[0,.55],[.16,.55],[.27,.43],[.86,.43],[.99,.55],[1.1,.55],[1.1,0]],brass,56)
      for(let j=0;j<12;j++){
        const arc=t=>[P(...at(13.61,.79*Math.cos(t))),H+2.52+.79*Math.sin(t)]
        const [p,h]=arc(pi*j/12),[q,Y]=arc(pi*(j+1)/12)
        b.beam(p,q,h,Y,.107,gold,56)
      }
      carve(b,'buddha',P(...at(13.67)),H+1.1,a-pi/2,.84,gold,56,0)
    }
  }

  function shikhara(x,z,r){
    const n=detail?40:10
    lathe(x,z,H,n,[[0,r],[.64,r,0xc6b4a8,53],[.9,r-.3],[3.5,r-.35],[3.8,r],[4.12,r-.12,0xe7aba3,51],
      [4.38,r-.42],[9,r-.54],[13.92,r-1.24],[14.31,r-1.04],[14.58,r-1.24],[15.3,1.15,0xa6a296,35],
      [15.51,.82,gold,56],[15.82,.9,gold,56],[16.08,.45,gold,56],[17,0,gold,56]],white,51)
    if(!detail)return
    for(let i=0;i<24;i++){
      const a=i*tau/24
      const A=polar(x,z,r-.4,a),B=polar(x,z,r-.51,a),C=polar(x,z,r-1.21,a)
      beam(A,B,H+4.4,H+9,.13,0xe4ded0,51);beam(B,C,H+9,H+14,.13,0xe4ded0,51)
      if(i%3===0)for(let j=0;j<5;j++)
        box(...polar(x,z,r-.44-.14*j,a),.08,.145,H+9+j*1.04,.2,wood,a)
    }
    for(let i=0;i<4;i++){
      const a=.18+pi*i/2
      const f=(w,d,y,h,c,id,k=1)=>box(...polar(x,z,r-.63,a),d,w,H+y,h,c,a,id,id,k)
      f(2.62,1.25,.45,3.07,white,31);f(3.27,1.84,3.52,.46,white,51)
      f(3,1.7,3.98,.39,0xbf8277,35,.78);f(2.12,1.35,4.37,1.86,white,51)
      f(2.42,1.61,6.23,.25,0xe3b6ac,35);f(2.58,1.5,6.48,1.69,0xe0b6a6,51,.11)
      box(...polar(x,z,r+.13,a),.16,.59,H+4.54,1,ink,a,30)
    }
  }

  function pagoda(){
    const x=-17.9,z=-12.6,a=.22
    const level=(w,y,h,c,id,k=1)=>box(x,z,w,w,H+y,h,c,a,id,id,k)
    level(7.2,0,.51,0xae9681,53)
    level(6.7,.51,.52,0xc6b29b,37)
    level(5.8,1.03,2.84,0xffedcb,31)
    for(const [w,h] of [[9.65,4.13],[6.38,8.22]]){
      if(h>5)level(3.87,6.22,2.06,0xdfaa7d,29)
      level(w*.92,h-.36,.35,wood,28)
      level(w,h,.26,gold,56)
      b.flat(rect(x,z,w,w,a).map(p=>P(...p)),H+h,wood,30)
      level(w,h+.26,1.87,gold,56,.42)
      if(!detail)continue
      for(let i=0;i<4;i++){
        const at=(u,v)=>turn(x,z,a+i*pi/2,u,v)
        for(let j=-3;j<=3;j++){
          const u=w*j/7
          beam(at(u*.53,w*.29),at(u,w*.47),H+h-1.8,H+h,.17,wood,27)
          beam(at(u,w*.5),at(u*.42,w*.21),H+h+.3,H+h+2.2,.082,brass,56)
          if(h<5)box(...at(u*.66,w*.31),.17,.17,H+1,2.9,wood,a,27)
        }
        beam(at(w*.5,w*.5),at(w*.56,w*.56),H+h+.23,H+h+.95,.16,brass,56)
        face(at(-w*.46,w*.466),at(w*.46,w*.466),H+h-.57,.28,red,50,9,1)
      }
    }
    lathe(x,z,H,10,[[10.35,1.25],[10.63,.5],[11,.68],[11.4,.32],[12.4,0]],gold,56)
  }

  function buildings(){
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
    for(const tower of towers)shikhara(...tower)
    pagoda()
    if(!detail)return
    for(const [x,z,s] of votives){
      const c=x<0?0x82746a:0x9d806c
      box(x,z,2*s,2*s,H,.42*s,c,.17,53,54)
      box(x,z,1.7*s,1.7*s,H+.42*s,.73*s,c,.17,27,54,.79)
      lathe(x,z,H,8,[[1.15,.74],[1.28,.95],[1.48,.69],[1.82,.71],[2.26,.41],[2.26,.27],[2.5,.36],[3.51,.08],[3.67,.19],[4,0]].map(([h,r])=>[h*s,r*s]),c,53)
    }
  }

  function dorje(){
    const at=(u,d=0)=>turn(26,9.1,.2,d,u)
    box(26,9.1,2.8,4.6,H,.5,0xae9884,.2,53,54)
    box(26,9.1,2.6,4.4,H+.5,.52,wood,.2,28)
    box(26,9.1,2.74,4.45,H+1.02,.17,brass,.2,56)
    post(26,9.1,H+1.19,.77,.21,gold,56,.66,16)
    const y=H+1.83
    // A turned centre and eight curved prongs per end. Sweep a circular
    // section around each arched centreline, with its own radial normals.
    b.blob(...P(...at(0)),y,.39,.44,.63,gold,56,16,.2)
    for(const s of [-1,1]){
      for(const u of [.27,.56])b.blob(...P(...at(s*u)),y,.47,.47,.14,gold,56,12,.2)
      b.blob(...P(...at(s*1.16)),y,.13,.13,.85,brass,56,12,.2)
      for(let j=0;j<8;j++){
        const a=tau*j/8,C=Math.cos(a),S=Math.sin(a)
        const ring=t=>{
          const u=s*(.53+1.43*t),r=.22*(1-t)+.49*Math.sin(pi*t)
          const slope=s*(-.22+.49*pi*Math.cos(pi*t))/1.43,k=1/Math.hypot(1,slope),thick=.095-.048*t
          return Array.from({length:6},(_,i)=>{
            const q=Math.cos(i*pi/3)*k,w=Math.sin(i*pi/3)
            const d=C*q-S*w,h=S*q+C*w,l=-slope*q
            const [nx,nz]=turn(0,0,.2,d,l)
            return [P(...at(u+l*thick,C*r+d*thick)),y+S*r+h*thick,gold,56,t,i/6,[nx,h,nz]]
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

  let seed=765
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function flags(){
    const dye=[0x405b9e,0xf4efde,0xc84440,0x418160,0xf4c447]
    function string(p,start,[x,z],y,sag){
      const n=Math.ceil(Math.hypot(x-p[0],z-p[1])/.76)
      const at=t=>[[mix(p[0],x,t),mix(p[1],z,t)],mix(start,y,t)-sag*t*(1-t)]
      for(let j=0;j<n;j++){
        const [L,l]=at(j/n),[R,r]=at((j+.87)/n)
        const flap=(q,k)=>[P(q[0]-.09,q[1]+.16+.22*rand()),k-.85-rand()*.21]
        b.quad([flap(L,l),flap(R,r),[P(...R),r],[P(...L),l]],dye[j%5],50)
      }
      for(let i=0;i<15;i++){
        const [L,l]=at(i/15),[R,r]=at((i+1)/15)
        b.quad([[P(...L),l],[P(...R),r],[P(...R),r+.033],[P(...L),l+.033]],wood)
      }
    }
    for(const [x,z,h] of anchors)string(polar(0,0,1.3,Math.atan2(z,x)),H+24.52,[x,z],terrain(x,z)+h*.72,8)
    for(const x of [61,238]){
      const z=flight(x)[0]
      for(const s of [-1,1])post(x,z+3.1*s,flight(x)[1]-.32,.085,6.55,brass,56,.065,6)
      string([x,z-3.1],flight(x)[1]+6,[x,z+3.1],flight(x)[1]+6,3.5)
    }
  }

  yield* courtAndHill()
  yield
  yield* stupa()
  yield
  buildings()
  yield
  if(detail){
    dorje()
    for(const g of guardians)guardian(...g)
    flags()
  }
}

export const swayambhunath={
  name:'Swayambhunath',ne:'स्वयम्भूनाथ',at:[X,Z],radius:286,far:1600,
  ids:[201223707,115376623,255752871,257581957,1179992315,1179993484,1179997380,...houses.map(h=>h[0])],
  solids:solids.map(r=>r.map(p=>P(...p))),floor,
  stops:[[-1569,-936.75,'Eastern steps'],[-1802.35,-982.75,'Great Vajra'],[-1813,-962,'Valley viewpoint']],
  draw:withStatues(draw,88000),trees
}
