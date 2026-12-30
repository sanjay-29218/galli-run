import {ring,rect,frame,gold,white,edges,inside} from './site.js'
import {soldier} from './figure.js'
import {kerb,roadKerb,bin,pot,parasol,cart} from './grounds.js'
import {level,boxes,lay,board,fence,stall,person,lamp,sign,ink,stone,PI,cos,sin,oblong} from './kit.js'
// Prithvi Chowk: the crossing of the two highways, round a soldier's statue.
const at=[1672.5,1.4],isle=[1673.4,1],R=7.6,bronze=0x7a6238
const B0=frame([1691.5,11.5],.5)
function island(b,near){
  const n=near?32:14,rim=ring(isle,R,n),[x,z]=isle
  edges(rim,(p,q,i)=>{b.wall(p,q,-.5,.42,i%2?0xf2c230:0x2b2d2f,50);b.wall(p,q,.42,.42,white,48);const s=k=>[x+(k[0]-x)*.95,z+(k[1]-z)*.95];b.quad([[p,.42],[q,.42],[s(q),.42],[s(p),.42]],0xd9d5c8,48)})
  const lawn=ring(isle,R*.95,n);for(let i=0;i<n;i++)b.quad([[isle,.4],[isle,.4],[lawn[i],.4],[lawn[(i+1)%n],.4]],0x6fa04c,45,1,1)
  // Octagonal steps, polished pedestal and the standing soldier in bronze.
  for(const [r,y,h,c] of [[2.6,.4,.3,0xd8d2c4],[2.1,.7,.3,0xe4dfd2],[1.6,1,.3,0xd8d2c4]])b.drum(x,z,y,r,h,c,52,r,8)
  b.box(x,z,1.7,1.7,1.3,.3,0x7c2f2a,0,52,52);b.box(x,z,1.35,1.35,1.6,1.9,0x8f3a32,0,52,52,.92);b.box(x,z,1.6,1.6,3.5,.2,0xe4dfd2,0,52,52)
  soldier(b,[x,z],3.7,0,1.55,near,bronze)
  if(!near)return
  b.box(x,z+.68,1,.05,2.2,.7,gold,0,56,56);for(let i=0;i<4;i++)b.box(x,z+.71,.8-.1*(i%2),.02,2.32+i*.13,.05,ink)
  // Wreaths left at the foot, brass pots on the corners of the steps.
  for(const [u,k] of [[-.55,0],[.5,1]])for(let i=0;i<12;i++){const t=i*PI/6;b.blob(x+u+.24*cos(t),z+.98+.05*sin(t),1.32+.26+.24*sin(t),.075,.075,.06,[0xe8912a,0xd8412f,0xf0c33a][(i+k)%3],50,6)}
  for(const [u,v] of [[-1.45,-1.45],[1.45,-1.45],[-1.45,1.45],[1.45,1.45]])pot(b,[x+u,z+v],true,.7,.8,0xb8862c)
  const rail=ring(isle,4.1,16);edges(rail,(p,q)=>{b.beam(p,q,1.15,1.15,.05,0xb8862c,56);b.beam(p,q,.72,.72,.04,0x2f5f45,56);b.box(...p,.08,.08,.4,.85,0x2f5f45,0,56,56)})
  for(let i=0;i<4;i++){const t=PI/4+i*PI/2,p=[x+5.9*cos(t),z+5.9*sin(t)];b.drum(...p,.4,.07,4.6,ink,56,.05,8);for(const s of [-1,1]){const q=[p[0]+s*.45*sin(t),p[1]-s*.45*cos(t)];b.beam(p,q,4.8,4.95,.05,ink,56);b.blob(...q,5.05,.17,.2,.17,0xfff0c8,89,8)}}
}
// Islands in the gaps between the carriageways, corners of the pavement where people wait, park and buy.
const gaps=[[[1687.2,10.9],[1688.2,9],[1698.5,14.9]],[[1659.3,15.3],[1663.2,17.8],[1657,22.5]],[[1653.5,-18],[1661.5,-14],[1658,-11.5]]]
const south=[[1678,22.3],[1687,21.8],[1698.3,26.8],[1694.9,33.2],[1677.6,24.9]],east=[[1692.6,-4.5],[1698.7,-13],[1700,-1.2],[1708.6,4.6],[1706.5,5.4],[1694.3,-1.8]]
const police=[1660,18.5],T0=frame([1696.6,-11.2],-PI/2-.25),ta=-PI/2-.25,rowA=.48,row=frame([1680.6,24.6],rowA)
function kerbs(b,near){
  for(const [i,g] of gaps.entries()){lay(b,g,.2,i===2?0x8fb870:0xc9c4b6,i===2?45:60,1.2);kerb(b,g,near,{c:roadKerb,h:.26,w:.22,each:1.1,closed:true})}
  for(const g of [south,east]){lay(b,g,.08,0xcfc8ba,60,1.8);if(near)kerb(b,g,near,{h:.16,w:.16,closed:true})}
  for(const u of [-2.4,2.4])b.box(...B0(u,0),.12,.12,.2,3.6,0x5c666c,.5,56,56)
  board(b,B0,.5,0,0,2.3,5.4,1.5,0x1f5e3c,[['पृथ्वी चोक',white,.7],['PRITHVI CHOWK',0xf6e6a0,.6]],1,near);board(b,B0,.5,0,-.12,2.3,5.4,1.5,0x1f5e3c,[['PRITHVI CHOWK',white,.5]],-1,near)
  // Traffic police box under its umbrella.
  const p=police;b.drum(...p,.2,.75,.3,0xf4f2ea,50,.75,16);b.drum(...p,.5,.72,.12,0x2f5fa8,50,.72,16)
  if(near)parasol(b,p,near,0x2f5fa8,0xf4f2ea,2.75,1.3);if(!near)return
  for(let i=0;i<16;i++){const t=i*PI/8,q=k=>[p[0]+.765*cos(k),p[1]+.765*sin(k)];if(i%2)b.quad([[q(t),.24],[q(t+PI/8),.24],[q(t+PI/8),.44],[q(t),.44]],0xc8372e,50)}
  for(const g of gaps)for(const k of g){const q=[k[0]+(g[0][0]+g[1][0]+g[2][0]-3*k[0])*.07,k[1]+(g[0][1]+g[1][1]+g[2][1]-3*k[1])*.07];b.drum(...q,.2,.07,.8,0xf4f1e8,50,.06,10);b.drum(...q,.66,.074,.16,0xc8372e,50,.074,10)}
  // Ticket stall, taxi board, shoe mender, fruit and corn carts.
  stall(b,T0,ta,0,0,2.6,1.7,true,{wall:0x3c6f97,text:['TICKETS',white],side:-1})
  const T=frame([1698.4,-2.6],-.95),t=-.95;b.box(...T(0,0),.1,.1,0,2.4,0x5c666c,0,56,56);board(b,T,t,0,.02,2.1,1.3,.5,0xf2c230,[['TAXI',ink,.75]],1);board(b,T,t,0,-.1,2.1,1.3,.5,0xf2c230,[['TAXI',ink,.75]],-1)
  cart(b,row,rowA+PI,19.9,.2,near,1);cart(b,row,rowA+PI,15.4,.5,near,3);cart(b,T0,ta,-7,-1.2,near,0)
  bin(b,[1693.4,31.2],near);bin(b,[1697.2,-7.6],near);parasol(b,row(12.4,1),near,0x2f8a55,0xf0ead8,2.2,1.1)
  for(let i=0;i<9;i++){const q=row(11.8+.32*(i%5),.7+.5*(i>4));b.box(...q,.28,.42,.08,.1+.05*(i%3),[0xd9862f,0xb8322d,0x7a9a3a,0xe8c24a,0x6a4a7a][i%5],rowA,50,50)}
  b.box(...row(12.4,.95),1.9,1.3,.07,.03,0x3d6fa0,rowA,50,50)
  for(const [u,v] of [[1.6,-3.6],[2.6,-3.6]])b.box(...T0(u-6,v+3.4),.42,.42,.42,.05,0xb8452f,ta,50,50)
}
export const chowk={name:'Prithvi Chowk',ne:'पृथ्वी चोक',at,radius:46,far:520,ids:[],stops:[[1702.4,-.5,'Prithvi Chowk']],
  draw(b,near){level(isle,island)(b,near);kerbs(b,near)},
  solids:[ring(isle,R,16),ring(police,.72,8),oblong(T0,0,0,2.6,1.7),rect(B0(0,0),5.2,.4,.5),oblong(row,19.9,.2,1.8,.9),oblong(row,15.4,.5,1.8,.9),oblong(T0,-7,-1.2,1.8,.9)],bare:(x,z)=>Math.hypot(x-isle[0],z-isle[1])<R+.5||[...gaps,south,east].some(g=>inside(g,x,z)),
  parked:[...Array.from({length:12},(_,i)=>[i%3?'moto':'scooter',...row(i*.86,.3+.12*sin(i*5)),rowA+.1*sin(i*3),i*3%7])],
  trees:[...Array.from({length:22},(_,i)=>[isle[0]+5*cos(i*PI/11),isle[1]+5*sin(i*PI/11),i%2?'marigold':'rose',1.1,.4]),...Array.from({length:14},(_,i)=>[isle[0]+6.7*cos(i*PI/7+.2),isle[1]+6.7*sin(i*PI/7+.2),'shrub',.6,.4])],
  visitors:[person([1696.4,-6.2],-1.4,'talk'),person([1695.3,-6.6],1.4,'listen'),person([1661.4,17.9],2.2,'call','M08'),person([1695.2,-8.6],-.4,'phone','M05'),person(row(19.6,1.5),-rowA+PI,'offer','M05'),person(row(20,-1.2),-rowA,'talk'),person(row(12.4,1.7),-rowA+PI,'read'),person(row(15.2,1.7),-rowA+PI,'phone'),person(row(9.4,1.6),.4,'talk'),person(row(8.4,1.9),1.6,'listen')]}
