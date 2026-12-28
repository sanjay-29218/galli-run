// Janma Dyo, 111984917. The east processional axis points down footway
// 1159188304. Keep the four sides of the paved parikrama (1547755132) clear.
import {precinct} from './golden-temple.js'
import {statue,withStatues} from '../statues.js'
import {prayerWheel} from '../life-wheels.js'

const site=precinct(120.085,-74.655,.297),{p,block,frame,steps,solids,floor}=site
const pi=Math.PI,signs=[-1,1],gold=0xe9b856,copper=0xba8549,wood=0xa57d62,ash=0x887b6e,stone=0xd4c9b6
const east=frame(0,0,-pi/2)
steps.push([1.6,.3,31,19.82,.081,0xe3d2bb,54],[-.2,10.92,23,1.42,.08,0xcab9a8,54])
for(let i=0;i<3;i++)steps.push([0,0,11.24-i*.65,11.24-i*.65,.26+i*.18,stone,54])
block(0,0,8.82,8.82)
const columns=[[7.89,1.87,3.04],[9.97,3.32,4.17],[8.56,5.43,2.43]]
const votives=[[-10.5,-4.8,1.1],[-9.3,-2.82,.77],[-11.56,-2.47,.95],[5.83,7.03,.82],
  [-4.74,6.94,1.04],[6.99,-5.38,.77],[9.08,-5.67,1.13],[2.5,10.92,.83]]
for(const [x,z,k] of votives)block(x,z,1.55*k,1.55*k)
for(const s of signs){
  for(const [x,z] of columns)block(x,s*z,1.02,1.02)
  block(15.98,-.81+s*2.08,1.23,1.13)
}
// Stone votives in the two neighbouring courts. Lotus drum, seated figure,
// bell-shaped dome, stepped harmika and tapered pinnacle.
export function votive(b,f,k,detail,light=false){
  const at=f(0,0),col=light?0xf2eadd:0xa49988,id=light?51:53
  function slab(w,y,h,c,r=1){b.box(...at,w*k,w*k,.081+y*k,h*k,c,f.a,id,54,r)}
  slab(1.55,0,.21,col)
  slab(1.37,.21,.41,col,.8)
  slab(1.22,.62,.14,col)
  slab(.87,.76,.84,col)
  if(!detail){
    slab(1.1,1.6,.52,col,.36)
    b.drum(...at,.081+2.12*k,.22*k,.76*k,copper,56,0,8)
    return
  }
  slab(1.17,.34,.085,ash)
  slab(.99,.78,.1,stone)
  slab(1.06,1.48,.125,col)
  const turn=(profile,c,t)=>b.lathe(...at,profile.map(([r,h])=>[r*k,.081+h*k]),c,t,24)
  turn([[.53,1.6],[.58,1.69],[.45,1.74],[.435,1.88],[.37,2.02],[.25,2.11],[.17,2.14]],col,id)
  turn([[.19,2.13],[.24,2.22],[.16,2.26],[.075,2.61],[.12,2.7],[0,2.92]],light?gold:ash,light?56:53)
  b.wall(f(-.31*k,.45*k),f(.31*k,.45*k),.081+.88*k,.081+1.48*k,0x423632,30)
  statue(b,'buddha',f(0,.5*k),.081+.88*k,f.a,.316*k,light?copper:stone,light?56:53,2,true)
}

// The copper sheets turn up at each hip. The deep eaves have a dark soffit,
// exposed rafter ends and alternating pierced and solid pendants.
function roofSide(b,f,d,w,neck,y,rise,wall){
  const n=d?(w>5?16:10):4,m=d?4:2
  function roof(t,r){
    const u=w+(neck-w)*r
    return [f(u*t,u),y+rise*(.56*r+.44*r*r)+.35*t**8*(1-r)]
  }
  for(let i=0;i<n;i++){
    const l=2*i/n-1,r=l+2/n,[a,h]=roof(l,0),[q,H]=roof(r,0)
    const sheet=[0xc7af86,0xc1a278,0xd0b78e,0xbbaa88,0xd0b08a][i%5]
    b.quad([[a,h-.18],[q,H-.18],[q,H],[a,h]],gold,28,3)
    for(let j=0;j<m;j++){
      const A=roof(l,j/m),B=roof(l,(j+1)/m)
      b.quad([A,roof(r,j/m),roof(r,(j+1)/m),B],sheet,56,1,1)
      if(d)b.beam(A[0],B[0],A[1]+.065,B[1]+.065,i?.046:.135,i?0x927351:gold,56)
    }
    const inner=t=>[f(wall*t,wall),y-.32]
    b.quad([[a,h-.17],[q,H-.17],inner(r),inner(l)],wood,30,2,2)
    if(!d)continue
    b.beam(a,q,h-.17,H-.17,.095,wood,27)
    const t=(l+r)/2,H0=(h+H)/2
    b.beam(f(t*wall,wall-.12),f(t*(w-.34),w-.34),y-1.54,H0-.14,.15,wood,27)
    b.beam(f(t*wall,wall),f(t*w,w),y-.26,H0-.12,.12,0xb38766,30)
    for(const s of signs){
      const x=w*t+.14*s
      const tip=H0-(i%2?.43:.71)
      b.quad([[f(x-.102,w+.028),tip],[f(x+.102,w+.028),tip],[f(x+.06,w),H0-.16],[f(x-.06,w),H0-.16]],gold,32)
      b.quad([[f(x-.1,w+.028),tip],[f(x,w+.036),tip-.1],[f(x+.1,w+.028),tip],[f(x,w+.028),tip+.07]],copper,56)
    }
  }
  if(d)b.beam(f(-w,w),f(-w-.16,w+.16),y+.39,y+.82,.12,gold,56)
}

function* draw(b,d){
  const {masonry,box,roof}=site.tools(b,d)
  masonry(0,0,8.65,8.65,.62,5.25,0x8f7054,30)
  masonry(0,0,4.74,4.74,5.76,3.46,0xbb7a59,37)
  for(const [y,w,h,c,id] of [[.62,8.86,.32,ash,53],[3.54,8.96,.28,copper,28],[4,8.84,.21,wood,27],[6.91,5,.23,copper,28],[8.2,5,.31,wood,27]]){
    masonry(0,0,w,w,y,h,c,id)
  }
  for(let j=0;j<4;j++){
    const f=frame(0,0,(j-1)*pi/2)
    roofSide(b,f,d,6.02,2.34,4.82,2.1,4.32)
    roofSide(b,f,d,4.02,.36,8.93,1.3,2.34)
    yield
    if(!d)continue
    // The diamond screen is finer than the timber lattice of the clerestory.
    for(const s of signs){
      b.wall(f(s*1.48,4.354),f(s*4.33,4.354),.95,3.58,0xb39573,29,3.5,3.2)
      for(let i=0;i<8;i++){
        const q=f(s*(1.68+i*.34),4.43)
        b.blob(...q,3.72,.116,.125,.066,i%2?copper:gold,32,7,f.a)
      }
    }
    // Carved uprights and door leaves behind the metal screen.
    for(const x of [-4.22,-3,-1.62,1.62,3,4.22]){
      box(f,x,4.34,.155,.17,.86,3.09,copper,27)
      box(f,x,4.37,.24,.18,3.26,.28,gold,32)
    }
    box(f,0,4.37,2.72,.13,.62,2.94,0x53392c,30)
    for(const s of signs){
      box(f,1.22*s,4.48,.21,.25,.62,2.68,gold,32)
      box(f,1.43*s,4.41,.1,.18,.62,2.68,ash,27)
      box(f,.55*s,4.47,1.02,.11,.68,2.3,0xac9060,29)
      for(let i=0;i<5;i++)prayerWheel(b,f(s*(1.98+.456*i),4.54),1.18,.174,.46)
      for(const y of [1.01,1.7])box(f,s*2.93,4.56,2.68,.39,y,.104,wood,30)
      box(f,1.34*s,2.39,1.3,.12,7.2,.92,wood,29)
    }
    box(f,0,4.53,3.16,.32,3.02,.27,gold,28)
    for(let i=0;i<16;i++){
      const segment=j=>[f(1.42*Math.cos(j*pi/16),4.59),3.25+.71*Math.sin(j*pi/16)]
      const [a,h]=segment(i),[q,H]=segment(i+1)
      b.beam(a,q,h,H,.165,i%3?gold:copper,32)
    }
    statue(b,'mask',f(0,4.59),3.02,f.a,.36,gold,56,2,true)
    for(const s of signs){
      const q=f(s*.88,4.82)
      b.lathe(...q,[[.14,.62],[.19,.73],[.048,.84],[.042,1.12],[.24,1.21],[.22,1.27],[0,1.27]],copper,56,24)
      b.drum(...q,1.27,.043,.135,0xffbe58,89,0,8)
    }
    yield
  }
  b.lathe(...p(0,0),[[.54,10.19],[.52,10.43],[.34,10.51],[.28,10.78],[.42,10.94],[.27,11.21],[.12,11.47],[.21,11.57],[.055,11.7],[0,12.17]],gold,56,d?28:10)
  if(d){
    for(const s of signs)b.beam(east(s*.87,.92),p(0,0),10.16,11.75,.07,gold,56)
    // The long gilt pataka drops from the crown, folds over both roofs.
    for(const s of signs){
      b.beam(east(s*.45,4.16),east(s*.39,6.32),9.03,4.88,.039,copper,56)
      b.beam(east(s*.45,4.16),p(0,0),9.03,11.75,.039,copper,56)
    }
    const ribbon=[[.1,11.86],[4.2,9.04],[6.33,5.01],[6.34,3.66]]
    for(let i=1;i<ribbon.length;i++){
      const [u,y]=ribbon[i-1],[v,h]=ribbon[i]
      b.quad([[east(-.133,v),h],[east(.133,v),h],[east(.133,u),y],[east(-.133,u),y]],0xc29958,32,1,6)
      for(const s of signs)b.beam(east(s*.16,u),east(s*.16,v),y,h,.04,gold,56)
    }
  }
  for(const s of signs){
    for(const [x,z,h] of columns){
      const q=p(x,s*z)
      box(p,x,s*z,1.02,1.02,.081,.35,stone,53)
      b.lathe(...q,[[.5,.43],[.39,.56],[.31,.64],[.23,h-.63],[.37,h-.54],[.33,h-.45],[.48,h-.32],[.49,h-.12],[.41,h],[0,h]],ash,53,d?24:7)
      if(!d)continue
      statue(b,x>9?'king':x>8?'singha':'garuda',q,h,east.a+pi,.42,copper,56,1,true)
      for(let i=0;i<14;i++){
        const a=i*pi/7
        b.blob(...p(x+.406*Math.cos(a),s*z+.406*Math.sin(a)),h-.22,.089,.158,.089,0xa89270,53,6)
      }
      if(x<=8.5||x>9){
        for(const t of signs)box(p,x,s*z+t*.42,.035,.035,h-.16,1.3,ash,56)
        b.lathe(...q,[[.63,h+.99],[.6,h+1.14],[.3,h+1.22],[.105,h+1.27],[0,h+1.49]],0xab9471,56,24)
      }
      yield
    }
  }
  for(const [x,z,k] of votives){
    votive(b,frame(x,z,Math.atan2(x,-z)),k,d)
    yield
  }
  // East entrance. A free span follows the slight bend of the footway.
  for(const s of signs){
    const z=-.81+s*2.08
    masonry(15.98,z,1.23,1.13,.081,.63,stone,53)
    masonry(15.98,z,.92,.83,.71,2.76,0xf1b99b,37)
    for(const y of [.74,2.92,3.29])box(p,15.98,z,1.12,1.05,y,.18,copper,28)
  }
  masonry(15.98,-.81,1.28,5.36,3.42,.56,wood,27)
  roof(15.98,-.81,3.12,6.52,3.95,1.01,.08,0,58,0xcba791)
  if(d){
    for(const s of signs)for(const t of signs)box(p,15.98+s*.5,-.81+t*1.68,.17,.18,.63,2.81,wood,27)
    for(const s of signs){
      box(p,16.16,s*2.08-.81,.64,.71,4.43,.36,ash,53)
      statue(b,s>0?'singha':'singhini',p(16.23,s*2.08-.81),4.79,east.a,.35,stone,53,2)
    }
  }
}
export const janaBahal={name:'Seto Machhindranath',ne:'सेतो मच्छिन्द्रनाथ',at:p(0,0),radius:23,ids:[111984917],
  noStreetProps:(x,z,r=0)=>Math.hypot(x-120.085,z+74.655)<13+r,
  floor,solids,draw:withStatues(draw,45000),stops:[[...p(18.7,-.69),'Jana Bahal gate'],[...p(-5.96,8.6),'Stone chaityas']]}
