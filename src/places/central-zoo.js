import {inscription} from './patan-lettering.js'
// 170567189 is the public east entrance. Its end meets the loop around
// 52768050. Keep the engine's water, boat exclusion and all mapped paths.
import {court,signs} from './bhaktapur-craft.js'
import {withStatues} from '../statues.js'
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
    inscription(b,p,'CENTRAL ZOO',0,gate+.21,6.59,.092,red,true)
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
export const centralZoo={name:'Central Zoo',ne:'सदर चिडियाखाना',at:p(-34,-94),radius:151,ids:[170557634],noStreetProps:(x,z)=>Math.hypot(x-266,z-3653)<55,solids,floor,
  stops:[[...p(-7.7,3.7),'East gate'],[...p(-36,-68.5),'Boating pond']],trees,draw:withStatues(draw,30000)}
