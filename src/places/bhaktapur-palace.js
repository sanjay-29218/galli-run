import {statue} from './lean.js'
import {life,layers,someone,oldGold,deepGold} from './bhaktapur-life.js'
import {shikhara} from './bhaktapur-shrines.js'
const iron=0x454347
import {court,place,column,terraces,tower,wood,lightWood,gold,goldBright,brick,stone,ash,tile,signs,gildedRoof,pinnacle} from './bhaktapur-craft.js'
// Palace way 1159393576 turns back behind Sun Dhoka. Keep the opening
// through to the inner court. Local zero is the gate threshold.
const s=court(11772.79,3745.62,.094),{p,block}=s
const wings=[[-36.3,-4.4,22.5,8.8,9.8],[-13.85,-4.4,22.4,8.8,9.8],[17.9,-3,30.5,6,10.3],
  [29.9,-9.4,6.5,6.8,10.3],[9.1,-13.9,7.6,5.5,8.8],[-3,-14.2,15.7,5.6,8.8]]
for(const w of wings)block(...w.slice(0,4))
for(const side of signs){
  block(1.91*side,-.65,1.5,1.3)
  block(-25+side*2.24,1,1.41,1.5)
}
// King Bhupatindra's column stands beside the footpath to the Golden Gate (OSM 164007).
const king=[1.95,13.8]
block(...king,1.65,1.65)
block(6.4,12.1,4,.84)
s.steps.push([-12,12,87,24,.081,0xe7c6b5,36])
// A few steps up the street from the crossing, so that the footpath from the side (163795)
// meets the street behind the gate and not in its pier.
const entry=court(11667.92,3727.52,1.71)
for(const k of signs)entry.block(k*3.55,0,2.32,2.45)
// Krishna temple 197122572 stands on its two-step plinth, the fired-clay
// tower of Kedarnath 211080703 beside it, and between them the low dance
// platform (node 9871425646). All of them face the open square.
const krishna=court(11694.7,3747.6,-Math.PI/2),kedar=court(11718.83,3763.4,Math.PI),dabu=court(11713.6,3754.7,.094)
const krishnaBase=terraces(krishna,13.7,2,.86,.81,4,2.5)
krishna.block(0,0,6.9,6.9)
for(const k of signs)krishna.block(k*2,5.35,.95,1.1)
kedar.steps.push([0,0,6.7,6.4,.3,brick,59],[0,0,6.1,5.8,.55,stone,54])
kedar.block(0,0,4.3,4.3)
dabu.steps.push([0,0,5.6,5.6,.3,brick,59],[0,0,4.9,4.9,.53,stone,54])
function* west(b,near){
  yield* tower(b,near,krishna,krishnaBase(b,near),1.7,[[6.9,12.9,6.6,2.4,2.5],[4.7,8.7,10.7,2.3,.2]])
  if(near)for(const k of signs)statue(b,k<0?'singha':'singhini',krishna.p(k*2,5.35),1.7,krishna.p.a,.78,ash,53,1)
  yield* shikhara(b,near,kedar,kedar.tools(b,near),.55,.98,0xdda184,0xbf8068)
  dabu.tools(b,near)
}
function* draw(b,near){
  yield* west(b,near)
  const {box,masonry,roof}=s.tools(b,near),pf=s.frame(0,0)
  const put=(u,v,w,d,y,h,c,id=40,top=id,k=1)=>box(pf,u,v,w,d,y,h,c,id,top,k)
  for(const [i,[x,z,w,d,h]] of wings.entries()){
    masonry(x,z,w,d,.05,h,i===1?0xf3e6ce:brick,i===1?51:59)
    if(i!==3)roof(x,z,w+2.35,d+2.31,h,1.98,.13,0,58,tile)
    if(!near)continue
    const f=s.frame(x,z+d/2)
    for(const y of [.32,3.17,6.42,h-.31])box(f,0,0,w+.09,.41,y,.26,wood,30)
    const bays=Math.floor(w/3.1)
    for(let j=0;j<bays;j++){
      const u=w*((j+.5)/bays-.5)
      if(i===1){
        box(f,u,.06,1.5,.2,.74,1.5,0x5a4a3e,29)
        box(f,u,.13,1.9,.2,2.26,.16,0xeee4d2,51)
        box(f,u,.13,1.8,.22,.6,.14,0xeee4d2,51)
        for(const [y,h] of [[3.72,2.36],[7.02,2.3]]){
          for(const a of signs){
            box(f,u+a*.42,.08,.8,.16,y,h,0x6e4433,41)
            box(f,u+a*.42,.17,.07,.05,y+h*.48,.1,0x3f2c22,30)
          }
          box(f,u,.12,2.05,.24,y+h,.17,0xf1e9da,51)
          box(f,u,.12,2,.24,y-.15,.15,0xe9dfcc,51)
          for(const a of signs)box(f,u+a*.94,.09,.16,.2,y,h,0xf4ecdd,51)
        }
        box(f,u+1.55,.05,.34,.2,.4,h-.9,0xf3ebdc,51)
        b.beam(f(u,.13),f(u,1.04),h-1.39,h+.04,.19,wood,27)
        continue
      }
      for(let k=0;k<2;k++){
        const y=.76+3.15*k
        box(f,u,.1,1.57,.27,y,1.82,wood,29)
        box(f,u,.24,1.99,.31,y+1.79,.21,wood,27)
        for(const a of signs)box(f,u+a*.79,.23,.16,.28,y,.1+1.8,wood,27)
        if(k)b.blob(...f(u,.22),y+2,.46,.31,.14,wood,27,6,f.a)
      }
      if(i!==2)box(f,u,.08,2.18,.32,6.72,2.62,wood,29)
      b.beam(f(u,.13),f(u,1.04),h-1.39,h+.04,.19,wood,27)
    }
    yield
  }
  // The 55-window palace: a continuous projecting carved timber gallery on
  // the top floor, 39 lights along the square and 16 on the east return.
  if(near)for(const [f,w,n] of [[s.frame(17.9,0),30.5,39],[s.frame(33.15,-6.4,-Math.PI/2),12.8,16]]){
    const y0=6.78,ys=7.06,yw=9.2,yt=9.74
    // moulded timber cornice under the gallery
    box(f,0,.3,w+.72,.54,y0,.16,wood,27)
    box(f,0,.38,w+.8,.44,y0+.16,.15,wood,30)
    box(f,0,.45,w+.84,.34,ys-.17,.12,wood,27)
    // dark frieze behind the gilded crests
    b.wall(f(-w/2,.14),f(w/2,.14),ys,yt,0xa88366,30,Math.max(4,w/1.4),2)
    // continuous carved lattice lights
    b.wall(f(-w/2+.05,.2),f(w/2-.05,.2),ys+.03,yw,wood,29,Math.max(4,w/1.1),Math.max(1,Math.round((yw-ys)/1.05)))
    // upper and lower rails
    box(f,0,.24,w+.1,.3,ys-.03,.11,wood,30)
    box(f,0,.24,w+.1,.3,yw,.11,wood,30)
    // carved mullions and gilded ogee crests over every light
    const bw=w/n
    for(let i=0;i<=n;i++){
      const x=-w/2+i*bw
      box(f,x,.26,.15,.28,ys,yw-ys+.04,wood,27)
    }
    for(let i=0;i<n;i++){
      const xc=-w/2+(i+.5)*bw,a=xc-bw*.33,b2=xc+bw*.33,lo=yw+.14,hi=yw+.46
      b.quad([[f(a,.48),lo],[f(xc,.48),hi],[f(xc,.48),hi+.085],[f(a,.48),lo+.085]],i%2?0xc8953f:goldBright,28,1,.22)
      b.quad([[f(xc,.48),hi],[f(b2,.48),lo],[f(b2,.48),lo+.085],[f(xc,.48),hi+.085]],i%2?goldBright:0xc8953f,28,1,.22)
      box(f,xc,.47,.085,.12,lo+.02,hi-lo+.03,0xc08c3a,32)
    }
    // frieze and deep bracketed eave under the wing roof
    box(f,0,.32,w+.14,.42,yt,.15,wood,27)
    box(f,0,.48,w+.3,.66,yt+.12,.17,wood,30)
    box(f,0,.56,w+.36,.6,yt+.04,.075,gold,28)
    box(f,0,.58,w+.46,.78,yt+.29,.27,wood,27)
    const nbr=Math.round(w/1.25)
    for(let i=0;i<=nbr;i++){
      const x=-w/2+.1+i*(w-.2)/nbr
      box(f,x,.7,.13,.7,yt-.02,.4,wood,27)
      box(f,x,.74,.2,.6,yt+.1,.1,wood,30)
    }
    const nb=Math.round(w/2.4)
    for(let i=0;i<=nb;i++){
      const x=-w/2+.3+i*(w-.6)/Math.max(1,nb)
      b.beam(f(x,.04),f(x,.62),y0-.62,y0+.02,.13,wood,27)
    }
    yield
  }
  // red painted entrance bay with gilded cornice and blind gilt niches
  for(const k of signs)masonry(k*1.91,-.65,1.5,1.3,.05,4.1,0xc9694e,50)
  masonry(0,-.65,5.34,1.3,4.15,2.66,0xca674d,50)
  if(near){
    // gilded entrance bay: carved pillar shafts, tiered panels and torana
    for(const a of signs){
      const x=a*1.22
      masonry(x,.16,.72,.62,.05,.22,ash,53)
      put(x,.16,.58,.52,.27,.13,goldBright,56)
      put(x,.17,.38,.38,.4,3.42,0xd9a548,32)
      for(const s2 of signs)put(x+s2*.195,.205,.075,.315,.42,3.4,0xd9a646,28)
      for(let j=0;j<9;j++)put(x,.19,.5,.46,.62+j*.39,.085,0xdcaa4a,28)
      for(const j of [0,2,4,6,8])b.blob(...p(x,.435),.62+j*.39+.13,.08,.08,.05,j===4?goldBright:0xc9943c,j===4?56:32,5,p.a)
      put(x,.19,.6,.54,3.82,.15,0xc9943c,28)
      put(x,.22,.7,.6,3.97,.14,0xdba748,32)
      put(x,.22,.8,.66,4.11,.13,0xd9a548,56)
    }
    put(0,.26,3.25,.4,4.15,.24,0xd9a548,32)
    put(0,.3,3.46,.48,4.38,.085,0xdfae50,28)
    // gold-framed blind niches and small gilt garudas on the red piers
    for(const a of signs){
      const x=a*2.04,yb=1.82,ys=2.98,ya=3.36,hn=.3,z=.05
      b.vert(p(x-hn,z),yb,0xc6953f,32,0,0);b.vert(p(x+hn,z),yb,0xc6953f,32,.6,0);b.vert(p(x+hn,z),ys,0xc6953f,32,.6,.9)
      b.vert(p(x-hn,z),yb,0xc6953f,32,0,0);b.vert(p(x+hn,z),ys,0xc6953f,32,.6,.9);b.vert(p(x-hn,z),ys,0xc6953f,32,0,.9)
      for(const [tx,ty,u,v] of [[x-hn,ys,0,.9],[x,ya+.08,.3,1.32],[x,ys,.3,.9],
        [x+hn,ys,.6,.9],[x,ys,.3,.9],[x,ya+.08,.3,1.32]])
        b.vert(p(tx,z),ty,0xc6953f,32,u,v)
      put(x-hn-.035,.075,.07,.1,yb,ys-yb+.1,0xdfae50,28)
      put(x+hn+.035,.075,.07,.1,yb,ys-yb+.1,0xdfae50,28)
      b.beam(p(x-hn-.05,.08),p(x,.08),ys+.08,ya+.12,.09,0xdfae50,28)
      b.beam(p(x+hn+.05,.08),p(x,.08),ys+.08,ya+.12,.09,0xdfae50,28)
      put(x,.09,2*hn+.22,.2,yb-.1,.09,0xc9943c,28)
      masonry(x,.19,.84,.58,.09,.38,ash,53)
      statue(b,'garuda',p(x,.24),.47,p.a,.45,gold,32,2)
      b.blob(...p(x,.1),1.3,.24,.5,.07,gold,32,7,p.a)
    }
    // openwork gilt torana with Garuda medallion and attendant figures
    const y0=4.2,Rx=1.62,Ry=1.86,rx=1.08,ry=1.34,zt=.47,N=10
    for(let i=0;i<N;i++){
      const a0=Math.PI*i/N,a1=Math.PI*(i+1)/N
      const ox=a=>Rx*Math.cos(a),oy=a=>y0+Ry*Math.sin(a)
      const ix=a=>rx*Math.cos(a),iy=a=>y0+ry*Math.sin(a)
      b.quad([[p(ox(a0),zt),oy(a0)],[p(ox(a1),zt),oy(a1)],[p(ix(a1),zt),iy(a1)],[p(ix(a0),zt),iy(a0)]],
        0xcf9a3e,32,Math.hypot(ox(a1)-ox(a0),oy(a1)-oy(a0))/1.1,.6)
      b.beam(p(ox(a0),zt+.03),p(ox(a1),zt+.03),oy(a0)+.09,oy(a1)+.09,.15,0xe0b052,56)
      b.beam(p(ix(a0),zt+.04),p(ix(a1),zt+.04),iy(a0)+.06,iy(a1)+.06,.11,0xdfa745,28)
      const m0=(i+.5)*Math.PI/N,xm=(ox(m0)+ix(m0))/2,ym=(oy(m0)+iy(m0))/2
      b.blob(...p(xm,zt+.1),ym,.11,.13,.065,i%2?goldBright:0xc9943c,32,5,p.a)
    }
    const zf=.44
    for(let i=0;i<N;i++){
      const a0=Math.PI*i/N,a1=Math.PI*(i+1)/N
      const q0=[rx*Math.cos(a0),y0+ry*Math.sin(a0)],q1=[rx*Math.cos(a1),y0+ry*Math.sin(a1)],c0=[0,y0-.02]
      for(const [qx,qy] of [c0,q0,q1])b.vert(p(qx,zf),qy,0xb98a44,32,qx*.5,(qy-4)*.5)
    }
    for(const a of signs)statue(b,'makara',p(a*1.24,zt+.14),4.0,p.a+a*1.25,.46,gold,32,2)
    // halo ring behind Garuda
    for(let i=0;i<10;i++){
      const a0=Math.PI*2*i/10,a1=Math.PI*2*(i+1)/10,hx=.56
      b.beam(p(hx*Math.cos(a0),zt-.02),p(hx*Math.cos(a1),zt-.02),5.08+hx*Math.sin(a0)+.04,5.08+hx*Math.sin(a1)+.04,.08,goldBright,56)
    }
    life(b,pf).deity(0,zt+.1,4.24,1.55,gold,56,2,goldBright)
    statue(b,'garuda',p(0,zt+.14),5.86,p.a,.42,goldBright,56,1)
    for(const a of signs)statue(b,'buddha',p(a*.74,zt+.03),4.78,p.a,.23,gold,32,2)
    // gilded swept roof, corner finials and three pinnacles
    gildedRoof(b,near,s,0,-.65,5.96,2.34,6.81,.95,.16,{id:32,col:0xcd983e,panels:6,rows:2,ribs:2})
    for(const a of signs)for(const k of signs)
      b.lathe(...p(a*2.78,-.65+k*1.02),[[.14,6.94],[.18,7.02],[.08,7.18],[.12,7.32],[0,7.5]],goldBright,56,5)
    pinnacle(b,near,s,7.75,.7,0,-.65)
    for(const a of signs)pinnacle(b,near,s,7.73,.36,a*1.16,-.65)
    // deeply moulded gilded cornice under the roof
    put(0,.08,5.72,.34,6.56,.2,0xd9a548,32)
    put(0,.2,5.94,.42,6.73,.11,0xd9a646,28)
    for(let i=-5;i<=5;i++)put(i*.5,.26,.2,.3,6.42,.13,0xc08c3a,28)
    for(const a of signs)put(a*2.62,.07,.13,.22,.1,6.42,0xd9a548,32)
    yield
    // Lion Gate: stone torana and carved lions west of the golden gate
    for(const a of signs){
      masonry(-25+a*2.24,1,1.5,1.63,.08,1.17,ash,53)
      statue(b,a<0?'singha':'singhini',p(-25+a*2.24,1),1.25,p.a,1.03,stone,53,2)
      put(-25+a*1.22,.23,.36,.46,.09,3.29,stone,53)
    }
    put(-25,.13,2.5,.42,3.28,.24,ash,53)
    put(-25,.16,2.72,.46,3.5,.12,stone,53)
    for(let i=0;i<8;i++){
      const a0=Math.PI*i/8,a1=Math.PI*(i+1)/8,R=1.36,r=.78,y=3.36
      const P=a=>[-25+R*Math.cos(a),y+1.56*Math.sin(a)],Q=a=>[-25+R*r*Math.cos(a),y+1.56*r*Math.sin(a)]
      const P0=P(a0),P1=P(a1),Q0=Q(a0),Q1=Q(a1)
      b.quad([[p(P0[0],.2),P0[1]],[p(P1[0],.2),P1[1]],[p(Q1[0],.2),Q1[1]],[p(Q0[0],.2),Q0[1]]],ash,53)
      b.beam(p(P0[0],.22),p(P1[0],.22),P0[1]+.07,P1[1]+.07,.13,stone,53)
      b.beam(p(Q0[0],.23),p(Q1[0],.23),Q0[1]+.04,Q1[1]+.04,.09,ash,53)
    }
    b.blob(...p(-25,.31),4.95,.17,.22,.1,ash,53,6,p.a)
    put(-25,.12,2.29,.36,.08,3.28,wood,31)
    put(0,.29,2.41,.29,4.47,.16,0xd9a548,32)
    b.blob(...p(0,.3),4.78,.38,.32,.18,gold,32,7,p.a)
  }
  column(b,near,s,...king,7.6,true)
  for(const a of signs)masonry(6.4+a*1.57,12.1,.62,.67,.07,4.89,stone,53)
  roof(6.4,12.1,4.65,1.66,4.96,.62,.09,0,58,tile)
  b.lathe(...p(6.4,12.1),[[0,1.2],[.98,1.21],[.97,1.39],[.72,1.64],[.59,2.77],[.4,2.98],[.13,3.1],[.05,3.3],[.05,4.98]],0x86663f,56,near?24:8)
  const e=entry.tools(b,near)
  for(const a of signs){
    e.masonry(a*3.55,0,2.32,2.45,.06,5.8,0xf2e9da,51)
    for(const y of [.27,4.21,5.52])e.masonry(a*3.55,0,2.62,2.72,y,.26,stone,53)
    e.crown(a*3.55,0,5.85,.6)
  }
  e.masonry(0,0,5,2.46,4.7,2.03,0xf3ece1,51)
  e.masonry(0,0,5.46,2.84,6.73,.29,stone,54)
  if(near)for(const a of signs)for(let j=0;j<20;j++){
    const u=Math.PI*j/20,v=u+Math.PI/20
    b.quad([[entry.p(2.39*Math.cos(u),a*1.21),4.74],[entry.p(2.39*Math.cos(v),a*1.21),4.74],[entry.p(2.39*Math.cos(v),a*1.21),3.43+1.39*Math.sin(v)],[entry.p(2.39*Math.cos(u),a*1.21),3.43+1.39*Math.sin(u)]],stone,51)
    b.beam(entry.p(2.39*Math.cos(u),a*1.27),entry.p(2.39*Math.cos(v),a*1.27),3.48+1.39*Math.sin(u),3.48+1.39*Math.sin(v),.4,stone,53)
  }
}
// ---- what only somebody standing there sees
// The gate: arms of Taleju, snakes and flowers round the rim, saints up the
// jambs, the beasts and flags on the ridge, and the red of every morning.
function* gate(b){
  const f=s.frame(0,0),l=life(b,f)
  for(let i=0;i<16;i++){
    const a=Math.PI*(i/15*1.36-.18),r=.52+.07*(i%2)
    l.line(.1*Math.cos(a),.7,4.92+.1*Math.sin(a),r*Math.cos(a),.66,4.95+r*Math.sin(a),.035,i%2?oldGold:goldBright)
    l.ball(r*Math.cos(a),.68,4.95+r*Math.sin(a),.035,.05,.03,goldBright,56,5)
  }
  yield
  for(const a of signs){
    for(const [x,y,r] of [[1.36,5.28,.17],[.72,6.02,.14]])for(let i=0;i<9;i++){
      const t=i*Math.PI/4.5,T=t+Math.PI/4.5
      l.line(a*(x+r*Math.cos(t)),.62,y+r*Math.sin(t),a*(x+r*Math.cos(T)),.62,y+r*Math.sin(T),.07,i%2?oldGold:deepGold)
    }
    for(let i=0;i<7;i++){
      const t=.12+i*.2;l.ball(a*1.67*Math.cos(t),.53,4.26+1.9*Math.sin(t),.1,.12,.08,i%2?oldGold:deepGold,32,6)
      l.ball(a*1.67*Math.cos(t),.6,4.26+1.9*Math.sin(t),.04,.05,.05,goldBright,56,5)
    }
    for(let i=0;i<5;i++){
      if(i%2)statue(b,'buddha',f(a*1.22,.42),.74+i*.62,f.a,.24,oldGold,56,2,true)
      else l.deity(a*1.22,.47,.72+i*.62,.54,goldBright,56,2,oldGold)
      if(i%2)yield
    }
    l.panel(a*2.04,.036,.52,1.05,.62,0x77603f,56);for(let i=0;i<6;i++)l.panel(a*2.04,.046,.4-.05*(i%3),1.12+i*.085,.022,0x4d3b27)
    statue(b,'singha',f(a*2.3,.1),7.12,f.a+a*.5,.3,oldGold,56,1)
    statue(b,'elephant',f(a*1.55,.22),7.06,f.a+a*.25,.27,deepGold,56,1)
    l.line(a*1.5,-.65,7.9,a*1.9,-.65,9.2,.035,oldGold)
    b.quad([[f(a*1.62,-.65),8.3],[f(a*2.35,-.6),8.55],[f(a*1.9,-.65),9.15],[f(a*1.9,-.65),9.15]],0xf1ece0,50)
    l.tika(a*2.04,.52,1.05,.05);l.altar(a*2.05,.75,.08,.7,4+a)
    l.box(a*2.05,.62,1.1,.5,.06,.2,0xb9aea0,53)
    yield
  }
  for(let i=0;i<=16;i++){
    const t=Math.PI*i/16,T=t+Math.PI/16
    if(i<16)l.line(1.6*Math.cos(t),-.65,8.05+1.35*Math.sin(t),1.6*Math.cos(T),-.65,8.05+1.35*Math.sin(T),.045,oldGold)
    if(i%2)l.ball(1.6*Math.cos(t),-.6,8.14+1.35*Math.sin(t),.06,.1,.05,goldBright,56,5)
  }
  l.chimes(0,.62,5.7,6.93,22,.25)
  l.garland(0,.72,4.12,.9);l.altar(0,.72,.08,1.5,7)
  for(const k of signs)l.lamps(k*1.75,.95,.08,3)
}
// Fifty-five windows: sills and wings below, a brick bench for the old men,
// damp at the foot of the wall and grass between the tiles.
function* east(b){
  const f=s.frame(17.9,0),l=life(b,f),bays=9,w=30.5
  for(let j=0;j<bays;j++){
    const u=w*((j+.5)/bays-.5)
    for(let k=0;k<2;k++){
      const y=.76+3.15*k
      for(const a of signs)b.quad([[f(u+a*.9,.27),y+.5],[f(u+a*1.0,.27),y+.5],[f(u+a*1.42,.27),y+1.95],[f(u+a*.9,.27),y+1.95]],0xb68d73,27)
      l.box(u,.25,2.96,.3,y+1.98,.09,wood,30);l.box(u,.3,2.4,.36,y-.14,.13,0xb98d72,30);l.box(u,.22,1.95,.2,y-.25,.1,0x8a6650,28)
    }
    if(j%2)l.wear(u,.02,3.2,.45,.4,6)
    l.blot(u+.7,.75,.095,.4+.1*(j%3),0x8d6a5a,j)
  }
  yield
  for(const u of [-11.2,-4.2,4.5,11.2])l.ledge(u,0,5.2)
  l.chimes(0,1.2,30.6,10.1,44,.34)
  yield
  for(let i=0;i<15;i++)l.tuft(-14.5+i*2.1+.8*Math.sin(i*9),.9,10.42+.07*Math.sin(i),1.1,i)
  l.bicycle(-7.7,.95,.08,0,3);l.bicycle(8,.9,.08,1);l.notice(-14.2,1.4,.08);l.sack(7,.7,.08,.9,1)
  l.slippers(-4.8,.9,.085,4);l.birds(1.5,1.6,.085,5,2.2)
  for(let i=0;i<9;i++){const u=-13.6+i*3.4;l.strut(u,.16,5.2,u,.72,6.76,.16,0xb78a6e,i);if(i%3===2)yield}
}
// White wing and the lion gate with Ugrachandi and Bhairav beside it.
function* whiteSide(b){
  const f=s.frame(-13.85,0),l=life(b,f)
  for(const u of [-6.4,1.6])l.ledge(u,0,6.8)
  for(let i=0;i<7;i++){const u=-9.6+i*3.2;l.wear(u,.03,2.8,.44,.5,5);b.quad([[f(u-.5,.028),.44],[f(u+.6,.028),.44],[f(u+.3,.028),1.1+.3*Math.sin(i)],[f(u-.2,.028),1.25]],0xb9ad97,51)}
  l.chimes(0,1.17,22.4,9.6,30,.34)
  yield
  for(let i=0;i<9;i++)l.tuft(-10+i*2.4,.9,9.93,1.1,i)
  l.bicycle(-1,1.05,.08,2,1);l.planter(-10.2,.75,.08,1,1);l.planter(-9.4,.8,.08,.8,3);l.broom(5.6,.25,.08);l.bucket(6.2,.7,.08)
  yield
  const g=s.frame(-25,0),m=life(b,g)
  for(const a of signs){
    const x=a*3.95
    m.box(x,.42,1.3,.62,.08,.5,0xb5aa9c,53);m.box(x,.42,1.42,.72,.58,.1,0xc9beaf,54);m.box(x,.2,1.2,.14,.68,2.1,0x9e958a,53)
    m.deity(x,.42,.68,1.75,0x9b9389,53,5,0xa8a095)
    m.tika(x,.66,2.05,.06);m.altar(x,.98,.08,1.1,9+a);m.garland(x,.72,1.9,.24)
    m.tika(a*2.24,1.6,2.1,.07);m.tika(a*2.24,1.85,1.35,.05);m.altar(a*2.24,2.1,.08,.9,12+a)
    yield
  }
}
// South side: traders along the long house, facing the palace.
const row=s.frame(-22.1,29.3,Math.PI+.079)
function* traders(b){
  const f=row,l=life(b,f)
  l.rack(-15,.55,.02,2.2,0);l.spread(-12.6,1.3,.02,1.8,1,0);yield
  l.rack(-9.6,.55,.02,2.4,1);l.rack(-6.4,.55,.02,2.2,2);yield
  l.curd(-2.6,.8,.02,1.7);l.sign(-2.6,.12,2.7,'JUJU DHAU');yield
  l.rack(5.2,.55,.02,2.2,0);l.sign(5.2,.12,2.7,'WOOD MASKS',{back:0x3c4a34});l.spread(8,1.4,.02,1.9,1,2);yield
  l.bicycle(1.4,.75,.02,3,2);l.kharpan(11.4,1.7,.02);l.doko(13.4,.7,.02,1,0x58823a);l.doko(14.1,.9,.02,.9)
  l.cable(-17,.1,4.6,16,.1,4.7,.7,14,1);l.cable(-4,.1,5.1,-1,24,6.4,1.2,10)
}
// Around the west temples: dance platform, gods in the plinth, drying grain.
function* temples(b){
  const f=krishna.frame(0,0),l=life(b,f)
  for(let j=0;j<2;j++)for(let i=0;i<6;i++)l.wear(-5+i*2,6.88-j*.86,1.7,.1+j*.81,.4,4)
  for(const a of signs){l.tika(a*2,5.8,2.55);l.altar(a*2,6.3,.9,.8,5+a)}
  l.altar(0,4.2,1.71,1.3,3);l.garland(0,3.62,4,.8);l.belfry(4.4,4.4,1.7,1.7,.95)
  l.crest(0,3.62,4.55,2);yield
  for(let k=0;k<4;k++){
    const m=life(b,krishna.frame(0,0,k*Math.PI/2));m.chimes(0,6.44,12.9,6.4,24,.4)
    for(let i=0;i<5;i++)m.tuft(-5+i*2.4,5.6,6.95,1,i+k)
    yield
  }
  const g=dabu.frame(0,0),m=life(b,g)
  m.drying(-.6,.4,.545,2.7,1.9,0,2);m.drying(1.5,-1.2,.545,1.5,1.7,1,4);m.doko(-2.1,-1.7,.54,1);m.broom(2,1.6,.54);m.sack(-1.4,-2,.54,1,0);m.sack(-.9,-2.1,.54,.9,2)
  m.birds(3.6,2.4,.09,4,1)
  yield
  const k=kedar.frame(0,0),n=life(b,k)
  n.altar(0,2.55,.56,1.2,8);n.garland(0,2.6,2.5,.5);n.wear(0,3.24,6.5,.02,.25,12)
  statue(b,'nandi',k(0,4.1),.34,k.a+Math.PI,.5,0xa39a8d,53,1);n.box(0,4.1,.8,1.3,.02,.32,0xb5aa9c,53)
  for(const a of signs){n.box(a*1.35,2.62,.5,.5,.55,.42,0xa9a094,53);statue(b,'singha',k(a*1.35,2.62),.97,k.a,.4,ash,53,2)}
}
// The king's column and the great bell in the middle.
function* centre(b){
  const f=s.frame(0,13.8),l=life(b,f)
  for(let k=0;k<4;k++){
    const m=life(b,s.frame(...king,k*Math.PI/2))
    m.box(0,.93,1.5,.1,.08,.42,0xa79f93,53);m.panel(0,.99,1.1,.16,.24,0x8b8378,53);m.wear(0,1,1.4,.09,.2,3)
  }
  l.altar(king[0],1.4,.09,.8,4)
  // Grain out in the sun, a corn seller, trinkets: life of the open floor.
  l.drying(-9.6,2.6,.09,2.8,2,0,2);l.drying(-9.4,5,.09,2.2,1.6,1,5);l.straw(-11.6,4.2,.09,.7,.22,6);l.broom(-7.6,4,.09)
  l.kharpan(-4.6,5.4,.09,0xe0c878);l.birds(-3,3,.09,14,2.4,8);yield
  l.spread(4.4,5.6,.09,1.7,.95,3);l.spread(6.8,5.8,.09,1.7,.95,1);l.doko(8.2,5.7,.09,.9,0x5d8b3c);yield
  const g=s.frame(6.4,12.1),m=life(b,g)
  for(const a of signs){m.box(a*1.57,0,.92,.95,.08,.34,0xbab0a2,53);m.wear(a*1.57,.35,.6,.4,1,3)}
  m.line(-1.3,0,1.05,1.3,0,1.05,.05,iron,56);m.chimes(0,.85,4.4,4.86,9,.2)
  m.birds(0,2,.09,6,2.4,3)
  for(let i=0;i<4;i++)m.box(-3.6-i*1.7,1.5,.22,.22,.08,.8,0x9f978b,53,.85)
  yield
  l.spread(-4.6,3.2,.09,1.9,1.1,1)
}
export const palace=place('Bhaktapur Durbar Square','भक्तपुर दरबार क्षेत्र',p(-18,3),91,[1159393576,197122572,211080703],[s,entry,krishna,kedar,dabu],[[...p(0,8),'Golden Gate'],[...p(18,4),'55-Window Palace'],[...p(-25,6),'Lion Gate']],draw)
layers(palace,[[p(0,1),4,24,gate],[p(18,1),15,18,east],[p(-17,1),13,16,whiteSide],[row(0,2),16,14,traders],[krishna.p(0,6),12,18,temples],[p(3,13),8,20,centre]])
const pf=s.frame(0,0),bench=s.frame(17.9,.42),white=s.frame(-13.85,.42),stage=dabu.frame(0,2.5)
palace.visitors=[...[-12.6,-11.5,-4.9,4.2,5.3,11.6].map((u,i)=>someone(bench,u,0,['tea','talk','read','phone','talk','tea'][i],{seat:.45,level:.08,kind:i<2?'M08':undefined})),
  ...[-7,-5.9,1.4].map((u,i)=>someone(white,u,0,['talk','read','tea'][i],{seat:.45,level:.08})),
  ...[-1.5,-.4,1.2].map((u,i)=>someone(stage,u,0,['talk','tea','phone'][i],{seat:.45,level:.08})),
  someone(pf,1,3,'photo',{turn:Math.PI}),someone(pf,-1.1,2.3,'offer',{turn:Math.PI}),
  ...[[-6,19,'C01'],[-5,19.7,'C03'],[-6.6,20.4,'C02'],[-4.8,21,'C04']].map(([u,v,kind],i)=>someone(pf,u,v,i%2?'talk':'photo',{kind,turn:i*1.4})),
  ...[-13,-2.6,5.2].map(u=>someone(row,u+.9,.9,'call'))]
