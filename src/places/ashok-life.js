// Things that stand around the four Ashok stupas, and close work for each,
// from the photographs listed in research/landmarks/ashok-*/README.md.
import {statue,rafter} from './lean.js'
import {life,layers,someone,some,level,umber,soot,brass,oldGold,iron,vermilion} from './bhaktapur-life.js'
import {court,signs} from './bhaktapur-craft.js'
const pi=Math.PI,white=0xf0ece2,ochre=0xdc9a22,yellow=0xe9b91e,black=0x24211f,slate=0x3c3a3c
export function yard(b,f){
  const l=life(b,f),{line,ball,box,turned}=l
  // A bar of flat iron with a leaf point: crossed strips and a diamond.
  function spears(x,z,X,Z,y,h,col=ochre,step=.17){
    const L=Math.hypot(X-x,Z-z),n=some(Math.round(L/step),.7,.5),u=(X-x)/L,v=(Z-z)/L
    for(const q of [.14,.8])line(x,z,y+h*q,X,Z,y+h*q,.035,col)
    for(let i=0;i<=n;i++){
      const s=L*i/n,a=x+u*s,c=z+v*s,m=i%8===0,w=m?.03:.011,H=h*(m?1.02:.9)
      b.quad([[f(a-u*w,c-v*w),y],[f(a+u*w,c+v*w),y],[f(a+u*w,c+v*w),y+H],[f(a-u*w,c-v*w),y+H]],col,56)
      b.quad([[f(a+v*w,c-u*w),y],[f(a-v*w,c+u*w),y],[f(a-v*w,c+u*w),y+H],[f(a+v*w,c-u*w),y+H]],col,56)
      const t=m?.05:.032;b.quad([[f(a,c),y+H-.02],[f(a+u*t,c+v*t),y+H+t*1.2],[f(a,c),y+H+t*4],[f(a-u*t,c-v*t),y+H+t*1.2]],m?oldGold:col,56)
    }
  }
  // Votive chaitya: stepped foot, drum, dome, eyed cube and ringed spire.
  function votive(x,z,y,k,col=white,id=51,tip=oldGold,round=true){
    const T=(p,n=14)=>turned(x,z,y,k,p,col,id,n)
    if(round){T([[1,0],[1.02,.14],[.9,.18],[.92,.42],[1,.47],[.8,.54]]);T([[.8,.54],[.82,.62],[.62,.7],[.66,.8],[.64,1.02],[.5,1.24],[.24,1.36],[0,1.38]])}
    else{for(const [w,h,H] of [[2,0,.2],[1.7,.2,.24],[1.8,.44,.09],[1.4,.53,.16]])box(x,z,w*k,w*k,y+h*k,H*k,col,id);T([[.6,.69],[.62,1.02],[.5,1.24],[.24,1.36],[0,1.38]])}
    box(x,z,.36*k,.36*k,y+1.33*k,.24*k,col,id);box(x,z,.5*k,.5*k,y+1.56*k,.07*k,col,id)
    for(let i=0;i<7;i++){const r=.2-.018*i;turned(x,z,y+(1.63+.1*i)*k,k,[[r*.72,0],[r,.045],[r*.72,.09]],col,id,9)}
    turned(x,z,y+2.32*k,k,[[.1,0],[.13,.05],[.05,.12],[.07,.17],[0,.3]],tip,56,8)
    // Small arched niches, where a lamp or a Buddha goes.
    if(level())for(let i=0;i<4;i++){const a=i*pi/2,C=Math.cos(a),S=Math.sin(a),at=(u,v)=>f(x+(u*C-v*S)*k,z+(u*S+v*C)*k),v=round?.68:.72,h=round?.78:.56
      b.quad([[at(-.07,v),y+h*k],[at(.07,v),y+h*k],[at(.07,v),y+(h+.13)*k],[at(-.07,v),y+(h+.13)*k]],0x3a2c25,50);b.quad([[at(-.07,v),y+(h+.13)*k],[at(.07,v),y+(h+.13)*k],[at(0,v),y+(h+.21)*k],[at(0,v),y+(h+.21)*k]],0x3a2c25,50)}
  }
  // The thunderbolt: a bossed grip, lotus collars, four prongs each way.
  function vajra(x,z,y,k,col=0xb98a35){
    b.whole++
    ball(x,z,y,.13*k,.15*k,.15*k,col,56,10)
    const across=f.a+pi/2
    for(const s of signs){
      for(const [u,r] of [[.13,.17],[.2,.2]])for(let i=0;i<9;i++){const a=i*2*pi/9,A=a+2*pi/9,P=(t,q,o)=>[f(x+s*(u+o)*k,z+q*k*Math.cos(t)),y+q*k*Math.sin(t)];b.quad([P(a,r,0),P(A,r,0),P(A,r*.6,.08),P(a,r*.6,.08)],i%2?col:0x8c6526,56);b.quad([P(a,r,0),P(A,r,0),P(A,r*.55,-.05),P(a,r*.55,-.05)],0x8c6526,56)}
      for(let i=0;i<4;i++){const a=i*pi/2+pi/4,p=[[.24,.07],[.32,.24],[.5,.27],[.66,.15],[.74,.02]]
        for(let j=1;j<p.length;j++){const [u,r]=p[j-1],[v,q]=p[j];line(x+s*u*k,z+r*k*Math.cos(a),y+r*k*Math.sin(a),x+s*v*k,z+q*k*Math.cos(a),y+q*k*Math.sin(a),(.075-.01*j)*k,col)}}
      line(x+s*.2*k,z,y,x+s*.8*k,z,y,.05*k,col);ball(x+s*.78*k,z,y,.05*k,.05*k,.05*k,oldGold,56,5)
    }
    b.whole--
  }
  // Black iron tiers with a brass cup at every hook; a few are burning.
  function lampRack(x,z,y,w=1.1,rows=4){
    for(const s of signs)line(x+s*w*.32,z,y,x+s*w*.32,z,y+.62,.045,black)
    for(let j=0;j<rows;j++){
      const W=w*(1-.2*j),h=y+.6+.15*j,d=.2-.045*j
      for(const s of signs){line(x-W/2,z+s*d,h,x+W/2,z+s*d,h,.032,black);if(!j||j===rows-1)line(x+s*W/2,z-d,h,x+s*W/2,z+d,h,.032,black)}
      const n=some(Math.round(W/.17),.7,.5)
      for(const s of signs)for(let i=0;i<n;i++){const u=x+W*((i+.5)/n-.5),q=f(u,z+s*d);b.drum(...q,h+.02,.026,.03,(i+j)%3?brass:0x8b8b86,56,.045,6);if((i*3+j+(s>0?1:0))%4===0)b.drum(...q,h+.05,.013,.05,0xffc650,89,0,4)}
    }
    line(x,z,y+.6,x,z,y+.75+.15*rows,.03,black)
  }
  // Ochre household shrine set into a white wall, with a bell-shaped top.
  function niche(x,z,y,k=1,col=ochre){
    box(x,z,.5*k,.2,y,.09*k,col,50);for(const s of signs)box(x+s*.18*k,z,.1*k,.17,y+.09*k,.42*k,col,50)
    l.panel(x,z+.02,.27*k,y+.09*k,.42*k,0x271510);box(x,z,.56*k,.22,y+.5*k,.07*k,col,50)
    for(const [w,h,H] of [[.46,.57,.08],[.34,.65,.08],[.22,.73,.07]])box(x,z,w*k,.19,y+h*k,H*k,col,50,.86)
    turned(x,z+.02,y+.79*k,k,[[.07,0],[.09,.03],[.03,.09],[0,.16]],oldGold,56,6)
    l.deity(x,z+.06,y+.1*k,.36*k,0xb5512c,50,1);l.tika(x,z+.12,y+.16*k,.03)
  }
  // Sheet-iron awning on yellow posts, its hem cut in scallops.
  function canopy(x,z,w,d,y,h,{top=0x33507e,post=yellow,edge=yellow,legs=signs}={}){
    for(const s of signs)for(const t of legs)box(x+s*w/2,z+t*d/2,.08,.08,y,h+(t<0?.34:0),post,50)
    const P=(u,v,o=0)=>[f(x+u*(w/2+.25),z+v*(d/2+.3)),y+h+.18-.2*v+o]
    b.quad([P(-1,-1,.05),P(1,-1,.05),P(1,1,.05),P(-1,1,.05)],top,57,4,2);b.quad([P(-1,-1),P(1,-1),P(1,1),P(-1,1)],0x2a3342,57,4,2)
    for(const s of signs)line(x-w/2,z+s*d/2,y+h+(s<0?.33:.02),x+w/2,z+s*d/2,y+h+(s<0?.33:.02),.06,post)
    const run=(A,B,n)=>{n=some(n,.7,.5);for(let i=0;i<n;i++){const m=(t,o)=>[[A[0][0]+(B[0][0]-A[0][0])*t,A[0][1]+(B[0][1]-A[0][1])*t],A[1]+(B[1]-A[1])*t+o]
      b.quad([m(i/n,-.12),m((i+1)/n,-.12),m((i+1)/n,.06),m(i/n,.06)],edge,50);b.quad([m((i+.12)/n,-.2),m((i+.88)/n,-.2),m((i+1)/n,-.12),m(i/n,-.12)],i%2?edge:black,50)}}
    run(P(-1,1),P(1,1),Math.round(w/.16));for(const s of signs)run(P(s,-1),P(s,1),Math.round(d/.16))
  }
  // Marble or painted panel with rows of text too small to read from a path.
  function plaque(x,z,y,w,h,{back=0xeae6dd,ink=0x3b3835,frame=0xb5606a,rows=9,seed=1}={}){
    box(x,z-.03,w+.12,.07,y-.06,h+.12,frame,50);l.panel(x,z+.012,w,y,h,back)
    const n=some(rows,.7,.5);for(let i=0;i<n;i++){const q=.5+.4*Math.abs(Math.sin(seed+i*1.7)),u=-w*.42;for(let j=0;j<2;j++){const a=u+w*.44*j;b.quad([[f(x+a,z+.018),y+h*(.9-.82*(i+.24)/n)],[f(x+a+w*.42*q,z+.018),y+h*(.9-.82*(i+.24)/n)],[f(x+a+w*.42*q,z+.018),y+h*(.9-.82*i/n)],[f(x+a,z+.018),y+h*(.9-.82*i/n)]],ink,50)}}
  }
  // Tall prayer flag: one long printed strip down the side of a pole.
  function poleFlag(x,z,y,h,col,s=1){
    box(x,z,.055,.055,y,h,0x9aa1a8,56);ball(x,z,y+h+.05,.05,.09,.05,oldGold,56,6)
    const n=6;for(let i=0;i<n;i++){const q=j=>y+h-.12-(h-1.3)*j/n,w=j=>.36+.05*Math.sin(j*1.9+x),o=j=>.09*Math.sin(j*1.5+x*3);b.quad([[f(x+s*.03,z),q(i+1)],[f(x+s*w(i+1),z+o(i+1)),q(i+1)-.05],[f(x+s*w(i),z+o(i)),q(i)-.05],[f(x+s*.03,z),q(i)]],col,50);if(i&&level())b.quad([[f(x+s*.09,z+.02+o(i)*.4),q(i+.75)],[f(x+s*.28,z+.02+o(i)*.8),q(i+.75)],[f(x+s*.28,z+.02+o(i)*.8),q(i+.2)],[f(x+s*.09,z+.02+o(i)*.4),q(i+.2)]],0x4a4a55,50)}
  }
  // Stone slab bench on two blocks.
  const bench=(x,z,w,y=.08,col=0xb7aea2)=>{for(const s of signs)box(x+s*w*.36,z,.22,.36,y,.36,0x948b80,53);box(x,z,w,.46,y+.36,.09,col,54)}
  // Bell in a square painted frame that one walks through.
  function bellFrame(x,z,y,w=1.2,h=2.3,col=ochre){
    for(const s of signs){box(x+s*w/2,z,.24,.3,y,h,col,50);box(x+s*w/2,z,.32,.38,y,.22,0xb0552f,50)}
    box(x,z,w+.42,.34,y+h,.2,col,50);turned(x,z,y+h-.62,1,[[.2,0],[.21,.05],[.15,.12],[.13,.34],[.05,.42],[0,.43]],0xa9824c,56,10);line(x,z,y+h-.2,x,z,y+h,.03,iron);line(x,z,y+h-.72,x,z,y+h-.45,.035,iron)
  }
  return {...l,spears,votive,vajra,lampRack,niche,canopy,plaque,poleFlag,bench,bellFrame}
}
// Railings that follow the round gallery, on a ring of the given radius.
function* ring(b,site,r,y,h,col,{step=.24,hoop=false}={}){
  const n=some(Math.round(2*pi*r/step),.7,.5),P=(a,q=r)=>site.p(q*Math.cos(a),q*Math.sin(a)),m=Math.round(n/6)
  for(let i=0;i<n;i++){
    const a=i*2*pi/n,A=(i+1)*2*pi/n,p=P(a),q=P(A)
    if(hoop){const at=t=>[P(a+(A-a)*t),y+h*Math.sin(pi*t)];for(let j=0;j<4;j++){const [s,S]=at(j/4),[e,E]=at((j+1)/4);b.quad([[s,S-.025],[e,E-.025],[e,E+.012],[s,S+.012]],col,56)}}
    else{
      const w=.012/r;b.quad([[P(a-w),y],[P(a+w),y],[P(a+w),y+h],[P(a-w),y+h]],col,56)
      if(level()>1)b.quad([[P(a,r-.012),y],[P(a,r+.012),y],[P(a,r+.012),y+h],[P(a,r-.012),y+h]],col,56)
      const t=.036/r;b.quad([[p,y+h-.03],[P(a+t),y+h+.05],[p,y+h+.15],[P(a-t),y+h+.05]],i%6?col:oldGold,56)
      for(const Y of [.12,h-.1])b.quad([[p,y+Y-.017],[q,y+Y-.017],[q,y+Y+.017],[p,y+Y+.017]],col,56)
    }
    if(i%m===m-1)yield
  }
}
const kit=(site,b,u=0,v=0,a=0)=>yard(b,site.frame(u,v,a))
// What every chapel has: garland, lamps, scarlet daubs, stains, a bell.
function chapel(l,r,i,{gate=ochre}={}){
  l.garland(0,r+.74,1.8,.44,i);l.altar(0,r+1.15,.09,1.2,i+3);l.streaks(0,r+.56,2.3,2.5,.6,9,0xcac3b4,i)
  for(const s of signs){l.tika(s*.68,r+.72,1.4,.05);l.lamps(s*1.5,r+1,.09,4);l.blot(s*1.45,r+1.05,.095,.3,soot,i);l.turned(s*1.18,r+.86,1.62,1,[[.09,0],[.095,.03],[.06,.08],[.05,.17],[0,.21]],0xa9824c,56,8);l.line(s*1.18,r+.86,1.8,s*1.18,r+.62,2.12,.022,iron)
    // Folding iron gate pushed back against both sides of the door.
    for(let k=0;k<4;k++)l.box(s*(.36+.07*k),r+.69,.02,.03,.47,1.3,gate,56);for(let k=0;k<3;k++)for(const t of signs)l.line(s*.35,r+.7,.62+.38*k+(t<0?.3:0),s*.58,r+.7,.62+.38*k+(t<0?0:.3),.018,gate)}
}
// ---- Ibahi Tol: the white stupa with its fenced family of chaityas.
export function north(place,x,z,r,a){
  const site=court(x,z,a),{p,block,solids}=site
  block(3,-19.6,11,4.4);block(19.4,-6.6,2.7,2.7);block(19.4,-2.4,1.7,1.7);block(-17.3,3,1.2,1.2)
  place.solids.push(...solids)
  function* gallery(b){
    yield* ring(b,site,r-.24,1.86,.62,ochre)
    for(let i=0;i<4;i++){const l=kit(site,b,0,0,i*pi/2);chapel(l,r,i);for(let k=0;k<4;k++)l.tuft(-1.2+.8*k,r-.5,2.51,.6,k+i);yield}
  }
  function* family(b){
    const l=kit(site,b,3,-19.6)
    l.box(0,0,11,4.4,.02,1.08,0xb9b3a8,51);for(const y of [.28,.74])l.box(0,0,11.06,4.46,y,.035,0x8f897e,51);l.box(0,0,11.16,4.56,1.02,.1,0xcac4b8,54)
    for(const [u,k,q] of [[-3.5,1.25,.1],[0,1.05,-.15],[2.6,.85,.2],[4.3,.6,-.2]]){l.votive(u,q,1.12,k);l.garland(u,q+.72*k,1.12+.95*k,.2*k,u);yield}
    for(let j=0;j<4;j++){const m=yard(b,site.frame(3,-19.6,j*pi/2)),W=j%2?2.15:5.45,D=j%2?5.45:2.15;m.spears(-W,D,W,D,1.12,1.02,ochre,.19);const n=j%2?2:4;for(let i=0;i<n;i++){const u=W*1.7*((i+.5)/n-.5);m.panel(u,(j%2?5.5:2.2)+.045,.24,.42,.26,0x2f241d);b.quad([[site.frame(3,-19.6,j*pi/2)(u-.12,(j%2?5.5:2.2)+.045),.68],[site.frame(3,-19.6,j*pi/2)(u+.12,(j%2?5.5:2.2)+.045),.68],[site.frame(3,-19.6,j*pi/2)(u,(j%2?5.5:2.2)+.045),.84],[site.frame(3,-19.6,j*pi/2)(u,(j%2?5.5:2.2)+.045),.84]],0x2f241d,50)}
      m.streaks(0,(j%2?5.5:2.2)+.04,1.02,W*1.9,.7,j%2?6:14,0x938c7e,j);m.cable(-W,D,2.1,W,D,2.1,.22,j%2?6:14,0);yield}
    l.lamps(-2,2.7,.02,6);l.petals(-2,2.8,.03,.6,14,3)
  }
  function* square(b){
    // Caged chaitya, and the white shrine with its oil-blackened mouth.
    const l=kit(site,b,19.4,-6.6,pi/2);l.box(0,0,2.2,2.2,.02,.2,0x9d978b,53);l.votive(0,0,.22,.88,0xddd8cb,51,oldGold,false)
    for(let j=0;j<4;j++){const m=yard(b,site.frame(19.4,-6.6,j*pi/2));m.spears(-1.3,1.3,1.3,1.3,.02,1.35,ochre,.17);m.line(-1.3,1.3,2.9,1.3,1.3,2.9,.05,ochre);m.box(1.3,1.3,.06,.06,.02,2.9,ochre,56)}yield
    const w=kit(site,b,19.4,-2.4,pi/2);for(const [W,y,h] of [[1.6,.02,.3],[1.36,.32,.14],[1.16,.46,.9],[1.4,1.36,.12],[1.1,1.48,.12]])w.box(0,0,W,W,y,h,white,51);w.panel(0,.6,.36,.62,.5,0x1f1815);w.deity(0,.62,.62,.42,0x55504a,53,1);w.blot(0,.78,.33,.3,soot,2);w.turned(0,0,1.6,1,[[.5,0],[.52,.1],[.34,.34],[.14,.46],[.1,.7],[0,.95]],white,51,12);w.streaks(0,.6,1.34,1,.6,6,0xc6beae,2);w.tika(0,.66,1.05,.05);yield
    // Old stone chaitya whose worn cube still shows two closed eyes.
    const s=kit(site,b,-17.3,3,-pi/2),st=0xa89a80;s.box(0,0,1.1,1.1,.02,.24,st,53);s.box(0,0,.86,.86,.26,.2,0x968b76,53);s.turned(0,0,.46,1,[[.42,0],[.43,.2],[.34,.42],[.16,.5],[0,.5]],0x9c978c,53,14);s.box(0,0,.34,.34,.94,.3,st,53);s.box(0,0,.5,.5,1.23,.08,st,53);for(let i=0;i<5;i++)s.turned(0,0,1.31+.1*i,1,[[.13-.018*i,0],[.17-.02*i,.05],[.12-.018*i,.1]],0x8e8472,53,10)
    for(const e of signs)for(let i=0;i<4;i++){const q=t=>[e*.075+.05*(t/2-1),1.1-.018*Math.sin(t*pi/4)];const [u,h]=q(i),[v,H]=q(i+1);s.line(u,.175,h,v,.175,H,.01,0x5f5546,50)}yield
    const g=kit(site,b);g.motorbike(13.6,-13.4,.02,0);g.motorbike(13.8,-14.6,.02,1);g.motorbike(13.5,-15.8,.02,2);g.birds(-9,-17,.02,14,3.4,3);g.birds(14,4,.02,8,2,8);g.bench(-9,-20.4,1.9,.02);g.bench(-6.4,-20.4,1.9,.02);yield
    g.drying(-4.6,17,.02,2.2,1.5,2,2);g.washing(16.8,-10.2,2.1,21,-10.2,2.2,7,2);for(const u of [16.8,21])g.box(u,-10.2,.06,.06,.02,2.15,umber,30);g.notice(9.6,15.4,.02);g.kharpan(12.9,12.6,.02,0xe88d25)
  }
  layers(place,[[p(0,0),r+3,13,gallery],[p(3,-18),7,16,family],[p(8,-4),13,9,square]])
  place.visitors=[someone(p,1.5,-16.4,'offer',{turn:0}),someone(p,-9,-20.25,'read',{seat:.45,level:.02}),someone(p,-6.6,-20.25,'talk',{seat:.45,level:.02}),someone(p,16.8,-2.6,'offer',{turn:pi/2}),someone(p,-10.6,-15.6,'tea',{kind:'C02'}),someone(p,-8.4,-14.8,'photo',{kind:'C04',turn:2}),someone(p,12.7,11.8,'call'),someone(p,2.2,r+3.4,'talk',{turn:pi}),someone(p,3.4,r+3.2,'phone',{turn:2.4})]
}
// ---- Lagankhel: the great turf mound, blue eaves, a gate on the road.
export function south(place,x,z,r,a){
  const site=court(x,z,a),{p,block,solids}=site
  block(0,r+7,1.5,1.5);block(0,r+11.5,2.2,2.2);for(const s of signs){block(s*2,r+17,.9,.9);block(s*7.1,r+17,9.2,.2);block(s*4.9,r-.06,2.9,1.2)}
  place.solids.push(...solids)
  function* gallery(b){
    yield* ring(b,site,r-.34,1.8,.24,0xcaa13a,{step:.62,hoop:true})
    for(let i=1;i<4;i++){const l=kit(site,b,0,0,i*pi/2);chapel(l,r,i);yield}
  }
  function* door(b){
    const l=kit(site,b);chapel(l,r,0)
    l.canopy(0,r+2.05,3.5,1.9,.09,2.75);yield
    for(const s of signs){
      // White masonry either side of the door, with ochre shrines let in.
      l.box(s*4.9,r-.06,2.9,1.2,.02,1.72,0xe9e5da,51);l.box(s*4.9,r-.06,3.04,1.34,1.74,.12,0xd9d4c6,51);l.streaks(s*4.9,r+.55,1.72,2.7,.9,10,0xc4bdae,s+3)
      for(const [u,k] of [[-.95,.95],[.02,1.15],[.98,.9]]){l.niche(s*4.9+u,r+.56,.55,k);l.blot(s*4.9+u,r+.78,.1,.13,0xa03a2c,u*3+s)}
      for(let k=0;k<5;k++)l.tuft(s*4.9-1.2+.6*k,r-.1,1.86,1,k);yield
    }
    l.lampRack(5.5,r+1.35,.09,1.25,4);l.lampRack(-4.6,r+1.4,.09,1.1,3)
    // Lamp seller's black umbrella.
    {const u=4.2,v=r+1.7,h=2.3,n=8;l.line(u,v,.09,u,v,h+.1,.03,iron);for(let i=0;i<n;i++){const P=(i,q,y)=>{const a=i*2*pi/n;return [site.p(u+q*Math.cos(a),v+q*Math.sin(a)),y]};b.quad([P(i,.98,h-.3),P(i+1,.98,h-.3),P(i+1,.5,h),P(i,.5,h)],i%2?0x23243a:0x2b2c44,50);b.quad([P(i,.5,h),P(i+1,.5,h),P(i,0,h+.12),P(i,0,h+.12)],0x23243a,50)}}
    l.spread(4.4,r+2.1,.1,1.2,.7,2);l.slippers(-1.5,r+2.9,.1,4);l.broom(-3.1,r+.9,.09);l.garland(-4.9,r+.62,1.6,1,2)
    for(const s of signs){l.line(s*3.4-.3,r+5.4,.02,s*3.4-.3,r+5.4,1.1,.04,iron);l.line(s*3.4+.3,r+5.4,.02,s*3.4+.3,r+5.4,1.1,.04,iron);l.plaque(s*3.4,r+5.42,1.05,.95,.72,{frame:0x3f4750,rows:7,seed:s+4})}
  }
  function* court_(b){
    const l=kit(site,b)
    // Brass thunderbolt over a carved mandala full of petals and ash.
    l.turned(0,r+7,.02,1,[[.78,0],[.78,.16],[.62,.2],[.66,.46],[.74,.52],[.74,.62],[0,.62]],slate,53,20)
    for(let i=0;i<16;i++){const q=i*pi/8,P=(t,d,y)=>[p(d*Math.cos(t),r+7+d*Math.sin(t)),y];b.quad([P(q+.04,.69,.646),P(q+pi/8-.04,.69,.646),P(q+pi/8-.1,.5,.648),P(q+.1,.5,.648)],0x57545a,53)}
    l.blot(0,r+7,.655,.3,0xb9b1a5,3);l.petals(0,r+7,.665,.36,24,4);for(const s of signs)l.box(s*.17,r+7,.05,.3,.62,.2,slate,53);l.vajra(0,r+7,.93,.85);yield
    // Black stone chaitya on a stepped foot, seated Buddhas round its lotus.
    const u=0,v=r+11.5;for(const [w,y,h] of [[2.1,.02,.14],[1.8,.16,.12],[1.6,.28,.1],[1.42,.38,.42],[1.62,.8,.12],[1.1,.92,.1],[.96,1.02,.22],[1.02,1.24,.06]])l.box(u,v,w,w,y,h,0x35343a,53)
    l.turned(u,v,1.3,1,[[.3,0],[.44,.1],[.46,.2],[.36,.28],[.27,.3],[.24,.62],[.34,.72],[.33,.86],[.2,1.02],[.14,1.1],[.15,1.2],[.1,1.3],[.11,1.38],[.07,1.5],[.08,1.56],[0,1.86]],0x313037,53,16)
    for(let i=0;i<4;i++){const m=yard(b,site.frame(u,v,i*pi/2));m.deity(0,.27,1.6,.42,0x3d3b42,53,1);m.garland(0,.34,1.72,.14,i);for(const s of signs)m.ball(s*.4,.5,1.12,.08,.09,.06,0x4a484f,53,5)}yield
    l.birds(5,r+9,.02,16,3,2);l.birds(-5.5,r+12,.02,10,2.6,6);for(const s of signs){l.bench(s*8,r+8.4,2.1,.02);l.planter(s*3,r+14.5,.02,1.3,s)}l.altar(0,r+8.2,.03,1.1,5);l.bicycle(8.4,r+13.6,.02,1)
  }
  function* gate(b){
    const l=kit(site,b,0,r+17),wall=0xa5553f
    for(const s of signs){
      for(const [w,y,h,c,id] of [[1,.02,.5,0x8f8578,53],[.78,.52,2.35,wall,59],[.96,2.87,.2,0x8d4634,59]])l.box(s*2,0,w,w,y,h,c,id)
      statue(b,'singha',site.p(s*2,r+18.1),.52,site.frame(0,0).a,.42,0x8f897c,53,1);l.box(s*2,1.1,.6,.8,.02,.5,0x8f8578,53);l.plaque(s*2,.43,1.2,.42,.6,{rows:6,seed:s});l.garland(s*2,.42,2.6,.26,s+2)
      l.spears(s*2.6,0,s*11.6,0,.62,1.15,yellow,.2);l.box(s*7.1,0,9.2,.3,.02,.6,0x9a9184,53);l.tuft(s*5,.3,.02,1.4,s)
      for(let i=0;i<4;i++)l.poleFlag(s*(3.4+i*2.3),-.7,.02,5.6+.5*(i%2),[0x3f63a8,0xe8e4d8,0xc8b22e,0xb54034][(i+(s>0?1:0))%4],s);yield
    }
    l.box(0,0,5,.7,3.07,.34,wall,59);l.box(0,0,5.3,1,3.4,.12,0x7a4a35,30);for(let i=0;i<12;i++)l.box(-2.4+i*4.8/11,.42,.1,.3,3.27,.12,umber,27)
    for(const s of signs){b.quad([[site.p(-3,r+17+s*.95),3.42],[site.p(3,r+17+s*.95),3.42],[site.p(2.3,r+17),4.25],[site.p(-2.3,r+17),4.25]],0xb06a52,58,3,1);b.quad([[site.p(s*3,r+16.05),3.42],[site.p(s*3,r+17.95),3.42],[site.p(s*2.3,r+17),4.25],[site.p(s*2.3,r+17),4.25]],0xb06a52,58,1,1)}
    for(const u of [-1.7,0,1.7])l.turned(u,0,4.2,u?.7:1,[[.16,0],[.2,.08],[.08,.2],[.15,.32],[.06,.45],[0,.75]],oldGold,56,9)
    l.fringe(0,.98,5.9,3.42,.26,.02,30);l.sign(0,.37,3.12,'ASHOK STUPA',{k:.03,back:0x5a2a22});l.motorbike(9.6,1.2,.02,3);l.motorbike(10.9,1.3,.02,0)
  }
  layers(place,[[p(0,0),r+3,11,gallery],[p(0,r+1),6,15,door],[p(0,r+10),7,14,court_],[p(0,r+17),12,18,gate]])
  place.visitors=[someone(p,.4,r+5.9,'offer',{turn:pi}),someone(p,3.2,r+2,'call',{turn:-1}),someone(p,-7.6,r+8.2,'read',{seat:.45,level:.02}),someone(p,-8.5,r+8.2,'talk',{seat:.45,level:.02}),someone(p,8,r+8.2,'tea',{seat:.45,level:.02}),someone(p,2.4,r+12.6,'photo',{turn:2.2}),someone(p,-1.3,r+13.6,'talk'),someone(p,-1.9,r+14.3,'talk',{turn:2.4}),...['C01','C03','C02'].map((kind,i)=>someone(p,5+i*1.3,r+11+(i%2),i%2?'talk':'tea',{kind,turn:i*1.7}))]
  for(const s of signs)for(let i=0;i<4;i++)place.trees.push([...p(s*(4+i*2.2),r+15.4),i%2?'hedge':'shrub',.9+.1*i,.02,a])
}
// ---- Pulchowk: between two roads, everything pressed against the mound.
export function west(place,x,z,r,a){
  const site=court(x,z,a),{p,block,solids}=site
  for(const s of signs)block(s*2.15,r+.62,.8,.8)
  place.solids.push(...solids)
  function* gallery(b){
    yield* ring(b,site,r-.1,1.88,.46,yellow,{step:.22})
    const n=some(28,.7,.5);for(let i=0;i<n;i++){const t=(i+.5)*2*pi/n,q=p((r-.1)*Math.cos(t),(r-.1)*Math.sin(t));b.box(...q,.26,.26,1.84,.12,ochre,site.frame(0,0).a+t,50,50);b.lathe(...q,[[.14,1.96],[.15,2.06],[.09,2.13],[.1,2.2],[.03,2.28],[0,2.4]],ochre,50,8)}yield
    for(let i=0;i<4;i++){const l=kit(site,b,0,0,i*pi/2);chapel(l,r,i,{gate:0xe0a01e});yield}
  }
  function* front(b){
    const l=kit(site,b),stone=0x8b8880
    l.canopy(0,r+1.05,3.5,1,.09,2.6,{top:0x6b5f52,legs:[-1]});for(const s of signs)l.line(s*1.75,r+.6,2,s*1.75,r+1.5,2.62,.05,yellow);l.cable(-1.7,r+1.5,2.5,1.7,r+1.5,2.5,.15,8,1);yield
    // Eight-sided pedestal, lotus bowl red with powder, and the vajra.
    const u=2.15,v=r+.62;l.turned(u,v,.09,1,[[.42,0],[.42,.1],[.34,.14],[.34,.56],[.4,.62],[.36,.7],[.24,.74],[.34,.86],[.2,.94],[.3,1],[.38,1.1],[.35,1.12],[0,1.1]],stone,53,8)
    l.blot(u,v,1.2,.26,0xb84a48,3);l.petals(u,v,1.215,.2,8,2);for(const s of signs)l.box(u+s*.14,v,.04,.06,1.18,.24,0xa9574f,50);l.vajra(u,v,1.46,.5);for(let i=0;i<8;i++){const t=(i+.5)*pi/4;const m=yard(b,site.frame(u,v,t));m.panel(0,.325,.13,.3,.28,0x6e6b65,53);m.tika(0,.33,.5,.025)}yield
    // Guardian repainted in white, green and orange.
    {const u=-2.15,c=site.frame(0,0).a;l.box(u,v,.72,.8,.09,.46,0xded8cc,51);statue(b,'singha',p(u,v),.55,c,.62,0xf3f0e8,51,0);for(const [q,w,h,col] of [[-.14,.2,.05,0x2f8f6e],[.02,.16,.05,0xd9682c]])l.box(u,v+.1+q,.36,.04,.92+q,h,col,50);for(const s of signs)l.ball(u+s*.13,v+.3,.6,.07,.05,.1,0x2f8f6e,50,6);l.garland(u,v+.34,1.22,.16,2)}
    l.lampRack(3.5,r+.35,.09,.9,3);l.lampRack(-3.4,r+.4,.09,.9,3);yield
    for(const s of signs)l.plaque(s*1.28,r+.62,1.1,.0001+.36,.62,{rows:14,seed:s+2,frame:0xb9566a})
    l.birds(-.5,r+1.2,.09,6,.9,3)
  }
  function* sides(b){
    for(const [i,t] of [[1,'NAMO BUDDHAYA'],[2,'PULCHOWK STUPA'],[3,'PLEASE KEEP CLEAN']]){const l=kit(site,b,0,0,i*pi/2);l.sign(0,r+.66,2.02,t,{k:.022,back:[0,0x274a63,0x6a2a22,0x2f5a3a][i]});for(const s of signs){l.planter(s*1.72,r+.72,.09,.9,i);l.plaque(s*1.03,r+.6,.62,.34,.5,{rows:8,seed:i*2+s})}yield}
  }
  layers(place,[[p(0,0),r+2,12,gallery],[p(0,r+1),4,13,front],[p(0,0),r+1,7,sides]])
  place.visitors=[someone(p,.7,r+1.75,'offer',{turn:pi}),someone(p,-1,r+1.9,'offer',{turn:pi}),someone(site.frame(0,0,pi/2),.6,r+1.7,'talk',{turn:pi}),someone(site.frame(0,0,-pi/2),-.5,r+1.6,'read',{turn:pi})]
}
// ---- Teta: the quiet one by the ring road. Photographs are few.
export function east(place,x,z,r,a){
  const site=court(x,z,a),{p,block,solids}=site
  block(-6.5,-16.6,1.7,1.7);place.solids.push(...solids)
  function* gallery(b){
    yield* ring(b,site,r-.2,1.84,.42,0x5b8fb0,{step:.3})
    for(let i=0;i<4;i++){const l=kit(site,b,0,0,i*pi/2);chapel(l,r,i,{gate:0x5b8fb0});yield}
  }
  function* lawn(b){
    const l=kit(site,b,0,0,pi);l.votive(6.5,16.6,.02,.82,white,51,oldGold,false);l.lamps(6.5,17.7,.02,5);l.garland(6.5,17.25,.95,.2,2);l.petals(6.5,17.7,.03,.5,12,3);yield
    l.bench(1.8,17.2,2,.02);l.bench(-1,17.2,2,.02);l.lampRack(3.9,r+1,.09,1,3);l.notice(-4,15.4,.02);l.birds(-1,14.9,.02,12,2.4,4);l.drying(-8.5,16.8,.02,2.4,1.6,0,2);l.straw(-11.6,16,.02,.9,.5,4);yield
    l.washing(9.4,15,2,13.8,15.4,2.1,8,4);for(const [u,v] of [[9.4,15],[13.8,15.4]])l.box(u,v,.06,.06,.02,2.05,umber,30);l.bicycle(-4.8,18.2,.02,2,1);l.doko(-9.8,18,.02,1,0x5f7f35);l.sign(0,r+.64,2.02,'TETA STUPA',{k:.024,back:0x274a63})
    for(let i=0;i<9;i++)l.tuft(-12+i*3,14.4+1.6*Math.sin(i*2),.02,1.5,i)
  }
  layers(place,[[p(0,0),r+2,11,gallery],[p(0,-15),9,15,lawn]])
  place.visitors=[someone(p,-1.8,-17,'read',{seat:.45,level:.02,turn:pi}),someone(p,.8,-17,'talk',{seat:.45,level:.02,turn:pi}),someone(p,1.6,-17,'tea',{seat:.45,level:.02,turn:pi}),someone(p,-6.4,-18.4,'offer'),someone(p,8.4,-15.3,'sort',{turn:pi})]
}
