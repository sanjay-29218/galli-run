// Shri Gha Bihar. OSM shrine 732171321 is the circular drum, not the
// rectangular brick substructure. Align the east stair with the street.
import {precinct} from './golden-temple.js'
import {votive} from './jana-bahal.js'
import {flags} from './charumati.js'
import {statue,withStatues} from '../statues.js'
import {prayerWheel} from '../life-wheels.js'

const site=precinct(74.59,-392.49,.14),{p,frame,block,steps,solids,floor}=site
const pi=Math.PI,gold=0xe3b351,copper=0xba8448,white=0xf5efdf,stone=0xc9bfb2,ink=0x312836,brick=0xe7a488
const signs=[-1,1],base=2.15
const little=[[-12.6,6.7,.84],[-11.2,9.2,1.08],[-13.44,9.73,.72],[-11.07,-6.23,1.17],
  [-12.91,-7.02,.69],[5.12,11.56,.9],[7.4,11.5,.76],[11.22,-6.52,.91]]
for(const [x,z,k] of little)block(x,z,1.55*k,1.55*k)
steps.push([0,-.2,32.6,26.8,.081,0xe0d4c2,54],[0,0,19.94,19.94,1.36,stone,54],[0,0,18.84,18.84,base,stone,54])
for(let i=0;i<11;i++)steps.push([12.78-i*.32,0,.32,2.26,.081+(base-.081)*(i+1)/11,stone,54])
for(const s of signs)block(10.95,1.34*s,3.6,.41)
solids.push(Array.from({length:48},(_,i)=>p(7.43*Math.cos(i*pi/24),7.43*Math.sin(i*pi/24))))
for(const s of signs){
  block(0,s*7.01,2.12,1.64)
  block(s*7.01,0,1.64,2.12)
}
block(-3.4,-14.49,5.04,3.15) // Harati Mata, node 4582884189
block(-10.73,1.14,.96,.96)
const poles=[[-14,-11],[14,-9],[9.28,12.37],[-15,11],[.4,12.86],[-.07,-13.84]]
for(const q of poles)block(...q,.115,.115)

// Painted almond eyes follow the plane of the repoussé box. The nose
// curls like the numeral one. Two nested contours leave a black outline.
function eyes(b,f){
  for(const s of signs){
    for(const [depth,w,r,c] of [[1.577,.68,.237,ink],[1.593,.602,.182,white]]){
      const rim=(i,t)=>[f(s*(.766+w*(2*i/16-1)),depth),10.13+.066*i/16+t*r*Math.sin(i*pi/16)]
      for(let i=0;i<16;i++)b.quad([rim(i,-1),rim(i+1,-1),rim(i+1,1),rim(i,1)],c,42)
    }
    b.blob(...f(s*.734,1.617),10.17,.177,.195,.028,ink,42,16,f.a)
    b.blob(...f(s*.734-.045,1.648),10.22,.039,.042,.012,white,42,8,f.a)
    const brow=i=>[f(s*(.052+1.42*i/16),1.592),10.51+.238*Math.sin(i*pi/16)]
    for(let i=0;i<16;i++){
      const [a,h]=brow(i),[q,H]=brow(i+1)
      b.beam(a,q,h,H,.071,0x273958)
    }
  }
  b.blob(...f(0,1.608),10.69,.102,.102,.034,0xa53a2c,42,12,f.a)
  const curl=[[-.08,10.08],[-.115,10.18],[0,10.26],[.118,10.18],[.087,10.04],[-.1,9.92],[-.121,9.78],[.087,9.65]]
  for(let i=1;i<curl.length;i++)b.beam(f(curl[i-1][0],1.617),f(curl[i][0],1.617),curl[i-1][1],curl[i][1],.051,ink)
}

function* draw(b,d){
  const {box,masonry,roof}=site.tools(b,d),n=d?56:20
  const ring=(a,c,t=56)=>b.lathe(...p(0,0),a,c,t,n)
  // Shadow lines at the weathered stone string courses.
  for(const [w,y,h] of [[19.94,.081,1.36],[18.84,1.36,base]]){
    masonry(0,0,w+.04,w+.04,y,h-y-.15,brick,37)
    masonry(0,0,w+.1,w+.1,h-.2,.08,0x77685d,53)
    if(d)for(let j=0;j<4;j++){
      const f=frame(0,0,j*pi/2)
      for(const s of signs)for(const u of [2.22,6.29,w/2-.21])
        box(f,u*s,w/2,.34,.22,y,h-y-.21,0xcd9275,37)
    }
  }
  for(const s of signs){
    const z=s*1.34
    masonry(9.56,z,.85,.43,.081,2.57,brick,37)
    masonry(12.47,z,.49,.43,.081,.61,brick,37)
    for(const t of signs)b.quad([[p(12.55,z+t*.207),.081],[p(9.5,z+t*.207),.081],[p(9.5,z+t*.207),2.65],[p(12.55,z+t*.207),.69]],brick,37,2,1.5)
    b.beam(p(12.63,z),p(9.33,z),.79,2.89,.19,stone,53)
    b.lathe(...p(9.46,z),[[.22,2.64],[.22,2.84],[.115,2.94],[.17,3.06],[0,3.34]],gold,56,d?24:8)
  }
  if(d)yield
  ring([[7.44,base],[7.42,2.45],[7.4,2.58],[7.39,3.12],[6.67,3.2],[6.66,4.06],[6.82,4.21],[6.71,4.39]],white,51)
  ring([[7.4,2.21],[7.46,2.31],[7.4,2.4]],stone,53)
  ring([[7.38,3.02],[7.45,3.1],[7.39,3.15],[6.78,3.21]],stone,53)
  ring([[6.68,3.12],[6.69,4.02]],0x634e3b,30)
  ring([[6.79,4.29],[6.87,4.36],[6.79,4.47],[6.66,4.48]],gold)
  const dome=t=>[6.67*Math.cos(t),4.43+5.07*Math.sin(t)]
  ring(Array.from({length:d?19:8},(_,i)=>dome(i*pi/(d?36:14))),white,51)
  yield
  box(p,0,0,3.12,3.12,9.16,1.85,gold,56)
  for(const [w,y,h,c,id] of [[3.35,10.92,.15,0x467554,50],[3.49,11.06,.14,0xb13e32,50],[3.67,11.2,.18,white,51],[3.81,11.37,.17,gold,28]]){
    box(p,0,0,w,w,y,h,c,id)
  }
  // Thirteen blackened copper courses framed by gilded bands and ribs.
  for(let i=0;i<13;i++){
    const r=1.79-i*.115,y=11.53+i*.345
    ring([[r,y],[r-.103,y+.35]],i%3?0x614336:0x795341,56)
    if(d||i%2===0)ring([[r+.036,y],[r+.038,y+.049],[r-.022,y+.081]],gold)
    if(i===6)yield
  }
  ring([[.36,16.01],[.31,16.46],[1.21,16.49],[1.23,16.66],[.83,16.99],[.44,17.26],[.22,17.34],[.35,17.62],[.14,17.88],[0,18.46]],gold)
  yield
  for(let j=0;j<4;j++){
    const f=frame(0,0,j*pi/2)
    box(f,0,6.91,2.14,1.47,base,2.53,0x937151,53)
    for(let k=0;k<3;k++)box(f,0,6.98,2.74-k*.66,1.88-k*.45,4.67+k*.31,.346,k===1?copper:gold,56,56,.65)
    if(!d)continue
    eyes(b,f)
    for(let k=0;k<3;k++){
      const w=2.84-k*.66
      box(f,0,7,w,2.03-k*.45,4.68+k*.31,.091,0x886648,28)
      for(const s of signs)b.beam(f(s*w/2,7.95-.23*k),f(s*w*.33,7.56-.18*k),4.79+.31*k,5.07+.31*k,.085,gold,56)
    }
    b.lathe(...f(0,6.98),[[.29,5.56],[.24,5.71],[.126,5.8],[.17,5.94],[0,6.26]],gold,56,24)
    for(let i=-6;i<=6;i++){
      const g=frame(0,0,j*pi/2+i*pi/26)
      if(Math.abs(i)>1)box(g,0,7.418,.24,.07,2.46,.43,i%3?0xb4a789:0xae7560,27)
    }
    for(let i=0;i<22;i++){
      const x=3.44*(i/22-.5)
      b.quad([[f(x,1.77),10.71+.09*Math.sin(i)],[f(x+.14,1.77),10.76+.071*Math.cos(i)],[f(x+.15,1.74),11.09],[f(x,1.74),11.09]],i%3?0x427448:0xb38643,50)
    }
    b.beam(f(0,1.825),f(0,.316),11.53,16.07,.109,gold,56)
    for(const s of signs){
      b.beam(f(s*.78,1.71),f(0,1.61),11.61,12.54,.125,gold,32)
      box(f,.885*s,7.64,.2,.23,base,2.58,gold,27)
      for(const y of [2.37,4.31])box(f,.885*s,7.66,.32,.33,y,.18,copper,32)
    }
    box(f,0,7.665,1.57,.14,base,2.26,0x593631,30)
    box(f,0,7.83,1.72,.68,base,.28,stone,54)
    statue(b,'buddha',f(0,7.83),base+.28,f.a,.87,gold,56,1,true)
    for(let i=0;i<12;i++){
      const pt=t=>[f(.88*Math.cos(t*pi/12),7.81),4.1+.63*Math.sin(t*pi/12)]
      const [a,h]=pt(i),[q,H]=pt(i+1)
      b.beam(a,q,h,H,.116,copper,32)
    }
    yield
    for(let i=-10;i<=10;i++){
      const g=frame(0,0,j*pi/2+i*pi/44)
      if(Math.abs(i)<3)continue
      if(i%5===0)box(g,0,6.8,.185,.29,2.92,1.21,white,51)
      else prayerWheel(b,g(0,6.829),3.23,.185,.65)
    }
    for(const y of [3.08,3.935]){
      const pt=i=>frame(0,0,j*pi/2+i*pi/44)(0,6.91)
      for(let i=2;i<20;i++)b.beam(pt(i),pt(i+1),y,y,.091,0x455953,56)
    }
    yield
  }
  // Northern side shrine with a recessed red grille and white flanks.
  masonry(-3.4,-14.49,5.04,3.15,.01,3.451,0xf0cbb3,37)
  masonry(-3.4,-14.49,5.2,3.2,3.43,.22,woodTint,27)
  roof(-3.4,-14.49,6.52,4.53,3.58,1.22,.13,0,58,0xe5b592)
  box(p,-3.4,-12.85,2.19,.18,.17,2.75,0x914538,29)
  if(d){
    for(const s of signs){
      box(p,-3.4+s*1.15,-12.71,.23,.32,.09,2.98,copper,27)
      box(p,-3.4+s*1.81,-12.86,1,.16,1.31,1.33,woodTint,29)
    }
    box(p,-3.4,-12.64,2.97,.44,2.91,.35,gold,28)
    statue(b,'mask',p(-3.4,-12.46),2.36,p.a,.42,gold,56,2,true)
  }
  for(const [x,z,k] of little){
    votive(b,frame(x,z,Math.atan2(x,-z)),k,d,k>1||x>0)
    yield
  }
  // The characteristic open stone lantern with a pair of seated figures.
  const x=-10.73,z=1.14
  box(p,x,z,1,1,.081,.52,stone,53)
  box(p,x,z,.47,.47,.601,3.42,stone,53)
  for(const y of [4,5.36])box(p,x,z,1.16,1.16,y,.17,stone,53)
  for(const s of signs)for(const t of signs)box(p,x+.44*s,z+.44*t,.105,.105,4.16,1.22,stone,53)
  if(!d)return
  statue(b,'king',p(x,z),4.17,p.a-pi/2,.478,0x695e50,53,1,true)
  statue(b,'buddha',p(x,z),5.53,p.a-pi/2,.52,gold,56,1,true)
  for(let i=0;i<32;i++){
    const q=frame(0,0,i*pi/16)(0,1.18)
    b.drum(...q,16.24+.08*Math.sin(i),.043,.33,copper,56,.024,5)
  }
  yield
  for(const q of poles){
    b.drum(...p(...q),.01,.054,5.33,ashTint,56,.034,8)
    const len=Math.hypot(...q)
    flags(b,p(q[0]*1.14/len,q[1]*1.14/len),p(...q),16.55,5.31,37)
    yield
  }
}
const woodTint=0x9d735b,ashTint=0x877567
export const kathesimbhu={name:'Kathesimbhu Stupa',ne:'काथेसिम्बु स्तूप',at:p(0,0),radius:24,ids:[732171321],solids,floor,
  stops:[[...p(14.55,0),'East stair'],[...p(-12,2.3),'Chaitya court']],draw:withStatues(draw,45000)}
