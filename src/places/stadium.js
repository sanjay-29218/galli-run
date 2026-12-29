import {civic,rich} from './civic.js'
import {glazing} from '../houses-glass.js'
import {withStatues} from '../statues.js'
// Local pitch axes from OSM way 172474075. The bends share the centres
// of the track semicircles, so the same radial coordinate drives the steps.
const angle=-.279, C=Math.cos(angle), S=Math.sin(angle)
const pos=(x,z)=>[580+C*x-S*z,1217+S*x+C*z]
const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
const white=0xf4f2ed,steel=0x59646a,stone=0xd7d0bd,gold=0xe8b040,bronze=0x48605a
const half=42.5, rows=34, rise=.28, run=.485, outer=51+rows*run
const solids=[]
for(const s of [-1,1])for(const j of [-1,1]){
  const z=s*(55+j*7)
  solids.push([pos(-65.5,z-2.5),pos(-60.5,z-2.5),pos(-60.5,z+2.5),pos(-65.5,z+2.5)])
}
function sections(n,fn){
  for(const sign of [-1,1]){
    for(let i=0;i<n;i++){
      const ray=j=>r=>pos(sign*r*Math.cos(j*Math.PI/n),sign*(half+r*Math.sin(j*Math.PI/n)))
      fn(ray(i),ray(i+1),i,false,sign===1?i>=n-3:i<3,false)
    }
    for(let i=0;i<8;i++){
      const ray=j=>r=>pos(sign*r,sign*half*(j/4-1))
      fn(ray(i),ray(i+1),i,sign<0,false,true)
    }
  }
}
// The mapped path cuts a chord under the north bend. End the lower
// terraces at the concourse and leave two open bays in the perimeter.
const concourse=51+11*run
function passage(a,i){
  if(a(outer)[1]>1160||i<12||i>21)return null
  return i===12||i>=20?'portal':'hall'
}
// Pale blue wall between the track and the seats, open at every fourth bay.
const parapet=(a,i,gap)=>!gap&&!passage(a,i)&&i%4!==1
// Advertising boards behind both goals and along the far touchline.
const boards=[]
for(let i=0;i<9;i++)for(const s of [-1,1])boards.push([(i-4)*7.3,s*55.9,7,.14])
for(let i=0;i<14;i++)if(i!==6&&i!==7)boards.push([36.15,(i-6.5)*7.3,.14,7])
for(const [x,z,w,d] of boards)solids.push([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>pos(x+i*w/2,z+j*d/2)))
sections(24,(a,b,i,main,gap)=>{
  if(passage(a,i)==='portal')return
  if(!gap)solids.push([a(outer-.25),b(outer-.25),b(outer),a(outer)])
  if(parapet(a,i,gap))solids.push([a(49.85),b(49.85),b(50.15),a(50.15)])
})
function floor(x,z){
  const dx=x-580,dz=z-1217
  if(Math.abs(dx)>105||Math.abs(dz)>120)return null
  const u=C*dx+S*dz,v=Math.max(0,Math.abs(C*dz-S*dx)-half)
  if(v>0&&u<0&&v<-.414214*u)return null
  // Distance to the actual polygon side rather than its circumscribed circle.
  const step=Math.PI/24,theta=(Math.floor(Math.atan2(v,u)/step)+.5)*step
  const r=v===0?Math.abs(u):(u*Math.cos(theta)+v*Math.sin(theta))/Math.cos(step/2)
  if(C*dz-S*dx< -half&&u>=0&&Math.atan2(v,u)>=2*step&&r>=concourse&&r<outer)return .032
  return r>=51&&r<outer?(1+Math.floor((r-51)/run))*rise:null
}
function* arena(b,near){
  const box=(x,z,w,d,y,h,c,id=50)=>b.box(...pos(x,z),w,d,y,h,c,angle,id,id)
  const line=(x,z,u,v)=>{
    const dx=x===u?.075:0,dz=z===v?.075:0
    b.flat([pos(x-dx,z-dz),pos(u-dx,v-dz),pos(u+dx,v+dz),pos(x+dx,z+dz)],.145,white)
  }
  const arc=(x,z,r,start,end,n=36)=>{
    const pt=i=>pos(x+r*Math.cos(i),z+r*Math.sin(i))
    for(let i=0;i<n;i++){
      const a=start+(end-start)*i/n,d=a+(end-start)/n
      b.flat([pt(a),pt(d),pos(x+(r+.16)*Math.cos(d),z+(r+.16)*Math.sin(d)),pos(x+(r+.16)*Math.cos(a),z+(r+.16)*Math.sin(a))],.15,white)
    }
  }
  const bays=[]
  sections(24,(...args)=>bays.push(args))
  function bay(a,d,i,main,gap,straight){
    const band=(r,t,y,c,id=50)=>b.flat([a(r),d(r),d(t),a(t)],y,c,id,undefined,3)
    band(36.5,51,.068,0xc36554,48)
    if(!near)band(46.3,46.5,.094,white)
    if(near&&parapet(a,i,gap)){
      for(const r of [49.85,50.15])b.wall(a(r),d(r),0,1.2,0xc2e2e6,42,3,.4)
      band(49.8,50.2,1.2,0xe6efee,48)
      for(const y of [1.55,1.95])b.beam(a(50),d(50),y,y,.05,steel,56)
      for(let j=0;j<4;j++)b.wall(mix(a(50),d(50),j/4),mix(a(50),d(50),j/4+.008),1.2,2,steel,56)
    }
    if(near)for(let j=0;j<=8;j++)band(36.5+j*1.22,36.59+j*1.22,.097,white)
    const p=a(36.5),q=d(36.5)
    for(const point of [p,q,pos(0,0)])b.vert(point,.065,straight?0xbddac9:0xc36554,straight?45:48,point[0]/2.5,point[1]/2.5)
    if(gap)return
    const hall=passage(a,i),door=hall==='portal'
    const seat=straight?main?i%4<2?0x3a7fbe:0xd0443c:0x2b8c62:[0x2b8c62,0xeebb35,0xcc4440][Math.floor(i/8)]
    if(near){
      for(let j=0;j<rows;j++){
        const r=51+j*run,y=j*rise
        b.wall(a(r),d(r),y,y+rise,0xc4c2bb,42,3,.095)
        band(r,r+run,y+rise,0xd3d1c9,42)
        if(j%3===1&&j!==16){
          // Tilt each seat back into its tread, leaving the aisle on both ends.
          const l=a(r+.29),h=d(r+.29),f=a(r+.41),g=d(r+.41)
          const front=a(r-.12),end=d(r-.12)
          const color=seat
          const count=Math.round(Math.hypot(l[0]-h[0],l[1]-h[1])*.76/.81)
          b.flat([mix(front,end,.12),mix(front,end,.88),mix(f,g,.88),mix(f,g,.12)],y+.58,color,50,undefined,3)
          for(let k=0;k<count;k++){
            const s=.12+k*.76/count,t=s+.66/count
            b.wall(mix(l,h,s),mix(l,h,t),y+.28,y+.92,color,50,.2,.2,mix(f,g,s),mix(f,g,t))
          }
        }
      }
    }else b.wall(a(51),d(51),0,9.52,seat,49,3,6,a(outer),d(outer))
    if(hall){
      band(concourse,outer,.032,0xded9c9,48)
      band(concourse,outer,2.94,0xaea99c,49)
      b.wall(a(concourse),d(concourse),0,3.08,0xd9d6cc,42,3,1)
      b.wall(a(concourse+.04),d(concourse+.04),.7,1.12,0x537696,50,3,1)
      if(near){
        b.beam(a(concourse),a(outer),2.94,2.94,.24,steel,56)
        b.beam(a(60),a(63),2.68,2.68,.11,white,89)
      }
    }
    b.wall(a(outer),d(outer),door?2.94:0,10,0xd9d6cc,42,3,3)
    const roof=main?0xecebe4:0xa9bfc9,front=main?47:54,high=main?16:13.5
    b.wall(a(69),d(69),12.8,high,roof,57,4,(69-front)/2,a(front),d(front))
    b.wall(a(front),d(front),high-.48,high,white,50,3,.16)
    b.wall(a(69),d(69),12.3,12.8,steel,56,8,.5)
    b.beam(a(outer),a(front),12.65,high-.35,.26,steel,56)
    if(near){
      if(!(door&&i===21))b.box(...a(outer),.54,.54,0,12.9,0xe6e3da,0,42,48)
      b.beam(a(outer),a(front+3),9.4,high-1,.21,steel,56)
      b.wall(a(outer+.04),d(outer+.04),3,3.5,0x647f94,50,3,.17)
      glazing(b,a(outer+.05),d(outer+.05),4,8.7,0xdde5e9,7,2)
      if(!door)b.wall(a(outer+.07),d(outer+.07),.12,2.8,0x7393a3,57,4,1.4)
      if(rich){
        // Alternating webs between the two radial roof chords.
        for(let j=0;j<3;j++){
          const node=i=>[a(outer+(front+3-outer)*i/3),i%2?9.4+(high-10.4)*i/3:12.65+(high-13)*(outer-front-3)/(outer-front)*i/3]
          const [p,y]=node(j),[q,h]=node(j+1)
          b.beam(p,q,y,h,.086,white,56)
        }
        if(!hall){
          // Raking white props under the roof edge.
          if(i%2)b.beam(a(56),a(front+2.6),2.8,high-.5,.17,white,56)
        }
      }
      b.beam(a(outer),d(outer),10.2,10.2,.42,white)
    }
  }
  for(let i=0;i<bays.length;i++){
    bay(...bays[i])
    if(i%8===7)yield
  }
  b.flat([pos(-36.4,-55.4),pos(36.4,-55.4),pos(36.4,55.4),pos(-36.4,55.4)],.088,0xa9d596,45,undefined,2.5)
  yield
  for(let i=0;i<14;i++){
    const z=(i-7)*7.55
    b.flat([pos(-35.5,z),pos(35.5,z),pos(35.5,z+7.55),pos(-35.5,z+7.55)],.11,i%2?0x80c490:0xb9e8a1,45,undefined,2.5)
  }
  if(near&&rich)for(const [i,[x,z,w,d]] of boards.entries()){
    const c=[0x27418a,0xf3f1ea,0xb4312c,0x1f6f5b,0x2b2f38,0xe5b93c][i%6],ink=i%6===1||i%6===5?0x27418a:0xf6f1e2
    box(x,z,w,d,.1,.98,c)
    if(i%3)for(const t of [-.34,.34])for(const k of [-1,1])w>d?box(x+t*w,z+k*.075,1.1,.02,.5,.2,ink):box(x+k*.075,z+t*d,.02,1.1,.5,.2,ink)
    else{
      // Facing the pitch.
      const k=w>d?-Math.sign(z):-1
      civic.lettering(b,'rangasala',(t,y)=>[w>d?pos(x+k*t,z+k*.08):pos(x+k*.08,z+t*-k),.42+y],.86,ink)
    }
    if(i%9===8)yield
  }
  if(near&&rich){
    // The name stands on the roof edge of the main stand.
    civic.lettering(b,'rangasala',(t,y)=>[pos(-47.1,-t),16.45+y],3.6,0xb8322f,50)
    for(let j=-6;j<=6;j++)b.beam(pos(-47.2,j*1.6),pos(-49.4,j*1.6),17.9,15.95,.09,steel,56)
    for(const y of [16.4,18.6])b.beam(pos(-47.2,-10.4),pos(-47.2,10.4),y,y,.08,steel,56)
  }
  yield
  if(near){
    for(const x of [-6,6])box(x,94,.46,.5,0,9,steel,56)
    box(0,94,17,1,7,5.4,steel,56)
    box(0,93.44,16,.14,7.46,4.5,0x40474a)
    for(const x of [-3,3]){
      for(const y of [8.45,10.85])box(x,93.33,1.7,.1,y,.23,white)
      for(const u of [-.8,.8])box(x+u,93.34,.22,.1,8.45,2.52,white)
    }
    for(const y of [9.1,10.1])box(0,93.33,.3,.1,y,.3,gold)
    yield
    if(rich)for(const k of [-1,1]){
      for(const z of [-52.85,52.85]){
        box(k*35.5,z,.048,.048,.11,1.54,white)
        b.wall(pos(k*35.5,z),pos(k*35.95,z),1.32,1.65,0xf8cd24,50)
      }
      for(let j=0;j<8;j++)line(k*36.5+j*1.22,34,k*37.72+j*1.22,34)
      for(const t of [-1,1]){
        box(k*47,12*t,.24,9.1,.12,2,steel,56)
        box(k*46.5,12*t,1.52,9.2,2.12,.16,0x4895be,56)
        for(let j=0;j<10;j++){
          const z=t*12-3.65+j*.8
          box(k*46.6,z,.64,.72,.49,.14,0x366097)
          box(k*46.85,z,.1,.72,.63,.65,0x4177ae)
        }
      }
    }
    arc(0,0,9.15,0,Math.PI*2)
    line(-35.5,0,35.5,0)
    for(const s of [-1,1]){
      const z=s*52.85
      line(35.5*s,-52.85,35.5*s,52.85)
      line(-35.5,z,35.5,z)
      for(const [w,l] of [[20.16,16.5],[9.16,5.5]]){
        line(-w,z-l*s,w,z-l*s)
        for(const a of [-w,w])line(a,z,a,z-l*s)
      }
      arc(0,z-11*s,9.15,-s*.65,-s*2.492,16)
      box(0,z-11*s,.32,.32,.12,.04,white)
      for(const a of [-3.66,3.66]){
        box(a,z,.15,.15,0,2.54,white)
        b.beam(pos(a,z+2*s),pos(a,z),.15,2.54,.09,white)
      }
      box(0,z,7.46,.15,2.44,.15,white)
      for(let j=0;j<=28;j++)b.beam(pos((j-14)*.26,z+2*s),pos((j-14)*.26,z),.15,2.45,.025,white)
      for(let j=1;j<10;j++)box(0,z+s*2*(1-j/10),7.32,.028,.15+j*.23,.028,white)
    }
  }
  for(const s of [-1,1]){
    b.flat([pos(-73,s*43),pos(-51,s*43),pos(-50,s*63),pos(-73,s*66)],.032,0xeae6de,60,undefined,2)
    // Two breaks in the western stand, with ticket offices flanking the route.
    for(const a of [0,Math.PI/8]){
      const end=r=>pos(-r*Math.cos(a),s*(half+r*Math.sin(a)))
      b.quad([[end(51),0],[end(outer),0],[end(outer),9.52],[end(51),.28]],0xcfccc2,42,6,3)
      if(near) b.beam(end(51),end(outer),.36,9.65,.16,white)
    }
    for(const j of [-1,1]){
      box(-63,s*(55+j*7),5,5,0,3.9,0xead9bd,42)
      if(near){
        box(-65.52,s*(55+j*7),.1,5,0,.7,0x8f463e,59)
        for(const k of [-2.35,2.35])box(-65.55,s*(55+j*7)+k,.16,.3,0,3.9,0xf4ead6,42)
      }
      if(near){
        box(-65.55,s*(55+j*7),.15,3,1,1.6,steel,29)
        box(-63,s*(55+j*7),5.6,5.6,3.9,.33,0x587c95)
      }
    }
    if(!near)box(-63,55*s,8,17.6,6,1.6,0x4b3a35,57)
    if(near){
      // Timber pagoda roof over maroon buttresses, with the name in brass.
      const eave=(k,y)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[pos(-63.4+u*4.9*k,55*s+v*(4.4+4.9*k)),y])
      for(const [k,y,l,h] of [[1,6.1,.8,6.75],[.8,6.75,.14,8.6]]){
        const e=eave(k,y),r=eave(l,h)
        for(let j=0;j<4;j++)b.quad([e[j],e[(j+1)%4],r[(j+1)%4],r[j]],0x6e5a52,58,j%2?5:3,1.2)
      }
      const under=eave(1,6.02).map(q=>q[0])
      b.flat(under,6.02,0x4a362e,30,undefined,2)
      for(let j=0;j<4;j++)b.beam(under[j],under[(j+1)%4],6.16,6.16,.3,0x3d2c26,30)
      for(let j=-9;j<=9;j++)b.beam(pos(-68.3,55*s+j),pos(-58.5,55*s+j),6.02,6.02,.11,0x35261f,30)
      for(let j=-4;j<=4;j++)b.beam(pos(-63.4+j,55*s-9.3),pos(-63.4+j,55*s+9.3),5.95,5.95,.08,0x35261f,30)
      b.beam(pos(-63.4,55*s-4.4),pos(-63.4,55*s+4.4),8.66,8.66,.24,0x3d2c26,30)
      if(rich)civic.lettering(b,'rangasala',(t,y)=>[pos(-68.05,55*s+t),4.42+y],1.5,0xe2b44e,56)
      b.beam(pos(-67.95,55*s-4.6),pos(-67.95,55*s+4.6),5.98,5.98,.1,0x3d2c26,30)
      for(const j of [-1,1])for(const x of [-65.7,-60.4]){
        const z=t=>55*s+j*t
        box(x,z(4.75),.9,.9,0,6,0x8f463e,59)
        b.beam(pos(x,z(5)),pos(x,z(8.6)),4.2,6,.42,0x8f463e,59)
        b.beam(pos(x,z(8.6)),pos(x,z(5)),4.2,6,.42,0x8f463e,59)
        box(x,z(4.75),1.05,1.05,0,.5,stone,53)
      }
      for(const j of [-1,1]){
        box(-63,55*s+j*4.25,.35,.35,0,4,steel,56)
        box(-65.8,55*s+j*7,.62,3.4,.94,.13,white)
      }
    }
    for(const u of [-1,1]){
      const p=pos(u*55,s*82),a=Math.atan2(-u*55,s*82)+angle
      b.drum(...p,0,1,38,0xb2b7b6,56,.37,near?12:6)
      b.box(...p,9,1,37,5,steel,a,56,56)
      if(near){
        const loc=(w,d)=>[p[0]+w*Math.cos(a)-d*Math.sin(a),p[1]+w*Math.sin(a)+d*Math.cos(a)]
        for(let k=-4;k<=4;k++)for(let j=0;j<5;j++)
          b.wall(loc(k*.96-.38,-.55),loc(k*.96+.38,-.55),37.2+j*.97,37.91+j*.97,0xf4efd8,89)
        for(const k of [-4,4])b.beam(p,loc(k,0),33,37,.24,steel,56)
        b.drum(...p,0,1.6,1.3,stone,33)
      }
    }
  }
}

const field=[[470,423],[721,431],[731,677],[717,699],[708,718],[622,699],[608,684],[591,677],[576,679],[558,686],[470,665],[456,652]]
const gate=(x,z)=>[589.15+z+.2*x,710.75-x+.2*z]
const rect=(x,z,w,d)=>[[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]]
// The side arches stand on continuous stone plinths. The central
// opening and the two gaps in the circular railing remain walkable.
for(const k of [-1,1])solids.push([gate(5.2*k,-1.6),gate(11.9*k,-1.6),gate(11.9*k,1.6),gate(5.2*k,1.6)])
const monuments=[[480,447],[711,453],[697,699],[482,655]]
for(const [x,z] of monuments)solids.push(rect(x,z,2.5,1.5))
function railing(p,q){
  const u=q[0]-p[0],v=q[1]-p[1],r=.09/Math.hypot(u,v)
  const edge=(a,t)=>[a[0]+v*t,a[1]-u*t]
  solids.push([edge(p,r),edge(q,r),edge(q,-r),edge(p,-r)])
}
const post=i=>[589.15+14.1*Math.cos(i*Math.PI/24),710.75+14.1*Math.sin(i*Math.PI/24)]
for(let i=0;i<48;i++)if(i%24!==0&&i%24!==23)railing(post(i),post(i+1))
function* memorial(b,near){
  const circle=(i,r)=>[589.15+r*Math.cos(i*Math.PI/32),710.75+r*Math.sin(i*Math.PI/32)]
  for(let i=0;i<64;i++){
    for(const [r,t,y,id] of [[14.7,25,.056,47],[13,14.7,.17,60]]){
      b.flat([circle(i,r),circle(i+1,r),circle(i+1,t),circle(i,t)],y,0xecebe6,id,undefined,id===47?3:2)
    }
    b.wall(circle(i,14.7),circle(i+1,14.7),0,.17,stone,48)
    for(const v of [circle(i,13),circle(i+1,13),circle(0,0)])b.vert(v,.17,0xdbdac9,45,v[0]/2.5,v[1]/2.5)
  }
  const box=(x,z,w,d,y,h,c,id=50)=>b.box(...gate(x,z),w,d,y,h,c,-Math.atan(5),id,id)
  function arch(x,w,y,h,depth){
    for(const s of [-1,1]){
      const n=near?(w>3?36:20):5
      const point=(i,z,outer)=>{
        const t=i/n
        return [gate(x+s*(w+(outer?1.2:0))*(1-t),z),y+h*(1.58*t-.58*t*t)+(outer?1.14:0)]
      }
      for(let i=0;i<n;i++){
        for(const z of [-depth,depth]){
          for(const [j,k] of [[i,0],[i+1,0],[i+1,1],[i+1,1],[i,1],[i,0]]){
            const [p,y]=point(j,z,k)
            b.vert(p,y,0xe9e7e2,50,(p[1]-710)/2,y/2)
          }
        }
        for(const k of [0,1]){
          for(const [j,z] of [[i,-depth],[i,depth],[i+1,depth],[i+1,depth],[i+1,-depth],[i,-depth]]){
            const slope=h*(1.58-1.16*j/n),dir=k?1:-1
            b.vert(...point(j,z,k),0xe8e3d9,52,z/3,j/n*Math.hypot(w,h)/3,
              [dir*s*.2*slope,dir*(w+1.2*k),-dir*s*slope])
          }
        }
      }
    }
  }
  // Stone pediments closing the open triangular spaces beneath the ridges.
  function pediment(x,w,h,rise,depth){
    for(const z of [-depth,depth]){
      for(const [u,y] of [[-w,h],[w,h],[0,h+rise]])b.vert(gate(x+u,z),y,white,52,u/2,y/2)
    }
    for(const s of [-1,1])b.wall(gate(x+s*w,-depth),gate(x+s*w,depth),h,h+rise,white,52,1,1,gate(x,-depth),gate(x,depth))
  }
  pediment(0,2.56,12.82,1.22,1.04)
  arch(0,5.45,1.5,6.8,1.55)
  arch(0,1.65,9.2,2.5,1.15)
  yield
  for(const s of [-1,1]){
    if(near)pediment(8.6*s,2.65,5.52,.93,1.38)
    arch(8.6*s,1.65,1.5,2.7,1.55)
    for(const x of [6,11.1])box(s*x,0,1.6,3.2,.16,1.42,white)
    box(8.6*s,0,3.9,2.8,.2,1.37,stone)
    box(8.6*s,0,6.4,3.5,5.25,.29,white)
    for(const j of [-1,1]){
      b.beam(gate(8.6*s+j*2.7,0),gate(8.6*s+j*1.1,0),5.32,4.35,1.5,stone,52)
      box(8.6*s+j*2.45,0,1.35,3.1,1.45,1.05,white)
    }
    box(2.1*s,0,.94,2.25,8.2,4.3,white)
    if(near)for(const j of [-1,1])b.beam(gate(8.6*s+j*2.7,0),gate(8.6*s,0),5.55,6.5,.3,stone,52)
  }
  box(0,0,4.8,2.7,8.45,.8,white)
  box(0,0,6.1,2.9,12.46,.38,white)
  yield
  for(const s of [-1,1])b.beam(gate(2.6*s,0),gate(0,0),12.8,14.1,.4,stone,52)
  if(near){
    for(let i=0;i<48;i++){
      const pt=post
      if(i%24===0||i%24===23)continue
      b.beam(pt(i),pt(i+1),.56,.56,.4,stone,52)
      b.beam(pt(i),pt(i+1),1.45,1.45,.07,steel,56)
      for(let j=0;j<6;j++)b.wall(pt(i+j/6),pt(i+j/6+.03),.53,1.57,steel,56)
      if(i%4===1||i%24===22)b.box(...pt(i),.48,.48,.17,1.62,white,0,50,52)
    }
    yield
    for(const x of [-9.35,-7.85,0,7.85,9.35]){
      const y=x?1.57:9.25
      box(x,0,.8,.84,y,.23,steel,56)
      b.blob(...gate(x,0),y+.54,.32,.38,.51,bronze,56,10,-.197)
      b.lathe(...gate(x,0),[[.23,y+.62],[.155,y+.92],[.22,y+1.04],[.22,y+1.24],[.11,y+1.35],[0,y+1.38]],bronze,56,12,1)
      b.blob(...gate(x,.19),y+1.09,.08,.09,.06,bronze,56,8)
    }
    b.drum(...gate(0,0),13.8,.18,3,gold,56,.04,8)
    for(const y of [15.8,16.75])for(const [x,h] of [[0,y],[0,y-1],[1.5,y-1]])b.vert(gate(x,0),h,0xb64242,50,x,h)
  }
}
const trees=[]
for(let i=0;i<field.length;i++){
  const p=field[i],q=field[(i+1)%field.length]
  const length=Math.hypot(q[0]-p[0],q[1]-p[1])
  for(let d=7;d<length;d+=12+3*Math.sin(d)){
    const v=mix(mix(p,q,d/length),[593,546],.036+.011*Math.sin(d))
    if(v[1]>560&&v[1]<585&&v[0]<485||Math.abs(v[0]-594)<12&&v[1]>650)continue
    trees.push([...v,['camphor','jacaranda','pipal','silkoak'][trees.length%4],1+.18*Math.cos(d),.054])
  }
}
function* parade(b,near){
  const middle=[593,546]
  for(let i=0;i<field.length;i++){
    const p=field[i],q=field[(i+1)%field.length]
    for(const v of [p,q,middle])b.vert(v,.054,0xc9d3cb,45,v[0]/2.5,v[1]/2.5)
    if(!near)continue
    yield
    const n=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/3.8)
    for(let j=0;j<n;j++){
      const a=mix(p,q,j/n),d=mix(p,q,(j+1)/n)
      if((a[0]<470&&Math.abs(a[1]-569)<10)||(Math.abs(a[0]-594)<8&&a[1]>650)||j===Math.floor(n/2))continue
      b.wall(a,mix(a,d,.045),0,1.58,steel,56)
      for(const h of [.32,1.44])b.wall(a,d,h-.08,h,steel,56,3.8,.08)
      for(let k=1;k<=5;k++)b.wall(mix(a,d,k/6),mix(a,d,k/6+.014),.3,1.49,steel,56,.055,1.2)
    }
  }
  // Scuffed turf along crossing paths, with exposed soil in the busiest areas.
  for(let i=0;i<21;i++){
    const x=490+i*10,z=536+43*Math.sin(i*.35)+21*Math.sin(i*1.2)
    for(const id of [63,46]){
      if(id===46&&i%3)continue
      const edge=j=>{
        const a=j*Math.PI/8,r=(id===63?1:.42)*(1+.16*Math.sin(j*17+i))
        return [x+4*r*Math.cos(a),z+2.6*r*Math.sin(a)]
      }
      for(let j=0;j<16;j++)for(const v of [[x,z],edge(j),edge((j+1)%16)])
        b.vert(v,id===63?.078:.101,id===46?0xb0a693:v[0]===x?0xb4a793:0x898a7c,id,v[0]/3,v[1]/3)
    }
  }
  for(const [x,z] of monuments){
    b.box(x,z,5,3,0,.45,stone,0,53,54)
    b.box(x,z,4,2.4,.45,2.6,white,0,51,54,.82)
    b.box(x,z,4.1,2.5,3.05,.3,steel,0,56,56)
    if(!near)continue
    const face=x<590?1:-1
    const limb=(u,v,y,a,c,h,r)=>b.beam([x-v*face,z+u],[x-c*face,z+a],y,h,r,bronze,56)
    b.blob(x,z,4.58,1.29,.58,.51,bronze,56,10)
    for(const v of [-.78,.78])b.drum(x-v*face,z,4.18,.32,.92,bronze,56,.49,8)
    b.drum(x,z,6.53,.31,.15,bronze,56,.23,8)
    for(const s of [-1,1])limb(.14*s,-1.39,6.2,.17*s,-1.45,6.51,.09)
    limb(0,-.75,4.85,0,-1.4,6.26,.54)
    limb(0,-1.3,6.26,0,-1.99,5.93,.38)
    limb(0,1,4.86,0,1.65,3.7,.18)
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        const knee=t*.75+s*.23
        limb(s*.27,t*.84,4.6,s*.28,knee,3.94,.22)
        limb(s*.28,knee,3.94,s*.28,t*.93+s*.26,3.4,.14)
      }
      limb(s*.25,0,5.2,s*.58,-.2,4.22,.21)
      limb(s*.24,0,5.91,s*.3,-.93,5.53,.14)
    }
    b.drum(x,z,4.95,.32,1.1,bronze,56,.4,8)
    b.drum(x,z,6.05,.19,.5,bronze,56,.25,8)
  }
}
export const stadium={
  name:'Dasharath Rangasala',ne:'दशरथ रंगशाला',at:[584,875],radius:500,far:800,
  ids:[654424035,654424034],solids,floor,trees,
  stops:[[...pos(-71,-55),'North ticket gate'],[610,715,'Shahid Gate'],[766,750,'Bhadrakali']],
  noStreetProps(x,z,r=0){
    const dx=x-580,dz=z-1217,u=C*dx+S*dz,v=Math.max(0,Math.abs(C*dz-S*dx)-half)
    return u*u+v*v<(outer+r)**2
  },
  noTrees:(x,z)=>stadium.noStreetProps(x,z,3),noPoles:(x,z)=>stadium.noStreetProps(x,z,3),
  focus:pos(0,0),
  draw:withStatues(function*(b,near){
    yield* arena(b,near)
    yield
    yield* memorial(b,near)
    yield
    yield* parade(b,near)
  },47000)
}
stadium.sections=[[arena,pos(0,0),118,56000],[memorial,[589,711],20,7000],[parade,[593,546],189,9300]]
  .map(([paint,at,radius,count])=>({name:stadium.name,at,radius,far:800,draw:withStatues(paint,count)}))
