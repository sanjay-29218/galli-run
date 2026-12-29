// Daily life round the great stupa, in sectors that are only built close by:
// goods hung out before the shops, roof cafes, the porches of the monastery,
// lamp tables, the pigeon corner, tall flags and the crowded main gate.
import {statue,withStatues} from '../statues.js'
import {signs} from './ktm-craft.js'
import {wisps} from './smoke.js'
import {lampRows,limb,looseShoes,stall} from './devotion.js'

const X=5224.5,Z=-1715.4,angle=.16,pi=Math.PI,tau=2*pi
const world=(x,z,a)=>{const c=Math.cos(a),s=Math.sin(a);return Object.assign((i,j)=>[x+c*i-s*j,z+s*i+c*j],{a})}
const P=(u,v)=>world(X,Z,angle)(u,v)
const at=(u,v,a)=>world(...P(u,v),angle+a)
const box=(f,w,d)=>[f(-w/2,-d/2),f(w/2,-d/2),f(w/2,d/2),f(-w/2,d/2)]
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)}
const gold=0xe0ab48,brass=0xc9973f,dark=0x4a342b,iron=0x4d4f52
const silks=[0x2f56a8,0xf4f1e6,0xc7323a,0x2b8a57,0xf0c235]
const cloth=[0x7e2733,0xc98a34,0x2d5f73,0xb8543a,0x5b3f63,0xe3d7bf,0x3f7255,0x9d2b48]

// Open ground, checked against the mapped lanes and walls.
// The flocks of animals.js feed at these points inside the wall.
const pigeons=[[5182,-1729],[5224,-1671],[5237,-1669],[5269,-1708]]
const corn=[[5161.8,-1706,-pi/2],[5161.8,-1703.2,-pi/2],[5163.4,-1725.2,.35]]
const stalls=[[5279.3,-1709.8,.9,'puja',2,'umbrella'],[5274.6,-1694.4,2.2,'beads',3,'umbrella'],[5160.4,-1686.8,-1,'brass',0,'umbrella'],[5265.6,-1761.6,2.6,'flower',4,'umbrella']]
const masts=[[5277.6,-1705.6],[5277.2,-1713.4],[5160.4,-1692.4],[5162.3,-1729.6]]
const lamphouse=[5278.3,-1700.4,.1]
const gate=world(5205.77,-1632.75,.315)
const pillars=[[-4.72,.35],[4.72,.35]]
export const ringSolids=[
  ...corn.map(([x,z,a])=>box(world(x,z,a),1.9,1.1)),
  ...stalls.map(([x,z,a])=>box(world(x,z,a),2.2,.95)),
  ...masts.map(([x,z])=>box(world(x,z,0),.62,.62)),
  box(world(...lamphouse),3.3,4.9),
  ...pillars.map(([u,v])=>box(world(...gate(u,v),gate.a),.86,.86))
]
export const visitors=[]
{
  const look=(x,z,tx,tz,type)=>visitors.push({x,z,type,yaw:Math.atan2(tx-x,-(tz-z))})
  // Feeding the pigeons, buying corn, pictures of the eyes, lamps to light.
  look(5181.1,-1726.1,5182,-1729,'offer');look(5184.4,-1727.2,5182,-1729,'photo');look(5226.6,-1669.6,5224,-1671,'offer')
  look(5163.4,-1706.1,5161.8,-1706,'offer')
  for(const [x,z,t] of [[5167.2,-1693.6,'photo'],[5166.3,-1690.4,'photo'],[5206.4,-1655.9,'photo'],[5272.4,-1690.2,'photo'],[5271.6,-1691.4,'talk']])look(x,z,X,Z,t)
  look(5276.1,-1701.8,5278,-1701.6,'offer');look(5276.2,-1699.4,5278,-1699.4,'offer');look(5278.2,-1708.9,5279.3,-1709.8,'offer')
  look(5166.1,-1688.4,5165.3,-1687.6,'talk');look(5165.2,-1687.5,5166.1,-1688.4,'listen')
}

// ---- goods ---------------------------------------------------------------
function scroll(b,f,u,v,y,w,h,k){
  // Painting in a brocade mount, a yellow silk veil rolled above it.
  const p=(d,l,r,lo,hi,c,id=50)=>b.wall(f(u+l*w,v+d),f(u+r*w,v+d),y+lo*h,y+hi*h,c,id)
  p(0,-.5,.5,0,1,[0x1f3560,0x6d1f2a,0x24513f,0x352447][k%4])
  p(.006,-.36,.36,.2,.87,0xd9a441,28);p(.012,-.31,.31,.235,.835,[0x182f4d,0x16463d,0x7a2a22,0x2a2140][(k*3+1)%4])
  const disc=(x,t,r,c,d,n=9)=>{for(let i=0;i<n;i++){const q=j=>[f(u+(x+r*Math.cos(j*tau/n))*w,v+d),y+t*h+r*w*Math.sin(j*tau/n)];b.quad([[f(u+x*w,v+d),y+t*h],q(i),q(i+1),[f(u+x*w,v+d),y+t*h]],c,50)}}
  if(k%2){ // mandala
    disc(0,.535,.27,0xe2b04c,.016);disc(0,.535,.22,0xb3352e,.02);disc(0,.535,.15,0x2b6d86,.024,4);disc(0,.535,.06,0xf3dfab,.028,6)
  }else{ // seated figure in an aureole
    disc(0,.5,.24,0x2f8168,.016);disc(0,.47,.15,[0xc9682c,0xe0b25a,0x3b67a5][k%3],.02,3);disc(0,.62,.085,0xe5b98a,.024,7);disc(0,.33,.17,0xe39aa0,.02,6)
    for(const s of signs)disc(s*.22,.75,.055,0xe8d9b4,.02,5)
  }
  p(.014,-.06,.06,.02,.2,0xe7bd56,28)
  b.box(...f(u,v+.01),w*1.12,.035,y-.02,.035,dark,f.a,30,30);for(const s of signs)b.box(...f(u+s*w*.57,v+.01),.04,.05,y-.028,.05,gold,f.a,56,56)
}
function bowls(b,f,u,w,k){
  const red=[0x8d2a33,0x31415f,0x6b2f4c][k%3],n=Math.floor(w/.25)
  for(const [v,h,d] of [[.17,.74,.26],[.42,.46,.26]]){
    b.box(...f(u,v),w,d,.03,h-.03,red,f.a,50,50)
    for(let i=0;i<n;i++){
      const r=.055+.06*hash(i*3+k+v),x=u-w/2+.13+i*(w-.26)/(n-1),c=[0xc8923c,0xa97434,0x7c5a34,0xddb055][Math.floor(hash(i+k*7+v)*4)]
      b.drum(...f(x,v),h,r*.6,r*.95,c,56,r,7);b.drum(...f(x,v),h+r*.96,r*.86,.001,0x5a3d20,56,r*.86,7)
    }
  }
  // The large one, with its felt mallet, on a cushion.
  b.blob(...f(u+w*.33,.66),.07,.17,.06,.17,0xc7762c,50,7,0,1);b.lathe(...f(u+w*.33,.66),[[.08,.12],[.16,.19],[.19,.32],[.17,.32],[0,.2]],0xc18a3a,56,11,.6)
  limb(b,f(u+w*.33+.2,.66),.28,f(u+w*.33+.02,.7),.35,.025,.017,0xa8563a,50,5)
}
function strings(b,f,u,w,y,k){
  // Rolled strings of prayer flags, hanging the way the shops hang them.
  const n=Math.floor(w/.3)
  for(let i=0;i<n;i++){
    const x=u-w/2+.15+i*(w-.3)/Math.max(1,n-1),m=4+Math.floor(hash(i+k)*4)
    for(let j=0;j<m;j++){const t=y-.2*j,s=.02*Math.sin(j*2+i),c=silks[(j+i)%5];b.quad([[f(x-.11+s,.17+.05*(j%2)),t-.23],[f(x+.11+s,.2),t-.215],[f(x+.1,.15),t],[f(x-.1,.15),t]],c,50,.3,.3)}
  }
}
function shawls(b,f,u,w,y,k){
  b.box(...f(u,.2),w,.03,y,.03,iron,f.a,56,56)
  const n=Math.floor(w/.2)
  for(let i=0;i<n;i++){
    const x=u-w/2+.1+i*(w-.2)/Math.max(1,n-1),l=.95+.45*hash(i*3+k),c=cloth[(i*3+k)%8]
    b.quad([[f(x-.09,.27),y-l],[f(x+.09,.23),y-l+.03],[f(x+.085,.2),y+.02],[f(x-.085,.2),y+.02]],c,50)
    b.quad([[f(x-.092,.275),y-l+.14],[f(x+.092,.235),y-l+.17],[f(x+.092,.234),y-l+.22],[f(x-.092,.274),y-l+.19]],0xe0b65c,28,2)
  }
  for(let i=0;i<6;i++)b.box(...f(u-w*.3+(i%3)*w*.3,.24),w*.26,.34,.42+.1*(i>2),.09,cloth[(i*5+k)%8],f.a+.05*(i%2),50,50)
  b.box(...f(u,.24),w*.95,.4,.03,.39,0x7b5636,f.a,30,30)
}
function incense(b,f,u,w,k){
  // Crates of incense, juniper powder and wicks, and hand prayer wheels.
  for(let i=0;i<3;i++){
    const x=u+(i-1)*w*.32
    b.box(...f(x,.25),w*.3,.42,.03,.5,[0x9d7347,0x7f5b3a,0xa98055][i],f.a+.04*(i-1),30,30)
    if(i===1)for(let j=0;j<9;j++)limb(b,f(x-.13+.033*j,.22+.04*(j%3)),.5,f(x-.17+.042*j,.2+.06*(j%3)),.86,.012,.012,[0x7b2f2a,0xb58a3a,0x3f5b42][j%3],50,4)
    else for(let j=0;j<4;j++)b.box(...f(x-.11+.22*(j%2),.17+.18*(j>1)),.19,.15,.53,.06+.05*hash(j+k),cloth[(j*3+k+i)%8],f.a,50,50)
  }
  for(let i=0;i<4;i++){
    const p=f(u-w*.3+i*w*.2,.13);b.drum(...p,1.02,.013,.24,0x7a4c2c,30,.013,4);b.drum(...p,1.24,.05,.11,i%2?brass:0xb8763c,28,.05,8);b.drum(...p,1.35,.055,.05,gold,56,.006,8)
  }
  b.box(...f(u-w*0,.12),w*.8,.16,.98,.045,0x6d4530,f.a,30,30)
}
export function plant(b,p,y,k,s=1){
  b.lathe(...p,[[.1*s,y],[.15*s,y+.22*s],[.17*s,y+.24*s],[.12*s,y+.22*s]],[0xa85a3a,0x8f4a33,0xd9d3c4][k%3],k%3===2?51:49,8,1)
  for(let i=0;i<11;i++){
    // Leaves: narrow blades that arch out of the pot.
    const a=i*2.4+k,h=(.34+.2*hash(i+k))*s,r=(.13+.12*hash(i*3+k))*s,c=Math.cos(a),d=Math.sin(a),q=(t,e,g)=>[[p[0]+c*r*t-d*e,p[1]+d*r*t+c*e],y+.2*s+g]
    b.quad([q(.5,-.045*s,h*.75),q(.5,.045*s,h*.75),q(.1,.012*s,0),q(.1,-.012*s,0)],[0x7fa650,0x6d9a48,0x9ab85a][(i+k)%3],50);b.quad([q(1.25,-.008,h*.8),q(1.25,.008,h*.8),q(.5,.045*s,h*.75),q(.5,-.045*s,h*.75)],[0x8fb35a,0x7aa64e,0xa6c268][(i+k)%3],50)
  }
  if(k%2)for(let i=0;i<5;i++)b.blob(p[0]+.17*s*Math.cos(i*1.3+k),p[1]+.17*s*Math.sin(i*1.3+k),y+(.4+.06*(i%3))*s,.035*s,.035*s,.035*s,[0xe04a6a,0xf2a42a,0xf3ead8][k%3],50,4,0,1)
}
function menu(b,f,u,k){
  for(const s of signs)b.quad([[f(u-.28,.5+s*.17),.02],[f(u+.28,.5+s*.17),.02],[f(u+.26,.5),.98],[f(u-.26,.5),.98]],0x6b4429,30)
  b.quad([[f(u-.24,.676),.12],[f(u+.24,.676),.12],[f(u+.23,.53),.92],[f(u-.23,.53),.92]],0x23302b,50)
  for(let i=0;i<6;i++){const t=.24+i*.105,w=.1+.1*hash(i+k),v=.672-.185*(t-.12)+.012;b.quad([[f(u-.18,v),t],[f(u-.18+2*w,v),t],[f(u-.18+2*w,v),t+.028],[f(u-.18,v),t+.028]],i===5?0xf0c95c:0xd9ddd4,50)}
}
function front(b,h,i,shop){
  const {f:g,a,w}=shop,f=Object.assign(g,{a}),n=Math.max(1,Math.round(w/3.55)),pitch=w/n
  for(let k=0;k<n;k++){
    const m=(k+.5)*pitch,q=i*3+k,kind=q%5
    // The middle of each bay is the way in. Goods stand either side of it.
    const l=k*pitch+.78,r=(k+1)*pitch-.78
    if(kind===0){scroll(b,f,l-.3,.16,.86,.6,1.5,q);scroll(b,f,l+.4,.17,1.02,.56,1.34,q+1);bowls(b,f,r,1.2,q)}
    else if(kind===1){bowls(b,f,l,1.3,q);strings(b,f,r,1.1,2.35,q)}
    else if(kind===2){shawls(b,f,l,1.25,2.2,q);scroll(b,f,r,.16,.72,.8,1.72,q+1)}
    else if(kind===3){incense(b,f,l,1.3,q);strings(b,f,r,.9,2.4,q);plant(b,f(r+.4,.35),.03,q)}
    else{menu(b,f,l,q);plant(b,f(k*pitch+.25,.32),.03,q);plant(b,f((k+1)*pitch-.3,.32),.03,q+1);shawls(b,f,r-.1,.9,2.25,q)}
    if(q%3===0){ // hanging board across the way
      const p=f(k*pitch+.12,.5);b.box(...p,.06,.95,3.05,.5,cloth[(q*3)%8],a,50,50);b.box(...p,.07,.8,3.24,.06,0xf2e3b8,a,50,50);b.box(...p,.07,.55,3.13,.045,0xf2e3b8,a,50,50);b.box(...f(k*pitch+.12,.45),.03,1.1,3.57,.03,iron,a,56,56)
    }
    if(q%4===1)for(let j=0;j<2;j++)b.box(...f(m+.1*j,.2),.5,.3,.03+.0*j,.05,0x8d8272,a+.1,49,49)
  }
}
function cafe(b,h,i,shop,flames){
  const {f:g,a,w}=shop,f=Object.assign(g,{a}),y=3.28+(h.n-1)*3.12
  const m=Math.max(1,Math.floor(w/2.6))
  for(let k=0;k<m;k++){
    const u=(k+.5)*w/m,v=-1.1-.5*(k%2),p=f(u,v)
    b.drum(...p,y,.05,.72,iron,56,.04,5);b.drum(...p,y+.72,.42,.035,0x9b6a41,30,.42,9)
    for(let j=0;j<3;j++){
      const t=j*tau/3+k,q=f(u+.68*Math.cos(t),v+.68*Math.sin(t)),c=i%2?0x8a5531:0xd8d2c2
      b.box(...q,.4,.4,y+.4,.05,c,a+t,30,30);b.box(...q,.32,.32,y,.4,c,a+t,30,30,.94);b.box(...f(u+.88*Math.cos(t),v+.88*Math.sin(t)),.04,.4,y+.42,.46,c,a+t,30,30)
    }
    for(let j=0;j<3;j++)b.drum(...f(u+.2*Math.cos(j*2.2),v+.2*Math.sin(j*2.2)),y+.755,.03,.09,j?0xf1ede2:0xc3352f,51,.035,5)
    if(i%2){ // sunshade
      b.drum(...p,y+.75,.025,1.55,0xe6e0d2,56,.025,5);const c=cloth[(i*3+k)%8],n=8,r=1.25
      for(let j=0;j<n;j++){const e=o=>[p[0]+r*Math.cos(o*tau/n),p[1]+r*Math.sin(o*tau/n)];b.quad([[e(j),y+2.12],[e(j+1),y+2.12],[p,y+2.52],[p,y+2.52]],j%2?0xf0e7d3:c,50);b.wall(e(j),e(j+1),y+1.97,y+2.12,j%2?0xf0e7d3:c,50)}
    }
  }
  for(let k=0;k<Math.floor(w/.95);k++)if(hash(k+i)>.25)plant(b,f(.4+k*.95,-.22),y+.9*(k%3===0)+.02,k+i,k%3?1:.8)
  // Prayer flags from the parapet up to a mast at the back.
  const t=f(w*(i%2?.12:.88),-3.4);b.drum(...t,y,.045,4.4,0x6d5138,30,.03,5)
  for(const e of [.02,.98])for(let k=0;k<13;k++){
    const q=s=>{const p=f(e*w,-.05);return [[p[0]+(t[0]-p[0])*s,p[1]+(t[1]-p[1])*s],y+1.1+3.2*s-2*s*(1-s)]},[p,h0]=q(k/13),[r,h1]=q((k+.86)/13)
    b.quad([[p,h0-.27],[r,h1-.25],[r,h1],[p,h0]],silks[k%5],50,.3,.3)
  }
}

// ---- monastery porch -------------------------------------------------------
export function porch(b,h,shop){
  const {f:g,a,w}=shop,f=Object.assign(g,{a}),top=3.28+(h.n-1)*3.12
  // White cloth valance with the endless knot, edged in blue, over the porch.
  const n=Math.round(w/1.15),y=2.42,H=.76
  for(let i=0;i<n;i++){
    const u=(i+.5)*w/n,l=u-w/n/2,r=u+w/n/2,v=1.02+.03*(i%2)
    for(let j=0;j<4;j++){const p=t=>l+(r-l)*t,s=[0,-.07,-.09,-.07,0];b.quad([[f(p(j/4),v),y+s[j]],[f(p((j+1)/4),v),y+s[j+1]],[f(p((j+1)/4),v-.04),y+H],[f(p(j/4),v-.04),y+H]],0xf4f1e8,50);b.quad([[f(p(j/4),v+.006),y+s[j]],[f(p((j+1)/4),v+.006),y+s[j+1]],[f(p((j+1)/4),v+.004),y+s[j+1]+.07],[f(p(j/4),v+.004),y+s[j]+.07]],[0x2450a0,0xc23a35][j%2],50)}
    for(const x of [l+.03,r-.03])b.wall(f(x-.02,v+.008),f(x+.02,v+.008),y+.06,y+H,0x2450a0,50)
    const k=(x0,y0,x1,y1)=>{const d=.022;b.quad([[f(u+x0-d,v+.01),y+y0],[f(u+x1-d,v+.01),y+y1],[f(u+x1+d,v+.01),y+y1],[f(u+x0+d,v+.01),y+y0]],0x2450a0,50)}
    for(const s of [-.11,0,.11]){k(-.19+s,.36-.0,s,.55);k(s,.17,.19+s,.36);k(-.19+s,.36,s,.17);k(s,.55,.19+s,.36)}
  }
  b.wall(f(0,1.05),f(w,1.05),y+H,y+H+.09,0xd9a23b,28,w/.5)
  // Rain chains, brass basins and pots along the plinth.
  for(const u of [.05,w-.05]){for(let i=0;i<14;i++)b.drum(...f(u,1.45),.5+i*.21,.035,.1,brass,56,.02,5);b.lathe(...f(u,1.45),[[.14,0],[.3,.2],[.33,.42],[.27,.4],[0,.3]],0x9a6d35,56,10,.6)}
  for(let i=0;i<Math.floor(w/1.5);i++)if(Math.abs((i+.5)*1.5-w/2)>1.3)plant(b,f((i+.5)*1.5,1.2),.02,i,1.15)
  looseShoes(b,f,w/2+1.1,1.3,.02,6,1)
  // Golden wheel with the two listening deer on the front eave, and banners.
  const y0=top+1.06,c=f(w/2,1.25);b.box(...c,2.7,.42,y0-.14,.2,gold,a,56,32)
  const ring=(r0,r1,d)=>{for(let i=0;i<16;i++){const p=(j,r)=>[f(w/2+r*Math.cos(j*tau/16),1.25+d),y0+.68+r*Math.sin(j*tau/16)];b.quad([p(i,r0),p(i+1,r0),p(i+1,r1),p(i,r1)],0xf0bd52,56)}}
  for(const d of [-.05,.05])ring(.42,.56,d);ring(0,.12,.06)
  for(let i=0;i<8;i++){const t=i*pi/4,q=r=>f(w/2+r*Math.cos(t),1.25);b.beam(q(.1),q(.62),y0+.68+.1*Math.sin(t),y0+.68+.62*Math.sin(t),.06,gold,56)}
  for(const s of signs){
    const q=(u,v)=>f(w/2+s*(.95+u),1.25+v)
    b.blob(...q(.12,0),y0+.24,.34,.17,.14,gold,56,8,a,1);limb(b,q(-.12,0),y0+.32,q(-.24,0),y0+.62,.08,.05,gold,56,6);b.blob(...q(-.3,0),y0+.67,.12,.06,.05,gold,56,6,a,1)
    for(const e of signs)limb(b,q(-.22,e*.03),y0+.7,q(-.14,e*.07),y0+.88,.018,.008,gold,56,4)
    const p=f(w/2+s*(w/2+.1),1.0);b.lathe(...p,[[.17,0],[.23,.06],[.23,.95],[.27,1],[.24,1.08],[.1,1.2],[.04,1.45],[0,1.6]].map(([r,t])=>[r,y0+t]),0xe5b04a,56,12,.5)
    for(let i=0;i<3;i++)b.drum(...p,y0+.2+i*.26,.24,.07,[0xa8342c,0x23568f,0x2b7a50][i],50,.24,12)
  }
}

// ---- open ground -------------------------------------------------------------
export function mast(b,x,z,k){
  // Darchog: a tall pole with one long printed cloth, on a whitewashed step.
  const h=9.6+1.3*hash(k)
  b.box(x,z,1,1,0,.3,0xe9e4d8,angle,51,51);b.box(x,z,.6,.6,.3,.32,0xe9e4d8,angle,51,51)
  b.drum(x,z,.6,.075,h-.6,0x8a5b38,30,.045,7);b.lathe(x,z,[[.13,h],[.15,h+.14],[.06,h+.24],[.03,h+.6],[0,h+.75]],gold,56,8,.5)
  const c=silks[[0,2,4,3][k%4]],n=13,p=t=>[x+(.62+.05*Math.sin(t*9+k))*Math.cos(.7+.16*Math.sin(t*7+k)),z+(.62+.05*Math.sin(t*9+k))*Math.sin(.7+.16*Math.sin(t*7+k))]
  for(let i=0;i<n;i++){
    const a=i/n,e=(i+1)/n,y=t=>1.9+t*(h-2.5)
    b.quad([[[x,z],y(a)],[p(a),y(a)-.06],[p(e),y(e)-.06],[[x,z],y(e)]],i%n===n-1?0xf3efe2:c,50)
    if(i<n-1)for(const t of [.3,.6]){const m=y(a+(e-a)*t),q=j=>{const r=p(a+(e-a)*t);return [x+(r[0]-x)*j,z+(r[1]-z)*j]},dx=.012*Math.sin(.7),dz=.012*Math.cos(.7)
      for(const s of signs)b.quad([[[q(.2)[0]+s*dx,q(.2)[1]-s*dz],m],[[q(.86)[0]+s*dx,q(.86)[1]-s*dz],m-.04],[[q(.86)[0]+s*dx,q(.86)[1]-s*dz],m+.05],[[q(.2)[0]+s*dx,q(.2)[1]-s*dz],m+.08]],c===silks[4]?0x8a6a22:0x20242c,50)}
  }
}
export function sellCorn(b,x,z,a,k,y=.1){
  const o=y-.1
  // Maize for the pigeons: basins on a sheet, saucers filled ready, a stool.
  const f=world(x,z,a);b.flat(box(f,1.9,1.15),y,[0x36598f,0x8c3a34,0x4c7355][k%3],50)
  for(const s of signs){b.lathe(...f(s*.45,-.1),[[.2,.11+o],[.3,.26+o],[.32,.27+o],[.27,.22+o]],[0xb9bcbd,0x3f77b5][s>0?0:1],56,12,.6);b.blob(...f(s*.45,-.1),.23+o,.26,.09,.26,0xe5a92c,54,9,0,1)}
  for(let i=0;i<10;i++){const p=f(-.75+.166*i,.38+.1*(i%2));b.drum(...p,.105+o,.05,.018,0xdcd6c8,51,.068,7);b.blob(...p,.125+o,.045,.024,.045,0xecb23a,50,5,0,1)}
  b.box(...f(.1,-.75),.36,.3,y,.3,0x8d6a45,a,30,30);b.drum(...f(-.8,-.5),y,.12,.4,0xc7a26a,28,.15,8)
  b.drum(...f(-.75,-.62),y,.025,2.1,0xcfc9ba,56,.02,5);const p=f(-.55,-.35),n=8
  for(let j=0;j<n;j++){const e=o=>[p[0]+1.15*Math.cos(o*tau/n),p[1]+1.15*Math.sin(o*tau/n)];b.quad([[e(j),1.92+o+.06*Math.cos(j)],[e(j+1),1.92+o+.06*Math.cos(j+1)],[p,2.3+o],[p,2.3+o]],j%2?[0xc33b3b,0x2d6a9d,0xe0a93a][k%3]:0xf0e8d6,50)}
}
function lampHouse(b,flames){
  // Glazed iron shed where hundreds of butter lamps burn, with soot inside.
  const f=world(...lamphouse),a=f.a
  b.box(...f(0,0),3.3,4.9,0,.32,0x9c9388,a,53,54)
  for(const x of signs)for(const v of [-2.35,-.8,.8,2.35])b.box(...f(x*1.55,v),.07,.07,.3,2.3,0x7d2f2a,a,56,56)
  for(const v of signs){b.box(...f(0,v*2.35),3.1,.05,.3,.62,0xb9b0a2,a,49,49);b.wall(f(-1.5,v*2.33),f(1.5,v*2.33),.9,2.45,0x2b211d,53);b.wall(f(1.5,v*2.37),f(-1.5,v*2.37),.9,2.45,0x4a3a31,53)}
  b.wall(f(1.56,-2.35),f(1.56,2.35),.3,2.5,0x3a2d26,53);b.wall(f(1.52,2.35),f(1.52,-2.35),.3,2.5,0x241b18,53)
  for(const s of signs)for(let i=0;i<4;i++)b.quad([[f(s*1.95,-2.75+i*1.375),2.5],[f(s*1.95,-1.375+i*1.375),2.5],[f(0,-1.375+i*1.375),3.05],[f(0,-2.75+i*1.375),3.05]],[0x9d8272,0xb09c8c,0x8b6a58,0xa58d7c][i],57,1,1.6)
  b.box(...f(0,0),.5,3,3.05,.3,0x6d5c50,a,57,57)
  // Tarpaulin and a pink curtain tied back at the open side.
  b.quad([[f(-2.7,-2.6),2.22],[f(-2.7,2.6),2.16],[f(-1.8,2.6),2.62],[f(-1.8,-2.6),2.62]],0x2f69ad,50,3,.6)
  for(const s of signs)for(let j=0;j<5;j++)b.quad([[f(-1.62-.05*(j%2),s*(2.3-.09*j)),.5],[f(-1.62-.05*((j+1)%2),s*(2.3-.09*(j+1))),.5],[f(-1.6,s*(2.3-.13*(j+1))),2.5],[f(-1.6,s*(2.3-.13*j)),2.5]],j%2?0xd98a9c:0xc87488,50)
  for(const [x,y] of [[-.95,.86],[-.3,1.12],[.4,1.38],[1.1,1.64]]){
    b.box(...f(x,0),.5,4.2,y-.05,.05,0x8b8d8e,a,56,56);for(const v of [-2,2])b.box(...f(x,v),.4,.05,.32,y-.37,iron,a,56,56)
    for(let j=0;j<3;j++)for(let i=0;i<19;i++){const p=f(x-.16+.16*j,-1.95+i*.216);b.drum(...p,y,.028,.055,(i+j)%5?brass:0xb0b3b2,56,.05,5);if(hash(i*7+j*3+x*10)>.16)flames.push([...p,y+.05,3,.85])}
  }
  flames.push([...f(.2,-.8),1.9,2,2.2],[...f(.3,1),1.9,2,2.2])
}
export function lampTable(b,f,w,flames,k,y=.1){
  for(const s of signs)for(const t of signs)b.box(...f(s*(w/2-.08),t*.28),.05,.05,y,.7,iron,f.a,56,56)
  b.box(...f(0,0),w,.7,y+.7,.04,0x9b9d9c,f.a,56,56);b.box(...f(0,.34),w,.03,y+.52,.2,[0xb23a34,0xd59a36][k%2],f.a,50,50)
  const n=Math.floor(w/.14);lampRows(b,f,0,0,y+.74,n,4,.14,flames)
}

function* gateFront(b,flames){
  // White snow lions on red pillars, cables, railings and cards for sale.
  for(const [i,[u,v]] of pillars.entries()){
    const p=gate(u,v),s=i?1:-1
    b.box(...p,.9,.9,0,.3,0xa79d90,gate.a,53,54);b.box(...p,.72,.72,.3,2.7,0x7c2c2b,gate.a,50,50)
    for(const y of [.5,2.55]){b.box(...p,.77,.77,y,.09,gold,gate.a,32,56)}
    for(const t of signs)b.wall(gate(u-.22*t,v+t*.375),gate(u+.22*t,v+t*.375),.8,2.35,0x1f5a6e,50);b.box(...p,.98,.98,3,.18,gold,gate.a,56,56)
    yield
    statue(b,'singha',p,3.18,gate.a+s*.12,.98,0xe6dfcf,53,1)
    for(let k=0;k<4;k++){const q=gate(u+s*(.8+k*.75),v);b.drum(...q,0,.03,.95,0xb9bcbd,56,.03,5)}
    for(const y of [.5,.93])b.beam(gate(u+s*.4,v),gate(u+s*3.1,v),y,y,.035,0xb9bcbd,56)
  }
  yield
  // Two leaning poles outside, and the black bundle of cables between them.
  const L=gate(-7.6,1.6),R=gate(8.1,1.1)
  for(const [j,p] of [L,R].entries()){b.drum(...p,0,.13,9.2,0xa9a59b,49,.09,8);b.box(...p,1.5,.09,8.3,.09,iron,gate.a,56,56);b.box(p[0],p[1],.42,.3,4.6,.6,0x8f9391,gate.a+.2,50,50)
    for(let i=0;i<7;i++){const t=i*tau/7;b.beam([p[0]+.28*Math.cos(t),p[1]],[p[0]+.28*Math.cos(t+.9),p[1]],7.2+.28*Math.sin(t),7.2+.28*Math.sin(t+.9),.05,0x191a1c)}
  }
  for(let i=0;i<13;i++){
    const h0=7.1+.13*i+.2*hash(i),h1=7.2+.12*i+.2*hash(i+9),sag=.35+1.1*hash(i*3),o=.1*Math.sin(i*2.4)
    const q=t=>[[L[0]+(R[0]-L[0])*t+o*Math.sin(t*pi),L[1]+(R[1]-L[1])*t+o],h0+(h1-h0)*t-4*sag*t*(1-t)*.5+0]
    for(let k=0;k<9;k++){const [p,y]=q(k/9),[r,z]=q((k+1)/9);b.beam(p,r,y,z,.014+.018*(i%4===0),0x17181a)}
  }
  // Garlands of flags across the lintel.
  for(let i=0;i<22;i++){const q=t=>[gate(-4.6+9.2*t,1.62),6.05-1.1*4*t*(1-t)*.55],[p,y]=q(i/22),[r,z]=q((i+.88)/22);b.quad([[p,y-.3],[r,z-.28],[r,z],[p,y]],silks[i%5],50,.3,.3)}
  for(const [x,z] of [[-6.1,-1.4]])plant(b,gate(x,z),.03,1,1.4)
}

export function ringSections({houses,shopfront}){
  const list=[]
  const section=(part,at,radius,near,capacity,make)=>list.push({name:'Boudhanath',part,at,radius,near,far:0,decor:true,draw:withStatues(function*(b,detail){
    if(!detail)return
    const flames=[];yield* make(b,flames);wisps(b,'boudha-'+part,flames)
  },capacity)})
  const fronts=houses.map((h,i)=>{const shop=shopfront(h.poly),c=shop.f(shop.w/2,0);return {h,i,shop,c,turn:((Math.atan2(c[1]-Z,c[0]-X)+tau)%tau)/tau}})
  const monks=fronts.slice(0,2)
  const n=16
  for(let s=0;s<n;s++){
    const mine=fronts.filter(e=>e.i>1&&e.h.n>1&&Math.floor(e.turn*n)===s)
    const t=(s+.5)*tau/n,r=mine.length?mine.reduce((x,e)=>x+Math.hypot(e.c[0]-X,e.c[1]-Z),0)/mine.length:54
    section('ring '+s,[X+r*Math.cos(t),Z+r*Math.sin(t)],11,25,9200,function*(b,flames){
      for(const [k,{h,i,shop}] of mine.entries()){
        if(h.ground===h.poly)front(b,h,i,shop)
        if(k%2)yield
        if(i%3!==1)cafe(b,h,i,shop,flames)
        yield
      }
    })
  }
  section('monastery',monks[0].shop.f(14,2),16,30,6500,function*(b,flames){
    for(const {h,shop} of monks){porch(b,h,shop);yield}
    // Tables of butter lamps before the shrine of Ajima.
    lampTable(b,at(9.6,-44.4,0),2.6,flames,0);yield;lampTable(b,at(-9.6,-43.4,0),2.6,flames,1)
  })
  section('west plaza',[5162,-1709],17,36,6000,function*(b,flames){
    for(const [k,c] of corn.entries())sellCorn(b,...c,k)
for(let i=0;i<40;i++){const [x,z]=world(...corn[0])((hash(i)-.5)*2.6,.8+hash(i*3)*1.3);b.flat([[x-.018,z-.01],[x+.016,z-.018],[x+.018,z+.014],[x-.01,z+.018]],.088,0xe3ab38,50)}
    yield
    for(const k of [2,3])mast(b,...masts[k],k)
    stall(b,world(...stalls[2]),0,0,.08,...stalls[2].slice(3));yield
  })
  section('east plaza',[5276,-1704],14,36,14000,function*(b,flames){
    lampHouse(b,flames);yield
    for(const k of [0,1])mast(b,...masts[k],k)
    for(const k of [0,1,3]){yield;stall(b,world(...stalls[k]),0,0,.08,...stalls[k].slice(3))}
  })
  for(const [k,[cx,cz]] of pigeons.entries())section('grain '+k,[cx,cz],3,16,400,function*(b){
    for(let i=0;i<90;i++){
      const r=2.6*Math.sqrt(hash(i+k)),t=hash(i*3.3+k)*tau,x=cx+r*Math.cos(t),z=cz+r*Math.sin(t)
      b.flat([[x-.018,z-.01],[x+.016,z-.018],[x+.018,z+.014],[x-.01,z+.018]],.112,i%4?0xe3ab38:0xcf8f2a,50)
    }
    yield
  })
  section('gate',[5205.8,-1632.7],12,44,7000,function*(b,flames){yield* gateFront(b,flames)})
  return list
}
