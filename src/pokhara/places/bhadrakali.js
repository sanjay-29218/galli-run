import {frame,rect,ring,stairs,edges,inside,gold,wood,red,white} from './site.js'
import {roof} from './tal.js'
import {creeper,bed,bin,pot,cart,notices,parasol} from './grounds.js'
import {level,levelFloor,levelTrees,boxes,oblong,sign,board,flags,person,ink,PI,cos,sin,abs,max} from './kit.js'
// Bhadrakali on her wooded hill: a small two-roofed shrine on a rubble terrace.
const at=[3789.8,-323.9],P=(u,v)=>[at[0]+u,at[1]+v],court=2.3,top=court+1.65,rough=0xc4d2da
const flight=stairs(P(13.3,11.4),P(13.3,4.2),2.5,-1.3,court+1.3,20,0xdfeaf0),side=stairs(P(-14.4,1.5),P(-13,1.5),2.6,1.8,court-1.8,3),up=stairs(P(8.4,0),P(5.55,0),3,court,1.65,9)
const yard=[-13,-12.5,12,12],T=5.6
const lathed=(b,p,y,s,near)=>b.lathe(...p,[[0,y+.3*s],[.2*s,y+.3*s],[.25*s,y+.24*s],[.28*s,y+.08*s],[.36*s,y],[.34*s,y-.02*s],[0,y+.02*s]],0xb08d3f,56,near?12:6)
function lion(b,p,y,a){
  const Q=frame(p,a),K=boxes(b,Q,a),c=0xe9ad1c // sits, looks to -v
  K(0,0,.72,1.3,y,.42,0x6a6f6c,53);b.blob(...Q(0,.18),y+.74,.27,.36,.4,c,50,10,a);b.blob(...Q(0,-.24),y+1.2,.27,.29,.27,c,50,10,a);b.blob(...Q(0,-.16),y+1.17,.31,.31,.12,0xb8741a,50,10,a)
  for(const s of [-1,1]){b.beam(Q(s*.15,-.12),Q(s*.16,-.42),y+1.05,y+.55,.14,c,50);K(s*.16,-.46,.17,.26,y+.42,.12,c);b.blob(...Q(s*.25,.3),y+.58,.13,.18,.26,c,50,8,a);K(s*.1,-.5,.06,.03,y+1.24,.06,ink)}
  K(0,-.5,.16,.05,y+1.04,.08,0xb5312a);b.beam(Q(0,.5),Q(.12,.66),y+.6,y+1.25,.08,c,50)
}
function bellFrame(b,u,v,a,y,near){
  const Q=frame(P(u,v),a),K=boxes(b,Q,a)
  for(const s of [-1,1])K(s*.62,0,.24,.24,y,1.9,red);K(0,0,1.75,.36,y+1.9,.2,0xc4543c);K(0,0,2,.6,y+2.1,.08,0xa9402e)
  if(near){K(0,0,.03,.03,y+1.55,.36,ink,56);lathed(b,Q(0,0),y+1.18,1.05,true);K(0,0,.03,.03,y+.98,.24,0xd8c37a,56)}
}
const lightAt=(b,p,y)=>{b.drum(...p,y,.055,3.2,0x5d6468,56,.045,8);b.drum(...p,y+3.1,.2,.36,0xfff0cc,89,.15,10);b.drum(...p,y+3.46,.3,.16,0x5d6468,50,.05,10)}
const planters=[[-7.6,-7.6,1.5],[6.4,-9.4,1.2]],F0=frame(at,0)
function shrine(b,near){
  const B=boxes(b,P,0),y=top
  // Paved court held by a dry-stone wall on the falling side.
  const c=oblong(P,-.5,-.25,25,24.5)
  edges(c,(p,q)=>b.wall(p,q,-7,court,rough,53,10,4));b.flat(c,court,0xdedad0,54,[0,1,2,0,2,3],2)
  B(12.1,-7.2,.5,11,court,.5,0xb9c0bd,49);B(12.1,8.2,.5,8,court,.5,0xb9c0bd,49);B(-.5,12,25,.5,court,.5,0xb9c0bd,49);B(-.5,-12.5,25,.5,court,.5,0xb9c0bd,49)
  B(-12.75,-6.3,.5,12.4,court,.5,0xb9c0bd,49);B(-12.75,7.5,.5,9,court,.5,0xb9c0bd,49);side.draw(b,near)
  // The flight runs down along the wall to a landing before the gate: the mapped path passes at its foot.
  flight.draw(b,near);b.beam(P(14.65,11.4),P(14.65,4.2),-.75,court+.5,.32,0xaaa597,49)
  for(const [p,q] of [[P(11.9,-.4),P(14.7,-.4)],[P(14.7,-.4),P(14.7,4.2)],[P(14.7,4.2),P(11.9,4.2)]])b.wall(p,q,-3,court,rough,53,1.4,2);b.flat([P(11.9,-.4),P(14.7,-.4),P(14.7,4.2),P(11.9,4.2)],court+.005,0xdedad0,54,[0,1,2,0,2,3],2)
  B(14.6,1.9,.3,4.9,court,.95,0xb9c0bd,49);B(13.3,-.4,2.9,.3,court,.95,0xb9c0bd,49);B(12.1,-1.1,.5,1.3,court,.5,0xb9c0bd,49)
  if(near)for(const [u,v] of [[14.6,-.4],[14.6,4.3]]){B(u,v,.42,.42,court,1.25,0xaaa597,49);b.blob(...P(u,v),court+1.42,.2,.2,.2,0xb08d3f,56,10)}
  B(0,0,T*2,T*2,court-.2,1.75,rough,53);B(0,0,T*2+.24,T*2+.24,court+1.5,.16,0xb9c0c4,54);up.draw(b,near)
  for(const s of [-1,1])lion(b,P(7.9,s*2.1),court,-PI/2)
  // Posts and hanging chains round the edge.
  for(let i=0;i<4;i++){const F=frame(at,i*PI/2),n=6
    for(let j=0;j<n;j++){const u=-T+.2+j*(2*T-.4)/n;if(i===3&&abs(u+1)<2.2)continue
      const p=F(u,T-.2);b.drum(...p,y,.09,1.25,0x5d6468,56,.08,8);if(near){b.drum(...p,y+1.25,.1,.18,0x5d6468,56,.01,8);const q=F(u+(2*T-.4)/n,T-.2);if(!(i===3&&(abs(u+2.87)<.3)))for(let k=0;k<6;k++){const Y=t=>y+1.08-1.5*t*(1-t),m=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];b.beam(m(k/6),m((k+1)/6),Y(k/6),Y((k+1)/6),.045,0x43494c,56)}}}}
  // Sanctum: red dado, whitewash, black timber door with brass, slanting struts.
  B(0,0,4.3,4.3,y,.22,0xb8432f,48);B(0,0,3.7,3.7,y+.2,1.05,0xb8402d,50);B(0,0,3.62,3.62,y+1.25,2.5,0xf6f3ea,50);B(0,0,3.8,3.8,y+3.55,.25,red,27)
  B(0,0,2.55,2.55,y+4.6,1.95,0xf6f3ea,50);B(0,0,2.7,2.7,y+4.7,.55,0xb8402d,50);B(0,0,2.72,2.72,y+6.35,.22,red,27)
  B(1.84,0,.16,1.1,y+.2,2.1,0x2c211b,30,30);for(const s of [-1,1])B(1.9,s*.66,.2,.2,y+.2,2.25,wood,27);B(1.92,0,.22,1.8,y+2.4,.24,gold,28,56)
  if(near){B(1.98,0,.05,.7,y+2.68,.55,gold,28,56);for(const [u,v] of [[-1.85,0],[0,1.85],[0,-1.85]])B(u,v,u?.1:.8,v?.1:.8,y+1.8,.85,0x3a2a20,29);for(const s of [-1,1])for(const [u,v] of [[1.3,0],[-1.3,0],[0,1.3],[0,-1.3]])B(u,v,u?.08:.55,v?.08:.55,y+5.4,.6,0x3a2a20,29)}
  for(const [w,h,r] of [[1.85,y+2.35,3.3],[1.3,y+5.5,2.15]])for(let i=0;i<4;i++){const F=frame(at,i*PI/2);for(let j=-2;j<=2;j+=near?4:2)b.beam(F(j*w*.5,w),F(j*w*.68,w+(r-w)*.72),h,h+1.12,.11,near&&j%2?0x7a2a20:0x3a251c,27)
    // Scalloped red valance hanging under each eave.
    const n=near?22:4;for(let j=0;j<n;j++){const u=-r+2*r*j/n,v=u+2*r/n,m=(u+v)/2,o=r+.02,Q=(k,d)=>[F(k,o),h+1.36-d],w=j%2?0xb02a22:0xc4382b
      b.quad([Q(u,.3),Q(v,.3),Q(v,0),Q(u,0)],w,50);if(near)b.quad([Q(m,.46),Q(v,.3),Q(u,.3),Q(m,.46)],w,50)}
    if(near)b.beam(F(-r,r+.03),F(r,r+.03),h+1.3,h+1.3,.07,0xe0a83a,50)}
  roof(b,at,3.35,y+3.42,1.75,near,0x8b939c,54);roof(b,at,2.2,y+6.5,1.45,near,0x8b939c,54)
  b.lathe(...at,[[.5,y+7.8],[.52,y+8.05],[.26,y+8.25],[.36,y+8.5],[.16,y+8.75],[.2,y+8.95],[.05,y+9.3],[0,y+9.75]],gold,56,near?16:8)
  for(const v of [-2.9,2.9])bellFrame(b,3.1,v,PI/2,y,near)
  if(!near)return
  bellFrame(b,3.4,-1.45,PI/2,y,true);b.drum(...P(4.3,.0),y,.34,.32,0x55534e,53,.42,12);b.drum(...P(4.3,0),y+.32,.36,.04,0xf2c14a,89,.3,12)
  // Offerings: lamps, marigolds, vermilion and torn red cloth.
  for(let i=0;i<26;i++){const t=i*1.7;b.box(...P(2.35+.5*abs(sin(t)),-1.6+3.2*((i*7)%26)/26),.1,.1,y+.22-(i%3?.2:0),.05,[0xe8902a,0xf0c23a,0xc02a26,0xf4efe2][i%4],t,50,50)}
  for(let i=0;i<9;i++)b.drum(...P(2.15,-1.35+i*.1+(i>4?1.8:0)),y+.22,.04,.05,0xb6783a,56,.05,7)
  for(let i=0;i<7;i++){const v=-2.7+i*.13;b.beam(P(3.1,v),P(3.12,v+.03),y+1.9,y+1.35-.1*(i%3),.05,i%2?0xc22b25:0xe7a52c,50)}
  // Round brick planter, busts of the donors and the temple board.
  const g=P(-8.4,7.4);b.drum(...g,court,1.8,.75,0xc97a5c,59,1.8,18);b.drum(...g,court+.75,1.9,.1,0xc9c4b8,48,1.9,18)
  for(const v of [-8.6,-6.2]){const q=P(-10.6,v);B(-10.6,v,.6,.6,court,1.35,0xd9d5ca,52);b.lathe(...q,[[.26,court+1.35],[.3,court+1.6],[.12,court+1.82],[.1,court+1.9]],0xe8e2d2,52,10);b.blob(...q,court+2.06,.14,.19,.16,0xe8e2d2,52,9)}
  for(const s of [-1,1])B(10.4,-6+s*1.3,.12,.12,court,2.4,0x6e5b46,30);board(b,frame(P(10.4,-6),-PI/2),-PI/2,0,0,court+1.35,2.9,.95,0xa82e24,[['श्री भद्रकाली मन्दिर',0xffe08a,.6]],1)
  for(const [u,v] of [[10.6,-1.6],[10.6,5.4],[-10.8,10.4],[-10.6,-11]])lightAt(b,P(u,v),court)
  // Brick planters with bougainvillea, a notice, bins, the flower seller's table and shoes left at the steps.
  for(const [u,v,r] of planters){const g=P(u,v);b.drum(...g,court,r,.55,0xb4573f,59,r,18);b.drum(...g,court+.55,r+.1,.09,0xc9c4b8,48,r+.1,18);b.drum(...g,court+.6,r-.15,.06,0x9b7f66,46,r-.15,14)
    b.beam([g[0]-.1,g[1]],[g[0]+.15,g[1]+.1],court+.5,court+2.3,.24,0x6b5140,30);creeper(b,(e,q)=>{const t=e*6.283,k=r*1.35*Math.sqrt(q);return [[g[0]+k*cos(t),g[1]+k*sin(t)],court+2.5+1.3*(1-q)*(.4+.6*abs(sin(e*40)))-(q>.8?1.1*abs(sin(e*17)):0)]},1300,near,{size:.12,bloom:[0xc8285a,0xd8396c,0xb8204e],share:.75,seed:u})}
  notices(b,F0,0,-6.4,9.4,near,{w:2.2,c:0xa82e24});for(const [u,v] of [[9.8,5.4],[-3,-10.8]])bin(b,P(u,v),near,0x2f6fae)
  B(9.4,8,1.9,.8,court+.62,.06,0x8a6446,30);for(const s of [-1,1])B(9.4+s*.85,8,.08,.7,court,.62,0x6e5b46,30);for(let i=0;i<18;i++)b.blob(...P(8.65+(i%6)*.3,7.8+.2*(i/6|0)),court+.73,.12,.06,.1,[0xe8902a,0xf0c23a,0xc8285a][i%3],50,6);parasol(b,P(9.4,8.4),near,0xc8372e,0xf0c33a,court+2.3,1.3)
  for(let i=0;i<14;i++)B(9.2+.24*(i%7),-3.3-.3*(i>6),.1,.24,court,.07,[ink,0x7a4a30,0x35506d,0xb8322d][i%4])
  // Stone benches and a tap with brass water pots.
  for(const [u,v,w,d] of [[-4,11,5,.5],[4,11,5,.5],[-12,1,.5,5]])B(u,v,w,d,court,.45,0xdedad0,54)
  B(-11.6,-2.6,.5,.7,court,1,rough,53);b.beam(P(-11.3,-2.6),P(-11.05,-2.6),court+.8,court+.76,.05,0xb08d3f,56)
  for(let i=0;i<3;i++)b.lathe(...P(-10.9,-3.2+i*.42),[[.1,court],[.16,court+.12],[.07,court+.24],[.1,court+.3]],0xb97b35,56,10)
}
const h=(x,z)=>{
  const u=x-at[0],v=z-at[1];if(abs(u)<T&&abs(v)<T)return top
  return up.floor(x,z)??(u>-13&&u<12&&v>-12.5&&v<12||u>=12&&u<14.7&&v>-.4&&v<4.2?court:side.floor(x,z)??flight.floor(x,z))
}
const wood2=[];for(let i=0;i<54;i++){const t=i*2.39996,r=20+31*Math.sqrt(i/54),u=r*cos(t),v=r*sin(t);if(u>10&&u<21&&v>-7&&v<19||u<-12&&v>8&&v<28||u<-10&&abs(v)<4)continue;wood2.push([...P(u,v),['camphor','silkoak','camphor','pine','jacaranda'][i%5],.85+.35*abs(sin(i*3)),0])}
export const bhadrakali={name:'Bhadrakali Temple',ne:'श्री भद्रकाली मन्दिर',at,radius:29,far:900,ids:[428850139],draw:level(at,shrine),floor:levelFloor(at,h),
  solids:[rect(at,4.4,4.4),...planters.map(([u,v,r])=>ring(P(u,v),r+.1,12)),rect(P(9.4,8),2,.9),rect(P(-6.4,9.4),2.3,.3),...[[0,1],[0,-1],[-1,0]].map(([u,v])=>rect(P(u*5.4,v*5.4),u?.25:11,v?.25:11)),...[-1,1].flatMap(s=>[rect(P(5.4,s*3.6),.25,3.9),rect(P(7.9,s*2.1),1.3,.8)]),ring(P(-8.4,7.4),1.9,12),rect(P(12.1,-7.2),.5,11),rect(P(12.1,8.2),.5,8),rect(P(12.1,-1.1),.5,1.3),rect(P(13.3,-.4),2.9,.3),rect(P(14.65,5.5),.32,12),rect(P(-12.75,-6.3),.5,12.4),rect(P(-12.75,7.5),.5,9),rect(P(-.5,12),25,.5),rect(P(-.5,-12.5),25,.5)],
  bare:(x,z)=>abs(x-at[0])<13&&abs(z-at[1])<12.5,stops:[[...P(9.9,3.6),'Lion steps']],
  trees:[...levelTrees(at,[[...P(-8.4,7.4),'shrub',2,court+.8],[...P(-9.2,8),'rose',2,court+.8],[...P(-7.6,8),'rose',2.1,court+.8],[...P(-8.2,6.6),'rose',1.9,court+.8],...[-9,-5,0,5,9].map((v,i)=>[...P(-11.8,v>0?v+1:v-1.4),i%2?'marigold':'rose',1.2,court]),[...P(9.6,9.6),'ashoka',.55,court],[...P(9.6,-10),'ashoka',.55,court]]),...wood2],
  visitors:[person(P(9.4,9.2),PI,'offer','M05'),person(P(8.6,6.8),0,'talk'),person(P(-6.4,10.6),PI,'read'),person(P(7,-6.4),-1,'phone'),person(P(3.3,.6),PI/2,'offer'),person(P(4.6,1.2),PI/2,'offer'),person(P(9.6,-1.2),PI/2,'photo'),person(P(-4,10.2),.4,'talk'),person(P(-3,10.2),-.5,'listen'),person(P(-9.8,-3.4),2,'tea')]}
