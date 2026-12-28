// Pancha Kashmiri Takiya. The street range is one OSM polygon. Split its
// ground floor at the entrance so the courtyard is accessible from Jamal.
import {precinct} from './golden-temple.js'
import {withStatues} from '../statues.js'
import {crescent,facade,lancet,shell} from './jame-masjid.js'
const pi=Math.PI,white=0xf5f2e7,lime=0xf3edce,green=0x508559,deep=0x31664c,iron=0x494747
const s=precinct(806.5,-347.01,Math.atan2(59.45,-14.7)),{p,block,solids,steps,floor}=s
const east=[[864.2,-326.9],[871.5,-323.47],[849.63,-266.68],[819.68,-268.42],[819.91,-271.75],[828.47,-271.21],[828.71,-274.84],[842.38,-273.77]]
const south=[[799.09,-282.27],[828.49,-280.31],[828.18,-275.36],[827.94,-271.73],[819.38,-272.27],[819.07,-267.47],[818.89,-264.61],[798.05,-265.86]]
solids.push(east,south)
block(10.84,-5.43,21.68,10.86)
block(43.2,-5.43,36.1,10.86)
block(38,-42.7,9.12,12.12)
block(32.7,-11.54,2.37,.43)
for(let i=0;i<3;i++)steps.push([39,-11.76+.18*i,22.4,1.8-.36*i,.175*(i+1),0xe6dfd7,52])
function onion(b,q,y,r,d,paint=white){
  b.lathe(...q,[[.98,0],[1,.14],[.95,.39],[.78,.62],[.45,.79],[.13,.95],[0,1]].map(([w,h])=>[r*w,y+r*h]),paint,51,d?32:10)
  b.drum(...q,y+r*.93,.09*r,.33*r,0xc9964b,56,.024*r,d?24:6)
  if(!d)return
  crescent(b,q,y+1.26*r,p.a,.15*r)
  for(let i=0;i<16;i++){
    const x=Math.cos(i*pi/8),z=Math.sin(i*pi/8),pt=k=>[q[0]+x*r*k,q[1]+z*r*k]
    b.beam(pt(.989),pt(.806),y+r*.33,y+r*.65,.042,0xdad4bd,51)
    b.beam(pt(.806),pt(.16),y+r*.65,y+.96*r,.042,0xdad4bd,51)
  }
}
function turret(b,q,y,d,levels){
  b.drum(...q,y,.53,.21,green,51,.63,8)
  for(let i=0;i<levels;i++){
    const r=.55-i*.086
    b.drum(...q,y+.18,r,1.34,white,51,r,8)
    if(d)for(let j=0;j<8;j++){
      const a=j*pi/4+pi/8
      b.box(q[0]-r*.94*Math.sin(a),q[1]+r*.94*Math.cos(a),.36*r,.04,y+.29,1.09,deep,a,50,50,.71)
    }
    b.drum(...q,y+1.51,r+.13,.17,i%2?white:green,51,r+.17,8)
    y+=1.49
  }
  onion(b,q,y+.19,.58,d)
}
// Dark inset spandrels carry a scalloped edge and a white balustrade.
function arch(b,f,x,w,y,h,d,c){
  const gap=w*.44,rise=w*.34,k=y+h-rise
  b.wall(f(x-gap,.098),f(x+gap,.098),y,k,c,50)
  if(!d)return
  for(let i=0;i<12;i++){
    const arc=t=>[f(x-gap*Math.cos(t*pi/12),.098),k+rise*Math.sin(t*pi/12)]
    const [a,Y]=arc(i),[q,H]=arc(i+1)
    b.quad([[a,k],[q,k],[q,H],[a,Y]],c,50)
    b.beam(a,q,Y+.15,H+.15,.154,white,51)
  }
  b.box(...f(x-w/2,.12),w*.135,.36,y,h+.33,white,f.a,51,51)
  if(y<1)return
  for(let i=-4;i<=4;i++)b.box(...f(x+i*w*.094,.23),.077,.088,y,.96,white,f.a,51,51)
  b.box(...f(x,.21),w,.28,y+.91,.12,white,f.a,51,51)
}
function* range(b,d,f){
  const n=Math.round(f.w/3.27),w=f.w/n
  for(let j=0;j<n;j++){
    const x=(j+.5)*w
    b.wall(f(x-w*.404,.05),f(x+w*.404,.05),.13,3.16,0xaea297,29,2,2)
    if(d){
      for(const y of [3.6,7.2]){
        b.wall(f(x-w*.38,.14),f(x+w*.38,.14),y+.08,y+1.37,0xa09a83,51)
        b.wall(f(x-w*.22,.15),f(x+w*.22,.15),y+1.38,y+2.36,j%4?0x514f49:0xa49d82,64,2,1)
        b.box(...f(x-w*.43,.17),.1,.34,y,2.23,0xb7b19f,f.a,51,51)
      }
    }
    arch(b,f,x,w,3.59,3.11,d,j%3?0x867d69:0x756c5b)
    arch(b,f,x,w,7.19,3.12,d,j%4?0x696355:0x80735c)
    if(d){
      for(const y of [3.54,7.14,10.77])b.box(...f(x,.14),w,.46,y-.18,.19,green,f.a,50,51)
      for(let i=0;i<6;i++)b.box(...f(x+(i-2.5)*w/6,.08),.093,.13,10.84,1,white,f.a,51,51)
      if(j%3===2)yield
    }
  }
  b.beam(f(0,.08),f(f.w,.08),11.87,11.87,.16,white,51)
}
function* draw(b,d){
  const {box,masonry}=s.tools(b,d)
  // West frontage, with the entrance tunnel roof kept above the path.
  masonry(10.84,-5.43,21.68,10.86,.03,9.79,0xe4dec8,51)
  masonry(43.2,-5.43,36.1,10.86,.03,5.38,white,51)
  box(p,23.42,-5.43,3.46,10.86,4.01,1.41,green,50)
  b.flat([p(21.68,0),p(25.15,0),p(25.15,-10.86),p(21.68,-10.86)],4.01,lime,51)
  for(const [u,w,h] of [[10.84,21.68,9.82],[55.65,11.2,5.41]]){
    b.wall(p(u-w/2,.06),p(u+w/2,.06),.09,h-.26,0xc7c6bc,8,Math.round(w/3),h>8?3:2)
    box(p,u,.18,w,.58,h-.1,.16,0xb4ac9a,51)
  }
  // The automatic OSM tenant boards stand 26 cm outside the mapped
  // facade. Give each a recessed shopfront, clear of the pedestrian gate.
  for(const i of [2,4,5,7,8,12,14,16]){
    const x=(i+.5)*61.25/17
    box(p,x,.128,3.49,.18,.025,3.16,0xb4a683,50)
    b.wall(p(x-1.56,.229),p(x+1.56,.229),.12,2.27,0x98a2a0,64,3,1)
    box(p,x,.32,3.61,.73,3.22,.16,0xe1d5ba,51)
    if(d)for(const t of [-1,1])box(p,x+t*1.65,.22,.14,.21,.1,3.05,0xb8b2a4,51)
  }
  if(d)yield
  for(const sign of [-1,1]){
    const x=23.42+sign*1.86
    box(p,x,.16,.45,.78,.04,5.86,white,51)
    box(p,x,.2,.58,.81,3.94,.13,deep,51)
    turret(b,p(x,0),5.87,d,1)
    if(d)yield
    if(d)for(let i=-1;i<=1;i++)box(p,x+.11*i,.563,.04,.06,.14,3.8,green,50)
  }
  for(const z of [-1.31,-5.43,-9.52]){
    box(p,23.42,z,3.46,.28,3.83,.17,white,51)
    box(p,23.42,z,1.22,.19,3.753,.08,0xece3c7,89)
  }
  box(p,23.42,.14,4.24,.7,5.64,.28,deep,51)
  box(p,23.42,.12,3.47,.46,5.35,.38,white,51)
  crescent(b,p(23.42,.44),4.29,p.a,.377)
  if(d)yield
  for(let j=0;j<7;j++){
    const x=29.45+j*3.15
    const low=j<2||j>3?3.39:.51
    lancet(b,p,x,.075,low,2.55,4.6-low,green,50,.4)
    if(!d)continue
    box(p,x,.12,3.15,.31,5.33,.13,deep,51)
    if(j%2===1)yield
    for(let i=-1;i<=1;i++)b.blob(...p(x+i*1.05,-.13),5.36,.51,.43,.26,white,51,8,p.a)
  }
  if(d)yield
  for(const x of [29,39,49]){
    onion(b,p(x,-4.8),5.41,x===39?3.46:2.34,d,x===39?0xbfd2aa:white)
    if(d)yield
  }
  for(const x of [28.36,31.08,36.65,41.35,46.92,49.64]){
    turret(b,p(x,-10.17),5.41,d,Math.abs(x-39)>7?3:2)
    if(d)yield
  }
  box(p,39,-10.87,22.3,.61,5.28,.21,white,51)
  if(d)for(let i=0;i<=44;i++)box(p,28+i*.5,-10.85,.29,.27,5.49,.34,white,51,51,.61)
  for(let i=0;i<7;i++){
    const x=29.55+i*3.15
    const f=facade(p(x+1.575,-10.86),p(x-1.575,-10.86))
    arch(b,f,1.575,3.15,.54,4.29,d,iron)
    if(d){
      b.wall(f(.25,.19),f(2.9,.19),.54,3.79,0x928574,29,2,3)
      for(const t of [.26,2.89]){
        b.lathe(...f(t,.25),[[.21,.53],[.21,.7],[.16,.78],[.143,3.84],[.221,3.94],[.222,4.06]],white,51,24)
      }
      for(const t of [1.03,2.12])b.beam(f(1.575,.21),f(t,.21),3.81,4.6,.048,0xa99262,56)
      if(i%2===1)yield
    }
  }
  if(d)yield
  for(const poly of [east,south]){
    shell(b,poly,10.84,lime)
    if(d)for(let i=0;i<poly.length;i++){
      if(poly===east&&(i===6||i===7)||poly===south&&!i)continue
      const f=facade(poly[(i+1)%poly.length],poly[i])
      if(f.w>6)b.wall(f(0,.05),f(f.w,.05),.36,10.4,0xe7e1cd,8,Math.round(f.w/3.4),3)
    }
  }
  yield* range(b,d,facade(east[0],east.at(-1)))
  yield* range(b,d,facade(east[7],east[6]))
  yield* range(b,d,facade(south[1],south[0]))
  // Low shoe shelves on the top tread against the northern bay.
  for(const u of [31.55,32.7,33.85])box(p,u,-11.54,.057,.43,.53,.88,iron,56)
  for(let j=0;j<=4;j++){
    const y=.622+j*.192
    box(p,32.7,-11.54,2.37,.43,y,.041,0xac8660,30)
    if(!d||j===4)continue
    for(let i=0;i<8;i++){
      if((i+j*3)%5<2)continue
      const col=[0x45403b,0x766256,0xb3a084,0x484853][(i+j)%4]
      for(const t of [-1,1]){
        const u=31.72+i*.28+t*.061
        b.blob(...p(u,-11.52),y+.085,.057,.053,.151,col,50,8,p.a+.09*t)
        box(p,u,-11.51,.107,.27,y+.043,.024,iron,50)
      }
    }
    yield
  }
  // Roof pavilion above the southern gallery.
  masonry(67,-45.7,6.1,5.84,10.84,2.91,lime,51)
  if(d){
    for(const u of [65,67,69])lancet(b,p,u,-42.69,10.86,1.65,2.56,0x747268,50,.4)
    for(const z of [-44.31,-47.09])lancet(b,s.frame(63.89,z,pi/2),0,0,10.86,2.04,2.58,0x716c5d,50,.35)
    masonry(67,-45.7,6.38,6.09,13.67,.15,green,51)
  }
  onion(b,p(67,-45.7),13.75,2.8,d)
  if(d)yield
  // The tiled courtyard is broadest just beyond the entrance walk.
  b.flat([p(21.68,0),p(25.15,0),p(25.15,-11),p(21.68,-11)],.076,0xe0ddd2,52,undefined,2)
  b.flat([p(21.69,-11),p(27.67,-11),p(27.67,-35),p(21.69,-35)],.073,0xe0ddd2,52,undefined,2)
  b.flat([p(24,-34.9),p(59,-34.9),p(59,-52.1),p(24,-57.2)],.07,0xded7c7,48,undefined,3)
  b.flat([p(27.66,-10.86),p(49,-10.86),p(49,-34.9),p(27.66,-34.9)],.07,0xe7dfcf,52,undefined,2)
  masonry(38,-42.7,9.12,12.12,.06,.31,0xaaa899,54)
  b.flat([p(33.72,-37.02),p(42.28,-37.02),p(42.28,-48.38),p(33.72,-48.38)],.4,0x78c5b5,44,undefined,2)
  for(const t of [-1,1]){
    box(p,38+t*4.42,-42.7,.32,12.09,.37,.17,white,52)
    box(p,38,-42.7+t*5.88,8.52,.32,.37,.17,white,52)
  }
  b.flat([p(49,-23.4),p(63.1,-23.4),p(62.5,-34.9),p(49,-34.9)],.07,0xe4dece,52,undefined,2)
  b.flat([p(59,-34.9),p(63,-34.9),p(63,-52.1),p(59,-52.1)],.07,0xded7c7,48,undefined,3)
  if(d)for(let i=0;i<15;i++){
    const x=44.33+i*.89
    for(const z of [-51,-39])box(p,x,z,.036,7.7,.098,.024,white,50)
  }
  b.lathe(...p(38,-42.7),[[.69,.4],[.75,.54],[.4,.63],[.2,.85],[.52,1.1],[.53,1.18],[0,1.18]],white,52,d?28:8)
}
export const kashmiriTakiya={
  name:'Pancha Kashmiri Takiya',ne:'पञ्च कश्मीरी तकिया मस्जिद',at:[831,-312],radius:62,
  ids:[169442494,495423970,238427895],solids,floor,stops:[[...p(23.42,2),'Jamal gate'],[...p(28,-38),'Ablution court']],
  trees:[[19,-17,'pipal',.94],[46,-30,'shrub',.95],[45,-30,'rose',1.12],[14,-33,'camphor',.91]].map(([u,v,k,r])=>[...p(u,v),k,r,0]),
  draw:withStatues(draw,44000)
}
