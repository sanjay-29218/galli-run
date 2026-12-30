// Gupteshwor Mahadev, across the road from the falls: down a round stair past painted figures to
// the mouth of the cave, along a lit passage to the shrine of Shiva, and on to the crack at the
// far end where the stream that vanished in the sinkhole comes down again.
// After https://commons.wikimedia.org/wiki/Category:Gupteshwor_Mahadev_Cave
import {rise} from '../../terrain.js'
import {frame as craftFrame} from '../../places/ktm-craft.js'
import {statue} from '../../statues.js'
import {bell,festoon,linga} from '../../places/pashupatinath-craft.js'
import {opening,holds} from '../holes.js'
import {cavern,DEN,LIT} from '../cave.js'
import {sheet,water,crag,fern,vine,noise,random,shade,lerp,clamp,step} from '../rock.js'
import {mist} from '../mist.js'
import {signs} from '../boards.js'
import {fence} from '../fence.js'
import {bull} from './nandi.js'
import {site,frame as plain,ring,rect,tau,white,red,gold} from './site.js'
const at=[-1058,2259.6],R=7,CORE=3.6,DEG=Math.PI/180,TOP=217*DEG,N=40,TREAD=253*DEG/N,RISE=.18,down=k=>.1+RISE*Math.max(0,k-2),DROP=down(N-1)+RISE
const Q=(a,r,o=at)=>[o[0]+r*Math.cos(a),o[1]+r*Math.sin(a)]
const pit=opening(ring(at,R,36))
// Tread under a point of the shaft, -1 for the bottom.
const tread=(x,z)=>{const r=Math.hypot(x-at[0],z-at[1]);if(r<CORE)return -1;const k=Math.floor(((TOP-Math.atan2(z-at[1],x-at[0]))%tau+tau)%tau/TREAD);return k<N?k:-1}
const inShaft=(x,z)=>Math.hypot(x-at[0],z-at[1])<R-.12
const base=()=>rise(...at)
// Everything in the shaft hangs from one level, whatever the slope of the yard.
const h0=(x,z)=>base()-rise(x,z)
const bottom=(x,z)=>{const k=tread(x,z);return h0(x,z)-(k<0?DROP:down(k))}
const M=[-1052.4,2255.5],E=[.8,-.6],S=(s,o=0)=>[M[0]+E[0]*s-E[1]*o,M[1]+E[1]*s+E[0]*o]
const shrine=S(12.4,2.5)
const cave=cavern({at,seed:4,tone:0xd8cdb9,smooth:.3,
  path:[[...S(-.2),-DROP,1.62,2.75],[...S(.35),-DROP,1.4,2.5],[...S(2),-DROP,1.75,2.8],[...S(6.5,.2),-DROP-.1,2.5,3.4],[...S(11.5,.6),-DROP-.35,4.8,5],[...S(16.5,.2),-DROP-.7,3.3,3.9],[...S(21.5,-.8),-DROP-1.4,1.5,2.7],[...S(27,-1.2),-DROP-2.8,1.45,2.6],[...S(32.5,-.4),-DROP-4.6,2.6,4.2],[...S(38,.6),-DROP-5.6,4,6.6],[...S(43.5,.8),-DROP-5.8,3.2,6]],
  lamps:[[...S(-1.4),-4.6,1.5,0xe6eefc],[...S(4,-1),-4.75,1.2,0xffe4c0],[...S(9,-2.2),-3.6,1.3,0xffe0b6],[...shrine,-2.9,1.05,0xffd6a0],[...S(14,-2),-4.3,1.0,0xffe4c0],[...S(18.5,1.1),-5.2,1.1,0xffe4c0],[...S(24.3,-.6),-6.6,1.1,0xffddb0],[...S(29.6,-1.4),-8.5,.8,0xffddb0],[...S(34,1.2),-8.4,.7,0xffe4c0],[...S(43.1,.75),-10.6,1.5,0xcfe2f6],[...S(43.3,.8),-7.3,1.9,0xdcebfa]],
  open:(x,z)=>inShaft(x,z)?bottom(x,z):null,shut:[[...shrine,1.95]],end:58})
const parapet=[],gap=[TOP-15*DEG,TOP+1.5*DEG]
for(let a=gap[1];a<gap[0]+tau-1e-6;){const e=Math.min(gap[0]+tau,a+10*DEG);parapet.push([a,e]);a=e}
const strip=(a,e,r0,r1)=>[Q(a,r0),Q(e,r0),Q(e,r1),Q(a,r1)]
const deep={...cave.deep,holes:()=>[pit],
  barred(x,z,y){
    if(y>-.02)return false
    if(y<-.8&&inShaft(x,z)&&Math.hypot(x-at[0],z-at[1])>R-.5&&!cave.hall(x,z))return true
    if(y>-DROP+.75&&y<-.1&&inShaft(x,z)&&(tread(x,z)<0||Math.hypot(x-at[0],z-at[1])<CORE+.3))return true
    return cave.deep.barred(x,z)
  }}
function floor(x,z,y){return inShaft(x,z)||Math.hypot(x-at[0],z-at[1])<R?bottom(x,z):null}

function* shaft(b,near){
  const n=near?72:24,rows=near?9:3,mouth=Math.atan2(E[1],E[0]),half=.27,D=base()
  const wall=(from,to,y0,y1,nu,nv)=>sheet(b,nu,nv,(i,j)=>{
    const a=lerp(from,to,i/nu),y=lerp(y0,y1,j/nv),q=Q(a,R),r=R+.02+Math.max(0,.18-.45*crag(q[0]*1.3,y,q[1]*1.3,{bed:.9,ledge:.5,bulge:.35}))*step(0,-.8,y),p=Q(a,r)
    return [p[0],D+y,p[1]]
  },(i,j,p)=>{const d=D-p[1];return [shade(0xd2c9b8,.5+.5*Math.exp(-d/7)),clamp(.3+.06*d+.3*noise(p[0],1,p[2])),.62-.05*d]},{})
  wall(0,tau,.02,-4.05,n,rows)
  wall(mouth+half,mouth-half+tau,-4.05,-DROP-.1,n-6,Math.max(1,rows>>1))
  // The upper wall is faced with red brick between two string courses; it follows nobody's stair.
  const RED=0xd07a5c,low=-2.15,turn=(r,y0,y1,c,id,m=near?60:20)=>{for(let i=0;i<m;i++)b.wall(Q((i+1)*tau/m,r),Q(i*tau/m,r),y0+h0(...Q((i+.5)*tau/m,r)),y1+h0(...Q((i+.5)*tau/m,r)),c,id,R*tau/m/1.6,1.3)}
  turn(R-.03,low,.05,RED,59);turn(R-.09,low-.16,low,0xcfc4ae,49);turn(R-.07,-.22,-.1,0xcfc4ae,49)
  if(near)yield
  // Foot of the well.
  const c=ring(at,R,near?36:16);b.flat(c,-DROP,0x8f8778,54,Array.from({length:c.length-2},(_,i)=>[0,i+1,i+2]).flat(),2)
  // Treads: white cement, red edge, the inside of the stair closed like a drum.
  for(let i=0;i<N;i+=near?1:2){
    const a=TOP-i*TREAD,e=a-TREAD*(near?1:2),k=i+(near?0:1),y=-down(k),A=Q(a,CORE),B=Q(e,CORE),C=Q(e,R+.05),F=Q(a,R+.05),light=.5+.5*Math.exp(y/6),up=p=>h0(...p)
    b.quad([[A,y+up(A)],[B,y+up(B)],[C,y+up(C)],[F,y+up(F)]],shade(0xbdbab2,light),54,1.6,.4)
    b.wall(A,F,y+up(A),y+RISE+up(A),shade(0xa7a49b,light),49)
    b.wall(A,B,-DROP+up(A),y+up(A),shade(i%4<2?0xd8866a:0xcf7c60,light),59)
    if(!near)continue
    // Inner rail with turned balusters.
    const I=Q((a+e)/2,CORE+.1),J=Q(a,CORE+.1),L=Q(e,CORE+.1),z=y+up(I)
    b.lathe(...I,[[.075,z],[.075,z+.08],[.04,z+.16],[.085,z+.42],[.04,z+.66],[.07,z+.8]],shade(0xc9694a,light),49,8,.6)
    b.beam(J,L,z+.95+RISE/2,z+.95-RISE/2,.15,0x2b2c30,52);b.beam(J,L,z+.02+RISE/2,z+.02-RISE/2,.1,shade(0xc9694a,light),49)
    if(i%10===9)yield
  }
  // Parapet with a coping, open where the stair begins; a rail closes the drop beside it.
  for(const [a,e] of parapet){
    const s=strip(a,e,R+.02,R+.3),y=-.4,t=.98
    b.wall(s[1],s[0],y,t,0xd8866a,59,1.2,1);b.wall(s[3],s[2],y,t,0xd8866a,59,1.2,1);b.wall(s[0],s[3],y,t,0xd8866a,59);b.wall(s[2],s[1],y,t,0xd8866a,59)
    b.flat(strip(a,e,R-.05,R+.37),t+.1,0xd8cdb6,49);b.wall(...strip(a,e,R-.05,R+.37).slice(0,2).reverse(),t-.02,t+.1,0xd8cdb6,49);b.wall(Q(a,R+.37),Q(e,R+.37),t-.02,t+.1,0xd8cdb6,49)
    if(near){const m=(a+e)/2,p=Q(m,R+.31);b.box(...p,.5,.05,.2,.55,0xe9e2d2,m+Math.PI/2,49,49);b.box(...Q(m,R+.335),.3,.04,.28,.38,0x7d3a28,m+Math.PI/2,49,49)}
  }
  // A closed wall under the landing.
  fence(b,[Q(TOP+.03,CORE),Q(TOP+.03,R)],near,{tint:0xb23a28,h:1})
  if(!near)return
  yield
  // White niches with a dark hollow and a small figure, all the way round under the parapet.
  for(let i=0;i<18;i++){
    const a=i*tau/18+.1,F=craftFrame(...Q(a,R-.06),a+Math.PI/2),y=-1.62+h0(...F(0,0))
    b.box(...F(0,0),1.06,.10,y,1.16,0xded6c6,F.a,49,49);b.box(...F(0,.05),1.2,.22,y-.1,.1,0x6d3224,F.a,49,49)
    b.box(...F(0,.045),.74,.04,y+.14,.72,0xf1ede4,F.a,50,50);
    b.quad([[F(-.37,.065),y+.86],[F(.37,.065),y+.86],[F(.22,.065),y+1.04],[F(-.22,.065),y+1.04]],0xf1ede4,50)
    b.blob(...F(0,.12),y+.36,.13,.2,.08,[0xc98b4a,0x8f8a82,0xb4583c][i%3],50,7);b.blob(...F(0,.12),y+.64,.08,.09,.07,[0xc98b4a,0x8f8a82,0xb4583c][i%3],50,7);b.box(...F(0,.12),.34,.12,y+.14,.08,0x8c5a40,F.a,49,49)
    for(const s of [-1,1])b.lathe(...F(s*.62,.05),[[.07,y-.1],[.07,y],[.045,y+.1],[.06,y+.55],[.045,y+1.0],[.08,y+1.1],[.08,y+1.16]],0x6d3f2c,49,6,.6)
  }
  yield
  // Ferns and creepers wherever the rock below stays wet.
  for(let i=0;i<46;i++){const r=k=>random(i,k+60),a=r(1)*tau,y=-2.5-3.2*r(2)**1.4,p=Q(a,R-.02);fern(b,p[0],D+y,p[1],.35+.45*r(3),Math.atan2(-Math.cos(a),-Math.sin(a)),i,{n:8,light:.75})}
  for(let i=0;i<22;i++){const r=k=>random(i,k+80),a=r(1)*tau,p=Q(a,R-.1);vine(b,p[0],D+low-.1,p[1],.8+2.4*r(2),Math.atan2(-Math.cos(a),-Math.sin(a)),i,{n:4,wide:1.1,light:.85,fine:true})}
  yield
  // Gods and guardians on brackets down the wall.
  const list=['king','vishnu','garuda','rider','mask','buddha','elephant','singha','makara'],colors=[0xd8a35a,0x7f9fc4,0xc7784e,0xd9c7a2,0xb7503e,0xd8a35a,0x9c9a96,0xc99a55,0x7fa08d]
  for(let i=2;i<9;i++){
    const a=TOP-(4*i+3.5)*TREAD,p=Q(a,R-.42),y=-down(4*i+3)+h0(...p)+1.15,l=.55+.45*Math.exp(y/6),big=['mask'].includes(list[i])?.7:1.05
    b.box(...Q(a,R-.22),.75,.6,y-.16,.16,shade(0xb4442f,l),a+Math.PI/2,49,49);b.box(...Q(a,R-.16),.5,.4,y-.42,.26,shade(0xe3b04a,l),a+Math.PI/2,49,49,1.1)
    statue(b,list[i],p,y,a+Math.PI/2+(0),big,shade(colors[i],l),49,1)
    if(i%3===2)yield
  }
  // In the well: Nandi in front of a tall trident.
  const w=Q(150*DEG,1.0),H=-DROP+h0(...at)
  b.lathe(...at,[[2.1,H],[2.1,H+.25],[1.8,H+.3],[1.7,H+.55],[0,H+.55]],0xb7a890,49,24,1.4)
  bull(b,Object.assign(plain(at,mouth+Math.PI/2+Math.PI),{a:mouth+Math.PI/2+Math.PI}),H+.55,.92)
  // The mouth: carved posts, a lintel with Bhairav's mask, bells.
  const g=craftFrame(...Q(mouth,R-.18),mouth+Math.PI/2),y=-DROP+h0(...M)
  for(const s of [-1,1]){b.box(...g(s*1.72,0),.42,.42,y,2.75,0xc99c62,g.a,53,53);b.box(...g(s*1.72,-.02),.56,.5,y+2.55,.22,0xb4442f,g.a,49,49)}
  b.box(...g(0,0),4.3,.5,y+2.75,.45,0xb4442f,g.a,49,49);b.box(...g(0,-.05),4.6,.6,y+3.2,.12,0xe3b04a,g.a,49,49)
  statue(b,'mask',g(0,-.3),y+2.7,g.a+Math.PI,.7,0xd8a040,56,1)
  for(const s of [-1,1])bell(b,g(s*1.05,-.1),y+2.35,.13)
  festoon(b,Object.assign((u,v=0)=>g(u-1.5,-.32+v),{a:g.a}),y+2.72,3,.28,0xf08a1c,.13)
  yield
  // The way in from the lane.
  const t=Q(TOP-7*DEG,R+1.1),G=craftFrame(...t,TOP-7*DEG+Math.PI/2)
  for(const s of [-1,1]){b.box(...G(s*1.65,0),.5,.5,0,3.1,0xe8dfca,G.a,49,49);b.box(...G(s*1.65,0),.62,.62,.0,.35,0x9a3426,G.a,49,49);b.box(...G(s*1.65,0),.64,.64,3.1,.14,0xc2432e,G.a,49,49);statue(b,'singha',G(s*1.65,0),3.24,G.a,.55,0xe0b050,49,1)}
  const arch=x=>3.05+.95*Math.sqrt(Math.max(0,1-(x/1.7)**2))
  for(let i=0;i<14;i++){const u=-1.7+i*3.4/14,v=u+3.4/14;b.beam(G(u,0),G(v,0),arch(u)+.25,arch(v)+.25,.4,i%2?0xc2432e:0xe3b04a,49)}
  signs(b,'gupt',[
    {at:G(0,-.28),y:3.2,w:2.75,h:.62,yaw:Math.atan2(Math.sin(G.a),-Math.cos(G.a)),bg:'#7d1d17',edge:'#f1c864',lines:[['गुप्तेश्वर महादेव',.44,'#ffe08a'],['GUPTESHWOR CAVE',.24,'#fff3d6']]},
    {at:G(3.15,-.1),y:.85,w:1.5,h:1.05,yaw:Math.atan2(Math.sin(G.a),-Math.cos(G.a)),bg:'#1f5c46',edge:'#e8e2cf',lines:[['टिकट घर',.26,'#fff'],['TICKETS',.2,'#fff'],['No photography in the shrine',.12,'#ffe08a']]}
  ])
  for(const s of [-.6,.6])b.box(...G(3.15+s,-.05),.06,.06,0,1.9,0x5b4a3a,G.a,30,30)
}
function* inner(b,near){
  if(!near)return
  yield* cave.rock(b)
  cave.dripstone(b,46);yield
  cave.bulbs(b)
  const from=b.data.length,Y=(p,s)=>p+rise(...at)-rise(...s),y=Y(-DROP-.42,shrine),f=craftFrame(...shrine,Math.atan2(-(S(9)[0]-shrine[0]),S(9)[1]-shrine[1]))
  // The shrine: tiled plinth, four posts, a brass roof, the linga under it.
  b.box(...shrine,3.1,3.1,y-.2,.5,0xe9e4da,f.a,49,54);b.box(...shrine,2.6,2.6,y+.3,.14,0xb4442f,f.a,49,54)
  for(const u of [-1.1,1.1])for(const v of [-1.1,1.1])b.lathe(...f(u,v),[[.13,y+.44],[.13,y+.55],[.07,y+.62],[.065,y+2.1],[.12,y+2.2],[.12,y+2.28]],0x6e3a28,50,10,.6),b.drum(...f(u,v),y+2.1,.1,.09,gold,56,.12,10),b.drum(...f(u,v),y+.62,.085,.06,gold,56,.085,10)
  b.box(...shrine,2.75,2.75,y+2.28,.16,0xb4442f,f.a,49,49)
  for(let k=0;k<3;k++)b.box(...shrine,2.6-k*.75,2.6-k*.75,y+2.44+k*.34,.3,0x7c3a2a,f.a,58,58,.7),b.box(...shrine,2.66-k*.75,2.66-k*.75,y+2.42+k*.34,.06,gold,f.a,56,56)
  b.lathe(...shrine,[[.16,y+3.3],[.2,y+3.42],[.06,y+3.55],[.03,y+3.8],[0,y+3.95]],gold,56,12,.5)
  linga(b,shrine,y+.44,1.25)
  // The hood of the serpent over it.
  for(let i=-2;i<=2;i++)b.beam(f(i*.05,-.55),f(i*.24,-.3),y+.5,y+1.75-.09*i*i,.13,0x6e7d5a,49),b.blob(...f(i*.25,-.26),y+1.8-.09*i*i,.12,.17,.07,0x82935f,49,8,f.a)
  yield
  for(let s=0;s<4;s++){const a=s*Math.PI/2,g=craftFrame(...shrine,f.a+a);festoon(b,Object.assign((u,v=0)=>g(u-1.2,1.42+v),{a:g.a}),y+2.26,2.4,.3,s%2?0xf08a1c:0xf6c42c,.13)}
  for(const s of [-1,1])bell(b,f(s*.75,1.38),y+1.62,.12)
  // Trident and drum, taller than a man, wrapped in red cloth.
  const t=f(-1.9,.9);b.drum(...t,y-.3,.03,2.5,0xc9a24a,56,.03,8)
  for(const [u,h] of [[-.22,2.6],[0,2.85],[.22,2.6]])b.beam([t[0]+Math.cos(f.a)*u*.8,t[1]+Math.sin(f.a)*u*.8],[t[0]+Math.cos(f.a)*u,t[1]+Math.sin(f.a)*u],y+2.2,y+h,.045,0xe0b95c,56)
  b.beam([t[0]-Math.cos(f.a)*.2,t[1]-Math.sin(f.a)*.2],[t[0]+Math.cos(f.a)*.2,t[1]+Math.sin(f.a)*.2],y+2.2,y+2.2,.05,0xe0b95c,56)
  b.box(...t,.2,.05,y+1.55,.55,0xc3222a,f.a,50,50)
  statue(b,'nandi',f(0,2.35),y-.02,f.a+Math.PI,.85,0x4b4643,49,1)
  // Handrail along the narrow way down.
  const hand=[14.5,18,21.5,25,29,32.5].map(s=>{let best=cave.st[0],d=1e9;const p=S(s);for(const q of cave.st){const e=Math.hypot(q.x-p[0],q.z-p[1]);if(e<d){d=e;best=q}}return best})
  for(let i=0;i<hand.length;i++){
    const q=hand[i],o=q.hw-.28,p=[q.x-q.fz*o,q.z+q.fx*o],h=Y(q.y,p)
    b.drum(...p,h-.1,.03,1.1,0xa9b0b2,56,.03,7)
    if(i){const v=hand[i-1],w=[v.x-v.fz*(v.hw-.28),v.z+v.fx*(v.hw-.28)];for(const r of [.55,.98])b.beam(w,p,Y(v.y,w)+r,h+r,.04,0xa9b0b2,56)}
  }
  yield
  cave.relight(b,from)
  // The crack: day and white water at the end of the cave, a pool below it.
  const e=cave.st.at(-1),W=(o,back)=>[e.x-e.fx*back-e.fz*o,e.z-e.fz*back+e.fx*o],bed=e.y
  const bend=h=>.26*noise((6.6-h)/6.9*2.4,5,5)+.10*noise(h*1.7,2,8)
  // The sky itself, a white sheet behind the rock; the two jaws in front leave a crooked line of it.
  const sky=b.data.length
  sheet(b,2,12,(i,j)=>{const h=lerp(6.9,.5,j/12),p=W(bend(h)+(i-1)*.8,.9);return [p[0],bed+h,p[1]]},()=>[0xffffff,0,-9],{id:LIT,datum:base()})
  for(let i=sky,a=b.data.buffer;i<b.data.length;i+=10){a[i+3]=1.35;a[i+4]=1.5;a[i+5]=1.6}
  water(b,4,12,(i,j)=>{const t=j/12,h=lerp(3.4,-.1,t),w=lerp(.05,.34,t)*(1+.4*noise(t*6,i<2?1:9,2)),p=W((i/4-.5)*2*w+bend(h),1.35+.9*t*t);return [p[0],bed+h,p[1]]},(i,j)=>[.85,3.4,.9],base())
  water(b,8,8,(i,j)=>{const p=W((i/8-.5)*6.6,6.2-j/8*6);return [p[0],bed+.09,p[1]]},(i,j)=>[clamp(.05+.07*Math.max(0,j-4)),1.0,.22+.05*j],base())
  // Jaws of rock on both sides of it.
  for(const s of [-1,1])sheet(b,8,14,(i,j)=>{const h=lerp(6.6,-.3,j/14),o=(.05+.20*Math.max(0,noise(h*1.15,s*3,4)+.35)+.16*step(3,0,h)+(s<0?8-i:i)/8*3.4),p=W(s*o+bend(h),1.9-(o-.45)*.28+.6*crag(s*9+o*1.5,h,3,{bed:.7,ledge:.7,bulge:.6})+.5*noise(o*1.4,h*1.1,s*7)+.4*step(.8,1,j/14));return [p[0],bed+h,p[1]]},(i,j,p,n)=>[cave.lit(0xb9b2a8,cave.light(p[0],p[1],p[2]),.55),.95,-.6],{id:DEN,datum:base()})
  yield
  const r1=W(-3,6.4),r2=W(3,6.4),rf=b.data.length
  fence(b,[r1,W(0,6.6),r2],true,{y:p=>Y(bed+.1,p),tint:0xb7bcbd,h:1.0});cave.relight(b,rf)
  mist(b,'gupt',[[...W(0,2.6),bed+.5+h0(...W(0,2.6)),.55,2.2],[...W(.3,1.6),bed+2.6+h0(...W(.3,1.6)),.5,1.8]])
}
const whole=steps=>Object.assign((b,near)=>{for(const _ of steps(b,near));},{steps})
const entry=[-1066.1,2254] // where the mapped lane comes in between two houses
const own=site('Gupteshwor Mahadev','गुप्तेश्वर महादेव',at,12.5,[...entry,'Spiral stair'],whole(shaft),{
  floor,near:80,far:500,
  solids:[...parapet.map(([a,e])=>strip(a,e,R,R+.3)),...[-1,1].map(s=>rect(craftFrame(...Q(TOP-7*DEG,R+1.1),TOP-7*DEG+Math.PI/2)(s*1.65,0),.5,.5,TOP))],
  trees:[[-1049.5,2268.5,'pipal',1,0],[-1066.8,2267.6,'bamboo',.9,0],[-1050.4,2250.9,'shrub',1.2,0]]
})
const under={name:'Gupteshwor cave',at:cave.middle,radius:cave.radius,near:26,far:27,decor:true,draw:whole(inner)}
export const gupt={...own,sections:[own,under],deep,cave}
