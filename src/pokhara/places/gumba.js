import {frame,rect,ring,stairs,edges,gold,white} from './site.js'
import {sitesOf} from './outlines.js'
import {prayerWheel} from '../../life-wheels.js'
import {rise} from '../../terrain.js'
import {light,bed,bin,pot,notices,plants,boundary} from './grounds.js'
import {level,levelFloor,boxes,oblong,lay,sign,flags,silk,person,windows,fence,ink,PI,cos,sin,abs} from './kit.js'
// Matepani Gumba: painted porch, green lattices and stacked terraces under the golden wheel.
const at=[3811.4,-775.2],P=frame(at,0),g=1.35 // +v is the south front, g the porch floor
const flight=stairs(P(0,15.9),P(0,12.5),3.4,-1.1,g+1.1,14)
const maroon=0x8e3026,ochre=0xf0cf94,vermil=0xd2452f,blue=0x2f6f9f,mint=0x7fb79a
// A course of painted beam ends: the coloured chequer under every Tibetan eave.
function frieze(b,w,d,y,near,v0=0){
  const B=boxes(b,P,0),bands=[[0,.22,0x2f7f78],[.22,.2,0xe9c65a],[.42,.26,vermil]]
  for(const [o,h,c] of bands)B(0,v0,w+o*.9,d+o*.9,y+o,h,c)
  if(near)for(const [q,l,a] of [[d/2,w,0],[w/2,d,PI/2],[w/2,d,-PI/2]]){const F=a?frame(P(a>0?-(w/2+.26):w/2+.26,v0),0):frame(P(0,v0+d/2+.26),0),n=Math.round(l/.42);for(let i=0;i<n;i++){const s=-l/2+(i+.5)*l/n,p=a?F(0,s):F(s,0);b.box(...p,.17,.17,y+.24,.17,i%2?white:blue,0,50,50)}}
}
function lattice(b,u,v,w,y,h,near){
  const B=boxes(b,P,0);B(u,v,w,.14,y,h,0x2d4b43);if(!near)return
  B(u,v+.05,w+.34,.12,y-.16,.16,vermil);B(u,v+.12,w+.5,.34,y+h,.18,0xe9c65a);B(u,v+.12,w+.62,.42,y+h+.18,.12,vermil)
  for(const s of [-1,1])B(u+s*(w/2+.1),v+.05,.18,.12,y,h,ink)
  const n=Math.max(2,Math.round(w/.62)),m=Math.round(h/.62)
  for(let i=0;i<=n;i++)B(u-w/2+i*w/n,v+.09,.07,.05,y,h,mint)
  for(let j=0;j<=m;j++)B(u,v+.09,w,.05,y+j*h/m-.03,.07,mint)
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)if((i+j)%2===0)B(u-w/2+(i+.5)*w/n,v+.08,w/n*.45,.03,y+(j+.28)*h/m,h/m*.45,0xe8d36a)
}
const banner=(b,p,y,s=1,near=true)=>b.lathe(...p,[[.2*s,y],[.2*s,y+.5*s],[.34*s,y+.52*s],[.31*s,y+.9*s],[.36*s,y+.92*s],[.31*s,y+1.35*s],[.37*s,y+1.4*s],[.12*s,y+1.55*s],[.08*s,y+1.85*s],[0,y+2.05*s]],gold,56,near?12:6)
function temple(b,near){
  const B=boxes(b,P,0)
  B(0,0,21,24.4,-3,g+3,0xcbe2f6,53,60)
  // Ground floor behind a porch of seven bays.
  B(0,-1.6,20.6,20.8,g,4.7,ochre,50,48)
  for(let i=0;i<8;i++){
    const u=-9.8+i*2.8;B(u,11.5,.46,.46,g,3.1,0xc33a28);B(u,11.5,.62,.62,g,.35,0x6f6a62,53);B(u,11.5,.6,.6,g+2.3,.7,0xe9dcc2)
    if(!near)continue
    for(const [o,c] of [[2.36,vermil],[2.62,blue],[2.88,0xe9c65a]])B(u,11.5,.66,.66,g+o,.1,c)
    B(u,11.5,1.1,.5,g+3,.24,0xe9dcc2);B(u,11.5,1.7,.5,g+3.24,.24,0xd9e2dc);B(u,11.5,2.2,.5,g+3.48,.22,0xe9dcc2)
    for(const s of [-1,1])B(u+s*.45,11.78,.3,.04,g+3.28,.16,s>0?vermil:blue)
  }
  B(0,11.5,20.6,.56,g+3.7,.8,0xe4d9c4);if(near)for(let i=0;i<26;i++){B(-9.9+i*.79,11.8,.5,.05,g+3.86,.2,[vermil,blue,0xe9c65a,0x3f8f5a][i%4]);B(-9.9+i*.79,11.8,.3,.05,g+4.16,.2,[0xe9c65a,vermil,0x3f8f5a,blue][i%4])}
  B(0,11.0,20.6,4.4,g+4.45,.25,0xd8c9ae)
  // Porch wall: murals of the guardian kings beside the curtained door, lattices beyond.
  B(0,8.84,2.7,.16,g,3.2,0x54241f,30);B(0,8.95,2.2,.1,g+1.35,1.75,0x3b2350);for(const s of [-1,1]){
    B(s*1.5,8.9,.3,.24,g,3.35,vermil,27);B(s*3.35,8.84,3,.14,g+.5,2.7,0x4aa39c)
    if(near){b.blob(...P(s*3.35,8.95),g+1.75,.62,.85,.08,s>0?0xd9583e:0x2f5fa0,50,12);b.blob(...P(s*3.35,9.02),g+2.72,.27,.3,.08,s>0?0xf0d8bb:0x5f93c8,50,10);for(let i=0;i<5;i++)b.blob(...P(s*3.35+cos(i*1.3)*1.1,8.95),g+1.2+1.1*abs(sin(i*2)),.32,.14,.05,0xe9eef0,50,8);B(s*3.35,8.98,.12,.05,g+1.2,1.4,gold,56);lattice(b,s*6.4,8.84,1.9,g+.8,2.1,true)}
    lattice(b,s*8.95,8.84,1.8,g+.8,2.1,near)
  }
  B(0,8.95,3.4,.3,g+3.3,.24,gold,56);if(near)for(let i=0;i<8;i++)B(-.96+i*.275,9.02,.16,.04,g+2.7,.34,silk[i%5])
  frieze(b,20.8,24.2,g+4.7,near,0)
  // Framed windows along both flanks.
  for(const s of [-1,1])for(let i=0;i<5;i++){const v=-9.6+i*3.6;B(s*10.32,v,.12,1.5,g+1.1,2,0x2d4b43,64);if(!near)continue
    B(s*10.36,v,.3,2,g+3.1,.2,0xe9c65a);B(s*10.36,v,.38,2.2,g+3.3,.12,vermil);B(s*10.36,v,.24,1.9,g+.92,.16,vermil);for(const k of [-1,1])B(s*10.36,v+k*.84,.16,.2,g+1.1,2,ink);B(s*10.4,v,.08,.07,g+1.1,2,mint);B(s*10.4,v,.08,1.5,g+2.05,.07,mint)
    B(s*8.92,v*.85-1.2,.12,1.4,g+6.4,1.7,0x2d4b43,64);B(s*8.96,v*.85-1.2,.3,1.9,g+8.1,.18,0xe9c65a);for(const k of [-1,1])B(s*8.96,v*.85-1.2+k*.78,.16,.18,g+6.4,1.7,ink)}
  // Balcony, set-back first floor, parapet of maroon brushwood with brass medallions.
  const f=g+5.4;B(0,0,21.4,24.6,f-.06,.14,0xc9bba2,48);B(0,-1.5,17.8,17.6,f,3.5,ochre,50,48)
  const F=near?1:.5
  for(const [p,q] of [[P(-10.5,12.1),P(10.5,12.1)],[P(-10.5,-12),P(-10.5,12.1)],[P(10.5,-12),P(10.5,12.1)]]){
    b.beam(p,q,f+1.05,f+1.05,.2,vermil,50);b.beam(p,q,f+.25,f+.25,.14,0xe9c65a,50);const l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.round(l/.5*F)
    if(near)for(let i=0;i<=n;i++){const t=i/n;b.box(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,.13,.13,f+.2,.8,i%2?white:0xd9803a,0,50,50)}
  }
  lattice(b,0,7.4,9.4,f+.9,1.9,near);for(const s of [-1,1])lattice(b,s*7,7.4,2.8,f+.9,1.9,near)
  B(0,7.55,11,1.2,f+3,.3,0xd9e2dc);frieze(b,18.2,18.2,f+3.4,near,-1.4)
  const r=f+4.1;B(0,-1.4,18.4,18.6,r,1.25,maroon,63,48);B(0,-1.4,18.8,19,r+1.25,.16,0xe9c65a)
  if(near)for(const u of [-7.4,-5,5,7.4]){b.lathe(...P(u,7.95),[[0,r+.3]],gold,56,6);for(let i=0;i<10;i++){const t=k=>[P(u+.36*cos(k*PI/5),7.96),r+.65+.36*sin(k*PI/5)];b.quad([t(i),t(i+1),[P(u,8.02),r+.65],[P(u,8.02),r+.65]],gold,56)}}
  // Upper chapel with black pleated curtains and the stepped top.
  const e=r+.1;B(0,-.6,9.6,13.4,e,3.1,0xf3ead6,50,48);frieze(b,9.9,13.7,e+2.6,near,-.6);B(0,-.6,10,13.8,e+3.3,.85,maroon,63,48);B(0,-.6,10.4,14.2,e+4.15,.14,0xe9c65a)
  for(const u of [-2.9,0,2.9]){B(u,6.14,2.1,.12,e+.95,1.5,0x26343a,64);if(near)b.quad([[P(u-1.2,6.6),e+1.75],[P(u+1.2,6.6),e+1.75],[P(u+.9,6.2),e+2.55],[P(u-.9,6.2),e+2.55]],0x1f2226,50)}
  B(0,0,5.6,7,e+4.2,1.1,0xf3ead6,50,48);frieze(b,5.8,7.2,e+5.1,near,0);B(0,0,6.6,8,e+5.78,.16,0xe9c65a)
  // Wheel of the law between two deer, then the gilded pinnacle.
  const y=e+5.94,W=P(0,3);b.drum(...W,y,.5,.3,gold,56,.35,12);const n=near?20:8
  for(let i=0;i<n;i++){const t=(k,R,o=0)=>[[W[0]+R*cos(k*2*PI/n),W[1]+o],y+1.15+R*sin(k*2*PI/n)];b.quad([t(i,.82),t(i+1,.82),t(i+1,.62),t(i,.62)],gold,56);if(near)b.quad([t(i,.82,.1),t(i+1,.82,.1),t(i+1,.82,-.1),t(i,.82,-.1)],gold,56)}
  if(near){for(let i=0;i<8;i++){const t=i*PI/4;b.quad([[[W[0]-.05*sin(t),W[1]],y+1.15+.05*cos(t)],[[W[0]+.05*sin(t),W[1]],y+1.15-.05*cos(t)],[[W[0]+.7*cos(t)+.05*sin(t),W[1]],y+1.15+.7*sin(t)-.05*cos(t)],[[W[0]+.7*cos(t)-.05*sin(t),W[1]],y+1.15+.7*sin(t)+.05*cos(t)]],gold,56)}b.blob(...W,y+1.15,.16,.16,.1,gold,56,8)
    for(const s of [-1,1]){const q=P(s*1.6,3);b.blob(...q,y+.42,.5,.26,.22,gold,56,10);b.beam(P(s*1.25,3),P(s*1.12,3),y+.5,y+.98,.15,gold,56);b.blob(...P(s*1.02,3),y+1.02,.2,.12,.11,gold,56,8);for(const k of [-1,1])b.beam(P(s*1.14,3+k*.05),P(s*1.2,3+k*.14),y+1.1,y+1.36,.04,gold,56)}}
  b.lathe(...P(0,-2),[[.7,y],[.75,y+.2],[.45,y+.35],[.55,y+.9],[.25,y+1.1],[.32,y+1.35],[.2,y+1.45],[.26,y+1.7],[.14,y+1.85],[.17,y+2.1],[0,y+2.9]],gold,56,near?16:8)
  for(const s of [-1,1]){banner(b,P(s*8.9,7.5),r+1.35,1.15,near);banner(b,P(s*8.9,-10.3),r+1.35,1.15,near);banner(b,P(s*4.7,5.8),e+4.25,1,near)}
  // Low tiled parapet, steps, incense burner.
  flight.draw(b,near)
  for(const s of [-1,1]){B(s*6.2,12.1,8.7,.22,g,.85,0x4a8f9a);B(s*6.2,12.1,8.8,.34,g+.85,.14,vermil);if(near)for(let i=0;i<15;i++)B(s*6.2-4+i*.57,12.23,.4,.04,g+.2,.45,i%2?0xe9e2cf:0x2f6f9f);b.beam(P(s*1.85,15.4),P(s*1.85,12.5),-.1,g+.95,.26,vermil,50)}
}
export const wheelSize=[.27,.85],wheels=[];for(const s of [-1,1])for(let i=0;i<5;i++)wheels.push([s*10.9,-8+i*3.4])
const bedA=[P(-10,12.7),P(-2.2,12.7),P(-2.2,14),P(-10,14)],bedB=[P(2.2,12.7),P(10,12.7),P(10,14),P(2.2,14)]
const B0=[3827.6,-752.4],R=[3793.4,-763.6]
function yard(b,near){
  lay(b,[[3801,-762.6],[3834,-762.6],[3834,-743],[3802,-743]],.06,0xa8a89c,49,4,[0,1,2,0,2,3])
  bed(b,bedA,near);bed(b,bedB,near);boundary(b,[[3834.4,-762.4],[3834.4,-742.4],[3818,-742.4]],near,{h:.7,c:0x4a8f9a,cap:vermil})
  // Row of monks' cells to the west: orange-red walls and white rails.
  level(R,(b,near)=>{
    const Q=frame(R,-.075),K=boxes(b,Q,-.075);K(0,0,8.4,27.6,-5,11.4,0xd65c35,50,48);K(4.9,0,1.6,27.8,2.95,.2,0xe9e0cc,48);K(.6,0,10.6,28.4,6.1,.24,0x2f7f78,48)
    for(let i=0;i<=8;i++)K(5.6,-13.6+i*3.4,.26,.26,-4,10.1,0xf0e2c4)
    for(const y of [.0,3.15])for(let i=0;i<8;i++){const v=-11.9+i*3.4;K(4.22,v-.6,.1,.95,y,2.1,0x5f3324,30);K(4.22,v+.65,.1,1.1,y+.85,1.15,0x4a6a70,64);if(near)K(4.26,v+.65,.12,1.3,y+2,.12,white)}
    for(const y of [4.2,3.7])b.beam(Q(5.6,-13.8),Q(5.6,13.8),y,y,.09,white,50);if(near)for(let i=0;i<56;i++)K(5.6,-13.7+i*.49,.06,.06,3.15,1,white)
    if(near)for(let i=0;i<7;i++)b.quad([[Q(5.75,-9+i*1.05),3.5],[Q(5.75,-8.2+i*1.05),3.5],[Q(5.75,-8.2+i*1.05),4.25],[Q(5.75,-9+i*1.05),4.25]],i%3?0x7d2430:0xe0962c,50)
  },1.35)(b,near)
  // Golden Buddha standing on a lotus in his blue basin.
  level(B0,(b,near)=>{const n=near?16:8,[x,z]=B0
    edges(ring(B0,2.7,n),(p,q)=>b.beam(p,q,.8,.8,.3,0x3f86b8,50));edges(ring(B0,2.7,n),(p,q)=>b.wall(p,q,-1,.8,0x3f86b8,50));b.drum(x,z,.3,2.55,.12,0x7fc0cf,44,2.55,n)
    b.lathe(x,z,[[.9,.3],[.6,.7],[1.1,1.05],[1.3,1.3],[1,1.42]],0xe58aa0,50,n);if(near)for(let i=0;i<12;i++)b.blob(x+1.12*cos(i*PI/6),z+1.12*sin(i*PI/6),1.22,.3,.26,.3,0xf0b3bd,50,7)
    b.lathe(x,z,[[.6,1.4],[.72,1.55],[.55,2.4],[.58,3.3],[.66,4],[.5,4.45],[.2,4.62],[.17,4.8]],gold,56,n);b.blob(x,z,5.12,.3,.38,.32,gold,56,12);b.blob(x,z-.03,5.45,.17,.17,.17,0x2f4c8c,50,8)
    b.beam([x-.5,z],[x-.78,z+.25],4.3,3.4,.26,gold,56);b.beam([x-.78,z+.25],[x-.62,z+.6],3.4,3.95,.2,gold,56);b.beam([x-.62,z+.6],[x-.62,z+.62],3.95,4.3,.16,gold,56);b.beam([x+.5,z],[x+.72,z+.15],4.3,3.1,.26,gold,56)
    for(let i=0;i<(near?18:0);i++){const t=k=>[[x+.75*cos(k*PI/9),z-.35],5.15+.75*sin(k*PI/9)];b.beam(t(i)[0],t(i+1)[0],t(i)[1],t(i+1)[1],.07,gold,56)}
  })(b,near)
  // Prayer-flag masts along the east bank.
  for(let i=0;i<8;i++){const p=[3836.4+.6*sin(i*3),-787+i*4.6];b.drum(...p,-.4,.05,7.8,0xb9a888,30,.03,5);const c=silk[i%5];for(let k=0;k<(near?7:1);k++){const h=near?.9:6,y=1.1+k*.92,w=t=>.12*sin(t*2+i);b.quad([[[p[0]+.05,p[1]+w(y)],y],[[p[0]+.62,p[1]+.18+w(y)],y],[[p[0]+.62,p[1]+.18+w(y+h)],y+h],[[p[0]+.05,p[1]+w(y+h)],y+h]],c,50)}}
  for(const p of [[3802,-744],[3820,-743.4],[3833.2,-761.4]])light(b,p,near,3.8,0x8e3026)
  if(!near)return
  for(const [x,z,r] of [[3806,-757,2.6],[3817,-748,3.2],[3829,-759,2.2],[3809,-745.6,2.4],[3822,-760.4,1.7]]){const n=16;lay(b,Array.from({length:n},(_,k)=>[x+r*(1+.24*sin(k*2.3+x))*cos(k*2*PI/n),z+.7*r*(1+.24*cos(k*1.7+z))*sin(k*2*PI/n)]),.07,0x96988a,49,3)}
  for(let i=0;i<5;i++)b.beam([3801,-762.4+i*4.8],[3834,-762.4+i*4.8],.065,.065,.05,0x74766c,49)
  notices(b,frame([3804.6,-745],PI),PI,0,0,near,{w:2.4,c:0x8e3026});for(const p of [[3803,-748],[3832.6,-745]])bin(b,p,near)
  for(const [x,z] of [[3815,-744],[3809.6,-744]]){b.box(x,z,1.9,.44,.42,.07,0x8a6446,0,30,30);for(const s of [-1,1])b.box(x+s*.7,z,.14,.4,0,.42,0xc9c3b6,0,49,49)}
  for(const s of [-1,1])pot(b,P(s*2.3,16.4),near,.06,1.3,0x8e3026)
  flags(b,P(-10.2,12),g+4.6,[3801.6,-744],3.4,1.4);flags(b,P(10.2,12),g+4.6,B0,5.6,1.2)
  const o=[3811.4,-750.4];for(let i=0;i<3;i++)b.beam([o[0]+.5*cos(i*2.1),o[1]+.5*sin(i*2.1)],[o[0]+.16*cos(i*2.1),o[1]+.16*sin(i*2.1)],0,1.05,.05,0x5a4a40,56);b.lathe(...o,[[.1,1],[.34,1.12],[.38,1.22]],0x5a4a40,56,12);for(let i=0;i<4;i++)b.box(o[0]+.32*cos(i*PI/2),o[1]+.32*sin(i*PI/2),.03,.03,1.2,.6,0x5a4a40,0,56,56);b.lathe(...o,[[.55,1.78],[0,2.05]],0x9a9c98,56,12)
  // Tall burner in the middle of the court; juniper smoulders in it.
  const q=[3811.4,-752.5];b.lathe(...q,[[.45,0],[.3,.35],[.24,.8],[.55,1],[.6,1.25],[.5,1.3]],0x7c7a72,56,12);b.drum(...q,1.24,.45,.05,0x3b3a37,46,.45,12)
  for(const [u,v] of wheels){const p=P(u,v),d=rise(...at)-rise(...p);b.box(...p,.7,.7,d-3,g+3+.35,0xcbe2f6,0,53,54);b.box(...p,.9,.9,d+g+2.3,.12,vermil,0,50,57);for(const s of [-1,1])b.box(p[0],p[1]+s*.36,.08,.08,d+g+.35,1.95,vermil,0,50,50);prayerWheel(b,p,d+g+.75,...wheelSize)}
}
const h=(x,z)=>{const u=x-at[0],v=z-at[1];return abs(u)<10.5&&v>8.7&&v<12.52?g:flight.floor(x,z)}
export const gumba={name:'Matepani Gumba',ne:'माटेपानी गुम्बा',at,radius:43,far:1300,ids:[419231886,419231789],sections:[{name:'Matepani Gumba',at,radius:30,far:1300,draw:level(at,temple)},{name:'Matepani Gumba',at:[3812,-762],radius:46,far:700,draw:yard}],draw(b,near){level(at,temple)(b,near);yard(b,near)},floor:levelFloor(at,h),
  solids:[oblong(P,0,-1.7,21,20.9),...[-1,1].map(s=>oblong(P,s*6.2,12.1,8.7,.3)),...wheels.map(([u,v])=>rect(P(u,v),.8,.8)),rect([3793.8,-763.6],10,28,-.075),ring(B0,2.8,12),rect([3811.4,-752.5],1,1)],
  bare:(x,z)=>x>3800&&x<3834&&z>-788&&z<-743,stops:[[3811.4,-756.5,'Monastery court']],
  trees:[[3841,-770,'pipal',.7,0],[3842,-748,'camphor',.85,0],[3798,-742.6,'bottlebrush',.7,0],[3843,-790,'silkoak',.7,0],...[-1,1].flatMap(s=>Array.from({length:11},(_,i)=>[...P(s*(2.6+i*.7),13.1+.45*(i%2)),['rose','marigold','shrub'][i%3],i%3===2?.55:1.1,.16])),[3835.8,-742,'ashoka',.7,0],[3815.4,-740.6,'bottlebrush',.6,0]],
  visitors:[person([3804.8,-746.4],0,'read'),person([3818,-750],-2,'talk'),person([3819,-751],1,'listen'),person([3823.6,-748.6],2.4,'photo'),person([3809,-757.6],PI,'photo'),person([3813.6,-755.6],PI/2,'talk','M14'),person([3815,-755.6],-PI/2,'listen','M14'),person(P(-1,10.2),PI,'offer'),person([3799.6,-772],-PI/2,'offer'),person([3825,-757],.6,'talk','M14')]}
