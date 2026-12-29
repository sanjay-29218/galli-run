import {body as waterBody} from '../water-body.js'
import {withStatues} from '../statues.js'
import {statue as carve,lean,rafter,leaf,some,level} from './lean.js'
import {life,layers,someone,umber,brass} from './bhaktapur-life.js'
// Kumbheshwar, Patan. The long hall follows way 508103629.
import {precinct} from './golden-temple.js'
const site=precinct(1704,3284,.5),{p,frame,block,steps,solids,floor}=site
const wood=0xc5a48f,stone=0xcac2b6,red=0xd06c4c,bronze=0xbe9159,gold=0xe6b555
const signs=[-1,1],tanks=[[-13.67,10,7.35,12],[16,-10,10,9]]
const shrines=[[-6.75,12.6],[6.75,12.6],[-6.75,.63],[6.75,.63]]
steps.push([2,1,43,55,.091,0xe2cfc2,54])
for(let i=0;i<4;i++)steps.push([0,6,12.3-i*.66,12.3-i*.66,.29+i*.207,stone,54])
block(0,6,9.3,9.3)
for(const [x,z] of shrines)block(x,z,1.9,1.9)
for(const [x,z,w,d] of tanks)block(x,z,w,d)
for(const s of signs){
  block(-.64,-14.8+s*6.65,10.9,10.5)
  block(s*9.7,22,15.4,.44)
  block(22,s*12,.43,17)
  block(s*2.13,22,.65,.75)
}
block(0,15,2,3)
block(13,14,2,7)
block(-13,-1.1,7,1.3)
const tiers=[ // wall width, eave width, eave height, rise, top half-width
  [9.3,16.6,5.96,2.78,3.24],[6.42,12.2,10.48,2.24,2.42],
  [4.8,9.54,14.45,1.93,1.93],[3.82,7.42,17.89,1.66,1.43],[2.8,5.68,20.97,1.71,.32]
]
function* draw(b,detail){
  const {box,masonry,roof,crown,lamp}=site.tools(b,detail)
  let base=.91
  for(const [i,[w,W,y,h,r]] of tiers.entries()){
    masonry(0,6,w,w,base,y-base+.21,i?wood:red,i?29:50)
    roof(0,6,W,W,y,h,r,w/2,i===0?56:35,i===0?0xbaab8e:0xb2a89b)
    if(detail)for(let j=0;j<4;j++){
      const f=frame(0,6,j*Math.PI/2),D=w/2
      for(const Y of i<2?[base+.07,y-.54,y-.17]:[y-.17])box(f,0,D,w+.23,.26,Y,.16,wood,30)
      for(let k=-2;k<=2;k++)box(f,k*(D-.16)/2,D,.17,.16,base,y-base,wood,27)
      if(i===0){
        for(let k=-1;k<=1;k++){
          const x=k*1.88
          box(f,x,D+.1,1.85,.28,.94,3.42,wood,31)
          if(k){
            box(f,x,D+.26,1.26,.07,1.02,2.93,wood,29)
            for(const y of [1.11,2.28,3.75])box(f,x,D+.32,1.29,.09,y,.11,wood,30)
            box(f,x,D+.32,.127,.08,1.16,2.66,wood,27)
          }
          for(const s of signs){
            box(f,x+.89*s,D+.32,.19,.31,.94,3.49,wood,27)
            box(f,x+.64*s,D+.3,.08,.14,1.01,2.95,bronze,56)
          }
          box(f,x,D+.28,1.84,.25,4,.41,wood,29)
          box(f,x,D+.44,2.09,.36,4.38,.23,wood,28)
        }
        for(const s of signs){
          box(f,s*3.59,D+.12,.78,.21,2.34,.96,bronze,32)
          box(f,s*3.59,D+.12,1.02,.4,3.3,.48,wood,30,30,.2)
        }
      }
      // Closely spaced rafters, bell fringe and corner finials.
      const n=Math.ceil(W/[1,.75,i<2?.49:.62][level()])
      for(let k=0;k<n;k++){
        const t=2*k/n-1,x=t*(W/2-.07),H=y+.39*Math.pow(t,6)
        b.beam(f(t*D,D),f(x,W/2),y-.21,H-.14,.084,wood,30)
        if(k%2===1)leaf(b,f,x,W/2,H-.17,1,i<2?1:1.2)
      }
      b.beam(f(W/2-.48,W/2-.48),f(W/2+.14,W/2+.14),y+.39,y+.74,.15,bronze,56)
    }
    base=y+h-.04
    if(detail)yield
  }
  crown(0,6,22.68,1.35)
  // Red limewashed Bagalamukhi court house, open transverse passage.
  for(const s of signs)masonry(-.64,-14.8+s*6.65,10.9,10.5,.08,6.16,red,50)
  masonry(-.64,-14.8,10.9,2.8,3.27,2.97,red,50)
  roof(-.64,-14.8,13,25.8,6.19,2.42,.14,0,58,0xe6b99a)
  for(const s of signs){
    masonry(s*9.7,22,15.4,.44,.08,1.36,red,50)
    masonry(s*2.26,22,.66,.77,.09,3.32,red,50)
  }
  roof(0,22,6.1,2.67,3.36,.92,.09,0,58,0xd4b194)
  for(const [x,z] of shrines){
    masonry(x,z,1.9,1.9,.1,1.96,red,50)
    box(p,x,z,2.14,2.14,2.04,.24,0xf3eae1,51,51,.85)
    b.lathe(...p(x,z),[[1,2.28],[.92,2.56],[.49,2.93],[.21,3.33],[0,3.53]],0xf4eee7,51,detail?16:6)
    if(detail){
      crown(x,z,3.39,.28)
      for(let j=0;j<4;j++){
        const f=frame(x,z,j*Math.PI/2)
        box(f,0,.98,.74,.15,.39,1.21,wood,31)
        box(f,0,1,.93,.28,1.58,.27,bronze,28)
      }
    }
  }
  if(!detail)return
  yield
  for(const s of signs){
    const f=frame(-.64+s*5.45,-14.8,-s*Math.PI/2)
    box(f,0,0,24,.31,3.28,.26,wood,30)
    box(f,0,0,24,.31,5.83,.26,wood,30)
    for(let i=-5;i<=5;i++){
      box(f,i*2.06,0,1.37,.25,3.89,1.55,wood,29)
      box(f,i*2.06,0,1.68,.43,5.39,.15,wood,30)
      b.beam(f(i*2.06,0),f(i*2.06,1),5.21,6.27,.16,wood,27)
      if(!i)continue
      box(f,i*2.06,0,1.63,.12,.33,2.63,wood,31)
      box(f,i*2.06,0,1.33,.19,.52,2.12,0xceb492,29)
    }
    for(const t of signs)box(f,t*1.49,0,.23,.44,.1,3.16,wood,27)
    box(f,0,0,3.64,.55,3,.3,bronze,28)
    masonry(s*9.7,22,15.45,.57,1.44,.14,0xe8e3cf,51)
    for(let i=0;i<9;i++){
      const x=s*(2.56+1.82*i)
      box(p,x,22,.35,.56,.08,1.61,red,50)
      box(p,x,22,.53,.65,1.67,.21,stone,54,54,.65)
    }
    for(const z of [1.1,4.3,7.79,10.88])lamp(s*6.54,z,.09)
    lamp(s*1.84,14,.09)
  }
  b.flat([p(-6.09,-16.2),p(4.81,-16.2),p(4.81,-13.4),p(-6.09,-13.4)],3.25,wood,30)
  for(const [x,z,w,d] of tanks){
    b.body=waterBody('tank',{depth:1.1})
    b.flat([p(x-w/2,z-d/2),p(x+w/2,z-d/2),p(x+w/2,z+d/2),p(x-w/2,z+d/2)],.145,0x78978b,44)
    for(let j=0;j<4;j++){
      const f=frame(x,z,j*Math.PI/2),W=j%2?d:w,D=(j%2?w:d)/2
      box(f,0,D-.22,W-.44,.43,.11,.75,red,50)
      box(f,0,D-.22,W-.46,.52,.86,.13,stone,54)
      for(let i=1;i<=3;i++)box(f,0,D-.28-.34*i,W-.68*i,.36,.12,.69-.18*i,stone,54)
      for(const s of signs)box(f,s*(W/2-.71),D-.22,.38,.45,.97,.32,stone,54,54,.62)
    }
  }
  // The red and white boundary continues around the eastern tank.
  for(const side of [-1,1]){
    masonry(22,side*12, .43,17,.09,1.42,red,50)
    masonry(22,side*12,.55,17,1.51,.13,0xe9e2d5,51)
    for(let j=0;j<9;j++){
      const z=side*(3.5+2.12*j)
      box(p,22,z,.64,.48,.09,1.69,red,50)
      box(p,22,z,.74,.6,1.75,.18,stone,54,54,.8)
    }
  }
  yield
  // Makara spouts and a collecting trough.
  masonry(-13,-1.44,7,.53,.08,2.1,stone,53)
  masonry(-13,-1.44,7.24,.72,2.15,.24,stone,54)
  masonry(-13,-.64,6.95,1.11,.09,.22,stone,54)
  b.flat([p(-16.3,-1.12),p(-9.7,-1.12),p(-9.7,-.22),p(-16.3,-.22)],.34,0x81ada4,44)
  for(const x of [-15,-13,-11]){
    box(p,x,-1.12,.93,.21,.47,1.42,bronze,32)
    carve(b,'makara',p(x,-1.14),.91,p.a,.74,stone)
    b.drum(...p(x,-.36),.33,.025,.77,0xa1d0da,56,.038,6)
  }
  yield
  // Recumbent Nandi, facing north on the axis of the south doors.
  masonry(0,15,2,3,.09,.91,stone,53)
  box(p,0,15,2.13,3.12,.98,.19,stone,54)
  carve(b,'nandi',p(0,15),1.17,p.a+Math.PI,.94,gold,56)
  for(let j=0;j<4;j++){
    const f=frame(0,6,j*Math.PI/2)
    const m=some(12,.75,.6)
    for(let k=0;k<m;k++){
      const a=k*Math.PI/m,A=(k+1)*Math.PI/m
      b.beam(f(1.03*Math.cos(a),5.09),f(1.03*Math.cos(A),5.09),4.26+.77*Math.sin(a),4.26+.77*Math.sin(A),.13,bronze,56)
    }
    for(const s of signs){
      box(f,3.06*s,5.18,2.44,.22,1.15,.16,bronze,56)
      for(const k of [2.03,4.08])box(f,k*s,5.18,.1,.1,.68,.49,bronze,56)
      for(let i=0;i<some(6,.7,.5);i++){
        const q=f(s*(1.98+i*.43),5.18)
        b.drum(...q,1.31,.065,.085,bronze,56,.13,6)
        b.drum(...q,1.393,.032,.091,0xffcb65,89,0,4)
      }
    }
  }
  yield
  // Bell pavilion and offering rail.
  for(const s of signs)box(p,13,14+s*2.75,.27,.27,.09,2.64,wood,27)
  box(p,13,14,.48,5.94,2.63,.32,wood,30)
  roof(13,14,2.35,6.83,2.96,.74,.08,0,58,brickTint)
  for(let i=-2;i<=2;i++){
    const q=p(13,14+i*1.02)
    b.drum(...q,2,.03,.64,bronze,56,.03,6)
    b.lathe(...q,[[.36,1.36],[.38,1.43],[.27,1.51],[.21,1.95],[.09,2.03],[0,2.12]],bronze,56,12)
    b.drum(...q,1.27,.054,.23,bronze,56,.04,7)
  }
}
const brickTint=0xd8b69b
export const kumbheshwar={name:'Kumbheshwar',ne:'कुम्भेश्वर',at:p(0,4),radius:40,far:610,ids:[508103629],solids,floor,draw:withStatues(lean(draw)),
  stops:[[...p(21,3),'Temple courtyard'],[...p(-10,-14.8),'Bagalamukhi']],
  trees:[[...p(19,-3.88),'pipal',1.12,.09],[...p(-14,19.2),'camphor',.86,.09],
    [...p(18,19),'shrub',1.14,.09],...[2,4,6,8].map(i=>[...p(19+i*.18,i),'marigold',.93,.09])]}

// ---- Close work: struts, red valances, serpents, offerings, mossy spouts,
// women filling pots, washing by the tank, flower sellers inside the gate.
// One mesh for each side of the temple: only the sides one can see are up.
const eaves=j=>function*(b){
  {
    const l=life(b,frame(0,6,j*Math.PI/2))
    for(const [i,[w,W,y]] of tiers.slice(0,3).entries()){const n=[6,4,3][i];for(let k=0;k<n;k++){const u=k/(n-1)*2-1;l.strut(u*w*.47,w/2+.05,y-1.35,u*W*.42,W*.44,y-.02,.18-.02*i,0xb48a6c,k+j)}l.fringe(0,W/2-.06,W-.3,y-.16,.28,.38,[36,28,22][i])}
    for(let i=0;i<5;i++)l.tuft(-6+i*3,7.6,6.25,.9,i+j);yield
  }
}
const doors=j=>function*(b){
  {
    const l=life(b,frame(0,6,j*Math.PI/2))
    l.crest(0,5.12,4.5,2);l.altar(0,5.5,.93,1.5,j+2);l.garland(0,5.2,4.1,.8,j);if(j%2===0)l.belfry(-4.3,5.35,.92,1.6,.9)
    for(let i=0;i<4;i++)l.wear(0,6.17-.33*i,11,.1+.207*i,.18,14);for(const s of signs)l.deity(s*4.2,4.76,2.4,.85,brass,56,3);yield
  }
  if(j)return
  const l=life(b,frame(0,0));l.garland(0,13.35,2.05,.35,2);l.tika(0,13.5,2.45,.08);l.altar(0,13.1,.1,1.2,3)
  for(const [i,[x,z]] of shrines.entries()){const m=life(b,frame(x,z));m.deity(0,1.05,.42,.9,0x5f5850,53,3);m.altar(0,1.45,.1,.9,i+2);m.garland(0,1.12,1.5,.28,i);for(let k=0;k<4;k++)life(b,frame(x,z,k*Math.PI/2)).streaks(0,.962,2.03,1.6,.7,5,0xb7644c,i+k)}
}
function* water(b){
  const l=life(b,frame(-13,-1.17))
  for(let i=0;i<14;i++)l.panel(-3.2+i*.49,.02+.002*(i%3),.5,.3,.5+.5*Math.abs(Math.sin(i*2.1)),[0x3d4c30,0x2c332b,0x5a6a40][i%3])
  for(const x of [-2,0,2]){l.crest(x,.2,1.92,1,{tint:0x8f867a,gilt:false});l.deity(x+1,.08,.95,.8,0x6d665d,53,2)}yield
  l.gagri(-2.3,1.5,.1,1.05);l.gagri(-1.8,1.7,.1,.95,0xb9bcbf);l.gagri(.4,1.5,.1,1);l.bucket(.9,1.7,.1);l.bucket(2.4,1.6,.1,0xb84a3a);l.jar(2.9,1.7,.1,.9,2);l.slippers(-3.2,1.9,.1,3)
  for(const [x,z,w,d] of tanks){for(let j=0;j<4;j++){const m=life(b,frame(x,z,j*Math.PI/2)),W=j%2?d:w,D=(j%2?w:d)/2;for(let i=0;i<4;i++)m.tuft(-W*.4+i*W*.27,D-.1,.98,.8,i+j)}yield}
  const m=life(b,frame(16,-10));m.washing(-4.4,5.6,2,4.4,5.6,2,8,3);for(const s of signs)m.box(s*4.4,5.6,.07,.07,.09,1.95,umber,30)
}
function* gateTrade(b){
  const l=life(b,frame(0,22.3))
  l.crest(0,.1,3.05,1.5);l.garland(0,.4,3.05,1.1);for(const s of signs){l.altar(s*2.2,.75,.1,.7,s+3);l.tika(s*2.13,.42,1.3,.06)}
  l.kharpan(4.4,1.2,.09,0xf0a02a);l.doko(5.8,1,.09,1,0xe8641a);l.spread(-4.6,1.1,.09,1.7,.9,1);l.motorbike(8.4,1,.09,0);l.motorbike(8.6,2,.09,3);l.sign(-3.4,.26,1.9,'KUMBHESHWAR',{k:.04,back:0x5a2a22});yield
  const m=life(b,frame(0,20));m.spread(4.2,-.6,.1,1.6,.9,2);m.drying(-5.4,-1,.1,2.4,1.7,0,3);m.birds(1,-1.4,.1,14,3,4);m.bicycle(-9,.8,.1,1);m.cable(-6,-6.5,2.9,6,-6.5,2.9,.5,16,2)
}
layers(kumbheshwar,[...[0,1,2,3].flatMap(j=>{const f=frame(0,6,j*Math.PI/2);return [[f(0,16),8,10,eaves(j)],[f(0,11),j?4:7,7,doors(j)]]}),[p(-4,-1),14,5,water],[p(0,21),9,8,gateTrade]])
kumbheshwar.visitors=[someone(p,.6,13,'offer',{turn:Math.PI*.5}),someone(p,-11.4,.9,'sort',{turn:Math.PI}),someone(p,-14.2,1.1,'talk',{turn:Math.PI}),someone(frame(0,22.3),4.4,.45,'call'),someone(frame(0,22.3),-4.6,.35,'sort'),
  ...[-4.8,-3.7,3.4,4.6].map((u,i)=>someone(frame(0,12.16),u,0,['tea','talk','read','talk'][i],{seat:.43,level:.09,kind:i?undefined:'F08'})),...['C02','C04','C01'].map((kind,i)=>someone(p,9.8+i*.9,6+i%2,'talk',{kind,turn:i*2}))]
