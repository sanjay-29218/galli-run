// Garden plants of the warm valley, from curved leaf cards (src/crops.js): bougainvillea over
// walls, banana, papaya, poinsettia, flower beds. Cards must come after the solid part of a
// tile, so houses and yards only leave a note (`later`) and src/pokhara/land.js plants them.
import {card} from '../crops.js'
import {tint} from '../batch.js'
const LEAF=[.55,.98,.6]
export function later(b,fn){(b.plants??=[]).push(fn)}
const roll=s=>{let n=Math.imul(s|0,374761393)+668265263|0;n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
// One broad leaf or petal: `u` negative picks the round leaf of the crop shader.
const leaf=(b,x,z,y,az,tilt,len,wid,droop,col,seed,segs=1,prof=[.8,.8],bend=.8)=>{const u=-3-seed%180;card(b,x,z,y,az,tilt,len,wid,droop,.04,u-.001,u-.999,segs,prof,col,110,bend)}
// A spray of many small leaves on one card, for full foliage at little cost.
const spray=(b,x,z,y,az,tilt,len,wid,droop,col,seed,n)=>{const u=-3-seed%170;card(b,x,z,y,az,tilt,len,wid,droop,.1,u,u-n,1,[1,1.15],col,110,.8)}

const BLOOM=[0xe2358f,0xd62a7c,0xf0559f,0xc4327f,0xf08a3c,0xefe3ea]
export function bougain(b,at,u,y0,y1,w,seed,hang=false){
  const c=BLOOM[seed%9<6?seed%4:seed%9-4>5?0:seed%9<8?4:5],H=y1-y0
  const [ax,az]=at(0,0),[bx,bz]=at(0,1),out=Math.atan2(bx-ax,bz-az)
  if(!hang){const [x,z]=at(u,.12);for(let i=0;i<3;i++)b.beam(at(u+.06*i,.1),at(u+(i-1)*.25,.16),0,y0+H*.55,.045,0x6d5642)}
  const n=Math.round(20+H*w*7)
  for(let i=0;i<n;i++){
    const r=roll(seed*31+i*7),q=roll(seed+i*131),t=Math.sqrt((i+.5)/n)
    // Narrow at the foot, a heavy cushion at the top.
    const y=y0+H*(hang?1-q:.18+.82*t*(.82+.25*q)),spread=w*(hang?1:.35+.65*t),x=u+(r-.5)*spread*1.7*(.55+.45*roll(seed*7+i*29))
    const [X,Z]=at(x,.1+.42*roll(i+seed*3)*(hang?.6:t)),bloom=roll(i*17+seed)<(t>.35||hang?.72:.3)
    const col=bloom?tint(c,.82+.3*q):tint(0x6f9a48,.8+.35*r)
    spray(b,X,Z,y-.24,out+(r-.5)*1.1,.3+q*.62,.46+.3*q,.62+.3*r,.24,col,seed+i*11,5)
  }
}
const PETAL=[0xf2b32a,0xe2562f,0xd94f8c,0xf4efe2,0xc83a3a,0x9a5fb5]
export function bed(b,at,u,v,d0,d1,seed){
  b.flat([at(u,d0),at(v,d0),at(v,d1),at(u,d1)],.045,0x8a6a4c,46)
  for(const [p,q] of [[at(u,d1),at(v,d1)],[at(u,d0),at(u,d1)],[at(v,d0),at(v,d1)]])b.beam(p,q,.13,.13,.09,0xb5674a,42)
  const n=Math.min(22,Math.round((v-u)*3.4))
  for(let i=0;i<n;i++){
    const r=roll(seed+i*13),q=roll(seed*3+i),[x,z]=at(u+.1+(v-u-.2)*(i+.5)/n,d0+.12+(d1-d0-.25)*r),h=.22+.5*q
    for(let k=0;k<2;k++)spray(b,x,z,.03,r*6.3+k*2.6,.22,h,h*.95,.05,tint(0x6b9445,.8+.4*r),seed+i*5+k,4)
    if(q>.25)spray(b,x,z,h*.55,r*6.3+1,.5,h*.62,h*.72,.1,PETAL[(seed+(i>>2))%6],seed+i*9,4)
  }
}
export function banana(b,x,z,s,seed){
  const stems=2+seed%3
  for(let k=0;k<stems;k++){
    const a=k*2.3+seed,r=k?.5+.3*roll(seed+k):0,X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r,H=s*(k?1.1+1.1*roll(seed*3+k):2.3)
    b.drum(X,Z,-.05,.115*s,H,0x7f8c50,42,.06*s,9);b.drum(X,Z,-.02,.125*s,H*.22,0x7c7548,42,.108*s,9)
    // Old leaves hang dry against the stem.
    for(let i=0;i<(k?1:3);i++)leaf(b,X,Z,H*(.86-.06*i),i*2.1+seed*1.7,2.45,H*.42,.2*s,.35,tint(0x9b8050,.8+.12*i),seed+i*19,2,[.6,1,.5],.7)
    const n=k?6:9
    for(let i=0;i<n;i++){
      const az=i*2.4+seed,t=.16+.82*(i/n),L=s*(1.9+.7*roll(seed+i*3))*(k?.7:1)
      leaf(b,X,Z,H-.12+.02*i,az,t,L,L*.3,.5+.42*t,tint([0x5f8a3a,0x527d36,0x769a44][i%3],.8+.3*roll(i+seed)),seed+i*7,4,[.35,1,1.05,.9,.45],.9)
    }
    if(!k&&seed%3===0){
      // The bunch and its purple bud.
      const [u,v]=[X+Math.sin(seed)*.36,Z+Math.cos(seed)*.36]
      b.beam([X,Z],[u,v],H,H-.18,.05,0x7d8c4a);b.drum(u,v,H-.72,.1,.5,0xb9c25a,42,.17,7);b.drum(u,v,H-1.02,.02,.24,0x7a2f4a,42,.07,6);b.beam([u,v],[u+.01,v],H-.8,H-.72,.03,0x7d8c4a)
    }
  }
}
export function papaya(b,x,z,s,seed){
  const H=s*3.1
  b.drum(x,z,-.05,.1*s,H,0xa79c82,42,.06*s,7)
  for(let i=0;i<11;i++){
    const az=i*2.4+seed,t=.6+.75*(i/11),L=.85*s,X=x+Math.sin(az)*Math.sin(t)*L,Z=z+Math.cos(az)*Math.sin(t)*L,Y=H+Math.cos(t)*L*.75
    b.beam([x,z],[X,Z],H-.05,Y,.022,0x9fae62)
    for(let k=-2;k<=2;k++)leaf(b,X,Z,Y,az+k*.62,1.25+.2*Math.abs(k),.55*s,.27*s,.2,tint(0x5d8a3c,.82+.05*(i%5)),seed+i*5+k+2)
  }
  for(let i=0;i<7;i++){const a=i*2.4;b.blob(x+Math.sin(a)*.14*s,z+Math.cos(a)*.14*s,H-.28-.07*i,.075,.13,.075,i%4?0x7f9a45:0xe0a13c,42,6)}
}
export function poinsettia(b,x,z,s,seed){
  const n=11
  for(let i=0;i<n;i++){
    const a=i*2.4+seed,r=.45*s*Math.sqrt((i+.4)/n),X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r,Y=s*(1.75-.9*(i/n)*(i/n)+.15*roll(i+seed))
    if(i<5)b.beam([x+.05*i-.1,z],[X,Z],0,Y,.035,0x7c6a50)
    for(let k=0;k<3;k++)leaf(b,X,Z,Y-.14,a+k*2.1+.5,1.15,.34*s,.19*s,.12,tint(0x54803f,.9+.1*(i%3)),seed+i*3+k)
    for(let k=0;k<5;k++)leaf(b,X,Z,Y,a+k*1.257,1.32,.3*s,.15*s,.08,tint(0xd92f2c,.88+.07*(k%3)),seed+i*7+k)
  }
}
export function tuft(b,x,z,s,seed,col=0x7da34e){
  for(let k=0;k<4;k++)spray(b,x,z,-.02,k*1.6+seed,.3+.12*k,s,s*1.1,.12,tint(col,.85+.1*k),seed+k*13,5)
}
