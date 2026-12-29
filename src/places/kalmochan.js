import {civic,limewash,rich,visitor} from './civic.js'
// Jang Hiranya Hem Narayan, the white temple in the Kal Mochan ghat court.
// The actual worship area is 179199446. House 300635905 is the mandir.
// The four sattal outlines enclose it. +z in this frame looks west, towards the Garuda.
import {precinct} from './golden-temple.js'
import {statue,withStatues} from '../statues.js'
import {terraces,greatBell} from './tripureshwar.js'
const pi=Math.PI,site=precinct(682.29,1625.045,pi/2+.047)
const {p,frame,block,solids,floor}=site
const ivory=0xf2eadc,lime=0xeee6d8,shadow=0xb3ab9b,stone=0xa19a8b,bronze=0x906b41,gold=0xd8ab57,iron=0x625449
terraces(site,19.92,19.4,3,0,53,stone)
block(0,0,13.72,13.1)
block(-4.05,8.02,2.48,.5)
block(0,14.3,1.72,1.72)
// Two larger shrines stand on the west side of the court, as in the photographs.
const shrines=[[-13,-13,1],[-13,13,1.22],[13,12,1.22],[13,-11,1],[-18,-3,.86]],pillar=[-6.6,18.6]
for(const [u,v,k] of shrines)block(u,v,3.38*k,3.38*k)
block(...pillar,1.1,1.1)

// Inner eaves of the five ranges, clockwise from the north. The two west
// runs share a bent footprint. Keep the road-facing opening unbuilt.
const wings=[
  [[657.72,1608.26],[693.01,1587.85],[690.67,1583.86],[655.39,1604.26]],
  [[717.7,1617.99],[694.3,1656.88],[698.96,1657.26],[721.31,1620.14]],
  [[699.19,1657.28],[664.24,1654.43],[663.59,1662.32],[694.28,1664.82]],
  [[668.4,1654.77],[657.43,1642.76],[649.76,1644.76],[663.59,1662.32]],
  [[657.43,1642.76],[657.72,1608.26],[655.39,1604.26],[650.01,1606.91],[649.76,1644.76]]
]
solids.push(...wings,[[673.73,1647.26],[683.64,1647.83],[683.33,1653.19],[673.42,1652.62]])
// Pointed cusps stand proud of the limewash. The top two dressings of each
// bay turn through shallow scallops rather than forming a semicircular arch.
function cusp(b,f,u,z,y,w,h,t,col){
  for(const sign of [-1,1]){
    let a=f(u+sign*w,z),v=y
    for(const [x,k] of [[.96,.28],[.82,.45],[.76,.43],[.68,.62],[.53,.71],[.47,.68],[.36,.83],[.21,.86],[0,1]]){
      const q=f(u+x*w*sign,z)
      b.beam(a,q,v,y+k*h,t,col,51)
      a=q;v=y+k*h
    }
  }
}
function* draw(b,d){
  limewash(b,ivory,lime,shadow)
  const {masonry,box}=site.tools(b,d)
  const court=[[657.72,1608.26],[693.01,1587.85],[717.7,1617.99],[694.3,1656.88],[668.4,1654.77],[657.43,1642.76]]
  for(let i=0;i<court.length;i++)b.flat([p(0,0),court[i],court[(i+1)%court.length]],.072,i%2?0xe2d7c2:0xded4bf,54,[0,1,2],2)
  for(let i=0;i<3;i++){
    const w=20-i*2.1,y=(i+1)*.66
    masonry(0,0,w,w-.52,y-.17,.15,0xc7bbaa,54)
    if(d)masonry(0,0,w-.05,w-.57,y-.3,.104,0x89866a,53)
  }
  for(const sign of [-1,1])b.beam(p(sign*1.3,10.76),p(sign*1.3,7.42),.32,2.21,.2,0xb4aaa0,53)
  greatBell(b,frame(-4.05,8.02),1.32,d)
  masonry(0,0,13.72,13.1,1.98,7.76,lime,51)
  masonry(0,0,8.91,8.91,9.72,4.31,ivory,51)
  for(const [w,y,h,col,id] of [[14.34,2,.23,shadow,53],[14.14,2.23,.16,ivory,51],[13.96,2.4,.13,shadow,51],[13.91,4.85,.13,ivory,51],[14.03,8.62,.12,ivory,51],[14.32,8.77,.25,0xb87860,28],[14.64,9.03,.26,lime,51],[15.11,9.31,.17,ivory,51],[15.51,9.5,.24,0xe7e1d6,51],[9.12,13.18,.21,shadow,51],[9.54,13.4,.19,lime,51],[9.94,13.6,.23,ivory,51],[10.26,13.84,.24,0xd9d2c4,51]]){
    masonry(0,0,w,w-(y<10?.62:0),y,h,col,id)
  }
  yield
  for(let j=0;j<4;j++){
    const f=frame(0,0,pi*j/2),z=j%2?6.86:6.55
    box(f,0,z+.03,2.3,.21,2.04,3.69,0x674935,31)
    box(f,0,z+.055,1.2,.15,6.24,1.93,iron,29)
    for(const side of [-1,1]){
      const x=side*4.14
      for(const y of [2.96,6.54])box(f,x,z+.04,1.24,.13,y,y>4?1.18:1.49,iron,29)
      if(!d)continue
      for(const u of [2.1,6.01]){
        box(f,u*side,z+.05,.91,.23,2.56,3.65,ivory,51)
        box(f,u*side,z+.13,1.11,.32,6.04,.17,ivory,51)
        box(f,u*side,z+.12,1.23,.41,6.26,.12,ivory,51)
      }
      // Circular stucco reveals around the square upper jalis.
      const ring=a=>[f(x+1.06*Math.cos(a),z+.225),7.16+1.06*Math.sin(a)]
      for(let i=0;i<28;i++){
        const [a,h]=ring(i*pi/14),[q,v]=ring((i+1)*pi/14)
        b.beam(a,q,h,v,.14,ivory,51)
      }
      for(const y of [2.96,6.54]){
        box(f,x,z+.15,1.57,.37,y-.14,.13,shadow,51)
        for(let n=-2;n<=2;n++)box(f,x+n*.222,z+.131,.034,.047,y,y>4?1.18:1.49,0x52463e,56)
      }
      box(f,side*1.19,z+.17,.21,.36,2,3.86,shadow,51)
      box(f,side*1.03,z+.245,.139,.21,2.04,3.69,iron,27)
      box(f,side*.46,z+.159,.81,.1,2.03,3.52,0x93806b,30)
      box(f,side*.102,z+.24,.08,.073,3.55,.31,gold,56)
      cusp(b,f,side*2.75,4.64,11.64,1.05,1.12,.15,ivory)
      for(const s of [-1,1])box(f,side*2.75+s*1.05,4.52,.086,.14,9.8,1.84,ivory,51)
    }
    if(d)for(const k of [-1,1]){
      const q=f(k*1.48,z+.33)
      b.lathe(...q,[[.12,1.98],[.17,2.07],[.08,2.19],[.046,2.54],[.15,2.63],[.19,2.69],[0,2.69]],bronze,56,24)
      b.drum(...q,2.69,.045,.12,0xffb548,89,0,8)
    }
    // Projecting central jharokha under a little white cupola.
    box(f,0,4.52,1.79,.22,9.74,2.23,iron,31)
    box(f,0,5.03,2,1.37,11.89,.2,ivory,51)
    if(d){
      cusp(b,f,0,z+.33,5.69,1.31,.79,.21,ivory)
      cusp(b,f,0,z+.41,5.57,1.13,.71,.12,shadow)
      box(f,0,z+.19,2.15,.41,5.56,.18,woodTint,27)
      box(f,0,4.57,7.81,.27,12.88,.14,ivory,51)
      box(f,0,5.02,1.83,1.09,9.75,.43,shadow,51)
      for(const s of [-1,1])box(f,s*.78,5.5,.14,.16,10.1,1.82,iron,27)
      for(let i=-2;i<=2;i++)box(f,.3*i,5.51,.29,.18,10.17,.6,ivory,51,51,.06)
    }
    b.lathe(...f(0,5.02),[[.63,12.09],[.73,12.26],[.7,12.49],[.46,12.78],[.11,12.99],[0,13.51]],lime,51,d?24:8)
    yield
  }
  b.drum(...p(0,0),14.04,3.56,.46,0x9d4939,28,3.7,d?48:16)
  const dome=[[3.42,14.9],[3.8,15.5],[4.02,16.35],[4.02,17.2],[3.8,18.05],[3.3,18.95],[2.55,19.7],[1.75,20.2],[1,20.5],[0,20.62]]
  b.drum(...p(0,0),14.48,3.62,.44,0xb03a30,42,3.5,d?48:16)
  b.lathe(...p(0,0),dome,0xc9ccbc,51,d?56:18,3)
  civic.dome(b,p,d)
  if(d){
    for(let j=0;j<48;j++){
      const a=j*pi/24,P=r=>p(r*Math.cos(a),r*Math.sin(a))
      b.beam(P(3.58),P(3.72),14.1,14.56,.083,0xb67551,32)
      if(j%4)continue
      for(let i=1;i<dome.length;i++){
        const [r,y]=dome[i-1],[R,Y]=dome[i]
        b.beam(P(r+.025),P(R+.025),y+.052,Y+.052,.045,0xaeb0a2,51)
      }
    }
    yield
  }
  b.lathe(...p(0,0),[[.5,22.25],[.32,22.5],[.46,22.72],[.2,22.95],[.36,23.2],[.14,23.45],[.24,23.7],[.06,23.95],[0,24.8]],gold,56,d?32:10,1)
  civic.serpents(b,frame(0,0),21.5,1.35,d)
  for(let i=0;i<4;i++){
    const f=frame(0,0,pi*i/2),q=f(3.86,3.86)
    b.drum(...q,14.04,.56,.86,ivory,51,.56,8)
    if(d)for(let k=0;k<8;k++){
      const a=k*pi/4+pi/8
      b.box(q[0]-.53*Math.sin(a),q[1]+.53*Math.cos(a),.17,.046,14.3,.37,shadow,a,51,51,.5)
    }
    b.lathe(...q,[[.68,14.9],[.56,15.01],[.48,15.42],[.28,15.67],[0,15.92]],lime,51,d?24:8)
    if(!d)continue
    b.lathe(...q,[[.14,15.81],[.14,15.97],[0,16.22]],gold,56,24)
    const lion=f(i%2?6.13:6.58,i%2?6.58:6.13)
    b.box(...lion,1.41,1.29,9.74,.18,shadow,f.a,53,53)
    const out=frame(0,0,pi*i/2+pi/4),r=Math.hypot(6.13,6.58)
    civic.rearing(b,Object.assign((u,v)=>out(-u,r+v),{a:out.a}),9.92,1.12,d&&rich)
    yield
  }
  // Low brick store on the south of the court, below the gallery roof.
  const store=precinct(678.53,1650.23,.057)
  store.tools(b,d).masonry(0,0,9.93,5.37,.02,3.11,0xd49e7c,59)
  for(const x of [-3.2,0,3.2])b.box(...store.p(x,-2.72),1.74,.15,.22,2.39,0xa88c71,.057,31,30)
  for(const k of [-1,1])b.wall(store.p(-5.53,3.31*k),store.p(5.53,3.31*k),2.93,4.23,0x93634e,57,5.4,1.7,store.p(-5.53,0),store.p(5.53,0))
  for(const k of [-1,1])b.wall(store.p(k*4.96,-2.69),store.p(k*4.96,2.69),3.13,4.23,0xc29476,59,3,1,store.p(k*4.96,0),store.p(k*4.96,0))
  masonry(0,14.3,1.72,1.72,.075,1.14,0xc5b6a2,53)
  masonry(0,14.3,1.91,1.91,1.22,.22,stone,54)
  if(d)statue(b,'garuda',p(0,14.3),1.44,p.a+pi,.77,0x735740,56,1,true)
  yield
  for(const [i,ring] of wings.entries()){
    civic.gallery(b,ring,d,i===2?3:2,0x9d6b55)
    yield
  }
  for(const [i,[u,v,k]] of shrines.entries()){
    yield* civic.lotusShrine(b,frame(u,v),k,i===2||i===3?4:i===4?6:0,d)
    yield
  }
  // King on a tall stone pillar, beside the way to the stair.
  const [cx,cz]=pillar
  masonry(cx,cz,1.6,1.6,.07,.3,stone,54)
  b.lathe(...p(cx,cz),[[.62,.37],[.5,.6],[.42,.8],[.38,5.6],[.42,5.7],[.72,5.95],[.98,6.3],[1,6.55],[.8,6.62],[0,6.62]],0xb3aa9a,53,d?16:6)
  if(d){
    for(const y of [1.7,3.1,4.5])b.drum(...p(cx,cz),y,.47,.16,0x9b9284,53,.47,8)
    for(let i=0;i<14;i++)b.blob(...p(cx+.92*Math.cos(i*pi/7),cz+.92*Math.sin(i*pi/7)),6.36,.17,.22,.17,0xa69d8e,53,6)
    if(rich)civic.monarch(b,...p(cx,cz),p.a-pi/2,1.12,false,0x5d4c33)
  }
}
const woodTint=0xba9c7d
export const kalmochan={
  name:'Kalmochan Temple',ne:'कालमोचन मन्दिर',at:p(0,0),radius:47,ids:[300635905,650461422,673545021,673545022,673545023,1374002887],
  solids,floor,visitors:[visitor(p(-3,13),3.1,'listen')],stops:[[...p(0,12),'Garuda stair'],[...p(-16,6),'North court']],
  trees:[[-15,17,'bottlebrush',.98],[14,-14,'ashoka',.96],[12,16,'shrub',1.07],[-9,11,'marigold',.87],[-8,11,'marigold',1.06]].map(([x,z,k,r])=>[...p(x,z),k,r,0]),
  draw:withStatues(draw,45000)
}
