import {glazing} from '../houses-glass.js'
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
      fn(ray(i),ray(i+1),i,false,sign===1?i>=n-3:i<3)
    }
    for(let i=0;i<8;i++){
      const ray=j=>r=>pos(sign*r,sign*half*(j/4-1))
      fn(ray(i),ray(i+1),i,sign<0,false)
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
sections(24,(a,b,i,main,gap)=>{
  if(passage(a,i)==='portal')return
  if(!gap)solids.push([a(outer-.25),b(outer-.25),b(outer),a(outer)])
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
function arena(b,near){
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
  sections(24,(a,d,i,main,gap)=>{
    const band=(r,t,y,c,id=50)=>b.flat([a(r),d(r),d(t),a(t)],y,c,id,undefined,3)
    band(36.5,51,.068,0xc36554,48)
    if(!near)band(46.3,46.5,.094,white)
    if(near)for(let j=0;j<=8;j++)band(36.5+j*1.22,36.59+j*1.22,.097,white)
    const p=a(36.5),q=d(36.5)
    for(const point of [p,q,pos(0,0)])b.vert(point,.065,0xbddac9,45,point[0]/2.5,point[1]/2.5)
    if(gap)return
    const hall=passage(a,i),door=hall==='portal'
    const seat=[0x6a96ac,0xcbb26f,0xb16d62,0x739c94,0x6887a2][Math.floor(i/2)%5]
    if(near){
      for(let j=0;j<rows;j++){
        const r=51+j*run,y=j*rise
        b.wall(a(r),d(r),y,y+rise,0xc9c5bc,49,3,.095)
        band(r,r+run,y+rise,0xe3dfd5,48)
        if(j%3===1&&j!==16){
          // Tilt each seat back into its tread, leaving the aisle on both ends.
          const l=a(r+.29),h=d(r+.29),f=a(r+.41),g=d(r+.41)
          const front=a(r-.12),end=d(r-.12)
          const color=j<16?seat:j<24?0x70989b:0x708aa0
          const count=Math.round(Math.hypot(l[0]-h[0],l[1]-h[1])*.76/.61)
          b.flat([mix(front,end,.12),mix(front,end,.88),mix(f,g,.88),mix(f,g,.12)],y+.58,color,50,undefined,3)
          for(let k=0;k<count;k++){
            const s=.12+k*.76/count,t=s+.69/count
            b.wall(mix(l,h,s),mix(l,h,t),y+.28,y+.92,color,50,.2,.2,mix(f,g,s),mix(f,g,t))
          }
        }
      }
    }else b.wall(a(51),d(51),0,9.52,seat,49,3,6,a(outer),d(outer))
    if(hall){
      band(concourse,outer,.032,0xded9c9,48)
      band(concourse,outer,2.94,0xaea99c,49)
      b.wall(a(concourse),d(concourse),0,3.08,stone,49,3,1)
      b.wall(a(concourse+.04),d(concourse+.04),.7,1.12,0x537696,50,3,1)
      if(near){
        b.beam(a(concourse),a(outer),2.94,2.94,.24,steel,56)
        b.beam(a(60),a(63),2.68,2.68,.11,white,89)
      }
    }
    b.wall(a(outer),d(outer),door?2.94:0,10,stone,49,3,3)
    const roof=main?0xecebe4:0x779681,front=main?47:54,high=main?16:13.5
    b.wall(a(69),d(69),12.8,high,roof,57,4,(69-front)/2,a(front),d(front))
    b.wall(a(front),d(front),high-.48,high,white,50,3,.16)
    b.wall(a(69),d(69),12.3,12.8,steel,56,8,.5)
    b.beam(a(outer),a(front),12.65,high-.35,.26,steel,56)
    if(near){
      if(!(door&&i===21))b.box(...a(outer),.54,.54,0,12.9,stone,0,49,48)
      b.beam(a(outer),a(front+3),9.4,high-1,.21,steel,56)
      b.wall(a(outer+.04),d(outer+.04),3,3.5,0x647f94,50,3,.17)
      glazing(b,a(outer+.05),d(outer+.05),4,8.7,0xdde5e9,7,2)
      if(!door)b.wall(a(outer+.07),d(outer+.07),.12,2.8,0x7393a3,57,4,1.4)
      b.beam(a(outer),d(outer),10.2,10.2,.42,white)
    }
  })
  for(let i=0;i<14;i++){
    const z=(i-7)*7.55
    b.flat([pos(-35.5,z),pos(35.5,z),pos(35.5,z+7.55),pos(-35.5,z+7.55)],.11,i%2?0xb2d1c4:0xbfe2d0,45,undefined,2.5)
  }
  if(near){
    for(const x of [-6,6])box(x,94,.46,.5,0,9,steel,56)
    box(0,94,17,1,7,5.4,steel,56)
    box(0,93.44,16,.14,7.46,4.5,0x40474a)
    for(const x of [-3,3]){
      for(const y of [8.45,10.85])box(x,93.33,1.7,.1,y,.23,white)
      for(const u of [-.8,.8])box(x+u,93.34,.22,.1,8.45,2.52,white)
    }
    for(const y of [9.1,10.1])box(0,93.33,.3,.1,y,.3,gold)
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
      b.quad([[end(51),0],[end(outer),0],[end(outer),9.52],[end(51),.28]],stone,49,6,3)
      if(near) b.beam(end(51),end(outer),.36,9.65,.16,white)
    }
    for(const j of [-1,1]){
      box(-63,s*(55+j*7),5,5,0,3.9,stone,49)
      if(near){
        box(-65.55,s*(55+j*7),.15,3,1,1.6,steel,29)
        box(-63,s*(55+j*7),5.6,5.6,3.9,.33,0x587c95)
      }
    }
    box(-63,55*s,3,14,3.95,1.1,0x506f88)
    if(near){
      box(-63,55*s,3.2,14.2,5.05,.18,white)
      for(const j of [-1,1]){
        box(-63,55*s+j*4.25,.35,.35,0,4,steel,56)
        box(-65.8,55*s+j*7,.62,3.4,.94,.13,white)
      }
      // White gate number on the blue fascia.
      for(const k of s<0?[0]:[-.22,.22])box(-64.54,55*s+k,.09,.15,4.11,.78,white)
    }
    for(const u of [-1,1]){
      const p=pos(u*55,s*82),a=Math.atan2(-u*55,s*82)+angle
      b.drum(...p,0,1,38,0xb2b7b6,56,.37,near?12:6)
      b.box(...p,9,1,37,5,steel,a,56,56)
      if(near){
        const loc=(w,d)=>[p[0]+w*Math.cos(a)-d*Math.sin(a),p[1]+w*Math.sin(a)+d*Math.cos(a)]
        for(let k=-4;k<=4;k++)for(let j=0;j<5;j++)
          b.wall(loc(k*.96-.38,-.55),loc(k*.96+.38,-.55),37.2+j*.97,37.91+j*.97,0xf4efd8,52)
        for(const k of [-4,4])b.beam(p,loc(k,0),33,37,.24,steel,56)
        b.drum(...p,0,1.6,1.3,stone,33)
      }
    }
  }
}

const field=[[470,423],[721,431],[731,677],[717,699],[708,718],[622,699],[608,684],[591,677],[576,679],[558,686],[470,665],[456,652]]
const gate=(x,z)=>[589.15+z+.2*x,710.75-x+.2*z]
const rect=(x,z,w,d)=>[[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]]
for(const x of [-11,-6,6,11])solids.push(rect(...gate(x,0),.8,1.7))
function memorial(b,near){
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
  for(const s of [-1,1])b.beam(gate(2.6*s,0),gate(0,0),12.8,14.1,.4,stone,52)
  if(near){
    for(let i=0;i<48;i++){
      const pt=t=>[589.15+14.1*Math.cos(t*Math.PI/24),710.75+14.1*Math.sin(t*Math.PI/24)]
      if(i%24===0||i%24===23)continue
      b.beam(pt(i),pt(i+1),.56,.56,.4,stone,52)
      b.beam(pt(i),pt(i+1),1.45,1.45,.07,steel,56)
      for(let j=0;j<6;j++)b.wall(pt(i+j/6),pt(i+j/6+.03),.53,1.57,steel,56)
      if(i%4===1||i%24===22)b.box(...pt(i),.48,.48,.17,1.62,white,0,50,52)
    }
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
function parade(b,near){
  const middle=[593,546]
  for(let i=0;i<field.length;i++){
    const p=field[i],q=field[(i+1)%field.length]
    for(const v of [p,q,middle])b.vert(v,.054,0xc9d3cb,45,v[0]/2.5,v[1]/2.5)
    if(!near)continue
    const n=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/3.8)
    for(let j=0;j<n;j++){
      const a=mix(p,q,j/n),d=mix(p,q,(j+1)/n)
      if((a[0]<470&&Math.abs(a[1]-569)<10)||(Math.abs(a[0]-594)<8&&a[1]>650)||j===Math.floor(n/2))continue
      b.wall(a,mix(a,d,.045),0,1.58,steel,56)
      for(const h of [.32,1.44])b.wall(a,d,h-.08,h,steel,56,3.8,.08)
      for(let k=1;k<=7;k++)b.wall(mix(a,d,k/8),mix(a,d,k/8+.014),.3,1.49,steel,56,.055,1.2)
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
  for(const [x,z] of [[480,447],[711,453],[697,699],[482,655]]){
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
  draw(b,near){arena(b,near);memorial(b,near);parade(b,near)}
}
