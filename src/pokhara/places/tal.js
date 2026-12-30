import {ShapeUtils,Vector2} from 'three'
import {rings} from './rings.js'
import {site,frame,rect,inside,tau,gold,wood} from './site.js'
import {frame as facade,craft,pi,signs,hash,dim,rod,boat,ferry,board,text,bench,pigeon,reeds,mooring,slack,vest,lampRow,offering,garland,petals,bulbs,lampPost,deck,layers,someone,lamplight} from './lakeside-kit.js'
import {barahi,bellGate,lion,gilt} from './lakeside-temple.js'
// `roof` and `mandir` also serve Bhimsen's temple and the memorial. The island below has its own.
// Swept eaves, two courses of shingles, a brass fascia and upturned hip ends.
export function roof(b,p,w,y,h,near,c=0xb1ac9d,tile=58){
  const n=near?10:2
  for(let i=0;i<4;i++){
    const a=i*tau/4,P=frame(p,a)
    const edge=(u,t)=>[P(u*w*t,w*t),y+h*(1-t)**1.45+.32*t*u**4]
    for(let j=0;j<n;j++){
      const u=j*2/n-1,v=u+2/n
      for(const [lo,hi] of [[1,.56],[.56,0]])b.quad([edge(u,lo),edge(v,lo),edge(v,hi),edge(u,hi)],c,tile,2*w/n,w*.5)
      const [s,H]=edge(u,1),[t,K]=edge(v,1)
      b.beam(s,t,H,K,.18,wood,27)
      if(near){
        b.beam(s,t,H+.045,K+.045,.052,gold,56)
        b.beam(P(u*w*.49,w*.49),s,y-.91,H-.16,.105,wood,27)
        b.blob(...s,H-.28,.055,.11,.055,gold,56,6)
      }
    }
    b.beam(P(0,0),P(w,w),y+h+.06,y+.4,.13,gold,56)
    b.beam(P(w,w),P(w+.17,w+.17),y+.4,y+.7,.11,gold,56)
  }
}
export function mandir(b,p,y,near){
  for(const [w,base,h] of [[3.8,0,3.45],[2.4,3.45,2.18]]){
    b.box(...p,w,w,y+base,h,wood,0,29,30)
    for(let i=0;i<4;i++){
      const a=i*tau/4,P=frame(p,a)
      b.box(...P(0,w/2),w+.25,.22,y+base+h-.5,.45,wood,a,27,30)
      for(const s of [-1,1])b.box(...P(s*w*.47,w/2),.23,.23,y+base,h,wood,a,27,30)
      if(!base){
        b.box(...P(0,w/2+.04),1.55,.15,y,2.5,0x281b14,a,30,30)
        for(const s of [-1,1])b.box(...P(s*.82,w/2+.11),.12,.15,y,2.55,gold,a,28,56)
        b.box(...P(0,w/2+.13),1.9,.2,y+2.5,.26,gold,a,28,56)
      }
    }
  }
  roof(b,p,3.35,y+3.25,1.76,near,0xbababc,56)
  roof(b,p,2.08,y+5.58,1.35,near,0xbababc,56)
  b.lathe(...p,[[.44,y+6.69],[.46,y+7],[.23,y+7.23],[.32,y+7.42],[.12,y+7.72],[0,y+8.18]],gold,56,16)
}

// ---- The island. A stone revetment holds a paved court 1.05 m over the lake. The temple
// stands lower, in a court with one step round it, its door towards the south.
const island=rings[44843317],temple=[-1489.1,232.4],pier=rect([-1434,235],8,2.5),C=1.05,B=.35
const clip=(poly,x,keep)=>{ // the part west (keep<0) or east of a line
  const out=[],s=p=>(p[0]-x)*keep
  poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],a=s(p),b=s(q);if(a>=0)out.push(p);if(a>0!==b>0&&a!==b){const t=a/(a-b);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}})
  return out
}
const topX=-1441,toeX=-1438.2,court=clip(island,topX,-1),apron=clip(island,toeX,1),flight=clip(clip(island,topX,1),toeX,-1)
const box=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]
const pit=box(-1494.4,228.9,-1483.8,239.6),tread=box(-1493.8,229.5,-1484.4,239)
const risers=4,stage=box(-1441.6,246.2,-1436.6,253.4)
const floor=(x,z)=>{
  if(inside(pier,x,z)||inside(stage,x,z)&&!inside(island,x,z))return B
  if(!inside(island,x,z))return null
  if(x>toeX)return B
  if(x>topX)return B+(C-B)*Math.min(risers,1+Math.floor((toeX-x)/(toeX-topX)*risers))/risers
  if(inside(tread,x,z))return x>-1491.5&&x<-1486.7&&z>230.1&&z<234.75?.61:.45
  return inside(pit,x,z)?.75:C
}
const tri=(poly,holes=[])=>ShapeUtils.triangulateShape(poly.map(p=>new Vector2(...p)),holes.map(h=>h.map(p=>new Vector2(...p)))).flat()
const area=p=>p.reduce((s,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-u*z},0)
const hole=area(court)*area(pit)>0?[...pit].reverse():pit,courtFaces=tri(court,[hole]),courtPts=[...court,...hole]
// White posts with red edges and three pipes between them, open where people land.
function railing(b,p,q,y,near){
  const l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.round(l/2.1)),a=Math.atan2(q[1]-p[1],q[0]-p[0]),at=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
  for(let i=0;i<n;i++){
    const c=at(i/n)
    b.box(...c,.2,.2,y,.98,0xece6da,a,51,51)
    if(near){b.box(...c,.25,.25,y+.98,.07,0xb8433a,a,50,50);for(const s of signs)b.box(c[0]+s*.103*Math.cos(a),c[1]+s*.103*Math.sin(a),.012,.21,y+.06,.86,0xb8433a,a,50,50)}
    for(const h of near?[.3,.56,.82]:[.7])rod(b,c,y+h,at((i+1)/n),y+h,.022,0x6d7377,56,.022,near?5:3)
  }
}
const gap=(p,q)=>{const x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;return x>topX-.4||z>258&&x>-1462&&x<-1456}
// Open rest house: stone piers, a broad hip roof of slates, a map of the lake on the wall.
function shelter(b,near){
  const at=[-1473.8,226.85],f=facade(...at,.02),{box,panel}=craft(b,f),y=C,w=11.7,d=4.7
  box(0,0,w,d,y,.2,0xb9b0a4,54);if(near)box(0,0,w+.1,d+.1,y+.2,.05,0x8a4438,50)
  for(const x of [-5.55,-1.9,1.9,5.55])for(const s of signs){box(x,s*2.08,.42,.42,y+.25,2.2,0xb7b0a6,53);if(near){box(x,s*2.08,.5,.5,y+.25,.16,0xa79f94,54);box(x,s*2.08,.54,.54,y+2.38,.12,0xa79f94,54)}}
  box(0,0,w+.2,d+.1,y+2.46,.16,0x7a5644,30)
  const E=[w/2+.7,d/2+.7],R=3.3,lo=y+2.56,hi=y+4.35,m=near?6:1
  const quad=(p,q,r,s,n)=>{for(let k=0;k<m;k++){const e=(a,c,t)=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t],h=t=>lo+(hi-lo)*t-.1*Math.sin(t*pi);b.quad([[f(...e(p,s,k/m)),h(k/m)+(near?.03:0)],[f(...e(q,r,k/m)),h(k/m)+(near?.03:0)],[f(...e(q,r,(k+1)/m)),h((k+1)/m)],[f(...e(p,s,(k+1)/m)),h((k+1)/m)]],dim(0x8f949a,.92+.12*(k%2)),35,n,.8,k*.3)}}
  quad([-E[0],E[1]],[E[0],E[1]],[R,0],[-R,0],6);quad([E[0],-E[1]],[-E[0],-E[1]],[-R,0],[R,0],6);quad([E[0],E[1]],[E[0],-E[1]],[R,0],[R,0],3);quad([-E[0],-E[1]],[-E[0],E[1]],[-R,0],[-R,0],3)
  if(!near)return
  for(const s of signs){for(const t of signs)b.beam(f(s*E[0],t*E[1]),f(s*R,0),lo+.06,hi+.06,.14,0x6f7378,35);b.lathe(...f(s*R,0),[[.12,hi],[.15,hi+.1],[.05,hi+.22],[0,hi+.42]],gilt,56,10);box(0,s*E[1],2*E[0],.07,lo-.1,.13,0x6a4a3a,30);box(s*E[0],0,.07,2*E[1],lo-.1,.13,0x6a4a3a,30)}
  b.beam(f(-R,0),f(R,0),hi+.07,hi+.07,.16,0x6f7378,35)
  for(const x of [-3.7,0,3.7])bench(b,f,x,-1.5,y+.25,2.2)
  // Map board facing the temple path.
  box(-5.55,2.32,1.15,.07,y+.7,1.6,0xb03a34,50);panel(-5.55,2.36,1.02,y+.78,1.44,0xe9e6da);b.blob(...f(-5.6,2.37),y+1.85,.3,.16,.012,0x4f93b8,50,10);b.blob(...f(-5.4,2.375),y+1.72,.17,.13,.012,0x4f93b8,50,8)
  for(let k=0;k<7;k++)panel(-5.55-.06*hash(k),2.366,.8-.25*hash(k),y+.9+.085*k,.028,0x54504a)
  for(const x of [-3.7,0,3.7])b.blob(...f(x,0),y+2.3,.09,.09,.09,lamplight,89,8)
}
// Hall for the hymns, brick below, limewash above, a verandah towards the lake path.
function hall(b,near){
  const f=facade(-1471.8,239.55,-.02),{box,panel}=craft(b,f),y=C,w=5.7,d=7.75
  box(0,0,w,d,y,.32,0xa79f94,53);box(0,0,w-.1,d-.1,y+.32,.85,0xb5644e,37);box(0,0,w-.12,d-.12,y+1.17,1.85,0xf0ebe0,51);box(0,0,w-.02,d-.02,y+1.15,.08,0xb8433a,50);box(0,0,w,d,y+3,.14,0xb8433a,50)
  const E=[w/2+.65,d/2+.65],lo=y+3.05,hi=y+4.7,R=1.2,c=0x9c4a40
  const plane=(p,q,r,s,n)=>b.quad([[f(...p),lo],[f(...q),lo],[f(...r),hi],[f(...s),hi]],c,57,n,1.4)
  plane([-E[0],E[1]],[E[0],E[1]],[0,R],[0,R],3);plane([E[0],-E[1]],[-E[0],-E[1]],[0,-R],[0,-R],3);plane([E[0],E[1]],[E[0],-E[1]],[0,-R],[0,R],4);plane([-E[0],-E[1]],[-E[0],E[1]],[0,R],[0,-R],4)
  if(!near)return
  b.beam(f(0,-R),f(0,R),hi+.05,hi+.05,.2,0x84413a,57);for(const s of signs)for(const t of signs)b.beam(f(s*E[0],t*E[1]),f(0,t*R),lo+.05,hi+.05,.14,0x84413a,57)
  for(const [t,W,D] of [[0,w,d],[1,d,w],[2,w,d],[3,d,w]]){
    const g=facade(...f(0,0),f.a+t*pi/2),k=craft(b,g),n=W>6?3:2
    k.box(0,D/2+.62,W+1.25,.06,lo-.14,.16,0xe8e2d6,50)
    for(let j=0;j<n;j++){
      const u=(j-(n-1)/2)*W/n,open=t%2===1&&j===1||t===0&&j===0
      if(open){k.panel(u,D/2+.02,1.05,y+.32,2.05,0x2b211c,30);for(const s of signs)k.box(u+s*.6,D/2+.02,.14,.16,y+.32,2.15,0x7d5a48,27);k.box(u,D/2+.03,1.5,.18,y+2.42,.13,0x7d5a48,27);k.box(u,D/2+.25,1.3,.5,y,.18,0xa79f94,54)}
      else{k.panel(u,D/2+.02,.95,y+1.25,1.1,0x7a5a48,29,2,2);k.box(u,D/2+.03,1.3,.13,y+2.36,.11,0x7d5a48,27);k.box(u,D/2+.03,1.35,.15,y+1.13,.1,0x7d5a48,27);for(const s of signs)k.box(u+s*.53,D/2+.03,.11,.12,y+1.2,1.16,0x7d5a48,27)}
    }
    bulbs(b,g(-W/2-.5,D/2+.6),lo-.12,g(W/2+.5,D/2+.6),lo-.12,Math.round(W*1.6),.1)
  }
}
function* edges(b,near){
  for(const [i,p] of court.entries()){const q=court[(i+1)%court.length];if(!gap(p,q))railing(b,p,q,C,near);if(i%6===5)yield}
  for(const z of [241.3,226.2])railing(b,[topX-.1,z],[toeX,z+(z>235?-1.5:1)],C-.35,near)
}
function* fleet(b,near){for(const [p,a,i] of ferries){ferry(b,p,a,i,near);yield}for(const [p,a,i] of boats)boat(b,p,a,i,near)}
const lamps=[[-1444.4,234.2,pi/2],[-1454.4,244.6,0],[-1466,231.2,0],[-1479.8,243.6,.6],[-1482.2,222.8,.8],[-1497.6,240,.8]],strings=[[0,1],[1,2],[2,3],[3,5]]
const boats=[[[-1431.7,229.6],1.5,1],[[-1432.6,241.8],1.75,3],[[-1438.8,256.3],.5,4],[[-1431.5,244.6],1.6,6]]
const ferries=[[[-1433.5,249.8],1.62,0],[[-1431.4,226],1.45,1],[[-1440.4,217.8],1.2,2]]
function* draw(b,near){
  const edge=(poly,y0,y1,skip)=>poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length];if(!skip?.(p,q))b.wall(p,q,y0,y1,0xb4ada2,53,Math.hypot(q[0]-p[0],q[1]-p[1])/2,(y1-y0)/2)})
  const cut=x=>(p,q)=>Math.abs(p[0]-x)<.01&&Math.abs(q[0]-x)<.01
  edge(court,-.5,C-.12,cut(topX));edge(apron,-.5,B,cut(toeX));edge(flight,-.5,B,(p,q)=>cut(toeX)(p,q)||cut(topX)(p,q))
  // Coping, with the dark line the monsoon leaves on the stones under it.
  court.forEach((p,i)=>{const q=court[(i+1)%court.length];if(cut(topX)(p,q))return;b.beam(p,q,C,C,.13,0xd6cfc2,54);if(near)b.wall(p,q,-.02,.24,0x6d6e60,53,Math.hypot(q[0]-p[0],q[1]-p[1])/2,.12,...[p,q].map(v=>v));})
  b.flat(courtPts,C,0xc9c2b6,54,courtFaces,2);b.flat(apron,B,0xbdb6a9,54,tri(apron),2)
  for(let i=0;i<risers;i++){
    const x0=toeX+(topX-toeX)*i/risers,x1=toeX+(topX-toeX)*(i+1)/risers,s=clip(clip(island,x0,-1),x1,1),h=B+(C-B)*(i+1)/risers
    b.flat(s,h,i%2?0xf0ebe0:0xcfc7ba,54,tri(s),2);const e=s.filter(p=>Math.abs(p[0]-x0)<.01)
    if(e.length>1){b.wall(e[0],e[1],h-.176,h,i%2?0xb8433a:0xece6da,50,6,.1);b.beam(e[0],e[1],h+.004,h+.004,.09,i%2?0xb8433a:0xece6da,50)}
  }
  // The sunken court.
  b.flat(tread,.45,0xb9b2a6,54,[0,1,2,0,2,3],2)
  for(const [poly,lo,hi] of [[pit,.75,C],[tread,.45,.75]])poly.forEach((p,i)=>b.wall(p,poly[(i+1)%4],lo,hi,0xc9c3b8,53,5,.15))
  pit.forEach((p,i)=>{const j=(i+1)%4;b.quad([[p,.75],[pit[j],.75],[tread[j],.75],[tread[i],.75]],0xd2ccc0,54,5,.3)})
  if(near)yield
  yield* barahi(b,temple,.45,near)
  shelter(b,near);if(near)yield
  hall(b,near);if(near)yield
  for(const s of signs){bellGate(b,[-1489.1+s*3.15,236.9],.45,near);if(near)lion(b,[-1489.1+s*1.72,235.5],.45)}
  // Landing: old boards on posts beside the stone apron.
  deck(b,[-1438,235],[-1430,235],1.25,B,near);deck(b,[-1439.1,246.2],[-1439.1,253.4],2.5,B-.004,near)
  // Flag pole with the long red pennon.
  rod(b,[-1467.2,246],C,[-1467.2,246],C+7.4,.05,0xd8d4ca,56,.03,6)
  for(let i=0;i<4;i++){const e=t=>[[-1467.2+.55*t,246+.14*Math.sin(t*1.7)],C+7.3-.16*t],k=t=>[e(t)[0],e(t)[1]-.62*(1-t/4.6)];b.quad([k(i),k(i+1),e(i+1),e(i)],0xb8332a,50)}
}
const S=facade(-1489.1,234.6),L=facade(-1444,238,pi/2)
export const tal=site('Tal Barahi','तालबाराही',[-1469,239],44,[-1484.9,242.4,'Temple court'],b=>b,{
  floor,ids:[418261030,418261032,418261041],
  solids:[rings[418261030],rect([-1471.8,239.55],5.7,7.75,-.02),
    ...[-5.55,-1.9,1.9,5.55].flatMap(x=>signs.map(s=>rect([-1473.8+x,226.85+s*2.08],.46,.46))),
    ...signs.flatMap(s=>[rect([-1489.1+s*3.15,236.9],1.2,.6),rect([-1489.1+s*1.72,235.5],.52,.66)]),
    ...boats.map(([p,a])=>rect(p,1.25,6,a)),...ferries.map(([p,a])=>rect(p,3,7,a)),rect([-1467.2,246],.14,.14)],
  trees:[[-1497.6,230.6,'pipal',1.02],[-1481.6,219.6,'camphor',1.25],[-1465.4,231.9,'pipal',1.2],[-1454.6,227.2,'silkoak',.82],[-1448.6,232.6,'jacaranda',1.05],[-1452.4,250.6,'camphor',1.35],
    [-1461.8,249.6,'pipal',1.05],[-1478.6,247.6,'camphor',1.3],[-1488.6,245.4,'bottlebrush',1.1],[-1499.2,224.4,'camphor',1],[-1455.6,260.2,'jacaranda',.85],[-1483.9,226.2,'bottlebrush',.95],[-1445.8,257,'palm',1.05],
    [-1500.6,233.4,'camphor',1.2],[-1487.2,225,'camphor',1.15],[-1474,219.6,'camphor',1.3],[-1466.4,221,'jacaranda',1.1],[-1459.6,221.6,'camphor',1.15],[-1492.6,243.6,'camphor',1.25],[-1483.6,248.6,'pipal',1.1],[-1470.8,252.6,'camphor',1.2],[-1453.2,256.6,'camphor',1.1],[-1498.2,238,'silkoak',.9],[-1462.4,240.8,'bottlebrush',1.1],
    [-1479.9,238.7,'marigold',1],[-1479.9,240,'rose',1],[-1481.2,229.9,'marigold',.9]].map(t=>[...t,C]),
  // Families in life jackets wait along the path from the steps, bells and photographs at the door.
  visitors:[...Array.from({length:9},(_,i)=>someone(L,.18*Math.sin(i*2.3),1.2+i*.95,['phone','talk','call','listen','photo'][i%5],{turn:pi+(i%3===1?pi*.8:.2*Math.sin(i)),vest:true,level:C})),
    someone(S,.55,1.7,'offer',{turn:pi,level:.45}),someone(S,-.6,2.6,'offer',{turn:pi,level:.45}),someone(S,3.1,4.7,'photo',{turn:pi*.9,level:.75,vest:true}),
    someone(S,20.2,11.2,'offer',{turn:-.4,level:C}),someone(S,22.4,12.4,'photo',{turn:.4,level:C,vest:true}),someone(S,28.4,2.4,'talk',{turn:1.4,level:C}),someone(S,29.4,2.7,'listen',{turn:-1.6,level:C})]
})
tal.draw=(b,near)=>{for(const _ of draw(b,near)){}}
tal.draw.steps=(b,near)=>draw(b,near)
export const feeding=[[-1457.5,238.5],[-1461.4,243.6]]
layers(tal,[
  [[-1469,239],42,45,b=>edges(b,true),b=>edges(b,false)],
  [[-1435,238],25,55,b=>fleet(b,true),b=>fleet(b,false)],
  // What people leave and hang at the door, boards, boxes for gifts.
  [[-1488.5,237.5],9,34,function*(b){
    const y=.45,f=S,{box,panel}=craft(b,f)
    garland(b,f,0,.55,y+2.05,1.5,.42,20);garland(b,f,0,.58,y+2.3,1.9,.3,20)
    lampRow(b,f,0,1.12,y+.0,1.6,9);for(let i=0;i<6;i++)offering(b,f,-1.1+.42*i,1.45+.12*(i%2),y,i)
    petals(b,-1489.1,236.3,y+.012,1.7,46,5);b.flat([[-1489.7,235.5],[-1488.5,235.55],[-1488.6,236],[-1489.6,235.95]],y+.011,0x8f3a2e,46,[0,1,2,0,2,3],.8)
    for(const s of signs){rod(b,f(s*.98,.65),y,f(s*.98,.65),y+2.75,.022,gilt,56,.018,6);b.blob(...f(s*.98,.65),y+2.8,.04,.06,.04,gilt,56,6);garland(b,f,s*1.72,1.24,y+.86,.34,.16,9)}
    yield
    // Glazed lamp box and gift box in front, left and right.
    for(const [x,z,c] of [[-1.05,2.9,0x5a2f30],[2.55,1.35,0x6a3a34]]){box(x,z,.42,.42,y,.5,0xb7b0a6,53);box(x,z,.46,.46,y+.5,.05,c,50);for(const s of signs)for(const t of signs)box(x+s*.18,z+t*.18,.04,.04,y+.55,.42,c,50);box(x,z,.5,.5,y+.97,.22,c,50,.25);b.blob(...f(x,z),y+.62,.03,.04,.03,0xffc650,89,5);b.blob(...f(x,z),y+1.24,.04,.06,.04,gilt,56,6)}
    board(b,f,'दान पात्र',2.6,3.25,y+.62,.95,0xece6da,0xb3332a,{legs:.6});board(b,f,'जुत्ता फुकाल्नुहोस्',-2.35,3.4,y+.5,1.15,0xece6da,0x2f4a6a,{legs:.5})
    // The yellow board with its red head, beside the rail.
    const g=facade(-1496.6,236.8,-.35),k=craft(b,g);k.box(0,0,1.95,.07,C+.35,1.9,0xb03a34,50);k.panel(0,.045,1.8,C+.45,1.38,0xe6cf78);text(b,g,'श्री तालबाराही भगवती',0,.05,C+2.04,1.6,0xf0e0a0)
    for(let i=0;i<9;i++)for(let j=0;j<5;j++)if(hash(i*7+j)>.15)k.panel(-.68+.34*j,.055,.28-.1*hash(i+j*3),C+.58+.135*i,.032,i>7?0xb03a34:0x5a3f38);for(const s of signs)k.box(s*.8,0,.07,.07,C,.4,0x6d7377,56)
    yield
    // Pairs of sandals by the step.
    for(let i=0;i<14;i++){const u=-3.2+.27*(i%7)+(i>6?4:0),v=4.05+.13*hash(i);for(const s of signs)b.blob(...f(u+s*.055,v+.02*s),y+.32,.036,.018,.1,[0x3a3230,0x8a4a34,0x3f5f86,0xb0762f][i%4],50,5)}
  }],
  // Birds on every seam of the roofs.
  [[-1482,229.5],13,44,function*(b){
    for(let i=0;i<34;i++){
      const side=i%4,g=facade(...temple,side*pi/2),low=hash(i*3)>.3,t=.1+.78*hash(i*7),u=(hash(i*11)*2-1)*.86,e=low?3.86-(3.86-1.04)*t:2.16-(2.16-.3)*t
      const y=.45+(low?3.28+1.42*(t-.13*Math.sin(t*pi)):5.88+.92*(t-.13*Math.sin(t*pi)))+.05
      pigeon(b,...g(u*e,e),y,hash(i*5)*6.28,i);if(i%12===11)yield
    }
    for(let i=0;i<22;i++){const x=-1479+10.4*hash(i),s=hash(i*3);pigeon(b,x,224.4+4.8*s,C+2.62+1.72*(1-Math.abs(s*2-1)*.98)*.98,hash(i*5)*6.28,i+40)}
  }],
  // The feeding place: grain, a seller of maize, a stone god under the fig, racks of jackets.
  [[-1458,240],16,36,function*(b){
    for(let i=0;i<120;i++){const t=hash(i)*6.28,r=2.3*Math.sqrt(hash(i*3)),x=feeding[i%2][0]+r*Math.cos(t),z=feeding[i%2][1]+r*Math.sin(t);b.quad([[[x-.02,z],C+.008],[[x,z+.02],C+.014],[[x+.02,z],C+.008],[[x,z-.02],C+.014]],i%4?0xe0bb5a:0xefe0b8,50)}
    const f=facade(-1454.6,240.4,-1.2),{box}=craft(b,f)
    b.flat([f(-.8,-.5),f(.8,-.5),f(.8,.5),f(-.8,.5)],C+.012,0x9c4a3a,50);for(let i=0;i<3;i++){b.lathe(...f(-.45+.45*i,0),[[.13,C+.02],[.2,C+.14],[.18,C+.13],[0,C+.15]],0xb08a55,50,9);b.blob(...f(-.45+.45*i,0),C+.13,.17,.06,.17,[0xe0b448,0xd8c9a0,0xc98a3a][i],50,8)};box(.95,-.2,.3,.3,C,.34,0x8a5a3a,30)
    yield
    // Small open shrine at the foot of the big fig.
    const g=facade(-1465.4,234,0),k=craft(b,g);k.box(0,0,1.5,.8,C,.34,0xb0a89c,53);k.box(0,-.2,1.1,.35,C+.34,.85,0xa79f94,53);k.box(0,-.2,1.3,.5,C+1.19,.12,0xb7b0a6,54);k.box(0,-.2,.8,.4,C+1.31,.3,0xa79f94,53,.3)
    b.blob(...g(0,.03),C+.62,.2,.27,.1,0xb8332a,50,10);b.blob(...g(0,.09),C+.86,.1,.11,.07,0xb8332a,50,8);garland(b,g,0,.12,C+1.1,.95,.34,14);lampRow(b,g,0,.3,C+.34,1.2,7);for(let i=0;i<4;i++)offering(b,g,-.5+.34*i,.62,C,i);petals(b,-1465.4,234.8,C+.012,1,24,3)
    yield
    const r=facade(-1443.6,229.6,pi/2),q=craft(b,r)
    for(const s of signs){q.box(s*1.2,0,.07,.07,C,1.55,0x7d5a48,30);q.box(s*1.2,0,.08,.6,C,.07,0x7d5a48,30)}for(const h of [.8,1.5])q.box(0,0,2.5,.05,C+h,.05,0x7d5a48,30)
    for(let i=0;i<7;i++)for(const h of [.28,.97])if(hash(i+h*9)>.2)vest(b,r,-1+.33*i,.07,C+h,.1*Math.sin(i),i)
    board(b,r,'लाइफ ज्याकेट लगाउनुहोस्',0,.03,C+1.68,2.3,0x2c5f7d,0xf2ead6);board(b,facade(-1444.6,245.6,-1.3),'श्री तालबाराही मन्दिर',0,0,C+1.5,2.6,0xb03a34,0xf6e6b8,{sub:'TAL BARAHI TEMPLE',legs:1.5,lit:true})
    yield
    for(const [x,z,a] of [[-1449.4,241.6,2.6],[-1459.5,252.6,pi],[-1470.4,250.4,pi+.2]])bench(b,facade(x,z,a),0,0,C)
  }],
  // Lamps along the paths and the water's edge. Moorings, ropes, reeds below the wall.
  [[-1469,239],40,75,function*(b){
    for(const [x,z,a] of lamps){lampPost(b,[x,z],a,C);yield}
    for(const [i,j] of strings)bulbs(b,lamps[i],C+3.3,lamps[j],C+3.3,20,.7)
    for(const [x,z] of [[-1430.2,232.9],[-1430.2,237.2],[-1436.2,245.6],[-1436.2,253.6],[-1437,223]])mooring(b,[x,z],-.6,1.05)
    slack(b,[-1430.2,232.9],.8,[-1429.2,229.8],.55);slack(b,[-1430.2,237.2],.8,[-1430.2,241.4],.55);slack(b,[-1436.2,245.6],.8,[-1434.4,249.8],.6);slack(b,[-1437,223],.8,[-1435,225.6],.6)
    yield
    for(const [i,[x,z,r]] of [[-1494.6,224.4,1.1],[-1497.8,241.6,1.5],[-1503.6,228,1],[-1479.8,256.4,1.4],[-1466.2,257.7,1.1],[-1456,218.6,1.2]].entries())reeds(b,[x,z],-.05,r,18,i*9,1.3)
  },function*(b){
    // From the shore the island is a dark crown of trees with a row of lights under it.
    const lit=(x,z,y,s=.16,c=lamplight)=>b.box(x,z,s,s,y,s,c,0,89,89)
    for(const [x,z,a] of lamps)lampPost(b,[x,z],a,C,false)
    for(const [i,j] of strings)for(let k=1;k<4;k++)lit(lamps[i][0]+(lamps[j][0]-lamps[i][0])*k/4,lamps[i][1]+(lamps[j][1]-lamps[i][1])*k/4,C+2.9)
    for(const s of signs){for(const t of signs)lit(-1489.1+s*3.6,232.4+t*3.6,3.4,.2);lit(-1489.1+s*1.9,232.4+1.9,6.1);for(const t of signs)lit(-1471.8+s*3.4,239.55+t*4.4,C+2.8)}
    lit(-1489.1,234.7,1.5,.4,0xffc650);for(const x of [-3.7,0,3.7])lit(-1473.8+x,226.85,C+2.2,.2)
  }]
])
