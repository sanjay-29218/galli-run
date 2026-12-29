import {civic,limewash,rich,visitor} from './civic.js'
// The Durbar Marg entrance and north range in the parking-era photographs.
// Local +x is along the frontage to the north, +z out towards the footway.
import {precinct} from './golden-temple.js'
import {facade} from './jame-masjid.js'
import {withStatues} from '../statues.js'
const site=precinct(824.23,-566.5,-1.38),{p,block,solids}=site
const north=[[824.35,-577.09],[799.13,-582.73],[794.37,-586.02],[793.73,-589.81],[793.86,-600.25],[827.34,-592.53]]
solids.push(north)
block(-13.07,-2.52,11.58,5.05)
block(4.03,-8.63,1.69,1.7)
// Oval turning island, and the green hoarding along the cleared ground behind.
const isle=[0,-34.4,5.2,3.9],back=-50
block(isle[0],isle[1],8.6,6);block(isle[0],isle[1],10,3.4)
block(-11.6,back,14.4,.2);block(7.6,back,9,.2)
block(3.16,3.73,.26,.26)
for(const u of [3.23,4.83])block(u,-7.08,.14,.14)
for(const s of [-1,1]){
  block(s*5.64,-.78,1.32,1.42)
  block(s*5.37,-3.86,.14,4.87)
}
block(8.47,-1.38,4.34,.35)
block(-6.79,-.76,.97,.32)
const c=Math.cos(p.a),sn=Math.sin(p.a)
const ivory=0xece5d9,walnut=0x86584a,iron=0x563f3b,slate=0x575451,maroon=0x9d4640,green=0x315449
function* range(b,d){
  b.flat(north,10.93,slate,57,[0,1,2,0,2,3,0,3,4,0,4,5],2)
  if(d){
    // Water tanks, cooling units and a stair head on the flat roof.
    const m=north.reduce((q,[x,z])=>[q[0]+x/north.length,q[1]+z/north.length],[0,0])
    b.box(...m,4.2,3.2,10.93,2.3,ivory,p.a,42,57)
    for(let i=0;i<3;i++)b.lathe(m[0]+3.4+i*1.5,m[1]-2,[[.62,10.95],[.64,12],[.4,12.35],[.2,12.4],[.18,12.5],[0,12.5]],0x2d2f31,42,14)
    for(let i=0;i<6;i++)b.box(m[0]-6+i*1.5,m[1]+4,1,.7,10.95,.95,0xd8d8d2,p.a,42,57)
  }
  for(let i=0;i<north.length;i++){
    const f=facade(north[(i+1)%north.length],north[i]),n=Math.max(1,Math.round(f.w/5.5)),w=f.w/n
    b.wall(f(0,0),f(f.w,0),.03,8.43,ivory,51,f.w/3,2.8)
    b.wall(f(0,0),f(f.w,0),8.43,10.93,walnut,30,f.w/2,1.5)
    b.box(...f(f.w/2,.42),f.w+1.08,1.1,10.85,.19,slate,f.a,30,57)
    b.box(...f(f.w/2,.55),f.w+.6,1.1,3.05,2.95,ivory,f.a,51,57)
    b.box(...f(f.w/2,.56),f.w+.7,1.2,6,.14,0x6d5a50,f.a,30,57)
    b.box(...f(f.w/2,.44),f.w+1,1.02,10.78,.08,0x9c4a3a,f.a,30,30)
    for(let j=0;j<n;j++){
      const x=(j+.5)*w
      for(const [y,h,u] of [[.16,2.68,.45],[6.64,1.36,.32],[8.97,1.13,.33]]){
        const m=Math.min(w*u,2)
        b.wall(f(x-m,.11),f(x+m,.11),y,y+h,(j+i)%3?0xa3a6a1:0x767876,64,4,1)
        if(!d)continue
        for(const t of [x-m,x+m])b.box(...f(t,.13),.083,.14,y,h,iron,f.a,50,50)
        for(const t of [y,y+h])b.box(...f(x,.14),2*m+.1,.15,t-.04,.09,iron,f.a,50,50)
      }
      if(!d)continue
      b.box(...f(j*w,.1),.28,.4,.03,3.06,ivory,f.a,51,51)
      b.box(...f(x,.21),w,.58,2.98,.19,ivory,f.a,51,51)
      b.box(...f(x,.064),w,.23,8.32,.18,0xd5cdbd,f.a,51,51)
    }
    if(f.w>9)yield
  }
}
function* draw(b,d){
  const {masonry,box}=site.tools(b,d)
  limewash(b,ivory)
  yield* range(b,d)
  // OSM 326170940 gives the height of the low building south of the gate.
  masonry(-13.07,-2.52,11.58,5.05,.02,3.29,0xc3a58a,50)
  box(p,-13.07,-2.52,12,5.94,3.31,.19,walnut,30,57)
  for(const u of [-9.11,-12.98,-16.85]){
    b.wall(p(u-1.72,.063),p(u+1.72,.063),.14,2.39,0x848382,64,3,1)
    box(p,u,.089,3.84,.25,2.53,.64,green,50)
    if(d)for(const t of [-1,1])box(p,u+t*1.78,.083,.18,.29,.06,2.49,ivory,51)
  }
  b.wall(p(-7.23,-4.52),p(-7.23,-.52),.93,2.54,0xa09885,64,4,1)
  const pave=(ring,y,color,id)=>b.cut(ring.map(([x,z])=>[x,z,y,x/3,z/3]),color,id)
  pave([p(-18.78,1.16),p(10.46,1.16),p(11.4,-27.84),p(-18.78,-27.84)],.062,0xb4afa8,48)
  pave([p(-4.92,1.24),p(4.92,1.24),p(4.92,-27.84),p(-4.92,-27.84)],.09,0xbdb7a6,47)
  // Keep an open drive on both sides of the planted turning island.
  pave([p(-18.78,-27.84),p(11.4,-27.84),p(17,-40),p(-18.8,-40)],.09,0xc2bdae,47)
  pave([p(-18.8,-40),p(12.1,-40),p(12.1,back),p(-18.8,back)],.085,0xb4afa8,48)
  yield
  yield* civic.island(b,site.frame(isle[0],isle[1]),isle[2],isle[3],d)
  // Hoarding of green sheets on posts, with a gate gap, and marked bays.
  for(const [a,c] of [[-18.8,-4.4],[3.1,12.1]]){
    b.wall(p(a,back),p(c,back),.06,2.5,0x3f9a66,57,(c-a)/1.2,2)
    if(d)for(let x=a;x<=c+.1;x+=(c-a)/6)box(p,x,back-.1,.1,.1,.06,2.6,0x5d6667,56)
  }
  if(d)for(let i=0;i<11;i++)for(const v of [-47])if(Math.abs(i*2.9-15.9)>4)box(p,i*2.9-17,v,.11,5,.087,.012,0xe9e4d4,42)
  for(const t of [-1,1]){
    const u=5.64*t
    masonry(u,-.78,1.32,1.42,.06,4.09,0xc4bdb3,53)
    box(p,u,-.78,1.47,1.55,4.07,.14,0xc9c7b9,54)
    box(p,u,-.78,1.32,1.42,4.21,1.03,walnut,30)
    if(!d)continue
    for(const h of [.14,3.92])box(p,u,-.78,1.37,1.48,h,.086,0x9e9689,54)
    for(let i=0;i<=25;i++){
      const q=p(t*5.37,-1.47-.19*i)
      b.box(...q,.062,.061,.13,2.45,iron,p.a,56,56)
      b.drum(...q,2.56,.058,.19,iron,56,0,6)
    }
    for(const h of [.2,.78,2.33])box(p,t*5.37,-3.85,.09,4.82,h,.105,iron,56)
    yield
  }
  box(p,8.47,-1.38,4.34,.35,.04,1.54,0xaca497,53)
  box(p,-6.79,-.76,.97,.32,.04,2.38,0xb8b1a6,53)
  box(p,0,-.78,10.16,1.39,4.11,1.17,walnut,30)
  box(p,0,-.032,9.51,.11,4.23,.86,green,50)
  box(p,0,-.78,15.79,4.15,5.15,.2,iron,30,57)
  if(d){
    civic.lettering(b,'annapurna',(t,y)=>[p(t,.06),4.4+y],.77,0xe9bd5c,56)
    civic.lettering(b,'hotelNe',(t,y)=>[p(-5.64+t,-.02),2.35+y],.2,0x2c3438)
    yield
    box(p,-5.64,-.05,1.12,.05,2.2,.55,0xdfe3e2,42)
    yield
    for(let i=-19;i<=19;i++)box(p,i*.39,-.78,.09,4.21,5.09,.09,walnut,30)
    for(let i=-6;i<=6;i++){
      for(const z of [-1.94,.43])b.drum(...p(i*.79,z),5.022,.065,.08,0xf5e6c2,89,.065,10)
      b.drum(...p(i*.74,-.78),4.05,.083,.075,ivory,89,.083,10)
    }
    yield
    for(let i=-26;i<=26;i++)box(p,i*.29,1.31,.053,.071,5.083,.074,0xffd396,89)
    if(rich){
      // Lit timber bulkhead, brass straps and the dark ribs of the canopy soffit.
      for(let i=-9;i<=9;i++){
        box(p,i*.77,1.24,.082,.3,4.86,.24,walnut,30)
        box(p,i*.77,1.4,.048,.035,4.94,.092,0xe7b864,56)
      }
      for(const k of [-1,1]){
        for(const y of [.43,1.21,1.95,2.64,3.41])box(p,k*5.64,-.78,1.36,1.46,y,.045,0xb9a68a,56)
        box(p,k*5.64,.012,.48,.2,1.83,1.12,walnut,30)
        box(p,k*5.64,.142,.32,.12,1.94,.89,0xffd99b,89)
        for(const v of [-.134,0,.134])box(p,k*5.64+v,.211,.024,.032,1.94,.89,walnut,56)
        // Tall flags in a curve behind the fountain.
        for(let j=0;j<3;j++){
          const q=p(k*(1.1+j*1.25),isle[1]-2.6+j*.62)
          b.drum(...q,.25,.05,7.4,0xd6d2c6,56,.035,8);b.drum(...q,7.65,.09,.14,0xe8b95b,56,0,8)
          for(let i=0;i<4;i++){const w=x=>[q[0]+.62*x*(1-.12*Math.sin(x*5+j)),q[1]-.25*x+.12*Math.sin(x*6+j)];b.wall(w(i/4),w((i+1)/4),3.6+.5*i/4,7.4,[0x8e2f3a,0xe0b13a,0x2f6fae,0x3b8f5b,0x6d4a94,0xd9632c][j+(k+1)*1.5],42)}
        }
      }
    }
    for(let i=0;i<6;i++)for(const t of [-1,1])box(p,t*8.1,-13.45-i*2.69,5.1,.097,.094,.024,0xceb568,50)
    for(let i=-24;i<=24;i++)box(p,i*.19,-10.27,.076,.39,.094,.024,iron,56)
    yield
  }
  // Parking turn-in marker on the strip between the path and kerb.
  box(p,3.16,3.73,.14,.14,.05,2.91,slate,56)
  box(p,3.16,3.73,.96,.11,2.27,1.16,ivory,50)
  box(p,3.16,3.798,.87,.034,3.21,.17,maroon,50)
  if(d){
    const blue=0x375574
    box(p,3.05,3.831,.072,.052,2.66,.51,blue,50)
    for(const y of [2.86,3.1])box(p,3.18,3.831,.29,.052,y,.066,blue,50)
    box(p,3.33,3.831,.069,.052,2.89,.25,blue,50)
    box(p,3.16,3.833,.66,.05,2.43,.078,green,50)
    for(const k of [-1,1])b.beam(p(2.82,3.83),p(3.02,3.83),2.51,2.51+k*.126,.068,green,50)
  }
  if(d){
    // Small bay marker outside the north range and warm lamps over the bays.
    const front=facade(north[1],north[0])
    b.box(...front(13,.12),1.12,.11,4.11,.93,0xedca5c,front.a,50,50)
    for(const [x,y,w,h] of [[12.71,4.23,.073,.63],[12.87,4.8,.32,.07],[13,4.54,.06,.29],[12.88,4.5,.33,.07],[13.29,4.23,.075,.64]]){
      b.box(...front(x,.21),w,.064,y,h,slate,front.a,50,50)
    }
    for(let i=0;i<5;i++)b.box(...front(2.58+i*5.16,.34),1.06,.18,2.9,.087,ivory,front.a,89,89)
    for(let i=0;i<2;i++){
      const u=3.23+i*1.6
      box(p,u,-7.08,.12,.12,.12,.93,maroon,50)
      for(let j=0;j<3;j++)box(p,u,-7.08,.142,.142,.24+.31*j,.12,ivory,51)
    }
  }
  // Parking attendant's booth, set back beyond the open iron leaves.
  masonry(4.03,-8.63,1.69,1.7,.07,2.26,maroon,50)
  box(p,4.03,-8.63,2.09,2.1,2.33,.48,slate,57,57,.06)
  for(const k of [0,1,2]){
    const f=site.frame(4.03,-8.63,k*Math.PI/2)
    b.wall(f(-.68,.89),f(.68,.89),1.11,2.18,0x635857,64,2,1)
    box(f,0,.93,1.56,.35,1.08,.08,ivory,51)
  }
}
export const hotelAnnapurna={
  name:'Hotel Annapurna',ne:'होटल अन्नपूर्ण',at:p(3,-15),radius:40,ids:[326170940,111984924],solids,
  noStreetProps:(x,z,r=0)=>Math.hypot(x-824.23,z+566.5)<7.3+r,
  floor(x,z){
    const u=(x-824.23)*c+(z+566.5)*sn
    const v=(z+566.5)*c-(x-824.23)*sn
    if(v<back||v>1.24||u< -18.78)return null
    if(v<-40)return u<=12.1?.085:null
    if(v<=-27.84)return u<=11.4-(v+27.84)*.46 ? .09 : null
    if(Math.abs(u)<=4.92)return .09
    return v<=1.16&&u<10.46+(1.16-v)*.0324 ? .062 : null
  },
  visitors:[visitor(p(4.6,-1),.7,'listen','M03'),visitor(p(-4,-6),.53,'phone')],stops:[[...p(1,2.7),'Durbar Marg entrance'],[...p(-2,-18),'Forecourt']],
  trees:[[-3.4,-34.4,'palm',.62,.27],...Array.from({length:22},(_,i)=>[4.55*Math.cos(i*Math.PI/11),-34.4+3.3*Math.sin(i*Math.PI/11),'shrub',.8,.27]),...[-15,-9.5,8].map(u=>[u,-51.2,'silkoak',.9]),...[-17.4,-13,-8,6,10.6].map(u=>[u,-48.9,'shrub',1]),[-6.32,-9,'shrub',1.13],[-6.42,-10,'rose',1.1],[-12.2,-11.8,'palm',1.08],[-13.91,-11.41,'shrub',1.16],[-14.97,-11.34,'shrub',.94],[-15.98,-11.25,'rose',1]].map(([x,z,k,r,y=0])=>[...p(x,z),k,r,y]),
  draw:withStatues(draw,24000)
}
