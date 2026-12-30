// Bindhyabasini, the goddess's temple on its hill above the old bazaar. Shrines stand on their
// mapped outlines; forms after the photographs listed in research/pokhara/old-town.md.
import {ShapeUtils,Vector2} from 'three'
import {site,frame,ring,rect,edges,inside,length} from './site.js'
import {rings} from './rings.js'
import {leveled,over,flight} from './level.js'
import {hull} from './ridge.js'
import {letters} from '../letters.js'
import {statue} from '../../statues.js'
import {stall,limb,pagoda,lampStand,looseShoes,shoeRack} from '../../places/devotion.js'
import {festoon} from '../../places/pashupatinath-craft.js'
const tau=Math.PI*2,FLAT=138.8,TOP=143,low=136.55
const brass=0xe3ab42,old=0xb9822f,lime=0xf8f5ec,red=0xb3352b,stone=0xc9c6bf,slate=0xd3d3d0,brick=0xe7b49e,timber=0x7a4a36,iron=0x2f3a38
const at=[1540.5,-3130.5]
// ---- the terrace, between the ring road and the schools, with a stair cut in from the north
const terrace=[[1489.5,-3130],[1489.5,-3139],[1501.5,-3143.7],[1519.9,-3147.65],[1519.9,-3140.9],[1523.1,-3140.9],[1523.1,-3148.35],[1528,-3149.4],[1545,-3146.6],[1555.5,-3145],[1573,-3135.3],[1586.5,-3122.5],[1587,-3113],[1577,-3109.5],[1567,-3093.5],[1531,-3092.5],[1512,-3099.5],[1500.5,-3112]]
const faces=ShapeUtils.triangulateShape(terrace.map(p=>new Vector2(...p)),[]).flat()
const north=flight([1521.5,-3148],[1521.5,-3140.9],3.2,138.3,TOP,26)
// The long stair of the pilgrims from the parking and the fountain.
// The broad lower flight takes both the mapped steps and the approach from the fountain.
const S=[[1594,-3081.1],[1590.7,-3089.7],[1588.2,-3092.9],[1584.5,-3099.8],[1583.5,-3102.4],[1580.2,-3111.1]],H=[low,138.4,138.4,140.7,140.7,TOP]
const stairs=[0,2,4].map((i,k)=>{const w=[7.6,5.6,4.4][k];return {...flight(S[i],S[i+1],w,H[i],H[i+1],14),rail:w/2+.25}})
const landings=[1,3].map(i=>{const a=Math.atan2(S[i+1][1]-S[i][1],S[i+1][0]-S[i][0]),c=[(S[i][0]+S[i+1][0])/2,(S[i][1]+S[i+1][1])/2];const P=frame(c,a),side=(p,q,at)=>{const k=(stairs[S.indexOf(p)/2].rail+.17)/length(p,q),x=(p[1]-q[1])*k,z=(q[0]-p[0])*k;return [[at[0]+x,at[1]+z],[at[0]-x,at[1]-z]]};return {poly:hull([...side(S[i-1],S[i],S[i]),...side(S[i+1],S[i+2],S[i+1]),P(-1.5,4.5),P(1.5,4.5)]),h:H[i],c,a}})
const plinth=rect(at,10.4,10.4),steps=[[0,5.75,3,1],[0,-5.75,3,1]]
const base=.45
const deck={c:[1576.9,-3126.4],a:.758,w:9,d:3.6,h:.5},deckF=frame(deck.c,deck.a),deckPoly=rect(deck.c,deck.w,deck.d,deck.a)
const saras=[[1553.2,-3143.6],[1550.2,-3138.2],[1556.1,-3135.1],[1559.0,-3140.7]]
const arch=Object.assign(frame([1589.9,-3040.5],-.1),{a:-.1})
// The planted bed at the foot of the south side.
const bank=[[1566,-3093.4],[1562.4,-3088.2],[1530,-3087.8],[1509.6,-3095.4],[1512,-3099.5],[1531,-3092.5],[1567,-3093.5]]
const garden=[1521.5,-3117],pads=[[1527.8,-3143.6,1.9],[1510.5,-3138.8,1.7],[1561.6,-3107.4,1.8],[1574.8,-3117.6,1.8],[1550.2,-3111.8,1.7],[1532.6,-3103.6,1.6],[1546.8,-3141.6,1.5]]
const ganesh=[1560,-3127.15],gF=frame(ganesh,.31),mandap=[1567.4,-3101.6],mF=frame(mandap,-.12)
function floor(x,z){
  if(x<1488||x>1599||z<-3150||z>-3078)return null
  for(const s of [...stairs,north]){const h=s.height(x,z);if(h!==null)return over(x,z,h,FLAT)}
  for(const l of landings)if(inside(l.poly,x,z))return over(x,z,l.h,FLAT)
  if(!inside(terrace,x,z))return null
  let h=TOP
  const u=x-at[0],v=z-at[1]
  if(Math.abs(u)<5.2&&Math.abs(v)<5.2)h+=base
  else if(Math.abs(u)<1.9&&Math.abs(v)<5.8)h+=base/2
  const [p,q]=frame([0,0],-deck.a)(x-deck.c[0],z-deck.c[1])
  if(Math.abs(p)<deck.w/2&&Math.abs(q)<deck.d/2)h+=deck.h
  else if(Math.abs(p)<deck.w/2&&q>0&&q<deck.d/2+.45)h+=.25
  return over(x,z,h,FLAT)
}

// ---- parts, all on the level court (y 0 = the paving)
// Ribbed lime dome: eight bellied leaves between raised ribs.
function dome(b,[x,z],r,prof,near,c=lime){
  const n=8,k=near?4:1,a0=tau/16
  const point=(i,j,[R,y])=>{const f=j/k,A=a0+(i+f)*tau/n,flat=Math.cos(tau/16)/Math.cos((f-.5)*tau/n),q=R*(flat+(1-flat)*.42);return [[x+q*Math.cos(A),z+q*Math.sin(A)],y]}
  for(let i=0;i<n;i++)for(let m=1;m<prof.length;m++){
    for(let j=0;j<k;j++)b.quad([point(i,j,prof[m-1]),point(i,j+1,prof[m-1]),point(i,j+1,prof[m]),point(i,j,prof[m])],c,51,.4,.5,j*.4,m*.5)
    if(near){const [p,y]=point(i,0,prof[m-1]),[q,h]=point(i,0,prof[m]);b.beam(p,q,y+.05,h+.05,.1,c,51)}
  }
}
function bell(b,[x,z],y,r){
  const n=r>.2?12:7
  b.lathe(x,z,[[.94,0],[1,.14],[.72,.34],[.55,1.05],[.3,1.3],[.06,1.5]].map(([q,h])=>[q*r,y+h*r]),0xd6a356,56,n,.45)
  if(r>.12)b.box(x,z,r*.16,r*.16,y-r*.36,r*.8,0x957453,0,56)
}
function finial(b,[x,z],y,k,near){
  if(!near){b.drum(x,z,y,.3*k,1.7*k,brass,56,0,5);return}
  b.lathe(x,z,[[.34,0],[.38,.08],[.2,.16],[.3,.3],[.33,.42],[.2,.56],[.1,.62],[.22,.72],[.1,.84],[.15,.95],[.05,1.06],[.03,1.5],[0,1.7]].map(([r,h])=>[r*k,y+h*k]),brass,56,k>.8?14:8,.7)
}
// Gathered red cloth with a gold hem, hung round a cornice.
function frill(b,pts,y,h,near){
  edges(pts,(p,q)=>{
    const n=near?Math.max(3,Math.round(length(p,q)/.32)):1,P=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
    for(let i=0;i<n;i++)b.wall(P(i/n),P((i+1)/n),y+(i%2?.05:0),y+h,i%2?red:0x8f2a24,50,.4,.3)
    b.wall(p,q,y+h-.06,y+h,brass,28,length(p,q)*2)
  })
}
function goldenDoor(b,F,y,w,h,near){
  const box=(u,v,W,D,Y,q,c,id=56,top=id,k=1)=>b.box(...F(u,v),W,D,Y,q,c,F.a,id,top,k)
  b.wall(F(-w/2,.05),F(w/2,.05),y,y+h,0x3a2620,31,1,1)
  for(const s of [-1,1]){
    box(s*(w/2+.12),.1,.24,.24,y,h,brass,28,56);box(s*(w/2+.36),.06,.2,.16,y,h*.94,old,32,56)
    if(near)for(let i=0;i<5;i++)box(s*(w/2+.12),.13,.3,.27,y+h*(i+.5)/5,.07,brass,56)
  }
  box(0,.1,w+.98,.3,y+h,.18,brass,28,56);box(0,.16,w+1.2,.4,y+h+.18,.09,old,56)
  const n=near?14:6,R=w/2+.42,arch=(t,k)=>[F(R*k*Math.cos(Math.PI*t),.16),y+h+.27+R*k*1.06*Math.sin(Math.PI*t)]
  for(let i=0;i<n;i++){
    const [p,Y]=arch(i/n,1),[q,Z]=arch((i+1)/n,1)
    b.quad([[F(R*Math.cos(Math.PI*i/n),.12),y+h+.27],[F(R*Math.cos(Math.PI*(i+1)/n),.12),y+h+.27],[q,Z],[p,Y]],brass,32,.4,.8)
    if(near)b.beam(p,q,Y+.06,Z+.06,.1,brass,56)
  }
  if(!near)return
  statue(b,'mask',F(0,.2),y+h+.62,F.a,.46,brass,56,1)
  // The goddess in her marigolds behind the threshold.
  b.blob(...F(0,.1),y+.95,.3,.42,.06,0xd9541c,50,10,F.a);b.blob(...F(0,.14),y+1.18,.15,.19,.06,0x241d22,50,8,F.a)
  b.blob(...F(0,.13),y+1.45,.24,.13,.05,brass,56,8,F.a)
  box(0,.3,w-.05,.34,y,.62,red,50);b.wall(F(-w/2,.49),F(w/2,.49),y+.5,y+.62,brass,28,6)
  for(const s of [-1,1])statue(b,s<0?'singha':'singhini',F(s*(w/2+.62),.62),y,F.a,.85,brass,56,2)
}
// Little lime shrine on a marble slab, where people press vermilion and light lamps.
function votive(b,x,z,k=1,table=0){
  if(table){for(const s of [-1,1])b.box(x+s*.42,z,.1,.6,0,.62,0xb9b8b2,0,49);b.box(x,z,1.25,.95,.62,.09,0xf0eee6,0,52,52)}
  const y=table?.71:0,Y=h=>y+h*k
  b.box(x,z,.62*k,.62*k,y,.72*k,lime,0,51);b.box(x,z,.72*k,.72*k,Y(.72),.07*k,lime,0,51)
  const n=8,prof=[[.33,.79],[.31,.95],[.23,1.12],[.12,1.24],[.09,1.36]]
  b.lathe(x,z,prof.map(([r,h])=>[r*k,Y(h)]),lime,51,n);b.lathe(x,z,[[.07,1.36],[.09,1.42],[.03,1.5],[0,1.62]].map(([r,h])=>[r*k,Y(h)]),brass,56,6,.5)
  b.box(x,z+.31*k,.24*k,.03,Y(.14),.4*k,0x4a302b,0,31);b.blob(x,z+.33*k,Y(.27),.09*k,.13*k,.04,0xd2431f,50,6)
}
function rail(b,p,q,near,h=1,c=0x7d3a2d){
  const L=length(p,q),n=Math.max(1,Math.round(L/1.9)),P=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
  for(const y of near?[.18,.55,h]:[h])b.beam(p,q,y,y,.055,c,56)
  if(!near){b.wall(p,q,.15,.6,c,57,L*2,.3);return}
  for(let i=0;i<=n;i++)b.box(...P(i/n),.1,.1,0,h+.06,i%1?c:tone(c),0,50)
  if(near)for(let i=0,m=Math.round(L/.3);i<m;i++)b.wall(P((i+.45)/m),P((i+.55)/m),.18,h-.02,c,50)
}
const tone=c=>(c&0xfefefe)>>1
function bellFrame(b,x,z,a,near,h=1.9,c=lime){
  const F=frame([x,z],a)
  for(const s of [-1,1])b.box(...F(s*.62,0),.24,.3,0,h,c,a,51,51)
  b.box(...F(0,0),1.75,.36,h,.24,c,a,51,51)
  if(near){b.beam(F(0,0),F(.001,0),h-.04,h,.05,iron,56);bell(b,F(0,0),h-.6,.24);b.beam(F(0,0),F(.02,.12),.95,h-.52,.02,0xb9362c,50)}
  else b.drum(x,z,h-.6,.24,.4,old,56,.1,6)
}
function roofTiles(b,outer,inner,y,h,near,c=0xf0c9bd){
  edges(outer,(p,q,i)=>{
    const r=inner[i],s=inner[(i+1)%inner.length],L=length(p,q)
    b.wall(p,q,y,h,c,58,L/2,Math.hypot(h-y,length(p,r))/2,r,s)
    b.wall(p,q,y-.17,y,0xd59a44,28,Math.round(L*1.6));b.beam(p,r,y+.09,h+.09,.14,0xb46a52,58)
  })
}
// Small square lantern with a gilt hipped cap, as on the halls beside the court.
function lantern(b,x,z,a,y,k,near){
  const sq=w=>rect([x,z],w*k,w*k,a)
  b.box(x,z,1.5*k,1.5*k,y,1.05*k,0xa9563f,a,37,37)
  for(const p of sq(1.56))b.box(...p,.17*k,.17*k,y,1.05*k,timber,a,27)
  for(let i=0;i<4;i++){const F=frame([x,z],a+i*tau/4);b.wall(F(-.42*k,.77*k),F(.42*k,.77*k),y+.25*k,y+.85*k,timber,29,2,1)}
  edges(sq(2.7),(p,q,i)=>{const t=sq(.6),r=t[i],s=t[(i+1)%4];b.wall(p,q,y+1.02*k,y+1.72*k,0xe3b3a4,58,1.3,.7,r,s);b.wall(p,q,y+.9*k,y+1.03*k,brass,28,5);if(near)b.beam(p,r,y+1.08*k,y+1.78*k,.09,brass,56)})
  finial(b,[x,z],y+1.68*k,.62*k,near)
}

function mainTemple(b,near){
  const [x,z]=at,F=Object.assign(frame(at),{a:0}),R=2.62,oct=ring(at,R,8,tau/16)
  // Platform with its two short flights.
  for(const p of [plinth])edges(p,(p,q)=>b.wall(p,q,-.02,base,stone,53,5,.25))
  b.flat(plinth,base,slate,54,[0,1,2,0,2,3],2)
  for(const s of [-1,1])b.box(...F(0,s*5.5),3.8,.62,0,base/2,stone,0,53,54)
  // Lime walls, red band at the foot, cornices under the dome.
  edges(oct,(p,q)=>{b.wall(p,q,base,3.75,lime,51,.7,1.1);b.wall([p[0]*1.004-x*.004,p[1]*1.004-z*.004],[q[0]*1.004-x*.004,q[1]*1.004-z*.004],base,base+.22,red,50)})
  frill(b,ring(at,R+.16,8,tau/16),3.42,.36,near)
  for(const [r,y,h] of [[R+.2,3.78,.17],[R+.04,3.95,.3],[R+.14,4.25,.13]]){const p=ring(at,r,8,tau/16);edges(p,(q,s)=>b.wall(q,s,y,y+h,lime,51,1,.1));b.flat(p,y+h,lime,51,[0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7]);b.flat(p,y,0xd8d2c4,51,[0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7])}
  dome(b,at,R,near?[[2.68,4.38],[2.6,4.56],[2.38,4.98],[2.05,5.45],[1.62,5.93],[1.12,6.36],[.7,6.66],[.52,6.94],[.44,7.2]]:[[2.68,4.38],[2.4,4.95],[1.62,5.93],[.7,6.66],[.44,7.2]],near)
  b.lathe(x,z,[[.56,7.18],[.6,7.28],[.42,7.36]],lime,51,12)
  finial(b,at,7.34,1.05,near)
  // Open gallery of brass columns with its low copper-brown roof.
  const e=4.86
  for(let k=0;k<4;k++){
    const a=k*tau/4,G=Object.assign(frame(at,a),{a})
    for(let i=0;i<5;i++){
      const u=-e+i*2*e/5+(i>2?0:0),p=G(u,e)
      b.box(...p,.46,.46,base,.3,0xb9b7b1,a,53,54)
      if(near){
        b.box(...p,.3,.3,base+.3,.5,old,a,27,56);b.drum(...p,base+.8,.14,.95,brass,56,.125,10)
        for(const [h,w] of [[.82,.36],[1.2,.31],[1.55,.31],[1.74,.38]])b.box(...p,w,w,base+h,.08,h%1?old:brass,a,28,56)
        b.box(...p,.27,.27,base+1.84,.5,old,a,27,56);b.box(...p,.4,.4,base+2.3,.1,brass,a,56)
        for(const s of [-1,1])if((i||s>0))b.beam(G(u+s*.2,e),G(u+s*.72,e),base+1.96,base+2.4,.13,brass,28)
      }else b.box(...p,.27,.27,base+.3,2.1,old,a,28)
    }
    b.wall(G(-e,e+.12),G(e,e+.12),2.84,3.2,brass,28,14);b.wall(G(-e,e-.12),G(e,e-.12),2.84,3.2,old,32,8);b.quad([[G(-e,e+.12),2.84],[G(e,e+.12),2.84],[G(e,e-.12),2.84],[G(-e,e-.12),2.84]],old,28,14)
    const o=e+.62
    b.wall(G(-o,o),G(o,o),3.2,3.95,0xc79a80,58,o,1.6,G(-2.7,2.7),G(2.7,2.7))
    b.wall(G(-o,o+.01),G(o,o+.01),3.05,3.22,brass,32,o*2);b.quad([[G(-o,o),3.1],[G(o,o),3.1],[G(2.9,2.9),3.66],[G(-2.9,2.9),3.66]],0x7c4a37,30,6,2)
    b.beam(G(o,o),G(2.7,2.7),3.27,4.02,.15,brass,56)
    if(near){
      for(let i=0;i<=22;i++){const u=o*(i/11-1);b.wall(G(u-.045,o+.02),G(u+.045,o+.02),2.92,3.06,brass,56)} // leaf bells
      for(let i=0;i<=9;i++)b.blob(...G(o*(i/4.5-1),o),3.27,.06,.09,.06,brass,56,5)
      festoon(b,(t,d)=>G(-e+t*2*e/5*1,e+.16),2.86,1,.22,0xe8821c,.07);festoon(b,(t,d)=>G(e-t*2*e/5*1,e+.16),2.86,1,.22,0xe8821c,.07)
    }
  }
  for(const a of [0,Math.PI]){const D=Object.assign(frame([x-Math.sin(a)*2.46,z+Math.cos(a)*2.46],a),{a});if(near||!a)goldenDoor(b,D,base,1.15,1.95,near)}
  // Pataka: brass bands the goddess comes down by.
  for(const s of [-.3,.3]){
    const prof=[[.5,7.3],[.9,6.6],[1.7,5.95],[2.15,5.4],[2.5,4.86],[2.78,4.45],[2.86,3.7],[2.9,2.95]]
    for(let i=1;i<prof.length;i++){const [r,y]=prof[i-1],[q,h]=prof[i];b.quad([[F(s-.07,q),h],[F(s+.07,q),h],[F(s+.07,r),y],[F(s-.07,r),y]],i%2?brass:old,28,1,3)}
  }
  if(!near)return
  // Lamp rails along two sides, bells, a queue rail and shoes at the steps.
  for(const s of [-1,1]){
    const X=x+s*5.5
    b.box(X,z,.3,5.6,.8,.05,iron,0,56);for(const d of [-2.6,0,2.6])b.box(X,z+d,.06,.06,0,.8,iron,0,56)
    for(let i=0;i<17;i++){b.drum(X,z-2.6+i*.325,.85,.05,.06,i%3?0x4a3a2e:brass,56,.085,7);if(i%3!==1)b.blob(X,z-2.6+i*.325,.95,.018,.045,.018,0xffc36a,89,4)}
    bellFrame(b,x+s*3.4,z+6.7,0,true);b.beam([x+s*1.5,z+5.9],[x+s*1.5,z+9.4],.95,.95,.05,0xc2c6c6,56)
    for(let i=0;i<3;i++)b.box(x+s*1.5,z+5.9+i*1.75,.05,.05,0,.95,0xc2c6c6,0,56)
    lampStand(b,F(s*1.75,5.05),base,1.25,[])
  }
  looseShoes(b,F,-2.7,6.0,.02,8,1.4);looseShoes(b,F,2.6,6.1,.02,7,1.3)
}

function sarasvati(b,near){
  const y=.8,c=[1554.55,-3139.75],a=-.51,F=Object.assign(frame(c,a),{a})
  edges(saras,(p,q)=>b.wall(p,q,0,y,0xb9bab4,53,3.3,.4));b.flat(saras,y,slate,54,[0,1,2,0,2,3],2)
  const sq=w=>rect(c,w,w,a),block=(w,Y,h,col,id=51)=>b.box(...c,w,w,Y,h,col,a,id,id)
  block(3.1,y,.24,red,50);block(2.84,y+.24,.2,0xa5302a,50);block(2.62,y+.44,.95,red,50);block(2.6,y+1.39,.95,lime)
  frill(b,sq(2.84),y+2.18,.26,near)
  block(3.1,y+2.42,.2,lime);block(2.76,y+2.62,.34,lime);block(2.3,y+2.96,.12,lime)
  b.lathe(...c,[[1.12,3.06],[1.15,3.2],[1.0,3.62],[.74,4.02],[.5,4.24],[.42,4.32],[.42,4.42],[.3,4.62],[.17,5.0],[.13,5.24]].map(([r,h])=>[r,y+h]),lime,51,near?24:10,1.6)
  finial(b,c,y+5.2,.6,near)
  goldenDoor(b,Object.assign(frame(F(0,1.31),a),{a}),y,.86,1.5,near)
  for(let i=0;i<4;i++)b.box(...F(0,3.75-i*.3),1.8,.32,0,y*(i+1)/4,stone,a,53,54)
  if(near){festoon(b,(t)=>F(-1.4+2.8*t,1.5),y+2.6,1,.25,0xe8821c,.09)}
}
// The brick cottage of the priests with its roof of stone slabs.
function cottage(b,near){
  const p=[[1558.2,-3138.6],[1556.1,-3134.9],[1565.9,-3129.8],[1567.9,-3133.6]],mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2]
  const m=mid(p[0],p[1]),n=mid(p[2],p[3]),h=2.5,t=4.05
  edges(p,(q,r,i)=>{b.wall(q,r,0,h,0xf3c4ae,37,length(q,r)/1.9,h/1.9);if(i%2===0){const c=i?n:m;b.wall(q,r,h,t,0xf3c4ae,37,length(q,r)/1.9,.8,c,c)}})
  const out=(c,d,o)=>{const l=length(c,d);return [c[0]+(c[0]-d[0])*o/l,c[1]+(c[1]-d[1])*o/l]},A=out(m,n,.45),B=out(n,m,.45)
  for(const [q,r] of [[p[0],p[3]],[p[1],p[2]]]){
    const C=out(q,r,.45),D=out(r,q,.45),o=(v,c)=>out(v,c,.55),E=o(C,A),G=o(D,B)
    b.quad([[E,h-.36],[G,h-.36],[B,t+.06],[A,t+.06]],0xd9dcdc,35,6,1.5);b.quad([[E,h-.46],[G,h-.46],[G,h-.36],[E,h-.36]],0x6a4a3a,30,6)
  }
  b.beam(A,B,t+.16,t+.16,.26,0x9ea09c,53)
  if(near){const F=frame(p[1],Math.atan2(p[2][1]-p[1][1],p[2][0]-p[1][0]));for(const u of [2.2,5.4,8.8]){b.box(...F(u,.03),.95,.12,1,1.05,0x9c705a,F(0,0)&&Math.atan2(p[2][1]-p[1][1],p[2][0]-p[1][0]),30);b.quad([[F(u-.4,.1),1.05],[F(u+.4,.1),1.05],[F(u+.4,.1),2],[F(u-.4,.1),2]],0x6fa0b4,1,.38,.45,.31,.26)}}
}
// Ganesh: a small grey stone tower with red ribs, bells along both rails.
function ganeshShrine(b,near){
  const a=.31,F=Object.assign(gF,{a}),box=(u,v,w,d,y,h,c,id=53,k=1)=>b.box(...F(u,v),w,d,y,h,c,a,id,id===53?54:id,k)
  box(0,0,3.3,3.3,0,.42,stone);box(0,-.1,2.7,2.7,.42,.4,0xb4b6b2)
  for(let i=0;i<4;i++)box(0,2.35-i*.28,1.5,.3,0,.82*(i+1)/4,stone)
  box(0,-.2,1.75,1.75,.82,1.35,0xaeb2b0);box(0,-.2,2.15,2.15,2.17,.13,stone);box(0,-.2,1.8,1.8,2.3,.16,lime,51);box(0,-.2,1.35,1.35,2.46,.2,lime,51)
  const c=F(0,-.2)
  b.lathe(...c,[[.62,2.66],[.5,3.0],[.34,3.42],[.28,3.7],[.36,3.76],[.2,3.92]],lime,51,near?16:8)
  for(let i=0;i<8;i++){const q=ring(c,.62,8)[i],r=ring(c,.33,8)[i],s=ring(c,.5,8)[i];b.beam(q,s,2.7,3.03,.1,red,50);b.beam(s,r,3.03,3.5,.09,red,50)}
  finial(b,c,3.88,.42,near)
  b.wall(F(-.42,.69),F(.42,.69),.95,1.95,0x33211d,31);b.blob(...F(0,.66),1.35,.28,.34,.1,0xd8481c,50,9,a);b.blob(...F(0,.72),1.62,.17,.16,.08,0xc8391f,50,8,a)
  if(!near)return
  for(const s of [-1,1]){
    for(const v of [-1.4,.4,2.1])b.box(...F(s*1.75,v),.09,.09,0,2.35,0x7d4a38,a,56)
    b.beam(F(s*1.75,-1.4),F(s*1.75,2.1),2.35,2.35,.08,0x7d4a38,56)
    for(let i=0;i<8;i++)bell(b,F(s*1.75,-1.2+i*.44),1.88+.05*(i%2),.1)
  }
  b.beam(F(-1.75,2.1),F(1.75,2.1),2.55,2.55,.1,0x7d4a38,56);for(let i=0;i<5;i++)bell(b,F(-1.2+i*.6,2.1),2.05,.13)
}
// The brick hall of Krishna with its two-roofed tower, the kneeling king and queen before it.
function krishna(b,near){
  const poly=rings2.krishna,c=[1541.4,-3100],h=3.25,F=Object.assign(frame(c,Math.PI),{a:Math.PI})
  edges(poly,(p,q)=>{b.wall(p,q,0,h,brick,59,length(p,q)/1.6,2);b.wall(p,q,0,.34,stone,53,length(p,q)/2,.2)})
  const sheet=rect(c,13.9,6.9)
  edges(sheet,(p,q)=>{b.wall(p,q,h-.12,h+.3,0x7d4a38,30,length(p,q)/1.5,.3);b.wall(p,q,h+.3,h+.4,0xd59a44,28,length(p,q)*2)})
  b.flat(sheet,h+.4,0xb0745f,58,[0,1,2,0,2,3],2);b.flat(sheet,h-.12,0x6a4434,30,[0,1,2,0,2,3],2)
  const g=pagoda(b,...c,0,h+.38,{tiers:[[1.7,1.55,2.75,1.0],[1.05,1.0,1.95,1.25]],door:9,fringe:0xb52a22,brick:0xd08870},near);while(!g.next().done);
  for(const u of [-4.1,0,4.1]){
    const w=u?1.7:2.1
    b.wall(F(u-w/2,3.2),F(u+w/2,3.2),.34,2.5,0x5a3a2e,u?29:31,2,2)
    if(near){for(const s of [-1,1])b.box(...F(u+s*w/2,3.24),.2,.2,.2,2.4,timber,F.a,27);b.box(...F(u,3.27),w+.8,.26,2.5,.2,timber,F.a,28);b.box(...F(u,3.29),w+.4,.5,0,.2,stone,F.a,53,54)}
  }
  if(near)for(const u of [-6.2,-2.2,2.2,6.2])b.box(...F(u,3.2),.24,.16,.3,2.85,0xc98a72,F.a,37)
  b.box(...F(0,3.56),3.2,.08,2.72,.42,0x20405e,F.a,50);if(near)letters(b,'krishna',(x,y)=>[F(x,3.61),2.82+y],.3,0xf6e6c4)
  // Pedestal like an open lotus; silver figures under the hood of the naga.
  const k=F(0,8.2)
  b.box(...k,1.5,1.5,0,.3,stone,0,53,54);b.lathe(...k,[[.36,.3],[.32,.6],[.3,1.1],[.42,1.2],[.72,1.42],[.8,1.52],[.8,1.62],[0,1.62]],0xe9e4da,52,near?18:8)
  if(near)for(let i=0;i<14;i++){const A=i*tau/14;b.blob(k[0]+.66*Math.cos(A),k[1]+.66*Math.sin(A),1.42,.16,.14,.09,0xf0ece2,52,6,A)}
  if(near)for(const s of [-1,1])statue(b,'king',[k[0]+s*.27,k[1]],1.62,Math.PI,s<0?.92:.8,0xb9bec2,56,1)
  if(near)for(let i=0;i<7;i++){const t=(i-3)/3,A=[k[0]+t*.42,k[1]+.34];b.beam([k[0]+t*.12,k[1]+.38],A,1.7,2.62-.2*t*t,.13,0xa9afb3,56);b.blob(A[0],A[1]-.08,2.68-.2*t*t,.1,.15,.1,0xb9bec2,56,6)}
}
const rings2={krishna:[[1534.9,-3103.2],[1534.9,-3096.9],[1547.9,-3096.9],[1547.9,-3103.2]],shiva:[[1492,-3129],[1501,-3114],[1513,-3121.5],[1504,-3137]]}
// Shiva's hall: brick under wide tiled hips, the great trident and Nandi in front.
function shiva(b,near){
  const p=rings2.shiva,h=3.05,c=p.reduce((s,q)=>[s[0]+q[0]/4,s[1]+q[1]/4],[0,0]),a=Math.atan2(-3121.5+3114,12),F=Object.assign(frame(c,a+Math.PI/2+Math.PI),{a:a+Math.PI*1.5})
  const grow=k=>p.map(q=>{const l=length(q,c);return [c[0]+(q[0]-c[0])*(l+k)/l,c[1]+(q[1]-c[1])*(l+k)/l]})
  edges(p,(q,r)=>{const L=length(q,r);b.wall(q,r,0,h,brick,59,L/1.6,1.9);b.wall(q,r,0,.4,stone,53,L/2,.2);b.wall(q,r,h-.5,h-.25,0xd09040,28,L*1.6)})
  roofTiles(b,grow(1.2),grow(-4.6),h-.1,h+1.55,near);b.flat(grow(-4.6),h+1.55,0xb9a294,54,[0,1,2,0,2,3],2);b.flat(grow(1.1),h-.14,0x6a4434,30,[0,1,2,0,2,3],2)
  lantern(b,...F(-2.6,.6),a,h+1.5,1.15,near);lantern(b,...F(3.4,-.4),a,h+1.5,1.4,near)
  const D=7.32
  // Porch over the entrance.
  for(const s of [-1,1])for(const v of [D+2.7])b.box(...F(s*2.7,v),.34,.34,0,2.75,timber,F.a,near?27:30)
  const po=[F(-3.5,D+3.5),F(3.5,D+3.5),F(3.5,D-.4),F(-3.5,D-.4)],pi=[F(-1.2,D+.6),F(1.2,D+.6),F(1.2,D-.4),F(-1.2,D-.4)]
  roofTiles(b,po,pi,2.72,3.72,near);b.flat(po,2.7,0x6a4434,30,[0,1,2,0,2,3],2);b.flat(pi,3.72,0xe3b3a4,58,[0,1,2,0,2,3],2)
  b.wall(F(-1.3,D+.03),F(1.3,D+.03),0,2.35,0x46302a,31,1,1)
  for(const u of [-5.4,5.4])b.wall(F(u-1.1,D+.04),F(u+1.1,D+.04),.9,2.2,0x7c5444,29,3,2)
  b.box(...F(0,D+3.56),3.4,.07,2.9,.4,0x7c2a22,F.a,50);if(near)letters(b,'shiva',(x,y)=>[F(x,D+3.61),3.0+y],.27,0xf6e6c4)
  // Trident with its drum, twelve feet over the court.
  const t=F(.3,D+7),T=frame(t,F.a)
  b.box(...t,1.3,1.3,0,.75,0xa5402f,F.a,59,54);b.box(...t,.8,.8,.75,.2,stone,F.a,53,54)
  b.drum(...t,.9,.085,4.6,brass,56,.06,near?10:6);b.beam(T(-.6,0),T(.6,0),5.5,5.5,.1,brass,56)
  for(const s of [-1,0,1])for(let i=0;i<(near?5:1);i++){const m=near?5:1,f=j=>{const q=j/m;return [T(s*(.6+.26*Math.sin(q*3.1)-.12*q),0),5.45+q*(s?1.15:1.6)]},[A,y]=f(i),[B,z]=f(i+1);b.beam(A,B,y+.05,z+.05,.13*(1-i/m*.75),brass,56)}
  for(const s of [-1,1]){const [x,z]=T(s*.2,0);limb(b,T(0,0),4.1,[x,z],4.1,.07,.22,old,56,near?10:6)}
  // Bronze water jar big as a man, and the bull.
  const j=F(-2.6,D+6.4);b.box(...j,1.2,1.2,0,.45,0xa5402f,F.a,59,54);b.lathe(...j,[[.26,.45],[.56,.8],[.6,1.1],[.44,1.42],[.32,1.5],[.5,1.68],[.5,1.74],[.28,1.72]],0xb06a3c,56,near?18:8,.7)
  if(near)for(let i=0;i<8;i++){const A=i*Math.PI/8,B=A+Math.PI/8;b.beam([j[0]+.46*Math.cos(A),j[1]],[j[0]+.46*Math.cos(B),j[1]],1.75+.72*Math.sin(A),1.75+.72*Math.sin(B),.05,0xb06a3c,56)}
  const n=F(2.6,D+6.2);b.box(...n,1.1,1.5,0,.5,0xa5402f,F.a,59,54);statue(b,'nandi',n,.5,F.a+Math.PI,1.05,brass,56,near?1:2)
  if(near){shoeRack(b,F,-4.6,D+.6,.24,2.2,3);looseShoes(b,F,2.2,D+3.9,.02,9,1.8);votive(b,...F(-5.4,D+4.6),.95,1)}
}
// The slab-clad pillar with its black lantern and blue horns, in a ring of clipped shrubs.
function pillar(b,near){
  const [x,z]=garden,R=4.4
  b.drum(x,z,0,R,.34,stone,53,R,near?32:12);b.drum(x,z,.34,R-.3,.03,0x8c7a5e,46,R-.3,near?24:12)
  const o=(r,y,h,c,id,t=r)=>{const p=ring(garden,r,8,tau/16),q=ring(garden,t,8,tau/16);edges(p,(A,B,i)=>b.wall(A,B,y,y+h,c,id,.8,h/1.5,q[i],q[(i+1)%8]))}
  o(1.05,.34,.5,0xbfc0bc,53);o(.88,.84,3.0,0xe6e6e2,52);o(1.02,3.84,.22,0xbfc0bc,53)
  o(.72,4.06,.5,0x25282b,52,1.12);o(1.12,4.56,.55,0x2b2f33,52);o(1.12,5.11,.5,0x25282b,52,.5)
  b.drum(x,z,5.6,.5,.03,0x25282b,52,.5,8)
  for(let i=0;i<3;i++){const A=i*tau/3+.5,p=[x+1.25*Math.cos(A),z+1.25*Math.sin(A)];limb(b,[x+.6*Math.cos(A),z+.6*Math.sin(A)],5.3,p,5.55,.06,.42,0x3c9da0,56,near?12:7)}
  finial(b,garden,5.6,.5,near)
  if(!near)return
  for(let k=0;k<3;k++)for(let i=0;i<8;i++){const p=ring(garden,.9,8,tau/16),A=p[i],B=p[(i+1)%8],P=t=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t];for(let j=0;j<4;j++)b.wall(P(.14),P(.86-(j*7+i)%3*.1),1.15+k*.85+j*.15,1.19+k*.85+j*.15,0x8f8f8a,50)}
  const f=ring(garden,R-.12,28);edges(f,(p,q)=>{b.box(...p,.05,.05,.34,.85,0x35594a,0,56);for(const y of [.55,.8,1.12])b.beam(p,q,y,y,.028,0x35594a,56)})
}
// Wedding canopy: striped cloth roof, garlanded posts, the fire in the middle, gilt chairs.
function wedding(b,F,w,d,near,c1=0xc22f3a,c2=0xf1b73a){
  const h=2.75,P=(u,v)=>F(u*w/2,v*d/2)
  for(const u of [-1,-.34,.34,1])for(const v of [-1,1]){b.drum(...P(u,v),0,.06,h,0xe9e2d2,50,.06,6);if(near)for(let i=0;i<6;i++)b.wall(F(u*w/2-.075,v*d/2+.075*v),F(u*w/2+.075,v*d/2+.075*v),.3+i*.4,.48+i*.4,i%2?c1:0xf08a1c,50)}
  const n=near?10:4
  for(let i=0;i<n;i++)for(const s of [-1,1]){
    const u=2*i/n-1,U=2*(i+1)/n-1,c=i%2?c1:c2
    b.quad([[P(u,s),h],[P(U,s),h],[P(U,0),h+1.15],[P(u,0),h+1.15]],c,50,.7,1)
    b.quad([[P(u,s),h-.34+.08*(i%2)],[P(U,s),h-.34+.08*(i%2)],[P(U,s),h],[P(u,s),h]],i%2?c2:c1,50,.5,.3)
  }
  for(const s of [-1,1])b.quad([[P(s,-1),h],[P(s,1),h],[P(s,0),h+1.15],[P(s,0),h+1.15]],c2,50,2,1)
  if(!near)return
  b.box(...F(0,0),1.1,1.1,0,.2,0xb0523c,F.a,59,46);for(let i=0;i<5;i++)limb(b,F(-.3+.15*i,-.25),.26,F(.25-.12*i,.25),.3,.045,.04,0x7a5535,30,5)
  b.flat([F(-1.9,-1.4),F(1.9,-1.4),F(1.9,1.4),F(-1.9,1.4)],.03,0xb3283a,50,[0,1,2,0,2,3],2)
  for(let i=0;i<4;i++)for(const s of [-1,1]){const u=-w*.36+i*w*.24,v=s*d*.36;b.box(...F(u,v),.44,.44,.42,.06,c1,F.a,50);b.box(...F(u,v+s*.2),.44,.06,.48,.55,brass,F.a,28,56);for(const q of [-1,1])b.box(...F(u+q*.18,v),.05,.4,0,.42,brass,F.a,56)}
  festoon(b,t=>P(-1+2*t,1.02),h-.3,1,.5,0xf08a1c,.13);festoon(b,t=>P(-1+2*t,-1.02),h-.3,1,.5,0xf4c02e,.13)
}
function gate(b,near){
  // At the head of the long stair: two brick piers, a tiled cap and a row of bells.
  const s=stairs[2],F=Object.assign(frame(S[5],s.a-Math.PI/2),{a:s.a-Math.PI/2}),w=2.55
  for(const k of [-1,1]){b.box(...F(k*w,-.6),.85,.85,-.1,3.5,brick,F.a,59,53);b.box(...F(k*w,-.6),1.05,1.05,3.3,.2,stone,F.a,53,54)}
  b.box(...F(0,-.6),6.6,.7,3.5,.62,0x8c3a2c,F.a,near?28:50,30);b.box(...F(0,-.6),7.3,1.7,4.12,.7,0xe3b3a4,F.a,58,58,.5);b.box(...F(0,-.6),7.36,1.76,4.04,.1,0xd59a44,F.a,28,30)
  for(const u of [-2,0,2])finial(b,F(u,-.6),4.78,.45,near)
  for(const d of [-1,1]){const v=d<0?-.98:-.22;b.wall(F(-2.3,v),F(2.3,v),3.53,4.0,0x14365a,50);if(near)letters(b,'bind',(x,y)=>[F(d*x,v+d*.03),3.62+y],.34,0xffe7a8)}
  if(near)for(let i=0;i<9;i++){const u=-1.9+i*.475;b.drum(...F(u,-.6),3.2,.012,.32,iron,56,.012,4);bell(b,F(u,-.6),2.98-.06*(i%2),i%4===0?.17:.11)}
}

function draw(b0,near){
  const b=leveled(b0,TOP,FLAT)
  // Paving, and the wall that holds the hill, down into the slope.
  b.flat(terrace,0,slate,54,faces,2.2)
  const N=terrace.length,open=i=>i===2||i===3||i===4||i===5
  edges(terrace,(p,q,i)=>{
    const cut=i>=3&&i<=5,L=length(p,q),n=Math.max(1,Math.ceil(L/7)),P=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
    for(let k=0;k<n;k++){b.wall(P(k/n),P((k+1)/n),cut?-4:-7.6,-.02,cut?stone:0xc4c0b4,53,L/n/2,(cut?4:7.6)/2);b.beam(P(k/n),P((k+1)/n),.06,.06,.3,0xd9d6cd,54)}
    if(i===4||i===11)return
    if(i===12){rail(b,p,P(.36),near,1.05);if(L*.02>.4)rail(b,P(.98),q,near,1.05);return}
    if(cut){rail(b,p,q,near,.95);return}
    rail(b,p,q,near,1.05)
  })
  // The slope below the south side is planted; a lower wall keeps its earth.
  const bf=ShapeUtils.triangulateShape(bank.map(p=>new Vector2(...p)),[]).flat()
  b.flat(bank,-3.6,0xb7c79a,45,bf,2.5);for(const i of [0,1,2,3])b.wall(bank[i],bank[i+1],-8,-3.55,0xb6b2a6,53,length(bank[i],bank[i+1])/2,2.2)
  // Blue walkway cloths for bare feet, as laid across the slabs.
  if(near)for(const [p,q,w] of [[[1540.5,-3124.7],[1541.4,-3110.4],1.5],[[1535,-3130.5],[1518.6,-3126.6],1.3],[[1546,-3129.6],[1556.6,-3126.2],1.3],[[1541.2,-3113.6],[1579.6,-3112.4],1.5]]){
    const L=length(p,q),x=-(q[1]-p[1])/L*w/2,z=(q[0]-p[0])/L*w/2;b.flat([[p[0]+x,p[1]+z],[q[0]+x,q[1]+z],[q[0]-x,q[1]-z],[p[0]-x,p[1]-z]],.03,0x3a568c,50,[0,1,2,0,2,3],2)
  }
  mainTemple(b,near);sarasvati(b,near);cottage(b,near);ganeshShrine(b,near);krishna(b,near);shiva(b,near);pillar(b,near)
  wedding(b,Object.assign(mF,{a:-.12}),7.2,5.2,near)
  // Stairs, landings, their side walls.
  const c=leveled(b0,0,FLAT)
  for(const s of [...stairs,north])s.draw(c,near,133.4)
  for(const l of landings){edges(l.poly,(p,q)=>c.wall(p,q,133.4,l.h,stone,53,length(p,q)/2,2));c.flat(l.poly,l.h,slate,54,l.poly.slice(2).flatMap((_,k)=>[0,k+1,k+2]),2)}
  stairs.forEach((s,i)=>{for(const v of [-s.rail,s.rail]){
    const p=s.at(-.1,v),q=s.at(s.L+.1,v)
    c.beam(p,q,H[i*2]+.95,H[i*2+1]+.95,.32,0xd9d6cd,54);c.wall(p,q,H[i*2]-1.6,H[i*2]+.8,0xc4c0b4,53,s.L/2,1.2,p,q);c.quad([[p,H[i*2]-.9],[q,H[i*2+1]-.9],[q,H[i*2+1]+.7],[p,H[i*2]+.7]],0xc4c0b4,53,s.L/2,.8)
    if(near)for(const e of [p,q])c.box(...e,.46,.46,e===p?H[i*2]-.3:H[i*2+1]-.3,1.45,0xbdb9ae,s.a,53,54,.92)
  }})
  gate(b,near)
  // Trees sit in round stone benches with a lime ring.
  for(const [x,z,r] of pads){b.drum(x,z,0,r,.48,0xb9b7ae,53,r*.97,near?18:6);b.drum(x,z,.48,r-.28,.02,0x7d6a50,46,r-.28,near?14:6);if(near)b.drum(x,z,.36,r*.978,.1,lime,51,r*.975,18)}
  // Hanuman, red with vermilion; Vishnu under his own small roof.
  for(const [x,z,a,who] of [[1513.6,-3143.4,0,'hanuman'],[1530.4,-3109.2,-.6,'vishnu']]){
    const F=Object.assign(frame([x,z],a),{a})
    b.box(x,z,2,1.8,0,.35,stone,a,53,54);for(const s of [-1,1])b.box(...F(s*.72,.5),.17,.17,.35,1.75,who==='vishnu'?0xb9bab4:timber,a,who==='vishnu'?53:27)
    b.box(...F(0,-.55),1.7,.3,.35,1.8,who==='vishnu'?0xaeb0ab:brick,a,who==='vishnu'?53:59);b.box(x,z,2.3,2,2.1,.8,who==='vishnu'?0xd9dcdc:0xe3b3a4,a,who==='vishnu'?35:58,58,.12)
    if(who==='vishnu'){if(near){
      // Standing in black stone with four arms, crown and a halo, a garland over the shoulders.
      const dark=0x5b5854,o=(u,v,h,rx,ry,rz,c=dark,n=near?9:5)=>b.blob(...F(u,v),h,rx,ry,rz,c,c===dark?53:56,n,a)
      b.box(...F(0,-.12),.8,.5,.35,.22,stone,a,53);b.lathe(...F(0,-.1),[[.16,.57],[.19,.95],[.13,1.2],[.18,1.42],[.06,1.52]],dark,53,near?12:6,.6);o(0,-.08,1.62,.095,.12,.1)
      {b.lathe(...F(0,-.1),[[.11,1.7],[.12,1.8],[.07,1.92],[0,2]],brass,56,9,.4);o(0,-.3,1.62,.24,.26,.03,brass,12)
        for(const s of [-1,1]){limb(b,F(s*.17,-.08),1.4,F(s*.3,.02),1.12,.05,.04,dark,53);limb(b,F(s*.3,.02),1.12,F(s*.26,.12),.95,.04,.04,dark,53);limb(b,F(s*.17,-.12),1.42,F(s*.36,-.12),1.6,.05,.035,dark,53);o(s*.37,-.1,1.7,.07,.07,.03,brass)}
        for(let i=0;i<11;i++){const t=(i/10-.5)*2;o(t*.17,.06+.03*(1-t*t),1.42-.42*(1-t*t),.035,.035,.035,i%2?0xf08a1c:0xf4c22e,5)}}
    }}
    else{b.blob(...F(0,-.15),.95,.34,.5,.24,0xc8391f,50,10,a);b.blob(...F(0,-.05),1.55,.22,.22,.18,0xd9531c,50,9,a);if(near)for(const s of [-1,1])limb(b,F(s*.28,-.1),1.25,F(s*.42,.12),s<0?1.75:.95,.08,.06,0xc8391f)}
    finial(b,[x,z],2.88,.4,near)
  }
  // View terrace, its bench and board; the lift tower from the ring road.
  b.box(...deck.c,deck.w,deck.d,0,deck.h,stone,deck.a,53,54);b.box(...deckF(0,deck.d/2+.2),deck.w,.45,0,.25,stone,deck.a,53,54)
  rail({__proto__:b,vert:(p,y,...r)=>b.vert(p,y+deck.h,...r)},deckF(-4.4,-1.75),deckF(4.4,-1.75),near)
  const lift=[1571.6,-3137.3]
  b.box(...lift,1.9,1.9,-5,8,0xc9cdcf,.758,64,49);b.box(...lift,2.2,2.2,3,.25,0x3f5a6a,.758,49,49);for(const p of rect(lift,1.95,1.95,.758))b.box(...p,.16,.16,-5,8,0x8a969c,.758,49)
  if(!near)return
  for(const u of [-3,0,3]){for(const s of [-1,1])b.box(...deckF(u+s*.6,.9),.12,.4,deck.h,.42,0x8a8780,deck.a,53);b.box(...deckF(u,.9),1.7,.44,deck.h+.42,.07,0xa67a58,deck.a,30)}
  b.box(...deckF(-4.1,1.3),.07,.07,.4,2.3,iron,deck.a,56);b.box(...deckF(-3.5,1.32),1.7,.05,2.2,.5,0x1f5a48,deck.a,50);letters(b,'view',(x,y)=>[deckF(-3.5+x,1.36),2.32+y],.3,0xf6f0dc)
  letters(b,'lift',(x,y)=>[frame(lift,.758+Math.PI)(-x,-1.14),2.5+y],.3,0xf6f0dc)
  // Feeding place of the pigeons: a round pan, a sack of maize and the board.
  b.drum(1552,-3120.6,.02,1.25,.05,0xb9b7ae,54,1.2,18);b.drum(1552,-3120.6,.07,1.05,.012,0xd9b04a,55,1,16);b.box(1554.1,-3120.6,.06,.06,0,1.5,iron,0,56);b.box(1554.1,-3120.6,1.9,.05,1.2,.42,0x23588f,0,50);letters(b,'pigeons',(x,y)=>[[1554.1+x,-3120.56],1.33+y],.17,0xfdfdf5)
}
// What people sell, light and lay down: built only for whoever is on the hill.
function offerings(b0,near){
  if(!near)return
  const b=leveled(b0,TOP,FLAT)
  for(const [x,z,k,t] of [[1534.2,-3121.5,1,1],[1546.8,-3121.6,1,1],[1532.4,-3125.8,1,1],[1549,-3126.4,.9,1],[1548.6,-3134.6,.9,0],[1523.6,-3131.8,1,1],[1537.4,-3108.8,.85,1]])votive(b,x,z,k,t)
  // Brass lanterns with butter lamps hang all round the gallery.
  for(let k=0;k<4;k++){const G=frame(at,k*tau/4);for(const u of [-3.4,0,3.4]){const q=G(u,4.3);b.beam(q,q,2.62,3.05,.02,iron,56);b.lathe(...q,[[.1,2.32],[.12,2.36],[.04,2.4]],brass,56,8);b.blob(...q,2.47,.075,.12,.075,0xffb45e,89,7);b.lathe(...q,[[.12,2.6],[.05,2.7]],brass,56,8)}}
  // Low lamps on stone posts light the court: warm, a step in from the rail.
  for(const [x,z] of [[1533,-3118],[1549,-3117.4],[1530.6,-3133.4],[1551.6,-3131],[1541.6,-3139.6],[1564,-3121.6],[1524.4,-3123.4],[1572,-3128],[1562.6,-3112.8],[1519.6,-3136.4]]){
    b.box(x,z,.3,.3,0,.72,stone,0,53,54);b.box(x,z,.36,.36,.72,.07,0xd9d6cd,0,54);b.blob(x,z,.93,.11,.14,.11,0xffb45e,89,7);b.lathe(x,z,[[.16,1.08],[.05,1.2]],brass,56,8)
  }
  // Sellers of offerings, on the court and up the stair.
  const F0=Object.assign((u,v)=>[u,v],{a:0})
  const place=(x,z,a,kind,t,roof)=>stall(b,Object.assign(frame([x,z],a),{a}),0,0,0,kind,t,roof)
  place(1569.8,-3108.2,Math.PI*.9,'puja',2,'sheet');place(1573.2,-3111.2-3.1,Math.PI*.95,'flower',1,'umbrella');place(1527.2,-3138.2,.1,'puja',0,'sheet');place(1516.4,-3137.4,.1,'beads',3,'sheet')
  const low3=(i,v,kind,t,roof)=>{const l=landings[i],d=leveled(b0,l.h,FLAT),a=l.a+(v<0?0:Math.PI);stall(d,Object.assign(frame(frame(l.c,l.a)(0,v),a),{a}),0,0,0,kind,t,roof)}
  low3(0,3.7,'flower',2,'umbrella');low3(1,3.3,'powder',1,'umbrella')
}
const box=(p,w,d,a=0)=>rect(p,w,d,a),rails=[]
edges(terrace,(p,q,i)=>{if(i===4||i===12)return;const L=length(p,q),a=Math.atan2(q[1]-p[1],q[0]-p[0]);if(i===11)return;rails.push(rect([(p[0]+q[0])/2,(p[1]+q[1])/2],L-.2,.16,a))})
// The edge at the head of the stair stays open between the gate's piers.
{const [p,q]=[terrace[12],terrace[13]],a=Math.atan2(q[1]-p[1],q[0]-p[0]);for(const [s,t] of [[0,.36],[.98,1]]){const A=[p[0]+(q[0]-p[0])*s,p[1]+(q[1]-p[1])*s],B=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];if(length(A,B)>.4)rails.push(rect([(A[0]+B[0])/2,(A[1]+B[1])/2],length(A,B),.16,a))}}
const columns=[];for(let k=0;k<4;k++)for(let i=0;i<5;i++)columns.push(rect(frame(at,k*tau/4)(-4.86+i*9.72/5,4.86),.42,.42))
export const bind=site('Bindhyabasini','विन्ध्यवासिनी',[1543,-3114],66,[1592.6,-3077.6,'Pilgrims’ stair'],draw,{
  far:900,floor,
  stops:[[1592.6,-3077.6,'Pilgrims’ stair'],[1541.2,-3116,'Temple court'],[1521.6,-3150.6,'North stair']],
  ids:[1313411438,1313411441,1313411442,1313411443,1313411444,1313411445],
  solids:[bank,...[-1,1].map(s=>rect(arch(s*2.75,0),.95,.95,arch.a)),ring(at,2.75,8,tau/16),rings2.krishna,rings2.shiva,...columns,...rails,
    rect([1554.55,-3139.75],3,3,-.51),[[1558.2,-3138.6],[1556.1,-3134.9],[1565.9,-3129.8],[1567.9,-3133.6]],
    rect(gF(0,-.3),2.8,2.6,.31),ring(garden,4.4,12),...pads.map(([x,z,r])=>ring([x,z],r,8)),
    box([1513.6,-3143.4],2,1.8),box([1530.4,-3109.2],2,1.8,-.6),box([1541.4,-3108.2],1.5,1.5),box([1571.6,-3137.3],2,2,.758),
    ...[-1,1].map(s=>rect(frame(S[5],stairs[2].a-Math.PI/2)(s*2.55,-.6),.9,.9,stairs[2].a)),
    ...[[1534.2,-3121.5],[1546.8,-3121.6],[1532.4,-3125.8],[1549,-3126.4],[1548.6,-3134.6],[1523.6,-3131.8],[1537.4,-3108.8]].map(p=>box(p,1.1,.8)),
    ...stairs.flatMap(s=>[-s.rail,s.rail].map(v=>rect(s.at(s.L/2,v),s.L,.34,s.a)))],
  noStreetProps:(x,z,r)=>x>1486&&x<1600&&z>-3152&&z<-3076&&(inside(terrace,x,z)||Math.hypot(x-1588,z+3094)<18),
  trees:[...pads.map(([x,z],i)=>[x,z,['pipal','camphor','pipal','bottlebrush','jacaranda','bottlebrush','camphor'][i],[.95,.95,1.05,1.25,.9,1.1,1][i],over(x,z,TOP+.5,FLAT)]),
    ...ring(garden,3.35,14).map(([x,z],i)=>[x,z,'shrub',.95+.12*(i%3),over(x,z,TOP+.35,FLAT)]),
    ...[[1514,-3096.6],[1522,-3093],[1530,-3090],[1538,-3090.6],[1546,-3090.8],[1554,-3091],[1562,-3091.2],[1559,-3089.6]].map(([x,z],i)=>[x,z,['bottlebrush','shrub','jacaranda','shrub','bottlebrush','shrub','silkoak','shrub'][i],[.9,1.4,.75,1.5,.95,1.4,.6,1.5][i],over(x,z,TOP-3.6,FLAT)])],
  visitors:[...[[1539.4,-3123.9,3.1,'offer'],[1541.6,-3123.6,3.2,'offer'],[1540.4,-3122.2,3.1,'listen'],[1542.6,-3121,3.3,'talk'],[1555.6,-3123.4,2.4,'offer'],[1551.2,-3122.6,.4,'photo'],[1575.2,-3127.6,.75,'photo'],[1578.4,-3124.9,.75,'photo'],[1564.6,-3106.6,.5,'talk'],[1565.9,-3107.2,-2.4,'talk'],[1571.4,-3106.4,2.9,'listen'],[1511.2,-3118.4,-2,'offer'],[1541.4,-3110,0,'photo'],[1526.2,-3121.8,1,'phone'],[1569.6,-3109.6,.2,'call'],[1527.4,-3139.4,3.2,'call'],[1530.2,-3126.8,1.4,'talk'],[1531.6,-3127.4,-1.7,'talk'],[1583,-3114.4,.3,'photo']].map(([x,z,yaw,type])=>({x,z,yaw,type}))]
})
// The way in from the ring road: a painted arch, a paved walk, a forecourt at the stair's foot.
const walk=[[1589.2,-3035.6],[1590.4,-3044],[1591.4,-3053],[1592.2,-3062],[1592.6,-3068.5]]
function approach(b,near){
  const court=[[1585.5,-3070],[1589.8,-3068],[1595.4,-3068],[1601.6,-3071.6],[1602.4,-3077.4],[1596.4,-3081],[1589.7,-3080],[1587.2,-3086.8],[1587,-3078]]
  b.flat(court,.075,0xc4c1b8,54,ShapeUtils.triangulateShape(court.map(p=>new Vector2(...p)),[]).flat(),2)
  for(let i=1;i<walk.length;i++){const [p,q]=[walk[i-1],walk[i]];b.flat([[p[0]-2.3,p[1]],[q[0]-2.3,q[1]],[q[0]+2.3,q[1]],[p[0]+2.3,p[1]]],.075,0xc4c1b8,54,[0,1,2,0,2,3],2);if(near)for(const s of [-2.4,2.4])b.beam([p[0]+s,p[1]],[q[0]+s,q[1]],.06,.06,.2,0xb58a78,59)}
  for(const s of [-1,1]){
    b.box(...arch(s*2.75,0),.95,.95,-.4,.95,stone,arch.a,53,54);b.box(...arch(s*2.75,0),.7,.7,.55,3.45,brick,arch.a,59,51)
    b.box(...arch(s*2.75,0),.95,.95,3.95,.16,0xd59a44,arch.a,28);b.box(...arch(s*2.75,0),1.5,1.5,4.9,.55,0xe3b3a4,arch.a,58,58,.3);b.lathe(...arch(s*2.75,0),[[.12,5.4],[.17,5.55],[.05,5.75],[0,6.05]],brass,56,near?9:5,.4)
  }
  b.box(...arch(0,0),6.6,.6,4.1,.85,0x7d241d,arch.a,50);b.box(...arch(0,0),7.3,1.5,4.95,.5,0xe3b3a4,arch.a,58,58,.7)
  b.box(...arch(0,0),1.9,1.1,5.4,.5,brick,arch.a,59);b.box(...arch(0,0),2.7,1.9,5.9,.7,0xe3b3a4,arch.a,58,58,.15);finial(b,arch(0,0),6.55,.5,near)
  if(!near)return
  for(const d of [1,-1]){letters(b,d>0?'bind':'welcome',(x,y)=>[arch(x*d,d*.31),4.33+y],.5,0xf8e3a6);for(const y of [4.14,4.83])b.box(...arch(0,d*.3),6.6,.05,y,.05,brass,arch.a,56);festoon(b,t=>arch(-2.4+4.8*t,d*.33),4.06,1,.7,d>0?0xf08a1c:0xf4c22e,.12)}
  for(const s of [-1,1]){statue(b,s<0?'singha':'singhini',arch(s*2.75,.75),.02,arch.a,.8,0xb5b0a4,53,2);b.wall(arch(s*2.75-.22,.36),arch(s*2.75+.22,.36),1.5,3.2,0x9a6a50,27,1,2)}
  for(const [x,z] of [[1587.5,-3049],[1595.4,-3058],[1586.9,-3067.5],[1600.6,-3078]]){b.lathe(x,z,[[.13,.05],[.1,.35],[.045,.45],[.04,3.1],[.09,3.16]],iron,56,7,.6);b.blob(x,z,3.36,.18,.2,.18,0xfff0d0,89,8)}
}
bind.sections=[bind,{name:bind.name,part:'approach',at:[1592,-3058],radius:30,far:420,draw:approach},{name:bind.name,part:'offerings',at:[1553,-3115],radius:50,near:18,far:0,decor:true,draw:offerings}]
