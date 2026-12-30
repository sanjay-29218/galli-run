// Gurkha Memorial Museum. Known: three floors, a garden, a statue for the Gurkha soldiers,
// the site's outline. The front itself is an estimate (research/pokhara/old-town.md).
import {site,frame,rect,ring,inside,edges,length} from './site.js'
import {rings} from './rings.js'
import {leveled} from './level.js'
import {letters} from '../letters.js'
import {rise,terrainOn} from '../../terrain.js'
import {limb} from '../../places/devotion.js'
const at=[1966.6,-4056.8],a=-.85,P=Object.assign(frame(at,a),{a}),W=23,D=11,H=131.62,FLAT=131.3
const cream=0xf3ead4,brick=0xf2bda6,brass=0xd9a53a,glass=0x5e7480,stone=0xc9c5ba,bronze=0x6d5434,floors=[0,3.9,7.5],TOP=11.1
const gate=[8,14.4],block=rect(at,W+.5,D+.5,a),steps=7,toe=D/2+4.4
const up=(x,z)=>H-(terrainOn?rise(x,z):FLAT)
// Curved blade with its belly forward: distance from the grip's end, back, edge.
const blade=[[0,.07,-.09],[.06,.06,-.05],[.34,.05,-.05],[.42,.08,-.07],[.5,.07,-.06],[.62,.09,-.07],[.85,.14,-.05],[1.08,.13,-.13],[1.3,.02,-.27],[1.52,-.13,-.38],[1.7,-.28,-.42],[1.8,-.41,-.41]]
function khukuri(b,flip,y,v,s){
  // The grip lies low on the outside, the blades cross above it.
  const c=Math.cos(.72),q=Math.sin(.72),Q=([d,e])=>{const X=(d-.95)*c-e*q,Y=(d-.95)*q+e*c;return [flip*X*s,y+Y*s]}
  for(let i=1;i<blade.length;i++){
    const [d,t,e]=blade[i-1],[g,m,n]=blade[i],grip=i<4,col=grip?0x3f2a1c:brass
    const k=[Q([d,e]),Q([g,n]),Q([g,m]),Q([d,t])],z=v+(flip>0?.09:0)
    for(const w of [z,z+.07])b.quad(k.map(([x,h])=>[P(x,w),h]),col,grip?30:56)
    for(const [i1,i2] of [[0,1],[2,3]])b.quad([[P(k[i1][0],z),k[i1][1]],[P(k[i2][0],z),k[i2][1]],[P(k[i2][0],z+.07),k[i2][1]],[P(k[i1][0],z+.07),k[i1][1]]],col,grip?30:56)
  }
}
function nepal(b,p,y,s,yaw){
  const F=frame(p,yaw),t=(c,k,off)=>{for(const T of c)for(const d of [-off,off])b.quad(T.concat([T[2]]).map(([u,h])=>[F(.05+u*s*k,d+.16*s*Math.sin(u*2.4)),y+h*s]),this_[c===in_?0:1],50)}
  const out=[[[0,0],[1.22,0],[0,1.16]],[[0,.72],[1.22,.72],[0,1.62]]],in_=[[[.05,.05],[1.08,.05],[.05,1.05]],[[.05,.77],[1.06,.77],[.05,1.52]]],this_=[0xc51f3a,0x1f3f8f]
  t(out,1,.006);t(in_,1,.014)
  const disc=(u,h,r,n)=>{for(const d of [-.022,.022])for(let i=0;i<n;i++){const g=k=>{const A=k*Math.PI/n,q=k%2?r:r*.68;return [F(.05+(u+q*Math.cos(A))*s,d+.16*s*Math.sin(u*2.4)),y+(h+q*Math.sin(A))*s]};b.quad([[F(.05+u*s,d+.16*s*Math.sin(u*2.4)),y+h*s],g(2*i),g(2*i+1),g(2*i+2)],0xf6f3ea,50)}}
  disc(.33,.34,.2,12);disc(.31,1.0,.13,8)
}
function flagpole(b,u,v,h,cloth){
  const p=P(u,v);b.drum(...p,-.2,.42,.55,stone,53,.42,12);b.drum(...p,.3,.05,h,0xdcdfe0,56,.028,7);b.blob(...p,h+.36,.08,.08,.08,brass,56,7)
  if(cloth===0){nepal(b,p,h-2.35,1.45,a+.35);return}
  const F=frame(p,a+.35),n=6,L=1.9,S=1.15
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){const w=k=>.05+.14*k/n*Math.sin(k*1.5+u),y=h+.2-S;b.quad([[F(.04+i*L/n,w(i)),y+j*S/3-.03*i],[F(.04+(i+1)*L/n,w(i+1)),y+j*S/3-.03*(i+1)],[F(.04+(i+1)*L/n,w(i+1)),y+(j+1)*S/3-.03*(i+1)],[F(.04+i*L/n,w(i)),y+(j+1)*S/3-.03*i]],cloth,50)}
  // The same crossed blades, small, on both faces.
  for(const d of [-.03,.03])for(const e of [-1,1])for(let i=0;i<4;i++){const q=t=>[F(L*.5+e*(t-.5)*.75,.05+.14*(L*.5+e*(t-.5)*.75)/L*Math.sin((L*.5+e*(t-.5)*.75)/L*n*1.5+u)+d),h+.2-S*.72-.03*n*.5+.5*t-.32*t*t+.1],[A,y]=q(i/4),[B,z]=q((i+1)/4),w=i>1?.1:.05;b.quad([[A,y],[B,z],[B,z+w],[A,y+w]],0xf0d58a,50)}
}
// A soldier in a slouch hat standing easy with his rifle, twice as solid as life.
function soldier(b,p,y,yaw,s){
  const F=frame(p,yaw),l=(p,q,r,t,c=bronze)=>limb(b,F(p[0]*s,p[1]*s),y+p[2]*s,F(q[0]*s,q[1]*s),y+q[2]*s,r*s,t*s,c,56,9)
  const o=(u,v,h,rx,ry,rz,c=bronze,n=10)=>b.blob(...F(u*s,v*s),y+h*s,rx*s,ry*s,rz*s,c,56,n,yaw)
  for(const k of [-1,1]){
    o(k*.13,.05,.06,.065,.07,.15);l([k*.13,0,.06],[k*.115,.01,.48],.055,.075);l([k*.115,.01,.46],[k*.09,0,.9],.08,.105)
    l([k*.2,0,1.42],[k*.27,.04,1.14],.062,.052)
  }
  l([.27,.04,1.14],[.3,.24,1.0],.05,.04);o(.3,.27,.99,.045,.05,.05);l([-.27,.04,1.14],[-.12,.2,1.02],.05,.04)
  b.lathe(...F(0,0),[[.19,.86],[.17,1.02],[.2,1.2],[.225,1.38],[.17,1.48],[.07,1.53],[.06,1.6]].map(([r,h])=>[r*s,y+h*s]),bronze,56,14,.6)
  b.drum(...F(0,0),y+1.0*s,.178*s,.05*s,0x54401f,56,.178*s,14)
  o(0,.015,1.67,.082,.115,.095);b.drum(...F(0,.01),y+1.73*s,.2*s,.018*s,bronze,56,.2*s,18);b.lathe(...F(0,.01),[[.105,1.74],[.1,1.82],[.075,1.86],[0,1.865]].map(([r,h])=>[r*s,y+h*s]),bronze,56,14,.6)
  // Rifle with its butt on the ground.
  l([.34,.3,.02],[.33,.28,.55],.04,.035);l([.33,.28,.55],[.32,.25,1.35],.024,.014);l([.32,.25,1.3],[.315,.24,1.52],.012,.004)
}
// Mountain gun: wheels with spokes, split trail, shield, barrel.
function gun(b,p,y,yaw){
  const F=frame(p,yaw),c=0x57604a,dark=0x33362f,l=(q,h,r,k,t,s,m=c)=>limb(b,F(...q),y+h,F(...r),y+k,t,s,m,56,8)
  for(const s of [-1,1]){
    const W=(A,r)=>[F(s*.62,r*Math.cos(A)),y+.5+r*Math.sin(A)]
    for(let i=0;i<16;i++){const [p1,h1]=W(i*Math.PI/8,.46),[p2,h2]=W((i+1)*Math.PI/8,.46);b.beam(p1,p2,h1,h2,.085,dark,56)}
    for(let i=0;i<10;i++){const [q,h]=W(i*Math.PI/5,.44);b.beam(F(s*.62,0),q,y+.5,h,.045,c,56)}
    b.wall(F(s*.12,.24),F(s*.56,.2),y+.5,y+1.22,c,56,1,1);l([s*.1,-.1],.5,[s*.42,-1.75],.08,.05,.05)
  }
  l([-.66,0],.5,[.66,0],.5,.05,.05,dark);l([0,-.55],.82,[0,.3],.93,.1,.09);l([0,.3],.93,[0,1.45],1.08,.072,.055);l([0,1.42],1.076,[0,1.55],1.093,.075,.075);l([0,-.4],.66,[0,.75],.83,.055,.05,dark)
}
function facade(b,s,near){
  const box=(u,v,w,d,y,h,c,id=51)=>b.box(...P(u,s*v),w,d,y,h,c,a,id,id),v=D/2
  for(let k=0;k<3;k++){
    const y=floors[k],top=[3.9,7.5,TOP][k];box(0,v+.1,W+.4,.3,top-.36,.36,cream)
    if(near)box(0,v+.14,W+.56,.42,top-.06,.09,cream)
    for(let j=-3;j<=3;j++){
      if(s>0&&k===0&&j===0)continue
      const u=j*3.15,y0=y+.95,h=k===2?1.7:1.95,dark=j%3===0?0x6b6a5c:glass,A=P(u-.72,s*(v+.045)),B=P(u+.72,s*(v+.045))
      b.wall(A,B,y0,y0+h,dark,64,1,1)
      if(!near)continue
      for(const e of [-1,1])box(u+e*.8,v+.09,.17,.22,y0-.1,h+.2,cream)
      box(u,v+.13,1.95,.32,y0-.2,.13,cream);box(u,v+.13,1.95,.3,y0+h,.24,cream);box(u,v+.17,.36,.32,y0+h-.02,.36,cream)
      box(u,v+.05,.06,.1,y0,h,0x7b5138,30);box(u,v+.05,1.44,.1,y0+h*.66,.06,0x7b5138,30)
      if(k<2)for(let i=-3;i<=3;i++)box(u+i*.2,v+.1,.018,.02,y0,h,0x3b3c3a,56)
    }
  }
  for(let j=-4;j<=4;j++)if(Math.abs(j)<4||near)box(Math.max(-W/2+.2,Math.min(W/2-.2,(j-.5*Math.sign(j))*3.15)),v+.08,j?.42:.01,.26,0,TOP,cream)
}
function draw(b0,near){
  const b=leveled(b0,H,FLAT),box=(u,v,w,d,y,h,c,id=51,top=id)=>b.box(...P(u,v),w,d,y,h,c,a,id,top)
  box(0,0,W+.5,D+.5,-3.4,3.42,stone,53,54);{const w=rect(at,W,D,a);edges(w,(p,q)=>{const L=length(p,q);for(let i=0;i<3;i++)b.wall(p,q,[0,...floors.slice(1)][i],[...floors.slice(1),TOP][i],brick,59,Math.round(L/1.7),2)});b.flat(w,TOP,0xc4bcae,55)}
  for(const s of [-1,1]){
    facade(b,s,near)
    for(let k=0;k<3;k++)for(const v of [-2.6,2.6])b.wall(P(s*(W/2+.04),v-.7),P(s*(W/2+.04),v+.7),floors[k]+.95,floors[k]+2.8,glass,64,1,1)
    // Parapet with a low gable over the middle.
    box(0,s*(D/2+.05),W+.3,.24,TOP,.95,cream);box(s*(W/2+.03),0,.24,D+.3,TOP,.95,cream)
  }
  if(near)for(const s of [-1,1])for(const u of [-1,-.5,.5,1]){const p=P(u*(W/2),s*(D/2+.05));b.lathe(...p,[[.2,TOP+.95],[.2,TOP+1.05],[.1,TOP+1.12],[.22,TOP+1.4],[.16,TOP+1.55],[.02,TOP+1.72]],cream,51,10,.6)}
  box(4,-1,3.2,3,TOP,2.3,cream);b.drum(...P(-6,-2),TOP+.9,.75,1.5,0x23262a,56,.75,near?14:7);for(const e of [-1,1])box(-6+e*.5,-2,.1,.1,TOP,.9,0x55585a,56)
  // Middle bay stands forward and carries the emblem.
  box(0,D/2+.35,6.1,.7,3.9,8.7,cream);box(0,D/2+.4,6.5,.95,12.5,.2,cream)
  const f=D/2+.72
  b.wall(P(-2.72,f+.01),P(2.72,f+.01),7.35,12.25,brick,59,3.4,2.9)
  b.drum(...P(0,f-.02),9.85,.01,.01,cream,51,.01,3)
  for(let i=0;i<(near?36:14);i++){const n=near?36:14,g=(k,r)=>[P(r*Math.cos(k*2*Math.PI/n),f+.04),9.85+r*Math.sin(k*2*Math.PI/n)];b.quad([g(i,0),g(i,1.95),g(i+1,1.95),g(i+1,0)],0x7e2020,50);b.quad([g(i,1.95),g(i,2.14),g(i+1,2.14),g(i+1,1.95)],brass,56)}
  if(near)for(const e of [-1,1])khukuri(b,e,9.8,f+.07,1.85)
  else for(const e of [-1,1])b.beam(P(-e*1.1,f+.1),P(e*1.3,f+.1),8.6,11.1,.3,brass,56)
  // Portico: four columns, a flat roof and the board.
  box(0,D/2+1.75,8.4,3.5,-3.4,3.42,stone,53,54);box(0,D/2+1.75,8.6,3.7,3.55,.5,cream,51,55);box(0,D/2+1.75,8.9,4,4.05,.14,cream)
  for(const u of [-3.8,-1.65,1.65,3.8]){const p=P(u,D/2+3.1);b.lathe(...p,[[.3,.02],[.3,.18],[.22,.26],[.21,1.6],[.18,3.2],[.27,3.36],[.3,3.55]],cream,51,near?14:6,1.3)}
  for(let i=1;i<=steps;i++)box(0,D/2+3.5+(steps-i+.5)*.32,6.4,.33,-3.4,3.42-(steps-i+.5)*.18-.09,i%2?stone:0xbcb8ad,53,54)
  b.wall(P(-1.05,D/2+.03),P(1.05,D/2+.03),.02,2.75,0x2b221c,31,1,1)
  box(0,D/2+3.68,6.6,.1,4.25,1.55,0x5a1d1c,50)
  letters(b,'gurkhaNe',(x,y)=>[P(x,D/2+3.745),5.13+y],.42,0xf6dc92);letters(b,'gurkha',(x,y)=>[P(x,D/2+3.745),4.5+y],.42,0xf4efe2)
  if(near){
    for(const e of [-1,1]){
      box(e*1.55,D/2+.1,.9,.16,.02,3.0,0x7b4a30,27);box(e*3.3,D/2+4.55,.14,2.2,-3.4,4.0,cream)
      b.lathe(...P(e*3.35,D/2+3.1+.62),[[.2,.02],[.3,.3],[.34,.5],[.28,.5]],0xa9583c,50,10,.5);b.blob(...P(e*3.35,D/2+3.72),.72,.34,.32,.34,0x4c7a35,46,8)
      box(e*3.32,D/2+3.71,.03,.03,4.2,1.7,brass,56)
    }
    box(0,D/2+.1,2.9,.2,2.76,.3,cream);b.wall(P(-.95,D/2+.06),P(-.1,D/2+.06),.1,2.6,0x7b4a30,30,1,2)
    b.blob(...P(0,D/2+1.9),3.3,.2,.16,.2,0xffefcf,89,8)
  }
  // Everything below follows the slope of the garden.
  const g=b0,line=(u,v)=>P(u,v),lawnA=[[-14.8,6.6],[-4.6,6.6],[-4.6,8.9],[-1.9,10.2],[-1.9,13.4],[-14.6,8.7]],lawnB=[[4.7,6.6],[15.6,6.6],[17,12],[9.9,13.4],[4.6,13.4],[3.2,10.2],[4.7,8.9]]
  g.flat([[-15.2,5.7],[17.2,5.7],[17.7,13],[-2.6,14.5],[-15.2,9.1]].map(q=>P(...q)),.06,0xcfcabd,54,undefined,2)
  for(const l of [lawnA,lawnB])g.flat(l.map(q=>P(...q)),.085,0x86a35a,45,undefined,1.5)
  if(near)for(const l of [lawnA,lawnB])edges(l,(p,q)=>{const m=[(p[0]+q[0])/2,(p[1]+q[1])/2],A=P(...p),B=P(...q);if(length(p,q)<3)return;b0.box(...P(...m),length(p,q),.32,-.1,.5,0x55733a,Math.atan2(B[1]-A[1],B[0]-A[0]),46,46)})
  // Statue on the left, gun on the right.
  const s=P(-8,9.1);g.box(...s,1.9,1.9,-.3,.6,stone,a,53,54);g.box(...s,1.25,1.25,.3,1.35,0x6b6864,a,54,54);g.box(...s,1.45,1.45,1.65,.14,stone,a,54,54)
  if(near){g.wall(P(-8.45,9.74),P(-7.55,9.74),.75,1.35,brass,56,1,1);soldier(g,s,1.79,a,1.25);for(let i=0;i<9;i++)g.blob(...P(-8.5+i*.125,9.98),.36,.055,.04,.055,i%2?0xf08a1c:0xc8391f,50,5)}
  else g.lathe(...s,[[.2,1.79],[.3,3.2],[.28,3.6],[.12,3.7],[.17,4],[0,4.15]],bronze,56,6,.5)
  const m=P(11.4,9.7);g.box(...m,2.6,3.9,-.3,.62,stone,a,53,54);if(near){gun(g,m,.32,a);for(const e of [-1,1])for(let i=0;i<4;i++)g.blob(...P(11.4+e*1.05,8.1+i*.17),.4,.07,.08,.17,0x8d7a45,56,7,a)}
  flagpole(g,5.4,12.6,8.2,0);if(near){flagpole(g,9.2,12.3,7.2,0x1f5138);flagpole(g,-3.9,12.5,7.2,0x7a1f2a)}
  // Railing with gate posts on the road side.
  const rail=[[[-15.3,9.3],[-9,11.8]],[[-9,11.8],[-2.8,14.4]],[[-2.8,14.4],[gate[0]-7.9,14.4]],[[gate[0]-4.1,14.4],[11,13.9]],[[11,13.9],[17.6,12.7]]]
  for(const [p,q] of rail){
    const A=P(...p),B=P(...q),n=Math.max(1,Math.round(length(p,q)/2));g.beam(A,B,.3,.3,.34,brick,59);g.beam(A,B,.6,.6,.4,cream,51)
    if(near){for(const y of [.85,1.5])g.beam(A,B,y,y,.04,0x2d2f2e,56);for(let i=1;i<n*7;i++){const k=i/n/7,r=P(p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k);g.box(...r,.022,.022,.62,1.05,0x2d2f2e,a,56)}}
  }
  for(const u of [gate[0]-7.7,gate[0]-4.3]){g.box(...P(u,14.4),.62,.62,-.4,2.75,brick,a,59,51);g.box(...P(u,14.4),.8,.8,2.35,.16,cream,a,51,51);g.blob(...P(u,14.4),2.72,.2,.2,.2,0xfff0d0,89,near?9:5)}
}
const poly=q=>q.map(p=>P(...p)),stepAt=(x,z)=>{const dx=x-at[0],dz=z-at[1],u=dx*Math.cos(a)+dz*Math.sin(a),v=dz*Math.cos(a)-dx*Math.sin(a);return [u,v]}
export const gurkha=site('Gurkha Memorial Museum','गोर्खा स्मारक सङ्ग्रहालय',at,23,[...P(2.05,16.2),'Entrance'],draw,{
  solids:[block,rect(P(-8,9.1),1.9,1.9,a),rect(P(11.4,9.7),2.7,4,a),
    ...[[[-15.3,9.3],[-9,11.8]],[[-9,11.8],[-2.8,14.4]],[[-2.8,14.4],[.1,14.4]],[[3.9,14.4],[11,13.9]],[[11,13.9],[17.6,12.7]]].map(([p,q])=>poly([[p[0],p[1]-.2],[q[0],q[1]-.2],[q[0],q[1]+.2],[p[0],p[1]+.2]])),
    ...[-3.8,-1.65,1.65,3.8].map(u=>ring(P(u,D/2+3.1),.3,8)),...[-1,1].map(e=>rect(P(e*3.3,D/2+4.55),.2,2.2,a))],
  floor:(x,z)=>{
    const [u,v]=stepAt(x,z)
    if(Math.abs(u)<4.2&&v>D/2&&v<=D/2+3.5)return Math.max(0,up(x,z)+.02)
    if(Math.abs(u)<3.2&&v>D/2&&v<D/2+3.5+steps*.32)return Math.max(0,up(x,z)+.02-(Math.floor((v-D/2-3.5)/.32)+1)*.18)
    return null
  },
  noStreetProps:(x,z,r)=>{const [u,v]=stepAt(x,z);return u>-17-r&&u<19+r&&v>-8-r&&v<15.4+r},
  trees:[[-13.4,7.7,'jacaranda',.8],[14.6,7.9,'camphor',.75],[-11.2,8.9,'rose',1],[-5.4,10.9,'rose',1],[-5.6,7.5,'marigold',1],[7.1,7.4,'marigold',1],[6,9.3,'rose',1],[8.4,12.3,'marigold',1],[14.4,11.6,'rose',1],[-3.2,11.8,'marigold',1],[5.6,11.9,'marigold',1]].map(([u,v,k,s])=>[...P(u,v),k,s,.09]),
  visitors:[[-6.3,10.6,2.5,'photo'],[.6,11.6,.2,'talk'],[1.2,12.6,3.3,'talk'],[9.3,8.3,-1.5,'read']].map(([u,v,y,type])=>{const [x,z]=P(u,v);return {x,z,yaw:y+a,type}})
})
