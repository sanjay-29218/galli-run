import {ShapeUtils,Vector2} from 'three'
import {site,frame as plan,rect,inside} from './site.js'
import {frame,craft,pi,signs,hash,dim,rod,boat,ferry,board,text,bench,mooring,slack,vest,pedalo,dinghy,kayak,reeds,hyacinth,lampPost,bulbs,cart,stool,chautari,chautariFloor,deck,layers,someone,lamplight,iron,bamboo,clothes} from './lakeside-kit.js'
// Local bow +Z. Both the fleet and the playable boat use this hull, three metres each way.
export const doonga=(b,p,a=0,index=0,near=true,y=0)=>boat(b,p,a,index,near,y)

// Barahi Ghat. The boat association's mapped ground is paved; its lake side is a stone quay
// one step up. Two timber jetties run into the water, the lane between them stays open.
const Q=.35,plaza=[[-1304.4,157.9],[-1278.7,159],[-1262,159.4],[-1262.6,171.9],[-1264.2,194.3],[-1294.1,196.5],[-1303.2,197],[-1304.9,187.1]]
const quay=[[-1305.2,157.6],[-1300.6,157.8],[-1300.6,199.9],[-1304.2,199.9],[-1305.4,187.1]],tread=rect([-1300.25,178.9],.7,42.2)
const jetties=[[[-1304.6,168],[-1326.5,168]],[[-1303.6,198.6],[-1321.5,198.6]]]
const decks=[...jetties.map(([p,q])=>rect([(p[0]+q[0])/2,p[1]],p[0]-q[0],2.3)),rect([-1327.6,168],2.4,5)]
const figs=[[-1281.5,168.6,3.1],[-1274.6,189.2,2.5]]
// [place, angle, number in the fleet]
const nose=(x,z,a,i)=>[[x+.25*Math.sin(i*5),z+.18*Math.sin(i*3)],a+.13*Math.sin(i*8),i]
// By the plaza the boats lie in a fan round one iron ring, bows in.
const hub=[-1290.4,158.3],north=Array.from({length:8},(_,i)=>{const t=-1.2+.343*i,r=4.75+.3*Math.sin(i*2.3);return [[hub[0]+r*Math.sin(t),hub[1]-r*Math.cos(t)],t,i+30]})
const first=[...Array.from({length:7},(_,i)=>nose(-1311.2-2.2*i,164,0,i)),...Array.from({length:8},(_,i)=>nose(-1308.4-2.25*i,172.1,pi,i+9))]
const second=Array.from({length:6},(_,i)=>nose(-1309-2.2*i,194.6,0,i+18))
const ferries=[[[-1307.7,162],.03,3],[[-1331,168],.05,4]]
const pedals=Array.from({length:6},(_,i)=>[[-1306+-2.5*i,201.6+.2*Math.sin(i*4)],pi+.12*Math.sin(i*7),i])
const sails=[[[-1309.5,212],.8,0,true],[[-1316.5,209],2.3,1,false],[[-1304.8,217.5],1.2,2,false]]
const hut=frame(-1286.6,192.2,pi+.03),tower=frame(-1291.6,164.1,pi/2)
const tri=p=>ShapeUtils.triangulateShape(p.map(q=>new Vector2(...q)),[]).flat()
const floor=(x,z)=>{
  if(inside(quay,x,z)||decks.some(d=>inside(d,x,z)))return Q
  if(inside(tread,x,z))return .19
  for(const c of figs){const y=chautariFloor(x,z,c);if(y!=null)return y}
  return inside(plaza,x,z)?.07:null
}
const jetty=(b,[p,q],near)=>deck(b,p,q,1.12,Q,near)
function shed(b,f,near){
  // Ticket hut: tarred plinth, boards painted lake blue long ago, a counter, a tin roof.
  const {box,panel}=craft(b,f),W=4.4,D=2.9
  box(0,0,W+.3,D+.3,0,.16,0xa49c90,49);box(0,0,W,D,.16,2.42,0x4a83a3,50)
  // Upright boards, each faded in its own way; the splash zone is darker.
  if(near)for(const [g,w] of [[frame(...f(0,0),f.a),W],[frame(...f(0,0),f.a+pi),W],[frame(...f(0,0),f.a+pi/2),D],[frame(...f(0,0),f.a-pi/2),D]]){const n=Math.round(w/.24),d=(w===W?D:W)/2+.008;for(let i=0;i<n;i++){const u=w*(i/n-.5),v=w*((i+.94)/n-.5),c=dim([0x4a83a3,0x5490ab,0x437796,0x5a8f9f][Math.floor(hash(i*3+w)*4)],.88+.2*hash(i*7+w));b.wall(g(u,d),g(v,d),.72+.2*hash(i),2.56,c,50,.2,1.4);b.wall(g(u,d),g(v,d),.17,.72+.2*hash(i),dim(c,.68),50,.2,.4)}}
  for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]])box(x*(W/2),z*(D/2),.14,.14,.16,2.5,0xe6dfcd,50)
  const e=[W/2+.5,D/2+.35],at=(u,v)=>[f(u*e[0],v*e[1]+(v>0?.75:0)),2.62+.62*(1-(v+1)/2)]
  const m=near?4:1;for(let i=0;i<m;i++){const u=2*i/m-1,U=u+2/m;b.quad([at(u,1),at(U,1),at(U,-1),at(u,-1)],dim(0x8d9a9a,.92+.14*hash(i)),57,1.4,2);b.quad([at(u,-1),at(U,-1),at(U,1),at(u,1)].map(([q,h])=>[q,h-.035]),0x6b6357,30,1,2)}
  if(!near)return
  for(const s of signs){b.wall(f(s*W/2,-D/2),f(s*W/2,D/2),2.5,2.86,0x4a83a3,50,1,.2);rod(b,f(s*2.2,2.35),0,f(s*2.2,2.35),2.68,.045,bamboo,30,.04,6)}
  // Counter window with a warm room behind, its flap propped open.
  panel(-.55,D/2+.014,1.9,1.12,1.05,0x2d2622,30);b.quad([[f(-1.4,D/2+.02),1.2],[f(.3,D/2+.02),1.2],[f(.2,D/2+.02),2.02],[f(-1.3,D/2+.02),2.02]],0xffd69a,89)
  box(-.55,D/2+.012,.46,.03,1.16,.42,0x3b4b66,50);b.blob(...f(-.55,D/2+.03),1.7,.1,.13,.04,0xa9795a,50,8)
  for(const x of [-1.52,-.55,.42])box(x,D/2+.04,.07,.07,1.1,1.1,0xe6dfcd,50);box(-.55,D/2+.16,2.2,.38,1.04,.06,0xb08a5c,30);box(-.55,D/2+.04,2.06,.09,2.17,.08,0xe6dfcd,50)
  panel(1.4,D/2+.015,.95,.2,2.05,0x2f5a76,50);box(1.76,D/2+.05,.06,.05,1.15,.12,iron,56)
  board(b,f,'डुङ्गा टिकट',0,D/2+1.13,2.5,3,0xc33a2e,0xf6ecd2,{sub:'BOAT TICKETS',lit:true})
  const g=frame(...f(2.95,1.7),f.a-.25),k=craft(b,g)
  for(const s of signs)k.box(s*.5,0,.06,.06,0,1.95,0x6a5240,30);k.box(0,.02,1.15,.05,.62,1.32,0xefe9d8,50);text(b,g,'PRICE LIST',0,.05,1.8,.8,0xb33a2e)
  for(let i=0;i<7;i++){k.panel(-.2,.052,.5-.14*hash(i),.74+.125*i,.035,0x3a4a55);k.panel(.36,.052,.2,.74+.125*i,.035,0xb33a2e)}
}
function lookout(b,f,near){
  const {box}=craft(b,f),r=0xc23c30,w=0xe9e4d8
  for(const s of signs)for(const t of signs){b.beam(f(s*1.15,t*1.15),f(s*.85,t*.85),0,2.7,.11,s*t>0?r:w,50);rod(b,f(s*.85,t*.85),2.7,f(s*.85,t*.85),4.9,.04,w,56,.04,5)}
  box(0,0,2.1,2.1,2.66,.09,0xa58f72,50)
  const at=(u,v,h)=>[f(u*1.35,v*1.35),h],top=[f(0,0),5.55]
  for(const [p,q] of [[[-1,1],[1,1]],[[1,1],[1,-1]],[[1,-1],[-1,-1]],[[-1,-1],[-1,1]]]){b.quad([at(...p,4.85),at(...q,4.85),top,top],r,57,1.4,1);if(near)for(const h of [3.15,3.6])rod(b,f(p[0]*.95,p[1]*.95),h,f(q[0]*.95,q[1]*.95),h,.022,w,56,.022,4);b.beam(f(p[0]*1.1,p[1]*1.1),f(q[0]*.92,q[1]*.92),.25,2.4,.05,w,50)}
  if(!near)return
  for(const s of signs)b.beam(f(s*.24,-1.9),f(s*.24,-1),0,2.75,.06,0xb9bcbc,56);for(let i=1;i<9;i++){const h=.3*i;b.beam(f(-.24,-1.9+.9*h/2.75),f(.24,-1.9+.9*h/2.75),h,h,.035,0xb9bcbc,56)}
  // A ring buoy on the rail, a chair for the guard.
  for(let i=0;i<12;i++){const P=k=>[f(.4+.3*Math.cos(k*pi/6),1),3.35+.3*Math.sin(k*pi/6)],[p,h]=P(i),[q,g]=P(i+1);rod(b,p,h,q,g,.06,i%3?0xe8692c:w,50,.06,6)}
  box(-.35,-.2,.45,.45,3.1,.05,0x2f6f9a,50);box(-.35,-.42,.45,.05,3.1,.5,0x2f6f9a,50)
}
// Gate over the walk from the road: the association's name, painted tin on two posts.
function gate(b,near){
  const f=frame(-1267.4,181.7,-pi/2+.02),{box}=craft(b,f)
  for(const s of signs){box(s*2.9,0,.34,.34,0,3.1,0xe6dfcd,51);box(s*2.9,0,.4,.4,0,.35,0xb5644e,37);box(s*2.9,0,.46,.46,3.1,.1,0xc33a2e,50)}
  box(0,0,6.3,.14,3.2,.86,0x2c5f7d,50);if(!near)return
  for(const g of [f,frame(-1267.4,181.7,pi/2+.02)]){text(b,g,'फेवा डुङ्गा संघ',0,.08,3.68,3.1,0xf6ecd2);for(const s of signs){text(b,g,'स्वागतम्',s*2.35,.08,3.63,1,0xf0c65a);b.blob(...g(s*1.72,.09),3.62,.07,.1,.02,0xc33a2e,50,7)}}
  bulbs(b,f(-3.1,0),4.16,f(3.1,0),4.16,16,-.12)
}
function* draw(b,near){
  b.flat(plaza,.07,0xc3bbae,54,tri(plaza),2);b.flat(quay,Q,0xcfc7ba,54,tri(quay),2);b.flat(tread,.19,0xbab1a4,54,[0,1,2,0,2,3],2)
  const wall=(p,q,y0,y1)=>b.wall(p,q,y0,y1,0xa79f92,53,Math.hypot(q[0]-p[0],q[1]-p[1])/1.7,(y1-y0)/1.7)
  quay.forEach((p,i)=>wall(p,quay[(i+1)%quay.length],-.7,Q));wall(tread[0],tread[3],0,.19)
  wall([-1300.6,157.8],[-1278.7,159],-.6,.075);b.beam([-1300.6,157.95],[-1278.7,159.1],.12,.12,.22,0xcfc7ba,54)
  b.lathe(...hub,[[.13,.07],[.13,.2],[.06,.24],[.06,.34],[.12,.36],[.12,.4],[0,.42]],0x55585a,56,9)
  if(near){for(const i of [2,3,4]){const p=quay[i],q=quay[(i+1)%quay.length];b.beam(p,q,Q+.005,Q+.005,.3,0xded7ca,54);wall(p,q,-.02,.1)}
    // Wet marks where the boatmen land, and a painted edge.
    b.beam([-1300.62,158],[-1300.62,199.8],Q+.006,Q+.006,.12,0xe0b83a,50)}
  jetties.forEach(j=>jetty(b,j,near));deck(b,[-1326.4,168],[-1328.8,168],2.5,Q-.01,near)
  if(near)yield
  shed(b,hut,near);lookout(b,tower,near);gate(b,near);if(near)yield
  figs.forEach((c,i)=>chautari(b,c,near,i+3))
  // A boat out of the water on trestles, new blue going over the old green.
  const f=frame(-1294.2,173.4,.35),{box}=craft(b,f)
  boat(b,f(0,0),.35,2,near,.72,{paint:4,cushions:false,paddle:false,number:false});for(const z of [-1.4,1.4])for(const s of signs)b.beam(f(s*.75,z),f(s*.35,z),.05,.66,.08,0x8a6a48,30)
  if(!near)return
  for(const z of [-1.4,1.4])b.beam(f(-.8,z),f(.8,z),.62,.62,.09,0x8a6a48,30)
  for(const [x,z,c] of [[1.2,.3,0x2a72b4],[1.45,.55,0xd9dcd8],[1.1,.85,0xc9402f]]){b.drum(...f(x,z),.07,.09,.19,0xaeb2b2,56,.09,9);b.drum(...f(x,z),.255,.082,.012,c,50,.082,9)}
}
const queue=frame(-1290.2,187.6,-pi/2),stalls=[[-1278,176.9,0,0],[-1275.1,177.1,0,1],[-1272.3,176.8,.06,3]],lamps=[[-1299.8,160.4,pi/2],[-1299.8,179.6,pi/2],[-1299.8,191,pi/2],[-1284.6,179.4,0],[-1284.2,186.6,0],[-1270.6,185.6,0]]
const moored=[...north,...first,...second]
export const dock=site('Barahi Ghat','बाराही घाट',[-1292,179],42,[-1278,183.2,'Jetty'],b=>b,{
  floor,
  solids:[...moored.map(([p,a])=>rect(p,1.25,6,a)),...ferries.map(([p,a])=>rect(p,3,7,a)),...pedals.map(([p,a])=>rect(p,1.5,2.9,a)),...sails.map(([p,a])=>rect(p,1.4,4.2,a)),
    rect(hut(0,0),4.4,2.9,hut.a),rect(hut(2.95,1.7),1.1,.12,hut.a-.25),...signs.flatMap(s=>signs.map(t=>rect(tower(s*1.1,t*1.1),.16,.16,tower.a))),...signs.map(s=>rect(frame(-1267.4,181.7,-pi/2+.02)(s*2.9,0),.4,.4)),
    rect([-1294.2,173.4],1.5,6,.35),...stalls.map(([x,z,a])=>rect([x,z],1.7,.9,a)),...lamps.map(([x,z])=>rect([x,z],.3,.3)),rect([-1299.3,186.6],.5,3),rect([-1299.3,174.6],.5,3),rect([-1294.6,199.6],4,1.4,.2)],
  trees:[[-1281.5,168.6,'pipal',1.45,.68],[-1274.6,189.2,'camphor',1.25,.68],[-1266.2,164,'silkoak',.95],[-1289.4,199.6,'jacaranda',.95],[-1297.4,205.4,'palm',.9],[-1268.4,197.6,'pipal',1.05]],
  visitors:[...Array.from({length:11},(_,i)=>someone(queue,-.9+.17*Math.sin(i*2.7),-9.6+i*.95,['listen','phone','talk','call','photo'][i%5],{turn:pi+(i%4===2?2.6:.3*Math.sin(i*1.7)),vest:i<7,night:i%3===0})),
    someone(hut,-.55,2.35,'call',{turn:pi}),someone(hut,-1.35,2.7,'phone',{turn:pi*.8}),
    someone(frame(-1301.7,181,pi/2),0,0,'photo',{level:Q,night:true}),someone(frame(-1301.6,186.6,pi/2),0,0,'talk',{level:Q,turn:.8,vest:true}),someone(frame(-1302.3,187.6,pi/2),0,0,'listen',{level:Q,turn:-2.2}),
    someone(frame(-1327.6,169.6,pi/2),0,0,'photo',{level:Q,turn:.3,night:true}),someone(frame(-1327.6,166.4,pi/2),0,0,'phone',{level:Q,turn:-.5}),
    someone(frame(-1292.4,172.6,-1.2),0,0,'touch',{turn:pi}),someone(frame(-1277.9,175.85,pi),0,0,'sort',{turn:pi,night:true}),someone(frame(-1275.1,176.05,pi),0,0,'sort',{turn:pi,night:true}),someone(frame(-1276.4,178.6,pi),0,0,'phone',{night:true}),
    someone(frame(-1281.5,171.1,0),0,0,'talk',{seat:.4,level:.34,night:true}),someone(frame(-1280.2,171,-.4),0,0,'listen',{seat:.4,level:.34,night:true})]
})
dock.draw=(b,near)=>{for(const _ of draw(b,near)){}}
dock.draw.steps=(b,near)=>draw(b,near)
const crew=(list,make=boat)=>near=>function*(b){for(const [i,[p,a,n,x]] of list.entries()){make(b,p,a,n,near,0,x);if(i%4===3)yield}}
const group=(at,r,near,list,make)=>[at,r,near,crew(list,make)(true),crew(list,make)(false)]
layers(dock,[
  group([-1290.5,154],13,48,north),
  group([-1318,168],14,52,first),
  group([-1314.5,195],10,48,second),
  group([-1319,166],18,60,ferries,ferry),
  [[-1311,208],16,46,function*(b){pedals.forEach(([p,a,i])=>pedalo(b,p,a,i,true));yield;sails.forEach(([p,a,i,set])=>dinghy(b,p,a,i,true,0,set))},
    function*(b){pedals.forEach(([p,a,i])=>pedalo(b,p,a,i,false));sails.forEach(([p,a,i,set])=>dinghy(b,p,a,i,false,0,set))}],
  // Posts, ropes, reeds and floating weed.
  [[-1310,182],38,46,function*(b){
    for(const [k,[p,a,i]] of moored.entries()){
      const bow=frame(...p,a)(0,k<8?2.8:a>pi/2?2.8:2.8),z=k<8?158.1:k<23?p[1]<168?166.75:169.25:197.35
      slack(b,bow,.6,k<8?hub:[p[0]+.3,z],k<8?.16:Q+.05,.07,3)
    }
    yield
    for(const [x,z] of [[-1306.2,175.6],[-1306.2,192.4],[-1314,161],[-1321.6,161],[-1312.6,175.8],[-1319.4,175.9],[-1326.2,175.4],[-1322.6,192],[-1329.4,171.6],[-1329.4,164.4],[-1318,204.4],[-1308,204.6]])mooring(b,[x,z],-.8,.95+.25*hash(x))
    yield
    for(const [i,[x,z,r]] of [[-1303.4,205.6,1.6],[-1301.6,211,1.5],[-1279.6,155.6,1.2],[-1279.4,150.6,1.2]].entries())reeds(b,[x,z],-.05,r,24,i*17,1.7)
    hyacinth(b,[-1305.6,206.5],.03,1.2,16,3);hyacinth(b,[-1281,157],.03,.9,12,8);hyacinth(b,[-1307,176],.03,.5,6,5)
  }],
  // Jackets and paddles by the quay, kayaks on their rack, carts.
  [[-1286,184],24,38,function*(b){
    for(const [n,z] of [186.6,174.6].entries()){
      const f=frame(-1299.3,z,-pi/2),{box}=craft(b,f)
      for(const s of signs){box(s*1.4,0,.07,.07,.07,1.6,0x7d5a48,30);box(s*1.4,0,.08,.62,.07,.07,0x7d5a48,30)}for(const h of [.86,1.62])box(0,0,2.9,.05,h,.05,0x7d5a48,30)
      for(let i=0;i<9;i++)for(const h of [.32,1.08])if(hash(i+h*9+n)>.16)vest(b,f,-1.18+.29*i,.07,h,.12*Math.sin(i),i+n)
      if(!n)board(b,f,'लाइफ ज्याकेट लगाउनुहोस्',0,.03,1.82,2.7,0xf2ead6,0xb33a2e,{sub:'WEAR A LIFE JACKET'})
      yield
    }
    const f=frame(-1294.6,199.6,.2),{box}=craft(b,f);for(const s of signs)for(const h of [0,.62])box(s*.9,0,.08,1.2,.35+h,.06,0x8a6a48,30);for(const s of signs)for(const t of signs)box(s*.9,t*.55,.08,.08,0,1.4,0x8a6a48,30)
    for(let i=0;i<4;i++)kayak(b,f(0,-.32+.64*(i%2)),.2+pi/2,.34+.62*(i>1),[0xe0a030,0xc9402f,0x2f8a9a,0x7aa84a][i]);board(b,f,'KAYAK',0,.75,1.5,1.2,0xe8dfc6,0x2c5f7d,{legs:1.4})
    // Paddles in a rack against the hut.
    const h=frame(...hut(-2.35,0),hut.a+pi/2);for(let i=0;i<6;i++){const x=-1+.36*i;rod(b,h(x,.42),.1,h(x+.05,.06),1.45,.018,0xa9824f,30,.018,5);b.quad([[h(x-.04,.09),1.4],[h(x+.13,.09),1.4],[h(x+.15,.03),1.85],[h(x-.05,.03),1.85]],0xc89a5e,30)}
    yield
    for(const [x,z,a,k] of stalls){const f=frame(x,z,a);cart(b,f,k,k+1);stool(b,f,1.25,-.2,.07,clothes[k]);yield}
    for(const [x,z,a] of [[-1296.6,179.2,pi/2],[-1296.6,193.6,pi/2],[-1287.6,162,pi],[-1281.2,178.9,0]])bench(b,frame(x,z,a),0,0,.07)
    board(b,frame(-1297.2,161,-pi/2-.3),'पौडी नखेल्नुहोस्',0,0,1.15,1.8,0xf2ead6,0xb33a2e,{sub:'NO SWIMMING',legs:1.15})
  }],
  // Lamps last: the light of the ghat in the evening.
  [[-1297,180],36,85,function*(b){
    for(const [x,z,a] of lamps){lampPost(b,[x,z],a,.05);yield}
    const pole=(x,z,h)=>rod(b,[x,z],Q,[x,z],h,.045,0x8a7a66,30,.035,6),ends=[[-1306,166.95],[-1316,166.95],[-1326,166.95],[-1305,197.5],[-1313,197.5],[-1321,197.5]]
    for(const [x,z] of ends)pole(x,z,3.1);for(const i of [0,1,3,4])bulbs(b,ends[i],3.05,ends[i+1],3.05,13,.5)
    bulbs(b,[-1299.8,160.4],3.5,ends[0],3.05,10,.35);bulbs(b,[-1299.8,191],3.5,ends[3],3.05,10,.35);yield
    const top=hut(0,2.4);for(const [x,z] of [[-1299.8,191],[-1284.2,186.6],[-1270.6,185.6]])bulbs(b,top,2.9,[x,z],3.6,16,.6);bulbs(b,[-1284.6,179.4],3.6,[-1299.8,179.6],3.6,18,.7);bulbs(b,[-1284.6,179.4],3.6,[-1267.4,178.8],3.2,18,.7);bulbs(b,hut(-2.4,2.35),2.6,hut(2.4,2.35),2.6,10,.12)
  },function*(b){for(const [x,z,a] of lamps)lampPost(b,[x,z],a,.05,false);for(const [x,z] of [[-1326,167],[-1321,197.5],[-1313,197.5],[-1316,167]]){b.beam([x,z],[x+.01,z],0,3.05,.1,0x8a7a66,30);b.box(x,z,.13,.13,3,.13,lamplight,0,89,89)}}]
])
