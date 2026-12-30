import {frame,edges,length,mix,white,steel,rect} from './site.js'
import {rings} from './rings.js'
import {sitesOf} from './outlines.js'
import {pavers,tarmac,stripe,bays,guard,nepal,bin,cart,flood,cones,kerb,pot,TAR} from './grounds.js'
import {boxes,oblong,lay,sign,board,bench,person,windows,fence,ink,stone,PI,cos,sin,abs,max,min,hypot,atan2,floor} from './kit.js'
// Pokhara Rangasala: eight red lanes, terraces on four sides, folded white roof in the west.
const C=[2252,570.5],row=1.4,lift=.58,at=C
// Each terrace is a line of columns running back from the field: point at distance d.
const line=(x,dir,z0,z1,n)=>Array.from({length:n+1},(_,i)=>{const z=z0+(z1-z0)*i/n;return d=>[x+dir*d,z]})
const arc=(cz,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const t=a0+(a1-a0)*i/n;return d=>[C[0]+(57+d)*cos(t),cz+(57+d)*sin(t)]})
const stands=[{rows:11,path:line(2195,-1,514,627,14),c:0xd4cfc2,main:true},{rows:9,path:line(2309.4,1,623,514,12),c:0xcac5b7},{rows:9,path:arc(530,-2.44,-.7,18),c:0xcac5b7},{rows:9,path:arc(611,.7,2.44,18),c:0xcac5b7}]
const paint=[0xc83a30,0x33466e,0xc83a30,0xc83a30,0x33466e]
function terrace(b,s,near){
  const n=s.path.length-1,step=near?1:s.rows
  for(let i=0;i<n;i++){
    const p=s.path[i],q=s.path[i+1],high=s.rows*lift,deep=s.rows*row
    if(near)for(let r=0;r<s.rows;r++){
      const c=s.main&&i%7!==3&&r>1?paint[floor(i/3)%5]:s.c,y=r*lift
      b.wall(p(r*row),q(r*row),y,y+lift,0xb9b4a6,49,4,.4);b.quad([[p(r*row),y+lift],[q(r*row),y+lift],[q(r*row+row),y+lift],[p(r*row+row),y+lift]],s.c,48,3,.6)
      if(s.main&&i%7!==3&&r>1){// Moulded seats, red and navy, one by one.
        const at=d=>[p(r*row+d),q(r*row+d)],[A,B]=at(.72),[S,T]=at(1.12),[U,V]=at(1.2),m=13,h=y+lift+.4
        for(let k=0;k<m;k++){const t=(k+.12)/m,e=(k+.88)/m;b.quad([[mix(A,B,t),h],[mix(A,B,e),h],[mix(S,T,e),h-.04],[mix(S,T,t),h-.04]],c,50);b.quad([[mix(S,T,t),h-.04],[mix(S,T,e),h-.04],[mix(U,V,e),h+.4],[mix(U,V,t),h+.4]],c,50);b.quad([[mix(A,B,t),h],[mix(A,B,e),h],[mix(A,B,e),h-.12],[mix(A,B,t),h-.12]],c,50)}}
    }else b.quad([[p(0),0],[q(0),0],[q(deep),high],[p(deep),high]],s.main?paint[floor(i/3)%5]:s.c,49,4,8)
    b.wall(p(deep),q(deep),-.8,high+1.1,i%2?0xe5dfcf:0xd8d1bf,50,3,2);if(near)b.beam(p(deep-.1),q(deep-.1),high+1.1,high+1.1,.24,0x2f63b5,50)
    if(near){const m=mix(p(deep),q(deep),.5),t=atan2(q(deep)[1]-p(deep)[1],q(deep)[0]-p(deep)[0]);b.box(...p(deep+.2),.5,.6,-.6,high+1.6,white,t,50,50)
      if(!s.main)b.box(...m,3.2,.16,1.1,1.5,0x6d8792,t,64,50)}
  }
  for(const k of [0,n]){
    const p=s.path[k],high=s.rows*lift,deep=s.rows*row
    if(near)for(let r=0;r<s.rows;r++)b.wall(p(r*row),p(r*row+row),-.5,(r+1)*lift,0xb9b4a6,49,.6,2)
    else b.quad([[p(0),0],[p(deep),0],[p(deep),high],[p(0),0]],0xb9b4a6,49,4,2)
  }
}
const oval=(r,h,n)=>[...Array.from({length:n+1},(_,i)=>[C[0]+r*cos(PI+i*PI/n),C[1]-h+r*sin(PI+i*PI/n)]),...Array.from({length:n+1},(_,i)=>[C[0]+r*cos(i*PI/n),C[1]+h+r*sin(i*PI/n)])]
const H=42.2
function field(b,near){
  const n=near?20:9,out=oval(46.4,H,n),inn=oval(36.5,H,n),k=out.length
  for(let i=0;i<k;i++){const j=(i+1)%k;lay(b,[out[i],out[j],inn[j],inn[i]],near?.075:.14,0xa8513f,47,2.4,[0,1,2,0,2,3])}
  if(near)for(let l=0;l<=8;l++){const w=oval(46.3-l*1.22,H,n);for(let i=0;i<k;i++){const p=w[i],q=w[(i+1)%k],m=length(p,q),nx=-(q[1]-p[1])/m*.075,nz=(q[0]-p[0])/m*.075;lay(b,[[p[0]-nx,p[1]-nz],[q[0]-nx,q[1]-nz],[q[0]+nx,q[1]+nz],[p[0]+nx,p[1]+nz]],.115,0xcd9384,50,3,[0,1,2,0,2,3])}}
  lay(b,oval(36.4,H,near?14:8),near?.05:.1,0x8fae66,45,4)
  // Mown stripes and the lines of the pitch, 68 x 100.
  const P=frame(C,0),line=(u,v,w,d)=>lay(b,oblong(P,u,v,w,d),near?.135:.24,0xc3d3ac,50,3,[0,1,2,0,2,3])
  for(let i=0;i<10;i++)lay(b,oblong(P,0,-45+i*10,62,10),near?.09:.17,i%2?0x86a854:0x6f9348,45,4,[0,1,2,0,2,3])
  for(const s of [-1,1]){line(s*31,0,.17,100);line(0,s*50,62,.17);line(0,s*33.5,40.3,.17);line(0,s*44.5,18.3,.17);if(near)for(const e of [-1,1]){line(e*20.15,s*41.8,.12,16.5);line(e*9.15,s*47.2,.12,5.5)}}
  line(0,0,62,.17);if(near)for(let i=0;i<24;i++){const p=[C[0]+9.15*cos(i*PI/12),C[1]+9.15*sin(i*PI/12)],q=[C[0]+9.15*cos((i+1)*PI/12),C[1]+9.15*sin((i+1)*PI/12)];b.beam(p,q,.12,.12,.09,0xf4f3ec,50)}
  if(!near)return
  for(const s of [-1,1]){
    for(const e of [-1,1]){b.drum(...P(e*3.66,s*50),0,.06,2.44,white,56,.06,8);b.beam(P(e*3.66,s*50),P(e*3.4,s*51.8),2.44,.1,.04,white,56)}
    b.beam(P(-3.7,s*50),P(3.7,s*50),2.44,2.44,.12,white,56)
    for(let i=0;i<=12;i++)b.beam(P(-3.6+i*.6,s*50),P(-3.4+i*.566,s*51.8),2.44,.06,.012,0xdfe3e0,50);for(let j=0;j<5;j++)b.beam(P(-3.6,s*(50+j*.38)),P(3.6,s*(50+j*.38)),2.4-j*.5,2.4-j*.5,.012,0xdfe3e0,50)
    // Covered team benches.
    const D=frame([2212.8,570+s*9],0),K=boxes(b,D,0);K(-.9,0,.1,6,0,2,0xd9e2e4,50);b.quad([[D(-1,-3),2],[D(-1,3),2],[D(.7,3),2.3],[D(.7,-3),2.3]],0x2f63b5,57,3,1);K(-.4,0,.45,5.6,.4,.07,s>0?0xc8372e:0x2f63b5)
  }
  for(let i=0;i<6;i++){b.box(2207.4+i*1.22,606,.9,.05,.82,.09,i%2?0xf2efe6:0x2b2d2f,0);for(const e of [-1,1])b.box(2207.4+i*1.22+e*.42,606.1,.05,.5,0,.85,steel,0,56,56)}
}
function roof(b,near){
  // Steel trees hold a pleated white canopy over the main stand.
  const bays=9,w=112/bays
  for(let i=0;i<bays;i++){
    const z=514.5+i*w,B=2177.2,F=2200.5,mid=z+w/2
    for(const [p,q,y0,y1] of [[z,mid,0,2.3],[mid,z+w,2.3,0]])b.quad([[[B,p],11.4+y0],[[F,p],13.6+y0],[[F,q],13.6+y1],[[B,q],11.4+y1]],0xf4f5f2,57,10,3)
    if(!near)continue
    for(const [p,q,y0,y1] of [[z,mid,0,2.3],[mid,z+w,2.3,0]])b.quad([[[B,p],11.3+y0],[[F,p],13.5+y0],[[F,q],13.5+y1],[[B,q],11.3+y1]],0xd9dedf,57,10,3)
    b.beam([F,z],[F,mid],13.6,15.9,.3,white,56);b.beam([F,mid],[F,z+w],15.9,13.6,.3,white,56)
  }
  for(let i=0;i<=bays;i++){
    const z=514.5+i*w
    b.beam([2180.4,z],[2179.2,z],0,11.5,.45,0xeef0ee,56)
    b.beam([2179.6,z],[2200.5,z],11,13.4,.28,0xeef0ee,56)
    if(!near)continue
    b.beam([2180,z],[2190,z],6.5,12.1,.24,0xeef0ee,56);b.beam([2179.3,z],[2195,z],9.2,12.6,.16,0xeef0ee,56)
    for(let k=0;k<6;k++)b.beam([2181+k*2.9,z],[2182.5+k*2.9,z],9.6+k*.62,11.2+k*.31,.1,0xeef0ee,56)
  }
}
function street(b,near){
  // Front towards the road: offices behind blue glass under the terrace, name over the gate.
  const x=2179.4,P=frame([x,570.5],PI/2),B=boxes(b,P,PI/2) // +v looks west
  B(0,1.9,30,3.8,-.6,8.1,0xeee8da,50,48);B(0,1.9,31,4.6,7.5,.35,white)
  for(const y of [1.1,4.5])windows(b,P(15,3.84),P(-15,3.84),y,1.9,near?10:5,near?2.1:5,near)
  B(0,4.4,6.4,1.6,-.4,3.7,0x2c4f86);B(0,5.25,4.6,.1,0,2.8,0x56707c,64)
  if(!near)return
  B(0,4.2,15.6,.3,7.9,2.1,0x2c4f86)
  sign(b,'पोखरा रंगशाला',(l,y)=>[P(l,4.38),8.95+y],.86,white);sign(b,'POKHARA RANGASALA',(l,y)=>[P(l,4.38),8.12+y],.6,0xf6d23c)
  for(const s of [-1,1])for(let i=0;i<3;i++){const p=P(s*(10+i*2.2),9);b.drum(...p,0,.05,8.5,0xc9ced0,56,.035,6);const [c]=[[0xc8372e,0x2f63b5,0xf2efe6][i]];b.quad([[p,7.4],[[p[0]+.2,p[1]+1.5],7.3],[[p[0]+.2,p[1]+1.5],8.2],[p,8.4]],c,50)}
  board(b,frame([2262,458],PI),PI,0,-.4,6.6,14,4.4,0x20262a,[['POKHARA RANGASALA',0xf6d23c,.4],['2',0xf4f1e8,.6]],-1)
}
// The street side: paving with trees in pits, ticket windows, parked bikes, the yellow gate over the lane.
const booths=[[2168.4,602],[2168.4,541]],gateAt=[2128,637.6],masts=[[2189,478,.9],[2316,478,-.9],[2190.6,647.4,2.3],[2316,664,-2.3]]
const boards=[[0x24407c,'POKHARA RANGASALA'],[0xb8322d,'POKHARA'],[0xf0ead8,'WELCOME'],[0x2f7a4f,'POKHARA RANGASALA']]
function around(b,near){
  for(const [x,z,t] of masts)flood(b,[x,z],30,t,near)
  pavers(b,[[2162.3,520],[2177.2,520],[2177.2,625],[2162.3,625]],0xcfc8ba)
  const F=frame(gateAt,-PI/2),K=boxes(b,F,-PI/2)
  for(const s of [-1,1]){K(s*4,0,1.1,1.1,-.4,5.8,0xe0a93c,50);K(s*5,0,.8,.8,-.4,4.6,0x2f3a5c,50);K(s*4,0,1.4,1.4,5.4,.18,0xf2ead6,48)}
  K(0,0,10.6,.7,4.6,1.35,0x2f3a5c,50);for(const s of [-1,1])board(b,F,-PI/2,0,s*.32,4.68,8.6,1.2,0x2f3a5c,[['पोखरा रंगशाला',white,.62]],s,near)
  if(!near)return
  for(const s of [-1,1]){const p=F(s*4,0);b.drum(...p,5.5,.04,2.6,0x6a5a48,30,.03,5);b.quad([[p,7.2],[[p[0]+1.3,p[1]+.3],7.6],[[p[0]+1.3,p[1]+.3],7.6],[p,8]],0xc8372e,50)}
  kerb(b,[[2162.3,520],[2162.3,625]],near)
  for(const [i,p] of booths.entries()){
    const Q=frame(p,PI/2),B=boxes(b,Q,PI/2);B(0,0,3.4,2.2,-.3,2.8,0xf0e6cc,50);B(0,.3,4,3.4,2.5,.14,0x2c4f86,57);for(const s of [-1,1]){B(s*.8,1.12,1,.05,1.05,.75,0x2f3a42,50);for(let k=-2;k<=2;k++)B(s*.8+k*.19,1.16,.03,.03,1.05,.75,white,56);B(s*.8,1.26,1.2,.35,.98,.06,0xc9c5ba,48)}
    board(b,Q,PI/2,0,1.1,2,2.8,.44,0x2c4f86,[['TICKETS',white,.7]],1)
    for(let k=0;k<3;k++)b.beam(Q(-1.8+k*1.8,1.6),Q(-1.8+k*1.8,4.4),.95,.95,.05,steel,56),[1.6,3,4.4].forEach(v=>B(-1.8+k*1.8,v,.05,.05,0,.95,steel,56))
  }
  const S=frame([2166.4,584],PI/2);bays(b,S,PI/2,-7.6,-3.4,10,near,{pitch:.95,depth:2,stops:false})
  cart(b,frame([2166,552],-PI/2),-PI/2,0,0,near,0);cart(b,frame([2165.6,556],-PI/2),-PI/2,0,0,near,3)
  for(const p of [[2170,548],[2170,594],[2202.4,540],[2202.4,602]])bin(b,p,near);nepal(b,[2166,570.5],12,near,1.5)
  // Painted hoardings along the bends, sprint cones, corner flags, a rail in front of the terraces.
  for(const [cz,s] of [[C[1]-H,-1],[C[1]+H,1]])for(let i=0;i<6;i++){const t=s*(PI*.2+i*PI*.12),p=[C[0]+34.6*cos(t),cz+34.6*sin(t)],T=t-PI/2,[c,w]=boards[(i+(s>0?2:0))%4];board(b,frame(p,T),T,0,0,.12,5.6,.95,c,[[w,c===0xf0ead8?0x2f3a5c:white,.6]],s>0?-1:-1)}
  cones(b,(u,v)=>[u,v],Array.from({length:16},(_,i)=>[2214.6+.02*i,536+i*4.4]))
  for(const s of [-1,1])for(const e of [-1,1]){const p=[C[0]+s*31,C[1]+e*50];b.drum(...p,0,.02,1.5,white,50,.02,5);b.quad([[p,1.15],[[p[0]+.4,p[1]],1.2],[[p[0]+.4,p[1]],1.5],[p,1.5]],0xc8372e,50)}
  for(const s of stands){const n=s.path.length-1;for(let i=0;i<n;i++)if(i%5!==2)fence(b,s.path[i](-.7),s.path[i+1](-.7),1,0xc9ced0,true,2.6)}
}
const hallAt=[2127.5,453.5],ha=.228,S=frame(hallAt,ha)
function sports(b,near){
  // Covered hall: a dark red barrel over cream walls.
  const n=near?14:7,w=72.2,d=44,Y=t=>7.2+6.2*sin(t*PI)**.8,V=t=>-d/2-.8+(d+1.6)*t,B=boxes(b,S,ha)
  edges(oblong(S,0,0,w,d),(p,q)=>b.wall(p,q,-.8,7.6,0xe9dfc8,50,length(p,q)/3,3))
  for(let i=0;i<n;i++){const s=i/n,t=(i+1)/n;b.quad([[S(-w/2-1,V(s)),Y(s)],[S(w/2+1,V(s)),Y(s)],[S(w/2+1,V(t)),Y(t)],[S(-w/2-1,V(t)),Y(t)]],0x83332f,57,36,2);for(const e of [-1,1])b.quad([[S(e*w/2,V(s)),7],[S(e*w/2,V(t)),7],[S(e*w/2,V(t)),Y(t)-.04],[S(e*w/2,V(s)),Y(s)-.04]],0xd9cdb4,57,1.6,2)}
  for(const s of [-1,1])windows(b,S(-s*w/2,s*(d/2+.04)),S(s*w/2,s*(d/2+.04)),4.6,1.6,near?14:7,near?3.4:8,near)
  B(w/2+1.6,0,3.4,13,-.4,4.2,0x83332f,50,57);B(w/2+3.4,0,.1,8,0,2.9,0x56707c,64)
}
const wide=(s,x,z)=>{ // walkable rows, two short steps to a tread
  let d;if(s===stands[0])d=abs(z-570.5)<56.4?2195-x:-1;else if(s===stands[1])d=abs(z-568.5)<54.4?x-2309.4:-1
  else{const c=s===stands[2]?530:611,t=atan2(z-c,x-C[0]);d=abs(abs(t)-1.57)<.87&&(t<0)===(c===530)?hypot(x-C[0],z-c)-57:-1}
  if(d<0||d>s.rows*row)return null
  const k=floor(d/row);return lift*k+(d-k*row<.3?lift/2:lift)
}
const back=s=>{const n=s.path.length-1,d=s.rows*row;return s.path.slice(0,n).map((p,i)=>[p(d),s.path[i+1](d),s.path[i+1](d+.7),p(d+.7)])}
const main={name:'Pokhara Rangasala',at:C,radius:121,far:1500,flood:[7,104],draw(b,near){field(b,near);for(const s of stands)terrace(b,s,near);roof(b,near);street(b,near);around(b,near)}}
const hall={name:'Pokhara Rangasala',at:hallAt,radius:50,far:1200,draw:sports}
export const stadium={name:'Pokhara Rangasala',ne:'पोखरा रंगशाला',at,radius:176,far:1500,flood:[7,104,...C],ids:['standW','standN','standS','standE','sportsHall'].map(k=>sitesOf[k][0]),sections:[main,hall],
  draw(b,near){main.draw(b,near);hall.draw(b,near)},
  solids:[...stands.flatMap(back),oblong(frame([2179.4,570.5],PI/2),0,2.7,30,5.2),oblong(S,1.6,0,75,44),...booths.map(p=>rect(p,2.2,3.4)),...[-1,1].map(s=>rect(frame(gateAt,-PI/2)(s*4.5,0),1.2,2)),...masts.map(([x,z])=>rect([x,z],1.7,1.7))],
  floor(x,z){for(const s of stands){const y=wide(s,x,z);if(y!==null)return y}return null},
  stops:[[2204,570,'Main stand'],[2167,570,'Street front']],bare:(x,z)=>{const u=x-C[0],v=z-C[1];return hypot(u,max(0,abs(v)-41))<74},
  parked:[...[0,1,2,3,5,6,8].map(i=>[['moto','scooter','moto'][i%3],2168.4,577.6+i*.95,PI/2+.1*sin(i*3),i]),['micro',2165.4,530,0,2],['taxi',2165.4,612,PI,1]],
  trees:[...[-46,-36,-26,24,34,46].map((v,i)=>[2174.4,570+v,i%2?'ashoka':'bottlebrush',i%2?.6:.7,0]),...[-1,1].map(s=>[2156,570+s*54,'jacaranda',.8,0]),...Array.from({length:16},(_,i)=>{const t=i*PI/8+.12;return [C[0]+108*cos(t),C[1]+150*sin(t),['silkoak','camphor','jacaranda'][i%3],.75+.2*sin(i*4),0]}).filter(([x,z])=>x>2200&&!(z>640&&x>2320)),[2090,482,'silkoak',.7,0],[2175,452,'camphor',.7,0]],
  visitors:[person([2210,585],PI,'talk'),person([2211,583.6],-.4,'listen'),person([2250,560],.3,'call'),person([2258,572],2,'phone'),person([2192,566],1.57,'photo'),person([2169,566],-1.4,'talk'),person([2168,567.4],-2.6,'listen'),person([2172.6,600.6],-1.57,'talk'),person([2164.6,553.6],.4,'tea'),person([2216,560],-1.2,'call'),person([2218,561.4],-1,'talk'),person([2240,600],2.4,'photo'),person([2196,585],1.57,'talk'),person([2196,586.4],1.9,'listen'),person([2190.6,548],1.57,'phone'),person([2306.6,560],-1.57,'talk')]}
