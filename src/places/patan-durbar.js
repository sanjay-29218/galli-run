import {withStatues} from '../statues.js'
import {statue as carve,lean,rafter,some,level} from './lean.js'
import {life,layers,someone,timber,umber,vermilion,oldGold,deepGold,brass,copper,iron} from './bhaktapur-life.js'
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
const gilt=0xc8953e, bronze=0xc08a50, brick=0xf2d2bf, tile=0xb6c5e1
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
}
// The way down lies where the mapped path comes in (OSM 40478), beside the middle.
const mouth=[-.6,2.6]
for(const [a,c] of [[-6.62,mouth[0]],[mouth[1],6.62]])block(offset(hiti,-6.55,(a+c)/2),.45,c-a)
block(offset(hiti,6.55,0),.45,13.2)
block(offset(hiti,5.44,0),2,6.3)
// Facade frames for the close work: +v looks out of the wall.
const out=(f,u,v)=>offset(f,u,v,-tau/4),west=(u,v)=>offset(palace,u,v,tau/4)
const tusha=offset(palace,4.9,52.9),goldDoor=offset(palace,8.6,34.9,tau/2)
const museumDoor=west(-8.48,-28.4),sunFront=west(-7.78,49.2),bellWest=offset(bell,-4.33,0,tau/4)
const pond=frame(1554.5,3656,axis)
block(tusha,3.5);block(offset(palace,4.9,57),2,.8)
for(const s of signs){
  block(offset(museumDoor,s*3.1,1.35),1,1.1);block(offset(palace,4.9+s*1.45,55.75),.3)
  block(offset(goldDoor,s*3.2,.5),1,.8)
}
for(const v of [-5.4,0,5])block(offset(sunFront,v,1.3),1.1,1.1)
block(offset(hiti,-1.2,0),.95);block(offset(hiti,-3.2,-4.4),1.9)
block(pond,6.6)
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
    const seg=detail?flute?Math.max(8,2*Math.round(some(n,.8,.55)/2)):Math.max(6,some(n,.8,.6)):Math.min(8,n)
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
    b.lathe(f.x,f.z,shape.map(([r,t])=>[r*h,y+t*h]),gilt,56,h>1.3?10:5,1)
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
    turn(f,y,shape.map(([t,k])=>[t*rise,k*r]),sandstone,53,36,.096)
    const collar=r*(rounded?.29:.61)
    turn(f,top,[[0,collar],[.14,collar*1.06],[.24,collar*.92],[.32,collar*.94],[.54,collar*.63]],limestone,53,24,.053)
    if(detail)for(let i=0;i<8;i++){
      const a=tau*i/8
      const tip=offset(f,collar*.85*Math.cos(a),collar*.85*Math.sin(a))
      b.drum(tip.x,tip.z,top+.21,.11,.39,ash,33,.032,6)
    }
  }
  function* krishna(){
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
      yield
      arcade(kr,3.41,5,5.08,2.4)
    }
    yield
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
    yield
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
  yield* krishna()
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
  yield
  chyasin()
  yield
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
  yield
  pagoda(shiva,1.32,[[6.05,3.51,2.21],[3.79,2.32,2.03]],4.36,'shiva',1.39)
  yield
  pagoda(char,2.49,[[5.38,3.51,2],[3.49,1.92,1.89]],6.62,'char',1.28)
  yield
  pagoda(hari,2.28,[[6.32,3.71,2.04],[4.74,2.06,1.77],[3.06,1.69,1.7]],4.4,'hari',1.37)
  yield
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
      for(let i=-3;i<=3;i++){box(s,.72,i*.75,.17,.17,4.81,2.2,gilt,32);for(let k=0;k<5;k++)blob(s,.83,i*.75,5.05+k*.42,.05,.1,.1,bronze,56,6)}
      for(const y of [4.78,5.3,6.9])box(s,.45,0,.89,5.13,y,.23,gilt,28)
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
        for(let k=-l+.57;k<l;k+=[3.44,2.58,1.72][level()])b.beam(s(r,k),s(r+.93,k),y-.66,h-.08,.121,wood,27)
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
  for(const wing of wings){palaceWing(wing);yield}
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
  yield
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
  column(garuda,6.68,false);yield
  column(king,7.94,true);yield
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
    const parts=i===2?[[-6.6,-mouth[1]],[-mouth[0],6.6]]:[[-6.6,6.6]]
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
      slab(offset(hiti,-6.03+.27*j,(mouth[0]+mouth[1])/2+k*(1.94+.31*j)),1.46,.67,0,.28+.26*j,stone)
    }
    b.flat(square(hiti,8.32,7.63),.132,0x55584f,33,undefined,1.1)
    for(const v of [-2,0,2]){
      const s=offset(hiti,4.98,v,Math.PI)
      box(s,.11,0,.24,1.14,.13,1.31,wood,27)
      torana(s,.2,1.44,1.08,false)
      carve(b,'makara',s(.16,0),.48,s.a-Math.PI/2,.83,0x4a4742,53,1)
      b.drum(...s(1.03,0),.16,.019,.54,0xaccac5,50,.026,6)
      b.flat(square(offset(s,1.53,0),1.79,1.78),.162,0x8ab1ae,44)
    }
  }
}
// ---- Close work, seen only from nearby. Photographs of the square, its
// courts and spouts are listed in research/landmarks/patan-*/README.md.
// Red cloth and leaf bells round a roof edge of half width r at height y.
function* valance(b,list){
  for(const [f,r,y,n] of list){
    for(const i of sides){const l=life(b,face(f,i));l.fringe(0,r-.05,2*r-.3,y-.15,.3,.24,n);l.chimes(0,r-.02,2*r-.4,y-.12,n>>1,.24)}
    yield
  }
}
const north=b=>valance(b,[[bhim,6.12,4.58,30],[bhim,4.95,8.58,24],[shiva,6.05,4.83,30],[shiva,3.79,9.36,20],[mandaps[0],3.72,3.47,20],[mandaps[1],3.72,3.47,20]])
const south=b=>valance(b,[[char,5.38,6,28],[char,3.49,9.92,18],[hari,6.32,5.99,32],[hari,4.74,10.09,22]])
// Temple doors on the row: offerings, bells, garlands, moss on the plinths.
function* doors(b){
  for(const [f,z,y,w,h] of [[bhim,3.75,.74,11.4,.74],[char,3.31,2.49,11.18,2.49],[hari,2.2,2.28,12.85,2.28],[shiva,2.18,1.32,11.5,1.32]]){
    const l=life(b,out(f,0,0))
    l.altar(0,z+.6,y+.02,1.4,z);l.garland(0,z+.16,y+2.3,.7);l.lamps(-1.2,z+.4,y,3);l.bell(1.1,z+.7,y+2.9,.6)
    for(const i of sides){const m=life(b,out(f,0,0).a===undefined?f:offset(out(f,0,0),0,0,i*tau/4));m.wear(0,w/2+.06,w*.9,.08,Math.min(.5,h*.6),12);for(let k=0;k<4;k++)m.tuft(-w*.36+k*w*.24,w/2-.12,h/(f===bhim||f===shiva?2:3)+.01,.6,i+k)}
    yield
  }
  const l=life(b,out(bhim,0,0));l.pataka(.0,[[.4,14.6],[2.4,12.2],[3.4,11.9],[4.2,9.2],[5,8.6],[6.1,4.9],[6.2,3.2]],.22)
}
// Krishna Mandir: reliefs of the epics on the first beam, medallions on the
// balcony, gods in the arches, black grease and red powder at the door.
function* krishnaCarving(b){
  for(const i of sides){
    const l=life(b,offset(kr,0,0,i*tau/4-tau/4))
    for(let k=0;k<19;k++){const x=-4.7+k*.522;l.panel(x,5.16,.44,4.72,.16,k%2?0x9c9082:0x857b70,53);l.ball(x,5.18,4.8,.07,.07,.04,0xb7ab9b,53,5)}
    for(let k=0;k<7;k++){const x=-4.4+k*1.467;l.ball(x,5.13,5.25,.17,.15,.05,0x8b8176,53,8);l.ball(x,5.18,5.25,.08,.08,.05,0xb4a898,53,6)}
    for(const u of [0,-4.21])l.deity(u,4.25,5.12,1.05,i?0x8a8075:oldGold,i?53:56,2)
    l.deity(0,2.8,7.7,1,0x8a8075,53,2)
    for(let j=0;j<3;j++)l.wear(0,7.17-j*.88,13-j*1.7,.1+j*.75,.45,14)
    for(let j=0;j<3;j++)for(let k=0;k<4;k++)l.tuft(-5+k*3.3,6.95-j*.88,.76+j*.75,.55,i+j+k)
    yield
  }
  const l=life(b,out(kr,0,0))
  l.crest(0,3.12,4.32,1.1,{tint:0x9c9082,gilt:false});l.altar(0,3.7,2.27,1.4,4);l.garland(0,3.2,4.2,.5);l.lamps(-1,3.6,2.26,4);l.bell(.9,4.7,4.4,.5);l.bell(-.9,4.7,4.4,.5)
  for(const s of signs){l.tika(s*1.78,7.02,1.62,.06);l.garland(s*1.78,6.95,1.75,.26,s+2);l.altar(s*1.78,7.4,.1,.7,s+5)}
}
// Museum front: lions, benches under the long wall, painted guardian eyes.
function* museumFront(b){
  const f=museumDoor,l=life(b,f)
  for(const s of signs){
    l.box(s*3.1,1.35,1.1,1.2,.08,.62,0xb9ae9f,53);l.box(s*3.1,1.35,1.22,1.32,.7,.12,0xcabfae,54)
    carve(b,s<0?'singha':'singhini',f(s*3.1,1.35),.82,f.a,.78,0xa89d8f,53,1);l.tika(s*3.1,1.95,1.62,.06);l.altar(s*3.1,2.15,.1,.7,s+3)
    l.ledge(s*9.3,0,10.4,.08);for(let k=0;k<3;k++)l.wear(s*(5.4+k*3.6),.45,3.2,.1,.3,6)
    l.deity(s*1.9,.62,.6,1.1,deepGold,56,3,oldGold);yield
  }
  // Gods stand in the bays of the golden window, a flaming crest above it.
  for(let i=0;i<6;i++){const x=-1.875+i*.75;l.deity(x,.74,5.55,1.05,i%2?oldGold:0xd6a24a,56,1)}l.crest(0,.82,7.2,1.7)
  l.garland(0,1.15,3.3,1.3);l.altar(.0,1.6,.1,1.4,8);l.sign(5.2,.12,2.75,'PATAN MUSEUM',{k:.045,back:0x5a2a22});l.notice(-5.6,1.4,.09);l.notice(4.9,1.6,.09)
  for(const u of [-14.4,14.4,-4.2,4.2])l.planter(u,.9,.09,1.3,u);yield
  l.birds(0,6,.1,16,3.6,4);yield
  // Degu Talle: the great Bhairav painted beside its door.
  const g=west(-9,-.39),m=life(b,g)
  for(const s of signs){
    m.panel(s*5.4,.05,2.2,.9,1.9,0xe9dcc0);for(let i=0;i<14;i++){const a=i*tau/14,A=a+tau/14;b.quad([[g(s*5.4+.8*Math.cos(a),.07),1.85+.8*Math.sin(a)],[g(s*5.4+.8*Math.cos(A),.07),1.85+.8*Math.sin(A)],[g(s*5.4,.07),1.85],[g(s*5.4,.07),1.85]],s<0?0x2f5f8c:0xb33124,50)}
    for(const q of signs){m.ball(s*5.4+q*.3,.09,2,.19,.12,.02,0xf4ecd8,50,8);m.ball(s*5.4+q*.3,.11,2,.07,.08,.02,0x1c1a1a,50,6)}
    m.ball(s*5.4,.09,1.5,.42,.12,.02,0xf4ecd8,50,8);m.ball(s*5.4,.1,2.32,.08,.13,.02,0xf0b634,50,6)
    m.ledge(s*5.8,0,5.6,.08);yield
  }
  m.altar(0,.7,.1,1.4,2);m.garland(0,.25,2.7,1.1)
}
// Sundari front: Narsingha, Ganesh and the vermilion-smeared Hanuman.
function* sundariFront(b){
  const f=sunFront,l=life(b,f)
  for(const [i,u] of [-5.4,0,5].entries()){
    l.box(u,1.3,1.1,1.1,.08,.7,0xb0a597,53);l.box(u,1.3,1.24,1.24,.78,.13,0xc7bcab,54)
    if(i===0){l.deity(u,1.3,.9,1.35,0x5f5850,53,4,0x837a6e);carve(b,'mask',f(u,1.42),1.85,f.a,.3,0x5f5850,53,1)}
    else if(i===1)l.ganesh(u,1.3,.9,1.15,0x9c3a2c)
    else{l.ball(u,1.3,1.35,.36,.5,.32,vermilion,50,9);l.ball(u,1.36,1.95,.22,.24,.22,vermilion,50,8);l.box(u,1.3,.05,.05,.9,2.1,brass,56);b.lathe(...f(u,1.3),[[.75,2.75],[.6,2.95],[.3,3.15],[0,3.22]],0xb8302a,50,12)}
    l.garland(u,1.75,1.75,.3,i);l.altar(u,2.1,.1,1,i+3);l.tika(u,1.85,1.5,.05);yield
  }
  for(const u of [-8,2.6,8.6]){l.pane(u,.03,1.3,.8,1)}
  l.ledge(-9.5,0,5,.08);l.wear(0,.05,22,.1,.6,24);l.sign(8.6,.12,2.75,'SUNDARI CHOWK',{k:.04,back:0x5a2a22});l.birds(2,5,.1,9,2.4,6)
}
const winged=(l,xs,z,y)=>{for(const x of xs)l.pane(x,z,y,.55,.5)}
// Mul Chowk: the golden door of Taleju with Ganga on her tortoise and
// Yamuna on her makara, dentil cornices, small winged windows, struts.
function* mulCourt(b){
  const G=goldDoor,l=life(b,G)
  l.box(0,.12,1.7,.24,.3,2.3,0x3a2a22,30);l.panel(0,.25,1.12,.36,2.15,deepGold,32,2,4);l.box(0,.27,.04,.05,.36,2.15,0x5a3d1c,56)
  for(const s of signs){
    for(let k=0;k<4;k++)l.box(s*(.62+.13*k),.27-.03*k,.11,.14,.3,2.3,k%2?0x4a3524:k?deepGold:oldGold,k%2?27:32)
    for(let k=0;k<7;k++)l.ball(s*.88,.34,.55+k*.3,.06,.09,.05,oldGold,56,6)
    l.box(s*1.05,.3,.34,.34,.1,.42,oldGold,32);carve(b,'mask',G(s*1.05,.48),.32,G.a,.16,oldGold,56,2)
    l.ball(s*.13,.31,1.45,.05,.07,.03,oldGold,56,6)
  }
  l.box(0,.3,2.5,.34,.1,.2,0x9a8f82,53);l.box(0,.24,2.5,.4,2.6,.16,oldGold,32);l.crest(0,.26,2.8,1.95);l.turned(0,.35,4.05,.75,[[.18,0],[.22,.1],[.1,.25],[.17,.42],[.07,.6],[0,1]],oldGold,56,9);yield
  for(const s of signs){
    const x=s*3.2;l.box(x,.5,1,.8,.08,.34,0x9d9285,53);l.box(x,.5,.84,.66,.42,.1,0xb1a697,54)
    // Gilt leaf-shaped back plate, bronze goddess, her animal.
    for(let i=0;i<9;i++){const h=.6+i*.19,w=(t)=>.5*Math.sqrt(Math.max(0,1-((t-1.35)/1.02)**2));b.quad([[G(x-w(h),.24),h],[G(x+w(h),.24),h],[G(x+w(h+.19),.24),h+.19],[G(x-w(h+.19),.24),h+.19]],0xd9a440,56)}
    if(s<0){l.ball(x,.55,.62,.3,.14,.24,0x7a6040,56,8);l.ball(x+.3,.62,.66,.08,.07,.08,0x7a6040,56,6);for(const a of signs)for(const c of signs)l.ball(x+a*.2,.55+c*.16,.55,.07,.06,.07,0x7a6040,56,5)}
    else carve(b,'makara',G(x,.55),.5,G.a-1.3,.3,0x7a6040,56,2)
    l.deity(x,.52,.74,1.75,0x8a6a42,56,2,0xcf9a3e);l.altar(x,.95,.1,.7,s+3);yield
  }
  for(const [f,w] of [[G,13.52],[offset(palace,8.6,20.2),13.52],[offset(palace,1.84,27.55,-tau/4),14.7],[offset(palace,15.36,27.55,tau/4),14.7]]){
    const m=life(b,f),gap=f===G?4.6:f.x===offset(palace,1.84,27.55).x?2.6:0
    winged(m,[-5.6,-4.3,4.3,5.6].filter(x=>Math.abs(x)>gap*.9),.02,1.35)
    if(f!==G&&!gap)winged(m,[-2.6,0,2.6],.02,1.35)
    for(const [y,h,q,c,id] of [[2.86,.14,.16,umber,30],[3,.14,.26,timber,27],[3.14,.09,.34,umber,28]])if(f!==G||y!==0)m.box(0,q/2,w,q,y,h,c,id)
    for(let k=0;k<26;k++)m.box(-w/2+(k+.5)*w/26,.24,.12,.14,2.72,.13,k%2?timber:umber,27)
    for(let k=0;k<7;k++)m.strut(-w/2+1+k*(w-2)/6,.06,3.7,-w/2+1+k*(w-2)/6,.92,5.45,.18,0xb98a70,k)
    m.box(0,.18,w,.36,.08,.3,0xb7a08e,59);m.box(0,.2,w,.42,.38,.07,0xc8bcab,54);yield
  }
  // Yantaju in the middle: gilt walls with an arch on every face.
  for(const i of sides){
    const m=life(b,offset(mulShrine,0,0,i*tau/4));m.box(0,.72,2.3,.9,.08,.2,0xb6ab9b,54);m.box(0,.83,1.66,.05,.28,1.68,oldGold,32);m.panel(0,.87,.66,.3,.95,0x17120f);m.arch(0,.88,1.22,.33,.36,oldGold)
    for(const s of signs){m.box(s*.72,.86,.2,.1,.28,1.68,0xc89440,56);m.ball(s*.72,.93,1.1,.05,.12,.03,deepGold,56,6)}
    m.box(0,1,2.4,.42,1.95,.09,oldGold,32,.8);m.altar(0,1.4,.1,.8,i)
  }
  const m=life(b,mulShrine);for(const s of signs)for(const t of signs)m.pot(s*1.9,t*1.9,.08,.06,.6,iron,50,6);m.birds(3,-2,.09,5,1.4,2)
}
// Sundari Chowk: the royal bath ringed by stone gods and a coiled serpent,
// a little stone temple on its rim, the king's slab, two tall posts.
function* sundariCourt(b){
  const f=tusha,l=life(b,f),R=1.55,grey=0x716a62,n=22
  b.drum(...f(0,0),.1,1.32,.03,0x3f4743,53,1.32,16)
  for(let i=0;i<n;i++){
    const a=i*tau/n,A=a+tau/n,q=(t,r)=>f(r*Math.cos(t),r*1.08*Math.sin(t))
    b.wall(q(A,1.28),q(a,1.28),.1,.62,0x5d574f,53,.4,.5);b.wall(q(a,1.74),q(A,1.74),.08,.42,0x8a8278,53,.5,.4)
    b.quad([[q(a,1.28),.62],[q(A,1.28),.62],[q(A,1.74),.42],[q(a,1.74),.42]],0x9a9287,54,.5,.4)
    b.beam(q(a,1.7),q(A,1.7),.5+.03*Math.sin(i*2),.5+.03*Math.sin(i*2+2),.13,0x57514a,53)
    if(i%22!==0){const c=offset(f,R*.93*Math.cos(a),R*Math.sin(a),a-tau/4),m=life(b,c);m.box(0,0,.26,.09,.56,.34,0x69625a,53);m.ball(0,0,.9,.13,.1,.045,0x69625a,53,7);m.deity(0,.06,.56,.4,0x8a8176,53,1)}
    const c=offset(f,1.27*Math.cos(a+.14),1.37*Math.sin(a+.14),a+tau/4+.14),m=life(b,c);if(i%2)m.deity(0,.02,.13,.42,0x7d756b,53,1)
    if(i%6===5)yield
  }
  // Serpent heads meet at the west step, the golden spout faces them.
  for(const s of signs){l.ball(-1.8,s*.24,.7,.13,.18,.12,0x57514a,53,7);l.ball(-1.86,s*.24,.86,.16,.09,.13,0x6b645b,53,7)}
  carve(b,'makara',f(1.05,0),.36,f.a+tau/4,.34,oldGold,56,1);b.drum(...f(.62,0),.13,.012,.3,0xaccac5,50,.018,6)
  const T=(prof,x,z,y,k)=>l.turned(x,z,y,k,prof,0x6b645b,53,10)
  l.box(1.55,0,.56,.56,.42,.3,0x6b645b,53);l.box(1.55,0,.4,.4,.72,.34,0x7b7369,53);l.box(1.55,0,.56,.56,1.06,.07,0x8a8176,54);l.box(1.55,0,.34,.34,1.13,.2,0x7b7369,53);T([[.3,0],[.26,.2],[.16,.5],[.09,.7],[.12,.76],[0,1]],1.55,0,1.33,.62)
  for(const s of signs)for(const t of signs)T([[.1,0],[.05,.2],[0,.3]],1.55+s*.21,t*.21,1.13,.7);yield
  // Slab bed and lotus-topped posts.
  const g=palace,p=life(b,offset(palace,4.9,57))
  p.box(0,0,2,.8,.5,.14,0x5b5650,53);p.box(0,0,1.8,.66,.42,.1,0x6f6961,53);for(const s of signs)for(const t of signs)p.turned(s*.8,t*.26,.08,1,[[.12,0],[.08,.12],[.11,.34],[.1,.36]],0x5b5650,53,8)
  for(const s of signs){p.box(s*1.45,-1.25,.3,.3,.08,.2,0x8a8278,53);p.box(s*1.45,-1.25,.19,.19,.28,4.6,0x7a6a5c,30);p.turned(s*1.45,-1.25,4.85,1,[[.12,0],[.26,.1],[.3,.2],[.16,.28],[.12,.34],[0,.4]],0x6d5c4e,27,10)}
  yield
  // Triple arches, gods in niches and winged windows round the court.
  for(const [F,w,gate] of [[offset(palace,4.68,49.77),7.36],[offset(palace,4.68,57.64,tau/2),7.36],[offset(palace,8.36,53.7,tau/4),7.87],[offset(palace,1,53.7,-tau/4),7.87,true]]){
    const m=life(b,F)
    if(!gate)for(const x of [-1.15,0,1.15]){m.panel(x,.03,.98,.42,1.75,0x14100e);m.box(x,.09,1.05,.16,2.12,.1,timber,27);for(const s of signs){m.line(x+s*.5,.1,1.95,x,.1,2.4,.12,timber,27)}m.panel(x,.12,.9,2.22,.24,umber,27)}
    if(!gate)for(const x of [-1.72,-.58,.58,1.72])m.turned(x,.12,.42,1,[[.11,0],[.11,.2],[.06,.3],[.08,1],[.06,1.3],[.13,1.5],[.13,1.7]],timber,27,7)
    for(const x of gate?[-3.3,2.9]:[-3,3]){m.box(x,.05,.7,.12,.6,1.3,0x9d5f4a,59);m.crest(x,.08,1.95,.7,{gilt:false});m.deity(x,.13,.75,1,0x7d756b,53,3)}
    for(const [y,h,q,c,id] of [[2.7,.12,.16,umber,30],[2.82,.13,.28,timber,27],[5.35,.12,.2,umber,30],[5.47,.12,.3,timber,28]])m.box(0,q/2,w,q,y,h,c,id)
    m.pane(0,.03,3.5,.8,.95);for(const x of [-2.4,2.4])m.pane(x,.03,3.75,.55,.55)
    for(let k=0;k<4;k++)m.strut(-w/2+.8+k*(w-1.6)/3,.06,6.2,-w/2+.8+k*(w-1.6)/3,.9,7.8,.17,0xb98a70,k)
    m.box(0,.17,w,.34,.08,.34,0xa89d90,54);yield
  }
}
// Manga Hiti: black spouts under carved hoods, moss, full pots in a queue.
function* spouts(b){
  const f=offset(hiti,4.92,0,tau/4),l=life(b,f)
  for(let i=0;i<14;i++){const x=-2.9+i*.44;l.panel(x,.012+.002*(i%3),.5,.13,.5+.45*Math.abs(Math.sin(i*2.3)),[0x3b4a2c,0x2a2f28,0x55663a][i%3],50)}
  for(const x of [-2,0,2]){
    l.box(x,.1,1,.2,.13,1.15,0x3a3834,53);l.crest(x,.2,1.2,.85,{tint:0x4a4843,gilt:false});l.deity(x,.22,.16,.45,0x6d665d,53,2)
    l.box(x,.62,.24,.9,.62,.2,0x37352f,53);l.ball(x,1.08,.8,.17,.18,.2,0x37352f,53,8);l.line(x,1.1,.92,x,.92,1.12,.1,0x37352f,53);yield
  }
  l.gagri(-1.1,1.9,.17,1);l.gagri(-.75,2.05,.17,.9,0xb9bcbf);l.gagri(1.2,1.8,.17,1);l.bucket(1.6,2.1,.17);l.bucket(-2.6,2,.17,0xb84a3a)
  // Old stone tub and the white votive stupa.
  const t=life(b,offset(hiti,-1.2,0));t.turned(0,0,.1,1,[[.36,0],[.47,.14],[.5,.46],[.52,.58],[.42,.58],[.38,.4],[0,.36]],0x8a8175,53,14);b.drum(...hiti(-1.2,0),.46,.4,.008,0x5a7a72,44,.4,12)
  const c=life(b,offset(hiti,-3.2,-4.4)),w=0xe8e2d4;c.box(0,0,1.9,1.9,.1,.3,0xa89e90,53);c.box(0,0,1.6,1.6,.4,.22,w,51);c.box(0,0,1.36,1.36,.62,.2,w,51);c.box(0,0,1.08,1.08,.82,.42,w,51);c.box(0,0,1.26,1.26,1.24,.1,w,51)
  c.turned(0,0,1.34,1,[[.5,0],[.52,.18],[.4,.42],[.18,.54],[.15,.56]],w,51,14);c.box(0,0,.3,.3,1.88,.16,w,51);c.turned(0,0,2.04,.62,[[.24,0],[.2,.25],[.13,.6],[.17,.64],[.06,.72],[0,1]],oldGold,56,9)
  for(const i of sides){const m=life(b,offset(hiti,-3.2,-4.4,i*tau/4));m.panel(0,.56,.34,.86,.36,0x2a2320);m.deity(0,.6,.86,.34,oldGold,56,1);m.altar(0,1.05,.1,.5,i)}yield
  for(const i of sides){
    // Here +v faces the wall, so the west side is a quarter turn. Keep
    // mortar patches and plants on the two remaining sections of masonry.
    const m=life(b,face(hiti,i))
    const parts=i===1?[[-6.2,mouth[0]],[mouth[1],6.2]]:[[-6.2,6.2]]
    for(const [a,c] of parts)m.wear((a+c)/2,6.35,c-a,.2,.6,Math.round((c-a)*14/12.4))
    for(let k=0;k<6;k++){
      const u=-5.4+k*2.1
      if(i!==1||u<mouth[0]-.4||u>mouth[1]+.4)m.tuft(u,6.6,1.15,.8,i+k)
    }
  }
}
// Craft shops under the great bell and the flower-pot pond south of it.
function* bellMarket(b){
  const f=bellWest,l=life(b,f)
  l.rack(-4.6,.55,.08,2.1,1);l.sign(-4.6,.12,2.62,'THANGKA',{back:0x6d2430});l.rack(4.7,.55,.08,2.1,0);l.sign(4.7,.12,2.62,'PATAN CRAFT',{back:0x2c4a36});yield
  // Metal workers of Patan: rows of gilt gods, bells, lamps and bowls.
  for(let k=0;k<3;k++){l.box(-1,.3+k*.32,3.4,.3,.08,1.05-k*.32,0x7d5b48,30);for(let i=0;i<9;i++){const x=-2.5+i*.375,y=1.13-k*.32,z=.32+k*.32;(i+k)%3===0?l.deity(x,z,y,.36,i%2?oldGold:0x7a6448,56,2):(i+k)%3===1?l.gagri(x,z,y,.6,i%2?brass:copper):l.pot(x,z,y,.07,.12,brass,56,8)}if(k%2)yield}
  l.sign(-1,.12,2.62,'METAL ART',{back:0x4a3a1e});l.rack(2.2,.55,.08,1.9,2);yield
  for(const i of sides){const m=life(b,offset(bell,0,0,i*tau/4));m.chimes(0,i%2?1.36:3.16,i%2?6:2.5,5.95,i%2?12:6,.2)}
  const m=life(b,offset(bell,0,0,tau/4));for(const s of signs)m.line(s*.12,0,4.75,s*1.3,0,5.45,.04,iron)
  m.cable(-6,4.6,3.4,-13,10,5.4,.6,10,2)
}
function* pondLife(b){
  const f=pond,l=life(b,f),ring=(r,y)=>Array.from({length:8},(_,i)=>[f(r*Math.cos((i+.5)*tau/8),r*Math.sin((i+.5)*tau/8)),y])
  const a=ring(3.4,.08),c=ring(3,.08),flat=[a,c]
  for(let i=0;i<8;i++){const j=(i+1)%8;b.wall(a[i][0],a[j][0],.08,.62,0xd8a48c,59,2,.5);b.wall(c[j][0],c[i][0],.08,.62,0xb88a74,59,2,.5);b.quad([[a[i][0],.62],[a[j][0],.62],[c[j][0],.62],[c[i][0],.62]],0xc8bcab,54,2,.3)}
  b.flat(c.map(q=>q[0]),.4,0x5f8078,44);yield
  for(let i=0;i<24;i++){const t=(i+.5)*tau/24,r=3.16+.5*((i%3)-1);if(i%3===1)continue;const [x,z,y]=[r*Math.cos(t)*1.04,r*Math.sin(t)*1.04,i%3?.08:.62];if(i%3===0){l.jar(x*.99,z*.99,y,.72,i,7);l.tuft(x*.99,z*.99,y+.26,1.9,i);if(i%2)l.ball(x,z,y+.62,.09,.08,.09,i%4===3?0xd8452f:0xf2c23a,50,5)}}
  yield
  l.box(0,0,.7,.7,.4,.5,0xa89e90,53);l.turned(0,0,.9,1,[[.3,0],[.4,.1],[.2,.2],[.16,.5],[.34,.62],[.4,.7],[0,.66]],0xa89e90,53,12)
  for(let i=0;i<9;i++)l.flat([[1.6*Math.cos(i*.7)-.17,1.7*Math.sin(i*.7)],[1.6*Math.cos(i*.7),1.7*Math.sin(i*.7)-.15],[1.6*Math.cos(i*.7)+.17,1.7*Math.sin(i*.7)],[1.6*Math.cos(i*.7),1.7*Math.sin(i*.7)+.15]],.415,0x4f7a3a)
}
// The open brick floor: corn for the pigeons, trinkets, bikes, benches.
const seats=[[1552,3663.9],[1543.8,3657.5],[1547.6,3660.5]].map(([x,z])=>frame(x,z,axis+tau/2))
function* squareLife(b){
  const f=west(-14.4,-14),l=life(b,f)
  l.birds(-2,-1,.1,15,4,7);yield
  l.petals(-2,-1,.095,2.4,50,3);l.kharpan(4,-2.6,.09,0xe0c878);l.spread(9,-2.4,.09,1.7,.95,0);yield
  l.spread(18,-2.2,.09,1.6,.9,2);l.sign(12.6,-3.6,1,'HERITAGE WALK',{k:.03,back:0x5a2a22,legs:.92});l.birds(22,-1,.1,10,2.4,9);yield
  for(const s of seats){const m=life(b,s);m.box(0,0,1.7,.42,.46,.07,0x8d6a4c,30);m.box(0,-.22,1.7,.05,.72,.3,0x8d6a4c,30);for(const k of signs){m.box(k*.7,0,.07,.4,.06,.4,iron,56);m.box(k*.7,-.22,.06,.06,.06,.96,iron,56)}}
}
export const patanDurbar=layers({
  name:'Patan Durbar Square',ne:'पाटन दरबार क्षेत्र',at:[1585,3627],radius:90,far:500,
  ids:[326472980,328903213,328994792,120443307,326482604,326694899,329823827,120443315,
    199775523,326385650,328706342,328706352,1652064,329549874,120443289,329628727,
    328584977,327942983,327942984,4604134,44386184,120443314],
  solids,floor,draw:withStatues(lean(draw),87000),
  // The square itself is paved. The trees are in the garden beyond the eastern wall.
  trees:[[1630.7,3636.8,'camphor',.94,0],[1640,3641.6,'pipal',1.04,0],
    [1647.4,3649.8,'jacaranda',.89,0],[1632,3645.7,'ashoka',.9,0]],
  stops:[[1595,3598,'Krishna Mandir'],[1587,3620,'Patan Museum'],[1574,3679,'Chyasin Dega']]
},[[bhim(6,14),17,26,north],[char(0,12),19,26,south],[char(4,8),25,6,doors],[kr(0,0),9,7,krishnaCarving],
  [museumDoor(8,3),17,18,museumFront],[sunFront(0,2),9,24,sundariFront],[palace(8.6,27.5),9,14,mulCourt],[palace(4.7,53.7),5,14,sundariCourt],
  [hiti(0,0),8,14,spouts],[bellWest(0,2),7,22,bellMarket],[pond(0,0),4,20,pondLife],[palace(-15,-8),16,26,squareLife]])
const ledges=museumDoor,steps=out(kr,0,7.4),doorSteps=out(hari,0,0)
patanDurbar.visitors=[
  ...[-13,-11.9,-8.4,-6.6,7.4,8.5,12.2].map((u,i)=>someone(ledges,u,.42,['tea','talk','read','phone','talk','talk','tea'][i],{seat:.45,level:.08,kind:i<2?'M08':i===4?'F08':undefined})),
  ...[-5.4,-4.3,-2.9,3.4,4.5].map((u,i)=>someone(out(kr,7.14,0),u,0,['talk','phone','read','talk','tea'][i],{seat:.7,level:.02})),
  ...[-4.6,-3.4,4,5].map((u,i)=>someone(out(hari,6.45,0),u,0,['talk','tea','phone','talk'][i],{seat:.7,level:.02})),
  someone(museumDoor,.6,4.6,'photo',{turn:Math.PI}),someone(out(kr,0,0),.5,3.9,'offer',{turn:Math.PI,level:2.25}),someone(out(kr,0,0),1.4,13,'photo',{turn:Math.PI}),
  someone(sunFront,0,2.7,'offer',{turn:Math.PI}),someone(sunFront,5,2.8,'offer',{turn:Math.PI}),
  ...[-4.6,-1,4.7].map((u,i)=>someone(bellWest,u+1.2,1.35,i%2?'call':'talk')),someone(offset(hiti,4.92,0,tau/4),-1.6,2.6,'sort',{turn:Math.PI,level:.13}),someone(offset(hiti,4.92,0,tau/4),1.4,3,'talk',{turn:Math.PI,level:.13}),
  someone(goldDoor,-1,3,'offer',{turn:Math.PI}),someone(goldDoor,1.6,4.2,'photo',{turn:Math.PI}),
  ...seats.map((s,i)=>someone(s,i%2?.4:-.4,.06,['read','talk','tea'][i],{seat:.52,level:.06,kind:i===2?'M02':undefined})),
  ...['C01','C02','C03','C04'].map((kind,i)=>someone(west(-14.4,-14),-1+i*.9,1.6+i%2*.8,i%2?'photo':'talk',{kind,turn:i*1.7})),
  someone(west(-14.4,-14),4,-3.4,'call',{turn:0}),someone(west(-14.4,-14),9,-3.3,'call')]
