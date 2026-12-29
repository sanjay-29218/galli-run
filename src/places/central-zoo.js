import {lettering} from './lalitpur-signs.js'
import {visitor} from './civic.js'
import {inscription} from './patan-lettering.js'
// 170567189 is the public east entrance. Its end meets the loop around
// 52768050. Keep the engine's water, boat exclusion and all mapped paths.
import {court,signs} from './bhaktapur-craft.js'
import {withStatues} from '../statues.js'
import {lean} from './lean.js'
const site=court(310.8,3666.23,-1.2569),{p,frame,block,steps,solids,floor}=site
const chalk=0xeee7d8,stone=0xc1b8aa,iron=0x374947,red=0xaf493c,blue=0x407293,teal=0x447662,wood=0xcba379
const trees=[],gate=-4.5
block(12.58,-9.06,13,13.42)
for(const s of signs){
  block(s*3.63,gate,1.14,1.21)
  block(s*2.86,gate-1.69,.11,3.46)
}
block(-10.51,gate,12.7,.44)
block(5.14,gate,1.91,.44)
const cages=[[-14.2,-49.4,15.2,10.9],[14.56,-51.15,14.7,12.1]]
for(const [x,z,w,d] of cages)block(x,z,w,d)
steps.push([0,-19.5,5.8,39,.088,stone,60],[4.49,-11,3.18,15,.093,stone,54],[0,-52.5,4.3,27,.085,stone,60],
 [-19,-68.395,44,4.79,.084,stone,54],[-18.5,-72.93,31,4.28,.092,wood,30])
for(const [x,z] of [[-8,-9],[-6,-27],[-13,-34],[9,-26],[16,-33],[-29,-47],[26,-53],[21,-65],[-32,-64],[-35,-17],[-36,-31],[6,-78],[13,-96],[7,-113],[20,-130],[-60,-57]]){
  trees.push([...p(x,z),['camphor','jacaranda','pipal','silkoak'][trees.length%4],.87+.18*Math.sin(x+z),0])
  for(const s of signs)trees.push([...p(x+1.18*s,z+.8*s),'shrub',.97+.16*Math.sin(x*s),0])
}
for(let i=0;i<11;i++){
  trees.push([...p(-88-.45*Math.sin(i),-84-i*8.6),i%3?'camphor':'pipal',.9+.11*Math.cos(i),0])
  trees.push([...p(-76+5.8*i,-196+.5*Math.sin(i)),'silkoak',1+.19*Math.sin(i),0])
}
for(const [x,z] of cages)for(const s of signs){
  trees.push([...p(x+s*4,z-2.3),'shrub',1,.35],[...p(x+s*4,z+1.9),'shrub',.92,.35])
}
for(let i=0;i<22;i++)trees.push([...p(-3.77,-8-i*1.08),i%4?'hedge':'rose',.97+.07*Math.cos(i),0,p.a+Math.PI/2])
function* draw(b,near){
  const {masonry,box,roof}=site.tools(b,near)
  masonry(12.58,-9.06,13,13.42,.04,3.59,chalk,51)
  masonry(12.58,-9.06,13.4,13.74,3.63,.24,red,50)
  if(near)yield
  roof(12.58,-9.06,14.44,14.82,3.94,1.61,1.42,0,58,0xe5c6aa,8)
  if(near)yield
  masonry(-10.51,gate,12.7,.44,.02,2.37,chalk,51)
  masonry(5.14,gate,1.91,.44,.02,2.37,chalk,51)
  for(const s of signs){
    const x=s*3.63
    for(const [w,y,h,c] of [[1.33,0,.57,stone],[1.14,.57,2.87,chalk],[1.28,3.44,.28,stone],[1.42,3.72,.16,chalk]])box(p,x,gate,w,w,y,h,c,51)
    b.lathe(...p(x,gate),[[.37,3.87],[.41,3.99],[.28,4.11],[.42,4.53],[.39,4.64],[.18,4.76],[0,4.77]],stone,51,near?24:8)
    for(let j=-1;j<=1;j++)box(p,x+j*.23,gate,.081,.088,3.83,1.42,iron,56)
    if(near){
      for(let j=0;j<16;j++)box(p,s*2.86,gate-.228*j,.047,.04,.19,3.1,iron,56)
      for(const y of [.29,1,2.79])box(p,s*2.86,gate-1.71,.067,3.54,y,.085,iron,56)
    }
  }
  if(near)yield
  const n=near?32:8
  for(let j=0;j<n;j++){
    const pt=(i,v,h)=>{const u=(i/n-.5)*8.41;return [p(u,gate+v),h-.106*u*u]}
    for(const s of signs){
      b.quad([pt(j,s*.18,5.87),pt(j+1,s*.18,5.87),pt(j+1,s*.18,6.93),pt(j,s*.18,6.93)],chalk,51,.22,.46)
      b.quad([pt(j,-.18,s>0?6.93:5.87),pt(j+1,-.18,s>0?6.93:5.87),pt(j+1,.18,s>0?6.93:5.87),pt(j,.18,s>0?6.93:5.87)],stone,51)
    }
  }
  if(near){
    yield
    // Two lines of paint follow the arch, including the long headline.
    lettering(b,p,'सदर चिडियाखाना',0,gate+.21,6.59,4.91,.44,0x853c31,.106)
    lettering(b,p,'CENTRAL ZOO',0,gate+.21,6.13,3.56,.26,red,.106)
    const f=frame(6.08,-9.06,Math.PI/2)
    for(const [g,v] of [[f,0],[frame(12.58,-2.35),0]]){
      box(g,0,v,13.06,.16,.13,.83,red,50)
      for(let j=-2;j<=2;j++){
        const x=2.43*j
        box(g,x,v,1.84,.21,1.06,1.52,iron,31)
        box(g,x,v+.15,2.08,.52,1.01,.12,stone,54)
        for(let k=-4;k<=4;k++)if(k||g!==f)box(g,x+k*.193,v+.128,.035,.035,1.09,1.49,teal,56)
      }
      box(g,0,v+.17,6.8,.18,2.71,.81,teal,50)
      inscription(b,g,'TICKETS',0,v+.286,3.32,.073,chalk)
      yield
    }
    for(const s of signs){
      for(const i of [10,21,31]){
        const x=s*3.15
        b.lathe(...p(x,-i),[[.16,.04],[.16,.33],[.07,.42],[.058,3.37],[.17,3.46],[0,3.51]],iron,56,24)
        b.drum(...p(x,-i),3.47,.16,.31,chalk,89,.22,16)
        b.drum(...p(x,-i),3.78,.32,.16,teal,56,.029,16)
      }
    }
    yield
  }
  // Rail, rubbing strip, two thwarts and hand-painted two-tone hulls.
  for(const [j,[x,z,a]] of [[-7,-77.7,.08],[-13,-78,.18],[-21,-77.9,-.16],[-26,-78,-.05],[-30,-77.8,.22],[-21,-91,.96],[-39,-93,-.77],[-47,-124,1.27]].entries()){
    if(near&&j===4)yield
    const f=frame(x,z,a),color=[blue,teal,red,0xe6ad42][j%4]
    const hull=[[-2,.38,.45],[-1.23,.67,.4],[.73,.7,.4],[1.57,.46,.48],[2.19,0,.65]]
    for(let k=1;k<hull.length;k++)for(const s of signs){
      const pt=([v,r,h],t)=>[f(s*r*(t?.99:.69),v),t?h:.012]
      const l=hull[k-1],r=hull[k],a=pt(l,1),q=pt(r,1)
      b.quad([pt(l,0),pt(r,0),q,a],color,50)
      if(near)b.beam(a[0],q[0],a[1]+.04,q[1]+.04,.072,chalk,50)
    }
    // Tapered planking follows each section, including the pointed bow.
    for(let k=1;k<hull.length;k++){
      const [u,r]=hull[k-1],[v,R]=hull[k]
      b.flat([f(-r*.79,u),f(r*.79,u),f(R*.79,v),f(-R*.79,v)],.113,wood,30,undefined,1)
    }
    box(f,0,-1.98,.75,.076,.036,.39,color,50)
    for(const v of [-1.1,.026,1.04])box(f,0,v,1.22,.33,.22,.13,wood,30)
    if(near){
      b.beam(f(-.4,-1.73),f(.58,.93),.42,.51,.063,wood,30)
      if(j<5)b.beam(f(0,2.13),p(-3.43-3*Math.round((-x-3.43)/3),-74.74),.59,.42,.026,wood,30)
    }
  }
  yield
  if(near)for(let i=0;i<11;i++){
    const x=-3.43-3*i
    b.drum(...p(x,-74.74),.04,.105,.47,iron,56,.103,12)
    b.drum(...p(x,-74.74),.47,.14,.046,stone,56,.14,12)
  }
  for(const [x,z,w,d] of cages){
    masonry(x,z,w,d,0,.32,red,59)
    masonry(x,z,w-.47,d-.47,.32,.03,0xf3e8d1,46)
    masonry(x,z,w,d,.32,.019,stone,54)
    for(let j=0;j<4;j++){
      const f=frame(x,z,j*Math.PI/2),L=j%2?d:w,D=(j%2?w:d)/2
      const n=Math.ceil(L/1.88)
      for(let i=0;i<n;i++){
        const u=L*(i/n-.5),v=u+L/n
        box(f,u,D,.091,.091,.32,3.87,teal,56)
        if(!near)continue
        for(let k=0;k<8;k++)box(f,u+(v-u)*k/8,D,.018,.018,.36,3.75,iron,56)
        for(const y of [.4,1.28,2.48,4.1])box(f,(u+v)/2,D,L/n,.056,y,.044,teal,56)
      }
      if(near)yield
    }
    box(p,x,z,w+.27,d+.27,4.19,.12,teal,57)
    if(!near)continue
    for(let i=0;i<9;i++){
      const u=x+Math.sin(i*2.3)*3.28,v=z+Math.cos(i*.84)*2.61
      b.blob(...p(u,v),.38,.61+.23*Math.cos(i),.33,.57,stone,53,9,i)
    }
    box(p,x,z,6.9,3.12,.35,.043,0xbaceca,44)
    for(const i of signs){
      box(p,x+i*4,z,.23,.22,.35,2.12,wood,30)
      b.beam(p(x+i*4,z),p(x+i*2.3,z+1.7),2.36,2.12,.13,wood,30)
    }
    box(p,x,z,8.5,.19,2.34,.19,wood,30)
    for(let j=0;j<4;j++){
      bird(frame(x-2.63+1.7*j,z+2.7+Math.sin(j*4),j*.9-.5),.39,x>0)
      yield
    }
  }
  // Small stationary waterfowl in the same species as the valley flock.
  function bird(f,y,heron){
    const feather=heron?0xf1e9d8:0xb99e81
    const lump=(x,z,h,w,r,d,c,n=9)=>b.blob(...f(x,z),y+h,w,r,d,c,50,n,f.a)
    const H=heron?.46:.08
    if(heron)for(const s of signs)box(f,s*.049,0,.018,.018,y,H,iron,56)
    lump(0,0,H,.148,.148,.31,feather,12)
    for(const s of signs)lump(s*.105,-.06,H+.03,.058,.105,.282,heron?chalk:0x716355)
    for(let i=0;i<=6;i++){
      const t=i/6
      lump(0,.171+.17*t-.064*Math.sin(t*6.28),H+(heron?.51:.18)*t,.055,.089,.061,heron?chalk:teal,7)
    }
    const h=H+(heron?.51:.18)
    lump(0,.34,h,.068,.076,.085,heron?chalk:teal)
    lump(0,.475,h-.015,.035,.017,.108,0xe29e47,7)
    for(const s of signs)lump(s*.061,.371,h+.018,.009,.011,.011,iron,6)
  }
  if(near)for(let i=0;i<7;i++){
    bird(frame(-9-1.79*i,-82.5+2*Math.sin(i),i*.98),.03,false)
    yield
  }
}
const visitors=[
  visitor(p(-2.2,-1.9),p.a+.48,'photo'),
  visitor(p(4.95,-6.6),p.a+Math.PI/2,'phone'),
  visitor(p(4.9,-9.1),p.a+Math.PI/2,'talk'),
  visitor(p(-2,-21),p.a+.6,'listen'),
  visitor(p(-13,-73),p.a,'photo'),
  visitor(p(-25,-72),p.a-1.96,'talk'),
  visitor(p(-26,-71.6),p.a+1.18,'listen')
]
export const centralZoo={name:'Central Zoo',ne:'सदर चिडियाखाना',at:p(-34,-94),visitors,group:'sight',
  fact:'The zoo opened to the public in 1956, after starting as a private menagerie in 1932.',
  radius:151,ids:[170557634],noStreetProps:(x,z)=>Math.hypot(x-266,z-3653)<55,solids,floor,
  stops:[[...p(-7.7,3.7),'East gate'],[...p(-36,-68.5),'Boating pond']],trees,draw:withStatues(lean(draw),30000)}

// ---- Close work round the east gate: painted sign, lanterns, posters, the
// yellow rhino board, the bronze lady's pavilion, dovecote, drinking water.
import {layers,someone,some,level,umber,vermilion,brass,iron as wire} from './bhaktapur-life.js'
import {yard} from './ashok-life.js'
import {statue} from './lean.js'
block(-8.2,-15.6,2.9,2.3);block(5.1,-20.7,1.7,1.3);block(-6.7,-10.6,.2,.2);block(-9.4,1.6,1.1,.8)
// Flat painted animals: outline fans, a few dozen triangles each.
const animals={
  rhino:[0x7d8287,[[-1,.1],[-1,.75],[-.75,.98],[-.2,1.02],[.25,.92],[.5,.98],[.62,.8],[.95,.62],[1.08,.92],[1.12,.45],[.9,.3],[.55,.34],[.5,0],[.3,0],[.28,.3],[-.5,.3],[-.55,0],[-.78,0],[-.8,.2]]],
  pheasant:[0x2f5f63,[[-1.2,.05],[-.55,.42],[-.15,.62],[.2,.72],[.35,1.02],[.52,1.08],[.7,.98],[.5,.92],[.45,.62],[.3,.36],[.08,.26],[.08,0],[0,0],[-.02,.26],[-.4,.26]]],
  elephant:[0x8b8f95,[[-1,0],[-1,.7],[-.7,1],[-.1,1.06],[.25,1],[.6,1.12],[.9,.9],[1,.5],[1.05,.05],[.92,.05],[.85,.5],[.6,.55],[.55,0],[.3,0],[.25,.4],[-.5,.4],[-.55,0]]],
  tiger:[0xd98a2c,[[-1.3,.8],[-1,.62],[-.9,0],[-.7,0],[-.6,.4],[.3,.38],[.35,0],[.55,0],[.6,.5],[.95,.5],[1.1,.75],[.85,.98],[.6,.88],[-.7,.85],[-1,.75]]],
  monkey:[0x7a5a3c,[[-.6,0],[-.7,.5],[-.35,.8],[-.3,1.15],[0,1.3],[.3,1.15],[.3,.85],[.6,.5],[.9,.75],[.75,.4],[.5,.2],[.4,0]]]}
function animal(b,f,name,x,z,y,k,flip=1){
  const [col,o]=animals[name],c=[f(x,z),y+.62*k],P=([u,h])=>[f(x+flip*u*k,z),y+h*k]
  for(let i=0;i<o.length;i++){const p=P(o[i]),q=P(o[(i+1)%o.length]);b.quad(flip>0?[c,q,p,p]:[c,p,q,q],col,50)}
  const eye=f(x+flip*.75*k,z+.006);if(level())b.box(...eye,.06*k,.01,y+.72*k,.06*k,0x16181a,f.a,50,50)
  if(name==='tiger')for(let i=0;i<6;i++)b.quad([[f(x+flip*(-.7+i*.22)*k,z+.004),y+.45*k],[f(x+flip*(-.66+i*.22)*k,z+.004),y+.45*k],[f(x+flip*(-.6+i*.22)*k,z+.004),y+.84*k],[f(x+flip*(-.68+i*.22)*k,z+.004),y+.84*k]],0x2b1c12,50)
}
function* gateway(b){
  const l=yard(b,frame(0,gate)),f=frame(0,gate)
  // Blue poles carry the arch; animals are painted on its two white ends.
  for(const s of signs){
    l.box(s*4.35,0,.12,.12,.02,4.95,0x3f7fae,56);l.box(s*4.62,.02,.9,.1,4.06,.78,0xf1ece0,50);l.box(s*4.62,.02,.98,.06,4,.05,0x3f7fae,56)
    animal(b,f,s<0?'rhino':'pheasant',s*4.62,.085,4.16,.33,s<0?1:-1)
    // Lantern on each urn: iron cage round a pale glass.
    const x=s*3.63;l.box(x,0,.26,.26,4.86,.42,0xf4e2b0,89);l.box(x,0,.34,.34,4.8,.06,wire,56);for(const u of signs)for(const v of signs)l.box(x+u*.14,v*.14,.03,.03,4.84,.46,wire,56);l.box(x,0,.46,.46,5.28,.2,wire,56,.25);l.turned(x,0,5.46,1,[[.05,0],[.06,.05],[0,.16]],wire,56,6)
    l.streaks(x,.62,3.4,1,1.6,8,0xcfc8b8,s+2);l.streaks(x,.6,.62,1.1,.5,6,0xb8b19f,s+5)
    l.plaque(x,.62,1.35,.62,.85,{back:s<0?0x8e2430:0xf1ede3,ink:s<0?0xf0e6d8:0x2f3a4a,frame:0xd9d3c6,rows:7,seed:s+3})
    if(s<0)animal(b,f,'monkey',x,.64,1.72,.25);l.box(x*1.0,.64,.9,.05,2.45,.05,0x3f7fae,56)
    // Heads of the gate bars: leaf points in a rising line.
    for(let j=0;j<some(16,.7,.5);j++)b.quad([[f(s*2.86,-.228*j),3.28],[f(s*2.86,-.228*j+.05),3.36],[f(s*2.86,-.228*j),3.5],[f(s*2.86,-.228*j-.05),3.36]],0x2f3f3d,56)
    l.box(s*2.86,-1.7,.03,3.4,.2,.62,0x2c3937,56);l.lamps(s*4.6,.9,.02,0)
  }yield
  // Long whitewashed wall: a warning in pictures, stains and coping weeds.
  const w=yard(b,frame(-10.5,gate+.22));w.panel(-1.5,.012,2.3,.62,1.5,0xf4efe3);w.box(-1.5,.02,1.24,.05,.78,1.1,0x7a3022,50);w.panel(-1.5,.055,1.06,.86,.93,0x4f93a8);for(let i=0;i<7;i++)w.box(-1.95+i*.15,.085,.022,.02,.86,.93,0x1c1e20,56);w.ball(-1.5,.06,1.42,.1,.12,.02,0xd9a27a,50,8);b.quad([[frame(-10.5,gate+.22)(-1.66,.07),.95],[frame(-10.5,gate+.22)(-1.34,.07),.95],[frame(-10.5,gate+.22)(-1.36,.07),1.32],[frame(-10.5,gate+.22)(-1.64,.07),1.32]],0xe0c04a,50)
  const g=frame(-10.5,gate+.22);animal(b,g,'elephant',-.62,.08,1.12,.44,-1);animal(b,g,'tiger',-2.2,.09,.7,.3);animal(b,g,'monkey',-2.2,.08,1.55,.24);w.wear?.(3,.012,5,.05,.5,8);w.streaks(2.6,.012,2.3,6,1,14,0xd3ccbc,4);for(let i=0;i<10;i++)w.tuft(-5.6+i*1.2,-.2,2.38,1,i);yield
  // Hawkers: balloons on a stick, a cart of corn and peanuts.
  const h=yard(b,frame(-9.4,1.6));h.box(0,0,1.1,.7,.55,.36,0x3d7c9b,50);h.box(0,0,1.2,.8,.9,.05,0xd8d4c6,56);for(const s of signs)h.wheel(s*.36,.4,.3,.28,12);for(const s of signs)for(const t of signs)h.box(s*.52,t*.32,.035,.035,.94,1.05,0x8b8e90,56)
  h.canopy(0,0,.95,.55,1.72,.2,{top:0xb8322c,legs:[]});for(let i=0;i<8;i++)h.ball(-.4+.115*i,.14+.05*(i%2),.99,.045,.05,.1,i%3?0xe9b93c:0x9db04a,50,5);h.straw(.25,-.12,.95,.2,.12,3,0xc99a5a);yield
  const q=yard(b,frame(-6.2,2.6));q.line(0,0,.02,.04,0,2.1,.03,0xa27c4d,30);for(let i=0;i<13;i++){const a=i*2.4,r=.13+.028*i,y=2.2+.52*((i*.41)%1),c=[0xd42a34,0xf2c02c,0x2f7fc8,0x3aa35a,0xe066a0][i%5];q.ball(r*Math.cos(a),r*Math.sin(a),y,.13,.16,.13,c,50,8);q.line(.03,0,1.75,r*Math.cos(a),r*Math.sin(a),y-.15,.006,0xdddddd,50)}
  l.birds(-6,8.6,.02,10,2.4,3);l.motorbike(9,8.2,.02,0);l.motorbike(10.4,8.3,.02,3);l.bicycle(11.9,8.2,.02,2);l.cable(-3.4,.2,4.9,3.4,.2,4.9,.3,12);l.cable(-3.4,-.1,5.1,3.4,-.1,5,.55,12)
}
function* inside_(b){
  // Yellow board: what the country is known for, with a rhino in the corner.
  const r=frame(-7.4,-8.4,-1.75),l=yard(b,r);l.box(0,0,2.7,.06,.85,1.35,0xf1c81c,50);l.box(0,.01,2.9,.08,2.18,.2,0xf6d633,50);for(const s of signs)l.box(s*1.42,0,.14,.14,.02,2.3,0x201d1b,30);l.box(.1,0,.1,.1,.02,.85,0x201d1b,30)
  for(let i=0;i<5;i++)for(let k=0;k<6;k++)if(i<4||k<2||k>3){const u=-1.1+k*.42,y=1.98-i*.22;l.panel(u,.045,.32-.06*((i+k)%3),y,.1,0x1a1713);l.panel(u,.047,.36,y+.1,.022,0x1a1713)}
  animal(b,r,'rhino',.15,.05,.92,.26);yield
  // Green pavilion over the seated bronze on her marble pedestal.
  const g=yard(b,frame(-8.2,-15.6,-pi2)),teal2=0x2f8a68;g.box(0,-.2,2.3,2.9,.02,.3,0xcfc8ba,54)
  g.box(0,-1.25,2.2,.12,.32,2.9,teal2,51);g.panel(0,-1.18,1.9,.5,2.4,0xe4c088,51);g.panel(0,-1.17,1.9,1.45,.4,teal2,51);for(let i=0;i<9;i++){const a=i*Math.PI/8;g.ball(.62*Math.cos(a),-1.16,2.05+.55*Math.sin(a),.1,.1,.03,0xe0a83e,50,5)}
  for(const s of signs){g.box(s*1.02,1.02,.16,.16,.32,2.9,teal2,51);g.box(s*1.02,1.02,.28,.28,2.86,.16,0xe4c088,51);g.box(s*1.02,1.02,.26,.26,.32,.3,0xe4c088,51);g.box(s*1.05,-.15,.1,2.3,3,.22,teal2,51)}
  g.box(0,1.02,2.2,.16,3,.24,teal2,51);const F=frame(-8.2,-15.6,-pi2),R=(u,v,y)=>[F(u,v),y];for(const s of signs){b.quad([R(-1.6,-.15+s*1.75,3.22),R(1.6,-.15+s*1.75,3.22),R(.5,-.15,4),R(-.5,-.15,4)],0x6f8f7d,57,4,1);b.quad([R(s*1.6,-1.9,3.22),R(s*1.6,1.6,3.22),R(s*.5,-.15,4),R(s*.5,-.15,4)],0x6f8f7d,57,4,1)}b.flat([F(-1.6,-1.9),F(1.6,-1.9),F(1.6,1.6),F(-1.6,1.6)],3.21,0xe4c088,51);yield
  for(const [w,y,h] of [[1.1,.32,.16],[.94,.48,.74],[1.02,1.22,.08],[1.14,1.3,.08]])g.box(0,-.2,w,w*.85,y,h,0xeeeae0,51);g.plaque(0,.21,.72,.62,.26,{back:0xeeeae0,frame:0xdcd6c8,rows:2});statue(b,'buddha',F(0,-.2),1.38,F.a,.62,0x3a3431,56,0);g.garland(0,.2,1.24,.3,2);yield
  // Blue dovecote on its post; boards nobody obeys; steel tank of water.
  const d=yard(b,frame(-6.7,-10.6,.9));d.box(0,0,.12,.12,.02,2.5,0x4d5357,56);d.box(0,0,1.25,.75,2.5,.05,0x3b4a57,30);d.box(0,0,1.1,.6,2.55,.62,0x2c62b4,30);for(let k=0;k<2;k++)for(let i=0;i<4;i++)for(const s of signs)d.box(-.4+i*.27,s*.302,.13,.012,2.64+k*.28,.15,0x10141c,50);{const f=frame(-6.7,-10.6,.9);for(const s of signs)b.quad([[f(-.7,s*.45),3.12],[f(.7,s*.45),3.12],[f(.62,0),3.5],[f(-.62,0),3.5]],0x6b95b8,57,3,1);for(let i=0;i<4;i++)d.bird(-.5+i*.33,.06*(i%2),3.47,i)}
  const t=yard(b,frame(5.1,-20.7,pi2));t.box(0,0,1.3,1.7,.02,.72,0xc98474,51);t.streaks(0,.86,.72,1.1,.5,7,0x96584a,3);t.box(0,0,1.24,1.6,.76,1.15,0xb4babd,56);t.box(0,0,1.3,1.66,1.9,.05,0x8f979b,56);inscription(b,frame(5.1,-20.7,pi2),'DRINKING',0,.84,1.56,.02,0x24303a);inscription(b,frame(5.1,-20.7,pi2),'WATER',0,.84,1.38,.02,0x24303a);for(const s of signs){t.box(s*.3,.9,.04,.16,.86,.04,brass,56);t.box(s*.3,.96,.05,.05,.78,.08,brass,56)}t.box(0,1.02,1.2,.34,.02,.2,0x8e887c,54);yield
  const z=yard(b,frame(-5.6,-20.4,-pi2));z.sign(0,0,1.3,'ZOO RESTAURANT',{k:.026,back:0xf0eee6,ink:0x1c1c1c,legs:1.25});
  for(const [x,y,a,n] of [[-4.6,-13.2,-pi2,'elephant'],[-4.6,-25.5,-pi2,'tiger'],[3.6,-24.5,pi2,'pheasant']]){const f=frame(x,y,a),m=yard(b,f);for(const s of signs)m.box(s*.42,0,.05,.05,.02,1.5,0x3d5148,56);m.plaque(0,.03,.95,1.1,.66,{back:0xe9efe6,frame:0x3f8d62,rows:7,seed:x+y});m.panel(.3,.06,.34,1.24,.26,0xd9b44a);animal(b,f,n,.3,.066,1.27,.13)}
  for(const [x,v,a] of [[-4.4,-17,pi2],[-4.4,-22.6,pi2],[3.5,-16.6,-pi2],[3.5,-27,-pi2]])yard(b,frame(x,v,a)).bench(0,0,1.7,.02);
  const n=yard(b,frame(0,-19));n.birds(1.2,2,.09,9,1.3,3);for(const [x,v] of [[-2.6,-3],[-2.6,7]]){n.box(x,v,.44,.44,.09,.7,0x2f7f5a,50);n.box(x,v,.5,.5,.76,.08,0x23614a,50)}
}
const pi2=Math.PI/2
layers(centralZoo,[[p(-2,gate+3),13,20,gateway],[p(-2,-14),10,16,inside_]])
centralZoo.visitors=[someone(p,-9.2,2.6,'sort',{turn:Math.PI}),someone(p,-5.9,2.9,'call',{turn:.4}),someone(p,-5.2,4,'talk',{kind:'C01',turn:Math.PI}),someone(p,-6.8,4.2,'photo',{kind:'C03',turn:Math.PI}),someone(p,-2.5,1.6,'photo',{turn:Math.PI}),someone(p,3.2,1.6,'talk',{turn:2}),someone(p,3.9,1,'talk',{turn:-1}),
  someone(p,-4.35,-16.7,'talk',{seat:.45,level:.02,turn:pi2*-1}),someone(p,-4.35,-17.4,'tea',{seat:.45,level:.02,turn:-pi2}),someone(p,3.45,-16.4,'read',{seat:.45,level:.02,turn:pi2}),someone(p,3.3,-20.6,'offer',{turn:-pi2}),someone(p,1.6,-11,'phone')]
