import {ShapeUtils,Vector2} from 'three'
import {rings} from './rings.js'
import {site,rect} from './site.js'
import {frame,craft,pi,signs,tau,hash,dim,rod,text,board,bench,buffalo,parasol,table,cart,stool,layers,someone,iron,bamboo,clothes} from './lakeside-kit.js'
// The old paragliding landing by the lake: a grazed pitch with a lime target, cloth markers
// and wings in every state from just down to packed. The middle stays open for landings.
const ring=rings[197338918],at=[-1749.3,-1282.7],pole=[-1773,-1284],faces=ShapeUtils.triangulateShape(ring.map(p=>new Vector2(...p)),[]).flat()
const dyes=[[0xd8452f,0xf2ede0,0xe9a02c],[0x2a7fc0,0xf2ede0,0xe6c832],[0x3f9a58,0xe9e23c,0xf2ede0],[0x7a3f9a,0xf08a2a,0xf2ede0],[0xe0722a,0x2b3a5a,0xf2ede0],[0x1f9a9a,0xf2ede0,0xd8452f]]
// A wing of 34 cells. `lift` bends it into the arc it flies in, otherwise it lies on the grass.
function wing(b,p,a,c,{span=11,chord=2.7,y=.1,lift=0,near=true}={}){
  const f=frame(...p,a),n=near?34:10,m=near?4:1,half=span/2
  const plan=u=>[chord*.42*Math.sqrt(Math.max(0,1-.86*u*u)),-chord*.5*Math.sqrt(Math.max(0,1-.72*u**4))]
  const point=(u,t,puff)=>{
    const [lead,tail]=plan(u),v=lead+(tail-lead)*t,swell=puff*Math.sin(Math.min(1,t*1.15+.12)*pi)
    if(lift){const g=u*1.05,R=half/1.02;return [f(R*Math.sin(g)*(1+swell*.06),v),y+lift+R*(Math.cos(g)-1)+swell*.5]}
    return [f(u*half+.05*Math.sin(t*9+u*20),v+.12*Math.sin(u*11)),y+.02+swell*(.6+.7*hash(Math.round(u*17)+7))]
  }
  for(let j=0;j<n;j++){
    const u=2*j/n-1,v=u+2/n,k=Math.abs(j-n/2+.5)/n*2,col=k<.22?c[0]:k<.42?c[1]:k<.7?c[0]:c[2]
    for(let i=0;i<m;i++){
      const s=i/m,e=(i+1)/m,q=[point(u,s,.42),point(v,s,.42),point(v,e,.42),point(u,e,.42)],tone=dim(i===0&&near?dim(col,.86):col,j%2?1:.93)
      b.quad(q,tone,50,.3,.6);if(lift){const g=[point(u,e,.1),point(v,e,.1),point(v,s,.1),point(u,s,.1)];b.quad(g,dim(tone,.8),50,.3,.6)}
    }
  }
  if(!near)return
  const lines=lift?9:7
  for(let i=0;i<lines;i++){
    const u=(i/(lines-1)*2-1)*.92
    for(const t of [.12,.55]){
      const [q,h]=point(u,t,0),s=u<0?-1:1
      if(lift)b.beam(q,f(s*.22,.05),h,y+1.25,.012,0x3a3c40,50)
      else b.beam(q,f(s*.3+.1*u,chord*.5+4.6),h,.1,.014,0xb9b4a0,50)
    }
  }
}
// Harness on the grass: seat shell, straps, helmet, the reserve's red handle.
function harness(b,p,a,i){
  const f=frame(...p,a),c=[0x2c3036,0x3a4a5e,0x5a2f2c][i%3];b.blob(...f(0,0),.2,.3,.2,.42,c,50,9,a);b.blob(...f(0,-.26),.42,.27,.3,.15,dim(c,1.25),50,8,a)
  for(const s of signs)b.beam(f(s*.2,-.2),f(s*.26,.5),.6,.12,.05,0x1f2226,50);b.blob(...f(.62,.2),.13,.13,.14,.16,[0xe9e4d8,0xd8452f,0x2a7fc0][i%3],50,9);b.box(...f(.28,.1),.05,.12,.22,.07,0xd8342a,a,50,50)
}
// A canopy gathered over the arm and let down: cells like petals, lines in a loose plait.
function bunch(b,p,a,c,seed){for(let k=0;k<22;k++){const t=hash(seed+k)*tau,r=.75*Math.sqrt(hash(seed+k*3)),f=frame(p[0]+r*Math.cos(t)*1.2,p[1]+r*Math.sin(t),hash(k+seed)*6);b.blob(...f(0,0),.14+.3*(1-r)*hash(k),.4,.16,.2,dim(c[k%3],.85+.25*hash(k*5)),50,7,hash(k)*6)}}
// Folded in a long concertina, ready to be rolled into its sack.
function folded(b,p,a,c){const f=frame(...p,a);for(let k=0;k<13;k++)b.box(...f(.05*Math.sin(k*2.2),-1.3+k*.2),.62,.19,.07,.13+.04*(k%2),dim(c[(k>>1)%3],.9+.14*(k%2)),a+.05*Math.sin(k),50,50,.9)}
function pack(b,p,a,i){const f=frame(...p,a),c=[0x2a5f9a,0xb8392c,0x3a3f46,0x2f7a56][i%4];b.blob(...f(0,0),.42,.3,.44,.24,c,50,10,a);b.box(...f(0,.2),.34,.12,.2,.34,dim(c,.75),a,50,50,.9);for(const s of signs)b.beam(f(s*.13,-.25),f(s*.15,-.27),.16,.72,.06,0x202326,50);b.beam(f(-.29,.02),f(.29,.02),.5,.5,.03,0xe0ddd2,50)}
function shade(b,f,near,c,w=4.2,d=3.2){
  const top=[f(0,0),3.05],E=(u,v)=>[f(u*(w/2+.25),v*(d/2+.25)),2.25]
  for(const [p,q] of [[[-1,1],[1,1]],[[1,1],[1,-1]],[[1,-1],[-1,-1]],[[-1,-1],[-1,1]]]){
    const m=near?5:1;for(let i=0;i<m;i++){const e=t=>{const [h,y]=E(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t);return [h,y-.07*Math.sin(t*pi)]},A=e(i/m),B=e((i+1)/m);b.quad([A,B,top,top],i%2?c:dim(c,.92),50,1,1);b.quad([[A[0],A[1]-.24],[B[0],B[1]-.24],B,A],i%2?0xf0ebdf:c,50)}
    b.quad([[E(...q)[0],2.21],[E(...p)[0],2.21],[top[0],2.98],[top[0],2.98]],dim(c,.6),50)
    if(near){rod(b,f(p[0]*w/2,p[1]*d/2),0,f(p[0]*w/2,p[1]*d/2),2.25,.035,0xc9ccca,56,.035,6);b.beam(f(p[0]*w/2,p[1]*d/2),f(p[0]*(w/2+.9),p[1]*(d/2+.8)),2.2,.03,.014,0xb9a27a,50)}
  }
}
const down=[[[-1722,-1289],2.4,0],[[-1771.5,-1266],-.5,1],[[-1731,-1271.8],-2.1,3],[[-1727.5,-1296.6],-.35,5],[[-1780.5,-1290.5],.9,2]],bunches=[[[-1716.5,-1300.8],2],[[-1764,-1297.6],4]],rolls=[[[-1708.6,-1297.5],1.1,5],[[-1760.6,-1300.4],.3,2]]
const tents=[[frame(-1712,-1306.4,-.3),0x2f74a8],[frame(-1752,-1302.6,-.12),0xc9452f],[frame(-1744.8,-1303.8,-.1),0xe0a93a]],kite=[-1788,-1271.5]
// Flagged corners of the landing strip, wind ribbons on canes.
const flags=[[-1735,-1272.5],[-1765.5,-1271.5],[-1735.5,-1294.6],[-1765,-1294]]
function* draw(b,near){
  b.flat(ring,.06,0xf1f0da,45,faces,2.5)
  // Grass worn to earth where feet and wings come down, in ragged patches.
  for(const [k,[x,z,r]] of [[-1749.3,-1282.7,4.6],[-1744,-1279,2.6],[-1756,-1287,3],[-1712,-1301,3.4],[-1749,-1299.4,3.6],[-1728,-1284,2.2],[-1770,-1289,2.4]].entries()){
    const n=near?16:8,P=i=>{const t=i*tau/n,R=r*(.62+.55*hash(k*31+i%n));return [x+R*1.25*Math.cos(t),z+R*Math.sin(t)]}
    for(let i=0;i<n;i++){b.vert(P(i),.068,0x9faea8,63,...P(i).map(v=>v/2.2));b.vert(P(i+1),.068,0x9faea8,63,...P(i+1).map(v=>v/2.2));b.vert([x,z],.068,0xc9bda0,63,x/2.2,z/2.2)}
  }
  // Target: three rings of lime and a cross of red cloth.
  for(const [r,w] of [[8,.32],[4.2,.28],[1.5,.22]]){const n=near?44:16;for(let i=0;i<n;i++){if(near&&hash(i+r)>.93)continue;const P=(t,e)=>[at[0]+(r+e+.05*Math.sin(t*9))*Math.cos(t),at[1]+(r+e+.05*Math.sin(t*9))*Math.sin(t)],t=i*tau/n,u=t+tau/n;b.quad([[P(t,-w/2),.078],[P(u,-w/2),.078],[P(u,w/2),.078],[P(t,w/2),.078]],dim(0xefece2,.88+.15*hash(i*3+r)),50,.5,.2)}}
  const C=frame(...at,.35);for(const s of [0,pi/2]){const g=frame(...at,.35+s);b.quad([[g(-1.05,-.2),.086+s*.004],[g(1.05,-.2),.086+s*.004],[g(1.05,.2),.086+s*.004],[g(-1.05,.2),.086+s*.004]],0xd2402f,50,1,.3)}
  if(near)for(let k=0;k<4;k++)b.blob(...C(1.05*Math.cos(k*pi/2),1.05*Math.sin(k*pi/2)),.1,.05,.04,.05,0x9a9488,53,6)
  // Windsock: tapering cloth hoops, a little life in it.
  const [x,z]=pole;rod(b,pole,0,pole,5.4,.05,0xe4e2da,56,.03,7);if(near)for(let k=0;k<3;k++){const t=k*2.1;b.beam([x,z],[x+1.7*Math.cos(t),z+1.7*Math.sin(t)],3.6,.03,.012,0x55585a,56)}
  const hoop=(j,k)=>[[x+.05+j*.36,z+(.34-j*.034)*Math.cos(k)+.03*j*Math.sin(j)],5.2-.03*j*j+(.34-j*.034)*Math.sin(k)],N=near?10:5
  for(let i=0;i<7;i++)for(let k=0;k<N;k++){const a=k*tau/N,t=a+tau/N;b.quad([hoop(i,a),hoop(i+1,a),hoop(i+1,t),hoop(i,t)],i%2?0xf0ece2:0xe2572a,50)}
  if(near)yield
  tents.forEach(([f,c])=>shade(b,f,near,c))
  if(!near)return
  for(const [i,q] of flags.entries()){rod(b,q,0,[q[0]+.05,q[1]],2.3,.02,bamboo,50,.012,5);b.quad([[[q[0]+.05,q[1]],1.95],[[q[0]+.75,q[1]+.12],1.8+.1*Math.sin(i)],[[q[0]+.8,q[1]+.1],2.05],[[q[0]+.05,q[1]],2.28]],i%2?0xe2572a:0xe9c832,50)}
}
const F=(p,a=0)=>frame(...p,a)
export const landing=site('Phewa Landing','फेवा अवतरण स्थल',at,97,[-1740,-1294,'Field'],b=>b,{
  solids:[rect(pole,.15,.15),...tents.flatMap(([f])=>signs.flatMap(s=>signs.map(t=>rect(f(s*2.1,t*1.6),.14,.14)))),rect(tents[1][0](0,-.3),2.2,.8,tents[1][0].a),rect([-1702.5,-1305.5],1.7,.9,-.3)],
  trees:[[-1690,-1318.6,'camphor',1.25],[-1702,-1316,'pipal',1.3],[-1719.5,-1314.4,'silkoak',1.05],[-1737,-1311,'camphor',1.2],[-1757,-1307.8,'jacaranda',1.05],[-1775,-1303.6,'pipal',1.25],[-1790,-1300.4,'camphor',1.1],[-1806,-1284,'palm',1.1],[-1818,-1270.5,'camphor',1.15],[-1676,-1309,'silkoak',1.1]],
  visitors:[...down.flatMap(([p,a],i)=>[someone(F(p,a),.6,5.3,'touch',{turn:pi}),someone(F(p,a),-6.1,.4,'call',{turn:-pi/2}),...(i?[]:[someone(F(p,a),1.8,5.5,'photo',{turn:pi*.8})])]),
    ...bunches.map(([p],i)=>someone(F(p,i),0,1.25,'sort',{turn:pi})),...rolls.flatMap(([p,a])=>[someone(F(p,a),.75,-.6,'touch',{turn:pi/2}),someone(F(p,a),-.75,.7,'sort',{turn:-pi/2})]),
    someone(F(kite,2.6),0,.35,'call'),someone(tents[1][0],-.5,-1.1,'phone',{seat:.44,stool:true}),someone(tents[1][0],.5,1.1,'talk',{turn:pi}),someone(tents[0][0],.8,.9,'listen',{turn:2}),someone(tents[0][0],-.6,1.2,'tea',{turn:-1}),
    someone(tents[2][0],0,.4,'phone'),someone(tents[2][0],1.1,.8,'talk',{turn:-.6}),someone(F([-1702.5,-1305.5],-.3),.2,-1,'sort'),someone(F([-1702.5,-1305.5],-.3),-.3,1.3,'call',{turn:pi}),someone(F([-1739,-1297]),0,0,'photo',{turn:.4}),someone(F([-1737.6,-1297.4]),0,0,'photo',{turn:.1})]
})
landing.draw=(b,near)=>{for(const _ of draw(b,near)){}};landing.draw.steps=(b,near)=>draw(b,near)
layers(landing,[
  // Wings on the grass, one pilot playing his in the breeze off the lake.
  [[-1755,-1283],48,70,function*(b){
    for(const [p,a,i] of down){wing(b,p,a,dyes[i]);harness(b,F(p,a)(0,6),a+pi,i);yield}
    wing(b,kite,2.6,dyes[4],{lift:6.4,span:9.4,chord:2.3,y:0});yield
    for(const [p,i] of bunches){bunch(b,p,0,dyes[i],i*9);harness(b,[p[0]+1.7,p[1]+.6],i,i);yield}
    for(const [p,a,i] of rolls)folded(b,p,a,dyes[i])
  },function*(b){for(const [p,a,i] of down)wing(b,p,a,dyes[i],{near:false});wing(b,kite,2.6,dyes[4],{lift:6.4,span:9.4,chord:2.3,y:0,near:false})}],
  // Under the shades: radio table, sacks in a row, tea, the board.
  [[-1732,-1303],36,42,function*(b){
    const f=tents[1][0],{box}=craft(b,f);box(0,-.3,2.1,.7,.72,.04,0xb08a5c,50);for(const s of signs)for(const t of signs)box(s*.95,-.3+t*.28,.05,.05,0,.72,iron,56)
    box(-.6,-.35,.26,.18,.76,.2,0x26292c,50);rod(b,f(-.5,-.4),.96,f(-.5,-.4),1.5,.008,iron,56,.004,4);b.drum(...f(.3,-.3),.76,.05,.24,0x3f7ab0,50,.05,8);box(.7,-.3,.34,.24,.76,.02,0xf0ead8,50);stool(b,f,-.5,-1.1,.02,0xa8443a);stool(b,f,.6,-1.15,.02,0x2f6f9a)
    yield
    for(let i=0;i<7;i++)pack(b,tents[0][0](-1.7+.62*i,-.9+.2*(i%2)),tents[0][0].a+.2*Math.sin(i*3),i);bench(b,tents[0][0],-.4,.7,.02,2);for(let i=0;i<4;i++)pack(b,tents[2][0](-1.4+.66*i,-.8),.1*i,i+2);harness(b,tents[2][0](1.4,.2),.6,1);yield
    board(b,frame(-1735.4,-1299.6,-.1),'अवतरण क्षेत्र',0,0,1.35,2.8,0xd2452f,0xf6ecd2,{sub:'TANDEM LANDING',legs:1.3});board(b,frame(-1706.6,-1310.2,-.3),'प्याराग्लाइडिङ',0,0,2.1,3.4,0x2a6f9a,0xf6ecd2,{legs:2.05});yield
    const g=frame(-1702.5,-1305.5,-.3);cart(b,g,3,1);stool(b,g,1.3,.2,.02,0x3f7f5a);stool(b,g,1.7,.7,.02,0xa8443a);board(b,g,'चिया',-1.6,.2,.8,.8,0xb33a2e,0xf6ecd2,{legs:.75})
  }],
  // The owners of the pitch the rest of the day.
  [[-1806,-1268],18,42,function*(b){for(const [i,[x,z,a,p]] of [[-1803,-1262,1,0],[-1809,-1266,2.7,1],[-1799.6,-1267.4,-.6,1],[-1812,-1259.6,.2,0]].entries()){buffalo(b,x,z,a,.05,p,i);yield}}]
])
