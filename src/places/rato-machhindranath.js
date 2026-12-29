import {withStatues} from '../statues.js'
import {statue as carve,lean,rafter,some,level} from './lean.js'
import {life,layers,someone,umber,oldGold,brass} from './bhaktapur-life.js'
import {precinct} from './golden-temple.js'
import {pagoda} from './uma-maheshwor.js'
// Way 206482247 is the precinct. Centre on the temple itself, 1085257078.
const site=precinct(1372.04,3947.63,.379),{p,frame,block,steps,floor,solids}=site
const stone=0xbcb5aa,bronze=0xb18757,gold=0xe7b352,blue=0x426da1,red=0xab4b39
steps.push([4,5,33,37,.078,0xe2d2ba,54],[14,3,10,30,.106,0xe1deb4,45],[-5,-10,13,5,.106,0xe1dfbf,45])
for(let i=0;i<4;i++)steps.push([0,0,13.7-i*.69,13.7-i*.69,.292+.208*i,stone,54])
block(0,0,8.3,8.3)
block(1.22,23.16,6.52,6.52)
const walls=[[-12.2,-7, .42,11],[-12.2,9,.42,13],[20,5,.44,36],[4,-13,32,.45],[-7.4,23,9.6,.42],[6.3,23,2.4,.42],[16.1,23,7.8,.42]]
for(const wall of walls)block(...wall)
const beasts=[-6,-3,3,6]
for(const s of [-1,1])for(const d of [-4.68,4.68]){
  block(d,7.96*s,6.57,.1)
  block(7.96*s,d,.1,6.57)
}
for(const x of beasts)block(x,10.3,.95,.95)
const tiers=[[8.3,15.3,5.95,2.73,2.89,56,0xb3b5ac],[5.9,10,10.45,2.11,1.71,56,0xb4b7ae],[3.56,6,14.24,1.85,.16,56,0xb3b6ad]]
block(-11.4,12.6,.8,5)
function* draw(b,detail){
  const {box,masonry,roof,crown}=pagoda(site,b,detail,.916,tiers)
  yield
  // Stone chaitya within the southern boundary (1085257290).
  for(let i=0;i<3;i++)masonry(1.22,23.16,6.52-i*.52,6.52-i*.52,.055+i*.29,.29,stone,53,54)
  b.lathe(...p(1.22,23.16),[[2.71,.925],[2.39,1.21],[2.42,1.38],[1.88,1.49],[1.79,1.89],[1.39,2.4],[.95,2.66],[.56,2.76],[0,2.76]],0xf0e8d7,51,detail?26:10)
  masonry(1.22,23.16,1.12,1.12,2.72,.89,0xf2e7ca,51)
  crown(1.22,23.16,3.6,1.29)
  for(const [x,z,w,d] of walls){
    masonry(x,z,w,d,.07,1.67,0xd7a385,59)
    masonry(x,z,w+.14,d+.14,1.74,.22,stone,54)
  }
  for(const x of [7.66,12.06])masonry(x,23,.78,.83,.09,3.55,red,50)
  roof(9.86,23,6.4,2.92,3.64,1.13,.12,0,58,0xe8c4a7)
  for(const x of beasts){
    const q=p(x,10.3),h=4.05-Math.abs(x)*.22
    b.lathe(...q,[[.68,.08],[.67,.36],[.44,.54],[.36,.8],[.29,h-.47],[.46,h-.34],[.35,h-.2],[.57,h],[0,h]],stone,53,detail?12:6)
    if(!detail)continue
    carve(b,Math.abs(x)===6?'elephant':x<0?'singha':'nandi',q,h,p.a+Math.PI,.46,bronze,56,1)
  }
  if(!detail)return
  for(let j=0;j<4;j++){
    yield
    const f=frame(0,0,j*Math.PI/2)
    box(f,0,4.3,8.36,.18,4.02,.41,red,50)
    box(f,0,4.42,8.46,.21,4.38,.15,gold,28)
    for(const s of [-1,1]){
      box(f,s*.98,4.38,.2,.23,.92,2.64,gold,32)
      box(f,s*2.69,4.29,2.43,.2,2.26,1.68,0xe8ddd0,51)
      box(f,s*2.71,4.43,1.32,.18,2.39,1.32,0xc59c83,29)
      box(f,s*2.71,4.53,1.62,.29,3.64,.22,gold,28)
      for(const t of [-1,1])box(f,s*2.71+t*.68,4.53,.16,.23,2.27,1.42,bronze,27)
      for(const y of [1.25,2.11])box(f,s*2.7,4.51,2.6,.32,y,.12,bronze,30)
      for(let i=0;i<6;i++){
        if(level()<1&&i%2)continue
        const q=f(s*(1.61+.43*i),4.53)
        b.drum(...q,1.36,.03,.76,bronze,56,.03,3)
        b.drum(...q,1.47,.176,.52,bronze,32,.176,8)
        b.drum(...q,1.68,.189,.076,gold,56,.189,8)
      }
      for(const y of [.24,1.61,1.87])box(f,s*4.68,7.96,6.57,.066,y,.075,blue,56)
      const rails=some(30,.75,.5)
      for(let i=0;i<rails;i++)box(f,s*(1.42+i*6.54/rails),7.96,.042,.042,.09,1.94,blue,56)
      for(const x of [1.42,4.69,7.94])box(f,s*x,7.96,.124,.12,.08,2.14,blue,56)
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/12,A=a+Math.PI/12
      b.beam(f(1.1*Math.cos(a),4.56),f(1.1*Math.cos(A),4.56),3.58+.81*Math.sin(a),3.58+.81*Math.sin(A),.18,gold,32)
      b.blob(...f(.94*Math.cos(a),4.58),3.48+.78*Math.sin(a),.119,.123,.09,bronze,56,6,f.a)
    }
    b.blob(...f(0,4.6),3.89,.32,.33,.14,gold,32,8,f.a)
  }
  yield
  // Oil lamps along the inner rail, white guardian lions beside the doors.
  for(const s of [-1,1]){
    for(const z of [-6,6])for(const u of [2.5,4.6]){
      const q=p(u*s,z)
      b.lathe(...q,[[.19,.66],[.14,.9],[.05,1],[.05,1.55],[.23,1.66],[0,1.69]],bronze,56,8)
      b.drum(...q,1.69,.055,.18,0xffc668,89,.001,6)
    }
    const x=s*1.54
    masonry(x,5.39,.76,.84,.86,.39,stone,53)
    carve(b,s<0?'singha':'singhini',p(x,5.39),1.25,p.a,.57,0xf1e3ca,53,1)
  }
  for(const s of [-1,1])b.beam(p(s*1.9,s*1.9),p(0,0),14.95,17.45,.057,gold,56)
  crown(0,0,17.49,.37)
}
export const ratoMachhindranath={name:'Rato Machhindranath',ne:'रातो मच्छिन्द्रनाथ',at:p(0,0),radius:33,far:525,ids:[1085257078,1085257290],draw:withStatues(lean(draw)),solids,floor,
  stops:[[...p(-7.5,20),'Bronze guardians'],[...p(3.27,7.26),'Prayer wheels']],
  trees:[[...p(16,-9),'pipal',.97,.106],[...p(16,12),'camphor',.95,.106],...[1,3,5,7].map(z=>[...p(10.3,z),'marigold',1,.106])]}

// ---- Close work: struts of Avalokiteshvara, valances, lamps, chariot wheels
// waiting for the yearly jatra, boys playing, people resting on the lawn.
// One mesh for each side of the temple: only the sides one can see are up.
const eaves=j=>function*(b){
  {
    const l=life(b,frame(0,0,j*Math.PI/2))
    for(const [i,[w,W,y]] of tiers.entries()){const n=[5,4,3][i];for(let k=0;k<n;k++){const u=k/(n-1)*2-1;l.strut(u*w*.46,w/2+.05,y-1.3,u*W*.42,W*.44,y,.18-.03*i,0xb48a6c,k+j)}if(i<2){l.fringe(0,W/2-.06,W-.3,y-.16,.28,.36,[34,24][i]);l.chimes(0,W/2-.02,W-.2,y-.12,[18,12][i],.36)}}yield
  }
}
const worship=j=>function*(b){
  const s1=[-1,1]
  {const l=life(b,frame(0,0,j*Math.PI/2));l.altar(0,5.05,.94,1.5,j+2);l.garland(0,4.75,3.5,.8,j);for(const s of s1){l.lamps(s*3.2,5.1,.93,5);l.deity(s*1.55,4.62,.98,1,brass,56,3)}l.wear(0,6.87,12,.1,.2,14);yield}
  if(j)return
  const l=life(b,frame(0,0));l.belfry(-4.6,5.9,.93,1.7,1);l.belfry(4.6,5.9,.93,1.7,1)
  for(const x of beasts){l.garland(x,10.3,3.2,.4,x);l.altar(x,11,.09,.8,x+7)}yield
  const m=life(b,frame(1.22,23.16));for(let j=0;j<4;j++){const q=life(b,frame(1.22,23.16,j*Math.PI/2));q.deity(0,2.05,1.25,.95,oldGold,56,2);q.altar(0,3.6,.09,1,j);for(let i=0;i<4;i++)q.tuft(-2.6+i*1.7,3.1,.35,.7,i+j);}
}
function* yardLife(b){
  // Spare chariot wheels against the west wall.
  const f=frame(-11.98,12.6,-Math.PI/2),l=life(b,f);for(let i=0;i<4;i++)l.cartwheel(-1.8+i*1.05,.42+.09*(i%2),.08,.86);l.line(-2.4,.2,.25,2.4,.3,.35,.22,0x6d4937,30);yield
  const g=frame(0,0),m=life(b,g);for(const [x,z] of [[13,1],[13,6]]){m.box(x,z,.45,1.9,.5,.07,0x8d6a4c,30);for(const s of [-1,1])m.box(x,z+s*.7,.4,.1,.1,.4,0x9d9285,53)}
  m.straw(-7,-10,.11,1.2,.4,3);m.drying(9,14.5,.09,2.6,1.8,0,4);m.birds(4,13,.09,12,2.6,5);m.motorbike(16.6,20.6,.09,0);m.motorbike(16.4,19.4,.09,2);m.kharpan(8,20.6,.09,0xf0a02a);m.notice(5.8,21.8,.09);yield
  const w=life(b,frame(4,-12.7));w.washing(2,.8,2.1,12,.8,2.1,9,1);for(const x of [2,12])w.box(x,.8,.07,.07,.1,2.05,umber,30)
  const e=life(b,frame(9.86,24.5));e.sign(0,.1,3.7,'RATO MACHHINDRANATH',{k:.04,back:0x7a2a24});e.garland(0,.05,3.6,1.3)
}
layers(ratoMachhindranath,[...[0,1,2,3].flatMap(j=>{const f=frame(0,0,j*Math.PI/2);return [[f(0,15),8,10,eaves(j)],[f(0,j?10.5:13),j?4:8,j?7:10,worship(j)]]}),[p(2,8),16,8,yardLife]])
const kerb=frame(0,6.86)
ratoMachhindranath.visitors=[someone(p,.6,9.1,'offer',{turn:Math.PI}),someone(frame(13,1,Math.PI/2),.4,0,'tea',{seat:.55,level:.1,kind:'M08'}),someone(frame(13,1,Math.PI/2),-.4,0,'talk',{seat:.55,level:.1}),someone(frame(13,6,Math.PI/2),0,0,'read',{seat:.55,level:.1}),
  ...['C01','C03','C02','C04'].map((kind,i)=>someone(p,11+i*1.3,10+(i%2)*1.6,i%2?'talk':'photo',{kind,turn:i*1.6})),someone(p,8,19.9,'call'),someone(p,9,13,'sort',{turn:0})]
