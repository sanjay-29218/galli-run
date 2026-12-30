import {open} from '../gaps.js'
import {frame,rect,slab,length,mix,edges,white,steel,inside} from './site.js'
import {rings} from './rings.js'
import {sitesOf} from './outlines.js'
import {level,levelTrees,boxes,oblong,lay,strip,sign,board,fence,lamp,bench,person,plane,planeSolid,coach,coachSolid,windows,ink,PI,cos,sin,max,min,round} from './kit.js'
import {runway,taxi,apron,perimeter,wallsOf,opened} from './airfields.js'
import {TAR,BED,bed,kerb,taxiKerb,roadKerb,stripe,arrow,zebra,guard,nepal,bin,pot,cart,luggage,plants,steps,tanker,tug,tugSolid,cones,flood} from './grounds.js'

// Terminal axes: u runs east along the front, v from the car park to the apron.
const at=[4475.3,2355],a=.4386,P=frame(at,a),hull=rings[956578973]
const local=(x,z)=>frame([0,0],-a)(x-at[0],z-at[1])
const front=-28.65,eaveN=-39,eaveS=36,colU=Array.from({length:15},(_,i)=>i*14-98)
// The roof line of the real hall: low at the tower end, a hump over departures,
// a long dip and the prow that sweeps up over the west end.
const line=[[-119,20.6],[-104,17.6],[-84,14.2],[-58,12.3],[-36,13],[-10,16.4],[14,17.8],[36,16.9],[62,13.8],[88,11.4],[112,10.9]]
const H=u=>{
  let i=1;while(i<line.length-1&&u>line[i][0])i++
  const [a0,h0]=line[i-1],[a1,h1]=line[i],g=j=>j<=0||j>=line.length-1?0:(line[j+1][1]-line[j-1][1])/(line[j+1][0]-line[j-1][0])
  const t=(u-a0)/(a1-a0),w=a1-a0,s0=i===1?-.2:g(i-1),s1=g(i)
  return h0*(1+2*t)*(1-t)**2+s0*w*t*(1-t)**2+h1*t*t*(3-2*t)+s1*w*t*t*(t-1)
}
const roofY=(u,v)=>H(u)+1.3*(1-(v/37)**2)-(v<0?0:.8*(v/36))

function hall(b,near){
  const B=boxes(b,P,a),n=near?58:22,U=i=>-119+231*i/n
  slab(b,hull,-3,3.2,0xdedbd2,48,48)
  // Glass front and back with white mullions, up to the curve of the roof.
  for(const [v,lo] of [[front,.3],[28.65,4.4]]){
    const from=v<0?-102:-102,step=near?3.4:12
    for(let u=from;u<102;u+=step){
      const e=min(102,u+step),y=x=>roofY(x,v)-.7
      b.quad([[P(u,v),lo],[P(e,v),lo],[P(e,v),y(e)],[P(u,v),y(u)]],0xa9cbdc,64,(e-u)/1.7,6)
      if(near)b.box(...P(u,v+(v<0?-.12:.12)),.16,.26,lo,y(u)-lo,0xe8ebea,a,50,50)
    }
    if(near)for(const y of [4.4,8.2])b.beam(P(-102,v+(v<0?-.14:.14)),P(102,v+(v<0?-.14:.14)),y,y,y<5?.42:.16,0xe8ebea,50)
  }
  B(0,28.75,204,.3,.2,4.2,0xd8d5cb,49)
  for(const s of [-1,1])for(let j=0;j<8;j++){
    const v=j*7.16-28.65,e=v+7.16
    b.quad([[P(s*102,v),.2],[P(s*102,e),.2],[P(s*102,e),roofY(s*102,e)-.7],[P(s*102,v),roofY(s*102,v)-.7]],0x9dc2d6,64,4,6)
    if(near)b.box(...P(s*102.1,v),.3,.3,.2,roofY(s*102,v)-.9,0xe8ebea,a,50,50)
  }
  // Standing-seam sheet above, pale soffit below, and the deep white fascia.
  const cols=near?7:3,V=j=>eaveN+(eaveS-eaveN)*j/cols
  for(let i=0;i<n;i++)for(let j=0;j<cols;j++){
    const c=[[U(i),V(j)],[U(i+1),V(j)],[U(i+1),V(j+1)],[U(i),V(j+1)]]
    b.quad(c.map(([u,v])=>[P(u,v),roofY(u,v)+.5]),0xc7ced2,57,231/n/2,75/cols/2)
    if(j===0||j===cols-1||near&&(i<4||i>n-4))b.quad(c.map(([u,v])=>[P(u,v),roofY(u,v)-.62]),0xf1efe8,50)
  }
  // Raised seams and a band of skylights along the hump.
  if(near)for(let u=-112;u<112;u+=7)for(let j=0;j<4;j++){const v=k=>eaveN+75*k/4;b.beam(P(u,v(j)),P(u,v(j+1)),roofY(u,v(j))+.56,roofY(u,v(j+1))+.56,.2,0xaab3b8,57)}
  for(let u=-84;u<=84;u+=near?14:28)for(const v of [-14,8])b.quad([[P(u-3.6,v),roofY(u-3.6,v)+.68],[P(u+3.6,v),roofY(u+3.6,v)+.68],[P(u+3.6,v+2.6),roofY(u+3.6,v+2.6)+.68],[P(u-3.6,v+2.6),roofY(u-3.6,v+2.6)+.68]],0x9fc2d0,64,4,2)
  for(let i=0;i<n;i++)for(const v of [eaveN,eaveS]){
    const f=v<0?-1:1
    b.quad([[P(U(i),v),roofY(U(i),v)-.62],[P(U(i+1),v),roofY(U(i+1),v)-.62],[P(U(i+1),v+f*.35),roofY(U(i+1),v)+.62],[P(U(i),v+f*.35),roofY(U(i),v)+.62]],0xfaf8f1,50,4,1)
  }
  for(const u of [-119,112])for(let j=0;j<cols;j++)
    b.quad([[P(u,V(j)),roofY(u,V(j))-.62],[P(u,V(j+1)),roofY(u,V(j+1))-.62],[P(u,V(j+1)),roofY(u,V(j+1))+.62],[P(u,V(j)),roofY(u,V(j))+.62]],0xfaf8f1,50,5,1)
  // Tree columns: a round trunk from which white ribs open like pointed arches.
  for(const u of colU){
    b.drum(...P(u,-33),0,.52,near?.7:.5,0xb9b6ad,49,.44,near?12:6)
    b.drum(...P(u,-33),.5,.38,5.2,0xf7f5ee,50,.3,near?12:6)
    const ribs=near?[[-7,1],[7,1],[-3.4,.7],[3.4,.7]]:[[-7,1],[7,1]],m=near?7:3
    for(const [w,f] of ribs){
      const pt=k=>{const t=k*PI/2/m,x=u+w*(1-cos(t)),top=roofY(max(-118,min(111,x)),-33)-.6;return [P(x,-33-1.2*sin(t)*f),5.6+(top-5.6)*sin(t)]}
      for(let k=0;k<m;k++){const [p,y]=pt(k),[q,z]=pt(k+1);b.beam(p,q,y,z,.3*f,0xf7f5ee,50)}
    }
    if(near)for(const s of [-1,1]){
      // A rib back to the glass carries the eave.
      const pt=k=>{const t=k*PI/2/5;return [P(u,-33+4.2*(1-cos(t))),5.6+(roofY(u,front)-6.3)*sin(t)]}
      if(s>0)for(let k=0;k<5;k++){const [p,y]=pt(k),[q,z]=pt(k+1);b.beam(p,q,y,z,.24,0xf7f5ee,50)}
    }
  }
  if(near){
    // Doors, canopies and names over departures and arrivals.
    for(const [u,ne,en] of [[14,'प्रस्थान','DEPARTURES'],[-56,'आगमन','ARRIVALS']]){
      B(u,-29.4,17,1.7,0,3.5,0xcfd8da,64,49)
      B(u,-31.2,20,4.4,3.5,.32,0xf4f2ea,50)
      for(let i=-3;i<=3;i++)B(u+i*2.4,-30.3,.12,.08,0,3.4,0x4b565d,56)
      B(u,-33.42,16,.1,3.86,.98,0x1f4f86,50)
      sign(b,ne,(l,y)=>[P(u+4-l,-33.5),4+y],.72,white);sign(b,en,(l,y)=>[P(u-3.6-l,-33.5),4.12+y],.46,white)
    }
    sign(b,'पोखरा अन्तर्राष्ट्रिय विमानस्थल',(l,y)=>[P(14-l,-40.1),roofY(14-l,-39)+1.05+y],2.3,0xc4302b)
    sign(b,'POKHARA INTERNATIONAL AIRPORT',(l,y)=>[P(14-l,-29.05),9.4+y],1.15,0xfdfcf6)
    for(let i=0;i<9;i++)b.box(...P(14-13+i*3.25,-39.7),.12,.12,roofY(14-13+i*3.25,-39),1.3,steel,a,56,56)
  }
  // Fixed bridges to the apron, on slim legs.
  for(const [p,q,r] of [[[-33.6,28.6],[-33.6,54],[-14,83]],[[29.4,27.9],[29.4,55],[48,80.5]]])for(const [s,e] of [[p,q],[q,r]]){
    const A=P(...s),Z=P(...e),l=length(A,Z),t=Math.atan2(Z[1]-A[1],Z[0]-A[0]),Q=frame(A,t),K=boxes(b,Q,t)
    K(l/2,0,l+2.6,3,4.6,.35,0x9ba4a8,56);K(l/2,0,l+2.6,2.9,4.95,2.4,0xb8ccd5,64,57);K(l/2,0,l+2.7,3.1,7.35,.22,white,57)
    // Legs in pairs: the mapped walkway runs between them.
    for(let d=6;d<l;d+=11){for(const s of [-1,1])K(d,s*1.3,.5,.5,0,4.6,0xaab0b0,49);K(d,0,.5,3.1,4.3,.32,0xaab0b0,49)}
    if(near)for(let d=0;d<=l;d+=2.4)for(const s of [-1,1])K(d,s*1.48,.12,.1,4.95,2.4,white)
  }
  // The doors on the ground, where these walkways end.
  if(near)for(const [u,v] of doors){const K=boxes(b,P,a);K(u,v+.05,2.1,.3,.2,2.3,0x1c2a30,64);for(const s of [-1,1])K(u+s*1.15,v+.35,.2,.9,0,2.75,white,50);K(u,v+.35,2.5,.9,2.6,.3,0x2c69a4,50);K(u,v+.6,2.1,1.1,.2,.03,0x3a3d3f,46)}
  tower(b,near)
}
function tower(b,near){
  // Its foot stands 113 m east and 33 m behind the terminal's centre.
  const c=[4608.4,2441.1],n=near?20:9
  const block=(ring,h)=>{slab(b,ring,-2,h+2,0xeae7dd,50,48);edges(ring,(p,q)=>{if(length(p,q)>5){b.beam(p,q,h+.5,h+.5,.34,white,50);for(const y of [1.1,4.6])if(y+1.7<h)b.wall(mix(p,q,.06),mix(p,q,.94),y,y+1.7,0x8fb0bd,64,length(p,q)/1.5,1)}})}
  block(sitesOf.atcBlock[1],7.5);block(sitesOf.fireBlock[1],8.2)
  b.lathe(...c,[[4.6,-2],[4.6,1],[3.3,6],[2.75,14],[2.7,24],[3.5,27.4],[5.4,29.4],[5.6,30.1],[5.6,30.6]],0xf0eee6,50,n,3)
  b.lathe(...c,[[5.6,30.6],[4.6,30.6]],0xb7b9b3,48,n)
  b.drum(...c,30.6,4.5,1,white,50,4.6,n);b.drum(...c,31.6,4.55,2.9,0x86a9b8,64,5.35,n)
  b.lathe(...c,[[5.5,34.5],[5.9,34.6],[5.8,35.15],[3.2,35.6],[0,35.8]],white,50,n)
  for(const [h,r] of [[8,2.99],[12.4,2.82],[16.8,2.76],[21.2,2.74]])b.drum(...c,h,r+.04,1.3,0x55707d,50,r,n)
  if(!near)return
  for(let i=0;i<20;i++){const t=i*PI/10,p=k=>[c[0]+k*cos(t),c[1]+k*sin(t)];b.beam(p(4.62),p(5.4),31.6,34.5,.1,white,50);b.beam(p(5.5),p(5.5),31.6,31.6,.05,steel,56);b.box(...p(5.5),.05,.05,30.6,1.05,steel,0,56,56)}
  for(const [x,z,h] of [[0,0,5],[1.4,.6,3.2],[-1.3,1,2.6],[.6,-1.6,3.6]])b.drum(c[0]+x,c[1]+z,35.5,.06,h,0xd9dcdc,56,.02,5)
}
// Hangar at the east end: a shallow vault, blue doors on the apron side.
function shed(b,near){
  const c=[4907,2590],t=.4506,Q=frame(c,t),K=boxes(b,Q,t),w=79,d=74,n=near?14:6,Y=u=>12.5+7*(1-(2*u/w)**2)
  for(let i=0;i<n;i++){
    const u=-w/2+w*i/n,e=u+w/n
    b.quad([[Q(u,-d/2),Y(u)],[Q(e,-d/2),Y(e)],[Q(e,d/2),Y(e)],[Q(u,d/2),Y(u)]],0xb9c4ca,57,w/n/2,d/2)
    for(const v of [-d/2,d/2])b.quad([[Q(u,v),-2],[Q(e,v),-2],[Q(e,v),Y(e)],[Q(u,v),Y(u)]],v<0?0xe5e2d8:0xdfe4e4,57,w/n/2,6)
  }
  for(const s of [-1,1])b.wall(Q(s*w/2,-d/2),Q(s*w/2,d/2),-2,12.5,0xe5e2d8,57,d/2,6)
  K(0,d/2+.25,64,.3,0,11.2,0x2f6a9d,57)
  if(near)for(let i=0;i<=8;i++)K(-32+i*8,d/2+.45,.3,.24,0,11.2,0x24527a,50)
  K(0,d/2+.4,68,.7,11.2,.7,white,50)
}


// Car park: five mapped aisles run from the drive to the back row. Everything is asphalt between
// the drive and the lawn by the public road; medians, lawns and hedges lie on top of it.
const aisles=[-48,-28.3,-8.6,10.6,30.3,50],rows=Array.from({length:12},(_,i)=>-68.5-i*2.95)
const median=[[-63,6],[-21,60],[49,60]]
const beds=[[0,-49,190,5.2],...median.map(([u,w])=>[u,-58.7,w,2.4]),...[-38.1,-18.4,1,20.4,40.1].map(u=>[u,-86,2.6,36]),[-79,-86,22,42],[61.5,-86,5,34],[90,-103,14,12]]
const G=frame([4462,2211],a),hut=[-20.6,2.2]
function landside(b,near){
  const B=boxes(b,P,a)
  lay(b,oblong(P,-1,-77.5,198,79),TAR,0xa2a4a7,47,3.4)
  lay(b,oblong(P,0,-34.6,212,7.4),.15,0xdcd7ca,60,2);if(near)kerb(b,[P(-106,-38.3),P(106,-38.3)],near,{c:roadKerb,h:.2})
  for(const [u,v,w,d] of beds)bed(b,oblong(P,u,v,w,d),near,{kerbs:{c:taxiKerb,h:.3,w:.2,each:2}})
  if(!near)return
  for(const u of aisles)for(const s of [-1,1])for(const v of rows)stripe(b,P,u+s*5.4,v,4.6,.1)
  for(const u of aisles.slice(0,-1)){arrow(b,P,u,-76,1.3);arrow(b,P,u,-96,1.3)}
  // Coach bays, taxi rank with numbers on the asphalt, and lane marks on the drive.
  for(let i=0;i<=2;i++)stripe(b,P,86.6+i*4.4,-79,.12,12)
  for(let i=0;i<=8;i++)stripe(b,P,57.6+i*4.9,-41.2,.1,2.4);stripe(b,P,77.2,-42.5,39.2,.1)
  for(let u=-94;u<92;u+=6)stripe(b,P,u,-54.5,3,.13)
  // Zebra crossings to both doors, bollards and trolleys along the walk.
  for(const u of [14,-56]){zebra(b,P,u,-42.4,8.4,7.4);zebra(b,P,u,-54.5,8.4,5.6)}
  for(let u=-96;u<=96;u+=4)if(Math.abs(u-14)>6&&Math.abs(u+56)>6)b.drum(...P(u,-35.5),.1,.13,.85,0xe0b63a,56,.13,8)
  for(const u of [-30,-34,-38,34,38])for(let i=0;i<5;i++){
    const v=-30.6-i*.36
    B(u,v,.62,.05,.55,.5,steel,56);B(u,v,.6,.9,.26,.05,steel,56);for(const s of [-1,1])B(u+s*.24,v-.36,.06,.14,.1,.14,ink)
  }
  for(let i=0;i<11;i++){
    // Flags along the front bed, as on every state building.
    const p=P(-46+i*4.4,-49);b.drum(...p,.1,.06,9.5,0xdfe2e2,56,.035,6)
    const c=[0xc4302b,0x2456a0,0x3a8a50,0xe8b433][i%4],q=(l,y)=>[P(-46+i*4.4+l,-49-.18*sin(l*3+i)),y]
    b.quad([q(.05,8),q(.85,7.8),q(.85,9.2),q(.05,9.4)],c,50);b.quad([q(.85,7.8),q(1.7,8),q(1.7,9.3),q(.85,9.2)],c,50)
  }
  nepal(b,P(2.4,-49),12.5,near,1.5)
  for(let u=-90;u<=90;u+=30)lamp(b,P(u,-52),9,near,a+PI/2)
  for(const u of [-38.1,1,40.1])for(const v of [-74,-98])lamp(b,P(u,v),9,near,a)
  const K=boxes(b,G,a)
  for(const [u,v] of [[-72,-36.6],[-24,-36.6],[26,-36.6],[70,-36.6],[-6,-61],[40,-61]])bin(b,P(u,v),near)
  for(const [u,v] of [[-44,-36.2],[-12,-36.2],[42,-36.2],[90,-36.2]])for(const k of [0,1.1]){pot(b,P(u+k,v),near,.15,1.5,0xe6e0d0)}
  for(const [u,v,n] of [[17.6,-34.6,5],[-51,-33.8,4],[37.6,-32.6,3],[62,-38,6],[-21,-34,3]])luggage(b,P,a,u,v,n,u|0)
  for(const u of [-70,-20,30,70])bench(b,P,a,u,-31,near)
  board(b,P,a,70,-39.4,2.2,3.2,1.1,0xe5b52e,[['TAXI',ink]],-1);for(const s of [-1,1])B(70+s*1.4,-39.4,.1,.1,0,2.2,ink,56)
  // Way in: guard hut, barriers and the big P by the mouth of the lot.
  board(b,P,a,-74,-62.8,2.3,2.6,1.7,0x1f4f86,[['P',white,.9],['पार्किङ',white,.5]],-1);board(b,P,a,-74,-62.7,2.3,2.6,1.7,0x1f4f86,[['P',white,.9],['PARKING',white,.46]],1);B(-74,-62.7,.12,.12,0,2.3,ink,56)
  guard(b,G,a,...hut,near,{barrier:1})
  cart(b,P,a,-88,-60.6,near,1);cart(b,P,a,58,-61,near,3)
}
// Entry gate with lettered beam where the approach road meets the forecourt.
function arch(b,near){
  const K=boxes(b,G,a)
  for(const s of [-1,1]){K(s*17,0,1.7,1.5,-.6,7.4,0xe6ded0,52);K(s*17,0,2.3,2.1,-.6,1.35,0xb9b0a0,49);K(s*17,0,1.9,1.7,5.9,.3,0xb8322d,50)}
  K(0,0,38,1.1,6.8,1.7,0xf4f2ea,50);for(const y of [6.72,8.46])K(0,0,38.3,1.4,y,.14,0x1f4f86,57)
  if(near)for(const f of [-1,1])sign(b,'पोखरा अन्तर्राष्ट्रिय विमानस्थल',(l,y)=>[G(f*l,f*.58),7.12+y],1.05,0x1f4f86)
}
const stands=[[-66,96,'atr',0x2d6a9f,0xe8b33a],[-4,104,'atr',0xb03a34,0xf0c850],[78,98,'atr',0x2f7f6a,0xe6e1d0],[118,98,'otter',0x274a84,0xc8372e],[146,100,'otter',0xa8322c,0x2f5f9e]].map(([u,v,k,c,d])=>[P(u,v),a,k,c,d])
const wagons=[[tanker,P(-80,112),a+.5],[tanker,P(104,84),a+PI/2],[tug,P(-52,84),a+2.2],[tug,P(24,92),a+PI/2],[tug,P(92,112),a-.4]]
function ramp(b,near){
  for(const [f,p,t] of wagons)f(b,p,t,near)
  for(const u of [-90,-4,82])flood(b,P(u,66),17,a,near)
  if(near){
    steps(b,P,a,-1.4,111.6,near);steps(b,P,a,80.6,105.6,near)
    cones(b,P,[[-10,112],[2.4,112],[-4,88],[72,106],[84.4,106],[78,82.6],[112,96],[124,96],[-72,104],[-60,104]])
    for(const [u,v,n] of [[-9,106.4,7],[72.6,99,6],[-73,94,5]])luggage(b,P,a,u,v,n,n)
  }
  for(const [p,t,k,c,d] of stands){
    plane(b,p,t,near,k,c,d)
    if(!near)continue
    const Q=frame(p,t),big=k==='atr'
    strip(b,Q(0,-22),Q(0,20),.24,.1,0xeebb38);lay(b,oblong(Q,0,big?-14.2:-8.6,4,.24),.1,0xeebb38,50)
    // A baggage train and the crew's van.
    const K=boxes(b,Q,t)
    if(big)for(let i=0;i<3;i++){K(-6-i*2.9,8,2.4,1.5,.45,.2,0xe0a92c);K(-6-i*2.9,8,2.1,1.3,.65,.8-.2*i,[0x6a3a34,0x33506e,0x5d5a45][i]);for(const s of [-1,1])K(-6-i*2.9+s*.8,8,.36,1.6,.08,.36,ink)}
  }
}

const airside=sitesOf.pia[1],near2=(x,z)=>airside.findIndex(p=>Math.hypot(p[0]-x,p[1]-z)<2)
const from=near2(4711.3,2272.9),to=near2(4089.4,2253.4)
const mapped=[
  [...airside.slice(from),...airside.slice(0,to+1),[4240,2290],[4326,2314],[4371,2336]],
  [[4580,2374],[4602,2382]],[[4619,2389.5],[4636,2397]],[[4651,2404],[4707,2430],[4817,2483],[4884,2536]]
]
const fences=open(opened(mapped,[[4088,2252,6],[4872.4,2526.5,5]]))
const strips=[[[4331.2,2515.2],[4299.8,2581.1],[4260.9,2662.8],[4240,2711]],[[4625.1,2650],[4593.3,2716.5],[4543.2,2822.5],[4530,2849]],[[3496.4,2199.9],[3463.2,2269.4],[3455,2291.7],[3455.7,2315.5],[3472.9,2343.6],[3510,2363]],[[3549.3,2186.3],[4283.5,2535.8],[4332,2559]],[[3509,2166],[3549.3,2186.3]]]
function field(b,near){
  runway(b,[3425.3,2322.9],[5520.7,3321.2],45,[[1,2],[3,0]],near)
  for(const s of strips)taxi(b,s,s===strips[3]?18:20,near)
  for(const k of ['front','ramp','cargo','hangarRamp'])apron(b,sitesOf[k][1],k==='front'?.074:.068,0xcdceca)
  if(near){for(const v of [66,136,176])strip(b,P(-84,v),P(328,v),.26,.1,0xeebb38);strip(b,P(-84,60),P(330,60),.3,.1,0xc8372e)}
  perimeter(b,fences,near)
  // Windsock by the midfield.
  const w=[4150,2640];b.drum(...w,0,.1,7,0xe8e4da,56,.06,6)
  for(let i=0;i<5;i++)b.quad([[[w[0]+i*.7,w[1]],6.2+.07*i],[[w[0]+i*.7+.7,w[1]+.1],6.27+.07*i],[[w[0]+i*.7+.7,w[1]+.1],7-.06*i],[[w[0]+i*.7,w[1]],7.05-.06*i]],i%2?white:0xe2622b,50)
}
const trees=[]
for(let u=-94;u<=94;u+=7.4)if(Math.abs(u+24)>24)trees.push([...P(u,-49),u%3>1?'palm':'bottlebrush',.62+.08*sin(u),.14])
for(let u=-96;u<=96;u+=1.05)if(Math.abs(u-14)>5&&Math.abs(u+56)>5)trees.push([...P(u,-46.8),'hedge',.62,.14,a])
for(let u=-95;u<=95;u+=2.4)trees.push([...P(u,-50.8),round(u)%3?'marigold':'rose',1.1,.14])
for(const [u,v,w,d] of beds.slice(4,9))for(let z=v-d/2+3,i=0;z<v+d/2-1;z+=5.6,i++)trees.push([...P(u,z),i%2?'bottlebrush':'camphor',.5+.1*sin(u+z),BED],...[1.7,3.4].map(k=>[...P(u,z+k),'marigold',1.1,BED]))
for(let z=-105,k=0;z<-68;z+=8,k++)for(const u of [-86,-79,-72])trees.push([...P(u+1.6*sin(z+u),z),['jacaranda','camphor','silkoak'][(k+(u|0)*2)%3&3]??'camphor',.72+.12*sin(u+z),BED])
trees.push(...plants(P,a,-79,-86,22,42,{rim:'hedge'}),...plants(P,a,61.5,-86,5,34,{rim:'flowers'}),...median.flatMap(([u,w])=>plants(P,a,u,-58.7,w,2.4,{rim:null,tree:['ashoka','shrub','rose','shrub'],every:4,scale:.62})),...plants(P,a,90,-103,14,12,{rim:'flowers',tree:'jacaranda',every:14,scale:.8}))
for(const [u,v] of [[-44,-36.2],[-12,-36.2],[42,-36.2],[90,-36.2]])for(const k of [0,1.1])trees.push([...P(u+k,v),'shrub',.75,.7])
const cars=[]
aisles.forEach((u,k)=>rows.forEach((v,i)=>{for(const s of [-1,1])if((i*5+k*7+s*2)%9<4&&i<11){
  const p=P(u+s*5.4,v-1.47),n=frame(p,a)(s,0)
  cars.push([['hatch','suv','taxi','micro','sedan','jeep','taxi','pickup'][(i*3+k*5+(s>0?1:0))%8],...p,Math.atan2(n[0]-p[0],p[1]-n[1]),i+k*3])
}}))
for(let i=0;i<8;i++){const p=P(60+i*4.9,-42.2),n=frame(p,a)(1,0);if(i<7)cars.push(['taxi',...p,Math.atan2(n[0]-p[0],p[1]-n[1]),i])}
const coaches=[[P(88.8,-79),a],[P(93.2,-79),a+PI]]
const face=yaw=>PI-a+yaw // models face +z
const visitors=[[12,-35,'talk'],[14.2,-34.6,'listen'],[17,-36,'phone'],[-54,-35.4,'talk'],[-52.2,-35,'listen'],[-58,-36,'phone'],[-61,-35,'photo'],[34,-34.6,'phone'],[36,-31.8,'talk'],[60,-39,'listen'],[64,-39.6,'talk'],[-20,-35,'photo'],[4,-60.6,'phone'],[-30,-60.8,'talk'],[22,-34.4,'talk'],[23.4,-34.2,'listen'],[-46,-34.6,'photo'],[-74,-35.6,'talk'],[-75.2,-35,'listen'],[63.4,-36.6,'call'],[-88,-62,'tea'],[58,-62.4,'talk'],[1.4,108.6,'talk'],[2.6,108.2,'listen'],[82.4,102.4,'phone'],[-20,-82,'phone'],[31,-73,'talk']].map(([u,v,t],i)=>person(P(u,v),face(i*1.9),t,undefined,i%3===0))
const doors=[[-33.9,27.57],[29.42,27.96]]
// A niche in the wall at each of them, deep enough to stand in.
const wall=hull.flatMap(p=>{const d=doors.find(q=>length(P(...q),p)<.6);if(!d)return [p];const k=[(4579.6-4394.7)/204.2,(2373.1-2286.4)/204.2],n=[k[1],-k[0]],at=(s,t)=>[p[0]+k[0]*s+n[0]*t,p[1]+k[1]*s+n[1]*t];return [at(1,0),at(1,1.1),at(-1,1.1),at(-1,0)]})
const solids=[wall,...colU.map(u=>rect(P(u,-33),.9,.9,a)),sitesOf.atc[1],sitesOf.atcBlock[1],sitesOf.fireBlock[1],sitesOf.hangar[1],...stands.flatMap(([p,t,k])=>planeSolid(p,t,k)),...coaches.map(c=>coachSolid(...c)),...wallsOf(fences),
  ...wagons.map(([f,p,t])=>tugSolid(p,t,f===tanker?6.8:3)),rect(G(...hut),2.2,2.2,a),...[-1,1].map(s=>rect(G(s*17,0),1.7,1.5,a)),...[[-33.6,34.6],[-33.6,45.6],[29.4,34],[29.4,45]].flatMap(([u,v])=>[-1.3,1.3].map(s=>rect(P(u+s,v),.6,.6,a)))]
const own=(x,z,r=0)=>{const [u,v]=local(x,z);return u>-122-r&&u<118+r&&v>-120-r&&v<34+r}
const grade=draw=>level(P(0,-34),draw)
const part=(at,radius,far,draw)=>({name:'Pokhara International Airport',at,radius,far,draw})
const sections=[
  part([4475.3,2700],1810,800,field),
  part(P(48,20),190,2600,grade(hall)),
  part(P(0,-86),150,420,(b,near)=>{landside(b,near);if(near)for(const [i,c] of coaches.entries())coach(b,...c,near,i)}),
  part(P(48,95),150,1300,ramp),
  part([4462,2211],24,1200,arch),
  part([4907,2590],70,1700,level([4895,2624],shed))
]
export const international={
  name:'Pokhara International Airport',ne:'पोखरा अन्तर्राष्ट्रिय विमानस्थल',at,radius:2010,far:2600,
  ids:[956578973,956578972,1137869848,1137877961,1077489692],solids,visitors,parked:cars,
  trees:trees,stops:[[...P(8,-45),'Departures'],[...P(56,-84),'Car park'],[...P(30,120),'Apron']],
  bare:(x,z)=>inside(airside,x,z)&&!(z<2170&&x>4215)||own(x,z,6),
  noStreetProps:(x,z,r=0)=>own(x,z,r),noPoles:(x,z)=>own(x,z,4),noTrees:(x,z)=>own(x,z,2)||inside(airside,x,z),
  sections,draw(b,near){for(const s of sections)s.draw(b,near)}
}
