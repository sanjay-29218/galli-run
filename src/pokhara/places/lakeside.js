// The promenade of Lakeside, one compact place after another along the mapped foot path.
// Path, lanes and houses stay where the map has them. Everything here stands on the open
// ground between the houses and the water: terraces, trees, carts, nets, animals, lamps.
import {frame,craft,pi,signs,tau,hash,dim,rod,text,board,boat,mooring,reeds,hyacinth,buffalo,lampPost,bench,parasol,table,bulbs,chautari,chautariFloor,cart,stool,net,netHeap,catchOf,garland,offering,lampRow,petals,slack,kayak,layers,someone,lamplight,iron,bamboo,clothes} from './lakeside-kit.js'
import {gilt} from './lakeside-temple.js'
import {site,rect,inside} from './site.js'
const path=[[-1293.3,-309.4],[-1290.1,-273.3],[-1288.6,-251.9],[-1281.5,-233.7],[-1272.3,-202.5],[-1263.8,-148.8],[-1261.4,-128.2],[-1255,-75],[-1252.2,-57.7],[-1250.6,-41.1],[-1249.1,-24.4],[-1249.5,-1.9],[-1251.6,8.2],[-1254.4,17.5],[-1260.7,31.6],[-1263.3,38.9],[-1265.5,46.3],[-1266.2,52],[-1267.4,88.2],[-1267.7,111.2],[-1270.4,148.6],[-1268.6,181.7]]
const shore=[[-1321.8,-338.7],[-1318.8,-306.9],[-1314.8,-299.7],[-1311.8,-292.2],[-1303.6,-254.7],[-1295.7,-224.6],[-1285.2,-168.8],[-1280.2,-124.8],[-1273.9,-99.7],[-1272.7,-85],[-1274.5,-65.5],[-1274.8,-52.8],[-1272.3,-38.4],[-1267.9,-25],[-1261.8,-14],[-1260,-8.1],[-1259.5,-2.6],[-1259.5,2.2],[-1260.7,8.4],[-1264.5,16.9],[-1275.5,48],[-1278.7,159]]
// Both lines run steadily south, so each has one x for every z.
const along=line=>z=>{let i=1;while(i<line.length-1&&line[i][1]<z)i++;const [p,q]=[line[i-1],line[i]],t=Math.max(0,Math.min(1,(z-p[1])/(q[1]-p[1])));return p[0]+(q[0]-p[0])*t}
export const walkAt=along(path),shoreAt=along(shore)
const W=pi/2,E=-pi/2,lakeward=(d,z)=>[walkAt(z)-d,z]
const lane=(z0,z1,line)=>{const at=along(line);return [[at(z0),z0],...line.filter(([,z])=>z>z0&&z<z1),[at(z1),z1]]}

// Veranda of bamboo and thatch in front of a café: counter, bottles, hanging lanterns, name.
function pergola(b,f,w,d,near,{sign,sub,back=0x7a3f35,ink=0xf6e6bc,i=0}={}){
  const {box,panel}=craft(b,f),n=Math.max(2,Math.round(w/3.1)),hi=3.15,lo=2.55
  box(0,d/2,w,d,.02,.07,0xb49a78,50)
  const at=(u,t)=>[f(u*w/2*1.02,-.05+t*(d+.5)),hi+(lo-hi)*t+.03*Math.sin(u*9+t*4)],m=near?Math.round(w/.8):1
  for(let k=0;k<m;k++){const u=2*k/m-1,v=u+2/m;b.quad([at(u,1),at(v,1),at(v,0),at(u,0)],near?dim(0xb29767,.84+.3*hash(k+i)):0xa88d60,63,.6,1.6);if(near){const h=.16+.1*hash(k*3);b.quad([[at(u,1)[0],at(u,1)[1]-h],[at(v,1)[0],at(v,1)[1]-h*.8],at(v,1),at(u,1)],dim(0x9c8154,.85+.25*hash(k)),63,.6,.2)}}
  if(!near){for(const s of signs)box(s*w*.47,d-.15,.12,.12,0,2.6,bamboo,50);box(0,.35,w*.5,.1,1,1.1,0xffc886,89);box(0,d+.5,w*.3,.05,2.3,.5,back,50);return}
  for(let k=0;k<=n;k++){const u=w*(k/n-.5)*.97;rod(b,f(u,d-.15),0,f(u,d-.15),2.62,.055,bamboo,50,.05,6);rod(b,f(u,.12),0,f(u,.12),3.1,.055,bamboo,50,.05,5);rod(b,f(u,-.05),3.08,f(u,d+.4),2.54,.04,0xa98a55,50,.04,5)}
  rod(b,f(-w/2,d-.15),2.6,f(w/2,d-.15),2.6,.05,bamboo,50,.05,6)
  // Counter with a lit wall of bottles behind it.
  const c=-w*.22,l=Math.min(4.4,w*.4);box(c,1.05,l,.55,.09,1,0x6f4c36,50);box(c,1.05,l+.14,.7,1.09,.06,0xc09a6a,50);for(let k=0;k<Math.round(l/.3);k++)panel(c-l/2+.15+.3*k,1.335,.24,.16,.86,dim([0x8d6244,0x7f5a42,0x9b7350][k%3],1),50)
  panel(c,.08,l,1.05,1.35,0x3a2a22);for(const h of [1.25,1.72,2.16]){box(c,.18,l,.24,h,.03,0xb08a5c,50);panel(c,.1,l-.1,h+.04,.05,0xffc073,89)}
  for(let k=0;k<Math.round(l*5);k++){const h=k%2?1.28:1.75,x=c-l/2+.12+k*.2;if(x<c+l/2)b.lathe(...f(x,.2),[[.038,h],[.038,h+.17],[.014,h+.22],[.014,h+.29]],[0x5d7d3f,0x9a5a28,0xd9cfae,0x6a2f2a,0x3f6a7a][k%5],50,6)}
  for(let k=0;k<4;k++)stool(b,f,c-l/2+.5+k*(l-1)/3,1.85,.09,[0xa8443a,0x3f6f7a][k%2])
  // Lanterns of paper and cane.
  for(let k=0;k<Math.round(w/1.9);k++){const p=f(-w/2+1+k*1.9,d*.62),h=2.12+.14*Math.sin(k*2.1);rod(b,p,h+.13,p,2.72,.006,0x2d2c2b,50,.006,3);b.blob(...p,h,.13,.15,.13,[0xffd48a,0xffb469,0xffe2ae][k%3],89,8)}
  if(sign)board(b,f,sign,w*.17,d+.55,2.42,Math.min(3.6,w*.38),back,ink,{sub,lit:true})
}
// Low stage under a cloth, everything ready for the evening.
function stage(b,f){
  const {box,panel}=craft(b,f),y=.3
  box(0,0,4.6,2.6,0,y,0x5a4636,50);for(let k=0;k<15;k++)b.flat([f(-2.3+k*.307,-1.3),f(-2.01+k*.307,-1.3),f(-2.01+k*.307,1.3),f(-2.3+k*.307,1.3)],y+.006,dim(0x8f7356,.88+.2*hash(k)),50)
  for(const s of signs)rod(b,f(s*2.25,-1.25),0,f(s*2.25,-1.25),3,.05,bamboo,50,.045,6)
  for(let k=0;k<9;k++){const g=j=>[f(-2.2+j*.49,-1.22+.05*Math.sin(j*2.6)),0];b.quad([[g(k)[0],y],[g(k+1)[0],y],[g(k+1)[0],2.95],[g(k)[0],2.95]],k%2?0x6f2530:0x812c36,50,.5,2)}
  text(b,f,'LIVE MUSIC',0,-1.12,2.45,3,0xffd27a,89)
  bulbs(b,f(-2.25,-1.2),3,f(2.25,-1.2),3,12,.14)
  for(const s of signs){box(s*2.05,.75,.44,.4,y+.35,1.05,0x242526,50);b.blob(...f(s*2.05,.955),y+.65,.16,.16,.02,0x3f4244,50,10);b.blob(...f(s*2.05,.955),y+1.13,.09,.09,.02,0x55585a,50,8);for(const t of signs)rod(b,f(s*2.05+t*.2,.95),y,f(s*2.05,.75),y+.4,.015,iron,56,.015,4)}
  for(const [u,v] of [[-.7,.7],[.75,.6]]){rod(b,f(u,v),y,f(u,v),y+1.4,.012,iron,56,.012,5);rod(b,f(u,v),y+1.4,f(u,v+.25),y+1.5,.01,iron,56,.01,4);b.blob(...f(u,v+.28),y+1.51,.03,.03,.045,0x2a2b2c,56,6);for(let k=0;k<3;k++)b.beam(f(u,v),f(u+.24*Math.cos(k*2.1),v+.24*Math.sin(k*2.1)),y+.05,y+.01,.018,iron,56)}
  const drum=(u,v,h,r,t,c)=>{b.drum(...f(u,v),y+h,r,t,c,50,r,12);b.drum(...f(u,v),y+h+t,r*.96,.012,0xe9e4d6,50,r*.96,12)}
  drum(0,-.62,.02,.3,.42,0xa8322c);drum(-.35,-.45,.44,.15,.2,0xa8322c);drum(.35,-.45,.42,.17,.22,0xa8322c);drum(-.62,-.7,.34,.17,.13,0xc9ccca);for(const u of [-.85,.82]){rod(b,f(u,-.75),y,f(u,-.75),y+1.05,.012,0xb9bcbc,56,.01,4);b.lathe(...f(u,-.75),[[.22,y+1.04],[.05,y+1.07],[0,y+1.09]],gilt,56,12)}
  // Guitar on its stand, amplifier, a stool.
  b.blob(...f(-1.35,-.1),y+.36,.17,.19,.05,0xc07a35,50,9,f.a);b.blob(...f(-1.35,-.12),y+.6,.13,.14,.045,0xc07a35,50,9,f.a);b.blob(...f(-1.35,-.05),y+.5,.045,.045,.02,0x2a2019,50,7);rod(b,f(-1.35,-.09),y+.7,f(-1.35,-.2),y+1.25,.02,0x5a3a28,50,.018,4)
  box(1.4,-.55,.6,.34,y,.5,0x2b2c2e,50);panel(1.4,-.375,.52,y+.06,.34,0x6d655a);stool(b,f,-.65,.15,y,0x8a5a34)
}
// Boulders and flat stones the water has washed bare.
function stones(b,z0,z1,n,seed){for(let i=0;i<n;i++){const z=z0+(z1-z0)*hash(seed+i),x=shoreAt(z)+(hash(seed+i*3)-.45)*1.4,r=.16+.34*hash(seed+i*7)**2;b.blob(x,z,.02,r*1.3,r*.62,r,dim(0x9a9488,.8+.35*hash(i*5+seed)),53,7,hash(i)*3,.5)}}
// Boxes of flowers in burnt clay; the plants themselves come from the plant list.
const pot=(b,x,z,y=0)=>b.lathe(x,z,[[.17,y],[.25,y+.3],[.28,y+.32],[.28,y+.38],[.23,y+.38],[.21,y+.33],[0,y+.33]],0xb0684a,50,10,.4)

function strand(name,ne,at,radius,stop,o){
  const [z0,z1]=o.z,cafes=o.cafes??[],decks=o.terraces??[],figs=o.figs??[],carts=(o.carts??[]).map(([z,kind,d=3,a=E])=>[lakeward(d,z),a,kind])
  const lamps=o.lamps.map(z=>[lakeward(2.1,z),0]),benches=(o.benches??[]).map(([z,d=2.6])=>[lakeward(d,z),W]),herd=o.herd??[],nets=o.nets??[],stages=o.stages??[],pots=o.pots??[]
  const seats=[],P=[];for(const [k,[x,z,a,list]] of decks.entries()){const f=frame(x,z,a);for(const [i,[u,v,open=true]] of list.entries()){P.push([f,u,v,i+k*5,open]);if((i*7+k)%3!==1)seats.push(someone(f,u,v+.74,'talk',{turn:pi,seat:.44,level:.085,night:true}),someone(f,u,v-.74,i%2?'listen':'tea',{seat:.44,level:.085,night:i%2===0}))}}
  const slabs=[...stages.map(([x,z,a])=>[rect([x,z],4.6,2.6,a),.3]),...decks.map(([x,z,a,,w,d])=>[rect([x,z],w,d,a),.085]),...cafes.map(([x,z,a,w,d])=>[rect(frame(x,z,a)(0,d/2),w,d,a),.09])]
  const kerbs=[-1,1].map(s=>lane(z0,z1,path).map(([x,z])=>[x+s*1.62,z])),verge=[-1,1].map(s=>[.96,1.55].map(d=>lane(z0,z1,path).map(([x,z])=>[x+s*d,z])))
  function* draw(b,near){
    for(const k of kerbs)for(let i=1;i<k.length;i++)b.beam(k[i-1],k[i],.05,.05,near?.2:.24,0xc4bcae,54)
    // A course of darker setts on either side of the mapped slabs.
    for(const [p,q] of verge)for(let i=1;i<p.length;i++){const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);b.quad([[p[i-1],.055],[p[i],.055],[q[i],.055],[q[i-1],.055]],0xa39b90,53,l/1.6,.4)}
    if(near)stones(b,z0,z1,Math.round((z1-z0)*.55),z0)
    for(const [x,z,a,,w,d,c=0xbfb29c,id=54,u=0,v=0] of decks){const f=frame(x,z,a),q=[f(u-w/2,v-d/2),f(u+w/2,v-d/2),f(u+w/2,v+d/2),f(u-w/2,v+d/2)];b.flat(q,.085,c,id,[0,1,2,0,2,3],2);q.forEach((p,i)=>b.wall(p,q[(i+1)%4],-.05,.085,0xa79f92,53,3,.1))}
    for(const [[x,z]] of benches)b.flat(rect([x-.05,z],1.3,2.4),.07,0xc4bcae,54,[0,1,2,0,2,3],2)
    figs.forEach((c,i)=>chautari(b,c,near,i*3+7))
    if(near)yield
    for(const [i,[x,z,a,w,d,opt]] of cafes.entries()){pergola(b,frame(x,z,a),w,d,near,{...opt,i});if(near)yield}
    if(near)for(const [x,z] of pots)pot(b,x,z,.07)
    o.more?.(b,near)
  }
  const p=site(name,ne,at,radius,[walkAt(stop[1]),stop[1],stop[2]],b=>b,{
    flood:[0,0],
    floor:(x,z)=>{for(const c of figs){const y=chautariFloor(x,z,c);if(y!=null)return y}for(const [q,h] of slabs)if(inside(q,x,z))return h;return null},
    solids:[...lamps.map(([q])=>rect(q,.3,.3)),...carts.map(([q,a])=>rect(q,1.7,.9,a)),...benches.map(([q,a])=>rect(frame(...q,a)(0,-.24),1.7,.1,a)),...P.map(([f,u,v])=>rect(f(u,v),.82,.82,f.a)),
      ...cafes.map(([x,z,a,w])=>rect(frame(x,z,a)(-w*.22,1.05),Math.min(4.4,w*.4)+.1,.7,a)),...stages.flatMap(([x,z,a])=>{const f=frame(x,z,a);return [rect(f(0,-.95),4.5,.9,a),rect(f(2.05,.75),.5,.5,a),rect(f(-2.05,.75),.5,.5,a)]}),...herd.filter(h=>h[3]<2).map(([x,z,a])=>rect([x,z],1.1,3,a)),...nets.map(([x,z,a])=>rect([x,z],3,.4,a)),...pots.map(q=>rect(q,.5,.5)),...(o.solids??[])],
    trees:[...(o.trees??[]).map(([z,d,kind,k])=>[...lakeward(d,z),kind,k]),...figs.map(([x,z,r=2.7,kind='pipal',k=1.35])=>[x,z,kind,k,.68]),...pots.map(([x,z],i)=>[x,z,['marigold','rose','marigold'][i%3],.75,.4])],
    visitors:[...seats,...carts.flatMap(([q,a,kind],i)=>{const f=frame(...q,a);return [someone(f,.2,-1.05,'sort',{night:true}),someone(f,-.5,1.25,'call',{turn:pi,night:true}),someone(f,.45,1.45,'phone',{turn:pi*.85,night:i%2===0})]}),
      ...benches.flatMap(([q,a],i)=>{const f=frame(...q,a);return [someone(f,-.4,.02,['phone','talk','read'][i%3],{seat:.44,night:i%2===0}),...(i%3===1?[someone(f,.42,.02,'listen',{seat:.44,night:true})]:[])]}),
      ...nets.map(([x,z,a])=>someone(frame(x,z,a),-.3,.95,'sort',{turn:pi})),...figs.flatMap(([x,z,r=2.7],i)=>{const f=frame(x,z,W+.4*i);return [someone(f,0,r*.8,'talk',{seat:.36,level:.34,night:true}),someone(f,1,r*.72,'listen',{seat:.36,level:.34})]}),...(o.people??[])]
  })
  p.draw=(b,near)=>{for(const _ of draw(b,near)){}};p.draw.steps=(b,near)=>draw(b,near)
  const middle=[(walkAt((z0+z1)/2)+shoreAt((z0+z1)/2))/2,(z0+z1)/2],half=(z1-z0)/2+8
  const spans=lamps.slice(1).map(([q],i)=>[lamps[i][0],q])
  const groups=[
    // Tables, umbrellas, the band's corner.
    [middle,half,46,function*(b){
      for(const [k,[f,u,v,i,open]] of P.entries()){table(b,f,u,v,.085,3+i%2,i);if(open!==null)parasol(b,f,u,v,.085,1.45,i,open);if(k%3===2)yield}
      for(const s of stages){stage(b,frame(...s));yield}
    },function*(b){for(const [f,u,v,i,open] of P){if(!open)continue;const q=f(u,v),c=[0xc4493a,0xe3dccb,0x3f7f8a,0xe0a53a,0x4f7a4c][i%5];b.lathe(...q,[[1.4,1.95],[0,2.5]],c,50,6);b.beam(q,[q[0]+.01,q[1]],0,2,.05,0xa98a5e,50)}}],
    // Carts, benches, fishermen's things, animals.
    [middle,half,42,function*(b){
      for(const [i,[q,a,kind]] of carts.entries()){const f=frame(...q,a);cart(b,f,kind,i+kind);stool(b,f,1.2,-.35,.02,clothes[i%8]);yield}
      for(const [q,a] of benches)bench(b,frame(...q,a),0,0,.07);yield
      for(const [i,[x,z,a]] of nets.entries()){const f=frame(x,z,a);net(b,f,0,0,0,2.8,1.75,i+z0);netHeap(b,f,2,.5,0,i);if(i%2===0)catchOf(b,f,-1.7,.8,.02);yield}
      for(const [i,[x,z,a,pose]] of herd.entries()){buffalo(b,x,z,a,0,pose,i+3);if(pose<2){rod(b,[x+1.6*Math.sin(-a),z+1.9*Math.cos(a)],0,[x+1.6*Math.sin(-a),z+1.9*Math.cos(a)],.35,.03,0x8a6a48,50,.03,5)}yield}
      if(o.close)yield* o.close(b)
    }],
    // Reeds and floating weed between the open places.
    [middle,half+4,38,function*(b){for(const [i,[z,r]] of (o.reeds??[]).entries()){const x=shoreAt(z);reeds(b,[x-.5*r,z],-.05,r,Math.round(15*r),i*13+z0,1.55);if(i%2===0)hyacinth(b,[x-1.7*r,z+1],.03,.8*r,Math.round(8*r),i+3);yield}}],
    // The lamps, and strings of bulbs from one to the next.
    [middle,half+2,90,function*(b){
      for(const [q,a] of lamps){lampPost(b,q,a);yield}
      for(const [q,r] of spans){const n=Math.max(1,Math.round(Math.hypot(r[0]-q[0],r[1]-q[1])/11));for(let i=0;i<n;i++){const e=t=>[q[0]+(r[0]-q[0])*t,q[1]+(r[1]-q[1])*t];bulbs(b,e(i/n),i?3.1:3.45,e((i+1)/n),i===n-1?3.45:3.1,12,.45);if(i)rod(b,e(i/n),0,e(i/n),3.15,.04,bamboo,50,.035,5)}yield}
      for(const [p,h,q,g,n,sag=.5] of o.strings??[])bulbs(b,p,h,q,g,n,sag,1.15)
    },function*(b){for(const [q,a] of lamps)lampPost(b,q,a,0,false);for(const [q,r] of spans)for(let i=1;i<4;i++)b.box(q[0]+(r[0]-q[0])*i/4,q[1]+(r[1]-q[1])*i/4,.12,.12,2.95,.12,lamplight,0,89,89)}]
  ]
  return layers(p,groups)
}

// 1. By the old shrine: the second boat counter, fishermen, buffaloes in the shallows.
const S=frame(-1290.3,-316.4,W),counter=frame(-1310.2,-300.6,-1.1)
export const lakesideShrine=strand('Lakeside Devisthan','लेकसाइड देवीस्थान',[-1300,-286],50,[-1292.4,-292,'Foot path'],{
  z:[-326,-248],lamps:[-322,-304,-286,-268,-251],benches:[[-297],[-279],[-262.5,2.9]],figs:[[-1286.9,-313,2.6,'pipal',1.5]],
  carts:[[-291,3,3.1],[-283.5,1,3.1]],nets:[[-1305.5,-268.5,.9],[-1303,-263.4,1.2]],
  herd:[[-1312.6,-279.6,1.9,2],[-1311.4,-275.4,.7,2],[-1306.8,-281.5,2.6,0],[-1303.2,-277,-.6,1],[-1301,-283.4,1.2,1]],
  trees:[[-317,9,'camphor',1.15],[-299.5,8.2,'pipal',1.1],[-287.5,10.5,'silkoak',1],[-271,6.4,'camphor',1.3],[-256.5,7.8,'jacaranda',1.1],[-308,15,'palm',1],[-264,-6,'bottlebrush',1]],
  reeds:[[-322,2.1],[-314,1.6],[-287,1.8],[-271,1.5],[-262,2],[-252,1.6]],
  solids:[rect([-1290.3,-316.4],1.5,1.5),rect(counter(0,0),2.3,1.9,counter.a)],
  people:[someone(S,0,1.15,'offer',{turn:pi,night:true}),someone(counter,.2,1.6,'call',{turn:pi}),someone(counter,1.4,2.4,'phone',{vest:true}),someone(counter,2,2.9,'talk',{turn:2,vest:true}),someone(frame(-1309.3,-284.5,1),0,0,'phone')],
  more(b,near){
    // Whitewashed shrine to the goddess with a gilt finial.
    const {box,panel}=craft(b,S);box(0,0,1.8,1.8,0,.3,0xb4aa9a,53);box(0,0,1.35,1.35,.3,1.45,0xf0ebe0,51);box(0,0,1.6,1.6,1.75,.1,0xb8433a,50);box(0,0,1.4,1.4,1.85,.7,0xeee6d8,50,.35);b.lathe(...S(0,0),[[.2,2.5],[.24,2.58],[.1,2.7],[.12,2.78],[0,3.15]],gilt,56,near?10:5);panel(0,.685,.7,.32,1.1,0x2a1d18)
    const g=craft(b,counter);g.box(0,0,2.2,1.8,0,2.2,0xc9a23a,50);g.box(0,.2,2.7,2.7,2.2,.08,0x8d9a9a,57)
    for(const [i,z] of [-309,-306.6,-304.3,-295.5,-293].entries())boat(b,[shoreAt(z)-2.4,z],W+.12*Math.sin(i*4)+(i%2?pi:0),i+40,near)
  },
  *close(b){
    const {box}=craft(b,S);b.blob(...S(0,.72),.75,.16,.24,.06,0xb8332a,50,9);b.blob(...S(0,.75),1.02,.08,.09,.05,gilt,56,7);garland(b,S,0,.74,1.62,1.1,.3,12);lampRow(b,S,0,.8,.3,1,6);for(let i=0;i<4;i++)offering(b,S,-.6+.4*i,1.05,.02,i);petals(b,...S(0,1.1),.02,.9,20,4)
    for(const s of signs){rod(b,S(s*.85,.95),0,S(s*.85,.95),1.9,.03,0xb8433a,50,.03,6)}rod(b,S(-.85,.95),1.9,S(.85,.95),1.9,.03,0xb8433a,50,.03,6);for(const u of [-.4,.4])b.lathe(...S(u,.95),[[.1,1.6],[.075,1.68],[.06,1.78],[0,1.84]],0xb08a45,56,9)
    yield
    const g=craft(b,counter);g.panel(-.2,.91,1.3,1,.75,0xffd69a,89);g.box(-.2,1.05,1.5,.3,.92,.06,0x8a6a48,50);board(b,counter,'डुङ्गा टिकट',0,1.4,2.3,2,0x2c5f7d,0xf6ecd2,{sub:'BOAT TICKETS',lit:true})
    yield
    for(const [i,z] of [-309,-306.6,-304.3,-295.5,-293].entries()){const q=[shoreAt(z)+1.6,z];mooring(b,q,-.2,.6);slack(b,q,.5,[shoreAt(z)+.45,z],.55,.05,3)}
  }
})
// 2. Terrace on the grass opposite the first cafés.
export const lakesideTerrace=strand('Lakeside Terrace','किनार क्याफे',[-1284,-206],50,[-1277,-213,'Foot path'],{
  z:[-248,-166],lamps:[-242,-224,-206,-188,-170],benches:[[-240,3],[-196],[-177.5]],
  terraces:[[-1287.8,-219.5,W-.16,[[-6.2,-1.5],[-3.2,1.2],[-.2,-1.5],[2.9,1.2],[5.8,-1.5]],16,6.4,0xb49a78,50]],
  cafes:[[-1279.4,-207.6,W-.2,5.2,2.8,{sign:'किनार क्याफे',sub:'CAFE',back:0x2c5f7d}]].map(([x,z,a,...r])=>[x-6.4,z,a,...r]),
  carts:[[-198.5,0,3.1],[-191.5,2,3.1],[-184.2,4,3.1]],nets:[[-1287.6,-176,1.35]],
  herd:[[-1291.8,-183.4,2.2,2],[-1284.4,-181,.4,1]],
  trees:[[-233.5,8.2,'camphor',1.3],[-229.5,-4.6,'bottlebrush',.9],[-201,11.5,'pipal',1.25],[-187.5,11.2,'silkoak',1.05],[-172,8,'camphor',1.2],[-243.5,10,'jacaranda',1],[-211,14.5,'palm',1.05],[-179.5,-5,'jacaranda',1.05]],
  pots:[[-1283.2,-227.4],[-1281.6,-220],[-1280,-212.3]],reeds:[[-245,1.7],[-236,1.9],[-193,1.9],[-185,1.6],[-172,2]],
  strings:[[[-1285.6,-228.4],3.1,[-1283.1,-211.6],3.1,16],[[-1291.6,-227.3],3.1,[-1289,-211.2],3.1,16],[[-1285.6,-228.4],3.1,[-1291.6,-227.3],3.1,7,.25],[[-1283.1,-211.6],3.1,[-1289,-211.2],3.1,7,.25],[[-1288.6,-228],3.1,[-1286,-211.4],3.1,16]],
  *close(b){for(const q of [[-1285.6,-228.4],[-1283.1,-211.6],[-1291.6,-227.3],[-1289,-211.2]])rod(b,q,0,q,3.2,.05,bamboo,50,.045,6);board(b,frame(-1281.2,-226.2,E+.1),'PRICE LIST',0,0,.75,.75,0x2b3230,0xe9e4d6,{legs:.7});kayak(b,[-1294.2,-206],.4,.02,0xe0a030);kayak(b,[-1293.2,-203.6],.5,.02,0x2f8a9a)}
})
// 3. The restaurants south of Bhalchoppa: long verandas, a band in the garden.
export const lakesideCafes=strand('Lakeside Cafés','छहारी बार',[-1265,-125],52,[-1261.8,-131,'Foot path'],{
  z:[-166,-86],lamps:[-161,-142.5,-124,-105.5,-88],benches:[[-155.5],[-131,2.8],[-94]],
  cafes:[[-1253.55,-138.6,W,17.6,3.3,{sign:'माछापुच्छ्रे क्याफे',sub:'OPEN',back:0x2f6a4f}],[-1243.9,-109.2,W,16.6,3.4,{sign:'छहारी बार',sub:'HAPPY HOUR',back:0x7a2f35}]],
  terraces:[[-1258.6,-138.6,W,[[-6.6,0],[-3.3,.1],[0,0],[3.3,.1],[6.6,0]],16.4,2.7],[-1251.6,-109.4,W,[[-6,-1.9],[-3,.6],[-6.2,2.4],[.2,2.6],[3.4,2.4],[.2,-1.4]],16.6,8.2],[-1270.4,-117,W,[[-4.2,0],[-1,1],[2.2,0]],10.5,4.6,0xb49a78,50]],
  stages:[[-1249.6,-103.6,W+.5]],carts:[[-150.6,1,3.1],[-100.5,0,3.1]],figs:[[-1271.6,-149.6,2.7,'pipal',1.45]],
  trees:[[-161.5,9.5,'camphor',1.2],[-135.5,9.6,'pipal',1.2],[-126.5,13.2,'palm',1],[-109.8,10.6,'camphor',1.25],[-96.5,9.4,'silkoak',1],[-89,11,'jacaranda',1.1],[-121.5,-10.5,'jacaranda',1.05],[-96,-9,'camphor',1.1]],
  pots:[[-1257.2,-146.4],[-1257.2,-130.8],[-1255.9,-117.4],[-1255.6,-101.6],[-1255.8,-106.4]],reeds:[[-163,2],[-141,1.8],[-131,1.6],[-102,1.8],[-91,1.5]],
  people:[someone(frame(-1249.6,-103.6,W+.5),-.7,.35,'call',{level:.3,night:true}),someone(frame(-1249.6,-103.6,W+.5),.78,.25,'talk',{level:.3,night:true}),someone(frame(-1246.4,-112,W),0,0,'tea',{night:true,turn:pi,level:.09})],
  strings:[[[-1247.3,-117.2],2.65,[-1255.8,-117.4],3.1,11],[[-1247.3,-112],2.65,[-1255.8,-111.8],3.1,11],[[-1247.3,-106.6],2.65,[-1255.8,-106.4],3.1,11],[[-1247.3,-101.2],2.65,[-1255.6,-101.6],3.1,11],[[-1255.8,-117.4],3.1,[-1255.6,-101.6],3.1,18],[[-1256.9,-147],2.6,[-1256.9,-130.3],2.6,20,.2],[[-1268.2,-122.2],3,[-1268.2,-111.8],3,12],[[-1272.6,-122.2],3,[-1272.6,-111.8],3,12],[[-1268.2,-122.2],3,[-1272.6,-122.2],3,5,.2],[[-1268.2,-111.8],3,[-1272.6,-111.8],3,5,.2]],
  *close(b){for(const q of [[-1255.8,-117.4],[-1255.8,-111.8],[-1255.8,-106.4],[-1255.6,-101.6],[-1268.2,-122.2],[-1268.2,-111.8],[-1272.6,-122.2],[-1272.6,-111.8]])rod(b,q,0,q,3.2,.05,bamboo,50,.045,6);yield
    board(b,frame(-1257,-119.2,W+.3),'LIVE MUSIC',0,0,.9,1.3,0x2b3230,0xffc65c,{sub:'HAPPY HOUR',legs:.85});board(b,frame(-1259.9,-149.2,W-.4),'मःमः',0,0,.8,.8,0xb33a2e,0xf6ecd2,{legs:.75})}
})
// 4. Sunset seats and the big letters everyone is photographed with.
const L=frame(-1262.6,-38.5,E-.12)
export const lakesideSunset=strand('Lakeside Sunset Point','सुनौलो साँझ',[-1261,-46],50,[-1254.6,-52,'Foot path'],{
  z:[-86,-6],lamps:[-83,-65,-47,-29,-11],benches:[[-26],[-20.5],[-13.5,2.5]],
  cafes:[[-1246.95,-75,W,20.4,3,{sign:'सुनौलो साँझ',sub:'HAPPY HOUR',back:0x9a5a22}]],
  terraces:[[-1264.4,-73.6,W,[[-6,-1.7],[-3.6,1.5],[-.6,-1.7],[2.2,1.5],[5.2,-1.6]],16,6.6,0xb49a78,50]],
  carts:[[-60.4,0,3.2],[-54.6,1,3.2],[-48.4,3,3.2],[-31.5,2,3.1]],figs:[[-1267.8,-54.4,2.8,'pipal',1.5]],nets:[[-1264.6,-22,.9]],
  trees:[[-84,8.5,'camphor',1.2],[-62.5,14.5,'palm',1.1],[-60.8,17.5,'palm',.9],[-28.6,11.6,'camphor',1.2],[-16.4,7.8,'jacaranda',1],[-46,-6,'camphor',1.15],[-30,-5.5,'silkoak',1.05],[-15,-5.8,'bottlebrush',1.1]],
  pots:[[-1261,-81],[-1261,-66],[-1259.6,-43.2],[-1259,-33.8]],reeds:[[-85,1.6],[-60,1.4],[-24.5,1.7],[-17,1.5]],
  solids:[rect(L(0,0),6.4,.5,L.a)],
  people:[someone(L,-1.2,1.1,'photo'),someone(L,.3,1.15,'talk'),someone(L,1.6,4.4,'photo',{turn:pi,night:true}),someone(L,.6,4.7,'phone',{turn:pi*.9}),someone(frame(-1271.6,-44,W),0,0,'photo',{night:true}),someone(frame(-1271.8,-46.2,W),0,0,'phone')],
  strings:[[[-1261.2,-81.6],3.1,[-1261.2,-65.7],3.1,18],[[-1267.6,-81.6],3.1,[-1267.6,-65.7],3.1,18],[[-1261.2,-81.6],3.1,[-1267.6,-81.6],3.1,8,.3],[[-1261.2,-65.7],3.1,[-1267.6,-65.7],3.1,8,.3],[[-1261.2,-73.6],3.1,[-1267.6,-73.6],3.1,8,.3],[[-1250.2,-84.6],2.6,[-1250.2,-65.2],2.6,24,.16]],
  more(b,near){
    // LAKESIDE, cut out of board and painted, standing on a stone sill.
    const {box}=craft(b,L);box(0,0,6.6,.7,0,.32,0xa79f94,53);box(0,0,6.7,.8,.32,.06,0xc4bcae,54)
    if(!near){box(0,0,6,.2,.38,.75,0xd2453a,50);return}
    for(const v of [-.12,-.06,0,.06])text(b,L,'LAKESIDE',0,v,.79,6.1,0x8f2b26);text(b,L,'LAKESIDE',0,.12,.79,6.1,0xe2513f)
    // Small spots on the sill, one under each letter.
    for(let i=0;i<8;i++){const p=L(-2.7+i*.77,.31);b.drum(...p,.38,.05,.05,0x34322f,56,.05,6);b.blob(...p,.45,.04,.035,.04,lamplight,89,6)}
  },
  *close(b){for(const q of [[-1261.2,-81.6],[-1261.2,-65.7],[-1267.6,-81.6],[-1267.6,-65.7],[-1261.2,-73.6],[-1267.6,-73.6]])rod(b,q,0,q,3.2,.05,bamboo,50,.045,6);board(b,frame(-1266.4,-34,E-.1),'लेकसाइड पोखरा',0,0,1.4,2.2,0x2c5f7d,0xf6ecd2,{sub:'PHEWA LAKE',legs:1.35,lit:true})}
})
// 5. Under the old trees by the barracks fence: herds come down to drink.
export const lakesidePasture=strand('Lakeside Pasture','भैंसी घाट',[-1262,38],50,[-1258,20.5,'Foot path'],{
  z:[-6,78],lamps:[7,25,43,60,76],benches:[[1,2.4],[12.5,2.5],[52,2.6],[67,2.6]],figs:[[-1272,56.6,2.5,'pipal',1.4],[-1255.6,-3,2,'camphor',1.15]],
  carts:[[33.8,3,2.9],[72.4,4,3]],nets:[[-1273.6,68.4,1.4]],
  herd:[[-1272.4,30.6,2,2],[-1274,34.4,.8,2],[-1278.4,43.2,1.4,2],[-1267.6,35.6,2.4,0],[-1271.4,42.6,-.5,1],[-1270.4,47.6,1.5,0],[-1263.6,25.8,.6,1]],
  trees:[[22,5.6,'camphor',1.05],[39.6,-4.6,'camphor',1.25],[17,-4.8,'silkoak',1.05],[62,-3.4,'jacaranda',1],[74,7.4,'camphor',1.2],[2.5,-5.6,'jacaranda',1.05],[48,-3.8,'pipal',1.1]],
  reeds:[[-3,1.1],[10,1.2],[20,1.6],[52,1.8],[62,1.9],[74,1.6]],people:[someone(frame(-1266.4,38.6,W),0,0,'phone',{turn:.5}),someone(frame(-1269.6,51,W),0,0,'call')]
})
// 6. The fish sellers' corner before the ghat.
export const lakesideFishers=strand('Lakeside Fishers','माझी घाट',[-1273,117],46,[-1270.2,101,'Foot path'],{
  z:[78,157],lamps:[92,109,126,143,155],benches:[[84.5],[101.6],[134.5],[149]],figs:[[-1274.8,120.6,2.5,'pipal',1.4]],
  carts:[[113.6,0,3],[130,2,3],[140,1,3]],nets:[[-1276,88.2,1.5],[-1276.4,95.4,1.65],[-1276.8,107.4,1.5]],
  trees:[[81,6.8,'camphor',1.1],[104.6,7,'silkoak',1],[137,6.6,'camphor',1.2],[151.5,6.2,'jacaranda',1.05],[92,-3.8,'camphor',1.1],[111,-3.8,'jacaranda',1],[131,-4,'camphor',1.15],[147,-4.2,'bottlebrush',1]],
  reeds:[[82,1.5],[91.5,1.3],[112,1.4],[127,1.7],[146,1.6]],
  solids:[rect([-1272.2,98.4],2,.9,E)],people:[someone(frame(-1273.2,98.4,E),0,0,'sort',{night:true}),someone(frame(-1270.9,98.2,W),0,0,'call',{turn:.2,night:true})],
  more(b,near){for(const [i,z] of [85.2,99.2,117,132.4].entries())boat(b,[shoreAt(z)-1.6,z],W+.3*Math.sin(i*3)+(i%2?pi:0),i+52,near)},
  *close(b){
    // Table of the morning's catch, scales, a wet board with the price.
    const f=frame(-1272.2,98.4,E),{box}=craft(b,f);for(const s of signs)for(const t of signs)box(s*.9,t*.35,.07,.07,0,.7,0x7d6a55,50);box(0,0,2,.9,.7,.05,0x9c8a72,50);for(const u of [-.6,.25])catchOf(b,f,u,.05,.75);box(.8,-.1,.26,.26,.75,.22,0x3f6f7a,50);b.drum(...f(.8,-.1),.97,.14,.02,0xb9bcbc,56,.16,10)
    board(b,f,'ताजा माछा',0,.47,.38,1.3,0x2c5f7d,0xf6ecd2);parasol(b,f,0,-.6,0,1.6,2,true,2.3)
  }
})
