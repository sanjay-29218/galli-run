import {statue} from './lean.js'
import {life,layers,someone,timber,umber,vermilion,oldGold,deepGold} from './bhaktapur-life.js'
import {court,place,tower,column,guardian,stone,ash,wood,lightWood,gold,goldBright,brick,signs,tile,pinnacle} from './bhaktapur-craft.js'
// West-facing portico at the end of Tachapal. Bhimsen stands on the
// north edge across the diagonal road. The museum's court opens south.
const d=court(12463.05,3603.64,1.596),bh=court(12410,3594.65,.023),m=court(12479.86,3613.56,-.028)
d.block(0,-1.6,7.2,9.8)
for(const u of signs)d.block(2.34*u,7.24,1.24,1.2)
d.block(0,16,1.53,1.53)
for(const u of signs)d.block(3.62*u,9.5,.5,.5)
bh.block(0,0,3.7,5.92)
m.block(0,0,18.3,7.1)
for(const a of signs)m.block(a*6.4,8.19,5.42,9.36)
for(let i=0;i<6;i++)d.steps.push([0,.21,12.2-i*.53,17.63-i*.53,.31+i*.212,stone,54])
d.steps.push([0,0,21,56,.079,0xe2c4ac,36])
bh.steps.push([0,0,4.8,6.7,.3,stone,54])
function* draw(b,near){
  const t=d.tools(b,near)
  yield* tower(b,near,d,t,1.37,[[7.2,13.6,5.7,2.14,2.58],[5.04,10.3,9.97,2,1.91],[3.78,7.54,13.97,2.03,.17]])
  t.masonry(0,-5,7.2,3,1.37,4.37,brick,59)
  t.roof(0,5.41,7.88,6.76,5.18,1.47,.11,0,58,tile)
  for(const a of signs){
    t.masonry(a*2.34,7.24,1.32,1.34,1.35,.44,stone,53)
    if(near){
      // The two wrestlers Jaya and Phatta kneel by the stair with their clubs.
      guardian(b,d.frame(a*2.34,7.24),1.79,1.02,a)
      for(const v of [4.74,7.37]){
        t.box(d.p,a*3.21,v,.3,.32,1.37,3.89,wood,27)
        t.box(d.p,a*3.21,v,.54,.51,4.62,.42,wood,30)
      }
      t.lamp(a*1.36,6.7,1.37)
    }
  }
  column(b,near,d,0,16,7.13,false)
  yield
  yield* tower(b,near,bh,bh.tools(b,near),.3,[[3.7,7.6,4.3,1.53,1.46],[2.87,5.6,7.54,1.42,.15]])
}
export const dattatreya=place('Dattatreya Square','दत्तात्रय चोक',d.p(0,14),48,[1154516433,1156603542],[d,bh],[[...d.p(0,22),'Garuda column'],[12413,3601,'Bhimsen Temple']],draw)
// Porch: red valance, columns of the gods' emblems, offerings and bells.
function* porch(b){
  const f=d.frame(0,0),l=life(b,f)
  l.fringe(0,8.86,7.8,5.3,.4,.2,36);l.chimes(0,8.8,7.7,5.05,14,.2)
  // Between the porch posts, pointed brackets make a row of arches.
  for(const z of [7.37])for(const s of signs)for(let i=0;i<5;i++){
    const u=s*(1.05+.42*i)
    l.box(u,z,.36,.1,4.36-(i===0||i===4?.3:.12*Math.abs(i-2)),.3+(i===0||i===4?.3:.12*Math.abs(i-2)),timber,27)
  }
  l.box(0,7.37,6.7,.16,4.62,.12,umber,28);yield
  for(const s of signs){
    // Stone post, lotus capital, then the gilt disc and the gilt conch.
    const x=s*3.62,z=9.5
    l.turned(x,z,.08,1,[[.23,0],[.23,.3],[.17,.36],[.15,3],[.24,3.08],[.3,3.2],[.27,3.3],[.33,3.42],[.2,3.5],[0,3.5]],0xb3ab9f,53,12)
    if(s<0){
      for(let i=0;i<18;i++){const a=i*Math.PI/9,A=a+Math.PI/9,q=(t,r,o)=>[f(x+r*Math.cos(t),z+o),4.05+r*1.15*Math.sin(t)+(r>.4&&Math.abs(t-Math.PI/2)<.2?.16:0)]
        for(const o of [.05,-.05])b.quad([q(a,.44,o),q(A,.44,o),q(A,.27,o),q(a,.27,o)],i%2?oldGold:0xdcae58,32)
        b.quad([q(a,.44,-.05),q(A,.44,-.05),q(A,.44,.05),q(a,.44,.05)],deepGold,56);if(i%3===0)l.line(x,z,4.05,x+.28*Math.cos(a),z,4.05+.32*Math.sin(a),.04,oldGold)}
      l.ball(x,z,4.05,.12,.12,.09,oldGold,56,8)
    }else{l.turned(x,z,3.5,1,[[.08,0],[.12,.08],[.24,.3],[.27,.46],[.19,.58],[.14,.62],[.17,.68],[.06,.84],[0,1.02]],0xc9a566,56,12)}
    l.altar(x,z+.42,.1,.7,s+4);l.tika(x,z+.18,1.5,.05)
    l.garland(s*2.34,7.62,2.72,.21,s+2);l.altar(s*2.34,8.0,1.36,.8,s+8)
    l.planter(s*2.9,8.9,.1,1.3,1);l.tuft(s*2.9,8.9,.6,2.4,3);yield
  }
  // Trident with its drum, taller than a man.
  const x=2.9,z=9.2;l.line(x,z,.1,x,z,3.5,.05,oldGold);for(const s of [-1,0,1]){l.line(x,z,3.42,x+s*.2,z,3.6,.045,oldGold);l.line(x+s*.2,z,3.6,x+s*.17,z,4.05+(s?0:.12),.04,0xdcae58)}l.box(x,z,.3,.08,3.05,.1,vermilion,50)
  yield
  l.crest(0,3.78,4.25,2);l.garland(0,3.85,3.95,.8);l.altar(0,4.2,1.39,1.4,3);l.lamps(-1.5,4.1,1.39,4);l.bell(1.25,8.2,4.7,.8);l.bell(-1.25,8.2,4.7,.6)
  for(let i=0;i<6;i++)l.wear(.4*Math.sin(i*4),8.85+.53*(5-i)-.0,8,.12+i*.2,.17,7)
  for(const s of signs)for(let i=0;i<3;i++)l.box(s*(4.5+i*.55),7.5,.06,.06,1.37,.75,umber,30)
  l.notice(-5.6,11.9,.08);l.sign(5.7,11.8,.9,'TEMPLE',{k:.04,back:0xe8e2d2,ink:0xa02c1c,legs:.82});l.birds(1,14,.09,10,3,4)
}
function* eaves(b){
  for(let j=0;j<4;j++){
    const f=d.frame(0,0,j*Math.PI/2),l=life(b,f)
    for(const [n,x,X,z,Z,y,Y] of [[5,2.35,3.6,2.62,4.5,8.35,10.1],[4,1.7,2.6,1.98,3.2,12.5,14.05]])for(let i=0;i<n;i++){const u=i/(n-1)*2-1;l.strut(u*x,z,y,u*X,Z,Y,.17,0xb98f74,i+j)}
    if(j)l.fringe(0,6.75,13.2,5.76,.3,.36,34);l.fringe(0,5.1,9.9,10.03,.26,.36,28);l.chimes(0,3.72,7.2,13.95,14,.34)
    // Upper gallery rail, dark lattice above.
    l.box(0,2.95,6.2,.08,8.05,.09,umber,30);for(let i=0;i<17;i++)l.box(-3+i*.375,2.95,.07,.07,7.5,.56,timber,27)
    for(let i=0;i<4;i++)l.tuft(-5+i*3.2,6.2,6.02,1,i+j);yield
  }
}
// Shops, carvers' benches and tea along both rows of houses.
const n1=court(12456.2,3587.7,-.02).p,n2=court(12435.2,3590.7,-.025).p,s1=court(12444.4,3614.7,-3.096).p,s2=court(12424.1,3613.4,-3.075).p
// Carver's bench: a half-cut window, mallets, chips and finished panels.
function carver(l,x,z){
  l.box(x,z,1.5,.6,.55,.07,0x96694a,30);for(const s of signs)for(const t of signs)l.box(x+s*.68,z+t*.24,.07,.07,.02,.55,umber,30)
  l.box(x-.1,z,.8,.5,.62,.07,0xc49a72,27);l.line(x+.5,z-.1,.64,x+.62,z+.12,.64,.05,umber,30);l.ball(x+.5,z+.14,.67,.05,.05,.09,0x8a6248,30,6)
  for(let i=0;i<26;i++){const a=i*2.4,r=.18*Math.sqrt(i);l.flat([[x+r*Math.cos(a),z+.2+r*Math.sin(a)*.7],[x+r*Math.cos(a)+.05,z+.2+r*Math.sin(a)*.7],[x+r*Math.cos(a)+.03,z+.25+r*Math.sin(a)*.7]],.03+.004*(i%3),i%2?0xd8b284:0xc0956a)}
}
function* northShops(b){
  let l=life(b,n1);const f=n1
  carver(l,-4.6,.42);l.pane(-6.1,.06,.95,.8,1);l.pane(-4.6,.06,.95,.8,1);l.crest(-3.1,.1,1.15,1.05,{gilt:false});yield
  l.rack(1,.6,.03,2.3,1);l.rack(4.4,.6,.03,2.2,0);l.bicycle(-1.2,.4,.03,1);yield
  l=life(b,n2);l.curd(-2,.7,.03,1.6);l.doko(1.2,.8,.03,1,0x5d8b3c);l.sack(2,.6,.03);l.sack(2.45,.65,.03,.9,1);l.kharpan(4,.6,.03)
}
function* southShops(b){
  let l=life(b,s1);l.rack(-7,.6,.03,2.2,2);l.sign(-7,.14,2.75,'PASHMINA',{back:0x40304f});l.spread(-4,1.1,.03,1.8,.9,2);yield
  carver(l,.6,.6);l.pane(-.2,.06,.95,.8,1);l.pane(1.5,.06,.95,.8,1);l.sign(.6,.14,2.75,'WINDOW HOUSE',{back:0x4a2f22});l.rack(5.6,.6,.03,2.3,0);l.bicycle(8.6,.8,.03,0,3);yield
  l=life(b,s2);l.ledge(-3,0,6,.03);l.box(3.6,.8,1.7,.6,.03,.75,0x7d5b48,30);l.gagri(3.1,.8,.8,.8);l.gagri(3.9,.8,.8,.7,0xb9bcbf);for(let i=0;i<4;i++)l.pot(3.35+i*.12,1,.78,.035,.08,0xe8e4da,50,6)
  l.washing(-6.5,.3,4.6,6.5,.3,4.7,9,2)
}
function* openFloor(b){
  const l=life(b,d.frame(0,0))
  l.drying(-8.6,20.5,.09,2.8,2,0,4);l.drying(-8.8,23,.09,2.2,1.6,1,7);l.straw(-10.8,21.5,.09,.8,.25,3);l.birds(-3,24,.09,14,2.6,9);yield
  l.kharpan(5.2,24,.09,0xf0a02a);l.spread(8.6,20.5,.09,1.7,.95,2);l.doko(9.9,20.4,.09,.9,0x5d8b3c)
}
function* bhimsen(b){
  const f=bh.frame(0,0),l=life(b,f)
  l.fringe(0,3.83,7.4,4.22,.34,.25,30);l.chimes(0,3.8,7.5,4.05,13,.25)
  l.crest(0,2.05,3.06,1.7);l.garland(0,2.15,2.9,.7);l.altar(0,2.6,.33,1.3,7);l.belfry(-2.9,3.55,.09,1.8,.95);l.lamps(1.2,2.5,.33,4)
  for(const s of signs){statue(b,s<0?'singha':'singhini',f(s*1.3,3.2),.32,f.a,.42,ash,53,2);l.tika(s*1.3,3.5,.75,.05)}
  yield
  for(let j=0;j<4;j++){const m=life(b,bh.frame(0,0,j*Math.PI/2));for(let i=0;i<4;i++){const u=i/3*2-1;m.strut(u*1.7,1.93,2.85,u*2.5,3.35,4.25,.15,0xb98f74,i)}for(let i=0;i<3;i++)m.tuft(-2.6+i*2.4,3.2,4.65,.8,i+j)}
}
// Lane under the peacock window: worn sill stones, smaller windows, trade.
function* windowLane(b){
  const f=m.frame(0,0,Math.PI),l=life(b,f)
  for(const u of [-6.6,6.6])l.crest(u,3.75,5.75,1.3,{gilt:false});l.ledge(-6.2,3.55,5.4,.07);l.ledge(6.4,3.55,5,.07)
  l.wear(0,3.6,17,.12,.8,24);l.sign(3.4,3.98,2.5,'PEACOCK WINDOW',{k:.03,back:0x5a3a2a});yield
  l.rack(-4.4,4.25,.08,1.9,0,1.9);l.planter(4.2,4,.08,1.1,2);l.tuft(4.2,4,.52,2,1);l.birds(1.4,6,.09,5,1.4,8);l.cable(-9,3.6,7.8,9,3.6,7.6,.5,12)
}
layers(dattatreya,[[d.p(0,21),9,18,openFloor],[d.p(0,8),9,28,porch],[d.p(0,0),9,30,eaves],[n1(-6,1),17,24,northShops],[s1(5,1),19,24,southShops],[bh.p(0,2),5,28,bhimsen]])
const hall=d.frame(0,8.7),plinthEdge=d.frame(0,12.4)
dattatreya.visitors=[...[-4.6,-3.9,3.2,4.4].map((u,i)=>someone(plinthEdge,u,0,['tea','talk','read','phone'][i],{seat:.43,level:.08,kind:i<1?'M08':undefined})),
  someone(s1,.6,1.4,'sort',{turn:Math.PI}),someone(n1,2.6,.35,'call'),someone(n2,-.9,1.2,'call'),someone(s1,-5.5,1.4,'talk'),
  ...[-4.6,-3.6,-1.6].map((u,i)=>someone(s2,u,.42,['tea','talk','read'][i],{seat:.44,level:.03,kind:i?undefined:'M02'})),someone(d.p,-1.4,19,'photo',{turn:Math.PI}),
  ...['C01','C03','C02'].map((kind,i)=>someone(d.p,4+i*.8,20+i%2,'talk',{kind,turn:i*2}))]
function* museum(b,near){
  const {box,masonry,roof}=m.tools(b,near)
  for(const [x,z,w,h] of [[0,0,18.3,7.1],[-6.4,8.19,5.42,9.36],[6.4,8.19,5.42,9.36]]){
    masonry(x,z,w,h,.06,9.45,brick,59)
    roof(x,z,w+1.97,h+1.97,9.51,1.86,.14,0,58,tile)
    if(!near)continue
    for(let j=0;j<4;j++){
      const f=m.frame(x,z,j*Math.PI/2),L=j%2?h:w,D=(j%2?w:h)/2
      for(const y of [.27,3.15,6.24,8.99])box(f,0,D,L+.16,.24,y,.22,wood,30)
      const n=Math.ceil(L/3)
      for(let i=0;i<n;i++){
        const u=L*((i+.5)/n-.5)
        for(const y of [1,4.02,6.89]){
          if(!x&&j===2&&Math.abs(u)<2.6&&y===4.02)continue
          box(f,u,D,1.6,.26,y,1.48,wood,29)
          box(f,u,D+.13,1.95,.28,y+1.43,.24,wood,27)
        }
        b.beam(f(u,D),f(u,D+.91),8.14,9.57,.17,wood,27)
      }
    }
    yield
  }
  if(!near)return
  // The Peacock Window: a pierced circular fan with a standing peacock,
  // flanked by carved posts, beaded jambs and a deep lobed cornice.
  const f=m.frame(0,0,Math.PI)
  const bx=(u,v,w,d,y,h,c,id=40,top=id)=>b.box(...f(u,v),w,d,y,h,c,f.a,id,top)
  const w1=0xffe4c4,w2=0xe9c096,dark=0x352822
  // stepped sill with corbels
  bx(0,3.78,3.56,.42,3.34,.13,0xd8ad80,30)
  bx(0,3.74,3.3,.36,3.46,.25,w1,27)
  bx(0,3.86,3.06,.22,3.7,.09,w2,30)
  for(const q of [-1,0,1])b.blob(...f(q*1.08,3.82),3.34,.28,.24,.24,w1,27,7)
  for(const a of signs){
    b.beam(f(a*1.62,3.6),f(a*1.34,3.96),3.12,3.44,.17,w1,27)
    b.blob(...f(a*1.48,3.94),3.36,.2,.18,.17,w2,27,6)
  }
  // dark opening backdrop
  bx(0,3.62,2.56,.1,3.74,2.44,dark,30)
  // outer circular frame and inner rim
  const cy=5.03,cz=3.8
  for(let i=0;i<16;i++){
    const a0=Math.PI*2*i/16,a1=Math.PI*2*(i+1)/16
    const P=(a,r)=>[Math.cos(a)*r,cy+Math.sin(a)*r]
    const O0=P(a0,1.06),O1=P(a1,1.06),I0=P(a0,.88),I1=P(a1,.88)
    b.quad([[f(O0[0],cz+.02),O0[1]],[f(O1[0],cz+.02),O1[1]],[f(I1[0],cz+.02),I1[1]],[f(I0[0],cz+.02),I0[1]]],w1,27,1,.6)
    b.beam(f(O0[0],cz+.03),f(O1[0],cz+.03),O0[1]+.065,O1[1]+.065,.13,0xe9c79f,30)
    b.beam(f(I0[0],cz+.04),f(I1[0],cz+.04),I0[1]+.045,I1[1]+.045,.09,w2,30)
    if(i%2===0)b.blob(...f(O0[0]*.97,cz+.1),cy+(O0[1]-cy)*.97,.05,.05,.04,0xe6bd92,27,6,f.a)
  }
  // radiating pierced feathers, all of one dark timber
  const hubY=4.38
  for(let i=0;i<11;i++){
    const a=(-34+248*i/10)*Math.PI/180
    const tx=Math.cos(a)*.84,ty=cy+Math.sin(a)*.84
    b.beam(f(0,cz+.06),f(tx,cz+.06),hubY,ty,.075,0xf0c99e,30)
    const ex=Math.cos(a)*.67,ey=cy+Math.sin(a)*.67
    b.blob(...f(ex,cz+.11),ey,.08,.1,.035,i%2?0xe6bd92:0xd9ab80,27,7,f.a)
    b.blob(...f(ex,cz+.17),ey,.036,.046,.024,0x9a6c4a,30,6,f.a)
  }
  // peacock: body, folded wings, long neck, crest and beak
  const teal=0xe2b78c,blue=0xf0c89e,wing=0xc99a70
  b.blob(...f(0,3.95),4.52,.19,.28,.14,teal,30,9,f.a)
  for(const a of signs)b.blob(...f(a*.15,4.04),4.5,.1,.2,.07,wing,30,7,f.a)
  b.blob(...f(0,4.02),4.72,.075,.14,.065,blue,30,7,f.a)
  b.blob(...f(0,4.05),4.86,.062,.105,.058,blue,30,7,f.a)
  b.blob(...f(0,4.06),4.97,.054,.085,.054,teal,30,7,f.a)
  b.blob(...f(0,4.1),5.05,.065,.066,.066,blue,30,7,f.a)
  b.blob(...f(0,4.2),5.03,.032,.03,.065,0xe6bd92,30,5,f.a)
  for(const q of [-1,0,1])b.blob(...f(q*.05,4.09),5.14,q? .04:.05,.062,.034,0xe6bd92,30,5,f.a)
  for(const a of signs){
    b.beam(f(a*.07,3.86),f(a*.09,3.86),4.34,4.03,.035,0xc99a70,30)
    b.blob(...f(a*.11,3.9),4.04,.1,.04,.065,0xc99a70,30,6,f.a)
  }
  // corner foliage
  for(const a of signs)for(const y of [3.92,6.05])
    b.blob(...f(a*1.08,y===3.92?3.82:3.86),y,.17,.3,.09,y===3.92?w2:w1,27,6,f.a)
  // carved side pilasters and bead rows
  bx(0,3.94,2.92,.3,6.16,.22,0xd9b288,30)
  for(const a of signs){
    bx(a*1.42,3.93,.27,.34,3.72,2.52,w1,27)
    bx(a*1.42,3.99,.35,.34,3.56,.2,w2,27)
    bx(a*1.42,3.99,.35,.34,6.08,.2,w2,27)
    bx(a*1.42,4.0,.2,.22,3.77,2.48,0xeac49a,30)
    for(let j=0;j<7;j++){
      const y=3.97+j*.33
      b.blob(...f(a*1.2,3.98),y,.042,.05,.035,0xe6bd8f,27,6,f.a)
    }
    // scroll brackets under the eave
    b.beam(f(a*1.68,3.66),f(a*1.76,4.12),5.98,6.36,.15,w1,27)
    b.blob(...f(a*1.86,4.2),6.38,.15,.16,.13,w2,27,6,f.a)
  }
  // deep carved lintel and lobed projecting eave
  bx(0,3.94,3.05,.38,6.18,.25,0xd6ae84,30)
  bx(0,4.03,3.34,.44,6.4,.18,0xf0c898,30)
  bx(0,4.1,3.5,.52,6.55,.08,0xe0b488,30)
  bx(0,4.12,3.66,.66,6.6,.16,w1,27)
  bx(0,4.16,3.86,.76,6.72,.12,0xe3b98c,30)
  for(let i=0;i<7;i++){
    const x=-1.56+i*.52
    bx(x,4.46,.17,.16,6.4,.2,i%2?w1:w2,27)
    b.blob(...f(x,4.55),6.36,.065,.09,.065,0xe0b488,27,6,f.a)
  }
  for(const q of [-1,1])bx(q*1.62,4.18,.18,.3,6.3,.42,w1,27)
  // small carved medallions on the sill face
  for(const q of [-1,0,1])b.blob(...f(q*1.06,4.05),3.58,.12,.12,.04,0xe6bd84,27,5,f.a)
}
export const pujariMath=place('Pujari Math','पुजारी मठ',m.p(0,0),23,[1154516435],[m],[[12480,3603,'Peacock Window']],museum)
layers(pujariMath,[[m.p(0,-5),9,24,windowLane]])
const lane=m.frame(0,0,Math.PI)
pujariMath.visitors=[someone(lane,.8,7.1,'photo',{turn:Math.PI}),someone(lane,-.5,7.4,'photo',{turn:Math.PI}),someone(lane,-6.2,3.97,'tea',{seat:.44,level:.07}),someone(lane,-3.2,4.6,'call')]
