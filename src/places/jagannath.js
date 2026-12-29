// Jagan Nath, way 169429518. The roof projects well beyond the brick cella.
// Painted blind arches flank the working door on all four elevations.
import {precinct} from './golden-temple.js'
import {withStatues} from '../statues.js'
import {statue,lean,rafter} from './lean.js'
const site=precinct(-175.56,149.975,.191),{p,frame,block,steps,floor,solids}=site
const wood=0x976c53,brick=0xe3b19a,dark=0x724c40,red=0xe44939,gold=0xd9aa54,stone=0xcfc3b4,pi=Math.PI
steps.push([0,1.1,15.7,16.9,.076,0xddbcaa,36])
for(let j=0;j<4;j++)steps.push([0,0,14.34-j*.82,14.34-j*.82,.245+.182*j,j%2?stone:0xc5b7a1,54])
block(0,0,8.81,8.81)

function* draw(b,d){
  const {masonry,box,roof}=site.tools(b,d)
  for(const [w,y,h,id,c] of [[8.76,.791,4.97,37,brick],[9.07,.82,.27,53,stone],[8.96,4.28,.26,27,wood],
    [9.38,4.56,.22,30,dark],[9.67,4.8,.34,29,wood],[4.26,7.24,2.78,37,brick],[4.53,7.61,.17,27,wood],[4.69,9.41,.34,29,wood]])
    masonry(0,0,w,w,y,h,c,id)
  const tiers=[[7.32,4.38,5.79,1.84,2.1],[4.39,2.13,9.93,1.46,.16]]
  for(const [w,a,y,h,r] of tiers){
    roof(0,0,w*2,w*2,y,h,r,0,58,0xc6ad99,14)
    yield
    for(let i=0;i<4;i++){
      const f=frame(0,0,i*pi/2)
      const n=d?Math.round(w*6):6
      const lip=t=>y+.39*t**6
      for(let j=0;j<n;j++){
        const t=j*2/n-1,u=t+2/n
        const point=(t,v,k)=>[f(w*t,w+v),lip(t)-k]
        b.quad([point(t,.042,.49),point(u,.042,.49),point(u,.042,.04),point(t,.042,.04)],j%3?red:0x973532,50)
        if(!d)continue
        b.quad([point(t,.044,.49),point(t+1/n,.062,.57),point(u,.044,.49),point(t+1/n,.051,.4)],0xe2a971,28)
        if(level()>1||j%2)b.beam(f(t*a,a-.04),f(t*w,w-.02),y-.23,lip(t)-.135,.1,wood,30)
      }
      if(!d)continue
      const count=w>5?8:4
      for(let j=0;j<=count;j++){
        const t=j*2/count-1
        b.beam(f(t*a,a-.04),f(t*(w-.54),w-.54),y-1.19,lip(t)-.03,.235,wood,27)
        if(w<5)b.beam(f(t*a,a+.02),f(t*(w-.72),w-.72),y-1.38,lip(t)-.23,.11,dark,27)
        box(f,t*a,a+.11,.29,.26,y-1.61,.29,wood,27)
        if(j%2===1)statue(b,'mask',f(t*(a+.52),a+.56),y-1.31,f.a,.24,0xc49771,30,2,true)
      }
      // A thick terracotta roll caps each hip, following the sweep beneath.
      for(let j=0;j<4;j++){
        const corner=u=>[f(w-(w-r)*u,w-(w-r)*u),y+h*(.37*u+.63*u*u)+.39*(1-u)+.088]
        const [a,H]=corner(j/4),[q,Y]=corner((j+1)/4)
        b.beam(a,q,H,Y,.145,0xc49176,58)
      }
      yield
    }
  }
  b.lathe(...p(0,0),[[.47,11.34],[.46,11.54],[.27,11.6],[.16,11.9],[.25,12.07],[.12,12.22],[.1,12.45],[.19,12.5],[0,12.88]],gold,56,d?24:8)
  if(!d)return
  for(let j=0;j<4;j++){
    const f=frame(0,0,j*pi/2)
    for(const s of [-1,1]){
      const x=s*2.13
      box(f,x,4.39,1.48,.19,1.18,2.49,0xc88a76,51)
      box(f,x,4.48,1.8,.27,1.06,.21,wood,27)
      box(f,x,4.48,1.78,.29,3.57,.24,wood,27)
      for(const t of [-1,1]){
        box(f,x+t*.77,4.47,.18,.25,1.2,2.37,wood,27)
        box(f,x+t*.64,4.5,.084,.2,1.2,1.8,0xe4bda0,51)
      }
      for(let i=0;i<10;i++){
        const pt=t=>[f(x+.72*Math.cos(t*pi/10),4.53),2.81+.68*Math.sin(t*pi/10)]
        const [a,h]=pt(i),[q,H]=pt(i+1)
        b.beam(a,q,h,H,.13,wood,27)
      }
      for(const h of [1.62,2.76]){
        box(f,s*3.76,4.42,.48,.23,h,.51,dark,29)
        box(f,s*3.76,4.49,.73,.38,h+.48,.14,wood,27)
      }
      box(f,s*1.03,4.47,.26,.38,.791,2.98,wood,27)
      box(f,s*.43,4.43,.83,.21,.791,2.79,dark,30)
      for(const h of [1.13,2.03,3.12])box(f,s*.43,4.59,.87,.12,h,.115,wood,27)
      box(f,s*.095,4.59,.048,.14,1.98,.29,gold,56)
      for(const x of [.52,1.83])box(f,x*s,2.16,.17,.21,7.71,1.73,wood,27)
    }
    for(const s of [-1,1]){
      box(f,s*2.13,4.52,.106,.05,2.13,.25,0xb33422,50)
      for(const y of [1.21,1.44,3.49])box(f,s*2.13,4.61,1.87,.19,y,.068,0xc19b75,27)
      for(let i=0;i<5;i++)box(f,s*(1.54+i*.32),4.58,.131,.16,3.24,.26,wood,27)
    }
    box(f,0,2.19,.86,.18,7.88,1.27,wood,29)
    box(f,0,4.52,2.54,.4,3.5,.26,wood,27)
    for(let k=0;k<14;k++){
      const curve=t=>[f(1.22*Math.cos(pi*t/14),4.69),3.68+.76*Math.sin(pi*t/14)]
      const [a,h]=curve(k),[q,H]=curve(k+1)
      b.beam(a,q,h,H,.192,wood,27)
    }
    statue(b,'mask',f(0,4.63),3.29,f.a,.47,0xb3855e,30,1,true)
    for(let k=0;k<28;k++)box(f,(k-13.5)*.326,4.62,.166,.39,4.39,.18,wood,27)
    yield
  }
}
import {yard} from './ashok-life.js'
export const jagannath={name:'Jagannath Temple',ne:'जगन्नाथ मन्दिर',at:p(0,0),radius:13,ids:[169429518],solids,floor,
  stops:[[...p(0,10.66),'Jagannath steps']],draw:withStatues(lean(draw),26000)}

// ---- Close work: carved struts, valances, pigeons by the hundred, holy men
// on the plinth, corn sellers, marigolds.  Photo list in the research README.
import {life,layers,someone,some,level,umber,brass,vermilion,soot,oldGold,iron} from './bhaktapur-life.js'
// Two shrines for the smaller gods stand off the plinth's outer corners.
const minor=[[-9.6,7.4,'ganesh'],[9.6,7.4,'nandi']]
for(const [x,z] of minor)block(x,z,1.9,1.9)
block(3.3,9.1,.5,.5)
const face=j=>function*(b){
  const l=life(b,frame(0,0,j*pi/2))
  for(let k=0;k<9;k++){const t=k/4-1;l.strut(t*4.3,4.5,3.35,t*6.7,6.7,5.68,.21,0xb48a6c,k+j)}yield
  l.fringe(0,7.4,14.5,5.36,.34,.39,42);l.garland(0,4.95,3.2,.75,j);l.crest(0,4.74,3.72,1.5,{gilt:false,tint:0x9a7055});yield
  for(const s of [-1,1]){
    // Painted flowers and a pale rim inside the blind doors.
    const x=s*2.13;for(let i=0;i<7;i++){const a=i*pi/6;l.ball(x+.5*Math.cos(a),4.53,2.72+.5*Math.sin(a),.05,.05,.02,0xf0dcd0,50,4)}
    l.panel(x,4.5,.98,1.32,1.4,0xd58f86);l.panel(x,4.508,.06,1.32,1.42,0x9c4b48);for(const y of [1.6,2.2])l.box(x+.09,4.53,.05,.03,y,.09,brass,56);l.blot(x,4.75,.81,.35,vermilion,s+j)
    l.deity(s*3.76,4.6,1.7,.46,0x8d5f48,27,2);l.tika(s*3.76,4.72,1.95,.035);l.lamps(s*1.4,5,.8,4);l.streaks(s*3.5,4.41,2.4,1.6,1.4,6,0x8c6a5c,s+j)
  }
  l.altar(0,5,.8,1.4,j+3);l.wear(0,5.95,11,.62,.17,12);for(let i=0;i<6;i++)l.tuft(-5+i*2,6.4-.3*(i%2),.63-.18*(i%2),.9,i+j);yield
  // Pigeons all over the tiles, thickest along the lip and the hips.
  const n=some(26,.6,.35);for(let i=0;i<n;i++){const q=.5+.5*Math.sin(i*12.9+j*4),t=2*(.5+.5*Math.sin(i*7.3+j))-1,r=i%3?q*.8:0,d=7.32-(7.32-2.1)*r;l.bird(t*d*.92,d-.05,5.79+1.84*(.37*r+.63*r*r)+(i%3?.09:.13)+.39*Math.abs(t*.92)**6*(1-r),i)}
  const m=some(9,.6,.35);for(let i=0;i<m;i++){const t=2*(i+.5)/m-1;l.bird(t*4.1,4.33,9.93+.13+.39*Math.abs(t*.93)**6,i+3)}
}
function* front(b){
  const f=frame(0,0),l=life(b,f)
  for(const [x,z,god] of minor){
    const m=life(b,frame(x,z));m.box(0,0,1.9,1.9,.07,.3,0xa79a8b,53);m.box(0,0,1.3,1.3,.37,1.25,0x9a5140,59)
    m.panel(0,.66,.62,.5,.85,0x1d1512);for(const s of [-1,1])m.box(s*.38,.7,.14,.14,.45,1,0x76503c,27);m.box(0,.7,1.05,.16,1.44,.13,0x76503c,27)
    if(god==='ganesh')m.ganesh(0,.76,.42,.62);else statue(b,'nandi',frame(x,z)(0,.8),.4,frame(0,0).a,.3,0x5d5650,53,1)
    m.fringe(0,1.12,2.2,1.72,.2,.12,12)
    for(let j=0;j<4;j++){const g=frame(x,z,j*pi/2),c=[[-1.15,1.15,1.72],[1.15,1.15,1.72],[.18,.18,2.5],[-.18,.18,2.5]].map(([u,v,y],i)=>[g(u,v),y+(i<2?.1:0)]);b.quad(c,0xa66a52,58,2,1);b.quad([[g(-1.15,1.15),1.72],[g(1.15,1.15),1.72],[g(1.15,1.15),1.84],[g(-1.15,1.15),1.84]],0x6f4a38,30)}
    m.turned(0,0,2.46,1,[[.2,0],[.22,.08],[.08,.18],[.15,.3],[.05,.42],[0,.7]],oldGold,56,8);m.altar(0,1.35,.08,.9,x);m.garland(0,.78,1.45,.24,2);yield
  }
  // Iron trident with a red cloth tied under the prongs.
  l.box(3.3,9.1,.5,.5,.07,.28,0x8b8176,53);l.line(3.3,9.1,.3,3.3,9.1,2.5,.045,iron);for(const s of [-1,1]){l.line(3.3,9.1,2.2,3.3+s*.17,9.1,2.34,.04,iron);l.line(3.3+s*.17,9.1,2.34,3.3+s*.14,9.1,2.68,.035,iron)}l.line(3.3,9.1,2.4,3.3,9.1,2.78,.035,iron);b.quad([[f(3.32,9.12),1.7],[f(3.6,9.16),1.62],[f(3.56,9.14),2.1],[f(3.32,9.12),2.14]],vermilion,50);l.tika(3.3,9.14,1.2,.05);l.petals(3.3,9.5,.09,.4,9,2)
  // Trident on the crown beside the gilt pinnacle.
  l.line(.5,0,11.2,.5,0,13,.04,iron);for(const s of [-1,1])l.line(.5,0,12.6,.5+s*.16,0,13,.035,iron);yield
  // A holy man's corner: mats, brass pots, a staff.
  l.flat([[-4.6,5.3],[-2.6,5.3],[-2.6,6.1],[-4.6,6.1]],.64,0xc4642a,55);l.gagri(-2.4,5.5,.63,.8);l.pot(-3.6,6,.63,.05,.08,brass,56);l.line(-4.75,5.5,.63,-4.7,5.3,2.1,.035,0x7d5a38,30);l.offering(-3.2,6,.64,2);l.slippers(-3.9,6.5,.45,2)
}
function* birdsAndCorn(b){
  const l=yard(b,frame(0,0));l.birds(1,13.4,.08,some(34,1,1),3.9,5);yield;l.birds(-5,12.4,.08,18,2.6,9);yield
  l.petals(1,13.4,.085,2.4,26,6)
  // Corn seller: sack, tin plates of maize on an upturned crate.
  for(const x of [5.4,-9.2]){l.sack(x+.75,14.3,.08,1,1);l.box(x,14.2,.8,.5,.08,.34,0x9c7a50,30);for(let i=0;i<5;i++){b.lathe(...frame(0,0)(x-.3+.15*i,14.1+.16*(i%2)),[[.06,.42],[.085,.44],[0,.435]],0xb9bcbd,56,8);l.ball(x-.3+.15*i,14.1+.16*(i%2),.445,.06,.02,.06,0xe7b63c,50,5)}}
  l.kharpan(8.6,12.6,.08,0xe8902a);l.spread(-6.6,9.8,.08,1.7,.9,2);l.doko(-7.9,10.1,.08,1,0xe8641a);l.bench(11.4,2.4,1.9)
  l.notice(6.4,9.5,.08);l.bicycle(12.6,8.4,.03,2,1)
}
layers(jagannath,[...[0,1,2,3].map(j=>[frame(0,0,j*pi/2)(0,17),8,13,face(j)]),[p(0,7),8,12,front],[p(0,13),8,14,birdsAndCorn]])
jagannath.visitors=[someone(p,-3.9,5.62,'talk',{seat:.02,level:.63,kind:'M08'}),someone(p,-3.1,5.75,'tea',{seat:.02,level:.63}),...[[-1.6,6.55],[1.9,6.55],[2.7,6.55],[4.4,6.55],[5.2,6.55]].map(([u,v],i)=>someone(p,u,v,['talk','phone','talk','read','tea'][i],{seat:.19,level:.44})),
  someone(p,1.2,15.8,'photo',{turn:pi}),someone(p,-1.4,13,'offer',{turn:1}),...['C01','C04','C02'].map((kind,i)=>someone(p,-.4+i*1.5,11.4+(i%2)*.9,i%2?'talk':'photo',{kind,turn:i*2})),someone(p,5.3,14.9,'sort',{turn:pi}),someone(p,-9.2,14.9,'call',{turn:0}),someone(p,-6.6,10.6,'sort',{turn:pi}),someone(p,8.6,13.2,'call'),someone(p,-9.4,9.4,'offer',{turn:pi})]
