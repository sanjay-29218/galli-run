import {frame,white,inside} from './site.js'
import {sitesOf} from './outlines.js'
import {block,facade,porch} from './storeys.js'
import {tarmac,pavers,stripe,bays,bed,plants,boundary,boundarySolid,gate,guard,notices,bin,pot,cart,parasol,kerb,nepal,cones} from './grounds.js'
import {level,lay,board,sign,bench,stall,person,lamp,oblong,boxes,ink,PI,cos,sin} from './kit.js'
// Gandaki hospital: the ward block and the emergency wing either side of the drive.
const ward=sitesOf.hospital[1],er=sitesOf.emergency[1],at=[2866,-295]
// The lane ends under the overhang of the ward block.
const base=ward.map(([x,z],i)=>[x,z-(i===7||i===8?1.8:0)])
const [W,wa]=facade(base,6),[E,ea]=facade(er,0),red=0xc8322b
function ambulance(b,p,a){
  const P=frame(p,a),B=boxes(b,P,a);B(0,0,1.8,4.7,.35,.9,white);B(0,.55,1.76,3.5,1.25,.95,white);B(0,-1.42,1.6,.6,1.25,.62,0x3a4d58,64);b.quad([[P(-.85,-1.72),1.24],[P(.85,-1.72),1.24],[P(.8,-1.15),2.1],[P(-.8,-1.15),2.1]],0x3a4d58,50)
  for(const s of [-1,1]){B(s*.91,0,.02,4.6,.78,.16,red);B(s*.9,-.4,.03,.8,1.36,.55,0x3a4d58,64);B(s*.9,1.3,.03,.16,1.4,.6,red);B(s*.9,1.3,.03,.6,1.62,.16,red);for(const v of [-1.5,1.45]){b.blob(...P(s*.84,v),.33,.12,.33,.33,ink,50,10,a)}B(s*.6,-2.37,.32,.04,.72,.18,0xf5f0d8,89)}
  B(0,-.6,1.1,.3,2.2,.14,0x2f62c9,89);B(0,2.36,1.5,.03,.5,1.5,0xe6e9e8)
}
const wards=(b,near)=>{
  const top=block(b,ward,4,{base,c:0xf2e4cb,trim:0x6f98a8,skip:[6],tanks:3,gap:4.3},near);porch(b,W,wa,0,11,5,3.5,near)
  board(b,W,wa,0,5.1,3.45,10.4,1.15,0x1f6f8f,[['GANDAKI HOSPITAL',white,.62]],1,near)
  if(near){const s=[W(-6.4,.42),wa];board(b,W,wa,0,.3,top-1.1,13,1.9,0xf6f3ea,[['गण्डकी अस्पताल',0x1c5f86,.8]],1)}
}
const urgent=(b,near)=>{
  block(b,er,3,{c:0xf4eee2,trim:0xc56a5a,skip:[0],tanks:2},near);porch(b,E,ea,0,14,6.4,3.8,near)
  board(b,E,ea,0,6.5,3.7,13.6,1.2,red,[['EMERGENCY',white,.72]],1,near);if(!near)return
  board(b,E,ea,0,.35,8,8.2,1.5,0xf6f3ea,[['आकस्मिक',red,.8]],1)
  const B=boxes(b,E,ea);for(const s of [-1,1]){B(s*12.5,.12,2.6,.1,.75,2.6,0xfaf7ee);B(s*12.5,.2,1.8,.1,1.8,.5,red);B(s*12.5,.21,.5,.1,1.15,1.8,red)}
  // Trolley and wheelchairs at the door, rows of waiting chairs under the canopy.
  B(3.6,1.6,.7,2,.78,.12,0x3f7f9c);for(const s of [-1,1])for(const t of [-1,1])B(3.6+s*.3,1.6+t*.8,.05,.05,.16,.62,0x9aa3a6,56)
  for(let i=0;i<8;i++){B(-6+i*.58,.9,.5,.46,.58,.06,0x2f7fae);B(-6+i*.58,.7,.5,.06,.62,.48,0x2f7fae)}
}
// Forecourt of the emergency wing: asphalt to the lane, three ambulance bays, a planted strip under the windows.
const vans=[15,18.6].map(u=>[E(u,4.4),ea]).concat([[E(4.3,8.4),ea+PI/2]]),stall0=wa,shops=[W(4.7,9.9),W(.9,9.9)]
const yard=[[2887.6,-310.4],[2903.9,-313.2],[2908.6,-289.8],[2890.6,-286.2]],Y=frame([2897.6,-299.6],-.2),ya=-.2
const wallER=[[2838.7,-257],[2846,-210.8],[2902.2,-219.7],[2895.4,-262]],wallW=[W(-1.3,11.1),W(-2.8,11.1)]
const shed=[-4.6,-1.6],beds=[[E,ea,-16,2.6,13,2.4],[W,wa,3.4,4,5,3.2],[Y,ya,5.2,-3.6,7.4,11]]
function drive(b,near){
  tarmac(b,oblong(E,0,6.3,45,8));tarmac(b,oblong(E,-16,5.6,13,2.4));pavers(b,oblong(W,-3,6.3,18.4,9.4),0xd6d0c2)
  tarmac(b,yard,0xb0b0ae);bed(b,oblong(Y,5.2,-3.6,7.4,11),near)
  for(const [P,,u,v,w,d] of beds.slice(0,2))bed(b,oblong(P,u,v,w,d),near,{soil:true})
  bays(b,E,ea,13.2,2.2,3,near,{pitch:3.5,depth:4.8});bays(b,Y,ya,-7.4,-11.6,3,near,{pitch:2.7,depth:4.8})
  boundary(b,wallER,near,{h:.8,rail:1,c:0xe9e2d2,railC:0x3f6f8a});boundary(b,wallW,near,{h:.7,rail:.9,c:0xe9e2d2,railC:0x3f6f8a})
  gate(b,W,wa,-5.6,11.2,5,near,{c:0x6f98a8,words:[['OPD',0x1f6f8f],['IN',0x1f6f8f]]})
  // Tin roof for the motorbikes, name wall at the edge of the garden.
  const B=boxes(b,Y,ya),[su,sv]=shed;for(const u of [-3.4,0,3.4])for(const v of near?[-1.1,1.1]:[0])B(su+u,sv+v+5.4,.09,.09,0,2.3,0x6a757b,56)
  b.quad([[Y(su-3.8,sv+3.9),2.55],[Y(su+3.8,sv+3.9),2.55],[Y(su+3.8,sv+7),2.2],[Y(su-3.8,sv+7),2.2]],0x7f9aa6,57,3.8,1.6)
  const G=frame([2901.6,-288.9],-.18),a=-.18;b.box(...G(0,0),8.4,.5,-.4,1,0xcbe2f6,a,53,54);board(b,G,a,0,0,.7,8,2.1,0x1f6f8f,[['गण्डकी अस्पताल',white,.72],['GANDAKI HOSPITAL',0xf6e6a0,.55]],1,near);board(b,G,a,0,-.12,.7,8,2.1,0x1f6f8f,[['GANDAKI HOSPITAL',white,.36]],-1,near)
  for(const [p,a] of near?vans:[])ambulance(b,p,a);nepal(b,E(-9.6,8.6),8,near)
  shops.forEach((p,i)=>stall(b,frame(p,stall0),stall0,0,0,3.4,2.4,near,{wall:i?0xc2503c:0x3c8a5f,text:i?['चिया',white]:['औषधि पसल',white]}))
  if(!near)return
  // Red crosses on the bays, arrows of the drive, a white band before the door.
  for(const u of [14.95,18.45,21.95]){stripe(b,E,u,7.9,1.5,.4,red);stripe(b,E,u,7.9,.4,1.5,red)}
  for(let i=0;i<9;i++)stripe(b,E,-3.6+i*.9,9.6,.45,1.4)
  for(const u of [-22,24])kerb(b,[E(u,2.4),E(u,10.2)],near)
  guard(b,E,ea,-20.6,8.2,near,{trim:0x2d6f8f,sign:'IN'});notices(b,E,ea,9.6,3.6,near,{w:2.8});notices(b,W,wa,-10.4,6.2,near,{w:2.6})
  for(const [P,A,u,v,t] of [[E,ea,-9,4.6,PI],[E,ea,-12,4.6,PI],[W,wa,3.4,7.2,0],[Y,ya,.4,-5,PI/2],[Y,ya,.4,-1,PI/2]])bench(b,P,A,u,v,true,t)
  for(const p of [E(-7.6,6.9),E(8.2,7.2),W(-8.8,8.6),Y(.6,-7.4)])bin(b,p,near);for(const s of [-1,1]){pot(b,E(s*7.5,7),near,0,1.2);pot(b,W(s*6.1,5.9),near,0,1.1)}
  cart(b,Y,ya,2.4,9.6,near,3);parasol(b,W(-10.6,2),near,0x2f8a55,0xf4f1e8);cones(b,E,[[12.6,7.6],[12.6,9.4]])
  // Oxygen bottles by the ward door, laundry on the line behind.
  for(let i=0;i<6;i++)b.drum(...W(6.4+.3*(i%3),1.2+.3*(i>2)),0,.12,1.25,[0x2f3f4a,0x3f7f9c][i%2],56,.1,10)
  for(const p of [[2895,-345],W(-11.4,10.2),E(-22.2,9.4),E(23.6,9.6),Y(1,6)])lamp(b,p,6.5,true,1.6)
}
const lines=(b,near)=>{ // sheets drying in the court between the two wings
  const L=[[2852,-237.6],[2866,-240]];for(const p of L)b.box(...p,.08,.08,0,2.1,0x8b9396,0,56,56);b.beam(...L,2,2,.02,0xd9d5ca)
  if(near)for(let i=0;i<8;i++){const p=t=>[L[0][0]+14*t,L[0][1]-2.4*t],t=.06+i*.115;b.quad([[p(t),.75+.1*(i%2)],[p(t+.09),.75],[p(t+.09),2],[p(t),2]],[0xf6f4ee,0xbfe0d8,0xf6f4ee,0xcfe0ee][i%4],50)}
}
export const hospital={name:'Gandaki Hospital',ne:'गण्डकी अस्पताल',at,radius:96,far:900,ids:[sitesOf.hospital[0],sitesOf.emergency[0]],
  sections:[{name:'Gandaki Hospital',at:[2857,-345],radius:46,far:900,draw:level([2872,-340],wards)},{name:'Gandaki Hospital',at:[2869,-242],radius:40,far:900,draw:(b,near)=>{level([2866,-255],urgent)(b,near);lines(b,near)}},{name:'Gandaki Hospital',at:[2872,-280],radius:72,far:420,draw:drive}],
  draw(b,near){for(const s of this.sections)s.draw(b,near)},
  solids:[base,er,...vans.map(([p,a])=>oblong(frame(p,a),0,0,2,4.8)),...shops.map(p=>oblong(frame(p,stall0),0,0,3.4,2.4)),oblong(frame([2901.6,-288.9],-.18),0,0,8.4,.6),...boundarySolid(wallER),...boundarySolid(wallW),...[-8.1,-3.1].map(u=>oblong(W,u,11.2,.7,.7)),oblong(E,-20.6,8.2,2.1,2.1),oblong(Y,2.4,9.6,1.8,.9)],
  bare:(x,z)=>{const e=[x-E(0,0)[0],z-E(0,0)[1]],u=e[0]*cos(ea)+e[1]*sin(ea),v=-e[0]*sin(ea)+e[1]*cos(ea),k=[x-W(0,0)[0],z-W(0,0)[1]],s=k[0]*cos(wa)+k[1]*sin(wa),t=-k[0]*sin(wa)+k[1]*cos(wa);return u>-23&&u<23&&v>0&&v<10.4||s>-12.4&&s<6.4&&t>0&&t<11||inside(yard,x,z)},
  parked:[...Array.from({length:10},(_,i)=>[i%3?'moto':'scooter',...Y(-7.7+i*.68,3.4),ya+.06*sin(i*5),i]),['suv',...Y(-6.1,-9.2),ya,2],['taxi',...Y(-3.4,-9.2),ya+PI,1],['hatch',...E(21.9,4.6),ea,3],['taxi',...E(-15,8.6),ea+PI/2,2]],
  stops:[[...E(0,8.4),'Emergency'],[2894,-330,'Hospital gate']],
  trees:[[2835,-243,'silkoak',.8,0],[2838.6,-222,'jacaranda',.85,0],[2858,-232,'camphor',.6,0],[2885.5,-241,'pipal',.5,0],[2897.4,-245,'ashoka',.75,0],[2899.6,-232,'ashoka',.75,0],[2896.2,-257,'ashoka',.7,0],[2870,-213.6,'bottlebrush',.6,0],[2884,-215.8,'bottlebrush',.6,0],
    [...Y(4.2,-6),'jacaranda',.7,.16],[...Y(6.2,-.6),'camphor',.6,.16],...plants(...beds[0]),...plants(...beds[1]),...plants(Y,ya,5.2,-3.6,7.4,11,{rim:'hedge'}),...[-1,1].flatMap(s=>[[...E(s*7.5,7),'rose',1.3,.46],[...W(s*6.1,5.9),'marigold',1.3,.42]])],
  visitors:[person(E(-1,6.9),ea,'talk'),person(E(.2,7.1),ea+2,'listen'),person(E(-7,7.4),ea,'phone'),person(W(1.4,6.4),wa,'talk'),person(W(2.6,6.6),wa+PI/2,'listen'),person(W(1.4,12.3),PI-wa,'tea'),person(E(9,9.2),ea+PI,'call'),person(E(9.4,5.2),PI-ea,'read'),person(E(-20.4,10),ea,'call','M08'),person(W(-9.6,7.6),PI-wa,'read'),person(W(4.4,12.3),PI-wa,'talk'),person(Y(2.4,8.4),PI-ya,'offer','M05'),person(Y(-1.2,-6),ya,'phone'),person(E(16.8,7.6),ea,'talk'),person(E(17.6,8.3),ea+2.4,'listen')]}
