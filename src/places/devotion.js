import {craft,pi,signs,wood,iron,brass,copper} from './ktm-craft.js'
import {statue} from '../statues.js'

// What stands round a living shrine: holy men, sellers, wood for the ghats,
// votive stones, small pagodas. All in the local frame `f` of ktm-craft
// (x along the front, +z towards the visitor) and counted in hundreds of
// triangles, because dozens of them are near the player at once.
export const cloths=[0xc8391f,0xe58a1f,0xd9b23a,0x8f2235,0x2f6f73,0x3c5388,0xe9dfc6,0xb8543a]
const pigments=[0xc21d22,0xe0641c,0xe9b41e,0xb51f63,0xf0e7d6,0x2f6b9c,0x6d2a86,0x2f7f4a]
const tau=pi*2,hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)}

// A tapered limb with rounded shading: six sides, twelve triangles.
export function limb(b,p,y,q,h,r,s,c,id=50,n=6){
  const dx=q[0]-p[0],dz=q[1]-p[1],dy=h-y,l=Math.hypot(dx,dy,dz)||1
  const d=[dx/l,dy/l,dz/l],a=Math.abs(d[1])>.9?[1,0,0]:[0,1,0]
  let u=[a[1]*d[2]-a[2]*d[1],a[2]*d[0]-a[0]*d[2],a[0]*d[1]-a[1]*d[0]]
  const m=Math.hypot(...u);u=u.map(v=>v/m)
  const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]]
  const at=(i,e)=>{const t=i*tau/n,C=Math.cos(t),S=Math.sin(t),k=e?s:r,N=[0,1,2].map(j=>u[j]*C+v[j]*S)
    return [[(e?q[0]:p[0])+N[0]*k,(e?q[1]:p[1])+N[2]*k],(e?h:y)+N[1]*k,c,id,i/n*Math.max(1,Math.round(r*12)),e*l*1.2,N]}
  for(let i=0;i<n;i++){
    const A=at(i,0),B=at(i+1,0),C=at(i+1,1),D=at(i,1)
    b.vert(...A);b.vert(...B);b.vert(...C);b.vert(...C);b.vert(...D);b.vert(...A)
  }
}

// Seated with crossed legs, as on the platforms at Pashupati: ash on the skin,
// matted hair in a knot or a wound turban, beads, a staff laid ready.
export function sadhu(b,f,x,z,y,turn,k=0){
  const c=Math.cos(turn),s=Math.sin(turn),g=(u,v)=>f(x+c*u-s*v,z+s*u+c*v),a=f.a+turn
  const skin=[0x9a7258,0xb0a196,0x82583f,0xa88d7a][k%4],robe=[0xdd6a1c,0xc74a1c,0xe39a24,0xb33a24][(k*3+1)%4],bare=k%3===1
  const ball=(u,h,v,w,t,d,q,n=9,id=50)=>b.blob(...g(u,v),y+h,w,t,d,q,id,n,a,.6)
  const arm=(p,h,q,t,r,e,q2)=>limb(b,g(...p),y+h,g(...q),y+t,r,e,q2)
  b.box(...g(0,.08),1.02,.86,y,.03,[0x7c3a2c,0x355048,0x6a5a46][k%3],a,50,50)
  ball(0,.13,-.03,.23,.13,.2,robe,10)
  for(const e of signs){
    arm([.12*e,-.02],.14,[.37*e,.2],.12,.098,.07,robe)
    arm([.37*e,.2],.12,[-.05*e,.33],.075,.066,.042,bare?skin:robe)
    ball(-.12*e,.06,.345,.1,.038,.045,skin,6)
  }
  const chest=bare?skin:robe
  b.lathe(...g(0,-.03),[[.17,y+.1],[.165,y+.26],[.185,y+.42],[.17,y+.52],[.07,y+.585],[.05,y+.66]],chest,50,10,.5)
  ball(0,.5,-.03,.225,.075,.1,chest,9)
  for(const e of signs){
    arm([.215*e,-.03],.5,[.27*e,.03],.29,.052,.042,k%2&&e>0?robe:bare?skin:robe)
    arm([.27*e,.03],.29,[.16*e,.25],.215,.041,.029,skin)
    ball(.15*e,.215,.275,.034,.026,.045,skin,6)
  }
  ball(0,.745,-.01,.078,.108,.09,skin,10)
  ball(0,.735,.078,.014,.021,.019,skin,5)
  const hair=[0x3a2a20,0xa89c8c,0x5a4030,0x2b2420][k%4]
  // Beard, falling to the chest.
  b.quad([[g(-.05,.085),y+.52],[g(.05,.085),y+.52],[g(.07,.063),y+.71],[g(-.07,.063),y+.71]],hair,30,.4,.7)
  ball(0,.655,.05,.06,.075,.043,hair,8,30)
  if(k%2){
    for(let i=0;i<4;i++)b.lathe(...g(0,-.012),[[.072-.004*i,y+.795+.03*i],[.103-.012*i,y+.81+.03*i],[.07-.012*i,y+.832+.03*i]],i%2?0xe07a1f:0xc9531c,50,10,.3)
    ball(0,.91,-.01,.06,.03,.06,0xd96a1c,7)
  }else{
    ball(0,.79,-.035,.088,.083,.085,hair,9,30)
    ball(.01,.91,-.03,.057,.066,.055,hair,8,30)
    for(const e of signs)arm([.07*e,-.05],.78,[.12*e,-.04],.46,.022,.012,hair)
  }
  // Three lines of ash and a red mark on the forehead.
  for(let i=0;i<3;i++)b.wall(g(-.042,.083-.003*i),g(.042,.083-.003*i),y+.778+i*.012,y+.785+i*.012,0xf1e6cf,50)
  b.wall(g(-.009,.088),g(.009,.088),y+.772,y+.812,0xc3221b,50)
  for(const e of signs)b.wall(g(.032*e-.013,.0815),g(.032*e+.013,.0815),y+.75,y+.76,0x1d1613,50)
  // Beads.
  for(let r=0;r<2;r++)for(let i=0;i<8;i++){
    const at=t=>{const w=(t/8-.5)*2;return [g(w*(.1+.015*r),.075+.05*(1-w*w)+.02*r),y+.6-(.16+.09*r)*(1-w*w)]}
    const [p,h]=at(i),[q,t]=at(i+1)
    b.quad([[p,h-.012],[q,t-.012],[q,t+.012],[p,h+.012]],r?0x6d3520:0xe4a62c,50)
  }
  b.drum(...g(.36,.4),y,.05,.09,brass,56,.072,8);b.drum(...g(.36,.4),y+.09,.045,.035,copper,56,.055,8)
  if(k%2===0){
    // The iron trident stands in a crack of the paving.
    b.drum(...g(-.52,-.1),y,.014,1.62,iron,56,.012,5)
    for(const e of [-1,0,1]){
      if(e)b.beam(g(-.52,-.1),g(-.52+.09*e,-.1),y+1.46,y+1.52,.016,iron,56)
      b.drum(...g(-.52+.09*e,-.1),y+1.5,.012,e?.18:.26,iron,56,0,4)
    }
    b.wall(g(-.52,-.09),g(-.36,-.08),y+1.24,y+1.42,0xc8391f,50)
  }else b.box(...g(-.45,.05),.3,.38,y,.17,robe,a+.3,50,50,.8)
}

// Rows of shoes left on slatted shelves.
export function shoeRack(b,f,x,z,y,w=2.4,rows=3){
  const {box}=craft(b,f)
  for(const s of signs)box(x+s*w/2,z,.05,.3,y-.24,rows*.32+.36,iron,56)
  for(let j=0;j<rows;j++){
    const h=y+.07+j*.32
    for(const d of signs)box(x,z+d*.08,w,.06,h,.025,iron,56)
    const n=Math.floor(w/.29)
    for(let i=0;i<n;i++){
      const r=hash(i*3.1+j*17+x)
      if(r<.16)continue
      const c=[0x2a2524,0x6b4630,0xdad4c8,0x39415a,0x8b2d2b,0xb08a5c,0x4b4b4d][Math.floor(r*97)%7]
      for(const s of signs)b.box(...f(x-w/2+.16+i*.29+s*.052,z+.012*s),.085,.255,h+.025,.075,c,f.a+(r-.5)*.24+s*.04,50,50,.72)
    }
  }
}
export function looseShoes(b,f,x,z,y,n,w=1.6){
  for(let i=0;i<n;i++){
    const r=hash(i*7.7+x*3+z),u=x+(r-.5)*w,v=z+(hash(i*3.3+z)-.5)*.62,t=(hash(i+x)-.5)*1.7
    const c=[0x2a2524,0x6b4630,0xd8d2c6,0x39415a,0x8b2d2b,0xb08a5c][Math.floor(r*61)%6]
    for(const s of signs)b.box(...f(u+s*.058*Math.cos(t),v+s*.058*Math.sin(t)),.085,.25,y,.06,c,f.a+t,50,50,.74)
  }
}

// kinds: beads, flower, powder, puja, brass, cloth, tea
export function stall(b,f,x,z,y,kind,tint=0,roof='sheet',w=2.1){
  const {box,panel,line,ball,pot,swag}=craft(b,Object.assign((u,v)=>f(x+u,z+v),{a:f.a}))
  const g=(u,v)=>f(x+u,z+v),shade=cloths[(tint*5+1)%8],h=y+.66
  // Two trestles, boards, and a cloth that hangs unevenly.
  for(const s of signs){box(s*(w/2-.12),-.32,.06,.06,y,.6,wood,30);box(s*(w/2-.12),.32,.06,.06,y,.6,wood,30)}
  box(0,0,w,.86,y+.6,.05,0xb88b5a,30)
  const n=6
  for(let i=0;i<n;i++){
    const at=(k,t)=>[g(-w/2+w*k/n,.445+.03*(k%2)),t]
    b.quad([at(i,y+.1+.07*hash(i+x)),at(i+1,y+.1+.07*hash(i+1+x)),at(i+1,h),at(i,h)],i%2?shade:(shade&0xfefefe)>>1|0x181010,50,.4,.6)
  }
  b.quad([[g(-w/2,.45),h],[g(w/2,.45),h],[g(w/2,-.43),h],[g(-w/2,-.43),h]],shade,50,w,.8)
  const back=kind==='beads'||kind==='puja'||kind==='cloth'||kind==='flower'
  if(back){
    for(const s of signs)box(s*(w/2-.04),-.42,.05,.05,y,2.05,wood,30)
    box(0,-.42,w,.045,y+2,.045,wood,30)
    if(kind!=='flower')box(0,-.42,w,.04,y+1.38,.04,wood,30)
  }
  if(kind==='beads'){
    // Strands of rudraksha, crystal, coral and turquoise, close together.
    const m=Math.floor(w/.047)
    for(let i=0;i<m;i++){
      const u=-w/2+.06+i*(w-.12)/(m-1),r=hash(i*1.7+x),l=.44+.2*r,c=[0x5b2d17,0x6f3a1e,0x8a4a26,0x41210f,0x9d2a21,0xe2d8c4,0x2c7f86,0xd98a24][Math.floor(r*47)%8]
      panel(u,-.375,.026,y+1.98-l,l,c,50)
      panel(u,-.37,.036,y+1.95-l,.05,c===0x9d2a21?0xe5ad3c:0xb3281f,50)
      if(i%2)panel(u,-.375,.024,y+.94+.1*hash(i),.42-.1*hash(i),[0x5b2d17,0x7a3f20,0x2b4a7a][i%3],50)
    }
    for(let i=0;i<10;i++)for(let j=0;j<3;j++){
      const r=hash(i*5+j*11+x),c=[0x5b2d17,0x7e4424,0xe5ddca,0x2f7f86,0xa52a22][Math.floor(r*31)%5]
      b.drum(...g(-w/2+.14+i*(w-.28)/9,-.2+j*.24),h,.075,.028,c,50,.066,7)
      b.drum(...g(-w/2+.14+i*(w-.28)/9,-.2+j*.24),h+.028,.04,.002,shade,50,.03,5)
    }
  }else if(kind==='flower'){
    for(let k=0;k<7;k++){
      const u=(k-3)*w/7.4,l=.5+.3*hash(k+x)
      for(const s of signs)limb(b,g(u+s*.05,-.36),y+2,g(u+s*.03,-.36),y+2-l,.042,.046,k%3===1?0xf6c42c:k%3?0xf08a1c:0xd9531c,50,5)
      ball(u,-.36,y+1.98-l,.09,.06,.06,k%2?0xf08a1c:0xb3241f,50,6)
    }
    for(let k=0;k<4;k++){
      const u=(k-1.5)*w/4.2,c=[0xf29018,0xf6c22a,0xb01f3c,0xf4e9d8][k]
      b.drum(...g(u,.05),h,.17,.13,0x9a6c40,28,.23,10)
      ball(u,.05,h+.13,.21,.12,.21,c,50,9)
      for(let i=0;i<7;i++)ball(u+.13*Math.sin(i*.9*2),.05+.13*Math.cos(i*.9*2),h+.2,.048,.04,.048,c-0x101000,50,5)
    }
    for(let i=0;i<8;i++)b.drum(...g(-w/2+.15+i*(w-.3)/7,.34),h,.055,.03,0x4c6b33,50,.075,6)
  }else if(kind==='powder'){
    // Heaped colour, each with its little tin spoon.
    const m=Math.floor(w/.27)
    for(let i=0;i<m;i++)for(let j=0;j<3;j++){
      const u=-w/2+.15+i*(w-.3)/(m-1),v=-.27+j*.27,c=pigments[(i*3+j*5+tint)%8],t=h+(2-j)*.055
      if(j<2)b.box(...g(u,v),.26,.26,h,(2-j)*.055,0x8a5a35,f.a,30,30)
      b.drum(...g(u,v),t,.085,.035,0xcfc9bd,56,.12,9)
      b.lathe(...g(u,v),[[.112,t+.03],[.082,t+.07],[.045,t+.115],[0,t+.15]],c,50,9,.5)
    }
  }else if(kind==='puja'){
    for(let i=0;i<9;i++){
      const u=(i-4)*w/9.3,c=i%3===1?0xe9b02e:0xb51c22
      b.quad([[g(u-.1,-.37),y+1.45+.08*hash(i)],[g(u+.1,-.35),y+1.43+.08*hash(i)],[g(u+.1,-.39),y+1.98],[g(u-.1,-.39),y+1.98]],c,50)
      panel(u,-.345,.19,y+1.5+.08*hash(i),.035,0xf0c863,28,2)
    }
    for(let i=0;i<8;i++)ball(-w/2+.17+(i%4)*.19+(i>3?.09:0),-.2+.19*(i>3),h+.085,.075,.09,.075,[0x7a5534,0x93683f][i%2],30,7)
    for(let i=0;i<5;i++){
      const u=.02+i*.18
      b.box(...g(u,-.22),.13,.26,h,.1+.05*(i%2),cloths[(i*3)%8],f.a,50,50)
      for(let j=0;j<5;j++)b.beam(g(u-.05+j*.025,.0),g(u-.05+j*.025,.26),h+.03,h+.03,.008,0x5b2c22,50)
    }
    for(let i=0;i<7;i++){
      const u=-w/2+.18+i*(w-.36)/6
      b.drum(...g(u,.31),h,.06,.03,0x57763a,50,.085,7)
      ball(u,.31,h+.045,.058,.03,.058,[0xf08a1c,0xc22a26,0xf4e9d8][i%3],50,6)
    }
  }else if(kind==='brass'){
    for(let i=0;i<13;i++){
      const u=-w/2+.13+(i%7)*(w-.26)/6,v=i<7?.24:-.08,t=i<7?.13:.24+.09*hash(i+x),c=i%3?brass:copper
      if(i===9)statue(b,'buddha',g(u,v),h,f.a,.36,0xd6a04a,56,2)
      else if(i===11)statue(b,'nandi',g(u,v),h,f.a+.6,.26,0xb87c3c,56,2)
      else b.lathe(...g(u,v),[[.055,h],[.1,h+t*.35],[.1,h+t*.55],[.055,h+t*.8],[.08,h+t],[.06,h+t]],c,56,8,.5)
    }
  }else if(kind==='cloth'){
    for(let i=0;i<8;i++){
      const u=(i-3.5)*w/8.4,c=cloths[(i*3+tint)%8],l=.7+.25*hash(i+x)
      b.quad([[g(u-.11,-.33),y+2-l],[g(u+.11,-.36),y+2.02-l],[g(u+.12,-.4),y+2],[g(u-.12,-.4),y+2]],c,50,.4,1)
      panel(u,-.32,.21,y+2.03-l,.05,0xe7c169,28,2)
      for(let j=0;j<4;j++)b.box(...g(u,.12),.21,.42,h+j*.055,.05,cloths[(i+j*3+tint)%8],f.a+.06*(hash(i*j+1)-.5),50,50)
    }
  }else{ // tea and snacks
    pot(-.55,-.05,h,.15,.2,0x8d8d8c,56,10);pot(-.55,-.05,h+.2,.11,.05,iron,56,8)
    for(let i=0;i<8;i++)b.drum(...g(-.15+.12*(i%4),.1+.13*(i>3)),h,.026,.09,0xc98a4a,50,.036,6)
    for(let i=0;i<4;i++){box(.45+.17*(i%2),-.18+.2*(i>1),.15,.17,h,.24,[0xd84a24,0xe7b32c,0x2f6f73,0xb02a5a][i],50)}
    ball(.5,.26,h+.05,.2,.06,.13,0xc98a42,50,8)
  }
  // Shade: a faded tarpaulin on bamboo, or a big hand-stitched umbrella.
  if(roof==='sheet'){
    const c=[0x2f5f94,0xd8762a,0xb23a2c,0x3f7a57,0xe0cfa6][tint%5],W=w/2+.28
    for(const s of signs)for(const [d,t] of [[-.62,2.62],[.92,2.24]])limb(b,g(s*(W-.06),d),y,g(s*(W-.06),d),y+t,.03,.026,0xb59a62,30,5)
    const at=(i,j)=>{const u=i/4,v=j/2;return [g(-W+2*W*u,-.7+1.75*v),y+2.62-.37*v-.17*Math.sin(u*pi)*Math.sin(.3+v*2.4)]}
    for(let i=0;i<4;i++){
      for(let j=0;j<2;j++)b.quad([at(i,j+1),at(i+1,j+1),at(i+1,j),at(i,j)],c,50,.7,.8)
      const [p,t]=at(i,2),[q,e]=at(i+1,2)
      b.quad([[p,t-.13-.05*(i%2)],[q,e-.13-.05*((i+1)%2)],[q,e],[p,t]],(c&0xfefefe)>>1|0x201818,50)
    }
  }else if(roof==='umbrella'){
    const c=cloths[tint%8],o=cloths[(tint+3)%8]
    limb(b,g(.1,-.45),y,g(.1,-.45),y+2.55,.026,.022,iron,56,5)
    for(let i=0;i<12;i++){
      const at=k=>[g(.1+1.35*Math.cos(k*tau/12),-.25+1.35*Math.sin(k*tau/12)),y+2.04-.05*(k%2)]
      const [p,t]=at(i),[q,e]=at(i+1),top=[g(.1,-.45),y+2.56]
      b.quad([[p,t],[q,e],top,top],i%3?c:o,50,1,1)
      b.quad([[p,t-.11],[q,e-.11],[q,e],[p,t]],i%3?o:c,50)
    }
  }
}

// Sawn and split logs stacked between posts, end grain showing.
export function woodpile(b,f,x,z,y,w,h){
  const rows=Math.round(h/.19),n=Math.round(w/.22)
  b.box(...f(x,z),w,.98,y,h-.1,0x5f4634,f.a,30,30)
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const r=hash(i*3.7+j*9.1+x),u=x-w/2+.12+i*(w-.24)/(n-1)+.05*(j%2),t=y+.1+j*.185
    if(j===rows-1&&r<.4)continue
    const R=.075+.032*r,c=[0xcfa274,0xb98a5c,0xdcb88a,0xa07048][Math.floor(r*41)%4],front=.5+.09*r
    const at=k=>[f(u+R*Math.cos(k*tau/6+r*3),z+front),t+R*Math.sin(k*tau/6+r*3)]
    b.quad([at(0),at(1),at(2),at(3)],c,30,.5,.5);b.quad([at(0),at(3),at(4),at(5)],c,30,.5,.5)
    for(let k=0;k<3;k++){const p=at(k),q=at(k+1);b.quad([p,q,[f(u+R*Math.cos((k+1)*tau/6+r*3),z+.4),q[1]],[f(u+R*Math.cos(k*tau/6+r*3),z+.4),p[1]]],0x70523a,30)}
  }
  for(const s of signs)limb(b,f(x+s*(w/2+.05),z+.3),y,f(x+s*(w/2+.05),z+.3),y+h+.25,.04,.04,0x6b4c34,30,5)
}
// The pile on a cremation platform. state 0 laid ready, 1 burning, 2 ash.
export function pyre(b,f,x,z,y,state,fires){
  const g=Object.assign((u,v)=>f(x+u,z+v),{a:f.a})
  const scorch=k=>g(1.18*Math.cos(k*tau/12)*(1+.1*Math.sin(k*3)),.92*Math.sin(k*tau/12)*(1+.12*Math.cos(k*2)))
  if(state)for(let i=0;i<12;i++)b.flat([g(0,0),scorch(i),scorch(i+1)],y+.012,0x4a4542,53,[0,1,2],2)
  if(state===2){
    b.blob(...g(0,0),y+.02,.85,.13,.5,0x9f9a94,49,12,f.a,1);b.blob(...g(.2,.06),y+.09,.4,.1,.28,0xbdb8b0,49,9,f.a,1)
    for(let i=0;i<7;i++){const a=i*2.4;limb(b,g(.5*Math.sin(a),.32*Math.cos(a)),y+.11,g(.5*Math.sin(a)+.34*Math.cos(i*5),.32*Math.cos(a)+.2*Math.sin(i*5)),y+.06,.05,.035,0x2c2724,30,5)}
    if(fires)fires.push([...g(0,0),y+.15,0,.42])
    return
  }
  const rows=state?4:6
  for(let j=0;j<rows;j++)for(let k=0;k<(j%2?6:4);k++){
    const r=hash(j*7+k*3+x),t=y+.1+j*.155,R=.07+.02*r,c=state?(j>1?0x2b2522:0x5b4434):[0xb98a5c,0x9a6d48,0xc9a076][Math.floor(r*29)%3]
    if(j%2){const u=-.86+k*.34;limb(b,g(u,-.5-.12*r),t,g(u+.05*r,.5+.1*r),t,R,R*.92,c,30,6)}
    else{const v=-.36+k*.24;limb(b,g(-1.02-.15*r,v),t,g(1.05+.1*r,v+.03),t,R*1.1,R,c,30,6)}
  }
  if(!state){
    // Straw laid under the logs, marigold garlands on top, water pots beside.
    b.blob(...g(0,0),y+.06,.98,.09,.52,0xc9aa62,63,10,f.a,.7)
    for(const e of signs)for(let i=0;i<8;i++){
      const at=k=>[g(e*.45+.05*Math.sin(k*2),-.55+1.1*k/8),y+1.02+.06*Math.sin(k*pi/8)]
      const [p,h]=at(i),[q,t]=at(i+1);limb(b,p,h,q,t,.045,.045,i%2?0xf08a1c:0xf4bd2a,50,5)
    }
  }else{
    for(let i=0;i<9;i++)b.blob(...g(.75*Math.sin(i*4.1),.35*Math.cos(i*2.7)),y+.33+.1*(i%3),.1,.05,.08,i%2?0xf2641c:0xff9a2c,89.1,5,0,1)
    fires?.push([...g(-.4,0),y+.42,1,.72],[...g(.35,.05),y+.42,1,.88],[...g(0,-.1),y+1.15,0,1])
  }
}

// A low stone shrine with a linga or a small Buddha in its niche, whitewashed,
// moss at the foot and vermilion round the opening.
export function chaitya(b,p,a,y,s,k=0,n=14){
  const lime=[0xe9e4d8,0xc9c6bc,0xf2eee4,0xb3b2a8][k%4],box=(w,h0,h,c,id,t=1)=>b.box(...p,w*s,w*s,y+h0*s,h*s,c,a,id,id,t)
  const f=(u,v)=>[p[0]+s*(u*Math.cos(a)-v*Math.sin(a)),p[1]+s*(u*Math.sin(a)+v*Math.cos(a))]
  box(1.32,0,.2,0x9c9a90,53);box(1.12,.2,.17,0xb0aca2,53);box(.92,.37,.6,lime,51);box(1.06,.97,.11,lime,51)
  for(let i=0;i<4;i++){
    const c=Math.cos(i*pi/2),q=Math.sin(i*pi/2),g=(u,v)=>f(u*c-v*q,u*q+v*c)
    b.wall(g(-.21,.468),g(.21,.468),y+.45*s,y+.86*s,0x443a35,53)
    b.quad([[g(-.29,.475),y+.86*s],[g(.29,.475),y+.86*s],[g(.05,.478),y+1.04*s],[g(-.05,.478),y+1.04*s]],i?lime:0xb8442f,51)
    b.blob(...g(0,.47),y+.6*s,.09*s,.15*s,.05*s,i?0x8c877e:0xa9452e,53,6,a,1)
  }
  b.lathe(...p,[[.5,1.08],[.51,1.2],[.44,1.5],[.27,1.72],[.18,1.76]].map(([r,h])=>[r*s,y+h*s]),lime,51,n,1.4)
  box(.3,1.74,.2,lime,51)
  b.lathe(...p,[[.2,1.94],[.13,2.13],[.05,2.42],[.09,2.45],[.03,2.52],[0,2.68]].map(([r,h])=>[r*s,y+h*s]),k%3?0xa39c90:brass,k%3?53:56,8,.8)
}

// A small Newar temple. tiers: [half width of the core, core height, half width of the eave, rise of the roof]
export function* pagoda(b,x,z,a,y,o,near){
  const {tiers,plinth=[[0,.3]],metal=false,door=0,fringe=0xb52a22,brick=0xb1553f}=o
  const f=Object.assign((u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)],{a})
  const side=i=>{const c=Math.cos(i*pi/2),s=Math.sin(i*pi/2);return Object.assign((u,v)=>f(u*c-v*s,u*s+v*c),{a:a+i*pi/2})}
  let h=y
  for(const [grow,rise] of plinth){
    const w=2*(tiers[0][0]+grow)
    b.box(x,z,w,w,h,rise,0xa9a097,a,53,54);h+=rise
    if(near)for(let i=0;i<4;i++){const g=side(i);b.beam(g(-w/2,w/2),g(w/2,w/2),h-.005,h-.005,.09,0xc9c0b2,54)}
  }
  const base=h
  for(const [j,[w,l,e,r]] of tiers.entries()){
    const lo=h+l,next=tiers[j+1]?.[0]??.16,peak=lo+r
    for(let i=0;i<4;i++){
      const g=side(i)
      b.wall(g(-w,w),g(w,w),h,lo+.25,j?0x8d6a58:brick,j?29:37,j?Math.round(w*3):w,j?2:l/2)
      // Roof plane, with the slight upturn at the hips.
      const N=near?5:1,at=(u,t)=>{const k=e+(next-e)*t;return [g(u*k,k),lo+r*t+(1-t)*.16*Math.abs(u)**4-(near?.1*Math.sin(t*pi):0)]}
      for(let k=0;k<N;k++)for(let m=0;m<(near?3:1);m++){
        const M=near?3:1,u0=2*k/N-1,u1=2*(k+1)/N-1
        const c=metal?[0xd9a441,0xc98f35,0xe6b859][(k+m*2+i)%3]:[0x9a5b45,0xa86650,0x8e513f][(k*2+m+i)%3]
        b.quad([at(u0,m/M),at(u1,m/M),at(u1,(m+1)/M),at(u0,(m+1)/M)],c,metal?56:58,(e*2/N)/2,r/M)
      }
      b.wall(g(-e,e),g(e,e),lo-.16,lo+.02,0x6f3b2c,27,Math.round(e*3))
      b.quad([[g(-w,w),lo-.05],[g(w,w),lo-.05],[g(e,e),lo-.15],[g(-e,e),lo-.15]],0x5b3a2c,30,e,1)
      if(!near)continue
      // Hip ridge, corner bird, rafters under the eave, carved struts.
      for(let k=0;k<3;k++){const [p,t]=at(1,k/3),[q,v]=at(1,(k+1)/3);b.beam(p,q,t+.1,v+.1,.13,metal?0xc08a3c:0x8a4c3a,metal?56:58)}
      b.beam(g(e,e),g(e+.2,e+.2),lo+.2,lo+.48,.07,brass,56)
      const n=Math.max(3,Math.round(w*1.7)),foot=lo-Math.min(l*.55,(e-w)*.95+.1)
      for(let k=0;k<=n;k++){
        const u=(k/n*2-1)
        b.beam(g(u*w*.96,w+.03),g(u*(e-.2),e-.22),foot,lo-.14,.13,[0x9a4a34,0x7d5540,0xa8683f][k%3],27)
      }
      for(let k=0;k<Math.round(e*3);k++){const u=(k+.5)/Math.round(e*3)*2-1;b.beam(g(u*w,w),g(u*e*.985,e*.985),lo-.07,lo-.13,.055,0x7a4a36,30)}
      // Gathered red cloth all along the eave, and the row of little bells.
      if(fringe)for(let k=0,m=Math.round(e*6);k<m;k++){
        const q=t=>[g((t/m*2-1)*(e-.03),e-.02+.035*(t%2)),lo-.15]
        const [p]=q(k),[s]=q(k+1),d=.3+.04*Math.sin(k*2.3)
        b.quad([[p,lo-.15-d],[s,lo-.15-d],[s,lo-.14],[p,lo-.14]],k%2?fringe:(fringe&0xfefefe)>>1|0x401008,50)
        if(k%4===0)b.quad([[p,lo-.15-d],[s,lo-.15-d],[s,lo-.1-d],[p,lo-.1-d]],0xe2ab3f,28)
      }
      for(let k=0;k<Math.round(e*2);k++){const u=(k+.5)/Math.round(e*2)*2-1;b.drum(...g(u*(e+.03),e+.05),lo-.3,.05,.11,brass,56,.02,5)}
      if(j){
        // Little lattice window in the upper drum.
        b.box(...g(0,w+.03),.62,.09,h+l*.2,Math.min(.62,l*.5),0x6d4330,a+i*pi/2,29,27)
        continue
      }
      // Carved cornice, corner posts, and a door or blind window with its torana.
      for(const [t,c,id,s] of [[l-.34,0xa9634a,28,.17],[.02,0x8f8880,53,.2],[l*.62,0x9a5a42,28,.09]])b.beam(g(-w,w+.03),g(w,w+.03),h+t+s,h+t+s,s,c,id)
      for(const s of signs)b.box(...g(s*(w-.1),w-.05),.26,.26,h,l,0x8a5a44,a+i*pi/2,27,27)
      const open=i===door||o.open,W=w*.42,H=l*.6
      b.box(...g(0,w+.02),2*W+.5,.16,h,H+.2,0x6e412f,a+i*pi/2,27,27)
      b.wall(g(-W,w+.115),g(W,w+.115),h+.1,h+H,open?0x3a2a24:0xa88a70,open?31:29,open?1:2)
      b.beam(g(-W-.5,w+.13),g(W+.5,w+.13),h+H+.16,h+H+.16,.16,0x8a5438,28)
      for(let k=0;k<10;k++){
        const c=t=>[g((W+.2)*Math.cos(pi*t/10),w+.17-.02*Math.sin(pi*t/10)),h+H+.14+.62*Math.sin(pi*t/10)]
        const [p,t]=c(k),[q,v]=c(k+1)
        b.quad([[g((W+.2)*Math.cos(pi*k/10),w+.15),h+H+.14],[g((W+.2)*Math.cos(pi*(k+1)/10),w+.15),h+H+.14],[q,v],[p,t]],open?0xcf9a45:0x9c6a48,32,.4,.5)
        b.beam(p,q,t+.05,v+.05,.09,open?brass:0x7e4c36,open?56:27)
      }
      if(open){
        statue(b,'mask',g(0,w+.17),h+H+.2,a+i*pi/2,.34,brass,56,2)
        for(const s of signs)for(let k=0;k<3;k++)b.box(...g(s*(W+.13),w+.12),.17,.1,h+.15+k*H*.31,H*.27,k%2?0xb9843f:brass,a+i*pi/2,32,56)
      }
    }
    if(near)yield
    h=lo+r*.72
  }
  const top=h+tiers.at(-1)[3]*.28
  if(near){
    b.box(x,z,.42,.42,top-.12,.2,0xc99540,a,56,56)
    b.lathe(x,z,[[.2,.06],[.27,.14],[.13,.27],[.22,.42],[.21,.55],[.08,.68],[.12,.74],[.04,.9],[0,1.18]].map(([r,t])=>[r,top+t]),0xe0ac48,56,12,.8)
  }else b.drum(x,z,top,.2,1.1,0xe0ac48,56,0,5)
  return base
}

// Spotted deer. pose 0 grazing, 1 looking up, 2 lying.
export function deer(b,x,z,a,pose,k=0,stag=false){
  const c=Math.cos(a),s=Math.sin(a),f=(u,v)=>[x+u*c-v*s,z+u*s+v*c],y=pose===2?-.42:0
  const coat=[0xb9794a,0xc4865a,0xa96c42][k%3],leg=0xa07a55
  b.blob(...f(0,0),y+.74,.17,.19,.42,coat,50,12,a,1)
  b.blob(...f(0,.26),y+.76,.155,.19,.2,coat,50,9,a,1)
  b.blob(...f(0,-.3),y+.77,.16,.18,.19,coat,50,9,a,1)
  b.blob(...f(0,.02),y+.63,.13,.11,.34,0xe5d6bd,50,8,a,1)
  if(pose===2)for(const e of signs)for(const v of [-.24,.2])limb(b,f(e*.15,v),.08,f(e*.2,v+.3),.05,.045,.022,leg,50,5)
  else for(const e of signs)for(const v of [-.31,.27]){
    limb(b,f(e*.09,v),.66,f(e*.09,v+(v<0?-.05:.02)),.34,.06,.027,coat,50,5)
    limb(b,f(e*.09,v+(v<0?-.05:.02)),.35,f(e*.09,v),.0,.025,.02,leg,50,5)
  }
  const head=pose?[.5,y+1.27]:[.74,.2],neck=pose?1:0
  limb(b,f(0,.34),y+.84,f(0,neck?.47:.66),neck?y+1.2:.34,.1,.062,coat,50,7)
  b.blob(...f(0,head[0]+.03),head[1],.062,.065,.13,coat,50,8,a,1)
  b.blob(...f(0,head[0]+.15),head[1]-.03,.036,.036,.055,0x3b2a20,50,6,a,1)
  for(const e of signs){
    b.quad([[f(e*.05,head[0]-.05),head[1]+.03],[f(e*.17,head[0]-.07),head[1]+.08],[f(e*.16,head[0]-.07),head[1]+.13],[f(e*.05,head[0]-.06),head[1]+.08]],0xc79a70,30)
    if(!stag)continue
    limb(b,f(e*.03,head[0]-.04),head[1]+.05,f(e*.2,head[0]-.16),head[1]+.36,.016,.012,0xc3a77f,30,4)
    limb(b,f(e*.2,head[0]-.16),head[1]+.36,f(e*.15,head[0]-.05),head[1]+.62,.012,.006,0xc3a77f,30,4)
    limb(b,f(e*.09,head[0]-.08),head[1]+.15,f(e*.13,head[0]+.08),head[1]+.29,.011,.005,0xc3a77f,30,4)
  }
  for(let i=0;i<12;i++)for(const e of signs){
    const v=-.36+.066*i,u=.168*Math.sqrt(Math.max(0,1-(v/.47)**2))+.007,h=y+.8+.05*Math.sin(i*2.6)
    b.quad([[f(e*u,v),h],[f(e*u,v+.025),h],[f(e*u,v+.025),h+.026],[f(e*u,v),h+.026]],0xefe2ca,50)
  }
  b.quad([[f(-.04,-.47),y+.62],[f(.04,-.47),y+.62],[f(.03,-.45),y+.84],[f(-.03,-.45),y+.84]],0xe9dcc6,50)
}

// Three-tier brass lamp stand used for the evening aarti, and its table things.
export function lampStand(b,p,y,s,flames){
  b.lathe(...p,[[.17,0],[.15,.05],[.05,.12],[.045,.42],[.09,.47],[.035,.53],[.03,.95],[.06,1]].map(([r,h])=>[r*s,y+h*s]),0xd6a04a,56,10,.5)
  for(const [r,h] of [[.24,.44],[.185,.72],[.12,.99]]){
    b.lathe(...p,[[.03,h-.03],[r,h],[r+.01,h+.025],[r-.02,h+.02],[0,h+.012]].map(([q,t])=>[q*s,y+t*s]),0xe0b258,56,12,.4)
    const n=Math.round(r*36)
    for(let i=0;i<n;i++)flames.push([p[0]+(r-.01)*s*Math.cos(i*tau/n),p[1]+(r-.01)*s*Math.sin(i*tau/n),y+(h+.02)*s,3,1])
  }
}
// Rows of butter lamps on a board: brass bowls near, flames as sprites.
export function lampRows(b,f,x,z,y,nx,nz,pitch,flames){
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const p=f(x+(i-(nx-1)/2)*pitch,z+(j-(nz-1)/2)*pitch)
    b.drum(...p,y,.022,.045,0xc99038,56,.05,6)
    if(hash(i*3+j*7+x)>.12)flames.push([...p,y+.045,3,.8])
  }
}
