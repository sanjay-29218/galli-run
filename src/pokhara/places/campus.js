import {frame,white,length,inside} from './site.js'
import {sitesOf} from './outlines.js'
import {block,facade,porch} from './storeys.js'
import {light,tarmac,pavers,bed,plants,boundary,boundarySolid,gate,notices,bin,pot,cart,nepal,kerb} from './grounds.js'
import {tube,cast} from './figure.js'
import {level,lay,board,bench,strip,person,gable,oblong,boxes,ink,PI,cos,sin,abs} from './kit.js'
// Prithvi Narayan Campus: old administration block, and the butterfly museum down the lane.
const admin=sitesOf.admin[1],wings=sitesOf.butterfly[1],at=[2220,-3365],A0=[2194,-3441.5]
const [F,fa]=facade(admin,10),[M,ma]=facade(wings,0)
function office(b,near){
  block(b,admin,2,{c:0xc9785b,band:0xf3ead6,trim:0xf3ead6,skip:[10],tanks:0,gap:2.7},near)
  // Tin roof on the long ridge, and the porch every student has waited under.
  const Q=frame([2193.9,-3439.6],-.334);gable(b,Q,0,0,30.6,10.6,8.1,3,0x9c3b30,0xf0e2c8,57,.7);porch(b,F,fa,0,7.4,3.4,3.3,near)
  board(b,F,fa,0,3.5,3.2,7,1.35,0x23406f,[['पृथ्वीनारायण क्याम्पस',white,.72],['PRITHVI NARAYAN CAMPUS',0xf6d98a,.55]],1,near)
  if(!near)return
  const B=boxes(b,F,fa);for(const s of [-1,1]){B(s*6.3,1.2,3.4,.9,-.3,.75,0xc97a5c,59);B(s*6.3,1.2,3.1,.6,.45,.05,0x6b4c33,46)}
}
// The turning circle before the porch carries the bust of the king; bicycles, notices and tea stand along the drive.
const circle=[2205.4,-3422],gateAt=[2181.6,-3404.6],Gt=frame(gateAt,PI/4),yardWall=[Gt(-4.7,0),[2178.2,-3411],[2177.2,-3427.6]]
const front=[F(-12.4,1.6),F(9.6,1.6),F(8.2,3.6),F(3.4,9),F(1.6,11.4),F(-2.4,13.4),F(-12.4,9.6)]
function bust(b,near){
  const [x,z]=circle,n=near?24:10,c=0x7a6238,yaw=fa;const rim=Array.from({length:n},(_,i)=>[x+3.7*cos(i*2*PI/n),z+3.7*sin(i*2*PI/n)])
  bed(b,rim,near,{kerbs:{c:[0xf4f1e8,0xb4573f],each:1.2,h:.34}})
  b.drum(x,z,.1,1.7,.4,0xd9d2c2,52,1.7,near?20:8);b.drum(x,z,.5,1.25,.25,0xe9e2d2,52,1.25,near?20:8);b.box(x,z,1.05,1.05,.75,1.7,0x8f3a32,yaw,52,52,.86);b.box(x,z,1.15,1.15,2.45,.14,0xe9e2d2,yaw,52,52)
  const put=cast(b,[x,z],2.55,-yaw,1.5),T=(path,k=c)=>tube(b,put,path,k,near?14:7)
  T([[0,.02,0,.2,.13],[0,.12,0,.29,.15],[0,.26,0,.31,.14],[0,.36,0,.24,.11],[0,.42,.01,.085,.08],[0,.5,.02,.072,.075]]);T([[0,.47,.03,.055,.065],[0,.52,.035,.078,.09],[0,.6,.025,.09,.105],[0,.68,.01,.085,.1]])
  if(!near)return
  T([[0,.615,.115,.013],[0,.575,.14,.02],[0,.56,.125,.014]]);T([[-.06,.53,.105,.01],[0,.545,.132,.016],[.06,.53,.105,.01]],0x5f4c2c);for(const s of [-1,1])T([[s*.09,.56,0,.016],[s*.093,.61,0,.017]])
  T([[0,.655,.005,.1,.115],[0,.7,0,.115,.125],[0,.74,0,.08,.09]],0xd9a93a);T([[0,.7,.11,.03],[0,.8,.12,.02],[0,.86,.1,.006]],0xd9a93a);T([[0,.74,-.02,.05],[0,.85,-.06,.075],[0,.93,-.12,.05],[0,.94,-.18,.015]],0xf4f1e8)
  T([[-.2,.33,.1,.02],[-.08,.2,.155,.022],[0,.15,.165,.03],[.08,.2,.155,.022],[.2,.33,.1,.02]],0xd9a93a)
  const Q=frame([x,z],yaw);b.box(...Q(0,.53),.8,.04,1.35,.55,0xd9a93a,yaw,56,56);for(let i=0;i<3;i++)b.box(...Q(0,.555),.6-.12*(i%2),.02,1.47+i*.13,.045,ink,yaw,50,50)
}
function grounds(b,near){
  pavers(b,front,0xd3c6b4);bust(b,near);gate(b,Gt,PI/4,-.5,0,7.4,near,{c:0xb4573f,leaf:0x8a2f28,h:2.3});boundary(b,yardWall,near,{h:1.1,c:0xc97a5c,id:59,cap:0xe9e2d2})
  // Lettered arch over the gate.
  board(b,Gt,PI/4,-.5,0,3.7,8.4,1.3,0x23406f,[['पृथ्वीनारायण क्याम्पस',white,.72],['PRITHVI NARAYAN CAMPUS',0xf6d98a,.55]],1,near);board(b,Gt,PI/4,-.5,-.12,3.7,8.4,1.3,0x23406f,[['PRITHVI NARAYAN CAMPUS',white,.5]],-1,near)
  for(const s of [-4.2,3.2])b.box(...Gt(s,0),.3,.3,3,.8,0xb4573f,PI/4,50,50)
  nepal(b,F(-3.8,9.6),8.2,near);if(!near)return
  notices(b,F,fa,-8.2,9.2,near,{w:3.4});notices(b,F,fa,5,5,near,{w:2.2,c:0x8a3a2c});bin(b,F(-5.4,9.4),near);bin(b,F(3.6,8),near)
  for(const [u,v,t] of [[-10.6,6.4,PI/2],[-1.8,10.4,PI]])bench(b,F,fa,u,v,true,t);for(const s of [-1,1])pot(b,F(s*4.2,4.8),near,0,1.2)
  for(const p of [F(-7,11.4),F(4.4,9.6),Gt(5,-3),[2212.4,-3415.4]])light(b,p,true,3.6,0x23406f)
  // Books and bags left on the wall of the ring, and a second-hand book cart.
  cart(b,frame([2189.2,-3407.2],PI/4),PI/4,0,0,near,2);for(let i=0;i<7;i++)b.box(...F(-9.4+i*.5,3.4),.24,.32,.09,.07+.05*(i%3),[0x35506d,0x9a6a34,0x8a3130,0x2f5d49][i%4],fa+.3*sin(i*3),50,50)
}
// Garden of the butterfly museum: a paved walk between flower beds, and the netted dome.
const dome=[11,11.6],mbeds=[[-11,6.4,13,4.4],[-11,13.4,13,5.4],[7.4,5.6,5.4,3],[17.4,5.6,4.6,3]],mwall=s=>[M(s*3.4,17.8),M(s*19,17.8),M(s*19,5)]
function garden(b,near){
  pavers(b,oblong(M,0,11,4.6,14.4),0xd9cdb8);pavers(b,oblong(M,-11,9.6,17.4,1.6),0xd9cdb8);pavers(b,oblong(M,6,8.4,8,1.6),0xd9cdb8)
  for(const [u,v,w,d] of mbeds)bed(b,oblong(M,u,v,w,d),near,{soil:true,kerbs:{c:[0xf4f1e8,0x4f8f6b],each:.9}})
  gate(b,M,ma,0,17.8,5.4,near,{c:0x4f8f6b,words:[['TICKET',0x2f6f4b],['WELCOME',0x2f6f4b]]});for(const s of [-1,1])boundary(b,mwall(s),near,{h:.7,rail:.7,c:0xe9efe6,railC:0x4f8f6b})
  // Hooped tunnel under green net.
  const [u0,v0]=dome,n=near?12:6,L=8,q=(i,v)=>[M(u0+3.1*cos(PI*i/n),v0+v),2.9*sin(PI*i/n)]
  for(let k=0;k<=4;k++)for(let i=0;i<n;i++)b.beam(q(i,k*L/4-L/2)[0],q(i+1,k*L/4-L/2)[0],q(i,0)[1],q(i+1,0)[1],.07,0xe4e8e4,56)
  for(let i=0;i<n;i++)if(i%3!==1||!near)b.quad([q(i,-L/2),q(i+1,-L/2),q(i+1,L/2),q(i,L/2)],0x8fbf9f,50,1,3)
  if(!near)return
  for(let i=1;i<n;i+=2)b.beam(q(i,-L/2)[0],q(i,L/2)[0],q(i,0)[1],q(i,0)[1],.05,0xe4e8e4,56)
  for(let i=0;i<12;i++)b.lathe(...M(u0-2+(i%2)*4+.2*sin(i),v0-3.4+(i>>1)*1.35),[[0,.0],[.34,.25],[.42,.6],[.3,.95],[0,1.15]],[0x4f8a3c,0x6a9a44,0x3f7a4a][i%3],45,8)
  for(let i=0;i<9;i++)moth(b,frame(M(u0-1.6+(i*1.7)%3.4,v0-3+(i*2.3)%6),ma+i),0,1.3+.5*sin(i*3),.13,wing[i%3],false)
  notices(b,M,ma,-4,16,near,{w:2.4,c:0x2f6f4b});board(b,M,ma,3.4,.42,3.98,9.6,.7,0x2f6f4b,[['BUTTERFLY MUSEUM',white,.62]],1);board(b,M,ma,-6.4,.42,3.98,8.6,.7,0x2f6f4b,[['पुतली सङ्ग्रहालय',0xf6e6a0,.7]],1)
  for(const s of [-1,1])light(b,M(s*3.4,15.6),true,2.8,0x2f6f4b)
  bin(b,M(3,13.4),near);for(const s of [-1,1])pot(b,M(s*4.4,4.4),near,0,1.2)
}
const wing=[[0xe08a22,0x23262a],[0x2f7fc4,0x1d2126],[0xf0cf3a,0x2a2622]]
function moth(b,P,u,y,s,c,near){ // painted butterfly on the wall
  const n=near?14:6
  for(const k of [-1,1])for(const [x,z,rx,ry] of [[.62,.38,.62,.48],[.46,-.42,.42,.4]])for(const [g,col,o] of [[1,c[1],.07],[.74,c[0],.1]])for(let i=0;i<n;i++){const t=j=>[P(u+k*s*(x+g*rx*cos(j*2*PI/n)),o),y+s*(z+g*ry*sin(j*2*PI/n))],m=[P(u+k*s*x,o),y+s*z];b.quad([t(i),t(i+1),m,m],col,50)}
  b.box(...P(u,.12),.12*s,.08,y-.7*s,1.4*s,0x1d2126,0,50,50)
  if(near)for(const k of [-1,1])b.beam(P(u,.1),P(u+k*.34*s,.1),y+.7*s,y+1.12*s,.03,0x1d2126,50)
}
function museum(b,near){
  block(b,wings,2,{c:0xe9efe6,trim:0x4f8f6b,band:0x4f8f6b,skip:[0],tanks:1,foot:2.4},near);porch(b,M,ma,0,8,4,3.3,near,0x4f8f6b)
  for(const [i,s] of [[0,-1],[1,1]])moth(b,M,s*11,2.1,1.15,wing[i],near);for(const s of near?[-1,1]:[])moth(b,M,s*7.4,2,.8,wing[2],near)
  if(!near)return
  for(const [u,v] of [[-8,6],[8,6]])bench(b,M,ma,u,v,true,PI)
}
const main={name:'Prithvi Narayan Campus',at:A0,radius:48,far:700,draw:(b,near)=>{level(A0,office)(b,near);grounds(b,near)}},moths={name:'Annapurna Butterfly Museum',at:[2246,-3297],radius:46,far:700,draw:(b,near)=>{level([2250,-3292],museum,.4)(b,near);garden(b,near)}}
export const campus={name:'Prithvi Narayan Campus',ne:'पृथ्वीनारायण क्याम्पस',at,radius:126,far:700,ids:[sitesOf.admin[0],sitesOf.butterfly[0]],sections:[main,moths],draw(b,near){main.draw(b,near);moths.draw(b,near)},
  solids:[admin,wings,Array.from({length:12},(_,i)=>[circle[0]+3.7*cos(i*PI/6),circle[1]+3.7*sin(i*PI/6)]),...[-4.2,3.2].map(u=>oblong(Gt,u,0,.7,.7)),...boundarySolid(yardWall),...[-1,1].flatMap(s=>boundarySolid(mwall(s))),...[-2.7,2.7].map(u=>oblong(M,u,17.8,.7,.7)),...[-1,1].map(s=>oblong(M,dome[0]+s*2.9,dome[1],.5,8)),oblong(frame([2189.2,-3407.2],PI/4),0,0,1.8,.9)],
  bare:(x,z)=>inside(front,x,z)||inside(oblong(M,0,9,38,18),x,z)||Math.hypot(x-circle[0],z-circle[1])<3.8,
  parked:Array.from({length:12},(_,i)=>[i%4===1?'scooter':'moto',...F(-11.6+i*.66,7.4+.1*sin(i*4)),PI+fa+.1*sin(i*3),i]),
  stops:[[...F(3.4,6),'Campus steps'],[...M(3,7),'Butterfly museum']],
  trees:[[...F(-9,12.4),'jacaranda',1,0],[...F(13,18),'silkoak',.9,0],[...F(18,2),'pipal',.8,0],[2199.4,-3408.6,'jacaranda',.8,0],[2183.6,-3416.6,'camphor',.7,0],[2212.6,-3408,'camphor',.75,0],
    ...[-1,1].flatMap(s=>[[...F(s*6.3,1.2),'marigold',1.4,.45],[...F(s*5.3,1.2),'rose',1.3,.45],[...F(s*7.3,1.2),'rose',1.3,.45],[...F(s*4.2,4.8),'rose',1.3,.46],[...M(s*4.4,4.4),'marigold',1.3,.46]]),
    ...Array.from({length:16},(_,i)=>[circle[0]+(i%2?3:2.3)*cos(i*PI/8),circle[1]+(i%2?3:2.3)*sin(i*PI/8),i%2?'marigold':'rose',1.1,.18]),
    ...mbeds.flatMap(([u,v,w,d],i)=>plants(M,ma,u,v,w,d,{tree:i===1?'bottlebrush':null,every:6,scale:.7})),[...M(-17,2.6),'camphor',.55,0]],
  visitors:[person(F(-2.4,6),fa,'talk'),person(F(-1.2,6.2),fa+2,'listen'),person(F(3,6.4),fa+1,'phone'),person(F(-6,11),fa+PI/2,'talk'),person(F(-4.8,11),fa-PI/2,'listen'),person(F(-8.4,10.4),PI-fa,'read'),person(F(-7.4,10.6),PI-fa,'read'),person([2190.4,-3405.8],-2.4,'talk'),person([2186.4,-3408.8],2.2,'phone'),person(M(-1.4,6.4),ma+PI,'photo'),person(M(1.2,12),ma,'talk'),person(M(-6,9.8),ma+1.4,'photo'),person(M(-4.4,14.8),PI-ma,'read'),person(M(6.4,8.6),ma-1.2,'listen')]}
