import {lettering} from './valley-signs.js'
import {level} from './lean.js'
import {rise} from '../terrain.js'
import {frame,craft,signs,iron,wood,brass,pi} from './ktm-craft.js'
import {rect,solids,horizontal,mix,surface,strip} from './tundikhel-ground.js'

const shell=frame(598,156.8,pi+.08),cream=0xf5e4c4,stone=0xa2afb8,red=0x9b2937,dark=0x572e26
const deck=1.66
// Six broad treads, each rising a seventh of the remaining apron height.
// Share the contact line on the sloping turf with the walker's floor.
const stair=(u,i)=>.072+(deck+rise(...shell(0,0))-rise(...shell(u,6.94))-.072)*i/7
export function stageFloor(x,z){
  if(z<147||z>163||x<585||x>611)return null
  const c=Math.cos(shell.a),s=Math.sin(shell.a),u=(x-598)*c+(z-156.8)*s,v=(z-156.8)*c-(x-598)*s
  if(Math.abs(u)>7.35||v<-.4||v>6.94)return null
  return v<=4?deck+rise(...shell(0,0))-rise(x,z):stair(u,Math.ceil((6.94-v)/.49))+rise(...shell(u,6.94))-rise(x,z)
}
solids.push(rect(shell,23.5,3.8,0,-1.9))
for(const s of signs)solids.push(rect(shell,4.48,4,9.59*s,2))
export function* theatre(b,near){
  const h=horizontal(b,shell(0,0)),{box,panel,line}=craft(h,shell)
  box(0,0,23.5,7.98,-1,deck+1,stone,54)
  box(0,-1.9,23.5,3.8,deck,2.4,cream,51)
  for(let i=0;i<7;i++)for(let j=-7;j<7;j++){
    const part=(j,n,d)=>{
      const u=j*1.05
      return [shell(u,6.94-.49*d),stair(u,n)+rise(...shell(u,6.94))-rise(...shell(0,0))]
    }
    const a=part(j,i+1,i),d=part(j+1,i+1,i)
    h.quad([part(j,i,i),part(j+1,i,i),d,a],0x7e8994,54,.5,.1)
    if(i<6)h.quad([a,d,part(j+1,i+1,i+1),part(j,i+1,i+1)],stone,54,.5,.25)
    if(j===-7||j===6){
      const k=j===6?7:-7
      h.quad([part(k,-1,i),part(k,i+1,i),part(k,i+1,i+1),part(k,-1,i+1)],stone,54)
    }
  }
  // Nested semicircular ribs and the shaded barrel between them. The old
  // rainbow is cream in the October 2026 close view.
  const n=near?30:14
  for(let k=0;k<6;k++){
    const r=7.69-k*.94,v=3.92-k*.65,t=3.96
    const arc=(i,R,V)=>[shell(R*Math.cos(i*pi/n),V),t+R*Math.sin(i*pi/n)]
    for(let i=0;i<n;i++){
      h.quad([arc(i,r,v),arc(i+1,r,v),arc(i+1,r-.94,v),arc(i,r-.94,v)],k%2?0xf7e9d1:cream,51,1,.46)
      h.quad([arc(i,r-.94,v),arc(i+1,r-.94,v),arc(i+1,r-.94,v-.65),arc(i,r-.94,v-.65)],0xc6b398,51,1,.35)
      if(!k)h.quad([arc(i,r,v),arc(i+1,r,v),arc(i+1,r,-3.8),arc(i,r,-3.8)],0xe2cdb6,54,1,3)
      if(k===5)h.quad([arc(i,r-.94,.015),arc(i+1,r-.94,.015),[shell(0,.015),t],[shell(0,.015),t]],cream,51)
      if(!k)h.quad([arc(i,r,-3.8),arc(i+1,r,-3.8),[shell(0,-3.8),t],[shell(0,-3.8),t]],cream,51)
    }
    for(const s of signs)box(s*(r-.47),v/2,.94,v,deck,t-deck,cream,51)
  }
  panel(0,.17,1.5,deck,2.25,dark,30)
  for(const s of signs){
    box(s*9.59,1.87,4.5,3.74,deck,2.66,cream,51)
    panel(s*9.54,3.76,1.66,2.17,1.67,dark,29)
    box(s*9.54,3.85,2,.34,2.06,.13,stone,54)
    for(let j=0;j<10;j++){
      const pt=(k,v)=>[shell(s*(12.18-k*.56),v),4.45+3.81*(k/10)**2]
      h.quad([pt(j,-4),pt(j+1,-4),pt(j+1,4),pt(j,4)],0xd9b392,58,.44,3)
      h.quad([pt(j,3.71),pt(j+1,3.71),[shell(s*(12.18-(j+1)*.56),3.71),4.19],[shell(s*(12.18-j*.56),3.71),4.19]],cream,51)
    }
    if(near)for(let k=-3;k<=3;k++)line(9.54*s+k*.22,3.8,2.2,9.54*s+k*.22,3.8,3.84,.04,iron)
  }
  yield
}
function flag(b,x,z,y,h){
  b.drum(x,z,y,.085,h,0xd9d6bf,56,.052,8)
  for(const [l,r] of [[0,2.35],[1.51,2.95]]){
    const f=(i,t)=>[[x+i*r,z+.15*Math.sin(8*i)],y+h-l-.1-i*1.8-(1-i)*t*2.06]
    for(let i=0;i<8;i++){
      const a=i/8,d=(i+1)/8
      for(const [lo,hi,c] of [[0,.055,0x283b75],[.055,.945,0xd21b3a],[.945,1,0x283b75]])
        b.quad([f(a,lo),f(d,lo),f(d,hi),f(a,hi)],c,50)
    }
    b.blob(x+.6,z+.14,y+h-l-1.27,.23,.23,.062,0xfff6dd,50,8)
  }
}
const main=frame(595,192.4,.077),mint=0x38b991,white=0xf8f6ec,steel=0x31393a
// Separate gabled sheet roofs either side of the centre. The inner pair
// stands on the triangular OSM ways; outer wings have full-width terraces.
const stands=[[-61,30],[-23.5,19],[23.5,19],[63,30]]
solids.push(rect(main,26,17,0,1.5))
for(const [u,w] of stands)solids.push(rect(main,w,13,u))
const podium=frame(595,211,.077)
solids.push(rect(podium,15,5),rect(main,1.5,1.5,-13.2,10.7))
function* bleachers(b,u,w,near){
  const f=frame(...main(u,0),main.a),h=horizontal(b,f(0,0)),{box,line}=craft(h,f)
  const outer=Math.abs(u)>40
  for(let j=0;j<8;j++){
    const v=5.84-j*1.59,y=.78+j*.42
    box(0,v,w,1.61,-1.7,y+1.7,outer?0x82cfad:0xe4e3d9,48)
    if(near&&(!outer||level()>0))for(let x=-w/2+2;x<w/2-1;x+=1.06){
      if((Math.floor(x+w/2)%8)===0)continue
      box(x,v,.77,.65,y,.44,steel,56)
      box(x,v-.28,.76,.09,y+.44,.46,steel,56)
    }
  }
  const n=Math.ceil(w/3.9)
  for(const s of signs){
    const a=w/2+.98
    h.quad([[f(-a,8*s),7.21],[f(a,8*s),7.21],[f(a,0),9.01],[f(-a,0),9.01]],0x62827a,57,w/2,4)
    line(-a,8*s,7.21,a,8*s,7.21,.148,steel)
    for(let k=0;k<=n;k++){
      const x=w*(k/n-.5)
      box(x,s*6.47,.125,.125,-1.2,8.79,steel,56)
      line(x,8*s,7.14,x,0,8.93,.138,steel)
      if(near)line(x,6.48*s,6.13,x,4.92*s,7.83,.089,steel)
    }
    for(let i=0;i<=8;i++)box(s*(w/2-.45),6.5-i*1.58,.071,.071,.68+i*.42,1.04,white,56)
    line(s*(w/2-.45),6.5,1.7,s*(w/2-.45),-6.14,5.06,.091,white)
  }
  yield
}
export function* pavilion(b,near){
  for(const [u,w] of stands)yield* bleachers(b,u,w,near)
  const h=horizontal(b,main(0,0)),{box,panel,line,ball}=craft(h,main)
  box(0,-3.8,26,6.8,-1.5,6.91,mint,50)
  box(0,-4.4,25.92,5.48,5.41,5.97,0xedead7,51)
  panel(0,-1.62,24.72,5.51,5.18,0x4d534f,64,14,3)
  // Dark carved torana beneath a pale lattice screen.
  panel(0,-1.55,5.64,5.45,5.73,dark,31)
  panel(0,.53,5.29,8.08,3.19,white,29,8,5)
  for(const s of signs){
    line(0,.74,10.54,s*2.53,.74,7.33,.32,dark,27)
    if(near)for(let j=0;j<11;j++){
      const u=(j+.5)*.22
      ball(s*u,.79,10.34-1.27*u,.22,.37,.11,wood,27,6)
      line(s*u,.91,10.47-1.27*u,s*(u+.06),.91,10.82-1.27*u,.059,brass)
    }
    for(const x of [2.78,10.64]){
      box(s*x,.48,.71,.73,5.34,6.19,mint,50)
      box(s*x,.48,1.38,1.42,10.68,.69,mint,50,1.42)
      box(s*x,.48,.91,.94,5.4,.41,white,52)
    }
    panel(s*6.66,.6,6.98,10.07,.83,dark,27,13)
    for(let i=0;i<7;i++){
      const y=5.44-.72*i
      box(s*8.02,.32+i*1.33,10.16,1.34,-1.5,y+1.5,white,52)
      if(near)for(let k=0;k<5;k++)box(s*(3.58+k*1.96),.62+i*1.33,.09,.64,y,.041,stone,54)
    }
    for(let i=0;i<=15;i++){
      const z=.34+i*.62
      box(s*2.73,z,.11,.11,5.21-.312*i,1.43,white,51)
      if(near&&i<15)line(s*2.73,z,5.44-.312*i,s*2.73,z+.62,6.09-.312*i,.086,white)
    }
    line(s*2.73,.34,6.61,s*2.73,9.64,1.93,.185,white)
  }
  for(let i=0;i<16;i++){
    const y=5.43-.312*i
    box(0,.26+i*.62,5.42,.63,-1.5,y+1.5,white,54)
  }
  // Cantilever and stepped ochre fascia, just slightly higher in the centre.
  box(0,-1.36,32,14,11.36,.44,0xd0994d,50)
  box(0,-1.36,32.4,14.33,11.81,.17,white,54)
  box(0,-1.12,8.45,14.91,11.4,.78,0xe7b867,50)
  panel(0,6.38,4.45,11.47,.59,white,52)
  if(near)lettering(h,main,'सैनिक मञ्च',0,6.411,11.765,3.06,.46,0x8c3429)
  if(near)for(let i=-61;i<=61;i++)box(i*.254,5.69,.044,.075,11.38,.42,brass,56)
  // A standing bronze at the foot of the review steps.
  const c=0x393e39
  box(-13.2,10.7,1.51,1.51,-1,2.56,0xded4c2,53)
  for(const s of signs){
    line(-13.2+s*.17,10.7,1.56,-13.2+s*.12,10.7,2.68,.217,c)
    line(-13.2+s*.29,10.7,3.24,-13.2+s*.4,10.83,2.57,.16,c)
  }
  box(-13.2,10.7,.66,.45,2.43,.96,c,56)
  ball(-13.2,10.7,3.57,.22,.28,.21,c,56)
  box(-13.2,10.7,.47,.46,3.78,.13,c,56)
  yield
  const p=horizontal(b,podium(0,0)),d=craft(p,podium)
  d.box(0,0,15,5,-.8,2.22,0xd7ccb9,53)
  d.box(0,0,15.3,5.29,1.42,.11,white,54)
  d.panel(0,2.54,1.87,.37,.96,0x923634,28)
  for(const s of signs){
    flag(p,...podium(6.84*s,0),1.52,9)
    for(let i=0;i<7;i++)d.box(s*(7.82+i*.59),0,.61,4.8,-.84,2.22-.156*i,white,54)
  }
  strip(b,[509,201],[705,216],4.9,.064,0xc7beb0,47)
}

// Purano Bus Park. Retain the mapped nine-storey curved slab and podium
// outlines, with open bays and projecting reinforcement at the unfinished top.
const shellPlan=[[839,215],[834,209],[828,205],[821,200],[815,197],[809,194],[801,193],[783,210],[785,217],[786,223],[790,231],[793,236],[795,238],[801,246],[807,251],[814,256],[821,259],[824,260],[827,262],[836,264],[852,253],[852,248],[851,241],[848,231],[844,223]]
const base=[[761,235],[793,236],[795,238],[801,246],[807,251],[814,256],[821,259],[824,260],[823,272],[760,271]]
solids.push(shellPlan,base)
export function* tower(b,near){
  const h=horizontal(b,[817,228])
  for(const [ps,n] of [[base,3],[shellPlan,9]]){
    const points=ps.flatMap((p,i)=>{
      const q=ps[(i+1)%ps.length],count=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/8)
      return Array.from({length:count},(_,k)=>mix(p,q,k/count))
    })
    for(const [i,p] of points.entries()){
      const q=points[(i+1)%points.length]
      h.box(...p,.83,.83,-3,n*3.55+3,0xb3aaa0,0,49,48)
      if(near)for(const s of signs)h.drum(p[0]+s*.26,p[1],n*3.55,.043,1.68,0x835c48,56,.04,4)
      for(let j=0;j<n;j++){
        h.wall(p,q,j*3.55+3.1,j*3.55+3.55,0xc9bab0,49,2,.18)
        if(near||j<6)h.wall(mix(p,[817,228],.084),mix(q,[817,228],.084),j*3.55,j*3.55+3.1,j<4?0x4b4f55:0x353a40,49,3,1)
      }
    }
    for(let j=near?1:n;j<=n;j++)surface(h,ps,j*3.55,0xb6b2ac,48)
    yield
  }
}
