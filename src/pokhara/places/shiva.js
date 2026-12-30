// Pumdikot: the great seated Shiva on the domed hall. Hall, stair arms, water tower and court
// from OpenStreetMap; figure and dress from photographs (research/pokhara/ridge.md).
import {bull} from './nandi.js'
import {looseShoes,shoeRack,stall} from '../../places/devotion.js'
import {bell} from '../../places/pashupatinath-craft.js'
import {ring,rect,slab,stairs,inside,mix,length,tau,white,gold,steel} from './site.js'
import {pad,local,letter,board,shrineBox,flags,lungta,rail,balustrade,along,bench,pot,solarLamp,teaHouse,person,hash,nearLine,triangles,signs,stone,dark,pi,form,curve,chime,bead as pearl,staged} from './ridge.js'
const at=[-3809.4,1089.4],turn=.57,P=local(at,turn)
const H=4.4,top=9.75,orange=0xd9822f,cream=0xf1e4c4,skin=0x89abba,bronze=0x8f5b34
// Way 954551240 without its two stair arms, which stand as flights below.
const lerp=(a,c,t)=>a+(c-a)*t
const hall=[[-3814.2,1102.6],[-3818.4,1102],[-3820.9,1095.7],[-3822.2,1094.1],[-3823.5,1091.8],[-3824.2,1089.4],[-3824.3,1086.9],[-3823.8,1084.6],[-3822.8,1082.4],[-3821.3,1080.5],[-3819.3,1078.9],[-3817,1077.7],[-3814.3,1076.9],[-3811.5,1076.6],[-3808.5,1076.8],[-3805.6,1077.5],[-3802.9,1078.6],[-3800.4,1080.2],[-3798.2,1082],[-3796.5,1084.2],[-3795.2,1086.5],[-3794.5,1088.9],[-3794.4,1091.4],[-3794.9,1093.7],[-3795.9,1095.9],[-3797.4,1097.8],[-3799.4,1099.4],[-3801.7,1100.6],[-3804.4,1101.4]]
const court=pad([[-3851,1128.6],[-3842.1,1132.6],[-3825.6,1135.8],[-3816,1134.5],[-3799.4,1109],[-3790.5,1093],[-3791.3,1083.5],[-3795,1076.5],[-3803,1072.6],[-3815,1072],[-3827,1077.5],[-3833,1090],[-3838.5,1107]],{slope:.9})
const porch=[[-6.02,10],[-6.02,14.88],[-3.38,16.32],[3.38,16.32],[6.02,14.88],[6.02,10]].map(p=>P(...p))
const flights=signs.map(s=>stairs(P(s*8.88,23.2),P(s*4.7,15.6),3,0,H,26))
const gate=46,pool=P(0,27),nandi=local(P(-.9,35.2),turn+pi),shop=local([-3821,1125.4],2.313)
const tank=[-3799.25,1069.25]
const rail0=court.rim,R=10.9 // foot of the dome
function level(x,z){
  if(inside(porch,x,z)||inside(hall,x,z))return H
  return flights[0].floor(x,z)??flights[1].floor(x,z)
}
function floor(x,z){
  const h=level(x,z)
  return h===null?court.floor(x,z):court.at(x,z,h)
}
// The parapet runs round the gallery and stops at the porch.
const edge=[];hall.forEach((p,i)=>{const q=hall[(i+1)%hall.length],n=Math.ceil(length(p,q)/.5);for(let k=0;k<n;k++)edge.push(mix(p,q,k/n))})
const outer=edge.filter(p=>{const [u,v]=P.back(...p);return !(v>9.4&&Math.abs(u)<6.4)})
const first=outer.findIndex((p,i)=>length(p,outer[(i+outer.length-1)%outer.length])>1.2),wallLine=[...outer.slice(first),...outer.slice(0,first)]
const porchRail=[[P(-3.3,16.25),P(3.3,16.25)],[P(-6,14.8),P(-6,11.6)],[P(6,14.8),P(6,11.6)]]
const stairSide=(s,k,t)=>{const a=[s*8.88,23.2],e=[s*4.7,15.6],l=Math.hypot(e[0]-a[0],e[1]-a[1]),n=[(e[1]-a[1])/l,-(e[0]-a[0])/l];return P(a[0]+(e[0]-a[0])*t+n[0]*k,a[1]+(e[1]-a[1])*t+n[1]*k)}
const gateGap=p=>{const [u,v]=P.back(...p);return v>38&&Math.abs(u+3)<7.5}
const fence=[];rail0.forEach((p,i)=>{const q=rail0[(i+1)%rail0.length],n=Math.ceil(length(p,q)/2.4);let run=[];for(let k=0;k<=n;k++){const m=mix(mix(p,q,k/n),P(0,14),.012);if(gateGap(m)){if(run.length>1)fence.push(run);run=[]}else run.push(m)}if(run.length>1)fence.push(run)})
const solids=[ring(at,R,40),...along(wallLine,.36),...porchRail.flatMap(l=>along(l,.2)),...signs.flatMap(s=>[-1.56,1.56].map(k=>along([stairSide(s,k,0),stairSide(s,k,1)],.14)[0])),
  ring(pool,3.75,8,turn+pi/8),rect(nandi(0,0),2.3,3.5,turn),rect(P(0,39.2),.62,.5,turn),...fence.flatMap(l=>along(l,.24)),
  ...signs.map(s=>rect(P(s*3.6+.4,gate),.8,.8,turn)),rect(P(7.6,29),1.5,.4,turn),rect(P(-9.2,31.5),2.5,.45,turn),
  ring(tank,3.7,16),[shop(-2.4,0),shop(2.4,0),shop(2.4,-4.6),shop(-2.4,-4.6)],...signs.map(s=>rect(P(s*10.8,26.5),.34,.34)),rect(P(-13.5,37),2.3,1.1,turn-.9)]
// ---- the hall ----
function lingam(b,p,y,s,near){
  if(!near)return b.box(...p,.24*s,.24*s,y,.5*s,0x2b2c30,0,52,52,.7)
  const n=5
  b.lathe(...p,[[.17,0],[.27,.09],[.13,.17]].map(([r,h])=>[r*s,y+h*s]),0x3a3b3f,53,n,.8);b.lathe(...p,[[.125,.15],[.125,.44],[0,.57]].map(([r,h])=>[r*s,y+h*s]),0x2b2c30,52,n,.8)
}
function column(b,p,y,h,near){ // cream shaft, a gilt serpent winding up it, red lotus head
  if(!near){b.box(...p,.48,.48,y,h-.7,cream,turn,50,50);b.box(...p,.8,.8,y+h-.7,.7,0xb5342a,turn,50,50);return}
  b.box(...p,.72,.72,y,.34,0xa9493a,turn,53,53);b.lathe(...p,[[.34,y+.34],[.27,y+.5],[.24,y+h-.8],[.3,y+h-.72]],cream,50,near?12:6)
  b.lathe(...p,[[.27,y+h-.74],[.46,y+h-.42],[.4,y+h-.2],[.4,y+h]],0xb5342a,50,near?12:6)
  if(!near)return
  const coil=[];for(let i=0;i<=17;i++){const a=i*.8;coil.push([p[0]+.29*Math.cos(a),y+.5+(h-1.5)*i/17,p[1]+.29*Math.sin(a),.055,.055])}
  form(b,Object.assign((u,v)=>[u,v],{a:0}),coil,0xe0a83a,{n:4,id:56});for(let i=0;i<8;i++){const a=i*tau/8;b.blob(p[0]+.42*Math.cos(a),p[1]+.42*Math.sin(a),y+h-.44,.1,.17,.1,i%2?0xd0402f:0xe0a83a,50,5,a)}
}
function house(b,near){
  // Plinth, inner wall with doors, a ring of plain posts, the gallery with its orange band.
  slab(b,hall.map(p=>mix(at,p,1.03)),-.1,.5,0x8d4a3c,53,54)
  const wall=ring(at,9.7,near?36:18),n=wall.length
  wall.forEach((p,i)=>{const q=wall[(i+1)%n];b.wall(p,q,.4,H-.6,cream,50,.6,1.2);if(i%2===0){const m=mix(at,mix(p,q,.5),1.004),a=Math.atan2(q[1]-p[1],q[0]-p[0]),o=local(m,a);b.wall(o(-.6,.03),o(.6,.03),1.1,2.7,0x6d8b96,64,1.4,1);if(near)for(const s of [-1,0,1])b.box(...o(s*.62,.05),.07,.08,1.05,1.7,white,a,50,50)}})
  for(let i=0;i<hall.length;i+=near?2:4){const [u,v]=P.back(...hall[i]);if(v>9&&Math.abs(u)<6.2)continue;b.drum(...mix(hall[i],at,.055),.4,.24,H-1,white,50,.22,near?10:5)}
  b.flat(hall,H,0xd3cec2,54,triangles(hall),2);b.flat(porch,H+.012,0xd3cec2,54,triangles(porch),2)
  b.flat(hall,H-.72,0xe9e2d2,50,triangles(hall),3);b.flat(porch,H-.7,0xe9e2d2,50,triangles(porch),3)
  for(let i=1;i<wallLine.length;i+=near?2:6){
    const p=wallLine[i-1],q=wallLine[Math.min(wallLine.length-1,i-1+(near?2:6))],o=k=>[mix(at,p,k),mix(at,q,k)],[A,B]=o(1.018),[C,D]=o(.985)
    b.wall(A,B,H-.8,H+.5,orange,50,.4,.5);b.wall(C,D,H,H+.62,orange,50,.4,.25);b.quad([[A,H+.5],[B,H+.5],[D,H+.62],[C,H+.62]],0xe59a45,50,.4,.1);b.quad([[A,H-.8],[B,H-.8],[D,H-.8],[C,H-.8]],0xb86a2a,50,.4,.1)
    if(near){const m=mix(A,mix(at,A,1.02),.6);b.wall(mix(at,p,1.021),mix(at,q,1.021),H-.5,H-.44,0xb0601f,50);b.wall(mix(at,p,1.021),mix(at,q,1.021),H+.2,H+.26,0xb0601f,50)}
  }
  // One hundred and eight lingas, evenly along the parapet.
  const total=wallLine.slice(1).reduce((s,p,i)=>s+length(p,wallLine[i]),0),count=near?108:9;let k=1,gone=0
  for(let i=0;i<count;i++){const goal=total*(i+.5)/count;while(k<wallLine.length-1&&gone+length(wallLine[k-1],wallLine[k])<goal){gone+=length(wallLine[k-1],wallLine[k]);k++}const t=(goal-gone)/(length(wallLine[k-1],wallLine[k])||1);lingam(b,mix(wallLine[k-1],wallLine[k],Math.min(1,t)),H+.57,near?.92:1.4,near)}
  // Porch: serpent columns, a deep beam, the painted gable with its Om.
  for(const [u,v] of [[-2.9,15.6],[2.9,15.6],[-5.4,14.2],[5.4,14.2],[-5.4,10.9],[5.4,10.9]])column(b,P(u,v),.4,H-1.1,near)
  for(let i=1;i<5;i++){const p=porch[i-1+0],q=porch[i];b.wall(p,q,H-.75,H,cream,50,length(p,q)/2,.4)}b.wall(porch[4],porch[5],H-.75,H,cream,50,2,.4)
  if(near)for(let i=1;i<6;i++){const p=porch[i-1],q=porch[i],o=v=>mix(at,v,1.004);b.beam(o(p),o(q),H-.05,H-.05,.12,0xb5342a,50);b.beam(o(p),o(q),H-.62,H-.62,.08,0x3c7a4e,50)}
  b.box(...P(0,13),12,6,.36,.06,0xd9d3c4,turn,54,54);for(let i=0;i<2;i++)b.box(...P(0,16.9+i*.4),7.6,.44,-.05,.3-.15*i,0xb9b4a8,turn,54,54)
  for(const s of signs){b.box(...P(s*2,10.35),1.7,.1,.42,2.35,0x20262b,turn,64,50);b.box(...P(s*4.3,10.3),1.1,.1,1.2,1.3,0x5b7580,turn,64,50)}
  const G=(u,y)=>[P(u,16.42),y],back=(u,y)=>[P(u,15.9),y]
  b.quad([G(-3.5,H),G(3.5,H),G(0,H+1.95),G(0,H+1.95)],0xf0c9a4,50,3,1);b.quad([back(-3.5,H),back(3.5,H),back(0,H+1.95),back(0,H+1.95)],cream,50,3,1)
  for(const s of signs){
    b.quad([[P(s*3.75,16.62),H-.02],[P(s*3.75,15.8),H-.02],[P(0,15.8),H+2.12],[P(0,16.62),H+2.12]],0xb5342a,58,.5,2)
    b.beam(P(s*3.6,16.56),P(0,16.56),H+.2,H+2.2,.2,0xe0a83a,50);if(near)for(let i=0;i<9;i++){const t=(i+.5)/9;b.blob(...P(s*(3.3-3.1*t),16.5),H+.16+1.66*t,.12,.12,.05,i%2?0xb5342a:0x3c7a4e,50,4,turn)}
  }
  if(near)letter(b,P,'om',0,16.47,H+.42,1.05,0xb5342a);b.lathe(...P(0,16.2),[[.16,H+2.1],[.24,H+2.3],[.07,H+2.55],[0,H+2.95]],gold,56,8)
  if(near)for(let i=0;i<9;i++){const p=P(-2.4+i*.6,16.3);b.box(...p,.02,.02,H-1.05,.3,dark,turn,56,56);chime(b,p,H-1.34,i===4?.19:.13)}
}
function dome(b,near){
  const rows=[[R,H],[R-.05,H+.45],[R-.55,H+1.5],[R-1.6,H+2.75],[R-3.3,H+3.95],[R-5.2,H+4.8],[4.9,top-.16]],n=near?44:14
  b.lathe(...at,[[R+.2,H],[R+.2,H+.22],[R,H+.3]],0x9a5444,50,n);b.lathe(...at,rows,0xf4f3ee,124,n,2);b.lathe(...at,[[4.9,top-.16],[4.9,top]],0xe5e2d8,50,n);b.drum(...at,top-.01,4.9,.02,0xd8d4c8,52,4.9,n)
  // Little windows in the shell, rust-red frames.
  for(let i=0;i<10;i++){
    const F=local(at,turn+(i-.5)*tau/10),y=H+1.05,p=(u,k)=>[F(u,R-.42-k*.92+.09),y+k*1.02],q=(u,k)=>[F(u,R-.42-k*.92+.14),y+k*1.02]
    b.quad([p(-.72,-.08),p(.72,-.08),p(.72,1.08),p(-.72,1.08)],0x4d443e,50);b.quad([q(-.56,.06),q(.56,.06),q(.56,.94),q(-.56,.94)],0x3d4c55,64,1.2,1)
  }
  // Small skylights further up, in white frames.
  if(near)for(let i=0;i<7;i++){const F=local(at,turn+.2+i*tau/7),p=(u,k,o)=>[F(u,R-2.55-k*1.16+o),H+3.45+k*.82+o*1.3];b.quad([p(-.42,0,.1),p(.42,0,.1),p(.42,.72,.1),p(-.42,.72,.1)],0xf5f4ef,50);b.quad([p(-.31,.09,.14),p(.31,.09,.14),p(.31,.63,.14),p(-.31,.63,.14)],0x4d6470,64,1,1)}
}
// ---- Mahadeva, fourteen metres of painted concrete, facing the court ----
function mahadeva(b,near,part){ // 0: legs, trunk and arms, 1: head and hair, 2: what he wears
  const Y=top,f=P,n=near?15:5,S=(path,c,o={})=>form(b,f,path.map(([u,y,v,r,q])=>[u,Y+y,v,r,q??r]),c,{n,id:40,metres:3,...o})
  const ball=(u,y,v,w,h,d,c,k=near?10:4,id=40)=>(near||w+h>.75)&&b.blob(...f(u,v),Y+y,w,h,d,c,id,k,turn)
  const drop=(u,y,v,c)=>pearl(b,f(u,v),Y+y,.115,c)
  const hide=0xb07f3c,stripe=0x33241a,hair=0x3b2a20,bead=0x6a2f1c
  const tint=(p,o)=>{const k=.86+.14*Math.max(0,o[1])+.04*Math.sin(p[0]*2+p[1]*3),c=v=>Math.min(255,Math.round(v*k));return c(0x85)<<16|c(0xa9)<<8|c(0xba)}
  // Dark locks with a dull gold brushed over the ridges.
  const locks=(p,o)=>{const a=Math.atan2(p[2],p[0]),w=Math.sin(a*19+Math.sin(p[1]*1.3)*1.6)+.5*Math.sin(a*43+p[1]*2.1);return w>1.0?0x8a6a36:w>.55?0x5c442a:w<-.7?0x241914:hair}
  if(part===0){
  // Tiger skin under him, its stripes, paws and head to the front.
  S([[0,0,.5,6.4,4.3],[0,.34,.5,6.5,4.4],[0,.66,.4,6.0,3.9],[0,.78,.3,4,2.6]],hide,{up:true,n:near?28:12,shade:p=>Math.sin(Math.atan2(p[2],p[0])*17+Math.sin(p[1]*5)*.9)>.45?stripe:hide})
  // Thighs run out to the knees, shins cross back in front.
  for(const s of signs){
    S(curve([[s*1.0,1.55,-.5,1.5,1.45],[s*3.1,1.75,.7,1.45,1.4],[s*5.15,1.55,1.75,1.05,1.05],[s*5.7,1.35,2.1,.55,.6]],near?8:4),skin,{shade:tint})
    S(curve([[s*5.35,1.2,2.0,.75,.8],[s*3.6,1.3,3.05,.95,.88],[s*1.2,1.22+(s>0?.28:0),3.75,.68,.62],[-s*.35,1.2+(s>0?.42:0),3.85,.42,.42]],near?8:4),skin,{shade:tint})
    S([[-s*.3,1.25+(s>0?.42:0),3.85,.42,.36],[-s*.95,1.38+(s>0?.42:0),3.8,.46,.3],[-s*1.6,1.42+(s>0?.4:0),3.65,.36,.2],[-s*1.85,1.42+(s>0?.4:0),3.6,.12,.1]],skin,{shade:tint,n:near?10:6})
    // Skirt of hide over the thighs.
    S(curve([[s*.7,1.65,-.3,1.72,1.66],[s*2.2,1.82,.2,1.66,1.62],[s*3.15,1.82,.75,1.5,1.46]],near?6:3),hide,{shade:p=>Math.sin(p[0]*5.2+Math.sin(p[2]*4)*.9)>.5?stripe:hide,ends:false})
    if(near)S(Array.from({length:13},(_,i)=>{const a=i*tau/12;return [s*5.0+.12*Math.sin(a),1.5+1.08*Math.cos(a),1.72+1.05*Math.sin(a),.11]}),bead,{n:5,ends:false})
  }
  S([[0,1.1,-.35,2.15,1.6],[0,2,-.35,1.95,1.42],[0,2.9,-.3,1.72,1.22],[0,3.8,-.25,1.85,1.3],[0,4.8,-.2,2.25,1.5],[0,5.6,-.2,2.62,1.55],[0,6.25,-.25,2.72,1.35],[0,6.7,-.3,2.1,1.1],[0,7.0,-.3,1.25,.95],[0,7.25,-.25,.86,.86],[0,8.1,-.1,.8,.82]],skin,{up:true,n:near?22:10,shade:tint})
  if(near){for(const s of signs){ball(s*1.12,5.25,1.02,1.1,.82,.42,0x95b7c5,12);ball(s*1.1,5.0,1.42,.1,.1,.06,0x4f7788,6)}ball(0,3.35,.96,.14,.1,.06,0x4f7788,6);S(curve([[0,3.6,.93,.03],[0,4.6,1.2,.03]],2),0x6b97a9,{n:4})}
  const arm=(p,c=skin)=>S(curve(p,near?7:3),c,{shade:c===skin?tint:null,n:near?12:7})
  ball(-2.75,6.0,-.2,.95,.9,.9,0x89adbc);ball(2.75,6.0,-.2,.95,.9,.9,0x89adbc)
  // Right hand raised to bless, left hand on the trident.
  arm([[-2.8,6.0,-.2,.82],[-3.5,4.8,.2,.72],[-4.0,3.75,.8,.6]]);arm([[-4.0,3.75,.8,.62],[-4.1,4.7,1.55,.55],[-4.0,5.75,2.1,.36]])
  arm([[2.8,6.0,-.2,.82],[3.9,4.9,0,.7],[4.7,4.0,.5,.6]]);arm([[4.7,4.0,.5,.62],[5.0,5.0,1.2,.54],[5.05,5.95,1.72,.36]])
  ball(-4.0,6.35,2.2,.62,.66,.24,0x89adbc,12)
  for(let i=0;i<4;i++)S([[-4.42+i*.28,6.8,2.2,.15],[-4.46+i*.3,7.4,2.17,.145],[-4.47+i*.31,7.85-(i===0||i===3?.2:0)-(i===0?.12:0),2.16,.09]],skin,{n:near?7:5});S([[-3.45,6.2,2.24,.17],[-3.12,6.65,2.3,.14],[-3.02,6.95,2.32,.08]],skin,{n:near?7:5})
  if(near)letter(b,f,'om',-4.0,2.47,Y+6.06,.62,0xc22a26)
  ball(5.1,6.3,1.85,.52,.5,.5,0x89adbc);if(near)for(let i=0;i<4;i++)S(curve([[4.75,6.0+i*.24,2.0,.13],[5.1,6.02+i*.24,2.42,.135],[5.5,6.0+i*.24,2.12,.11]],4),skin,{n:6})
  // Trident of copper, with the little drum tied below its head.
  const T=(u,h)=>[5.16+u,h,2.05];S([[...T(0,.7),.13],[...T(0,12.8),.11]],0x4a3a2c,{n:near?8:5,id:56})
  S([[...T(0,12.6),.2],[...T(0,13.0),.3],[...T(0,13.3),.16]],0xd8a23c,{n:8,id:56});S([[...T(0,13.2),.13],[...T(0,14.7),.24],[...T(0,16.2),.01]],0xd8a23c,{n:6,id:56})
  for(const s of signs)S(curve([[...T(0,13.2),.13],[...T(s*.8,13.3),.13],[...T(s*1.08,14.2),.16],[...T(s*.8,15.5),.01]],near?8:4),0xd8a23c,{n:6,id:56})
  S([[4.6,11.7,2.25,.36],[5.0,11.72,2.25,.12],[5.4,11.7,2.25,.36]],0x8a4a2c,{n:8});b.quad([[f(5.2,2.2),Y+11.5],[f(5.75,2.3),Y+11.3],[f(5.6,2.35),Y+10.1],[f(5.25,2.25),Y+10.4]],0xc22a26,50)
  }else if(part===1){
  // Head: long oval face, straight nose, half-closed eyes, three lines of ash, the third eye.
  S([[0,8.0,.35,.3,.3],[0,8.15,.3,.62,.62],[0,8.5,.2,.88,.94],[0,9.1,.12,1.02,1.12],[0,9.7,.08,1.06,1.16],[0,10.3,0,.98,1.08],[0,10.75,-.1,.7,.8],[0,10.95,-.15,.2,.25]],skin,{up:true,n:near?18:9,shade:(p,o)=>o[2]>.2&&p[1]<Y+9.3&&Math.abs(p[0])>.45?0x7c9fae:tint(p,o)})
  for(const s of signs){
    if(near){
      ball(s*.42,9.52,1.13,.27,.115,.1,0xf4f0e6,10);ball(s*.42,9.5,1.2,.105,.11,.05,0x241a16,8)
      S(curve([[s*.14,9.62,1.23,.028],[s*.42,9.7,1.27,.04],[s*.76,9.56,1.02,.028]],5),0x17110f,{n:5});S(curve([[s*.12,9.86,1.22,.04],[s*.45,10.04,1.17,.065],[s*.86,9.86,.86,.03]],5),0x1d1411,{n:5})
      S(curve([[s*.72,10.7,.3,.3],[s*1.08,10.0,.25,.32],[s*1.22,9.0,-.1,.4],[s*1.5,7.9,-.2,.42],[s*2.05,6.9,.1,.36],[s*2.0,5.9,.75,.24],[s*1.85,5.2,1.1,.05]],10),hair,{n:9,shade:(p,o)=>Math.sin(p[0]*9+p[1]*1.1+p[2]*7)>.62?0x8a6a36:o[1]>.3?0x5c442a:hair})
    }
    ball(s*1.08,9.35,-.05,.16,.4,.24,0x89adbc);S([[s*1.12,8.95,.02,.2,.06],[s*1.12,8.55,.02,.24,.07]],gold,{n:7,id:56})
  }
  if(near){
    S(curve([[0,9.85,1.2,.1],[0,9.45,1.36,.12],[0,9.12,1.48,.17],[0,9.0,1.34,.16]],5),0x93b4c1,{n:7});for(const s of signs)ball(s*.14,9.05,1.28,.11,.09,.1,0x89adbc,7)
    ball(0,8.72,1.17,.27,.07,.09,0xa8443c,9);ball(0,8.6,1.14,.21,.075,.1,0xb85048,9)
    for(let i=0;i<3;i++)S(curve([[-.62,10.14+i*.1,.92,.026],[0,10.18+i*.1,1.13-i*.03,.03],[.62,10.14+i*.1,.92,.026]],4),0xf6efe0,{n:4})
    ball(0,10.26,1.15,.09,.2,.05,0xc22a26,8);ball(0,10.26,1.19,.045,.08,.04,0xf4f0e6,6)
  }
  // Matted hair: a cap, the mass down his back, two coils on top bound with beads.
  S([[0,9.7,-.5,1.12,.95],[0,10.4,-.35,1.12,1.02],[0,10.9,-.2,.88,.92],[0,11.2,-.15,.5,.55]],hair,{up:true,n:near?24:6,shade:locks})
  S([[0,4.3,-1.7,.9,.35],[0,5.4,-1.65,1.7,.5],[0,6.6,-1.45,2.0,.6],[0,7.8,-1.05,1.6,.72],[0,9,-.7,1.3,.8],[0,10,-.55,1.1,.75]],hair,{up:true,n:near?26:7,shade:locks})
  S([[0,11.0,-.15,.86,.86],[0,11.35,-.15,1.0,1.0],[0,11.75,-.15,.86,.86],[0,11.95,-.15,.62,.62],[0,12.2,-.15,.76,.76],[0,12.6,-.15,.6,.6],[0,12.95,-.15,.2,.2]],hair,{up:true,n:near?24:6,shade:locks})
  if(near)for(const [y,r] of [[11.05,.95],[11.97,.7]])for(let i=0;i<18;i++){const a=i*tau/18;drop(r*Math.cos(a),y,-.15+r*Math.sin(a),i%3?0xa8622c:gold)}
  }else{
  // New moon in the hair and the cobra at his right shoulder.
  S(curve([[-1.25,12.3,.62,.02],[-.85,11.55,.82,.13],[-.25,11.3,.95,.17],[.1,11.75,.95,.1],[.1,12.2,.9,.01]],near?9:4),0xf0cf74,{n:6,id:56})
  S(curve([[1.2,7.0,.7,.17],[0,6.75,1.0,.2],[-1.4,7.05,.6,.2],[-1.9,7.9,.3,.2],[-1.75,8.8,.35,.22]],near?12:5),0x8a6a34,{n:7});S([[-1.75,8.7,.36,.22,.16],[-1.75,9.2,.42,.5,.17],[-1.75,9.75,.5,.44,.16],[-1.75,10.1,.68,.2,.2],[-1.75,10.12,.95,.1,.1]],0xb98a45,{up:true,n:near?12:6})
  if(near){
    for(let i=0;i<5;i++)b.wall(f(-2.05,.68-.02*i),f(-1.45,.68-.02*i),Y+9.05+i*.17,Y+9.12+i*.17,0x4a3218,50)
    // Garlands of rudraksha, bands on arm and wrist, a fall of hide from the shoulder.
    for(const [w,d,k] of [[1.0,1.5,26],[1.35,2.5,34],[1.65,3.5,42]])for(let i=0;i<=k;i++){const t=i/k*2-1,u=w*Math.sin(t*1.45),y=7.05-d*Math.cos(t*1.5)**.8,v=.75+.75*Math.cos(t*1.4)-.12*(d-1.5)+(y<4.4?-.1:0);drop(u,y,v+.08,i===k/2?0xc22a26:i%6?bead:0xc98a3a)}
    for(const [p,r] of [[[-3.35,5.05,.1],.82],[[3.75,5.05,-.05],.8],[[-4.02,5.4,1.9],.5],[[5.04,5.6,1.55],.5],[[-4.1,4.9,1.62],.62]])for(let i=0;i<14;i++){const a=i*tau/14;drop(p[0]+r*Math.cos(a),p[1]+r*.28*Math.sin(a),p[2]+r*.9*Math.sin(a),i%4?bead:0xc98a3a)}
  }
  S(curve([[2.1,6.75,.5,.55,.22],[1.1,5.5,1.38,.6,.2],[-.1,4.0,1.2,.62,.2],[-1.0,2.6,1.05,.6,.24]],near?8:4),hide,{shade:p=>Math.sin(p[1]*6+Math.sin(p[0]*4))>.45?stripe:hide,n:near?10:6})
  // The tiger's mask between the crossed shins, and its paws.
  ball(0,.78,4.75,1.12,.92,.8,0xd08a3c,near?14:8);ball(0,.46,5.42,.62,.42,.42,0xf0dfb8,near?10:6);ball(0,.7,5.76,.2,.13,.12,0x4a2620,6)
  for(const s of signs){ball(s*.86,1.55,4.5,.32,.34,.16,0xc07a30,8);ball(s*.4,1.02,5.42,.17,.12,.09,0xf2d23c,7);ball(s*.4,1.02,5.5,.07,.1,.05,0x17110f,5);ball(s*3.1,.32,5.0,.75,.32,.62,hide,near?9:5)
    if(near)for(let i=0;i<4;i++){S(curve([[s*(.3+i*.2),1.62-i*.2,5.25-i*.1,.045],[s*(.62+i*.16),1.7-i*.32,4.95-i*.05,.06],[s*(.95+i*.05),1.55-i*.34,4.72,.02]],4),stripe,{n:4});if(i<3)ball(s*(2.75+i*.33),.25,5.52,.14,.18,.2,0xf0dfb8,6)}}
  if(near)for(const s of signs)S([[s*.2,.3,5.75,.05],[s*.2,.06,5.8,.01]],0xf6efe0,{n:5})
  }
}
function drumTower(b,near){ // the water tank dressed as a damaru
  const n=near?24:8,q=(r,i)=>[tank[0]+r*Math.cos(i*tau/n),tank[1]+r*Math.sin(i*tau/n)],waist=3.15,wide=4.15,mid=4.2,head=11
  for(let i=0;i<n;i++)b.wall(q(3.5,i),q(3.5,i+1),-13,-2.4,0xc9c2b2,49,.8,4)
  // Long pointed fields of paint: deep red and ochre above the waist, ochre and red below it.
  for(const [y,h,r,t,c] of [[-2.4,mid+2.4,3.95,waist,[0x7d3a30,0xab9450,0x55604a]],[mid,head-mid,waist,wide,[0x74342d,0x9c8748,0x4c2c28]]]){
    const m=n/2,R=k=>lerp(r,t,k)+(y<0?-1:1)*.16*Math.sin(k*3.1416)*-1,at=(a,k,o=0)=>[q(R(k)+o,a),y+h*k],rows=near?4:1
    for(let i=0;i<n;i++)for(let j=0;j<rows;j++)b.quad([at(i,j/rows),at(i+1,j/rows),at(i+1,(j+1)/rows),at(i,(j+1)/rows)],c[0],50,.5,.4)
    for(let i=0;i<m;i++)for(const [w,o,k] of near?[[.86,.03,2],[.62,.06,1]]:[[.62,.06,1]]){
      // A field is widest at the rim and closes to a point at the waist.
      const g=x=>w*(y<0?1-x:x),a=2*i+1
      for(let j=0;j<rows;j++){const u=j/rows,v=(j+1)/rows;b.quad([at(a-g(u),u,o),at(a+g(u),u,o),at(a+g(v),v,o),at(a-g(v),v,o)],c[k],50,.5,.4)}
    }
  }
  if(near)for(const [y,r,h] of [[-2.5,4.05,.4],[mid-.3,waist+.1,.6],[head-.25,wide+.08,.5]])b.lathe(...tank,[[r-.3,y],[r,y+.06],[r,y+h-.06],[r-.3,y+h]],0x4a3a34,50,n)
  b.drum(...tank,head+.05,wide-.05,.1,0xa9a294,48,wide-.05,n)
  // The pipe with a footboard on it, from the tank to the top of the dome.
  const p=mix(tank,at,.18),e=mix(tank,at,.80);b.beam(p,e,top-.1,top+.05,.42,0x4c4844,49)
  if(near)rail(b,[[p,top+.1],[mix(tank,at,.74),top+.1]],near,{gap:2,h:.8,c:0x4c4844})
}
function ground(b,near){
  court.bank(b,near,0xdfe8cf)
  court.lay(b,()=>{
    const slate=0xa7adb2
    b.flat(court.rim,0,slate,54,triangles(court.rim),2);for(const q of along(court.rim,.4,true))slab(b,q,-.9,.98,0xb3aea2,53,54)
  })
}
function yard(b,near){
  court.lay(b,()=>{
    for(const f of flights)f.draw(b,near)
    for(const s of signs)for(const k of [-1.56,1.56]){
      const a=stairSide(s,k,0),e=stairSide(s,k,1);b.quad([[a,0],[e,0],[e,H],[a,.2]],cream,50,4,2);b.beam(a,e,.28,H+.1,.2,orange,50)
      if(near)rail(b,[[a,.2],[e,H]],near,{h:.95,c:0x7e868b,rows:3,gap:1.4})
    }
    if(near)for(const l of porchRail)rail(b,l.map(p=>[p,H]),near,{h:.95,c:0x7e868b,rows:3,gap:1.2})
    // Blue mosaic pool and the black linga that rises from it.
    const O=ring(pool,3.6,8,turn+pi/8),I=ring(pool,3.2,8,turn+pi/8),M=ring(pool,3.75,8,turn+pi/8)
    O.forEach((p,i)=>{const j=(i+1)%8;b.wall(M[i],M[j],0,.2,0x9b978d,53,1.4,.1);b.wall(p,O[j],0,.85,0x2c4fb8,52,3,.9);b.wall(I[i],I[j],.2,.85,0x3a66d0,52,3,.7);b.quad([[p,.85],[O[j],.85],[I[j],.85],[I[i],.85]],0xdfe3ea,52,1.4,.2)})
    b.flat(I,.58,0xb5dbe6,44,[0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7],1)
    if(!near)b.drum(...pool,.4,.9,2.8,0x232428,52,.5,6)
    else{b.lathe(...pool,[[1.0,.4],[1.0,.75],[.7,.8],[.62,1.1],[.7,1.2],[1.12,1.32],[1.16,1.55],[.9,1.6],[.6,1.62]],0x2b2c30,52,near?16:10);b.lathe(...pool,[[.52,1.55],[.54,2.7],[.42,3.1],[.22,3.3],[0,3.36]],0x232428,52,10)}
    b.box(...P(0,28.35),.42,1.1,1.36,.16,0x2b2c30,turn,52,52)
    // White Nandi under his red cloth, looking up at his lord.
    b.box(...nandi(0,0),2.2,3.4,0,1.05,0x6f3d34,nandi.a,52,52);b.box(...nandi(0,0),2.45,3.65,1.05,.12,0x8c5145,nandi.a,52,52);bull(b,nandi,1.17,1.12,near)
    if(!near){b.box(...P(-3.2,gate),.7,.7,0,4.6,0xb5342a,turn,50,50);b.box(...P(4,gate),.7,.7,0,4.6,0xb5342a,turn,50,50);b.box(...P(.4,gate),8.4,.8,4.4,.9,cream,turn,50,58);for(const l of fence)balustrade(b,[l[0],l.at(-1)],.08,false,{c:cream,h:1});b.box(...shop(0,-2.3),4.8,4.6,0,3.6,0x9fb7c4,shop.a,50,57);return}
    rail(b,[[nandi(-1.15,-1.75),1.17],[nandi(-1.15,1.75),1.17],[nandi(1.15,1.75),1.17],[nandi(1.15,-1.75),1.17],[nandi(-1.15,-1.75),1.17]],near,{h:.75,rows:2,gap:1.7})
    shrineBox(b,P,0,39.2,0);for(const l of fence)balustrade(b,l,.08,near,{c:cream,h:1,gap:3.2,bars:3})
    // White inlay lines lead from the gate to the pool.
    for(const u of [-3.2,3.2])b.flat([P(u-.12,17.6),P(u+.12,17.6),P(u+.12,44.5),P(u-.12,44.5)],.03,0xeceae4,52,undefined,1);for(let v=31;v<45;v+=4.5)b.flat([P(-3.2,v),P(3.2,v),P(3.2,v+.22),P(-3.2,v+.22)],.05,0xeceae4,52,undefined,1)
    // Gate with bells to ring on the way in.
    for(const s of signs){const p=P(s*3.6+.4,gate);b.box(...p,.8,.8,0,.5,0x8c5145,turn,53,53);b.box(...p,.6,.6,.5,3.9,0xb5342a,turn,50,50);b.box(...p,.74,.74,4.2,.26,gold,turn,28,56);for(let k=0;k<5;k++)b.box(...p,.64,.64,.9+k*.68,.08,0xe0a83a,turn,28,56)}
    b.box(...P(.4,gate),8.6,.7,4.45,.95,cream,turn,50,50);b.box(...P(.4,gate),9.2,1.0,5.4,.16,0xb5342a,turn,50,58);b.box(...P(.4,gate),8.4,.9,5.56,.7,0xa34a34,turn,58,58,.62)
    for(const t of [turn,turn+pi]){const g=local(P(.4,gate),t);letter(b,g,'pumdikot',0,.37,4.68,.56,0x8a2320)}for(const u of [-1.6,0,1.6])b.lathe(...P(u+.4,gate),[[.14,6.2],[.2,6.38],[.06,6.6],[0,6.9]],gold,56,8)
    for(let i=0;i<11;i++){const p=P(.4-2.75+i*.55,gate);b.box(...p,.02,.02,4.12,.36,dark,turn,56,56);chime(b,p,i%2?3.7:3.62,i===5?.24:i%2?.13:.17)}
    // The great bell on its own frame, shoes, boards, benches, lamps.
    const B=local(P(7.6,29),turn);for(const s of signs)b.box(...B(s*.72,0),.14,.14,0,2.5,0x8a3a2a,turn,50,50);b.box(...B(0,0),1.9,.2,2.5,.18,0x8a3a2a,turn,50,50);bell(b,B(0,0),1.35,.42);b.box(...B(0,0),.05,.05,2.02,.5,dark,turn,56,56)
    shoeRack(b,P,-9.2,31.5,0,2.4,3);looseShoes(b,P,-9,24.6,.02,9,1.8);looseShoes(b,P,9.2,24.7,.02,8,1.8);looseShoes(b,P,-9,32.2,.02,5,2)
    board(b,P,-13.2,31.5,0,2.4,1.1,.9,[['shoes',.21,.72],['shoesEn',.13,.5,0xf4d558],['quietEn',.17,.16]],0x8a2320)
    board(b,P,9.6,40.8,0,2.8,1.15,1,[['pumdikot',.33,.66],['namah',.24,.2,0xf4d558]],0x1f4f7a)
    for(const s of signs)solarLamp(b,P(s*10.8,26.5),0,turn)
    for(const [u,v,r] of [[12.2,31,-pi/2],[-16,33,pi/2],[-16.4,38,pi/2]])bench(b,local(P(u,v),turn+r),0,0,0)
    teaHouse(b,shop,0,near,{w:4.8,d:4.6,h:2.8,paint:0xe0a86a,tin:0x8a3a2a,sign:'namah',signEn:null});stall(b,local(P(-13.5,37),turn-.9),0,0,0,'flower',1,'sheet')
    // Prayer flags from lamp to gate, tall flags where the ridge drops away.
    flags(b,P(-10.8,26.5),4.9,P(-3.2,gate),4.9,near);flags(b,P(10.8,26.5),4.9,P(4,gate),4.9,near);flags(b,P(-10.8,26.5),4.8,P(-6,13.6),H+1,near);flags(b,P(10.8,26.5),4.8,P(6,13.6),H+1,near)
    ;[0x2f5a9e,0xeeeae0,0xc0352c,0x3c8a56,0xe9b52e].forEach((c,i)=>{lungta(b,P(-15.5-.5*i,16+i*2.6),0,5.6+.3*(i%2),c,turn+.4)})
    for(const s of signs)for(const v of [18.4])pot(b,P(s*3.9,v),0,1.5)
    for(let i=0;i<4;i++)pot(b,P(-13.4+.3*i,22+i*2.2),0,1.1)
  })
}
const on=fn=>(b,near)=>court.lay(b,()=>fn(b,near))
export const draw=staged([ground,on(house),on(dome),...[0,1,2].map(k=>on((b,near)=>mahadeva(b,near,k))),on(drumTower),yard])
const trees=[]
for(const s of signs)trees.push([...P(s*3.9,18.4),'shrub',.7])
for(let i=0;i<4;i++)trees.push([...P(-13.4+.3*i,22+i*2.2),i%2?'rose':'marigold',1])
for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
  const g=hash(i*31.7+j*7.1),x=at[0]+(i+.8*hash(i+j*13)-.4)*7.4,z=at[1]+(j+.8*hash(i*17+j)-.4)*7.4,d=Math.hypot(x-at[0],z-at[1])
  if(d>58||g>.82||court.gap(x,z)<4||Math.hypot(x-tank[0],z-tank[1])<6||z>1112)continue
  trees.push([x,z,d<34&&g<.3?'shrub':['camphor','pine','silkoak','camphor','bamboo'][Math.floor(g*53)%5],.5+.35*hash(g*77)])
}
const G=(u,v)=>P(u,v),visitors=[
  person(P,-1.4,31.4,'photo',pi),person(P,1.6,31.2,'offer',pi),person(P,2.5,31.6,'offer',pi,{kind:'F05'}),person(P,-4.8,27.4,'photo',pi+.4),person(P,4.8,25.4,'talk',pi-.5),person(P,5.4,26.3,'talk',-.4),
  person(P,-1.3,42.6,'photo',pi),person(P,2,41.5,'photo',pi,{kind:'F02'}),person(P,-3,37.4,'talk',1.1),person(P,-2,37.9,'talk',-1.8),person(P,-2.9,36.9,'listen',.4),person(P,2,37.8,'offer',pi),
  person(P,6.7,30.2,'touch',pi),person(P,12.1,31.4,'talk',-pi/2,{seat:.45,kind:'M08'}),person(P,12.1,30.6,'tea',-pi/2,{seat:.45,kind:'M07'}),person(P,-16,32.7,'read',pi/2,{seat:.45,kind:'M03'}),person(P,-14.4,37.9,'call',-.9+pi/2),person(P,-12.6,35.9,'talk',2.2),
  person(P,-4,12.6,'photo',.2),person(P,3.6,13.6,'photo',0),person(P,1.2,14.8,'talk',1.6),person(P,2.2,14.8,'talk',-1.5),person(P,-12.1,3,'photo',pi/2),person(P,12.1,-2,'photo',-pi/2),person(P,-12.1,-3.4,'phone',pi/2),person(shop,.8,1.6,'talk',pi)
]
export const shiva={name:'Pumdikot Shiva',ne:'पुम्दीकोट महादेव',at,radius:62,far:5400,flood:[3,22],budget:45000,ids:[954551240,420172548,420172552],
  stops:[[...P(-1,43.2),'South gate'],[...P(0,14.6),'Gallery']],solids,floor,trees,visitors,noStreetProps:(x,z,r=0)=>court.gap(x,z)<2+r,draw}
