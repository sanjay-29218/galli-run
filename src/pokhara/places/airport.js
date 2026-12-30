import {open} from '../gaps.js'
import {frame,rect,slab,edges,length,mix,white,steel,inside} from './site.js'
import {rings} from './rings.js'
import {sitesOf} from './outlines.js'
import {level,boxes,oblong,lay,strip,sign,board,gable,hip,windows,lamp,bench,person,plane,planeSolid,ink,cream,PI,cos,sin,round,max} from './kit.js'
import {runway,taxi,apron,perimeter,wallsOf,opened} from './airfields.js'
import {tarmac,bed,kerb,stripe,arrow,bays as slots,gate,guard,nepal,bin,pot,cart,luggage,boundary,boundarySolid,steps,tanker,tug,tugSolid,cones,TAR,BED} from './grounds.js'

// The old domestic airport: rubble stone between cream frames, blue sheet roofs,
// and the cream eight-sided tower that looks out of the bend between two wings.
const at=[981.1,1126.9],hull=rings[108189932],a=.683,P=frame([981,1127],a)
// The terminal roof reaches over the drive. Recess the doors beneath it.
const base=hull.map(([x,z],i)=>[x,z+(i===5?.85:i===6||i===7?1.65:0)])
const sky=0x4b93cf,sheet=0x3f86c4,rubble=0xcbe2f6
// Panels of rubble between cream posts with a framed opening in each bay.
function bays(b,p,q,y,h,near,{door=()=>false,glass=true,bay=3.6}={}){
  const l=length(p,q),n=max(1,round(l/bay)),t=Math.atan2(q[1]-p[1],q[0]-p[0]),F=frame(p,t),K=boxes(b,F,t),w=l/n
  b.wall(p,q,y,y+h,rubble,53,l/2.2,h/2.2)
  for(let i=0;i<=n;i+=near?1:2)K(min2(i*w,l),0,.36,.42,y,h,cream,50)
  K(l/2,0,l,.46,y+h-.3,.32,cream,50)
  for(let i=0;i<n;i++){
    const u=(i+.5)*w,d=door(i)
    K(u,0,w*.62,.3,y+(d?0:.95),d?h*.72:h-1.75,d?0x40505a:0x7b9aa8,64)
    if(near){
      for(const s of [-1,1])K(u+s*w*.31,0,.14,.44,y+(d?0:.9),d?h*.72:h-1.65,cream,50)
      K(u,0,w*.62+.3,.48,y+(d?h*.72:h-.82),.14,cream,50);if(!d){K(u,0,w*.62+.36,.56,y+.8,.13,cream,50);K(u,0,.06,.36,y+.95,h-1.75,white,50)}
    }
  }
}
const min2=(x,y)=>Math.min(x,y)
// The mapped drive runs under the eave of the front: no post stands in it.
const drive=[[953,1102.2],[971.3,1115.4],[983.5,1117.5],[992.5,1111.8],[1007.7,1093.2],[1049.5,1047]]
const clear=([x,z])=>drive.every(([a,b],i)=>{if(!i)return true;const [c,d]=drive[i-1],u=a-c,v=b-d,t=max(0,min2(1,((x-c)*u+(z-d)*v)/(u*u+v*v)));return Math.hypot(c+u*t-x,d+v*t-z)>1.5})
function terminal(b,near){
  const B=boxes(b,P,a)
  slab(b,base,-2,2,0xe6f0fa,53,48)
  edges(base,(p,q)=>bays(b,p,q,0,3.9,near,{door:i=>i%4===1}))
  slab(b,hull,3.6,.34,0xd8d4c8,48,48)
  // The lean-to roof that shades every front, on cream posts.
  edges(hull,(p,q)=>{
    const l=length(p,q),t=Math.atan2(q[1]-p[1],q[0]-p[0]);if(l<3)return
    const m=frame(mix(p,q,.5),t),s=inside(hull,...m(0,.6))?-1:1,F=frame(p,t)
    b.quad([[F(-.6,s*2.7),3.25],[F(l+.6,s*2.7),3.25],[F(l,-s*.2),4.6],[F(0,-s*.2),4.6]],sky,57,l/2,1.5)
    b.beam(F(-.6,s*2.7),F(l+.6,s*2.7),3.3,3.3,.24,0x2f6fa8,50)
    if(near)for(let u=1;u<l;u+=3.6)if(clear(F(u,s*2.45)))b.box(...F(u,s*2.45),.2,.2,0,3.15,cream,t,50,50)
  })
  // Upper storeys, gabled along the wings.
  for(const [u,v,w,d,h] of [[-20.6,14.4,14.6,26.5,3.5],[14.4,-10.6,15.4,42,3.5]]){
    const c=[P(u-w/2,v-d/2),P(u+w/2,v-d/2),P(u+w/2,v+d/2),P(u-w/2,v+d/2)]
    edges(c,(p,q)=>bays(b,p,q,4.1,h,near,{bay:3}))
    gable(b,(x,z)=>P(z,x),v,u,d,w,4.1+h,2.9,sheet,rubble,57,.9,53)
    for(const s of [-1,1])for(const e of [-1,1])b.beam(P(u+e*(w/2+.9),v+s*(d/2+.9)),P(u,v+s*(d/2+.9)),7.3,10.55,.28,cream,50)
  }
  // Link over the entrance, with the red-lettered board of a thousand arrivals.
  const p=P(-12.5,-.7),q=P(1.6,-12.9),t=Math.atan2(q[1]-p[1],q[0]-p[0]),F=frame(mix(p,q,.5),t),l=length(p,q)
  const K=boxes(b,F,t);K(0,3.4,l+4,6.4,4.1,2.9,cream,50,48);K(0,3.4,l+4.8,7.2,7,.3,sheet,57)
  if(near){
    K(0,-.6,8.6,.16,4.55,2.05,0xfaf7ee,50);for(const [y,h] of [[4.5,.1],[6.55,.1]])K(0,-.68,8.8,.2,y,h,0xb8322d,50)
    sign(b,'पोखरा विमानस्थल',(x,y)=>[F(-x,-.72),5.58+y],.8,0xb8322d);sign(b,'POKHARA AIRPORT',(x,y)=>[F(-x,-.72),4.78+y],.52,0xb8322d)
  }
  tower(b,near)
}
function tower(b,near){
  const c=P(-2.4,1.2),r=(k,o=0)=>Array.from({length:8},(_,i)=>[c[0]+k*cos(a+PI/8+i*PI/4+o),c[1]+k*sin(a+PI/8+i*PI/4+o)])
  const oct=(k,y,h,col,id,top=k)=>edges(r(k),(p,q,i)=>{const T=r(top);b.wall(p,q,y,y+h,col,id,k*.77/2,h/2,T[i],T[(i+1)%8])}),cap=(k,y,col,id=48)=>b.flat(r(k),y,col,id,[0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7],2)
  oct(2.75,0,14.2,cream,50,2.5);oct(2.5,14.2,1.5,cream,50,3.9);cap(3.9,15.72,0xc9c5ba);oct(3.9,15.45,.3,white,50)
  oct(2.75,15.7,1,cream,50,2.85);oct(2.85,16.7,2.2,0x5f7f8e,64,3.65);oct(3.7,18.9,.62,cream,50,4.1);cap(4.1,19.52,0xbdb8ab)
  oct(1.6,19.5,.9,white,50);cap(1.6,20.4,white)
  if(!near)return
  for(let i=0;i<8;i++){
    b.beam(r(2.88)[i],r(3.68)[i],16.7,18.9,.13,cream,50);b.beam(r(3.8)[i],r(3.8)[(i+1)%8],16.75,16.75,.06,0x54616a,56);b.beam(r(3.8)[i],r(3.8)[(i+1)%8],16.3,16.3,.05,0x54616a,56);b.box(...r(3.8)[i],.07,.07,15.7,1.1,0x54616a,0,56,56)
    if(i%2){const m=mix(r(2.64)[i],r(2.64)[(i+1)%8],.5);for(const y of [6.2,10])b.box(...m,.9,.34,y,1.15,0x4d626d,a+(i+1)*PI/4+PI/2+PI/8,64,50)}
  }
  for(const [x,z,h] of [[0,0,4.6],[1.1,.3,2.7],[-1,.7,3.1],[.4,-1.1,2.3],[2.7,2,1.9],[-2.6,-2,2.1]])b.drum(c[0]+x,c[1]+z,19.5,.05,h+.9,0xd8d8d2,56,.02,5)
  b.beam([c[0]-1.2,c[1]],[c[0]+1.2,c[1]],23,23,.05,steel,56)
}
// Arrivals: one stone room, a blue skirt and a small hipped roof with a clerestory.
const ap=[905.8,1137.2],at2=Math.atan2(5.9,6.8),A=frame(ap,at2)
function arrivals(b,near){
  const ring=sitesOf.arrivals[1],K=boxes(b,A,at2),w=9.6,d=18.2
  slab(b,ring,-2,2.2,0xe6f0fa,53,48)
  edges(ring,(p,q)=>bays(b,p,q,.2,3.7,near,{door:i=>i===2}))
  hip(b,A,0,0,w+3.6,d+3.6,3.75,1.3,d-2,0x3f95c9,57,'v')
  K(0,0,w-2.2,d-2.6,4.2,1.5,rubble,53);for(let i=-3;i<=3;i++)for(const s of [-1,1])K(s*(w/2-1.07),i*2.1,.1,1.1,4.75,.7,0x6f8f9d,64)
  hip(b,A,0,0,w-.6,d-1,5.7,1.5,d-7,sheet,57,'v')
  if(near)for(const s of [-1,1])board(b,frame(ap,at2+PI/2),at2+PI/2,0,s*(w/2+1.86),2.85,3.2,.8,white,[['आगमन',0x1f4f86],['ARRIVALS',0x1f4f86]],s)
}
// The way in from the highway: two gates in a low stone wall, asphalt round the loop of lawn.
const front=[[[948.6,1091.4],[963,1082.4],[1030,1030.4]]],mouths=[[[941.4,1093.2],.89],[[1036.2,1027],.89]]
const drives=[[[936,1086],[946,1097],[957.5,1108],[968,1114.6],[985,1115.6],[995.5,1108.5],[1004,1096.5],[1014,1098.6],[1022,1098]],[[953,1103],[975,1088],[1000,1071],[1040.5,1040]],[[1034,1021.5],[1040.5,1034],[1048,1047],[1054,1056],[1053,1062],[1030,1094],[1021,1099]]]
const island=[[976.5,1093.6],[984,1093],[988.6,1097.6],[989.6,1104.4],[1009,1080],[1030,1055.4]]
const court=[[950,1100],[972,1086],[977,1090.6],[975.4,1094.2],[984,1094.2],[988,1099],[989.4,1106],[1003,1089],[1009,1093],[1003,1104],[990,1117.5],[972,1118.6],[960,1111]]
const lawn=[[953,1092.8],[964,1086],[1031,1034.4],[1036.4,1041.6],[1000,1068],[972,1086.4],[957,1096.4]]
function garden(b,near){
  for(const d of drives)for(let i=1;i<d.length;i++){
    const F=frame(d[i-1],Math.atan2(d[i][1]-d[i-1][1],d[i][0]-d[i-1][0])),l=length(d[i-1],d[i]);lay(b,oblong(F,l/2,0,l+2.6,5.4),TAR,0xa2a4a7,47,3.2,[0,1,2,0,2,3])
  }
  tarmac(b,court,0xa2a4a7)
  bed(b,island,near,{kerbs:{c:[0xe9e6dc,0x4a90c0],h:.32,each:1.4}});bed(b,lawn,near,{kerbs:{h:.3}})
  for(const w of front)boundary(b,w,near,{h:.62,c:rubble,id:53,rail:.75,railC:0x3b4a55})
  if(!near)return
  for(const [i,[p,t]] of mouths.entries())gate(b,frame(p,t+PI/2),t+PI/2,0,0,8.4,near,{c:0x6fb2dc,words:i?[['IN',0x2f6b45],['TICKET',0x2f6fa8]]:[['OUT',0xb8322d],['POKHARA',0x2f6fa8]]})
  // Thatched hut in the lawn, clipped trees and crazy paving.
  const h=[985,1062.4];lay(b,Array.from({length:12},(_,i)=>[h[0]+4.2*cos(i*PI/6),h[1]+4.2*sin(i*PI/6)]),.2,0xdad4c6,54,1.6)
  b.drum(...h,.1,.12,2.4,0x6e553c,30,.12,6);for(let i=0;i<6;i++)b.drum(h[0]+2*cos(i*PI/3),h[1]+2*sin(i*PI/3),.1,.09,2.1,0x6e553c,30,.09,6)
  b.lathe(...h,[[3.4,1.95],[3.2,2.25],[1.5,3.25],[.25,4],[0,4.1]],0x8d7a58,63,18,1.2);b.drum(...h,.1,.8,.75,rubble,53,.8,12)
  for(const [x,z] of [[960,1091.4],[1006,1057.6],[1036,1044],[992,1088],[1010,1072]])lamp(b,[x,z],6.5,near,1)
  // Yellow lane line, parking marks and the short row for taxis.
  for(const d of drives.slice(1))for(let i=1;i<d.length;i++)for(let k=0;k<3;k++)strip(b,mix(d[i-1],d[i],.1+k*.33),mix(d[i-1],d[i],.26+k*.33),.12,.125,0xe9c23a)
  slots(b,P,a,-35.6,-14.6,7,near,{pitch:2.9,depth:5,c:0xf1efe6,stops:false})
  for(const [u,v,t] of [[-19,-4.4,0],[-22.5,-4.4,0],[-2,-17.5,PI/2]])bench(b,P,a,u,v,near,t)
  for(const [u,v] of [[-25.6,-4.3],[-15.4,-4.6],[-4.2,-15.4],[-10.6,-5.2]]){pot(b,P(u,v),near,0,1.4)}
  bin(b,P(-17,-5.2),near);bin(b,P(-3.6,-20),near);luggage(b,P,a,-8.4,-6.8,6,2);luggage(b,P,a,-21,-6.6,3,7)
  nepal(b,[1000,1078],9.5,near,1.3);for(const [i,p] of [[995.5,1081.6],[1004.5,1074.6]].entries()){b.drum(...p,.1,.05,8,0xdfe2e2,56,.035,6);const c=[0x4a90c0,0xc8372e][i],q=(l,y)=>[[p[0]+l,p[1]+.3*l+.1*sin(l*4)],y];b.quad([q(.04,6.4),q(.8,6.3),q(.8,7.7),q(.04,7.8)],c,50);b.quad([q(.8,6.3),q(1.6,6.5),q(1.6,7.8),q(.8,7.7)],c,50)}
  cart(b,frame([946,1089.4],-.5),-.5,0,0,near,0)
}
const stands=[[[905,1195],a+PI,'atr',0x9c3440,0xe6b63c],[[867,1244],a+PI,'otter',0x274a84,0xc8372e],[[838,1279],a+PI,'otter',0x2f7f6a,0xe9c04a],[[806,1322],a+PI,'otter',0xb5402f,0x2f5f9e]]
const edge=sitesOf.old[1],k0=edge.findIndex(p=>p[0]===1183.5),k1=edge.findIndex(p=>p[0]===767.6)
const mapped=[[[1023,1116],[1060,1068],[1128,968],...[...edge.slice(k0),...edge.slice(0,k1+1)],[850,1190],[896,1143]]]
// Where the boundary of the airfield brushes a street the wall stops.
const fences=open(opened(mapped,[[1192.3,907,4],[1336.7,762.7,7],[1287.1,1298.4,5],[759.9,1539.3,9],[1354,746,24],[1385.6,1241.6,8],[1240,1272,54],[782,1558,29],[644.8,1437.5,5]]))
const wagons=[[tanker,[884,1236],a+1.2],[tug,[916,1172],a+PI],[tug,[872,1222],a+2.4]]
// Low wall, clipped trees and the picket gate through which passengers walk out to the aircraft.
function airside(b,near){
  for(const [f,p,t] of wagons)f(b,p,t,near)
  if(!near)return
  const S=(p,t)=>frame(p,t);steps(b,S([909,1209],a+PI),a+PI,1.4,0,near,1.2)
  cones(b,(u,v)=>[u,v],[[921,1190],[890,1200],[914,1211],[853,1250],[858,1256],[826,1284],[845,1274]]);luggage(b,S([902,1184],a),a,0,0,7,1);luggage(b,S([871,1236],a),a,0,0,4,5)
  // The yellow loop on the asphalt that every pilot follows.
  const c=[902,1236];for(let i=0;i<22;i++){const p=k=>[c[0]+26*cos(k*PI/11),c[1]+15*sin(k*PI/11)];strip(b,p(i),p(i+1),.22,.105,0xeebb38)}
}
function field(b,near){
  runway(b,[816.5,1509.9],[1743.7,399.4],30,[[0,4],[2,2]],near)
  apron(b,sitesOf.oldRamp[1],.068,0xadaeb0,47)
  for(const s of [[[941,1226.8],[975,1268],[990.7,1301]],[[799,1396],[818,1420],[842,1440],[860,1458]]])taxi(b,s,15,near)
  perimeter(b,fences,near,1.3)
  if(near)strip(b,[782,1372],[944,1178],.24,.1,0xeebb38)
}
const trees=[[955,1093.6],[962,1089.4],[970,1084],[996,1064.6],[1005,1058],[1016,1050],[1026,1042.4]].map(([x,z],i)=>[x,z,i%3?'ashoka':'bottlebrush',i%3?.4+.05*(i%2):.7,BED])
for(const [x,z] of [[1020,1041],[1000,1056.6],[982,1092.4],[997,1086],[1016,1066]])trees.push([x,z,'camphor',.5,BED])
for(let i=0;i<40;i++){const t=i/39;trees.push([956+t*74,1091.8-t*54.4,i%6===5?'shrub':i%2?'marigold':'rose',i%6===5?.7:1,BED])}
for(let i=0;i<30;i++){const t=i/29,p=mix(island[4],island[5],t),q=mix(island[3],island[0],t);trees.push([p[0]-1.2,p[1]-.2,i%2?'rose':'marigold',1,BED]);if(i<14)trees.push([985.4+1.6*sin(i),1096+i*.55,'marigold',1,BED])}
for(let i=0;i<26;i++)trees.push([...P(-28.4+i*.62,-4.9+1.6),'hedge',.5,.05,a])
for(const [u,v] of [[-25.6,-4.3],[-15.4,-4.6],[-4.2,-15.4],[-10.6,-5.2]])trees.push([...P(u,v),'shrub',.7,.55])
const visitors=[[-9,-6.4,'talk'],[-7.4,-7.4,'listen'],[-3,-11,'phone'],[-20,-5.8,'photo'],[-24,-6,'phone'],[-13,-7.2,'phone'],[-5.6,-9.4,'talk'],[-4.6,-10.2,'listen'],[-29,-8.2,'call'],[-30.4,-9,'talk']].map(([u,v,t],i)=>person(P(u,v),PI-a+i*2.1,t,undefined,i<2))
const parked=[[-28.35,'hatch'],[-25.45,'taxi'],[-22.55,'jeep'],[-19.65,'taxi'],[-16.75,'micro'],[-13.85,'taxi']].map(([u,k],i)=>{const p=P(u,-12.2),n=P(u,-12.2-(i%3===1?1:-1));return [k,...p,Math.atan2(n[0]-p[0],p[1]-n[1]),i]}).filter(c=>c[0])
const name='Pokhara Airport',part=(at,radius,far,draw)=>({name,at,radius,far,draw})
const sections=[
  part([1186,1075],980,800,field),
  part(at,62,1700,level([981,1108],terminal)),
  part(ap,22,900,level([905,1126],arrivals)),
  part([985,1065],80,420,garden),
  part([855,1262],110,900,(b,near)=>{for(const s of stands)plane(b,...s.slice(0,2),near,...s.slice(2));airside(b,near)})
]
const own=(x,z,r=0)=>Math.hypot(x-978,z-1092)<66+r&&!(z<1035&&x<960)
export const airport={
  name,ne:'पोखरा विमानस्थल',at,radius:2010,far:1700,ids:[108189932,220704649],
  solids:[base,sitesOf.arrivals[1],...stands.flatMap(([p,t,k])=>planeSolid(p,t,k)),...wallsOf(fences),...front.flatMap(w=>boundarySolid(w)),...wagons.map(([f,p,t])=>tugSolid(p,t,f===tanker?6.8:3)),...mouths.flatMap(([p,t])=>[-1,1].map(s=>rect(frame(p,t+PI/2)(s*4.2,0),.7,.7,t)))],
  trees,visitors,parked,stops:[[...P(-14,-13.5),'Old departures'],[930,1206,'Apron'],[916,1121,'Arrivals']],
  bare:(x,z)=>inside(edge,x,z)||own(x,z),noStreetProps:(x,z,r=0)=>own(x,z,r)&&!inside(edge,x,z)||inside(edge,x,z),
  noPoles:(x,z)=>own(x,z)||inside(edge,x,z),noTrees:(x,z)=>own(x,z)||inside(edge,x,z),
  sections,draw(b,near){for(const s of sections)s.draw(b,near)}
}
