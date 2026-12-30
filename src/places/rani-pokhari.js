import {body as waterBody} from '../water-body.js'
import {limewash,rich,visitor} from './civic.js'
import {statue as carve,withStatues} from '../statues.js'
// Local frames follow the individual OSM shore segments and building axes.
const pi=Math.PI, white=0xdad5ca, trim=0xc2bbae, dark=0x292b31, gold=0xe8b040, brick=0xf2ddcf
function frame(x,z,a){
  const c=Math.cos(a),s=Math.sin(a)
  return {a,p:(u,v)=>[x+c*u-s*v,z+s*u+c*v],local:(X,Z)=>[c*(X-x)+s*(Z-z),c*(Z-z)-s*(X-x)]}
}
const rect=({p},w,d,u=0,v=0)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>p(u+i*w/2,v+j*d/2))
const bridge=frame(543.275,-202.05,.01973), shrine=frame(624.11,-199.8,.0278)
const corners=[[543.55,-264.75],[709.41,-260.54],[701.71,-135.68],[540.16,-140.15]]
// Keep the south railing on the water side of lanes 2987–2992.
const banks=corners.map(([x,z],i)=>{
  const [X,Z]=corners[(i+1)%4],l=Math.hypot(X-x,Z-z)
  return {...frame(x,z,Math.atan2(Z-z,X-x)),l,gate:i===3?62:i===2?l*.61:l/2,strip:[7,9,2.55,6][i]}
})
const schools=[
  {...frame(490.135,-197.765,-1.508),w:89,d:15.62,n:23,levels:4},
  {...frame(742.6,-218.4,1.72),w:36,d:10,n:9,levels:2}
]
const tower=frame(771.1,-167.15,.264),statue=frame(629,-130.2,.027)
const chapels=banks.map(b=>frame(...b.p(1,1),b.a))
// The west door of the shrine stands open, as on the day of Bhai Tika: the causeway and its path
// (OSM 871, 2099) lead into the chamber. One outline for the walls drawn and the walls felt.
const room={door:1.68,sill:-3.45,side:2.55,back:.15,floor:2.76,lintel:6.12,ceiling:6.4}
const sanctum=[[-4,-4],[4,-4],[4,4],[-4,4],[-4,room.door],[room.sill,room.door],[room.sill,room.side],[room.back,room.side],
  [room.back,-room.side],[room.sill,-room.side],[room.sill,-room.door],[-4,-room.door]]
const solids=[sanctum.map(q=>shrine.p(...q)),rect(statue,3.1,4.3),
  ...chapels.map(f=>rect(f,3.6,3.6)),...schools.map(f=>rect(f,f.w,f.d))]
for(let i=0;i<4;i++){
  const b=banks[i],prev=banks[(i+3)%4],a=prev.p(prev.l,-prev.strip),c=b.p(0,-b.strip)
  solids.push(rect(frame((a[0]+c[0])/2,(a[1]+c[1])/2,Math.atan2(c[1]-a[1],c[0]-a[0])),Math.hypot(c[0]-a[0],c[1]-a[1]),.22))
}
for(const s of [-1,1])solids.push(Object.assign(rect(bridge,72,.32,36,s*1.68),{rail:true}))
for(const b of banks)for(const [a,c] of [[0,b.gate-2.6],[b.gate+2.6,b.l]])
  solids.push(rect(b,c-a,.21,(a+c)/2,-b.strip))
function floor(x,z){
  if(x>614&&x<635&&z>-210&&z<-189){
    const [u,v]=shrine.local(x,z),r=Math.max(Math.abs(u),Math.abs(v))
    if(r<=9.05)return 2+.19*Math.max(0,Math.min(4,Math.ceil((5.9-r)/.42)))
  }
  if(x>538&&x<616&&z>-205&&z<-198){
    const [u,v]=bridge.local(x,z)
    if(Math.abs(v)<=1.87&&u>=-4.2&&u<72.4)return Math.min(2,.2*(1+Math.floor((u+4.2)/.42)))
  }
  for(const b of banks){
    const [u,v]=b.local(x,z)
    if(u>=0&&u<=b.l&&v>=-1.6&&v<.8)return .2*(1+Math.floor((v+1.6)/.6))
  }
  return null
}
const trees=[]
for(const {p,l,gate,strip} of banks){
  for(let u=7,i=0;u<l-4;u+=12+2*Math.sin(++i)){
    if(Math.abs(u-gate)<6)continue
    trees.push([...p(u,1-strip),['ashoka','bottlebrush','camphor'][i%3],.94+.13*Math.sin(u),.073])
    if(strip>5)trees.push([...p(u+2.5,1.4-strip),'shrub',1+.16*Math.cos(u),.073])
  }
}
for(const s of [-1,1]){
  trees.push([...tower.p(7,s*8.6),'silkoak',s===1?.86:1.01,.081])
  for(let i=0;i<5;i++)trees.push([...tower.p(i*1.5-6,s*8),'rose',1+.14*Math.cos(i),.081])
}
const metres=id=>id===59?1.6:id===56?1:id>=48&&id<=51?3:2
function* draw(B,detail){
  limewash(B,white,0xece7dc)
  // Continue the water across the bridge notch and under the arch openings.
  B.body=waterBody('tank')
  B.flat(corners,.099,0xc2e0ef,44)
  function box(f,u,v,w,d,y,h,c,id=50,top=id,k=1){
    const foot=rect(f,w,d,u,v),cap=k===1?foot:rect(f,w*k,d*k,u,v),m=metres(id)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      B.wall(foot[i],foot[j],y,y+h,c,id,(i%2?d:w)/m,h/m,cap[i],cap[j])
    }
    B.flat(cap,y+h,c,top,undefined,metres(top))
  }
  const panel=({p},u,v,w,y,h,c,id=50,n=id<44?1:w/metres(id),m=id<44?1:h/metres(id))=>B.wall(p(u-w/2,v),p(u+w/2,v),y,y+h,c,id,n,m)
  const sides=(f,fn)=>{for(let i=0;i<4;i++)fn(frame(...f.p(0,0),f.a+i*pi/2))}
  // Annular bands in a vertical plane.
  function arc({p},x,z,y,r,R,c,end=pi,n=12,aspect=1){
    const pt=(i,k)=>[p(x+k*Math.cos(end*i/n),z),y+aspect*k*Math.sin(end*i/n)]
    for(let i=0;i<n;i++)B.quad([pt(i,r),pt(i,R),pt(i+1,R),pt(i+1,r)],c,c===gold?56:50,R*end/n/3,R/3)
  }
  for(const f of banks){
    yield
    const {l,strip,gate,p}=f
    B.flat([p(0,-strip),p(l,-strip),p(l,0),p(0,0)],.073,0xc4e2b0,45,undefined,2.5)
    B.flat([p(0,-3.5),p(l,-3.5),p(l,-1.55),p(0,-1.55)],.1,brick,60,undefined,2)
    for(let i=0;i<4;i++){
      const v=-1.6+.6*i
      box(f,l/2,v+.3,l,.6,0,.2*(i+1),trim,53,53)
      panel(f,l/2,v+.625,l,0,.2*(i+1)-.055,brick,59,l/2,.4)
    }
    const prev=banks[(banks.indexOf(f)+3)%4]
    const start=prev.p(prev.l,-prev.strip),end=p(0,-strip)
    B.beam(start,end,.38,.38,.32,trim,53)
    B.beam(start,end,1.62,1.62,.07,dark)
    if(detail)for(let i=0;i<36;i++){
      const point=t=>start.map((v,j)=>v+(end[j]-v)*t/36)
      B.wall(point(i),point(i+.2),.38,1.62,dark)
    }
    for(const [a,b] of [[0,gate-2.6],[gate+2.6,l]]){
      const m=(a+b)/2,d=b-a
      box(f,m,-strip,d,.32,0,.38,trim,53)
      for(const y of [.49,1.55])box(f,m,-strip,d,.07,y,.07,dark,40)
      if(!detail)continue
      const n=Math.ceil(d/3)
      for(let i=0;i<=n;i++){
        const u=a+d*i/n
        box(f,u,-strip,.12,.12,.38,1.42,dark)
        if(rich){
          B.drum(...p(u,-strip),1.8,.104,.19,dark,56,0,6)
          panel(f,u,-strip-.072,.14,1.56,.09,gold,56)
        }
        if(i<n)for(let j=1;j<11;j++)panel(f,u+j*d/n/11,-strip,.041,.4,1.29,dark)
      }
    }
    for(const s of [-1,1]){
      const u=gate+s*2.66
      box(f,u,-strip,.7,.7,0,2.25,brick,59)
      box(f,u,-strip,.88,.88,2.25,.2,white)
      B.drum(...p(u,-strip),2.45,.23,.45,gold,56,.03,6)
    }
    for(let u=8;u<l-3;u+=detail?13:39){
      if(Math.abs(u-gate)<6)continue
      if(detail){
        const q=p(u,-1.96)
        B.drum(...q,0,.12,3.45,dark,40,.066,6)
        B.drum(...q,3.45,.19,.57,0xffe3a4,50,.31,6)
        B.drum(...q,4.02,.4,.34,dark,56,.03,10)
      }
    }
  }
  for(const f of chapels){
    box(f,0,0,3.6,3.6,0,1.22,brick,59,53)
    box(f,0,0,2.6,2.6,1.22,2.45,white)
    sides(f,g=>panel(g,0,1.33,1.25,1.22,2,dark,31))
    box(f,0,0,3.4,3.4,3.67,1.44,brick,58,58,.18)
    B.drum(...f.p(0,0),5.11,.34,1,gold,56,.025,detail?14:6)
  }
  for(let i=0;i<10;i++)box(bridge,-3.99+i*.42,0,.42,3.68,0,.2*(i+1),white,53,54)
  box(bridge,36,0,72,3.68,1.52,.48,white,53,54)
  for(let i=0;i<=16;i++)box(bridge,i*4.5,0,1,3.67,0,1.52,brick,59)
  for(const s of [-1,1]){
    yield
    if(detail&&rich)for(let i=0;i<=16;i++){
      const x=i*4.5
      box(bridge,x,s*1.68,.46,.47,2,1.16,brick,59)
      box(bridge,x,s*1.68,.59,.58,3.16,.13,white,53)
      box(bridge,x,s*1.68,.44,.44,3.29,.084,trim,54)
      if(i%4===0)B.lathe(...bridge.p(x,s*1.68),[[.16,3.37],[.1,3.59],[.17,3.71],[0,3.96]],white,52,10)
    }
    box(bridge,36,s*1.68,72,.32,2,.96,brick,59)
    panel(bridge,36,s*1.49,72,2,.96,brick,59,45,.6)
    panel(bridge,36,s*1.87,72,2,.96,brick,59,45,.6)
    box(bridge,36,s*1.68,72,.43,2.96,.1,trim,54)
    if(detail)for(let i=0;i<60;i++)box(bridge,i*1.2+.6,s*1.68,1.174,.45,3.06,.063,i%3?white:trim,53,54)
    if(!detail)continue
    for(let i=0;i<16;i++){
      const u=2.25+4.5*i
      arc(bridge,u,s*1.86,.32,1.58,1.76,white,pi,12,1.2/1.75)
      for(let j=0;j<12;j++){
        const edge=k=>[bridge.p(u+1.75*Math.cos(pi*k/12),s*1.835),.32+1.2*Math.sin(pi*k/12)]
        const a=edge(j),b=edge(j+1)
        B.quad([a,b,[b[0],1.53],[a[0],1.53]],brick,59,.26,.66,j*.26,0)
        if(s===1)B.quad([a,b,[bridge.p(u+1.75*Math.cos(pi*(j+1)/12),-1.835),b[1]],[bridge.p(u+1.75*Math.cos(pi*j/12),-1.835),a[1]]],trim,53)
      }
    }
  }
  yield
  box(shrine,0,0,18.1,18.1,0,2,white,53,54)
  for(let i=0;i<4;i++){
    const w=11.8-i*.84
    box(shrine,0,0,w,w,2+i*.19,.19,white,53,54)
  }
  for(const i of [-1,1])for(const j of [-1,1]){
    const u=i*7.7,v=j*7.7
    box(shrine,u,v,1.65,1.65,2,1.62,white)
    box(shrine,u,v,1.9,1.9,3.62,.32,trim)
    B.lathe(...shrine.p(u,v),[[.87,3.94],[.81,4.18],[.53,4.39],[.24,4.88]],white,50,detail?20:6,3)
    B.drum(...shrine.p(u,v),4.88,.25,.66,gold,56,0,detail?14:8)
  }
  // Brick outside, limewash within; over the door and the chamber the wall is whole again.
  const wide=(a,c)=>Math.hypot(a[0]-c[0],a[1]-c[1])
  sanctum.forEach((a,i)=>{
    const c=sanctum[(i+1)%12],inner=i>3&&i<11
    B.wall(shrine.p(...a),shrine.p(...c),2.76,inner?room.ceiling:7,inner?0xe9dcc3:brick,inner?50:59,wide(a,c)/(inner?3:1.6),(inner?3.64:4.24)/(inner?3:1.6))
  })
  {
    const at=(u,v)=>shrine.p(u,v),{door,sill,side,back,floor,lintel,ceiling}=room
    B.wall(at(-4,door),at(-4,-door),lintel,7,brick,59,2.1,.55)
    B.wall(at(sill,door),at(sill,-door),lintel,ceiling,0xe9dcc3,50,1.1,.1)
    B.flat([at(-4,-door),at(sill,-door),at(sill,door),at(-4,door)],lintel,0x795844,30)
    B.flat([at(sill,-side),at(back,-side),at(back,side),at(sill,side)],ceiling,0xd9c9a8,50,undefined,3)
    B.flat([at(-4,-door),at(sill,-door),at(sill,door),at(-4,door)],floor+.025,trim,54,undefined,2)
    B.flat([at(sill,-side),at(back,-side),at(back,side),at(sill,side)],floor+.025,0xd8b49c,54,undefined,2)
    // The altar fills the back wall: its front is the wall of the chamber.
    if(detail){
      const west=frame(...shrine.p(back,0),shrine.a+pi/2)
      box(west,0,.07,3.6,.16,floor,.95,0xb9573f,59,53)
      box(west,0,.1,3.8,.24,floor+.95,.09,white,52)
      for(const s of [-1,1])box(west,s*1.5,.07,.24,.14,floor+1.04,1.9,gold,27)
      box(west,0,.07,3.4,.16,floor+2.94,.3,gold,28)
      B.wall(west.p(-1.38,.03),west.p(1.38,.03),floor+1.04,floor+2.94,0x8f2f28,50,.9,.6)
      // Balgopaleshwar: the linga of the shrine under its gilded canopy.
      box(west,0,.12,1.1,.3,floor+1.04,.14,0x5d5852,53)
      B.lathe(...west.p(0,.2),[[.3,floor+1.18],[.33,floor+1.26],[.2,floor+1.32],[.19,floor+1.32],[.19,floor+1.72],[.14,floor+1.86],[0,floor+1.92]],0x4c4843,53,18,1)
      B.lathe(...west.p(0,.2),[[.2,floor+1.38],[.215,floor+1.41],[.2,floor+1.44]],gold,56,18,1)
      B.lathe(...west.p(0,.2),[[.34,floor+2.36],[.3,floor+2.46],[.1,floor+2.6],[0,floor+2.78]],gold,56,14,1)
      for(const s of [-1,1]){
        B.drum(...west.p(s*.95,.13),floor+1.04,.06,.2,gold,56,.04,8)
        B.drum(...west.p(s*.95,.13),floor+1.24,.03,.07,0xffd89a,89,.01,6)
      }
      B.drum(...at((sill+back)/2,0),ceiling-.62,.012,.62,dark,56,.012,5)
      B.drum(...at((sill+back)/2,0),ceiling-.86,.16,.24,0xffe3a4,89,.12,10)
      // The two leaves stand folded back against the front wall.
      for(const s of [-1,1])B.wall(at(sill+.04,s*(door+.04)),at(sill+.04,s*(side-.02)),floor+.03,lintel-.1,0x9b7760,31,.5,1)
    }
  }
  sides(shrine,f=>{
    const west=Math.abs(f.a-shrine.a-pi/2)<.01
    if(detail){
      for(const y of [6.48,6.87])box(f,0,5.19,10.56,.22,y,.13,y<6.6?0x704735:white,y<6.6?30:51)
      for(const u of [-2.92,2.92]){
        panel(f,u,4.07,1.03,3.92,1.6,0x9b7760,29)
        box(f,u,4.13,1.26,.24,3.8,.16,0x795844,30)
        box(f,u,4.13,1.26,.24,5.48,.19,white,28)
      }
    }
    panel(f,0,9.08,18.1,0,1.82,brick,59,9)
    if(detail)for(let i=0;i<4;i++)box(f,0,9.37-.08*i,18.72-.16*i,.64,i*.24,.22,trim,53)
    box(f,0,8.86,17.65,.35,1.81,.19,trim,53)
    if(west){
      // Wooden frame around the opening.
      for(const s of [-1,1])box(f,s*(room.door+.09),4.04,.18,.12,2.76,room.lintel-2.76,0x795844,30)
    }else panel(f,0,4.06,3.4,2.76,3.56,white,31)
    panel(f,0,4.09,3.92,6.12,.51,white,28,3)
    if(detail)for(const u of [-3.7,-1.88,1.88,3.7]){
      box(f,u,4.23,.29,.39,2.76,3.97,white,27)
      B.beam(f.p(u,4.28),f.p(u,5.07),5.25,6.7,.18,0x925437,30)
      box(f,u,4.23,.55,.55,6.52,.31,gold,28)
    }
    box(f,0,3.95,2.94,1.65,7,2.27,brick,59)
    if(detail){
      box(f,0,4,3.56,2.13,9.19,.15,white)
      box(f,0,4,2.54,1.62,9.74,.12,trim)
      panel(f,0,4.83,2.36,7.1,.24,gold,28)
      for(let i=0;i<3;i++)B.drum(...f.p(0,3.57-.24*i),12.25+i*.91,.12,.22,dark,40,.1,6)
    }
    panel(f,0,4.81,1.14,7.47,1.38,white,31)
    box(f,0,3.95,3.38,2,9.27,1.78,white,50,50,.13)
    B.drum(...f.p(0,3.95),11.05,.23,.61,gold,56,0,detail?14:8)
  })
  box(shrine,0,0,10.5,10.5,6.69,.31,white)
  box(shrine,0,0,9.32,9.32,7,1.1,white,50,50,.88)
  // Eight projecting ribs follow the curved white granthakut.
  const tiers=[[7,4.28],[9,4.07],[11.7,3.61],[14.1,3.01],[15.95,2.27],[16.72,1.82]]
  B.lathe(...shrine.p(0,0),tiers.map(([y,r])=>[r,y]),0xece7dc,50,detail?48:12,3)
  for(let i=1;i<tiers.length;i++){
    const [y,r]=tiers[i-1],[Y,R]=tiers[i]

    if(detail)for(let j=0;j<8;j++){
      const f=frame(...shrine.p(0,0),shrine.a+pi*(j+.5)/4)
      B.beam(f.p(0,r+.12),f.p(0,R+.12),y,Y,.33,trim,50)
    }
  }
  let y=16.72
  for(const [r,h,R,c] of [[2,.54,1.8,gold],[1.85,.24,1.85,brick],[1.76,1.24,1.07,white],[1.19,.36,1.13,gold],[.94,.68,.43,gold],[.41,1.06,0,gold]]){
    B.lathe(...shrine.p(0,0),[[r,y],[R,y+h],[R,y+h],[0,y+h]],c,c===gold?56:50,detail?32:10,c===gold?1:3)
    y+=h
  }
  yield
  // College grounds. Ghantaghar now has its own place module.
  B.flat(rect(tower,20,23),.081,0xc4e2b0,45,undefined,2.5)
  B.flat(rect(tower,20,3.6),.106,brick,60,undefined,2)
  for(const s of [-1,1])B.flat(rect(tower,3.6,9.7,0,s*6.65),.106,brick,60,undefined,2)
  for(const f of schools){
    yield
    const {w,d,n,levels}=f,h=levels*4.3,v=d/2
    box(f,0,0,w,d,0,h,white,51)
    box(f,0,0,w+.9,d+.9,h,.48,trim)
    box(f,0,0,w+.6,d+.6,h+.48,1.6,0x786359,58,58,.72)
    for(let i=0;i<levels;i++){
      yield
      const y=4.3*i
      box(f,0,0,w+.4,d+.52,y,.32,trim)
      for(const side of [-1,1])for(let j=0;j<n;j+=detail?1:2){
        const u=(j-(n-1)/2)*w/n
        panel(f,u,side*(v+.04),1.78,y+.68,2.68,dark)
        if(!detail||side<0)continue
        panel(f,u,v+.07,1.55,y+.8,2.43,0x909799,64,2,2)
        panel(f,u,v+.1,.09,y+.8,2.43,dark)
        panel(f,u,v+.1,1.57,y+2.48,.1,dark)
        box(f,u,v+.18,2.03,.39,y+.53,.16,trim,51)
        for(const side of [-1,1])box(f,u+.95*side,v+.1,.14,.23,y+.68,2.68,white,50)
        if(i<2){
          arc(f,u,v+.13,y+2.66,0,.89,dark)
          arc(f,u,v+.16,y+2.66,0,.76,0x46505a)
          panel(f,u,v+.2,1.59,y+2.66,.09,dark)
          panel(f,u,v+.2,.09,y+2.65,.77,dark)
          arc(f,u,v+.15,y+2.38,1.31,1.67,trim)
          box(f,u,v+.2,.34,.23,y+3.73,.48,gold)
          box(f,u-w/n/2,v+.1,.54,.52,y+.32,2.05,white)
          box(f,u-w/n/2,v+.11,.84,.65,y+2.27,.26,trim)
        }else box(f,u,v+.15,2.18,.3,y+3.36,.21,trim)
      }
    }
    yield
    for(const u of [-6,-2,2,6]){
      B.drum(...f.p(u,v+3),0,.43,4.4,white,51,.34,detail?20:10)
      if(detail)B.lathe(...f.p(u,v+3),[[.57,0],[.57,.37],[.5,.45],[.44,.55],[.44,.63]],trim,51,16,3)
      box(f,u,v+3,1,1,3.99,.42,gold)
    }
    if(detail){
      for(const u of [-6,-2,2,6]){
        box(f,u,v+3,1.21,1.21,4.27,.13,trim,51)
        box(f,u,v+3,.98,.98,3.86,.13,white,50)
      }
      box(f,0,v+2,14.5,4.28,4.86,.2,trim,51)
      for(const y of [4.32,h-.16])box(f,0,0,w+.82,d+.83,y,.16,white,50)
    }
    box(f,0,v+1.92,14,4.1,4.4,.62,white)
    B.wall(f.p(-6,v+4),f.p(6,v+4),5.02,8.21,white,50,1,1,f.p(-.01,v+4),f.p(.01,v+4))
    for(const s of [-1,1])B.beam(f.p(6*s,v+4.1),f.p(0,v+4.1),5.22,8.42,.31,trim,50)
    panel(f,0,v+4.04,5,5.38,.69,0x902d24)
    if(detail){
      panel(f,0,v+4.08,4.75,5.55,.31,white,28,7)
      for(const u of [-4,0,4])panel(f,u,v+.29,2.6,.1,3.62,white,31)
    }
  }
  // Stone royal elephant facing the island.
  const stone=0x68615b
  box(statue,0,0,3.1,4.3,0,1.54,brick,59,53)
  box(statue,0,0,3.45,4.61,1.54,.24,white,53,54)
  yield
  carve(B,'rider',statue.p(0,0),1.78,statue.a+Math.PI,1.82,stone,53,detail?0:2)
}
export const raniPokhari={
  name:'Rani Pokhari',ne:'रानी पोखरी',at:[624,-200],radius:166,far:600,
  ids:[1413199978,112448570,300634292,221690464],trees,solids,floor,
  vaults:[{poly:[[-4,-room.door],[room.sill,-room.door],[room.sill,-room.side],[room.back,-room.side],[room.back,room.side],[room.sill,room.side],[room.sill,room.door],[-4,room.door]].map(q=>shrine.p(...q)),low:room.lintel}],
  visitors:[visitor(bridge.p(11,.92),1.5,'photo'),visitor(bridge.p(62,-.8),2.2,'listen')],
  stops:[[533,-202.25,'West gate'],[614,-132,'South bank'],[761,-168,'Ghantaghar']],draw:withStatues(draw)
}
