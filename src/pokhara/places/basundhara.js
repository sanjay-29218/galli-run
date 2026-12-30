import {frame,ring,rect,edges,length,mix,white,steel,gold} from './site.js'
import {creeper,bed,plants,pavers,pot,bin,cart,parasol,kerb,boundary,boundarySolid,notices,nepal,luggage,BED} from './grounds.js'
import {level,boxes,oblong,lay,strip,board,bench,person,lamp,stall,fence,flags,silk,ink,stone,PI,cos,sin,abs} from './kit.js'
// Basundhara Park: the green behind the lakefront, where families come in the evening.
const at=[-392,762],hut=[-423.1,692.9],round0=[-360.7,776.4],stone0=[-356.9,772.6],G=frame([-436.5,828.5],-.62),ga=-.62
const promenade=[[-512,836],[-497,836.5],[-484,836.6],[-470,836.8]],shore=[[-499.7,843.4],[-487.7,840],[-478.1,839.8],[-465.8,841.8],[-453.1,842.2],[-435,841.4]]
const play=[-392,728],R=frame(play,.4)
function gazebo(b,near){
  const [x,z]=hut,p=ring(hut,3.1,6,.25),e=ring(hut,3.9,6,.25)
  b.drum(x,z,-.5,3.6,.72,0xcbe2f6,53,3.6,18);for(const q of p)b.box(...q,.26,.26,.2,2.7,0xf0e6cc,0,50,50)
  edges(e,(q,r)=>{b.quad([[q,2.75],[r,2.75],[hut,4.7],[hut,4.7]],0x9c3b30,57,2,2);b.beam(q,r,2.86,2.86,.14,0x5b3524,30)});b.lathe(x,z,[[.3,4.6],[.34,4.75],[.1,5],[0,5.4]],gold,56,10)
  if(near)edges(p,(q,r,i)=>{if(i===1)return;b.beam(q,r,.68,.68,.42,0x8a6446,30);b.beam(q,r,1.05,1.05,.07,0x5b3524,30)})
}
function memorial(b,near){
  // The mapped walks cross in the middle of the round, so the stone stands in one quarter of it.
  const [x,z]=stone0,n=near?36:14;edges(ring(round0,11,n),(p,q)=>{const s=k=>[round0[0]+(k[0]-round0[0])*.82,round0[1]+(k[1]-round0[1])*.82];lay(b,[p,q,s(q),s(p)],.07,0xdedad0,54,2,[0,1,2,0,2,3])})
  for(const [r,y,h] of [[2.6,-.3,.6],[2,.3,.3],[1.4,.6,.3]])b.drum(x,z,y,r,h,0xcbe2f6,53,r,n>20?20:10)
  b.box(x,z,1.1,1.1,.9,3.3,0xf0ede4,.785,52,52,.7);b.lathe(x,z,[[.56,4.2],[.3,4.35],[.42,4.65],[.12,4.95],[0,5.3]],gold,56,12);if(near){const F=frame([x,z],.785+PI);b.box(...F(0,.53),.7,.05,1.7,.9,0x2b2d2f,.785,52,52);for(let i=0;i<4;i++)b.box(...F(0,.565),.5-.1*(i%2),.02,1.9+i*.16,.05,gold,.785,56,56)}
}
function playground(b){
  lay(b,oblong(R,0,0,19,13),.06,0xb9bfc9,46,3)
  const K=boxes(b,R,.4)
  // Swings, a slide and a seesaw in worn paint.
  for(const u of [-7,-2.4])for(const s of [-1,1])b.beam(R(u,-3+s*1),R(u,-3),0,2.6,.09,0x2f7fc4,56);b.beam(R(-7,-3),R(-2.4,-3),2.65,2.65,.1,0xe8452f,56)
  for(const u of [-6,-4.7,-3.4]){for(const s of [-1,1])b.beam(R(u+s*.22,-3),R(u+s*.22,-3+.35*sin(u*3)),2.6,.6,.025,steel,56);b.box(...R(u,-3+.35*sin(u*3)),.55,.24,.55,.05,0xf2c531,.4,50,50)}
  for(const s of [-1,1]){b.beam(R(1+s*.4,-4.2),R(1+s*.4,-3.4),0,2.1,.08,0xe8452f,56);b.beam(R(1+s*.42,-2.9),R(1+s*.42,1.3),2.55,.4,.08,0xe8452f,56)}for(let i=0;i<7;i++)b.beam(R(.6,-4.2+i*.13),R(1.4,-4.2+i*.13),.35+i*.28,.35+i*.28,.05,steel,56)
  b.quad([[R(.6,-3),2.1],[R(1.4,-3),2.1],[R(1.4,1.4),.22],[R(.6,1.4),.22]],0xc9d0d3,56,1,3);K(1,-3.2,1,.8,2.02,.08,0x2f7fc4)
  b.beam(R(4.4,-2),R(4.4,2.4),.35,1.05,.2,0x3f9b52,30);K(4.4,.2,.3,.3,0,.6,ink);for(const v of [-1.7,2.1])K(4.4,v,.5,.05,v<0?.6:1.2,.05,ink)
}
// Along the mapped walks: hedges, flower beds, lamps and trees, `off` metres from the middle of the path.
const walks=[[[-434,823],[-416.5,800]],[[-412.6,795.6],[-374,756.6]],[[-415,794],[-413.8,764]],[[-417,797.4],[-438,783]]]
const line=(p,q)=>[frame(p,Math.atan2(q[1]-p[1],q[0]-p[0])),length(p,q),Math.atan2(q[1]-p[1],q[0]-p[0])]
const borders=walks.slice(0,3).flatMap(([p,q])=>{const [P,l,a]=line(p,q),n=Math.max(1,Math.floor(l/13));return Array.from({length:n},(_,i)=>[-1,1].map(s=>[P,a,(i+.5)*l/n,s*2.6,l/n-3.2,1.7])).flat()})
// Rose garden in the four quarters of the ring path around the stone.
const quarters=[0,1,2,3].map(k=>{const t0=k*PI/2+.2,t1=(k+1)*PI/2-.2,n=8,arc=(r,f,g)=>Array.from({length:n+1},(_,i)=>{const t=f+(g-f)*i/n;return [round0[0]+r*cos(t),round0[1]+r*sin(t)]});return [...arc(9.2,t0,t1),...arc(4.6,t1-.12,t0+.12)]})
const arbour=[-447,794],AB=frame(arbour,.62),rail=[[-430.2,823.6],[-425.6,816.6],[-411,814.6],[-394,829.6],[-371,834.2],[-338,832.4]]
const mats=[[-392,778,.4,0xb8322d],[-386,786,1.3,0x2f5fa8],[-446,756,2,0x3f8f5a],[-356,742,.8,0xd9862f],[-404,718,.3,0x7a4a8a]]
function arboured(b,near){ // long timber pergola with creepers and benches
  pavers(b,oblong(AB,0,0,15.6,5.2),0xd2c9b8,.08);for(let i=0;i<6;i++)for(const s of [-1,1]){b.box(...AB(-6.5+i*2.6,s*1.7),.34,.34,-.4,2.95,0xb4573f,.62,59,59);if(near)b.box(...AB(-6.5+i*2.6,s*1.7),.46,.46,2.5,.1,0xd9d2c2,.62,48,48)}
  for(const s of [-1,1])b.beam(AB(-7.4,s*1.7),AB(7.4,s*1.7),2.66,2.66,.18,0x5b3524,30);for(let i=0;i<=(near?20:4);i++)b.beam(AB(-7+i*14/(near?20:4),-2.3),AB(-7+i*14/(near?20:4),2.3),2.82,2.82,.11,0x5b3524,30)
  creeper(b,(r,q)=>{const u=-7.4+r*14.8,v=(q-.5)*4.6;return [AB(u,v),2.9+.35*q*(1-q)*4*abs(sin(u*1.7))-(q<.07||q>.93?.6*abs(sin(u*5)):0)]},1700,near)
  if(near)for(const u of [-3.9,1.3])for(const s of [-1,1])bench(b,AB,.62,u+1.3,s*1.5,true,s>0?PI:0)
}
function park(b,near){
  gazebo(b,near);memorial(b,near);arboured(b,near);nepal(b,[-422,808],9,near)
  for(const q of quarters)bed(b,q,near,{soil:true,kerbs:{c:[0xe9e2d2,0xb4573f],each:.8}})
  for(const [P,,u,v,w,d] of borders)bed(b,oblong(P,u,v,w,d),near,{soil:true,kerbs:{c:0xb4573f}})
  boundary(b,rail,near,{h:.55,rail:.85,c:0xd9cfba,railC:0x2f6b45})
  // Paved lake walk with a low wall, blue railing and lamps.
  for(let i=1;i<promenade.length;i++)strip(b,promenade[i-1],promenade[i],5,.07,0xdcd4c4,60,1.6)
  for(let i=1;i<shore.length;i++){b.beam(shore[i-1],shore[i],.48,.48,.36,0xcbe2f6,53);fence(b,shore[i-1].map((v,k)=>v),shore[i],1.15,0x2f6f9f,near,1.6)}
  const B=boxes(b,G,ga);for(const s of [-1,1]){for(let k=0;k<5;k++)B(s*3.4,0,.8-.03*(k%2),.8-.03*(k%2),-.3+k*.78,.78,0xcbe2f6,53);B(s*3.4,0,1.05,1.05,3.6,.18,0xdedad0,54);B(s*5.6,0,3.6,.45,-.3,1.4,0xcbe2f6,53);B(s*5.6,0,3.8,.6,1.1,.12,0xdedad0,54)}
  board(b,G,ga,0,0,3.05,7.6,1.35,0x2f6b45,[['बसुन्धरा पार्क',white,.72],['BASUNDHARA PARK',0xf6e08a,.58]],1,near);board(b,G,ga,0,-.12,3.05,7.6,1.35,0x2f6b45,[['BASUNDHARA PARK',white,.5]],-1,near)
  if(!near)return
  playground(b)
  for(const [x,z,t] of [[-417.4,772,1.7],[-410,790,2.6],[-398,783,2.4],[-431,764,.4],[-372.5,761,2.2],[-350,787,3.6],[-368,790,5],[-455,834.4,0],[-480,834.4,0],[-500,833.8,0],[-405,706,.4],[-380,712,.5]])bench(b,frame([x,z],t),t,0,0,true,0,(x|0)%2?0x8a6446:0x3f7f5a)
  for(const [x,z] of [[-441,836],[-462,834],[-476,834],[-491,833],[-506,833],[-413,798],[-417,760],[-372,757],[-437,716]])lamp(b,[x,z],4.2,true,x,0x2c3d36)
  // Snack carts, balloons on a pole, and a round flower bed.
  stall(b,frame([-452,832],PI-.1),PI-.1,0,0,3.2,2.2,true,{text:['चिया',white]});stall(b,frame([-459,833],PI-.1),PI-.1,0,0,3.2,2.2,true,{wall:0x3c6f97,text:['TEA',white]})
  const q=[-428,833];b.drum(...q,.0,.03,2.5,0xb9a888,30,.03,5);for(let i=0;i<16;i++){const t=i*2.4;b.blob(q[0]+.42*cos(t)*(1-.02*i),q[1]+.42*sin(t),1.7+i*.085,.15,.19,.15,[0xe8452f,0xf2c531,0x2f7fc4,0xe58aa0,0x3f9b52][i%5],50,8)}
  b.drum(-408,770,-.3,2.6,.7,0xc97a5c,59,2.6,20)
  // Families on the grass: mats, baskets, flasks and a ball.
  for(const [x,z,t,c] of mats){const M=frame([x,z],t);lay(b,oblong(M,0,0,2.6,1.9),.05,c,50,2);for(const s of [-1,1])lay(b,oblong(M,0,s*.6,2.6,.12),.058,0xf4f1e8,50,2);b.box(...M(.7,.3),.46,.32,.05,.26,0xa9793f,t,30,30);b.drum(...M(.3,-.3),.05,.07,.26,0xc9ccd0,56,.05,8);b.drum(...M(-.4,.2),.05,.16,.05,0xe8e4d8,50,.19,10);for(let i=0;i<3;i++)b.blob(...M(-.5+.12*i,.2),.13,.05,.05,.05,0xd9862f,50,6)}
  b.blob(-389.6,781.4,.16,.16,.16,.16,0xf0c33a,50,10);b.blob(-398,739,.2,.2,.2,.2,0xd8412f,50,10)
  for(const p of [[-432.4,820],[-409,797],[-414.8,760],[-374.8,753.4],[-440,781],[-463,833.8],[-424.2,701]])bin(b,p,near);notices(b,frame([-428.8,818],-.9),-.9,0,0,near,{w:2.6,c:0x2f6b45})
  cart(b,frame([-431.4,836.4],-.5),-.5,0,0,near,3);cart(b,frame([-424.6,838.6],-.5),-.5,0,0,near,1);parasol(b,[-447.8,829.2],near,0xc8372e,0xf4f1e8,2.3,1.2);for(let k=0;k<4;k++)b.box(-447.8+.8*cos(k*PI/2+.4),829.2+.8*sin(k*PI/2+.4),.36,.36,.4,.06,0x2c6bb0,k,50,50),b.drum(-447.8+.8*cos(k*PI/2+.4),829.2+.8*sin(k*PI/2+.4),0,.14,.4,0x2c6bb0,50,.17,8);b.drum(-447.8,829.2,.62,.42,.05,0xe8e4da,50,.42,14)
  for(const [x,z] of [[-420.6,807.6],[-398,781.6],[-385,768.6],[-411,777]])lamp(b,[x,z],4.2,true,x,0x2c3d36)
  // Badminton strung between two trees.
  const N=frame([-436,744],.6);for(const s of [-1,1])b.drum(...N(s*3,0),0,.04,1.6,steel,56,.03,6);for(let j=0;j<5;j++)b.beam(N(-3,0),N(3,0),.85+j*.17,.85+j*.17,.018,white,50);for(let i=0;i<=20;i++)b.beam(N(-3+i*.3,0),N(-3+i*.3,.001),1.53,.83,.015,white,50)
}
// Older trees in loose groups, thicker towards the edges and the lake.
const groves=[[-456,812,1],[-466,797,2],[-471,783,0],[-476,764,1],[-479,742,3],[-484,724,2],[-498,697,1],[-484,690,0],[-476,664,2],[-460,644,1],[-436,640,3],[-428,664,0],[-414,646,2],[-446,704,1],[-458,717,5],[-436,728,3],[-428,752,1],[-405,756,0],[-390,760,3],[-389,749,2],[-407.5,697,1],[-392,690,0],[-374,682,2],[-372,664,1],[-384,640,2],[-346,700,3],[-330,712,1],[-326,690,2],[-318,664,0],[-304,686,1],[-310,730,2],[-330,756,1],[-329,793,0],[-352,802,2],[-376,802,1],[-392,808,3],[-386,815.5,2],[-350,822,1],[-404,812,5],[-298,776,2],[-314,806,1],[-474,820,3],[-482,829.6,6],[-468,828.4,6],[-446,834.8,6],[-505,828,6],[-400,768,3],[-452,778,5]]
export const basundhara={name:'Basundhara Park',ne:'बसुन्धरा पार्क',at,radius:144,far:420,ids:[1012057175],draw:park,stops:[[-440,824,'Park gate'],[-428.6,700,'Pavilion']],
  solids:[...ring(hut,3.1,6,.25).map(p=>rect(p,.4,.4)),ring(stone0,2.7,12),ring([-408,770],2.7,12),...[-1,1].map(s=>rect(G(s*5.1,0),4.6,.6,ga)),rect([-452,832],3.2,2.4),rect([-459,833],3.2,2.4),...boundarySolid(rail),...[0,1,2,3,4,5].flatMap(i=>[-1,1].map(s=>rect(AB(-6.5+i*2.6,s*1.7),.4,.4,.62))),rect([-431.4,836.4],1.8,.9,-.5),rect([-424.6,838.6],1.8,.9,-.5)],
  trees:[...borders.flatMap(([P,a,u,v,w,d],i)=>i%4<2?plants(P,a,u,v,w,d,{rim:'hedge'}):plants(P,a,u,v,w,d)),
    ...quarters.flatMap((_,k)=>Array.from({length:14},(_,i)=>{const r=i<8?8.4:5.6,t=k*PI/2+.32+(i<8?i/7:(i-8)/5)*(PI/2-.64);return [round0[0]+r*cos(t),round0[1]+r*sin(t),i<8?'rose':'marigold',1.15,BED]})),
    ...groves.map(([x,z,k],i)=>[x,z,['jacaranda','camphor','silkoak','bottlebrush','pipal','ashoka','palm'][k],.75+.35*abs(sin(i*2.1)),0]),
    [-446,800,'pipal',1,0],[-424,742,'camphor',1.1,0],[-398,744,'jacaranda',1,0],[-380,770,'bottlebrush',.9,0],[-352,756,'camphor',1.1,0],[-388,800,'silkoak',1,0],[-460,770,'jacaranda',1.1,0],[-476,806,'camphor',1.1,0],[-452,732,'silkoak',1,0],[-410,714,'bottlebrush',.9,0],[-372,732,'jacaranda',1,0],[-342,806,'camphor',1.1,0],[-366,812,'jacaranda',.9,0],[-488,822,'bottlebrush',.8,0],[-436,690,'pipal',.9,0],[-440,775,'bamboo',1,0],[-330,776,'silkoak',1,0],[-340,738,'camphor',1,0],
    ...Array.from({length:18},(_,i)=>[-408+2*cos(i*PI/9),770+2*sin(i*PI/9),i%2?'marigold':'rose',1.4,.4]),...Array.from({length:16},(_,i)=>[stone0[0]+3.8*cos(i*PI/8),stone0[1]+3.8*sin(i*PI/8),i%2?'shrub':'marigold',.9,0]).filter(([x,z])=>Math.min(Math.abs(x-round0[0]),Math.abs(z-round0[1]))>1.2)],
  visitors:[person([-422.6,693.4],.4,'talk'),person([-421.8,694.4],-2.6,'listen'),person([-437.6,741.6],.6+PI,'call'),person([-434.4,746.6],.6,'talk'),person([-366,779],1.4,'photo'),person([-486,838],0,'photo'),person([-470,837],.2,'phone'),person([-451,830.3],PI,'tea'),person([-429.4,833.6],-1.2,'offer'),person([-396.4,730.6],2,'talk'),person([-389,733],-2,'listen'),person([-460,836.6],.1,'talk'),person([-447,828],2.6,'tea'),person([-431,834.8],2.7,'offer','M05'),person([-429.8,837.6],-.6,'talk'),person([-392,776.4],.4,'talk'),person([-390.8,779],-2.2,'photo'),person([-386.6,784.6],.2,'listen'),person([-444.6,795.4],2,'talk'),person([-443.4,796.4],-1,'listen'),person([-428,819.6],2.4,'read'),person([-371,772],.8,'photo'),person([-354,744],-.5,'phone'),person([-404.6,716.4],1.2,'talk'),person([-398.6,729],-1.4,'call')]}
