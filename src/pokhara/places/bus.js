import {site,frame,rect,edges,length,white} from './site.js'
import {rings} from './rings.js'
import {bin,pot,parasol,cart,luggage,notices,boundary,boundarySolid} from './grounds.js'
import {boxes,oblong,lay,strip,coach,coachSolid,stall,board,sign,person,lamp,ink,stone,PI,cos,sin,abs,max} from './kit.js'
// Dusty yard west of the lake road: tourist coaches nose to nose, tin canteens and touts.
const at=[393.7,968.5],a=.56,P=frame(at,a),ids=[420759658,420759662],yard=rings[1270920690]
// Mapped lanes run through the yard; the coaches stand between them.
const lane=v=>3.1+(64.7-v)*.0665,marg=v=>22+(64.7-v)*.0993
const coaches=[
  ...[-41,-36.4,-31.8,-22.6,-18,-13.4,-4.2,.4,5].map((v,i)=>[P(-27.4+.3*sin(i*5),v),a+PI/2+.75+.02*sin(i*3),i]),
  ...[-43,-39,-35,-31,-20,-16,-12,-1,3,7,11].map((v,i)=>[P(-11.7+max(0,v+20)*.05+.15*sin(i*4),v),a-PI/2+.03*sin(i*7),i+3]),
  ...[-42,-38,-34,-29.6].map((v,i)=>[P(lane(v)-9.3-(v+42)*.055,v),a+PI/2+.03*sin(i*3),i+1]),
  ...[23,27,31,42,46,50].map((v,i)=>[P(-25.9+(v-23)*.022+.15*sin(i*5),v),a+PI/2+.03*sin(i*3),i+5]),
  ...[-40,-36,-32,-24,-20,-12].map((v,i)=>[P(marg(v)-9.1-max(0,v+24)*.07,v),a-PI/2+.03*sin(i*7),i+2])]
const tables=[[9.7,20.5],[10.2,24.2],[9.5,28],[10,31.6]]
const seat=(b,p,t,c)=>{const Q=frame(p,t),K=boxes(b,Q,t);K(0,0,.44,.44,.42,.05,c);K(0,.21,.44,.05,.45,.45,c);for(const s of [-1,1])K(s*.2,0,.04,.4,0,.64,c)}
function draw(b,near){
  const B=boxes(b,P,a)
  lay(b,yard,.03,0xa9b4c4,46,4)
  // Ruts where the coaches turn in, gravel thrown on soft spots, oil under the engines.
  if(near){
    for(const [i,[p,t]] of coaches.entries()){const Q=frame(p,t);for(const s of [-1,1])strip(b,Q(s*.95+.1*sin(i),-6.4),Q(s*.95+.25*sin(i*3),-9.6-1.5*abs(sin(i*2))),.34,.042,0x8a93a0,46,2.6)
      const n=9,o=Q(.3*sin(i*7),-3.4),r=.5+.35*abs(sin(i*5)),blot=Array.from({length:n},(_,k)=>[o[0]+r*(1+.3*sin(k*2.6+i))*cos(k*2*PI/n),o[1]+r*(1+.3*cos(k*3.1+i))*sin(k*2*PI/n)]);lay(b,blot,.046,0x4b4a4a,46,2)}
    for(const [u,v,r] of [[-6,20,4.2],[-14,24,3.4],[-3,-44,3],[-9,40,3.8],[-22,36,2.6],[11,-28,2.4]]){const n=14;lay(b,Array.from({length:n},(_,k)=>P(u+r*(1+.22*sin(k*2.3+u))*cos(k*2*PI/n),v+.8*r*(1+.22*cos(k*1.7+v))*sin(k*2*PI/n))),.038,0xb9bfc6,55,2.4)}
  }
  // Ticket office and canteen under one patched tin roof.
  for(const id of ids){
    const h=id===ids[0]?3.1:2.7;edges(rings[id],(p,q)=>b.wall(p,q,0,h,id===ids[0]?0xc9543f:0x4b7f9c,57,length(p,q)/2,1.5))
  }
  const roof=(u0,u1,v0,v1,y0,y1,c)=>{b.quad([[P(u0,v0),y0],[P(u0,v1),y0],[P(u1,v1),y1],[P(u1,v0),y1]],c,57,(v1-v0)/2,(u1-u0)/2);if(near)b.quad([[P(u0,v0),y0-.05],[P(u0,v1),y0-.05],[P(u1,v1),y1-.05],[P(u1,v0),y1-.05]],0x8a8f8f,57,(v1-v0)/2,(u1-u0)/2)}
  roof(6.6,19.9,17.6,34,2.62,3.9,0x9fa6a4);roof(9.6,18.8,37.4,47.3,2.5,3.5,0x7c98a0)
  if(!near)return
  for(const v of [18.2,23.4,28.6,33.4])B(6.9,v,.1,.1,0,2.65,0x7a6a54,30)
  for(const v of [38,42.4,46.8])B(9.9,v,.1,.1,0,2.5,0x7a6a54,30)
  // Four counters with bars and a shelf, each one a line of buses.
  for(let i=0;i<4;i++){const v=20.2+i*3.6,c=[0xf2c230,0x2f6fae,0xe9e4d6,0x3f8f5a][i];B(13.36,v,.14,1.7,.95,1.05,0x3a4448,64);for(let k=-3;k<=3;k++)B(13.26,v+k*.26,.03,.03,.95,1.05,white,56);B(13.12,v,.5,1.9,.86,.08,0x7c5a40,30)
    const F=frame(P(13.2,v),a+PI/2);board(b,F,a+PI/2,0,0,2.08,3.1,.42,[0x24507e,0xf0c33a,0x9c2d24,0x2c6b4b][i],[[['TICKETS',white],['KATHMANDU',ink],['CHITWAN',white],['LUMBINI',white]][i]],1)}
  const F=frame(P(6.5,25.8),a+PI/2);board(b,F,a+PI/2,0,0,2.6,6.2,.8,0x9c2d24,[['टिकट काउन्टर',0xffe9a0]],1)
  // Plastic chairs round tin tables, steel cups and a kettle.
  tables.forEach(([u,v],i)=>{const p=P(u,v);B(u,v,1,1,.7,.05,[0xd23b30,0x2c6bb0,0xe8e4da,0x2f8f5f][i]);b.drum(...p,0,.05,.7,ink,56,.05,6);B(u,v,.6,.6,0,.04,ink)
    for(let k=0;k<4;k++){const t=k*PI/2+a+.25*sin(i+k);seat(b,frame(p,t)(0,.95+.12*sin(i*3+k)),t,[0xd23b30,0x2c6bb0,0xe8e4da][(i+k)%3])}
    for(let k=0;k<3;k++)b.drum(...P(u-.2+k*.18,v+.15*sin(k*4)),.75,.04,.09,[0xc9ccd0,0xb97b45][k%2],56,.045,7)})
  stall(b,P,a,9.9,54,4.4,2.6,true,{text:['चिया',white],side:-1});stall(b,P,a,14.5,54,4,2.6,true,{wall:0x3c6f97,text:['TEA',white],side:-1});stall(b,P,a,-14,-55.4,4.6,2.6,true,{wall:0x5b8a55,text:['चिया',white]})
  stall(b,P,a,-19.8,-55.4,4.2,2.6,true,{wall:0x3c6f97,text:['TICKETS',white]})
  // Entrance arch and the hoarding everyone photographs from the window.
  // Light blue steel lattice, as over the real entrance.
  const blue=0x8fc3dc
  for(const u of [-3,9.2]){for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]])B(u+s*.3,62.6+t*.3,.1,.1,0,6,blue,56);for(let i=0;i<7;i++)for(const s of [-1,1]){b.beam(P(u-.3*s,62.3),P(u+.3*s,62.3),i*.85,i*.85+.85,.05,blue,56);b.beam(P(u-.3*s,62.9),P(u+.3*s,62.9),i*.85,i*.85+.85,.05,blue,56)}B(u,62.6,1.1,1.1,-.1,.5,stone,49)}
  for(const y of [4.4,6])for(const t of [-.3,.3])b.beam(P(-3.3,62.6+t),P(9.5,62.6+t),y,y,.1,blue,56);for(let i=0;i<12;i++)for(const t of [-.3,.3])b.beam(P(-3+i*1.02,62.6+t),P(-3+i*1.02+1.02,62.6+t),i%2?6:4.4,i%2?4.4:6,.05,blue,56)
  board(b,P,a,3.1,62.98,4.5,10.6,1.4,0x2c69a4,[['पर्यटक बसपार्क',white,.72],['TOURIST BUS PARK',0xf6d23c,.62]],1);board(b,P,a,3.1,62.2,4.5,10.6,1.4,0x2c69a4,[['TOURIST BUS PARK',white,.6]],-1)
  for(const u of [-17,-10])B(u,-57.7,.16,.16,0,5.4,0x5c666c,56);board(b,P,a,-13.5,-57.6,2.7,8.6,2.7,0xf4f2ea,[['TOURIST BUS PARK',0xb8322d,.62],['पोखरा',0x24507e,.5]].slice(0,1),1)
  // Loaded porters' corner: sacks, trunks, a hand cart, spare tyres and a water drum.
  for(let i=0;i<13;i++){const p=P(5.6+(i%4)*.62,36.8+floorDiv(i,4)*.6);b.box(...p,.55,.42,i>8?.42:0,.42,[0xd8cdb0,0x7b3a35,0x3c5a78,0x5d6b45,0xb98f5a][i%5],a+.3*sin(i*4),50,50,.9)}
  for(let i=0;i<5;i++)b.drum(...P(19.4,36.4),i*.24,.5,.23,0x2a2c2f,50,.5,14);for(let i=0;i<3;i++)b.drum(...P(18.3,36.2),i*.24,.5,.23,0x303236,50,.5,14)
  b.drum(...P(12.6,35.5),0,.3,.9,0x2f6fae,56,.3,14);b.drum(...P(12.6,35.5),.9,.27,.02,0x24434f,50,.27,14)
  B(6.6,-29,1.9,1.1,.62,.08,0x8a6646,30);for(const s of [-1,1]){b.blob(...P(6.6,-29+s*.62),.36,.36,.36,.06,ink,50,10);b.beam(P(7.5,-29+s*.4),P(8.9,-29+s*.4),.66,.8,.06,0x8a6646,30)}
  for(const [u,v] of [[-33.4,-27],[13,-28],[-31,37],[19,47]])lamp(b,P(u,v),7.5,true,a+(u<0?0:PI))
  // Low yard wall with old bills, notices, carts, barrels and people's bags beside the counters.
  for(const path of walls)boundary(b,path,near,{h:.85,c:0xd9cfba,cap:0xc9c0ae})
  notices(b,P,a,8.4,14.4,near,{w:2.4});cart(b,P,a-PI/2,-9.5,22,near,3);cart(b,P,a+PI/2,-10.4,46,near,1);cart(b,P,a,-30,-50.3,near,0)
  for(let i=0;i<5;i++)B(8.4,18.8+i*3.5,.1,.1,2.7,.16,0xfff0cc,89,89);for(const [u,v] of [[9.9,55.2],[14.5,55.2],[-14,-54]])b.blob(...P(u,v),2.12,.09,.12,.09,0xfff0cc,89,8)
  parasol(b,P(9.7,20.5),near,0x2f6fae,0xf4f1e8,2.4,1.3);parasol(b,P(9.5,28),near,0xc8372e,0xf4f1e8,2.4,1.3)
  luggage(b,P,a,11.2,19.2,4,2);luggage(b,P,a,-19.6,24.6,6,1);luggage(b,P,a,-5.4,-32.6,5,3)
  for(const [u,v] of [[7.2,17],[7.6,35],[-8,33]])bin(b,P(u,v),near)
  for(const [u,v] of [[6.2,36],[9,47.8],[9.1,37]])pot(b,P(u,v),near,0,1.1)
  for(let i=0;i<14;i++){const p=P(-6+9*sin(i*7.3),-46+i*7);b.box(...p,.12+.1*(i%3),.1,.045,.02,[0xe8e4d8,0x3b7fb5,0xc94f3a][i%3],i,50,50)}
}
const walls=[[P(-34.2,-55),P(-32.5,-6)],[P(-32.1,22),P(-31.2,57)]]
const row=(b,near)=>{for(const [p,t,i] of coaches)coach(b,p,t,near,i)}
const part=(draw,far)=>({name:'Tourist Bus Park',at,radius:81,far,draw}),sections=[part(draw,700),part(row,520)]
const floorDiv=(i,n)=>Math.floor(i/n)
const stalls=[[9.9,54,4.4,2.6],[14.5,54,4,2.6],[-14,-55.4,4.6,2.6],[-19.8,-55.4,4.2,2.6],[-9.5,22,.9,1.8],[-10.4,46,.9,1.8],[-30,-50.3,1.8,.9]]
export const bus=site('Tourist Bus Park','पर्यटक बसपार्क',at,81,[...P(6,35),'Ticket counter'],(b,near)=>{draw(b,near);row(b,near)},{ids,far:700,sections,
  // Long coaches swing through the gate: no power pole in its mouth.
  noPoles:(x,z)=>Math.hypot(x-P(3.1,68)[0],z-P(3.1,68)[1])<16,
  solids:[...ids.map(i=>rings[i]),...coaches.map(([p,t])=>coachSolid(p,t)),...stalls.map(([u,v,w,d])=>oblong(P,u,v,w,d)),...walls.flatMap(w=>boundarySolid(w)),...[-3,9.2].map(u=>rect(P(u,62.6),1,1,a)),rect(P(18.9,36.3),2.2,1.2,a),...tables.map(([u,v])=>rect(P(u,v),.9,.9,a))],
  bare:(x,z)=>{const d=[x-at[0],z-at[1]],u=d[0]*cos(a)+d[1]*sin(a),v=-d[0]*sin(a)+d[1]*cos(a);return abs(u)<34&&v>-57&&v<66},
  parked:[['jeep',400,976.6,2.6,1],['taxi',402.5,975.1,2.6,1],['taxi',405,973.6,2.62,2],['scooter',...P(10.5,14.6),a+.3,3],...[0,1,2,3,4].map(i=>['moto',...P(11.6+i*1.05,14.8-.1*(i%2)),a+.3+.06*sin(i*3),i+2]),['pickup',...P(-23,37),a+.3,2]],
  trees:[[...P(18.4,51),'pipal',.55,0],[...P(-32.6,-57),'jacaranda',.7,0],[...P(-26,36.6),'silkoak',.62,0],[...P(8.6,-13),'camphor',.6,0],[...P(9.8,-52),'silkoak',.55,0],[...P(-32,10.5),'ashoka',.6,0],[...P(6.2,36),'rose',1.3,.4],[...P(9,47.8),'marigold',1.3,.4],[...P(9.1,37),'marigold',1.3,.4]],
  visitors:[person(P(11.7,20.4),a+PI/2,'talk'),person(P(11.6,24),a+PI/2,'listen'),person(P(6.8,39.6),a,'call','M05'),person(P(7.8,40.2),a+2,'talk','M05'),person(P(4.4,29),a-PI/2,'phone'),person(P(-4.6,-18),a+PI/2,'talk'),person(P(-3.6,-18.6),a+PI,'listen'),person(P(-19.8,23.4),a+PI/2,'photo'),person(P(10.4,52),a,'tea'),person(P(9.4,51.8),a+PI,'tea'),person(P(-8.3,22),a+PI,'offer','M05'),person(P(-19.4,33),a+1,'call'),person(P(-18.6,46),a-1,'talk'),person(P(-17.6,46.6),a+2,'listen'),person(P(-4.9,-31.2),a,'phone'),person(P(8.4,15.8),PI-a,'read'),person(P(-15,-52.8),a+PI,'talk','M05'),person(P(-20,-53),a+PI,'phone')]})
