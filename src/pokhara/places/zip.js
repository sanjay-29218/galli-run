import {site,frame,rect,slab,stairs,inside,edges,length,white,steel} from './site.js'
import {rings} from './rings.js'
import {light,pavers,tarmac,bed,plants,notices,bin,pot,parasol,cart,boundary,luggage} from './grounds.js'
import {boxes,board,windows,bench,person,flags,fence,ink,stone,PI,cos,sin,abs,max} from './kit.js'
export const start=[-2537.6,-4633.1],end=[-1083.3,-5382.1]
const hats=[0xe8452f,0x2f7fc4,0xf2c531,0x3f9b52,0xf4f1e8]
// Both ends of the long wire: a glazed deck on the ridge with two launch lanes,
// and the padded catching platform in the valley. The deck keeps the height of the ride.
export function station(at,launch){
  const a=launch?.75:1.095,P=frame(at,a),w=launch?7:6,d=launch?14:4,h=launch?4:2
  const deck=launch?rings[418939856]:rect(at,w*2,d*2,a)
  const flight=stairs(P(0,d+h*1.9),P(0,d-.25),2.4,0,h)
  const cabin=launch?[-4.4,9.6,4,4]:null
  const solids=[...[-1,1].map(s=>rect(P(s*(w-.3),0),.25,d*2,a)),...(cabin?[rect(P(cabin[0],cabin[1]),cabin[2],cabin[3],a)]:[])]
  return site(launch?'Sarangkot Zipline':'Hemja Zipline',launch?'सराङकोट जिपलाइन':'हेम्जा जिपलाइन',at,launch?28:19,[...P(0,d+h*1.9+2),'Platform'],(b,near)=>{
    const B=boxes(b,P,a)
    edges(deck,(p,q)=>{
      const l=length(p,q);b.wall(p,q,-3.5,h-.3,launch?0xede3cc:0xcbe2f6,launch?50:53,l/3,2);b.beam(p,q,h,h,.34,0x3e7059,48)
      if(launch&&l>16)windows(b,p,q,1.1,1.7,near?7:4,near?2.1:3.4,near,0x4a3a2c)
    })
    slab(b,deck,h-.3,.3,white,48,launch?60:54)
    flight.draw(b,near)
    for(const s of [-1,1])b.beam(P(s*1.3,d+h*1.9),P(s*1.3,d-.2),1.05,h+1.05,.07,steel,56)
    for(const s of [-1,1]){
      for(const t of [-1,0,1]){B(s*(w-.3),t*(d-.25),.3,.3,h,4.5,0xe6e9e6,56);if(near)for(const k of [-1,1])b.beam(P(s*(w-.3),t*(d-.25)),P(s*(w-1.5),t*(d-.25)),h+3.4,h+4.4,.12,0xe6e9e6,56)}
      for(const y of [.5,1.1,4.3])b.beam(P(s*(w-.3),-d),P(s*(w-.3),d),h+y,h+y,y>4?.22:.08,y>4?0xe6e9e6:steel,56)
      b.wall(P(s*(w-.3),-d),P(s*(w-.3),d),h+.12,h+1,0x86a9b4,64,d/1.2,1)
      // Green sheets on a light steel frame, open towards the snow peaks.
      b.wall(P(s*(w+.8),-d-.8),P(s*(w+.8),d+.8),h+4.42,h+6.1,0x3e7059,57,d,w/2,P(0,-d-.8),P(0,d+.8))
      for(const e of [-1,1])b.beam(P(s*(w+.8),e*(d+.8)),P(0,e*(d+.8)),h+4.5,h+6.18,.26,0x2c5443,50)
      if(near)for(let i=0;i<=(launch?6:3);i++){const v=-d+i*2*d/(launch?6:3);b.beam(P(s*w,v),P(0,v),h+4.36,h+5.95,.12,0xdfe3df,56)}
    }
    // Two steel portals carry the wires over the lip; padded buffers behind.
    for(const u of launch?[-2.2,.0,2.2]:[-1.6,0,1.6]){B(u,launch?-d+1.6:-2.3,.22,.22,h,3.95,u?0xd8432f:0x5c666c,56)}
    B(0,launch?-d+1.6:-2.3,launch?5.2:4,.3,h+3.8,.34,0xd8432f,56)
    // Ground before the stairs: a paved landing with beds, a ticket board, seats under a parasol, the van that brings people back.
    const g=d+h*1.9+2.6;pavers(b,[P(-6,d+.6),P(6,d+.6),P(6,g+3),P(-6,g+3)],launch?0xd2c9b8:0xc9c9c6,.08,launch?60:54)
    for(const s of [-1,1])bed(b,[P(s*4.6-1,g-4.4),P(s*4.6+1,g-4.4),P(s*4.6+1,g+1.8),P(s*4.6-1,g+1.8)],near,{soil:true})
    for(const s of [-1,1])light(b,P(s*3,g+2.4),near,2.8,0x3e7059)
    if(!near){return}
    notices(b,P,a,-2.5,g-4,near,{w:1.8,c:0xc8372e});bin(b,P(2.6,g-3.6),near);cart(b,P,a+(launch?.2:-.2),launch?7.8:-7.6,g+.4,near,launch?3:1)
    parasol(b,P(-7.6*(launch?1:-1),g),near,0x2f7fc4,0xf4f1e8,2.35,1.3);b.drum(...P(-7.6*(launch?1:-1),g),.7,.46,.05,0xe8e4da,50,.46,14);for(let k=0;k<3;k++){const q=P(-7.6*(launch?1:-1)+.85*cos(k*2.1),g+.85*sin(k*2.1));b.box(...q,.4,.4,.4,.05,0xd23b30,a+k,50,50);b.drum(...q,0,.13,.4,0xd23b30,50,.17,8)}
    const F=frame(P(0,d+.75),a)
    board(b,F,a,0,.1,h+(launch?3.05:4.42),launch?8.4:4.6,launch?1.25:1,0xc8372e,[['जिपलाइन',white,.7],['ZIPLINE',0xffe27a,.62]],1)
    if(launch){
      board(b,P,a,0,-d-.72,h+4.5,7.6,1,0xc8372e,[['ZIPLINE',white,.7]],-1)
      // Control cabin, harness rail, helmets on pegs, scales and the queue.
      const [u,v,cw,cd]=cabin;B(u,v,cw,cd,h,2.8,0xf0e6cc,50,48);B(u+cw/2,v-.4,.1,2.2,h+1,1.3,0x4b6a76,64);for(const s of [-1,1])B(u,v+s*cd/2,2.6,.1,h+1,1.3,0x4b6a76,64);B(u+cw/2,v+1.35,.1,.95,h,2.1,0x5b3524,30)
      b.beam(P(5.6,2),P(5.6,9),h+1.9,h+1.9,.07,steel,56);for(const k of [2,5.5,9])B(5.6,k,.07,.07,h,1.9,steel,56)
      for(let i=0;i<13;i++){const k=2.3+i*.52,c=hats[i%5];if(i%2){b.blob(...P(5.6,k),h+2.06,.15,.12,.18,c,50,10,a)}else{for(const o of [-.12,.12])B(5.6,k+o,.05,.05,h+.95,.9,ink);B(5.6,k,.12,.36,h+1.25,.07,c);B(5.6,k,.12,.36,h+.95,.07,c)}}
      for(const s of [-1,1]){for(let i=0;i<4;i++)b.drum(...P(s*1.1,-d+4+i*1.7),h,.17,.04,ink,50,.17,8),b.drum(...P(s*1.1,-d+4+i*1.7),h,.03,.95,0xd8b43a,56,.03,6);for(let i=0;i<3;i++)b.beam(P(s*1.1,-d+4+i*1.7),P(s*1.1,-d+5.7+i*1.7),h+.85,h+.85,.04,0xc8372e,50)}
      // Launch lanes painted yellow and black, with swing gates.
      for(let i=0;i<14;i++)B(-5+i*.77,-d+.35,.38,.5,h,.015,i%2?0x24262a:0xf2c531);for(const s of [-1,1]){b.beam(P(s*2.4,-d+.8),P(s*6.5,-d+.8),h+1.1,h+1.1,.07,0xf2c531,56);b.beam(P(s*2.4,-d+.8),P(s*6.5,-d+.8),h+.55,h+.55,.05,0xf2c531,56)}
      for(const k of [-3,.2,3.4])bench(b,P,a,-5.4,k,true,-PI/2)
      flags(b,P(-w,-d),h+4.4,P(-w-9,-d+6),1.4,1.2);flags(b,P(w,-d),h+4.4,P(w+9,-d+7),1.4,1.2)
      // Two winches with their red drums beside the wire feet.
      for(const s of [-1,1]){B(s*3.6,-d+3.4,1.1,.8,h,.5,0x5c666c,56);b.blob(...P(s*3.6,-d+3.4),h+.72,.5,.34,.34,0xb8322d,56,10,a)}
    }else{
      // Thick blue mats, a brake spring, and scooters waiting for the way back.
      B(0,-3.3,7.4,.7,h,1.9,0x2f5f9a);for(let i=0;i<4;i++)B(-2.7+i*1.8,-2.92,.06,.06,h,1.9,0xe8e4d8)
      for(let i=0;i<10;i++)B(0,-1-i*.12,.34,.05,h+3.45,.34,0xaab1b5,56)
      bench(b,P,a,-4.2,1.2,true);for(let i=0;i<7;i++)b.blob(...P(4.3+(i%3)*.36,2.4+(i>2?.36:0)),h+.12,.16,.13,.18,hats[i%5],50,9)
      for(const s of [-1,1]){const q=P(s*7.6,7.6);b.drum(...q,-.2,.05,5,0xcdbb94,30,.035,6)}for(const s of [-1,1])flags(b,P(s*7.6,7.6),4.8,P(s*6.8,-4.8),6.4,.7)
    }
  },{noTrees:(x,z)=>Math.hypot(x-at[0],z-at[1])<19,ids:launch?[418939856]:[],solids:[...solids,rect(P(launch?7.8:-7.6,d+h*1.9+3),1.8,.9,a)],floor:(x,z)=>flight.floor(x,z)??(inside(deck,x,z)?h:null),far:launch?1200:700,
    trees:launch?[[...P(10.5,-2),'shrub',1.2,0],[...P(-10,-3),'shrub',1.2,0],...plants(P,a,4.6,d+h*1.9+1.3,2,6.2),...plants(P,a,-4.6,d+h*1.9+1.3,2,6.2)]:[[...P(-10,2),'camphor',.6,0],[...P(9.5,-2),'bamboo',.6,0],...[-1,1].flatMap(s=>[0,1,2].map(i=>[...P(s*(2.2+i),5),i%2?'rose':'marigold',1.2,0]))],
    visitors:launch?[person(P(2.8,6),a+PI,'talk'),person(P(4,6.4),a-PI/2,'listen'),person(P(3.4,-8.6),a+PI,'photo'),person(P(-2.4,d+h*1.9+.4),PI-a,'read'),person(P(.6,d+h*1.9+3.6),a,'talk'),person(P(1.7,d+h*1.9+3.9),a+2,'listen')]:[person(P(-2.6,.4),a+PI,'photo'),person(P(4.6,-1),a+PI,'call')]})
}
export const zip=station(start,true)
