import {statue as carve,withStatues} from '../statues.js'
// Patan's axes follow the west elevation of the palace. Most shrine doorways
// look east (+u) onto it. OSM sources and measured elevations in research.
const tau=2*Math.PI, axis=Math.atan(.25)
function frame(x,z,a=axis){
  const c=Math.cos(a),s=Math.sin(a)
  const f=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  return Object.assign(f,{x,z,c,s,a})
}
const palace=frame(1600,3635)
const offset=(f,u,v,a=0)=>frame(...f(u,v),f.a+a)
const square=(f,w,d=w)=>[f(-w/2,-d/2),f(w/2,-d/2),f(w/2,d/2),f(-w/2,d/2)]
const sides=[0,1,2,3], signs=[-1,1]
const face=(f,i)=>offset(f,0,0,i*tau/4)
const sandstone=0xc2daf4, limestone=0xdce7f4
const stone=0xffedda, ash=0xc8bcad, pale=0xffedd1, wood=0xeac9ad, dark=0x986e5c
const gilt=0xe8b040, bronze=0xc08a50, brick=0xf2d2bf, tile=0xb6c5e1
const bhim=frame(1596,3560.16,.274), shiva=frame(1591.22,3578.08,.268)
const kr=frame(1574.5,3587.9,.261), char=frame(1568.35,3607.25,.155)
const hari=frame(1573.71,3633.66,.273), bell=frame(1568.85,3652.63,.295)
const oct=frame(1564.64,3666.38,.261), nara=frame(1567.05,3621.64,.259)
const garuda=frame(1584.15,3590.65,axis+Math.PI), king=frame(1579.69,3624.39)
const mandaps=[frame(1611.75,3578.61,.262),frame(1609.39,3587.35,.262)]
const hiti=frame(1622.41,3584.79,.262)
const solids=[], terraces=[], wings=[]
function block(f,w,d=w){solids.push(square(f,w,d))}
function platform(f,w,d,h,n,inset,core,stonework=false,octagon=false){
  const top=w-2*(n-1)*inset, count=Math.ceil(h/.235)
  const start=top/2, run=.29
  terraces.push({f,w,d,h,n,inset,stonework,octagon,start,count,run})
  if(core)block(f,core)
}
platform(bhim,11.4,11.4,.74,2,.54,7.5)
platform(shiva,11.5,11.5,1.32,2,.82,4.36)
platform(kr,14.22,14.22,2.25,3,.88,5.78,true)
platform(char,11.18,11.18,2.49,3,.78,6.62)
platform(hari,12.85,12.85,2.28,3,.82,4.4)
platform(oct,11.1,11.1,1.04,4,.33,4.42,true,true)
platform(nara,4.25,4.25,.6,3,.22,2.5,true)
for(const f of mandaps)platform(f,7,7.46,.65,3,.27,0)
for(const f of [garuda,king])block(f,1.57)
block(bell,8.65,12.55)
for(const [f,u,v] of [[shiva,5.08,1.94],[kr,6.55,1.78],[kr,5.54,1.66],[char,5.12,1.68],[hari,5.9,1.73]]){
  for(const s of signs)block(offset(f,u,v*s),1,.86)
}
// Preserve the open gate and courtyard inside each OSM multipolygon.
// Each wing is a single hip roof, even when it spans a passage.
function wing(x0,x1,z0,z1,h,gate=null){
  const f=offset(palace,(x0+x1)/2,(z0+z1)/2),w=x1-x0,d=z1-z0
  wings.push({f,w,d,h,gate})
  if(gate===null)block(f,w,d)
  else for(const s of signs)block(offset(f,0,s*(d/4+.71)),w,d/2-1.42)
}
function court(x0,x1,z0,z1,l,r,t,b,h,gate){
  wing(x0,l,z0,z1,h,gate)
  wing(r,x1,z0,z1,h)
  wing(l,r,z0,t,h)
  wing(l,r,b,z1,h)
}
court(-8.48,19.34,-43.5,-13.25,-1.5,11.92,-35.4,-21.35,8.56,'museum')
court(-7.81,24.1,11.52,45.95,1.84,15.36,20.2,34.9,5.65,'mul')
court(-7.78,15.85,45.95,64.05,1,8.36,49.77,57.64,8,'sundari')
const degu=offset(palace,0,-.39), taleju=frame(1597.43,3679.36)
block(degu,18,17.92)
block(offset(palace,5.2,-11.26),10,4.06)
block(offset(palace,16.8,9.87),14.4,3.34)
const whiteShrine=offset(palace,5.21,-28.36),mulShrine=offset(palace,8.6,27.6)
block(whiteShrine,3.88);block(mulShrine,1.54)
for(const s of signs){
  block(offset(hiti,0,6.66*s),13.54,.45)
  block(offset(hiti,-6.55,s*4),.45,5.24)
}
block(offset(hiti,6.55,0),.45,13.2)
block(offset(hiti,5.44,0),2,6.3)
function floor(x,z){
  let height=0
  for(const t of terraces){
    const {f,w,d,h,n,inset,octagon,count,run,start}=t
    const dx=x-f.x,dz=z-f.z
    if(Math.abs(dx)>11||Math.abs(dz)>11)continue
    const u=dx*f.c+dz*f.s,v=Math.abs(dz*f.c-dx*f.s)
    let margin=Math.min(w/2-Math.abs(u),d/2-v)
    if(octagon)margin=Math.min(margin,w/2-(Math.abs(u)+v)*Math.SQRT1_2)
    if(margin>=0)height=Math.max(height,Math.min(n,1+Math.floor(margin/inset))*h/n)
    if(h/n>.3&&v<=1.25&&u>=start&&u<start+run*count)
      height=Math.max(height,(count-Math.floor((u-start)/run))*h/count)
  }
  return height||null
}

function* draw(b,detail){
  const blob=(f,u,v,y,rx,ry,rz,c,id,n=7)=>b.blob(...f(u,v),y,rx,ry,rz,c,id,n,f.a)
  const box=(f,u,v,w,d,y,h,c,id=40,top=id,k=1)=>b.box(...f(u,v),w,d,y,h,c,f.a,id,top,k)
  const slab=(f,w,d,y,h,c,id=33,top=id)=>{
    const p=square(f,w,d)
    for(const i of sides)b.wall(p[i],p[(i+1)%4],y,y+h,c,id,(i%2?d:w)/2,h/2)
    b.flat(p,y+h,c,top,undefined,2)
  }
  // Turn a profile without generating interior caps. Slight alternating
  // offsets on the shikhara create the vertical stone flutes in silhouette.
  function turn(f,y,profile,c,id=33,n=8,flute=0){
    const seg=detail?n:Math.min(8,n)
    let prev
    for(const [dy,r] of profile){
      const ring=[]
      for(let i=0;i<seg;i++){
        const a=tau*(i+.5)/seg,k=r*(i%2&&detail?1-flute:1)
        ring.push(f(k*Math.cos(a),k*Math.sin(a)))
      }
      if(prev)for(let i=0;i<seg;i++){
        const j=(i+1)%seg
        const scale=id===56?1:2
        b.wall(prev.ring[i],prev.ring[j],prev.h,y+dy,c,id,Math.max(.14,tau*r/seg/scale),
          Math.max(.12,(y+dy-prev.h)/scale),ring[i],ring[j])
      }
      prev={ring,h:y+dy}
    }
    if(profile.at(-1)[1])for(let j=1;j<seg-1;j++)b.flat(prev.ring,prev.h,c,id,[0,j,j+1],2)
  }
  function finial(f,y,h){
    if(!detail)return b.drum(f.x,f.z,y,.23*h,h,gilt,56,.018,5)
    const shape=[[.18,0],[.21,.12],[.105,.24],[.185,.38],[.12,.53],[.07,.61],[.09,.7],[0,1]]
    b.lathe(f.x,f.z,shape.map(([r,t])=>[r*h,y+t*h]),gilt,56,h>1.3?12:7,1)
  }
  function arch(p,q,top,rise,c,id=33){
    const path=[[0,1],[.18,.39],[.5,.05],[.82,.39],[1,1]]
    let last
    for(const [t,h] of path){
      const a=[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])],y=top-rise*h
      if(last)b.quad([[last.a,last.y],[a,y],[a,top],[last.a,top]],c,id,.28,.4)
      last={a,y}
    }
  }
  function base(t){
    const {f,w,d,h,n,inset,stonework,octagon,count,start,run}=t
    for(let i=0;i<n;i++){
      const width=w-2*i*inset, depth=d-2*i*inset,y=h*i/n,rise=h/n
      if(octagon){
        const r=width/(2*Math.cos(Math.PI/8))
        turn(f,y,[[0,r],[rise,r]],sandstone,53)
      }else{
        slab(f,width,depth,y,rise,stonework?sandstone:brick,stonework?53:37,54)
        if(detail){
          slab(f,width+.08,depth+.08,y+rise-.13,.1,stonework?limestone:pale,stonework?53:33)
          if(rise>.45)slab(f,width+.05,depth+.05,y+.06,.085,ash)
        }
      }
    }
    if(h/n>.3)for(let j=0;j<count;j++){
      const ht=h*(count-j)/count,step=offset(f,start+run*(j+.5),0)
      slab(step,run,2.5,0,ht,stonework?sandstone:stone,stonework?53:33,54)
    }
  }
  if(detail){
    // Follow the road edges at Swotha and Mangal Bazar. The broad central
    // band of lighter brick has two narrow stone gutters.
    const paving=(x1,x2,z1,z2,y,id,c)=>b.flat(square(offset(palace,(x1+x2)/2,(z1+z2)/2),x2-x1,z2-z1),y,c,id,undefined,2.05)
    paving(-43,-12,-77,-44,.055,36,brick)
    paving(-12,19,-63,-44,.055,36,brick)
    paving(-50,15,-44,42,.055,36,brick)
    b.flat([palace(-40,42),palace(16,42),palace(16,61),palace(-14,57)],.055,brick,36,undefined,2)
    paving(-18.7,-12.8,-76,54,.083,54,0xb4bdcc)
    for(const x of [-19.15,-12.8])paving(x,x+.45,-76,54,.083,33,stone)
    for(const z of [-39.55,-28.3,-5.36,5.1,27.62,39])paving(-34,-19.15,z-.55,z+.55,.083,54,0xb4bdcc)
    b.flat(square(kr,15.75),.109,limestone,54,undefined,1.85)
  }
  for(const t of terraces)base(t)

  function arcade(f,half,bays,y,h,octagonal=false){
    const count=octagonal?8:4,span=octagonal?half*Math.SQRT2-half:half
    for(let i=0;i<count;i++){
      const side=offset(f,0,0,tau*i/count)
      const pos=j=>{
        const t=j/bays-.5
        // Widen the centre passage between the two entrance columns.
        const extra=bays===7?Math.sign(t)*(.5-Math.abs(t))*.82:0
        return side(half,t*2*span+extra)
      }
      const cap=y+h
      b.wall(pos(0),pos(bays),cap-.26,cap,sandstone,53,2*span,.25)
      if(detail)b.beam(pos(0),pos(bays),cap,cap,.236,sandstone,53)
      for(let j=0;j<bays;j++){
        const p=pos(j),q=pos(j+1)
        if(!detail){b.wall(p,q,y,cap-.26,ash,31);continue}
        const post=frame(...p,side.a)
        turn(post,y,[[0,.213],[.16,.206],[.23,.124],[h-.69,.124],[h-.55,.201],[h-.49,.19]],sandstone,53)
        box(post,0,0,.38,.38,cap-.5,.25,limestone,53,53,1.65)
        arch(p,q,cap-.26,.56,limestone,53)
        b.wall(side(half+.14,(j/bays-.5)*2*span),side(half+.14,((j+1)/bays-.5)*2*span),cap-.23,cap-.065,0xf9e2c6,28,2)
      }
    }
  }
  function kiosk(f,y,w,h,cap,high=false){
    const r=w*.5
    if(!detail){
      box(f,0,0,w,w,y,h,ash,31)
      b.drum(f.x,f.z,y+h,w*.65,cap,stone,33,.05,5)
      return
    }
    for(const i of sides){
      const side=face(f,i),p=side(r,-r),q=side(r,r)
      box(side,r,-r,.153,.153,y,h-.14,sandstone,53)
      box(side,r,-r,.266,.266,y+h-.45,.255,limestone,53,53,1.42)
      arch(p,q,y+h-.18,.48,limestone,53)
    }
    b.flat(square(f,w+.34),y+h-.2,sandstone,53)
    box(f,0,0,w+.34,w+.34,y+h-.2,.21,sandstone,53,53,1.17)
    box(f,0,0,w+.79,w+.79,y+h+.01,.12,limestone,53)
    box(f,0,0,w+.68,w+.68,y+h+.13,.19,sandstone,53,53,.69)
    const dome=high?.66:.51
    b.lathe(f.x,f.z,[[.47,0],[.45,.26],[.37,.61],[.21,.92],[.085,1]]
      .map(([r,t])=>[r*w,y+h+.32+cap*dome*t]),sandstone,53,12)
    finial(f,y+h+.32+cap*dome,cap*.52)
  }
  function spire(f,y,top,r,rounded){
    const rise=top-y
    const shape=rounded?[[0,1],[.21,.962],[.49,.837],[.74,.634],[.91,.396],[1,.24]]:
      [[0,1],[.22,.985],[.54,.89],[.8,.752],[1,.55]]
    turn(f,y,shape.map(([t,k])=>[t*rise,k*r]),sandstone,53,48,.096)
    const collar=r*(rounded?.29:.61)
    turn(f,top,[[0,collar],[.14,collar*1.06],[.24,collar*.92],[.32,collar*.94],[.54,collar*.63]],limestone,53,32,.053)
    if(detail)for(let i=0;i<8;i++){
      const a=tau*i/8
      const tip=offset(f,collar*.85*Math.cos(a),collar*.85*Math.sin(a))
      b.drum(tip.x,tip.z,top+.21,.11,.39,ash,33,.032,6)
    }
  }
  function krishna(){
    slab(kr,5.78,5.78,2.25,2.56,stone)
    for(const i of sides){
      const s=face(kr,i)
      b.wall(s(2.925,-2.82),s(2.925,2.82),2.26,4.48,ash,31,5)
      if(detail)for(const k of signs){
        box(s,2.955,k*1.69,.15,1.81,2.27,2.15,sandstone,53)
        for(const v of [1.24,2.12]){
          b.wall(s(3.06,k*v-.32),s(3.06,k*v+.32),2.44,4.1,ash,31)
          box(s,3.06,k*v,.17,.78,4.1,.147,limestone,53)
        }
      }
      if(detail){
        const p=s(2.93,0)
        b.box(...p,.14,1.28,2.27,2.04,wood,s.a,27,30)
        b.wall(s(3.02,-.49),s(3.02,.49),2.28,4.12,bronze,56,1,2)
      }
    }
    arcade(kr,4.99,7,2.25,2.48)
    slab(kr,4.11,4.11,5.08,2.51,ash)
    slab(kr,2.68,2.68,7.66,2.41,ash)
    slab(kr,10.29,10.29,4.71,.17,sandstone,53)
    slab(kr,10.82,10.82,4.88,.2,limestone,53)
    if(detail){
      for(const [w,y] of [[10.82,4.88],[10.29,4.71],[7.37,7.42],[4.94,10.04]])b.flat(square(kr,w),y,0xc2b4a3,53,undefined,2)
      for(const i of sides){
        const s=face(kr,i)
        b.wall(s(5.1,-5.1),s(5.1,5.1),5.08,5.42,sandstone,53,6,.28)
        for(const y of [5.51,5.83])b.beam(s(5.1,-5.1),s(5.1,5.1),y,y,.067,dark,30)
        for(let k=-6;k<=6;k++)box(s,5.1,k*.75,.054,.054,5.37,.47,bronze,56)
      }
      arcade(kr,3.41,5,5.08,2.4)
    }
    slab(kr,7.37,7.37,7.42,.24,limestone,53)
    // Eight chhatris on each successively recessed terrace, then four
    // axial porches against the tower, then the single summit kalasha.
    for(const i of sides){
      const s=face(kr,i)
      for(const v of [0,4.21])kiosk(offset(s,4.21,v),5.08,1.71,2.04,1.12)
      for(const v of [0,2.74])kiosk(offset(s,2.74,v),7.66,1.5,2.28,1.12)
      kiosk(offset(s,1.64,0),10.4,1.17,1.47,1.25,true)
      if(detail)for(const k of signs){
        const t=offset(s,1.98,k*1.37)
        box(t,0,0,.19,.19,7.66,2.38,limestone,53)
        arch(s(1.98,k*1.37),s(1.98,0),10.04,.39,sandstone,53)
      }
    }
    slab(kr,4.94,4.94,10.04,.4,sandstone,53)
    spire(kr,10.44,15.75,1.96,false)
    turn(kr,16.29,[[0,.74],[.49,.48],[.59,.69],[.76,.75],[.98,.55],[1.09,.32],[1.29,.52],[1.45,.54]],sandstone,53,24,.095)
    finial(kr,17.74,1.93)
    if(detail){
      b.beam(kr(-.26,0),kr(-.74,0),18.06,19.42,.048,gilt,56)
      b.wall(kr(-.74,0),kr(-1.1,0),19.13,19.39,0xae3723)
    }
  }
  yield
  krishna()
  function chyasin(){
    const ring=(y,r,h,c)=>turn(oct,y,[[0,r],[h,r]],c===pale?limestone:c===ash?0x96b0cd:sandstone,53)
    ring(1.04,2.51,5.79,ash)
    arcade(oct,4.06,3,1.04,2.57,true)
    ring(3.61,4.77,.29,pale)
    ring(3.9,4.56,.34,stone)
    arcade(oct,3.42,2,4.24,2.33,true)
    ring(6.57,4.15,.18,stone)
    ring(6.75,4.3,.17,pale)
    ring(6.92,3.85,.32,ash)
    spire(oct,7.24,13.42,2.99,true)
    for(let i=0;i<8;i++){
      const side=offset(oct,0,0,tau*i/8)
      kiosk(offset(side,2.99,0),7.24,1.16,1.77,1.21,true)
      if(detail){
        b.wall(side(2.34,-.912),side(2.34,.912),1.05,3.31,wood,31)
        b.wall(side(2.34,-.64),side(2.34,.64),4.28,6.23,wood,31)
        b.wall(side(3.54,-1.47),side(3.54,1.47),4.26,4.57,limestone,53,1.47,.16)
      }
    }
    finial(oct,13.96,1.73)
  }
  chyasin()
  turn(nara,.6,[[0,1.72],[.3,1.7],[.43,1.44],[2.46,1.44],[2.69,1.78],[2.9,1.68]],pale)
  spire(nara,3.5,7.5,1.46,false)
  finial(nara,8.04,1)

  // Flared, upturned hipped roofs. The ridge is a short rectangle so
  // the same construction works over a palace wing and a square shrine.
  function roof(f,w,d,y,rise,neck=.25,gold=false){
    const shrink=(Math.min(w,d)-neck)/2, capW=w-2*shrink,capD=d-2*shrink
    for(const i of sides){
      const s=face(f,i),r=(i%2?d:w)/2,l=(i%2?w:d)/2
      const point=(u,t)=>[s(r-t*shrink,u*(l-t*shrink)),y+rise*(.58*t+.42*t*t)+.24*(1-t)*Math.abs(u)**9]
      const n=detail?4:1,rows=detail?2:1
      for(let j=0;j<n;j++){
        const a=j*2/n-1,k=(j+1)*2/n-1
        for(let m=0;m<rows;m++){
          const t=m/rows,t1=(m+1)/rows
          const p=point(a,t),q=point(k,t),u=point(k,t1),v=point(a,t1)
          const rep=gold?2*l:l,drops=Math.hypot(shrink,rise)/(gold?1:2)
          b.quad([p,q,u,v],gold?gilt:tile,gold?56:58,rep/n,drops/rows,j*rep/n,(rows-1-m)*drops/rows)
          if(detail&&!j)b.beam(p[0],v[0],p[1]+.095,v[1]+.095,.14,gold?gilt:0xc2b7c0,gold?56:58)
        }
        if(detail){
          const [p,h]=point(a,0),[q,hq]=point(k,0)
          b.quad([[p,h-.2],[q,hq-.2],[q,hq],[p,h]],gold?gilt:wood,gold?56:28,l/n*1.8)
          b.vert(p,h-.2,dark,30,0,0);b.vert(q,hq-.2,dark,30,l/n,0);b.vert(s(0,0),y-.2,dark,30,l/n/2,r)
          if(!j)b.beam(p,s(r+.17,-l-.17),h+.06,h+.44,.11,gilt,56)
        }
      }
    }
    b.flat(square(f,capW,capD),y+rise,gold?gilt:tile,gold?56:58,undefined,2.5)
    if(detail&&Math.abs(w-d)>.5)box(f,0,0,capW+.1,capD+.1,y+rise-.04,.17,0xeac2a1,39)
  }
  function torana(s,x,y,w,gold){
    const c=gold?gilt:wood,id=gold?56:27
    box(s,x,0,.22,w*1.16,y-.23,.26,c,28)
    for(let j=0;j<6;j++){
      const p=a=>[s(x+.09,w*.54*Math.cos(a)),y+w*.425*Math.sin(a)]
      const [a,h]=p(Math.PI*j/6),[b1,g]=p(Math.PI*(j+1)/6)
      b.quad([[s(x+.09,.54*w*Math.cos(Math.PI*j/6)),y],[s(x+.09,.54*w*Math.cos(Math.PI*(j+1)/6)),y],[b1,g],[a,h]],c,id,.5)
      b.beam(a,b1,h+.077,g+.077,.105,c,id)
      if(gold&&w>3){
        const v=(j+.5)*Math.PI/6
        blob(s,x+.107,.43*w*Math.cos(v),y+.321*w*Math.sin(v),.083,w*.051,w*.052,bronze,56,6)
      }
    }
  }
  function gallery(f,y,h,r,eave,n,open=false){
    for(const i of sides){
      const s=face(f,i)
      b.wall(s(r,-r),s(r,r),y+h-.36,y+h,wood,28,n*2)
      if(!detail){b.wall(s(r,-r),s(r,r),y,y+h-.36,wood,31,n);continue}
      for(let j=0;j<n;j++){
        const v=j*2/n-1,p=s(r,v*r)
        box(s,r,v*r,.24,.24,y,h-.32,wood,27)
        box(s,r,v*r,.39,.39,y,.26,pale,33)
        box(s,r,v*r,.39,.49,y+h-.76,.39,wood,27,30,1.36)
        b.beam(p,s(eave*.95,v*eave*.95),y+h-1.38,y+h-.05+.19*v**8,.191,wood,27)
        if(!open)arch(p,s(r,(v+2/n)*r),y+h-.32,.52,wood,27)
        const u=v+1/n
        b.beam(s(r,u*r),s(eave,u*eave),y+h-.26,y+h-.06+.19*u**8,.107,wood,30)
      }
    }
  }
  // For each level specify the eave radius, clear height and roof rise.
  function pagoda(f,y,tiers,core,kind,tip){
    for(const [j,[r,h,rise]] of tiers.entries()){
      const next=tiers[j+1],width=j===0?core:r*1.14
      if(width){
        const texture=j?29:kind==='tower'?4:37
        if(texture===37)slab(f,width,width,y,h,brick,37,30)
        else for(const i of sides){
          const s=face(f,i),v=width/2
          b.wall(s(v,-v),s(v,v),y,y+h,wood,texture,Math.max(2,Math.round(width/(j?1.12:3))))
        }
        if(detail){
          box(f,0,0,width+.18,width+.18,y+h-.38,.32,wood,28)
          for(const i of sides){
            const s=face(f,i),v=width/2
            if(!j&&kind!=='tower'){
              b.wall(s(v+.03,-1.04),s(v+.03,1.04),y,y+2.41,wood,31)
              box(s,v+.042,0,.076,1.27,y,.065+2.1,kind==='bhim'?gilt:wood,kind==='bhim'?32:27)
              torana(s,v+.09,y+2.32,1.98,kind==='bhim'||!i)
              if(kind==='bhim'||kind==='char')for(const side of signs){
                const q=side*v*.68
                box(s,v+.085,q,.23,1.27,y+.69,1.39,wood,29)
                box(s,v+.15,q,.34,1.65,y+2.08,.22,wood,28)
              }
            }
            if(j||!['shiva','hari'].includes(kind))for(let k=0;k<5;k++){
              const u=k*.4-1
              b.beam(s(v,u*v),s(.94*r,.94*u*r),y+h-Math.min(1.43,h*.76),y+h-.04+.19*u**8,.16,wood,27)
            }
          }
        }
      }
      if(!j&&['shiva','hari','pavilion'].includes(kind))
        gallery(f,y,h,kind==='pavilion'?2.57:kind==='hari'?3.97:4.1,r,kind==='pavilion'?3:5,kind==='pavilion')
      if(kind==='bhim'&&j===1){
        box(f,0,0,width+.77,width+.77,y,.32,gilt,56)
        for(const i of sides){
          const s=face(f,i)
          for(let k=-2;k<=2;k++)box(s,width/2+.095,k*width/5,.21,.14,y,h,gilt,56)
          b.wall(s(width/2+.17,-width/2),s(width/2+.17,width/2),y+.33,y+.77,gilt,56,7)
        }
      }
      roof(f,r*2,r*2,y+h,rise,next?next[0]*1.14:.42,kind==='bhim'&&j===2)
      y+=h+rise
    }
    finial(f,y,tip)
  }
  yield
  pagoda(bhim,.74,[[6.12,3.84,1.93],[4.95,2.07,1.66],[3.25,1.68,1.61]],7.5,'bhim',1.57)
  pagoda(shiva,1.32,[[6.05,3.51,2.21],[3.79,2.32,2.03]],4.36,'shiva',1.39)
  pagoda(char,2.49,[[5.38,3.51,2],[3.49,1.92,1.89]],6.62,'char',1.28)
  pagoda(hari,2.28,[[6.32,3.71,2.04],[4.74,2.06,1.77],[3.06,1.69,1.7]],4.4,'hari',1.37)
  for(const f of mandaps)pagoda(f,.65,[[3.72,2.82,2.01]],0,'pavilion',.52)

  function entrance(f,w,h,kind){
    const s=offset(f,-w/2,0,Math.PI),museum=kind==='museum'
    const c=museum?gilt:wood,id=museum?56:27
    for(const k of signs){
      box(s,.07,k*1.56,.38,.39,0,2.82,c,id)
      box(s,.055,k*1.85,.33,.2,0,2.84,wood,27)
      box(s,.11,k*1.67,.48,.85,.06,.49,stone,33)
    }
    torana(s,.17,2.9,3.42,museum)
    if(museum){
      box(s,.24,0,.8,5.26,4.41,.38,wood,28)
      box(s,.29,0,.71,4.79,4.79,2.21,dark,29)
      b.wall(s(.68,-2.4),s(.68,2.4),4.79,6.97,wood,29,5,2)
      for(let i=-3;i<=3;i++)box(s,.72,i*.75,.17,.17,4.81,2.2,gilt,56)
      for(const y of [4.78,5.3,6.9])box(s,.45,0,.89,5.13,y,.23,gilt,56)
      for(let i=-2;i<=2;i++)b.beam(s(.06,i*.99),s(.8,i*.99),3.97,4.58,.16,wood,27)
      torana(s,.75,7.15,1.69,true)
      for(let j=-3;j<=3;j++){
        const g=offset(s,.36,j*.42)
        b.drum(g.x,g.z,2.96,.117,.11,gilt,56,.083,7)
        if(j)box(s,.288,j*.462,.105,.083,2.88,.47,gilt,56)
      }
      for(const k of signs)for(let i=0;i<6;i++)box(s,.31,k*1.567,.083,.144,.68+i*.296,.142,gilt,56)
      roof(offset(s,.39,0),2.49,6.07,7.45,.93,.24)
    }else if(h>5)roof(offset(s,.38,0),2.28,4.5,4.03,.83,.23)
  }
  function palaceWing({f,w,d,h,gate}){
    const levels=h>7?3:2
    const wall=(s,x,a,c,y,to,texture)=>{
      b.wall(s(x,a),s(x,c),y,to,texture===37?brick:0xffeee0,texture,
        texture===37?(c-a)/2:Math.max(1,Math.round((c-a)/3.4)),texture===37?(to-y)/2:1)
    }
    for(const i of sides){
      const s=face(f,i),r=(i%2?d:w)/2,l=(i%2?w:d)/2
      for(let j=0;j<levels;j++){
        const y=j*h/levels,to=(j+1)*h/levels
        if(gate&&!(i%2)&&!j){
          wall(s,r,-l,-1.42,0,to,37)
          wall(s,r,1.42,l,0,to,37)
          if(detail)for(const k of signs)for(let v=3.36;v<l-.92;v+=3.24){
            box(s,r+.053,k*v,.18,1.32,.7,1.21,wood,29)
            box(s,r+.085,k*v,.23,1.67,1.91,.21,wood,28)
          }
        }else wall(s,r,-l,l,y,to,j===0?37:j===1?0:4)
        if(detail&&j)b.wall(s(r+.041,-l),s(r+.041,l),y-.095,y+.099,wood,30,l)
      }
      if(detail){
        const y=h-.48
        b.wall(s(r+.09,-l),s(r+.09,l),y,h,wood,28,l*1.5)
        for(let k=-l+.57;k<l;k+=1.72)b.beam(s(r,k),s(r+.93,k),y-.66,h-.08,.121,wood,27)
      }
    }
    if(gate){
      const y=h/levels
      for(const k of signs)b.wall(f(-w/2,k*1.42),f(w/2,k*1.42),0,y,brick,37,w/2,y/2)
      b.flat(square(f,w,2.84),y,dark,30)
      if(detail)entrance(f,w,h,gate)
    }
    roof(f,w+2.05,d+2.05,h+.08,Math.min(2.54,Math.min(w,d)*.32),.27)
    if(gate&&detail){
      const s=offset(f,-w/2,0,Math.PI)
      for(const k of signs){
        const t=offset(s,.45,k*(d/4+.99))
        if(gate!=='mul'){
          box(t,0,0,.95,d/2-2.19,h-2.43,1.95,wood,29)
          const half=d/4-1.095
          b.wall(t(.51,-half),t(.51,half),h-2.43,h-.48,wood,29,half*1.76,2)
          for(let v=-d/4+1.36;v<=d/4-1;v+=1.24)box(t,.49,v,.14,.11,h-2.43,1.99,wood,27)
          box(t,0,0,1.16,d/2-2.08,h-2.62,.21,wood,28)
        }
      }
    }
  }
  yield
  for(const wing of wings)palaceWing(wing)
  // The Degu Talle mass between the museum and Mul Chowk and its
  // smaller eastern companion. The roof of Taleju stands over Mul's south wing.
  function tower(f,w,d,y){
    for(const i of sides){
      const s=face(f,i),r=(i%2?d:w)/2,l=(i%2?w:d)/2
      b.wall(s(r,-l),s(r,l),0,y,brick,4,Math.round(l*.55),Math.round(y/2.93))
      if(detail)for(let h=2.78;h<y;h+=2.78)b.wall(s(r+.035,-l),s(r+.035,l),h,h+.19,wood,30,l)
    }
    roof(f,w+1.88,d+1.88,y,2.18,Math.min(w,d)*.54)
  }
  tower(degu,18,17.92,9.04)
  // The two slim gatehouses span the gaps between the palace blocks.
  for(const [z,d] of [[-11.3,3.9],[10.045,2.95]]){
    const gate=offset(palace,-7.1,z)
    box(gate,0,0,.64,d,2.64,.48,wood,28)
    for(const k of signs)box(gate,0,k*(d/2-.14),.64,.28,0,2.64,wood,27)
    roof(gate,2.13,d+.58,3.28,.63,.17)
  }
  tower(offset(palace,5.2,-11.26),10,4.06,7.81)
  tower(offset(palace,16.8,9.87),14.4,3.34,6.54)
  pagoda(degu,11.21,[[7.41,1.91,2.33],[4.98,1.62,1.83],[2.73,1.04,1.31]],10.14,'tower',1.12)
  pagoda(taleju,8.1,[[4.85,2.65,1.69],[3.37,1.51,1.37],[1.97,1.25,1.1]],5.48,'tower',1.06)
  if(detail){
    entrance(degu,18,9,'degu')
    for(const [f,w] of [[whiteShrine,13.41],[mulShrine,13.49],[offset(palace,4.68,53.71),7.4]]){
      const d=f===whiteShrine?14.05:f===mulShrine?14.7:7.86
      b.flat(square(f,w,d),.087,brick,36,undefined,2)
    }
    slab(whiteShrine,4.36,4.36,0,.42,stone)
    box(whiteShrine,0,0,3.6,3.6,.42,2.41,0xf4f0e2,51)
    for(const i of sides){
      const s=face(whiteShrine,i)
      b.wall(s(1.84,-.91),s(1.84,.91),.42,2.72,wood,31)
      for(const k of signs)box(s,1.91,k,.16,.18,.42,2.41,wood,27)
    }
    box(whiteShrine,0,0,4.58,4.58,2.83,.88,0xf4eee4,51,51,.69)
    b.lathe(whiteShrine.x,whiteShrine.z,[[1.43,3.71],[1.3,4.04],[.94,4.48],[.44,4.75],[0,4.75]],0xf4f0e0,51)
    finial(whiteShrine,4.75,.96)
    box(mulShrine,0,0,1.6,1.6,0,1.97,wood,31)
    turn(mulShrine,1.97,[[0,1.32],[.19,1.12],[.74,.53],[.88,.69],[1.6,.37]],gilt,56,16,.118)
    finial(mulShrine,3.57,.87)
  }

  function column(f,h,royal){
    slab(f,1.57,1.57,0,.29,ash)
    turn(f,.29,[[0,.44],[h*.66,.384],[h*.69,.326],[h-.5,.285],[h-.36,.54],[h-.19,.45],[h,.77],[h+.29,.68]],sandstone,53)
    if(detail){
      turn(f,h+.58,[[0,.68],[.16,.78],[.29,.62],[.36,.52]],bronze,56,16,.12)
    }
    carve(b,royal?'king':'garuda',f(0,0),h+(detail?.94:.58),f.a-Math.PI/2,.87,gilt,56,detail?0:2)
  }
  yield
  column(garuda,6.68,false)
  column(king,7.94,true)
  // Taleju bell hung between two uprights, with three spires on the canopy.
  slab(bell,8.65,12.55,0,.39,stone)
  slab(bell,7.47,8.91,.39,2.03,sandstone,53)
  slab(bell,7.81,9.21,2.42,.19,pale)
  for(const k of signs){
    box(bell,0,k*1.53,.59,.58,2.61,3.16,limestone,53)
    box(bell,0,k*1.53,.87,.83,5.37,.43,wood,27)
    b.beam(bell(0,0),bell(0,k*1.32),4.46,5.72,.064,bronze,56)
  }
  box(bell,0,0,1.12,5.14,5.66,.27,wood,28)
  roof(bell,2.63,6.25,6.07,.54,.25,true)
  for(const v of [-.58,0,.58])finial(offset(bell,0,v),6.64,v?.69:.86)
  const bellProfile=[[.86,3.22],[.88,3.32],[.72,3.43],[.54,4.08],[.54,4.22],[.28,4.38],[.18,4.61],[.29,4.68],[.13,4.82],[.076,5.68]]
  b.lathe(bell.x,bell.z,bellProfile,bronze,56,detail?32:8,1)
  if(detail){
    b.drum(bell.x,bell.z,2.96,.083,.38,bronze,56)
    for(const i of sides){
      const s=face(bell,i),r=i%2?4.48:3.76
      b.wall(s(r,-.5),s(r,.5),.47,1.89,ash,31)
      for(const h of [.58,1.67,2.19])box(s,r-.015,0,.109,i%2?7.6:9.03,h,.105,limestone,53)
      torana(s,r,1.86,.98,false)
    }
    function guardian(f,y,elephant,k){
      const c=elephant?0xabc2db:0xb6c8de
      box(f,0,0,1.13,.89,y,.25,pale,33)
      carve(b,elephant?'elephant':k<0?'singha':'singhini',f(0,0),y+.25,f.a-Math.PI/2,elephant?.78:.69,c,53,elephant?0:1)
    }
    for(const k of signs){
      guardian(offset(shiva,5.08,k*1.94),.66,true,k)
      guardian(offset(kr,6.55,k*1.78),.75,false,k)
      guardian(offset(kr,5.54,k*1.66),1.5,false,k)
      guardian(offset(char,5.12,k*1.68),.83,false,k)
      guardian(offset(hari,5.9,k*1.73),.76,false,k)
    }
  }
  // Manga Hiti. Inward corbelling and darkening stone suggest the
  // depth of the basin while the lowest flagstones remain above the street.
  b.flat(square(hiti,13.16,13.33),.103,0x887f70,33,undefined,1.7)
  for(const i of sides){
    const s=face(hiti,i)
    const parts=i===2?[[-6.6,-1.38],[1.38,6.6]]:[[-6.6,6.6]]
    for(const [a,c] of parts){
      const f=offset(s,i%2?6.66:6.55,(a+c)/2)
      slab(f,.43,c-a,0,1.01,brick,37)
      slab(f,.62,c-a,1.01,.14,pale)
      if(detail)for(let j=0;j<3;j++)slab(offset(f,-.38-j*.29,0),.31,c-a-.85-j*.56,0,.81-.237*j,ash)
    }
  }
  if(detail){
    slab(offset(hiti,5.64,0),1.44,6.1,0,1.13,ash)
    for(const k of signs)for(let j=0;j<3;j++){
      slab(offset(hiti,-6.03+.27*j,k*(1.72+.31*j)),1.46,.67,0,.28+.26*j,stone)
    }
    b.flat(square(hiti,8.32,7.63),.132,0x55584f,33,undefined,1.1)
    for(const v of [-2,0,2]){
      const s=offset(hiti,4.98,v,Math.PI)
      box(s,.11,0,.24,1.14,.13,1.31,wood,27)
      torana(s,.2,1.44,1.08,false)
      carve(b,'makara',s(.16,0),.48,s.a-Math.PI/2,.83,bronze,56,1)
      b.drum(...s(1.03,0),.16,.019,.54,0xaccac5,50,.026,6)
      b.flat(square(offset(s,1.53,0),1.79,1.78),.162,0x8ab1ae,44)
    }
  }
}
export const patanDurbar={
  name:'Patan Durbar Square',ne:'पाटन दरबार क्षेत्र',at:[1585,3627],radius:90,far:500,
  ids:[326472980,328903213,328994792,120443307,326482604,326694899,329823827,120443315,
    199775523,326385650,328706342,328706352,1652064,329549874,120443289,329628727,
    328584977,327942983,327942984,4604134,44386184,120443314],
  solids,floor,draw:withStatues(draw,87000),
  // The square itself is paved. The trees are in the garden beyond the eastern wall.
  trees:[[1630.7,3636.8,'camphor',.94,0],[1640,3641.6,'pipal',1.04,0],
    [1647.4,3649.8,'jacaranda',.89,0],[1632,3645.7,'ashoka',.9,0]],
  stops:[[1595,3598,'Krishna Mandir'],[1587,3620,'Patan Museum'],[1574,3679,'Chyasin Dega']]
}
