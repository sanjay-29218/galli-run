import {statue} from '../statues.js'
import {court,place,column,wood,lightWood,gold,goldBright,brick,stone,ash,tile,signs,gildedRoof,pinnacle} from './bhaktapur-craft.js'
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
block(0,13.8,1.65,1.65)
block(6.4,12.1,4,.84)
s.steps.push([-12,12,87,24,.081,0xe7c6b5,36])
const entry=court(11670.4,3727.87,1.71)
for(const k of signs)entry.block(k*3.55,0,2.32,2.45)
function* draw(b,near){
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
      for(let k=0;k<2;k++){
        const y=.76+3.15*k
        box(f,u,.1,1.57,.27,y,1.82,wood,29)
        box(f,u,.24,1.99,.31,y+1.79,.21,wood,27)
        for(const a of signs)box(f,u+a*.79,.23,.16,.28,y,.1+1.8,wood,27)
        if(k)b.blob(...f(u,.22),y+2,.46,.31,.14,wood,27,6,f.a)
      }
      if(i!==2)box(f,u,.08,2.18,.32,6.72,2.62,wood,i===1?31:29)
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
      b.quad([[f(a,.48),lo],[f(xc,.48),hi],[f(xc,.48),hi+.085],[f(a,.48),lo+.085]],i%2?0xe9b652:goldBright,28,1,.22)
      b.quad([[f(xc,.48),hi],[f(b2,.48),lo],[f(b2,.48),lo+.085],[f(xc,.48),hi+.085]],i%2?goldBright:0xe9b652,28,1,.22)
      box(f,xc,.47,.085,.12,lo+.02,hi-lo+.03,0xe8b04c,32)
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
      for(const s2 of signs)put(x+s2*.195,.205,.075,.315,.42,3.4,0xf0c05a,28)
      for(let j=0;j<9;j++)put(x,.19,.5,.46,.62+j*.39,.085,0xf1c15b,28)
      for(const j of [0,2,4,6,8])b.blob(...p(x,.435),.62+j*.39+.13,.08,.08,.05,j===4?goldBright:0xe9b34c,j===4?56:32,5,p.a)
      put(x,.19,.6,.54,3.82,.15,0xe8b44c,28)
      put(x,.22,.7,.6,3.97,.14,0xf2c35c,32)
      put(x,.22,.8,.66,4.11,.13,0xd9a548,56)
    }
    put(0,.26,3.25,.4,4.15,.24,0xd9a548,32)
    put(0,.3,3.46,.48,4.38,.085,0xf3c55c,28)
    // gold-framed blind niches and small gilt garudas on the red piers
    for(const a of signs){
      const x=a*2.04,yb=1.82,ys=2.98,ya=3.36,hn=.3,z=.05
      b.vert(p(x-hn,z),yb,0xdca94a,32,0,0);b.vert(p(x+hn,z),yb,0xdca94a,32,.6,0);b.vert(p(x+hn,z),ys,0xdca94a,32,.6,.9)
      b.vert(p(x-hn,z),yb,0xdca94a,32,0,0);b.vert(p(x+hn,z),ys,0xdca94a,32,.6,.9);b.vert(p(x-hn,z),ys,0xdca94a,32,0,.9)
      for(const [tx,ty,u,v] of [[x-hn,ys,0,.9],[x,ya+.08,.3,1.32],[x,ys,.3,.9],
        [x+hn,ys,.6,.9],[x,ys,.3,.9],[x,ya+.08,.3,1.32]])
        b.vert(p(tx,z),ty,0xdca94a,32,u,v)
      put(x-hn-.035,.075,.07,.1,yb,ys-yb+.1,0xf3c55c,28)
      put(x+hn+.035,.075,.07,.1,yb,ys-yb+.1,0xf3c55c,28)
      b.beam(p(x-hn-.05,.08),p(x,.08),ys+.08,ya+.12,.09,0xf3c55c,28)
      b.beam(p(x+hn+.05,.08),p(x,.08),ys+.08,ya+.12,.09,0xf3c55c,28)
      put(x,.09,2*hn+.22,.2,yb-.1,.09,0xe8b44c,28)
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
        0xecb750,32,Math.hypot(ox(a1)-ox(a0),oy(a1)-oy(a0))/1.1,.6)
      b.beam(p(ox(a0),zt+.03),p(ox(a1),zt+.03),oy(a0)+.09,oy(a1)+.09,.15,0xf5c862,56)
      b.beam(p(ix(a0),zt+.04),p(ix(a1),zt+.04),iy(a0)+.06,iy(a1)+.06,.11,0xdfa745,28)
      const m0=(i+.5)*Math.PI/N,xm=(ox(m0)+ix(m0))/2,ym=(oy(m0)+iy(m0))/2
      b.blob(...p(xm,zt+.1),ym,.11,.13,.065,i%2?goldBright:0xe8b44c,32,5,p.a)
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
    statue(b,'garuda',p(0,zt+.08),4.26,p.a,.69,gold,32,1)
    for(const a of signs)statue(b,'buddha',p(a*.74,zt+.03),4.78,p.a,.23,gold,32,2)
    // gilded swept roof, corner finials and three pinnacles
    gildedRoof(b,near,s,0,-.65,5.96,2.34,6.81,.95,.16,{id:32,col:0xe8ad46,panels:6,rows:2,ribs:2})
    for(const a of signs)for(const k of signs)
      b.lathe(...p(a*2.78,-.65+k*1.02),[[.14,6.94],[.18,7.02],[.08,7.18],[.12,7.32],[0,7.5]],goldBright,56,5)
    pinnacle(b,near,s,7.75,.7,0,-.65)
    for(const a of signs)pinnacle(b,near,s,7.73,.36,a*1.16,-.65)
    // deeply moulded gilded cornice under the roof
    put(0,.08,5.72,.34,6.56,.2,0xd9a548,32)
    put(0,.2,5.94,.42,6.73,.11,0xf0c05a,28)
    for(let i=-5;i<=5;i++)put(i*.5,.26,.2,.3,6.42,.13,0xe8b34c,28)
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
  column(b,near,s,0,13.8,7.6,true)
  for(const a of signs)masonry(6.4+a*1.57,12.1,.62,.67,.07,4.89,stone,53)
  roof(6.4,12.1,4.65,1.66,4.96,.62,.09,0,58,tile)
  b.lathe(...p(6.4,12.1),[[0,1.2],[.98,1.21],[.97,1.39],[.72,1.64],[.59,2.77],[.46,3.02],[.16,3.17],[.1,4.98]],0xbc8a53,56,near?24:8)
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
export const palace=place('Bhaktapur Durbar Square','भक्तपुर दरबार क्षेत्र',p(-18,3),91,[1159393576],[s,entry],[[...p(0,8),'Golden Gate'],[...p(18,4),'55-Window Palace'],[...p(-25,6),'Lion Gate']],draw)
