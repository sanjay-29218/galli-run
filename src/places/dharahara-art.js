// Built with the civic pack, after Play. i is an angle in stair slots.
import {X,Z,BASE,DECK,ARC,tread,polar as p,glasses} from '../insides/dharahara.js'
const white=0xfbfaf6,stone=0xdedbd3,blue=0x315063,steel=0xc9d0d4,gold=0xd2a362,iron=0x394954,light=0xffdfa4
const radius=y=>7.56-.041*y
const side=(i,r,u)=>[X+r*Math.sin(i*ARC)+u*Math.cos(i*ARC),Z-r*Math.cos(i*ARC)+u*Math.sin(i*ARC)]
const slab=(i,a,b,n=1)=>[p(i,a),p(i+n,a),p(i+n,b),p(i,b)]
// Small signs cut from warm white metal on dark enamel.
// Each octal digit is a three-pixel row, top to bottom.
const glyph={0:0o75557,1:0o26227,2:0o71747,3:0o71717,4:0o55711,5:0o74717,6:0o74757,7:0o71111,8:0o75757,9:0o75717,
  L:0o44447,I:0o72227,F:0o74644,T:0o72222,C:0o74447,K:0o55655,E:0o74647,S:0o74717,A:0o25755,R:0o65655,'<':0o02720}
function sign(b,i,r,y,text,h,offset=0){
  const unit=h/5,w=unit*4*text.length
  b.box(...side(i,r,offset),w+.12,.06,y-.08,h+.16,blue,i*ARC,56,56)
  for(let n=0;n<text.length;n++)for(let j=0;j<15;j++)if(glyph[text[n]]&(1<<(14-j))){
    const u=offset-unit*(4*n+j%3+1)+w/2-unit/2,t=y+unit*(4-Math.floor(j/3))
    b.wall(side(i,r+.035,u),side(i,r+.035,u+unit),t,t+unit,light,89)
  }
}
export function* shaft(b){
  // Replace a panel with an annulus, leaving a real view through the round light.
  for(let i=0;i<48;i+=2){
    const at=(t,y,d=0)=>[p(i+t,radius(y)+d),y]
    let last=i===0||i===46?5.75:BASE
    const panel=top=>{
      if(top>last)b.quad([at(0,last),at(2,last),at(2,top),at(0,top)],white,42,.6,(top-last)/3)
      last=top
    }
    for(let j=0;j<20;j++){
      const a=j%2*24+8+(j*3%5)*2
      if(a!==i)continue
      const y=tread(j*24+a%24+1)+1.62
      if(y>60.1)continue
      const band=3+7.2*Math.round((y-3)/7.2)
      const h=Math.abs(y-band)<.95?band+(y<band?-.96:.96):y
      panel(h-.64)
      function rim(t,size,d){
        const x=Math.cos(t),z=Math.sin(t),m=Math.max(Math.abs(x),Math.abs(z))
        if(!size){
          const f=(x/m+1)/2,H=h+.64*z/m,l=p(i,radius(H)),r=p(i+2,radius(H))
          return [[l[0]+(r[0]-l[0])*f,l[1]+(r[1]-l[1])*f],H]
        }
        return [side(i+1,radius(h+z*size)+d,x*size),h+z*size]
      }
      for(let k=0;k<16;k++){
        const a=k*Math.PI/8,t=a+Math.PI/8
        for(const [r,s,d,e,c] of [[0,.54,0,-.05,white],[.54,.47,-.05,.12,stone],[.47,.38,.12,.12,white],[.38,.36,.12,-.24,iron]])
          b.quad([rim(a,r,d),rim(t,r,d),rim(t,s,e),rim(a,s,e)],c,c===iron?56:42)
      }
      last=h+.64
    }
    panel(61)
    if(i%8===6)yield
  }
  // North doorway. Shallow shell returns, carved jambs and a fanlight.
  for(const s of [-1,1]){
    const x=X+s*1.84
    b.box(x,Z-7.36,.4,.85,BASE,3.46,stone,0,50,52)
    b.box(x,Z-7.36,.56,.97,5.65,.22,white,0,52,52)
    b.box(x-s*.19,Z-7.46,.16,.53,BASE,3.34,0x774930,0,27,30)
    b.box(x+s*.64,Z-7.1,.17,.25,4.1,.57,light,0,89,56)
  }
  for(let j=0;j<24;j++){
    const q=(k,r)=>[[X+r*Math.cos(k*ARC),Z-7.71],5.81+.74*r*Math.sin(k*ARC)]
    b.quad([q(j,2.11),q(j+1,2.11),q(j+1,1.57),q(j,1.57)],stone,52,.13,.24)
    b.quad([q(j,1.57),q(j+1,1.57),q(0,0),q(0,0)],0x9c7449,29,.2,.75)
  }
  b.box(X,Z-7.58,4.35,.61,5.64,.21,gold,0,28,52)
  // Hall, with a brass-inlaid stone floor and a timber ticket counter.
  for(let i=0;i<48;i++){
    b.flat(slab(i,1.94,7.39),BASE,0xe7e1d7,52,undefined,2)
    if(i<2||i>=46)b.flat(slab(i,7.39,7.66),BASE,stone,52)
    for(const r of [5.2,6.49])b.flat(slab(i,r,r+.06),BASE+.012,blue,56)
  }
  const counter=(x,z,w,d,y,h,c,id)=>b.box(X+x,Z+z,w,d,BASE+y,h,c,0,id,id)
  counter(-3.48,-4.04,2.2,.76,0,.94,0x865139,30)
  counter(-3.48,-4.04,2.31,.87,.94,.09,stone,52)
  counter(-3.48,-4.44,2.15,.04,.12,.1,gold,28)
  counter(-4,-4,.44,.28,1.03,.32,iron,56)
  counter(-3.24,-4.25,.24,.14,1.03,.05,white,50)
  for(const x of [-4.24,-2.72])counter(x,-4.04,.047,.06,1.03,1.12,gold,56)
  sign(b,0,4.04,BASE+2.2,'TICKETS',.28,-3.48)
  yield
  // Screening between the hall and the underside of the first flight.
  for(let i=4;i<24;i++)b.wall(p(i,4.49),p(i+1,4.49),BASE,tread(i),stone,53,.31,1.6)
  b.wall(p(24,2),p(24,4.5),BASE,BASE+3,stone,53,1.25,1.5)
  // Two lift doors under the shared indicator, and open metal framing
  // on the upper shaft, so the stair flights pass the rider at eye level.
  for(let i=0;i<48;i+=2){
    if(i!==2)b.box(...p(i,2.04),.085,.09,BASE,63,iron,i*ARC,56,56)
    if(i>=6&&i<46)b.wall(p(i,2.04),p(i+2,2.04),BASE,DECK+3.4,0xabb7bc,49,.3,22)
  }
  for(const y of [BASE,DECK]){
    for(const i of [0,4]){
      for(const s of [-1,1]){
        b.box(...side(i,2.03,s*.25),.487,.105,y,2.24,steel,i*ARC,56,56)
        b.box(...side(i,2.05,s*.52),.065,.15,y,2.28,gold,i*ARC,56,56)
      }
      b.box(...p(i,2.06),1.13,.17,y+2.24,.09,iron,i*ARC,56,56)
    }
    b.box(...p(2,2.11),.13,.09,y+1.05,.33,iron,2*ARC,56,56)
    b.box(...p(2,2.17),.061,.05,y+1.17,.06,light,2*ARC,89,89)
    sign(b,2,2.16,y+2.42,'LIFT',.22)
  }
  yield
  for(let i=4;i<480;i++){
    const y=tread(i),h=tread(i-1),landing=i%24<4
    const face=slab(i,2.025,4.55)
    b.flat(face,y,landing?0xd3c3a9:0xe2dfdb,54,undefined,2)
    if(!landing){
      b.wall(face[0],face[3],h,y,0xb0a495,52,1.27,.08)
      b.flat(slab(i,2.1,4.49,.1),y+.006,blue,56)
    }
    b.wall(p(i,4.55),p(i+1,4.55),y-.23,y,stone,50,.24,.11)
    if(i%2===0){
      const u=p(i,4.48),v=p(i+2,4.48)
      b.beam(u,v,y+.93,tread(i+2)+.93,.075,iron,56)
      b.box(...u,.043,.043,y,.95,steel,i*ARC,56,56)
    }
    if(i%24===0){
      sign(b,i+2,2.115,y+1.33,String(i/24),.39)
      b.box(...p(i+2,2.13),.61,.18,y+2.28,.07,light,(i+2)*ARC,89,89)
    }
    if(i%24===23)yield
  }
  sign(b,9,2.15,BASE+1.84,'<STAIRS',.21)
  sign(b,26,2.12,BASE+1.32,'0',.38)
  sign(b,10,2.12,DECK+1.32,'20',.38)
  // The final flight rises through a half-disc. The other half is level.
  for(let i=0;i<48;i++){
    if(i<24)b.flat(slab(i,2,4.84),DECK,stone,52,undefined,2)
    else b.flat(slab(i,4.54,4.84),DECK,stone,52,undefined,2)
    b.flat(slab(i,4.84,7.44),DECK,0xd3cfca,54,undefined,1.6)
    b.flat(slab(i,6.91,7.03),DECK+.009,0xb68d60,52)
    b.flat(slab(i,0,4.84),65.88,white,42)
  }
  b.beam(p(24,2),p(24,4.54),DECK+1,DECK+1,.077,iron,56)
  for(let j=0;j<12;j++)b.box(...p(24,2+.22*j),.045,.045,DECK,1,steel,0,56,56)
  yield
  for(let i=0;i<48;i+=8){
    const open=i<24
    for(let j=4;j<8;j++)b.wall(p(i+j,4.84),p(i+j+1,4.84),DECK,65.91,white,42)
    if(!open){
      // Above the stairwell the sill protects the drop inside.
      for(let j=0;j<4;j++)b.wall(p(i+j,4.84),p(i+j+1,4.84),DECK,DECK+1.11,stone,52)
    }
    for(let j=0;j<16;j++){
      const arch=(t,r)=>[p(i+2+2*r*Math.cos(t*Math.PI/16),4.84),DECK+2.1+r*Math.sin(t*Math.PI/16)]
      b.quad([arch(j,1),arch(j+1,1),[arch(j+1,1)[0],65.91],[arch(j,1)[0],65.91]],white,42)
      b.quad([arch(j,1),arch(j+1,1),arch(j+1,.88),arch(j,.88)],stone,52)
    }
    for(const j of [i,i+4])b.box(...p(j,4.83),.23,.27,DECK,2.19,stone,j*ARC,52,52)
    b.box(...p(i+6,4.99),.14,.15,DECK+1.75,.54,light,(i+6)*ARC,89,56)
  }
  // Wildlife-style binocular heads with paired lenses and pivot forks.
  for(const i of glasses){
    const q=p(i,7.05)
    b.drum(...q,DECK,.24,.09,iron,56,.18,12)
    b.drum(...q,DECK+.09,.083,1.22,steel,56,.074,10)
    b.box(...q,.48,.2,DECK+1.24,.21,blue,i*ARC,56,56)
    for(const s of [-1,1]){
      const a=side(i,6.83,s*.106),d=side(i,7.24,s*.106)
      b.beam(a,d,DECK+1.48,DECK+1.45,.18,iron,56)
      b.blob(...a,DECK+1.48,.064,.064,.064,0x162935,56,8)
      b.blob(...d,DECK+1.45,.087,.087,.087,0x568395,56,8)
    }
  }
}
