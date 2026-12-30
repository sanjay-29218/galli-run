import {frame,ring,rect,edges,length,mix,white,wood,inside} from './site.js'
import {sitesOf} from './outlines.js'
import {light,creeper,bed,plants,pavers,pot,parasol,kerb,luggage,BED} from './grounds.js'
import {ropeLine} from '../activities.js'
import {level,levelFloor,boxes,oblong,lay,strip,hip,windows,board,bench,person,lamp,flags,ink,PI,cos,sin,abs,max,min,hypot,atan2} from './kit.js'
// Fishtail Lodge on its garden point, reached by a raft hauled along a rope.
const at=[-440,948],slate=0xa89aa0,stoneC=0xcbe2f6,wash=0xf6f3ea,timber=0x7a4a38
const centre=r=>{let a=0,x=0,z=0;edges(r,(p,q)=>{const k=p[0]*q[1]-q[0]*p[1];a+=k;x+=(p[0]+q[0])*k;z+=(p[1]+q[1])*k});return [x/a/3,z/a/3]}
const rounds=[1,2,3,4,5].map(i=>{const r=sitesOf['lodge'+i][1],c=centre(r);return [c,r.reduce((s,p)=>s+length(p,c),0)/r.length]})
const blocks=[6,8,10,11].map(i=>{const r=sitesOf['lodge'+i][1],w=length(r[0],r[1]),d=length(r[1],r[2]);return [centre(r),w,d,atan2(r[1][1]-r[0][1],r[1][0]-r[0][0])]})
const extra=[7,9,12].map(i=>sitesOf['lodge'+i][1]),ids=Array.from({length:12},(_,i)=>sitesOf['lodge'+(i+1)][0])
function cottage(b,c,r,near,main){
  const n=near?36:14,R=r-1.3,h=main?4:3.2,P=(t,k)=>[c[0]+k*cos(t),c[1]+k*sin(t)],door=main?-1.9:atan2(948-c[1],-440-c[0])
  b.drum(...c,-3.2,r+.2,3.45,stoneC,53,r+.2,n);b.lathe(...c,[[R,.2],[R,h]],wash,51,n,2.4);b.lathe(...c,[[R+.05,.2],[R+.05,.62],[R,.66]],stoneC,53,n,2.4)
  // Low conical roof of slates, a ring of glass and a small cap to let the smoke out.
  const roof=[[r+1.1,h-.45],[r+1.1,h-.3],[r*.62,h+1.75],[1.5,h+(main?4.4:3.7)]],y=roof[3][1];b.lathe(...c,roof,slate,54,n,2.2)
  b.drum(...c,y-.1,1.4,.75,0x6a8894,64,1.4,12);b.lathe(...c,[[2.05,y+.55],[2.05,y+.65],[.15,y+1.5],[.1,y+1.9],[0,y+2]],slate,54,near?16:8,2)
  if(near)b.lathe(...c,[[R,h-.1],[r+1.05,h-.47]],0x8a6242,30,n,1.2)
  const w=main?14:10
  for(let i=0;i<w;i++){
    const t=door+i*2*PI/w,a=t-PI/2
    if(i){b.box(...P(t,R+.02),main?2.5:2,.18,.75,h-1.45,0x7e9ca6,a,64,50)
      if(near){for(const s of [-1,1])b.box(...frame(P(t,R+.06),a)(s*(main?1.25:1),0),.14,.26,.7,h-1.3,wood,a,30,30);b.box(...P(t,R+.06),main?2.8:2.3,.3,h-.7,.16,wood,a,30,30);b.box(...P(t,R+.1),main?2.9:2.4,.4,.62,.12,0xd9d5ca,a,48,48);b.box(...P(t,R+.08),.09,.22,.75,h-1.45,wood,a,30,30)}}
    else{b.box(...P(t,R+.04),1.7,.2,.25,2.35,0x5b3524,a,30,30);b.box(...P(t,R+.06),2.1,.3,2.55,.18,wood,a,30,30);b.box(...P(t,r+.5),2.6,1.6,-.4,.5,0xd9d5ca,a,54,54);if(near)b.box(...P(t,R+.2),.3,.16,2.25,.2,0xfff0c0,a,89,89)}
    if(near){const q=P(t+PI/w,r+.55);b.box(...q,.18,.18,-3,h+2.55,timber,a,30,30);b.box(...q,.36,.36,-.6,.95,stoneC,a,53,53)}
  }
}
// Two-storey wing with a white arcade towards the garden, and the lower blocks behind.
function row(b,[c,w,d,a],near,arcade){
  const P=frame(c,a),B=boxes(b,P,a),y=w>14?5.6:3,L=w>=d,e=arcade?1.7:0,k=arcade||1
  B(0,-k*e/2,w,d-e,-1.4,1.6+y,wash,51,48);B(0,0,w+.1,d+.1,-1.4,1.5,stoneC,53,48);hip(b,P,0,0,w+2,d+2,y-.05,2.6,max(1,abs(w-d)*.8),slate,54,L?'u':'v')
  B(0,0,w+2,d+2,y-.16,.14,0x4f7a5a,50,50)
  if(arcade){
    // Balcony slab, piers and flat-headed arches on both floors.
    const v=k*(d/2-.2),n=max(3,Math.round(w/3)),pitch=(w-.4)/n
    B(0,k*(d/2-e/2),w,e,2.72,.22,wash,50,48)
    for(const f of [.1,2.94]){
      for(let i=0;i<=n;i++)B(-w/2+.2+i*pitch,v,.3,.3,f,2.62,wash)
      B(0,v,w,.3,f+2.32,.3,wash)
      if(near)for(let i=0;i<n;i++)for(const s of [-1,1]){const u=-w/2+.2+(i+.5)*pitch,h=pitch/2-.15,g=f+2.33;for(let j=0;j<4;j++){const X=t=>[u+s*h*Math.sin(t*PI/8),g-.62*(1-cos(t*PI/8))],[p,q]=X(j),[r,o]=X(j+1);for(const z of [-.12,.12])b.quad([[P(p,v+z),q],[P(r,v+z),o],[P(r,v+z),g],[P(p,v+z),g]],wash,50),b.quad([[P(p,v+z),g],[P(r,v+z),g],[P(r,v+z),o],[P(p,v+z),q]],wash,50)}}
    }
    if(near){b.beam(P(-w/2,v),P(w/2,v),3.86,3.86,.08,timber,30);for(let i=0;i<w/.32;i++)B(-w/2+.2+i*.32,v,.05,.05,2.94,.9,wash);for(let i=0;i<n;i++){const u=-w/2+.2+(i+.5)*pitch;pot(b,P(u,v+k*.02),near,3.92,.5);B(u-.5,k*(d/2-e+.06),.95,.12,.15,2.05,timber,30);B(u-.5,k*(d/2-e+.06),.95,.12,2.96,2.05,timber,30)}}
  }
  for(const s of [-1,1]){const o=arcade&&s===k?d/2-e+.02:d/2+.02,p=L?P(-w/2+.5,s*o):P(s*(w/2+.02),-d/2+.5),q=L?P(w/2-.5,s*o):P(s*(w/2+.02),d/2-.5),n=max(2,Math.round(max(w,d)/3.2));for(const j of y>4?[.9,3.6]:[.9])windows(b,p,q,j,1.3,n,1.4,near,timber)}
}
// Timber pergola over a flagged terrace: `n` pairs of posts, rafters sticking out both sides.
function pergola(b,p,a,near,n=4){
  const P=frame(p,a),B=boxes(b,P,a),l=(n-1)*2.6;pavers(b,oblong(P,0,0,l+2.4,4.6),0xd2d0c6,.09,54)
  for(let i=0;i<n;i++)for(const s of [-1,1]){B(-l/2+i*2.6,s*1.5,.2,.2,.1,2.4,timber,30);if(near)B(-l/2+i*2.6,s*1.5,.42,.42,-.2,.75,stoneC,53,54)}
  for(const s of [-1,1])B(0,s*1.5,l+1.6,.16,2.5,.2,timber,30);for(let i=0;i<=(near?l/.65:3);i++)B(-l/2+i*(near?.65:l/3),0,.12,4.3,2.7,.14,timber,30)
  creeper(b,(r,q)=>{const u=-l/2-.6+r*(l+1.2),v=(q-.5)*3.9;return [P(u,v),2.78+.3*q*(1-q)*4*abs(sin(u*2.1))-(q<.08?.5*r:0)]},n*230,near,{seed:p[0]})
}
const pool=sitesOf.pool[1],berth=ropeLine.lodge,bank=ropeLine.town,ropeA=atan2(bank[1]-berth[1],bank[0]-berth[0]),turf=[[-443.5,890.5],[-435.8,901.5],[-433.8,918],[-435.8,935],[-428.8,946.5],[-423.4,956.8],[-412,961.8],[-405.8,968.8],[-398.8,979.8],[-372,1016.5],[-383,1041],[-402,1054],[-421,1060],[-460,1044],[-472,1011],[-528,959],[-508,936],[-498.5,918.5],[-481.5,900.8]]
const arbours=[[[-441,932],1.45,4],[[-428,981],.95,4],[[-447,979.5],.665,4]],flowers=[[[-452.5,898],-.35,9,2.2],[[-441,955.4],.6,7,2.2],[[-429,966.6],1.1,6,2],[[-405,1009],.8,7,2.2],[[-468,953],1.57,8,2.2],[[-442.6,1004.6],.67,8,2.4]]
function garden(b,near){
  // Mown lawn down to the reeds, stone paths between the rooms.
  lay(b,turf,.045,0xb9d49a,45,2.6);if(near)kerb(b,turf.slice(0,10),near,{c:0xb9b4a6,h:.14,w:.4})
  for(const [p,q] of [[[-444,896],[-452,911]],[[-452,911],[-446,936]],[[-446,936],[-462,944]],[[-446,936],[-436,950]],[[-436,950],[-433,976]],[[-433,976],[-437,1012]],[[-433,976],[-416,1010]],[[-433,976],[-462,985]]])strip(b,p,q,2,.075,0xdedad0,54,2)
  lay(b,pool.map(p=>{const c=centre(pool),k=1.24;return [c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k]}),.09,0xe3ddcc,54,2);lay(b,pool,.13,0x8fd3dc,44,2);if(near)edges(pool,(p,q)=>b.beam(p,q,.24,.24,.36,white,48))
  // Stone landing at the lodge, steps at the town side.
  const D=boxes(b,frame(berth,ropeA),ropeA);D(1.4,0,6,4.4,-1.3,1.65,stoneC,53,60);const E=boxes(b,frame(bank,ropeA),ropeA);E(-1.2,0,4.6,4,-1.3,1.65,stoneC,53,60)
  for(const p of [frame(berth,ropeA)(-.8,-1.7),frame(bank,ropeA)(.6,-1.7)])b.drum(...p,-.2,.13,2.3,wood,30,.11,8)
  for(const [p,t,n] of arbours)pergola(b,p,t,near,n);for(const [p,t,w,d] of flowers)bed(b,oblong(frame(p,t),0,0,w,d),near,{soil:true,kerbs:{c:0xb9b4a6}})
  // The rope the raft is hauled along.
  const r0=frame(berth,ropeA)(-.8,-1.7),r1=frame(bank,ropeA)(.6,-1.7),N=near?18:4,Y=t=>1.55-1.1*t*(1-t);for(let i=0;i<N;i++)b.beam(mix(r0,r1,i/N),mix(r0,r1,(i+1)/N),Y(i/N),Y((i+1)/N),.05,0xc9b98c,50)
  if(!near)return
  // Life rings, tyres along the landings, a waiting bench under a shingled roof on the town side.
  for(const [P,u] of [[frame(berth,ropeA),4.45],[frame(bank,ropeA),-3.55]])for(const v of [-1.4,0,1.4])for(let i=0;i<10;i++){const t=k=>[P(u,v+.27*cos(k*PI/5)),.02+.27*Math.sin(k*PI/5)],[p,h]=t(i),[q,g]=t(i+1);b.beam(p,q,h,g,.13,ink,50)}
  const H=frame(bank,ropeA),hb=boxes(b,H,ropeA);for(const u of [-.4,1])for(const v of [1.1,1.8])hb(u,v,.09,.09,.2,2.3,timber,30);hb(.3,1.45,2.2,1.5,2.5,.1,0x4f7a5a,57);bench(b,H,ropeA,.3,1.6,true,PI);hb(.3,1.3,.16,.16,2.28,.2,0xfff0cc,89,89)
  for(const p of [H(-3.1,1.7),frame(berth,ropeA)(4,1.8),[-404.6,853.6],[-444.4,897.4]])light(b,p,true,2.6)
  const S=frame([-398.2,856.6],-.75);b.box(...S(0,0),4,.4,-.3,1,stoneC,-.75,53,54);board(b,S,-.75,0,0,.7,3.8,1.3,0x4a3223,[['FISH TAIL LODGE',0xf4d78a,.6],['फिस टेल लज',white,.55]],1);board(b,S,-.75,0,-.12,.7,3.8,1.3,0x4a3223,[['FISH TAIL LODGE',0xf4d78a,.4]],-1)
  // Sun loungers, parasols, garden chairs facing the mountains.
  for(let i=0;i<4;i++){const p=[-416.4+.4*i,1017.5+i*3.6],K=boxes(b,frame(p,.15),.15);K(0,0,1.9,.62,.3,.08,white);b.quad([[frame(p,.15)(-.95,-.31),.36],[frame(p,.15)(-.95,.31),.36],[frame(p,.15)(-1.5,.31),.85],[frame(p,.15)(-1.5,-.31),.85]],white,50);if(i%2===0){const q=[p[0]-.6,p[1]+1.7];b.drum(...q,0,.04,2.3,0x8a6446,30,.04,6);b.drum(...q,2.15,1.35,.5,0xe9dfc2,50,.05,8)}}
  for(const [x,z] of [[-440,918],[-436,922],[-474,900.5],[-430,962]]){const p=[x,z];b.drum(...p,.62,.42,.05,white,50,.42,14);b.drum(...p,0,.04,.62,white,56,.04,6);for(let k=0;k<3;k++){const t=k*2.1+x,Q=frame([x+.85*cos(t),z+.85*sin(t)],t-PI/2),K=boxes(b,Q,t-PI/2);K(0,0,.5,.48,.4,.04,white);for(let j=0;j<4;j++)K(0,.24+j*.03,.5,.035,.5+j*.13,.09,white);for(const s of [-1,1]){K(s*.23,.02,.05,.5,0,.05,white);b.beam(Q(s*.23,-.24),Q(s*.23,.34),.02,.98,.05,white);b.beam(Q(s*.23,.26),Q(s*.23,-.22),.02,.42,.05,white)}}}
  for(const [x,z] of [[-448,914],[-448,934],[-434,962],[-436,990],[-452,976],[-424,1012]]){b.drum(x,z,0,.05,1,ink,56,.05,6);b.box(x,z,.2,.2,1,.28,0xfff0c4,0,89,50)}
}
const houses=(b,near)=>{rounds.forEach(([c,r],i)=>level(c,(b,near)=>cottage(b,c,r,near,i===0),i===3?1.8:0)(b,near));blocks.forEach((k,i)=>level(k[0],(b,near)=>row(b,k,near,i===0?-1:0))(b,near))
  for(const r of extra){const c=centre(r);level(c,(b,near)=>{edges(r,(p,q)=>{b.wall(p,q,-2,.6,stoneC,53,length(p,q)/2.4,1);b.wall(p,q,.6,3,wash,51,length(p,q)/2.4,1);if(near&&length(p,q)>4)windows(b,p,q,1,1.3,max(1,Math.round(length(p,q)/3)),1.3,near,timber)});edges(r,(p,q)=>{const e=k=>[c[0]+(k[0]-c[0])*1.12,c[1]+(k[1]-c[1])*1.12];b.quad([[e(p),2.85],[e(q),2.85],[c,4.6],[c,4.6]],slate,54,length(p,q)/2,2)})},r===extra[0]?.65:0)(b,near)}}
const deckA=frame(berth,ropeA),deckB=frame(bank,ropeA),on=(P,a,u,w,d)=>{const f=oblong(P,u,0,w,d);return (x,z)=>inside(f,x,z)},onA=on(deckA,ropeA,1.4,6,4.4),onB=on(deckB,ropeA,-1.2,4.6,4)
export const fishtail={name:'Fish Tail Lodge',ne:'फिस टेल लज',at,radius:116,far:900,ids,
  sections:[{name:'Fish Tail Lodge',at:[-441,972],radius:85,far:900,draw:houses},{name:'Fish Tail Lodge',at,radius:116,far:500,draw:garden}],
  draw(b,near){houses(b,near);garden(b,near)},
  floor:(x,z)=>onA(x,z)||onB(x,z)?.35:null,
  solids:[...rounds.map(([c,r])=>ring(c,r-1.2,18)),...blocks.map(([c,w,d,a])=>rect(c,w,d,a)),...extra,pool,...arbours.flatMap(([p,a,n])=>Array.from({length:n},(_,i)=>[-1,1].map(s=>rect(frame(p,a)(-(n-1)*1.3+i*2.6,s*1.5),.42,.42,a))).flat())],bare:(x,z)=>inside(turf,x,z),stops:[[-446,899,'Lodge garden'],[...frame(bank,ropeA)(-1,0),'Rope ferry']],
  trees:[...[[-439.5,912],[-438.5,925.4],[-433.4,941],[-421,962],[-411.5,968.6],[-404,980.5],[-396,991],[-384.5,1006.5],[-466,903.4],[-478,905.6],[-489,921],[-441,973],[-456,975.4],[-436.6,1008.6],[-468.4,972.4]].map(([x,z],i)=>[x,z,'palm',.72+.2*abs(sin(i*2.3)),0]),...flowers.flatMap(([p,a,w,d])=>plants(frame(p,a),a,0,0,w,d)),...Array.from({length:9},(_,i)=>[-481-i*4.6,1001.5-i*4.6,'bamboo',.55+.15*abs(sin(i*2)),0]).filter(([x,z])=>x>-520&&z>966),[-455,896,'palm',1,0],[-433.5,946,'palm',.9,0],[-444,925,'palm',.85,0],[-440,984,'jacaranda',.8,0],[-470,962,'camphor',.8,0],[-476,1000,'camphor',1,0],[-446,1002,'bottlebrush',.8,0],[-412,1010,'palm',.8,0],[-400,1003,'palm',.9,0],[-505,972,'silkoak',.8,0],[-497,986,'camphor',1.1,0],[-416,972,'bottlebrush',.8,0],[-490,925,'bamboo',.8,0],[-460,1040,'camphor',1,0],[-420,1040,'silkoak',.8,0],[-484,966,'pine',.7,0],
    ...rounds.flatMap(([c,r])=>Array.from({length:12},(_,i)=>{const t=i*PI/6+.2;return [c[0]+(r+2.4)*cos(t),c[1]+(r+2.4)*sin(t),['rose','shrub','marigold'][i%3],i%3===1?.7:1.3,0]}))],
  visitors:[person([-441.4,919],.4,'tea'),person([-437.4,922.6],-1,'talk'),person([-449,906],-2.6,'photo'),person(deckB(-1.6,.9),ropeA-PI/2,'call'),person([-431.6,964.4],2,'phone'),person([-441.4,931.4],1.2,'tea'),person([-440.4,933.4],-1.4,'talk'),person([-428.4,980.4],2.6,'talk'),person([-427.2,982],-.6,'listen'),person([-449,990.4],2.4,'call'),person([-414,1014],1.4,'phone'),person([-446,981],-2.4,'photo')]}
