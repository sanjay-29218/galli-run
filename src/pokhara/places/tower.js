// Sarangkot: the view tower on the summit, tea houses round its court and, on the mountain
// side, grassed steps where people sit in the dark and wait for the sun on Machapuchare.
// Tower outline from OpenStreetMap; the court and steps are my own arrangement (research/pokhara/ridge.md).
import {looseShoes,stall} from '../../places/devotion.js'
import {rect,slab,stairs,inside,length,white,steel,gold,tau,ring} from './site.js'
import {rings} from './rings.js'
import {pad,local,letter,board,flags,lungta,rail,along,bench,pot,solarLamp,teaHouse,table,stool,person,hash,staged,descent,triangles,signs,dark,pi} from './ridge.js'
const at=[-1942.7,-4050.7],a=.58,P=local(at,a),deck=rings[1237826953],H=8.1
const court=pad([P(-15,-8),P(15,-8),P(16,6),P(15,26),P(6,28),P(-6,28),P(-15,26),P(-16,6)],{slope:.85,over:.62})
// Seat rows down the north slope, and the walk with the rail below them.
const ROWS=4,deep=1.15,drop=.4,wide=12.4,gap=1.35,N=-8,foot=N-ROWS*deep
const walkway=pad([P(-wide,foot),P(-wide,foot-3.4),P(wide,foot-3.4),P(wide,foot)],{slope:1.05,level:()=>court.base()-ROWS*drop})
const lower=stairs(P(0,20),P(0,13),2.7,0,H/2,22),upper=stairs(P(0,11.6),P(0,4.6),2.7,H/2,H/2,22)
const south=descent(court,P,0,28,4.2),west=local([-1953,-4021],a)
function level(x,z){
  const [u,v]=P.back(x,z)
  if(inside(deck,x,z))return H
  if(Math.abs(u)<=1.35&&v>=11.6&&v<=13)return H/2
  const s=lower.floor(x,z)??upper.floor(x,z)
  if(s!==null)return s
  if(v<N&&v>foot&&Math.abs(u)<wide){
    if(Math.abs(u)<gap)return -drop/2*Math.ceil((N-v)/(deep/2)-1e-6)
    return -drop*Math.ceil((N-v)/deep-1e-6)
  }
  return null
}
function floor(x,z){
  let best=null
  const see=h=>{if(h!==null&&(best===null||h>best))best=h}
  const h=level(x,z)
  if(h!==null)see(court.at(x,z,h));else see(court.floor(x,z))
  see(walkway.floor(x,z));see(south.floor(x,z))
  return best
}
const houses=[ // frame, width, words, paint, roof
  [local(P(-11.4,9.4),a-pi/2),6.4,'lodge','lodgeEn',0x7fa9b8,0x8a3a2a],
  [local(P(-11.4,18.2),a-pi/2),6.4,'tea','teaEn',0xe3b36a,0x3f7259],
  [local(P(11.6,8.6),a+pi/2),6.4,'tea','teaEn',0xc9d3b0,0x35608a]
]
const tables=[[-7.6,8.2],[-7.8,11.2],[-7.4,17],[-7.7,20],[7.8,7.2],[7.6,10.4]],railEnds=[P(-wide+.2,foot-3.2),P(wide-.2,foot-3.2)]
const lamps=[[-12.8,24],[12.8,24],[13.6,-6.6],[-13.6,-6.6]]
const solids=[rect(P(0,-.4),3,3,a),
  ...signs.flatMap(s=>[rect(P(s*1.42,12.3),.14,15.4,a),rect(P(s*4.72,0),.16,9.5,a),rect(P(s*3.05,4.68),3.3,.16,a)]),rect(P(0,-4.7),9.5,.16,a),
  ...houses.map(([f,w])=>[f(-w/2,0),f(w/2,0),f(w/2,-4),f(-w/2,-4)]),...tables.map(p=>rect(P(...p),.86,.86,a)),
  ...along(railEnds,.16),...signs.map(s=>rect(P(s*(wide-.2),foot-1.7),.16,3.3,a)),...lamps.map(p=>rect(P(...p),.34,.34,a)),
  rect(P(11.3,15.6),1.1,2.2,a),rect(P(11.3,19),1.1,2.2,a),rect(P(-5.6,foot-2.75),3.4,.2,a),rect(P(4.6,24.6),2.8,.2,a),rect(P(-2.6,-3.9),1.9,.5,a)]
const concrete=0xddd8cc,trim=0x2f6d86
function body(b,near){
  const box=(u,v,w,d,y,h,c,id=50,top=id,k=1)=>b.box(...P(u,v),w,d,y,h,c,a,id,top,k)
  slab(b,deck,-.4,.55,0x9d968a,53,54);slab(b,deck,H/2-.28,.28,concrete,50,54);slab(b,deck,H-.3,.3,concrete,50,54)
  // Ground storey: stone piers and closed glazed shopfronts; above it a gallery with a dark room behind.
  box(0,0,8.9,8.9,.15,3.65,0xe9dcc0,50);box(0,-.3,6.2,6.4,H/2,3.8,0xd8c39a,50)
  for(const s of signs)for(const t of signs){box(4.42*s,4.42*t,.5,.5,.15,H-.45,white,50);box(4.42*s,4.42*t,.64,.64,.15,.9,0x8f887c,53)}
  for(let i=0;i<4;i++){
    const Q=local(at,a+i*pi/2),front=i===0,wall=(u,U,y,Y,k,c,id=64)=>b.wall(Q(u,k),Q(U,k),y,Y,c,id,1,1)
    for(const u of front?[-3.1,3.1]:[-2.9,0,2.9]){
      const w=front?1.0:1.18
      wall(u-w,u+w,.75,2.75,4.47,0x54707c);if(near){b.box(...Q(u,4.48),2*w+.16,.1,.66,.1,0x8f887c,Q.a,53,53);b.box(...Q(u,4.48),2*w+.16,.08,2.75,.09,trim,Q.a,50,50);for(const e of [-1,0,1])b.box(...Q(u+e*w,4.48),.06,.08,.75,2,trim,Q.a,50,50)}
      if(!front||near)wall(u-.8,u+.8,H/2+.85,H/2+2.7,i===2?3.52:i===0?2.92:3.12,0x46606c)
    }
    // Colour band under each floor, slim steel rail on the gallery and the deck.
    for(const y of [H/2,H])b.box(...Q(0,4.86),9.76,.07,y-.34,.4,trim,Q.a,50,50)
    if(near){
      const runs=front?[[-4.7,-1.42],[1.42,4.7]]:[[-4.7,4.7]]
      for(const [u,U] of runs){rail(b,[[Q(u,4.7),H],[Q(U,4.7),H]],near,{h:1.15,rows:4,gap:1.2});rail(b,[[Q(u,4.7),H/2],[Q(U,4.7),H/2]],near,{h:1.05,rows:3,gap:1.6,c:white})}
    }else b.wall(Q(-4.7,4.7),Q(4.7,4.7),H+.95,H+1.12,steel,56)
  }
  for(const [f,y,Y] of [[[20,13],0,H/2],[[11.6,4.6],H/2,H]])for(const s of signs){
    b.quad([[P(s*1.38,f[0]),-.1],[P(s*1.38,f[1]),-.1],[P(s*1.38,f[1]),Y-.03],[P(s*1.38,f[0]),y+.03]],0xe9dcc0,50,4,2)
    b.beam(P(s*1.38,f[0]),P(s*1.38,f[1]),y+.02,Y,.2,trim,50)
    rail(b,[[P(s*1.42,f[0]),y+.1],[P(s*1.42,f[1]),Y+.1]],near,{h:1,rows:3,gap:1.4})
  }
  lower.draw(b,near);upper.draw(b,near);box(0,12.3,2.76,1.44,-.1,H/2+.1,0xe9dcc0,50,54)
  if(near)for(const s of signs)rail(b,[[P(s*1.42,13),H/2],[P(s*1.42,11.6),H/2]],near,{h:1.1,rows:3})
  // Lookout cabin on the deck: a tin hat on four posts round the water tank room.
  box(0,-.4,3,3,H,2.3,white,50);if(near){b.wall(P(-.45,1.11),P(.45,1.11),H,H+2,0x2f6d86,50);b.wall(P(-1.2,-1.92),P(1.2,-1.92),H+.95,H+1.95,0x5d7884,64,2,1);letter(b,P,'height',0,1.13,H+2.04,.2,0x8a2320,1.6)}
  const eave=[P(-2.5,2.1),P(2.5,2.1),P(2.5,-2.9),P(-2.5,-2.9)],tip=P(0,-.4)
  eave.forEach((p,i)=>{const q=eave[(i+1)%4];b.quad([[p,H+2.35],[q,H+2.35],[tip,H+3.7],[tip,H+3.7]],0x9b3b2e,57,2,1.4);b.quad([[p,H+2.33],[q,H+2.33],[tip,H+2.5],[tip,H+2.5]],0xcfc8b8,50);b.beam(p,q,H+2.35,H+2.35,.12,0xe6ddca,50)})
  b.drum(...tip,H+3.6,.035,3.2,steel,56,.02,5)
  // Bulbs under the tin hat and over the gallery, for those who come before the sun.
  if(near){for(const [u,v] of [[-1.9,1.5],[1.9,1.5],[-1.9,-2.3],[1.9,-2.3]])b.blob(...P(u,v),H+2.22,.06,.08,.06,0xffdca8,89,6);for(const s of signs)for(const v of [-3.9,3.9])b.blob(...P(s*2.4,v),H-.4,.07,.09,.07,0xffdca8,89,6)}
  letter(b,P,'sarangkot',0,4.92,H-.31,.34,white,2.4)
  if(!near)return
  letter(b,P,'view',-3.1,4.92,H-.28,.25,white,2.6);letter(b,P,'viewEn',3.1,4.92,H-.27,.2,white,2.6)
  // The panorama on the north rail: range, snow and sky painted on tin. Two pay telescopes.
  const lean=(u,k)=>[P(u,-3.95-.28*k),H+.95+.42*k];b.quad([lean(-3.55,0),lean(-1.65,0),lean(-1.65,1),lean(-3.55,1)].reverse(),0x7fb0d8,50)
  const peak=[.3,.42,.38,.6,.5,.92,.48,.55,.7,.5,.62,.4,.3];for(let i=0;i<12;i++){const u=k=>-3.5+k*1.8/12,o=([p,y])=>[[p[0]+Math.sin(a)*-.012,p[1]+.012],y+.012];b.quad([o(lean(u(i),.04)),o(lean(u(i+1),.04)),o(lean(u(i+1),peak[i+1])),o(lean(u(i),peak[i]))],i%2?0xf5f7fa:0xdce6ef,50);b.quad([o(lean(u(i),.02)),o(lean(u(i+1),.02)),o(lean(u(i+1),.26+.06*(i%2))),o(lean(u(i),.32-.06*(i%2)))].map(([p,y])=>[[p[0]+Math.sin(a)*-.01,p[1]+.01],y+.01]),0x3f6b46,50)}
  for(const u of [-3.4,-1.8])b.box(...P(u,-4.05),.06,.06,H,1.0,dark,a,56,56)
  for(const u of [1.3,3.4]){const f=local(P(u,-4.15),a+.25*(u-2.3));b.lathe(...f(0,0),[[.2,H],[.2,H+.06],[.05,H+.1],[.05,H+1.12]],0x3f5866,56,8);b.box(...f(0,0),.3,.22,H+1.12,.2,0x3f5866,f.a,56,56);for(const s of signs){b.beam(f(s*.075,.2),f(s*.075,-.26),H+1.25,H+1.29,.11,0x567484,56)}}
  for(let i=0;i<3;i++)pot(b,P(-3.6+i*3.6,5.6),0,1.3)
}
function terraces(b,near){
  walkway.bank(b,near,0xdfe8cf)
  court.lay(b,()=>{
    for(let k=0;k<ROWS;k++){
      const v=N-k*deep,y=-drop*(k+1)
      for(const s of signs){
        const m=s*(wide+gap)/2,w=wide-gap
        b.box(...P(m,v-deep/2),w,deep,y-2.6,2.6,0xb3ac9e,a,53,45)
        if(near)b.box(...P(m,v+.17),w,.36,y+drop-.1,.125,hash(k+s)>.5?0xd2ccbf:0xc6c0b3,a,53,48)
        if(near)b.wall(P(m-w/2,v-.004),P(m+w/2,v-.004),y,y+drop,0xb9b2a4,53,w/2,.25)
      }
      for(let j=0;j<2;j++)b.box(...P(0,v-(j+.5)*deep/2),2*gap,deep/2,y+drop/2*(1-j)-2.6,2.6,j?0xc4bfb2:0xcfc9bb,a,53,54)
    }
  })
  walkway.lay(b,()=>{
    b.flat(walkway.rim,0,0xd6d0c2,54,triangles(walkway.rim),2);slab(b,rect(P(0,foot-3.3),2*wide+.2,.34,a),-1.6,1.72,0xa9a294,53,48)
    rail(b,[[P(-wide+.2,foot),0],[railEnds[0],.12],[railEnds[1],.12],[P(wide-.2,foot),0]],near,{h:1.02,c:0x3e7f97,rows:3,gap:1.9})
    if(!near)return
    board(b,P,-5.6,foot-2.75,0,3.2,1.25,.85,[['sarangkot',.44,.68],['height',.25,.3,0xf4d558],['viewEn',.13,.09]],0x1f4f7a)
    for(const u of [-10,2.6,9])bench(b,local(P(u,foot-1.0),a),0,0,0)
  })
}
function yard(b,near){
  court.bank(b,near,0xdfe8cf)
  court.lay(b,()=>{
    b.flat(court.rim,0,0xd9d2c4,60,triangles(court.rim),2.4)
    b.flat([P(-3,20.4),P(3,20.4),P(4,28),P(-4,28)],.03,0xcfcabd,54,undefined,1.6)
    south.draw(b,near)
    const edge=court.rim.map((p,i)=>[p,court.rim[(i+1)%court.rim.length]]).filter(([p,q])=>{const v=P.back(...p)[1],w=P.back(...q)[1];return !(v>27&&w>27)&&!(v<-7&&w<-7)})
    if(near)for(const l of edge)for(const q of along(l,.36))slab(b,q,-.5,.62,0xb7b0a2,53,48)
    for(const [f,w,s,e,c,t] of houses)teaHouse(b,f,0,near,{w,d:4,h:2.7,paint:c,tin:t,sign:s,signEn:e})
    for(const p of lamps)if(near)solarLamp(b,P(...p),0,a+pi*(p[1]>0))
    if(!near)return
    tables.forEach((p,i)=>{const f=local(P(...p),a+.15*(i%3-1));table(b,f,0,0,0,[0x3b7fa6,0xb5342a,0x3f7a57][i%3]);for(const [u,v] of [[-.8,.1],[.8,-.05],[.05,.82]])stool(b,f(u,v),0,[0xb5342a,0x2f6f9c,0xe0a83a][(i+(u>0))%3])})
    stall(b,local(P(11.3,15.6),a+pi/2),0,0,0,'cloth',3,'sheet');stall(b,local(P(11.3,19),a+pi/2),0,0,0,'beads',5,'sheet')
    board(b,local(P(4.6,24.6),a),0,0,0,2.6,1.25,.85,[['view',.3,.78],['viewEn',.19,.46,0xf4d558],['height',.18,.14]],0x245a3c)
    // Prayer flags fan out from the tower's mast to the lamps.
    const mast=P(0,-.4);for(const p of lamps)flags(b,mast,H+5.6,P(...p),4.7,near,.05,.42)
    ;[0x2f5a9e,0xeeeae0,0xc0352c,0x3c8a56,0xe9b52e].forEach((c,i)=>lungta(b,P(14.2,-5.4+i*1.5),0,5.8+.3*(i%2),c,a+.5))
    for(const [u,v] of [[-9,14],[-9,5.4],[9.2,4.8],[3.6,21],[-3.6,21]])pot(b,P(u,v),0,1.3)
    for(const u of [-6.2,6.4])bench(b,local(P(u,23.4),a+pi),0,0,0)
    b.lathe(...P(6.6,14),[[.3,0],[.34,.75],[.3,.78],[.28,.2]],0x3b7a58,56,10)
  })
}
const p=(...q)=>person(P,...q),rowSeat=(k,u,type='talk',o={})=>person(P,u,N-(k+1)*deep-.02,type,pi,{seat:.45,...o})
const visitors=[
  rowSeat(0,-9.2,'photo'),rowSeat(0,-6.1,'talk',{kind:'F02'}),rowSeat(0,-5.4,'tea',{kind:'M07'}),rowSeat(0,4.4,'phone'),rowSeat(0,8.8,'talk'),rowSeat(0,9.5,'listen'),
  rowSeat(1,-3.2,'tea'),rowSeat(1,-8,'photo',{kind:'F06'}),rowSeat(1,3,'photo'),rowSeat(1,6.6,'talk'),rowSeat(1,7.3,'tea',{kind:'F03'}),rowSeat(2,-6.6,'photo'),rowSeat(2,10.4,'call'),rowSeat(2,2.4,'tea',{kind:'M08'}),
  rowSeat(3,-10.3,'talk'),rowSeat(3,-9.6,'listen'),rowSeat(3,5.2,'photo'),rowSeat(3,-4.4,'phone'),rowSeat(3,8.2,'talk',{kind:'F05'}),
  ...[[-11,'photo'],[-8.3,'talk'],[-2.6,'photo'],[-1.7,'photo'],[-.6,'talk'],[1,'photo'],[4.7,'phone'],[6.1,'photo'],[7.2,'photo'],[11,'photo']].map(([u,t],i)=>p(u,foot-2.55-.1*(i%2),t,pi+.3*(hash(i)-.5))),
  p(-3.9,foot-1.3,'photo',.75),p(-5.6,foot-2.2,'talk',-.2),
  p(-2.9,-3.4,'photo',pi),p(1.3,-3.5,'read',pi),p(3.9,-2,'photo',pi+.6),p(4,1.2,'photo',-pi/2),p(-3.9,.6,'talk',2.2),p(-3.3,-.1,'talk',-.9),
  p(-7.6,7.4,'tea',0,{seat:.42,kind:'M03'}),p(-8.6,11.3,'tea',-pi/2,{seat:.42}),p(-7,11.1,'talk',pi/2,{seat:.42}),p(8.6,7.1,'tea',pi/2,{seat:.42}),p(7,7.3,'talk',-pi/2,{seat:.42}),
  p(-9.8,18.2,'talk',pi/2,{kind:'M08',night:true}),p(1.6,24.4,'call',.4),p(-1.2,26.4,'photo',pi),p(-2.1,25.8,'talk',pi-.5)
]
const trees=[]
for(const [u,v,k,s] of [[-13.6,3,'rose',1],[-13.9,1.4,'marigold',1],[14,2.6,'rose',1],[14,12.4,'shrub',.8],[-14.2,22.8,'shrub',.9],[13.4,22.2,'rose',1],[-9,14,'marigold',1],[-9,5.4,'rose',1],[9.2,4.8,'marigold',1],[3.6,21,'marigold',1],[-3.6,21,'rose',1]])trees.push([...P(u,v),k,s])
for(let i=0;i<3;i++)trees.push([...P(-3.6+i*3.6,5.6),i%2?'rose':'marigold',1])
for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){ // forest closes in behind and beside, and stays low towards the snow
  const g=hash(i*17.3+j*5.9),u=(i+.8*hash(i+j*11)-.4)*6.6,v=(j+.8*hash(i*7+j)-.4)*6.6,[x,z]=P(u,v),d=Math.hypot(u,v)
  if(d>56||g>.8||court.gap(x,z)<3.5||walkway.gap(x,z)<4||Math.abs(u)<4.5&&v>0||x<-1974&&z>-4066||z>-4000&&x<-1944||Math.hypot(x+1932,z+4011)<5||Math.hypot(x+1946,z+4024)<5)continue
  const view=v<foot&&Math.abs(u)<-v*1.1;if(view&&v>-34&&g>.35)continue
  trees.push([x,z,view?'shrub':['pine','camphor','silkoak','camphor','shrub'][Math.floor(g*59)%5],view?.8+.5*g:.5+.35*hash(g*91)])
}
const onCourt=fn=>(b,near)=>court.lay(b,()=>fn(b,near))
export const tower={name:'Sarangkot View Tower',ne:'सराङकोट दृश्यावलोकन केन्द्र',at,radius:56,far:2600,flood:[1,19],ids:[1237826953],
  stops:[[...P(0,24.4),'View stair'],[...P(0,foot-1.2),'Sunrise terrace']],solids,floor,trees,visitors,noStreetProps:(x,z,r=0)=>court.gap(x,z)<2+r||walkway.gap(x,z)<2+r,
  draw:staged([onCourt(body),terraces,yard])}
