import {statue} from './lean.js'
import {life,layers,someone,timber,umber,vermilion,oldGold,deepGold} from './bhaktapur-life.js'
import {court,place,terraces,tower,guardian,signs,ash,stone,gold,wood} from './bhaktapur-craft.js'
// 85470341 includes the projecting staircase at the southern end.
const n=court(11872.83,3830.82,.347),{p}=n
n.steps.push([-3,18,35,57,.077,0xe6cfc1,36])
const plinth=terraces(n,21.6,5,1.46,1.38,6,2.96)
n.block(0,0,6.9,6.9)
// INSIDES: the top pair stands forward of its terrace, so that one can walk round behind it.
const post=i=>10.09-i*1.46+(i===4?.9:0)
for(let i=0;i<5;i++)for(const side of signs)n.block(2.22*side,post(i),1.24,1.23)
// Small Ganesh houses hold the four corners of the lowest terrace. The low
// brick stage where half the town sits in the evening is in open ground.
for(const u of signs)for(const v of signs)n.block(u*10.02,v*10.02,1.3,1.3)
n.steps.push([-8.4,29,7.6,5,.3,0xe3b9a2,59],[-8.4,29,6.9,4.3,.54,stone,54])
const tiers=[[6.9,15.6,11.54,2.51,2.8],[5.54,11.72,15.96,2.23,2.29],[4.5,9.25,19.99,1.99,1.86],[3.65,7.15,23.65,1.76,1.39],[2.75,5.17,26.93,1.55,.21]]
// Winged shardulas: a carved lion body with a fan of three swept feathers
// on either side, so the fourth pair reads apart from the lions below.
function griffin(b,f,y,side,kind){
  const k=.9,p=(x,z)=>f(side*x*k,z*k)
  statue(b,kind,f(0,0),y,f.a-side*.32,.82,ash,53,1)
  for(const w of signs){
    b.blob(...p(.26*w,-.06),y+.98*k,.2*k,.46*k,.28*k,stone,53,6,f.a)
    for(let j=0;j<3;j++)
      b.beam(p((.24+.08*j)*w,.0-.03*j),p((1.02+.19*j)*w,-.16-.05*j),
        y+(.62+.03*j)*k,y+(1.82+.25*j)*k,.155*k-j*.016*k,j===1?0xe8dfcf:0xf0e7d8,53)
  }
}
function* nyatapola(b,near){
  const t=plinth(b,near)
  for(const u of signs)for(const v of signs){
    t.masonry(u*10.02,v*10.02,1.25,1.25,1.46,1.1,0xe9c4ae,59);t.masonry(u*10.02,v*10.02,1.5,1.5,2.52,.13,stone,54)
    t.roof(u*10.02,v*10.02,1.85,1.85,2.65,.62,.05,0,58,0xe4c0a2,4);t.crown(u*10.02,v*10.02,3.2,.3)
  }
  if(near)yield
  yield* tower(b,near,n,t,6.98,tiers,0,1.3)
  for(let i=0;i<5;i++){
    const z=post(i),y=1.48+i*1.38
    for(const side of signs){
      const x=2.22*side,f=n.frame(x,z)
      if(i===4)t.masonry(x,z,1.34,1.35,y-1.4,1.4,ash,53)
      t.masonry(x,z,1.34,1.35,y,.32,ash,53)
      t.masonry(x,z,1.43,1.42,y+.32,.13,stone,54)
      if(!near)continue
      if(!i||i===4)guardian(b,f,y+.45,i?.98:1.1,side,!!i)
      else if(i===1)statue(b,'elephant',p(x,z),y+.45,p.a+side*1.38,.84,stone,53,1)
      else if(i===2)statue(b,side<0?'singha':'singhini',p(x,z),y+.45,p.a,.88,ash,53,1)
      else griffin(b,f,y+.45,side,side<0?'singha':'singhini')
    }
    if(near)yield
  }
}
// Close work on the tall temple: painted struts, the great door, chimes on
// each eave, offerings at the guardians' feet, grass between the bricks.
function* carvings(b){
  for(let j=0;j<4;j++){
    const f=n.frame(0,0,j*Math.PI/2),l=life(b,f)
    for(let i=0;i<9;i++){const x=-5.6+i*1.4;l.strut(x*.82,4.62,9.95,x*1.14,7.25,11.66,.19,0xc59c80,i+j);if(i%3===2)yield}
    l.chimes(0,7.75,15.4,11.45,30,.4);l.chimes(0,5.82,11.5,15.85,22,.4);l.chimes(0,4.6,9,19.9,18,.35)
    l.fringe(0,7.7,15.1,11.6,.24,.38,46)
    for(const s of signs)l.pane(s*2.3,3.46,8.3,.7,1)
    for(let i=0;i<4;i++)l.tuft(-6+i*3.7,7.2,11.75,1.1,i+j*4)
    yield
  }
  const f=n.frame(0,0),l=life(b,f)
  l.crest(0,3.75,9.75,2.3);l.altar(0,4.1,7,1.7,3);l.garland(0,3.7,9.4,.85)
  for(const s of signs){l.lamps(s*1.5,4.2,6.99,4);l.bell(s*1.3,4.4,10.2,.8);l.deity(s*1.32,3.62,7.05,1.3,timber,27,2)}
}
function* stairway(b){
  const f=n.frame(0,0),l=life(b,f)
  for(let i=0;i<5;i++){
    const z=post(i),y=1.48+i*1.38
    for(const s of signs){
      const x=s*2.22
      l.tika(x,z+.66,y+.33,.06);l.altar(x,z+.78,y-.02,.8,i*3+s);l.garland(x,z+.52,y+(i?1.35:1.75),.3,i)
      l.wear(x,z+.68,1.2,y+.02,.28,4)
    }
    l.blot(.3*Math.sin(i*5),z+.4,y+.13,.4,0x8f7f70,i);l.petals(0,z+.6,y+.03,1,14,i)
    const e=10.8-i*1.46
    for(const s of signs){l.wear(s*(2.9+e)/2,e+.06,e-3,.1+i*1.38,.5,8)
      for(let k=0;k<3;k++)l.tuft(s*(3.1+(e-3.3)*(k+.6)/3),e-.12,1.45+i*1.38,.6,i+k)}
    yield
  }
}
// The four little shrines and the foot of the terraces.
function* corners(b){
  for(const u of signs)for(const v of signs){
    const f=n.frame(u*10.02,v*10.02,v>0?0:Math.PI),l=life(b,f)
    l.panel(0,.632,.62,1.56,.82,0x2b2320,31);l.crest(0,.63,2.42,.9,{god:'ganesh'})
    l.ganesh(0,.7,1.47,.62);l.altar(0,.8,1.47,.7,u*3+v);l.bell(.52,.78,2.5,.34)
    for(const s of signs)l.box(s*.42,.64,.12,.1,1.48,.98,timber,27)
    yield
  }
  const f=n.frame(0,0),l=life(b,f)
  for(const s of signs)for(let i=0;i<4;i++)l.wear(s*(3.4+i*2),10.84,2,.09,.6,5)
}
// The stage, baskets, grain in the sun, and boys on the edge of it.
function* stage(b){
  const f=n.frame(-8.4,29),l=life(b,f)
  l.drying(-1.7,.5,.555,2.6,2,0,3);l.drying(1.2,-.7,.555,2.2,1.7,2,7);l.doko(2.9,-1.6,.55,1,0x5d8b3c);l.sack(2.4,-1.8,.55,1);l.broom(-3.2,-1.4,.55)
  l.wear(0,2.52,7,.02,.24,12);l.birds(.5,4.6,.09,9,2.6,5);l.petals(2.6,1.4,.56,.4,12)
  yield
  l.kharpan(5.8,.4,.09);l.kharpan(5.9,1.9,.09,0xd98a2b);l.bicycle(-5.4,1.2,.09,1,1)
}
// Shops under the houses on the north-east and west sides.
const west=court(11838.4,3845.4,-1.205),coast=court(11887.7,3832.4,1.954),east=court(11862.6,3886.5,-2.956)
function* shopfronts(b){
  let l=life(b,west.p)
  l.rack(-4.4,.6,.03,2.2,0);l.rack(-1.6,.6,.03,2.2,1);l.spread(1.3,1.1,.03,1.8,.9,1);yield
  l.curd(4.2,.7,.03,1.7);l.bicycle(.3,2.3,.03,2)
  l.cable(-6.4,.1,5.2,6.3,.1,5.1,.7,12,1);yield
  l=life(b,east.p)
  l.rack(-2.6,.6,.03,2.3,2);l.rack(.4,.6,.03,2.2,0);l.curd(3.2,.7,.03,1.5);l.sign(3.2,.12,2.7,'JUJU DHAU')
  l.doko(-4.4,.8,.03,1,0x6d8f3a);l.sack(-4.9,.6,.03,1,1);yield
}
export const nyatapolaTemple=place('Nyatapola Temple','न्यातपोल मन्दिर',p(0,0),52,[85470341],[n],[[...p(-13,24),'Taumadhi Square'],[...p(-6.1,13.7),'Wrestlers']],nyatapola,910)
layers(nyatapolaTemple,[[p(0,0),11,30,carvings],[p(0,8),7,22,stairway],[p(0,0),14,18,corners],[p(-8,29.5),7,24,stage],[p(-21,24),24,10,shopfronts]])
const stageEdge=n.frame(-8.4,31.5)
nyatapolaTemple.visitors=[...[-2.9,-1.8,.7,2.4].map((u,i)=>someone(stageEdge,u,0,['talk','tea','talk','read'][i],{seat:.46,level:.08})),
  someone(n.frame(0,10),-2.9,13,'photo',{turn:Math.PI}),someone(west.p,-3,1.5,'call'),someone(west.p,4.2,.35,'call'),someone(east.p,-.9,1.6,'call'),
  ...['C02','C01','C04'].map((kind,i)=>someone(n.frame(0,15),2+i*.9,2+i%2,'talk',{kind,turn:i*2}))]
const bh=court(11881.66,3868.03,1.766),til=court(11861,3904.9,.18)
bh.block(0,0,13.4,9.4)
til.block(0,0,4.2,4.2)
for(const s of signs){bh.block(s*3.3,8.3,1.3,.34);bh.block(s*1.75,5.65,.8,.9)}
bh.block(-9.7,3.4,.75,4.6)
for(let i=0;i<4;i++)bh.steps.push([0,0,17-i*.6,14.45-i*.6,.32+i*.23,stone,54])
til.steps.push([0,0,7,7,.27,stone,54])
function* bhairav(b,near){
  const t=bh.tools(b,near)
  yield* tower(b,near,bh,t,1.01,[[9.4,15,6,2.35,3.33],[6.6,11.25,10.6,2.2,2.3],[4.54,8.25,14.92,2.1,.21]],4)
  if(near){
    for(const side of signs){
      for(let i=0;i<6;i++){
        const x=side*(1.9+i*.86)
        t.box(bh.p,x,4.95,.76,.5,3.7,1.36,wood,29)
        t.box(bh.p,x,5.21,.88,.24,4.99,.17,gold,28)
      }
      t.lamp(side*1.5,5.99,1.01)
    }
    statue(b,'mask',bh.p(0,4.7),2.42,bh.p.a,1.07,gold,56,1)
  }
  yield* tower(b,near,til,til.tools(b,near),.27,[[4.2,7.6,4.12,1.41,1.32],[2.6,5.4,7,1.56,.14]])
}
// Red-washed front with black timber bands, the gilt row of blind windows,
// the tiny brass door full of vermilion, two bells on posts. The chariot's
// wheels lean by the wall from one Bisket Jatra to the next.
function* front(b){
  const f=bh.frame(0,0),l=life(b,f)
  for(const [y,h] of [[1.06,1.6],[3.05,.62],[5.2,.55]])l.panel(0,4.735,13.3,y,h,0xb5392a,50,6,1)
  l.panel(0,4.75,13.3,1.06,.3,0x51433c,50,6,1)
  for(const y of [2.72,3.68,5.02]){l.box(0,4.8,13.6,.3,y,.13,0x3d302a,30);l.box(0,4.86,13.7,.36,y+.13,.08,0x54423a,28);for(let i=0;i<34;i++)l.box(-6.7+i*.406,4.98,.1,.1,y-.08,.1,0x3d302a,30)}
  yield
  l.box(0,5.05,3,.24,3.85,1.05,deepGold,32);for(let i=0;i<5;i++){const u=-1.16+i*.58;l.panel(u,5.18,.4,3.95,.66,0x3b2c20,31);for(const s of signs)l.box(u+s*.25,5.2,.07,.1,3.9,.86,oldGold,56);l.arch(u,5.2,4.5,.17,.16,oldGold)}
  l.box(0,5.12,3.5,.36,4.88,.12,umber,27);l.crest(0,5.2,5.0,1.3)
  yield
  l.box(0,4.9,1.5,.34,1.03,1.66,deepGold,32);l.panel(0,5.08,.86,1.08,1.28,0x8e1f16);l.panel(0,5.09,.5,1.2,.9,0x5a130d)
  for(const s of signs)for(let i=0;i<3;i++)l.box(s*(.48+.1*i),5.09,.07,.1-.02*i,1.05,1.62,[oldGold,vermilion,deepGold][i],i===1?50:56)
  l.crest(0,5.06,2.72,1.5);l.garland(0,5.16,2.66,.4);l.altar(0,5.6,1.03,1.5,6);l.tika(0,5.16,2.2,.09);l.box(0,5.4,1.1,.4,1.02,.14,0xb58a3e,56)
  for(const s of signs){l.deity(s*1.25,4.95,1.05,1.25,0x5e564e,53,2);l.deity(s*3.1,4.9,1.05,1.3,0x5e564e,53,3);l.pane(s*5.2,4.75,1.5,.9,.9)
    l.box(s*1.75,5.65,.9,1,1.02,.6,0x6a635b,53);l.box(s*1.75,5.65,1,1.1,1.62,.1,0x857d73,54);statue(b,s<0?'singha':'singhini',f(s*1.75,5.65),1.72,f.a,.62,0x5f5850,53,1);l.tika(s*1.75,6.17,2.35,.07)
    l.altar(s*1.75,6.12,1.02,.7,s+4);yield}
  for(const s of signs)l.belfry(s*3.3,8.3,.09,2.1,1.15)
  l.panel(4.2,4.98,.9,3.9,1,0xe7e0d0);l.panel(4.2,4.99,.6,4.1,.6,0x3c3a42)
  l.pataka(.0,[[1.4,16.9],[2.9,15.3],[4.3,13.2],[5.7,10.9],[7.55,6.4],[7.6,3.6]],.24)
}
function* sides(b){
  for(let j=0;j<4;j++){
    const f=bh.frame(0,0,j*Math.PI/2),l=life(b,f),W=j%2?9.4:13.4,D=j%2?6.7:4.7
    l.chimes(0,D+2.86,W+5.4,5.9,24,.4);l.fringe(0,D+2.8,W+5.2,6.05,.26,.36,44)
    const n=j%2?5:7;for(let i=0;i<n;i++){const x=W*(i/(n-1)-.5)*.94;l.strut(x,D+.05,4.35,x*1.18,D+2.35,6.02,.2,0xc59c80,i+j)}
    for(let i=0;i<5;i++)l.tuft(-W/2+i*W/4,D+2,6.2,1.1,i+j);l.wear(0,D+2.53,W+3,.34,.2,12)
    yield
  }
}
function* chariot(b){
  const f=bh.frame(-9.7,3.4,-Math.PI/2),l=life(b,f)
  for(let k=0;k<3;k++){
    const x=-1.3+k*.95,z=.12-.16*k,r=.98,y=1.03,n=20,at=(i,q,o)=>{const a=i*2*Math.PI/n;return [f(x+q*Math.cos(a),z+o-.13*Math.sin(a)),y+q*Math.sin(a)]}
    for(let i=0;i<n;i++){
      b.quad([at(i,r,.09),at(i+1,r,.09),at(i+1,.72,.09),at(i,.72,.09)],0x7a4a35,30);b.quad([at(i,r,-.09),at(i+1,r,-.09),at(i+1,r,.09),at(i,r,.09)],0x5d3a2a,30)
      b.quad([at(i,.72,.06),at(i+1,.72,.06),at(i+1,.1,.06),at(i,.1,.06)],i%5===0?0x4f3226:0x8c5a40,30)
      b.quad([at(i,.8,.1),at(i+1,.8,.1),at(i+1,.76,.1),at(i,.76,.1)],0xd9b04a,50)
    }
    l.ball(x,z+.1,y,.17,.17,.12,0x4a3026,30,8);for(const s of signs){l.ball(x+s*.42,z+.08,y+.25,.17,.09,.03,0xeee6d6,50,8);l.ball(x+s*.42,z+.11,y+.25,.06,.07,.02,0x1f1b1a,50,6)}
    yield
  }
  l.line(-2.2,.5,.2,2.1,.42,.3,.24,0x6d4937,30);l.line(-2,.62,.12,1.7,.72,.12,.18,0x7d553f,30);for(let i=0;i<4;i++)l.line(1.3+.1*i,.2,.1+.0*i,1.9+.08*i,-.2,2.2,.07,0x8a6248,30)
}
export const bhairavnath=place('Bhairavnath Temple','भैरवनाथ मन्दिर',bh.p(0,0),49,[185746728,1161658268],[bh,til],[[...bh.p(-7,16),'Bhairav courtyard'],[11853,3905,'Til Madhav Narayan']],bhairav)

layers(bhairavnath,[[bh.p(0,6),8,30,front],[bh.p(0,0),11,30,sides],[bh.p(-10,3.4),3,28,chariot]])
bhairavnath.visitors=[...[-5.4,-4.3,4.9,6].map((u,i)=>someone(bh.frame(0,7.0),u,0,['tea','talk','talk','phone'][i],{seat:.43,level:.08,kind:i?undefined:'M02'})),
  someone(bh.p,.4,7.8,'offer',{turn:Math.PI}),someone(bh.p,-.7,9,'offer',{turn:Math.PI})]
