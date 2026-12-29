import {courtLife} from './court-life.js'
import {inscription} from './pashupatinath-signs.js'
import {statue,withStatues} from '../statues.js'
import {torana,bell,festoon} from './pashupatinath-craft.js'

// Guheshowari Mata, way 112664308. Local -Z faces Guheswori Bridge.
const A=.614
function frame(u,v,a=0){
  const x=4369.1+u*Math.cos(A)-v*Math.sin(A),z=-577.69+v*Math.cos(A)+u*Math.sin(A)
  const c=Math.cos(A+a),s=Math.sin(A+a)
  return (i,j)=>[x+i*c-j*s,z+i*s+j*c]
}
const P=frame(0,0),solids=[],trees=[]
function ring(f,w,d){return [f(-w,-d),f(w,-d),f(w,d),f(-w,d)]}
function block(x,z,w,d,a=0){solids.push(ring(frame(x,z,a),w/2,d/2))}
const court=.62,brass=0xc6893f,gold=0xefbd59,stone=0xaaa39c,ivory=0xeae2cf,red=0xb23126
// Long wings split at the corners of the L-shaped buildings. The north
// wing straddles the entrance, with a through passage below its gallery.
const wings=[
  [-14.16,-19.45,26.6,7.45,-.235,3,1],[-20.3,-6,13.5,10.8,1.438,2,1],
  [-16.8,10.9,16.2,8.9,1.433,2,0],[-2.6,17.15,18.6,7.4,.03,2,0],
  [12.1,5.1,12,8.45,1.59,1,2],[19.54,8.42,17,4.05,1.56,1,0],[12.6,14.94,9.78,4.07,-.01,1,0],
  [17.46,-12.5,21.1,8.83,1.609,2,0],[7.4,-22.98,10.4,7.76,-.049,3,1]
]
for(const [x,z,w,d,a] of wings.slice(0,-1))block(x,z,w,d,a)
block(9.55,-23,6.07,7.83,-.049)
block(0,0,9.5,10.4)
for(const x of [2.44,6.41])for(const z of [-26.36,-19.46])block(x,z,.39,.39)
for(const x of [-5.7,5.7])block(x,4.8,.1,.1)
for(const z of [-5.5,5.5])block(0,z,6.1,.09)
for(const s of [-1,1])block(4.4+s*2.24,-34.76,1.72,1.1)
for(const x of [-2.8,0,2.8])block(x,-9,1,1)
for(const [x,z,kind,s,y] of [[-17,-29,'pipal',1.12,0],[18,-31,'camphor',.94,0],[-10.9,9.1,'pipal',.86,court],[-10,-11,'camphor',.89,court],[25,8,'pipal',1.03,0],[3,25,'silkoak',1.1,0]]){
  trees.push([...P(x,z),kind,s,y]);block(x,z,.58,.58)
}
function floor(x,z){
  const v=(z+577.69)*Math.cos(A)-(x-4369.1)*Math.sin(A),u=(x-4369.1)*Math.cos(A)+(z+577.69)*Math.sin(A)
  if(u>=-14&&u<=15&&v>=-19.15&&v<=14)return court
  if(u>=-3&&u<=7&&v>=-35.6&&v< -19.15)return court
  if(u>=1&&u<=7&&v>=-36.96&&v< -35.6)return court/4*Math.ceil((v+36.96)/.34)
  if(u>=-15.36&&u< -14&&v>=.1&&v<=2.1)return court/4*Math.ceil((u+15.36)/.34)
  return null
}
function* draw(b,near){
  const box=(x,z,w,d,y,h,c,id=50,k=1,a=0)=>b.box(...P(x,z),w,d,y,h,c,A+a,id,id,k)
  function paving(x,z,w,d,y){
    const r=ring(frame(x,z),w/2,d/2)
    b.flat(r,y,0xe0d8c9,54,undefined,2)
    for(let i=0;i<4;i++)b.wall(r[i],r[(i+1)%4],0,y,stone,53,(i%2?d:w)/2,.35)
  }
  paving(.5,-2.575,29,33.15,court)
  paving(2,-27.375,10,16.45,court)
  for(let i=0;i<4;i++){
    paving(4,-36.79+i*.34,6,.34,(i+1)*court/4)
    paving(-15.19+i*.34,1.1,.34,2,(i+1)*court/4)
  }
  b.flat(ring(frame(0,-31),26,6.65),.085,0xdac8b0,36,undefined,2)
  for(const [x,z,w,d,a,n,style] of wings){
    const passage=z===-22.98
    const f=frame(x,z,a),h=3.04*n+court,base=ring(f,w/2,d/2),e=ring(f,w/2+.88,d/2+.92),top=ring(f,(w-d)/2,.08)
    for(let i=0;i<4;i++){
      const j=(i+1)%4,l=i%2?d:w,m=Math.round(l/2.7),p=base[i],q=base[j]
      const along=(t,o=0)=>[p[0]+(q[0]-p[0])*t+(q[1]-p[1])*o/l,p[1]+(q[1]-p[1])*t-(q[0]-p[0])*o/l]
      if(!passage)b.wall(p,q,0,court+3.04,style===2?0xb66c66:ivory,style===2?37:31,m,1)
      if(n>1)b.wall(p,q,court+3.04,h,style===1?0xffebd1:0xc88e79,style===1?2:0,m,n-1)
      b.wall(e[i],e[j],h,h+2,style===1?0xc25246:0xb84b3e,57,l/2,d/4,top[i],top[j])
      if(!near)continue
      b.wall(e[i],e[j],h-.28,h,0xcc9278,27,l/.52)
      b.beam(e[i],top[i],h+.07,h+2.07,.16,red,57)
      for(let k=0;k<m;k++){
        const pt=along(k/m)
        if(!passage){
          b.box(...pt,.32,.32,0,3.67,style?ivory:0xc69572,A+a,style?51:27)
          b.box(...pt,.43,.43,0,1,stone,A+a,53,54)
          b.box(...pt,.52,.52,3.22,.44,0xb98f72,A+a,27,28,1.32)
        }
        if(!passage&&style===2){
          b.wall(along(k/m,.035),along((k+1)/m,.035),0,1,0x76675a,53,1,.5)
          b.wall(along(k/m+.036,.035),along(k/m+.06,.035),1,3.63,0xac665c,34)
        }
        b.beam(along(k/m),along(k/m,.82),h-1.12,h-.1,.15,0xaa8065,27)
      }
      for(let k=1;k<n;k++)b.beam(p,q,court+3.04*k+.15,court+3.04*k+.15,.38,0xdfab7b,28)
    }
    if(near){
      b.flat(e,h-.28,0x986948,30)
      b.beam(top[0],top[1],h+2.18,h+2.18,.3,red,57)
    }
    if(x===-2.6||x===17.46)yield
  }
  // The upper gallery projects over the passage.
  b.flat(ring(frame(7.4,-22.98,-.049),5.2,3.88),3.66,0xbd8c72,30)
  for(const x of [2.44,6.41])for(const z of [-26.36,-19.46])
    box(x,z,.39,.39,court,3.05,0xb7907d,27)
  box(9.55,-23,6.08,7.84,0,3.69,0xae6251,37,1,-.049)
  // Outer saffron and white portal. Align the opening to the mapped steps.
  for(const s of [-1,1]){
    const x=4.4+s*2.24
    box(x,-34.76,1.72,1.1,court,5.26,ivory,51)
    box(x,-34.76,1.87,1.24,court,.47,stone,53)
    box(x,-34.76,1.87,1.24,5.58,.32,gold,28)
    const w=s<0?20:13
    box(x+s*(w/2+.87),-34.76,w,.4,0,3.54,0xac4939,37)
    if(near)for(const z of [-35,-34.53]){
      const f=t=>P(x+s*(t+.87),z)
      b.wall(f(0),f(w),0,3.54,0x984435,37,w/2,1.72)
      b.wall(f(0),f(w),0,.45,0x807067,53,w/2,.24)
      for(let t=.3;t<w;t+=3.73){
        b.wall(f(t),f(t+.32),.47,3.54,0xaf5746,34)
        b.wall(f(t+.36),f(t+.5),1.13,3.54,0x9e433a,34)
      }
    }
    box(x+s*(w/2+.87),-34.76,w,.67,3.54,.18,ivory,51)
    if(!near)continue
    b.wall(P(x-.49,-35.34),P(x+.49,-35.34),1.2,3.61,ivory,31)
    b.wall(P(x-.48,-35.34),P(x+.48,-35.34),3.85,5.47,ivory,32)
    bell(b,P(x,-35.61),2,.27)
    box(x,-35.63,.04,.04,2.41,1.08,brass,56)
  }
  box(4.4,-34.76,6.28,1.18,4.2,1.68,0xd0a25d,28)
  box(4.4,-34.76,7.38,2.38,5.9,1.37,0xca6246,58,.41)
  if(near){
    torana(b,(x,z)=>P(4.4+x,-35.4-z),4.23,1.73,1.26)
    box(4.4,-35.61,.1,.1,5.28,.13,brass,56)
    box(4.4,-35.67,3.57,.16,5.27,.77,0x782d21,50)
    inscription(b,x=>P(4.4-x,-35.79),'श्री गुह्येश्वरी',5.65,2.26)
    statue(b,'mask',P(4.4,-35.59),4.23,A+Math.PI,.49,gold,56,1)
    for(const x of [2.16,6.64]){
      b.wall(P(x-.68,-35.345),P(x+.68,-35.345),3.71,5.53,0x447d87,50)
      statue(b,'singha',P(x,-35.51),3.83,A+Math.PI,.65,0xdaa243,56,2)
      festoon(b,t=>P(x-.61+t,-35.45),5.54,1.22,.21)
    }
    for(let i=-2;i<=2;i++)b.lathe(...P(4.4+i*.62,-34.76),[[.2,7.27],[.14,7.37],[.17,7.49],[.08,7.62],[0,i?7.97:8.33]],gold,56,24)
    festoon(b,t=>P(3.03+t,-35.44),4.16,2.74,.39)
  }
  yield
  // Hammered metal rosettes and a low row of oil bowls.
  if(near)for(const side of [-1,1]){
    for(let j=-8;j<=8;j++){
      const p=P(j*.393,side*5.5)
      b.drum(...p,court+.86,.059,.073,brass,56,.097,12)
      b.drum(...p,court+.933,.034,.097,0xffbe64,89.1,0,6)
    }
    for(let j=0;j<8;j++){
      const x=side*(4.5+.16*(j%2)+.08*Math.sin(j>>1)),z=-6.28-.46*(j>>1)
      b.box(...P(x,z),.105,.28,court,.047,[0x794936,0x9c6c41,0x52443b,0x4b4a46][j>>1],A+.25*Math.sin(j>>1),30,30,.84)
      b.box(...P(x,z),.11,.065,court+.047,.034,stone,A+.25*Math.sin(j>>1),49)
    }
  }
  yield
  // Four engraved walls, gilding on the rear. Silver repousse panels
  // carry miniature urns and are separated by narrow raised brass beading.
  box(0,0,8.54,9.24,court,.44,0x86776d,53)
  box(0,0,8.19,8.9,1.06,.37,brass,32)
  box(0,0,8.43,9.14,1.43,.12,stone,54)
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,f=frame(0,0,a),w=i%2?4.23:3.84,d=i%2?3.84:4.23
    const metal=i===0?gold:0x928475
    b.wall(f(-w,d),f(w,d),1.55,3.95,metal,56,7,2)
    if(!near)continue
    for(let j=-2;j<=2;j++){
      const x=j*w*.4,r=w*.193
      b.wall(f(x-r,d+.04),f(x+r,d+.04),1.64,3.91,j?metal:0xa79583,j?56:29,1,1.7)
      for(const s of [-1,1]){
        b.box(...f(x+s*r,d+.09),.105,.15,1.55,2.4,brass,A+a,32)
        b.beam(f(x+s*r,d+.13),f(x+s*(r-.43),d+.13),3.39,3.82,.11,metal,56)
      }
      if(j){
        b.lathe(...f(x,d+.09),[[.21,1.83],[.1,1.99],[.21,2.14],[.23,2.26],[.13,2.41],[.18,2.47],[0,2.69]],metal,56,24)
        b.box(...f(x,d+.26),.08,.05,2.22,.13,red,A+a,50)
      }
    }
    torana(b,(x,t)=>f(x,d+1.21+t),3.55,1.03,.86)
    statue(b,'mask',f(0,d+1.25),3.54,A+a,.34,brass,56,2)
    for(const h of [1.72,3.39])b.wall(f(-w,d+.17),f(w,d+.17),h,h+.16,0xd8995a,28,w*2)
    for(let k=-2;k<=2;k++){
      const x=k*w*.4
      for(const s of [-1,1]){
        b.wall(f(x+s*.55,d+.152),f(x+s*.73,d+.152),1.63,3.76,k%2?0xedc383:ivory,27,1,5)
        b.beam(f(x+s*.58,d+.14),f(x,d+.14),2.92,3.38,.089,0x7e503c,28)
      }
      if(!k)continue
      for(let j=0;j<12;j++){
        const t=j*Math.PI/6
        const p=(r,a)=>[f(x+r*Math.cos(a),d+.19),2.91+r*Math.sin(a)]
        b.quad([p(.04,t),p(.126,t-.28),p(.229,t),p(.126,t+.28)],i?(j%2?0xafa08e:0x817366):(j%2?brass:gold),i?56:32)
      }
      b.wall(f(x-.48,d+.06),f(x+.48,d+.06),1.89,3.33,i===0?0xdeaa69:0x73695c,i===0?32:56,3,4)
      // Repeated repoussé lozenges. Opposing facets catch different
      // reflections, with a narrow dark seam sunk below the raised face.
      if(i)for(let j=0;j<6;j++)for(let m=-1;m<=1;m++){
        const a=x+m*.313,h=2.01+j*.231
        const point=(dx,dy,z)=>[f(a+dx,d+z),h+dy]
        for(const sign of [-1,1])b.quad([point(0,-.11,.08),point(.147*sign,0,.08),point(0,.11,.08),point(0,0,.117)],
          sign===1?0x9c8d7d:0x756960,56,.21,.21)
      }
      b.drum(...f(x,d+.17),2.13,.13,.19,i?0xac9986:brass,i?56:32,.19,9)
    }
    b.wall(f(-w-.25,d+.4),f(w+.25,d+.4),1.45,1.62,0xca3937,50,3,1)
    for(let j=-2;j<=2;j++){
      const x=w*j*.45
      b.box(...f(x,d+.63),.6,.58,court,.26,stone,A+a,53,54,.87)
      statue(b,j%2?'singhini':'singha',f(x,d+.63),court+.26,A+a,.37,0xb6a38b,53,2)
    }
    yield
  }
  // Three very shallow stepped canopies, red velvet swags and gold fringe.
  for(let j=0;j<3;j++){
    const w=4.98-j*.47,d=w+.39,y=3.89+j*.77
    box(0,0,(w-.72)*2,(d-.72)*2,y+.13,.66,0x98643f,28)
    if(near)b.flat(ring(P,w,d),y-.13,0xa86945,30)
    for(let i=0;i<4;i++){
      const f=frame(0,0,i*Math.PI/2),r=i%2?d:w,l=i%2?w:d
      b.wall(f(-r,l),f(r,l),y,y+.47,gold,56,2*r,1,f(.74-r,l-.74),f(r-.74,l-.74))
      if(!near)continue
      b.wall(f(-r,l),f(r,l),y-.27,y,0xf2ba94,28,r*2)
      for(let k=0;k<20;k++){
        const t=k/10-1
        b.beam(f(r*t,l),f((r-.74)*t,l-.74),y+.054,y+.509,.057,k%3?brass:gold,56)
        b.wall(f(r*t,l+.018),f(r*t+.21,l+.018),y-.36,y-.13,k%2?0xbd2923:0xda6832,50)
      }
      b.beam(f(-r,l),f(-r-.18,l+.18),y+.1,y+.37,.094,gold,56)
      if(j===1)for(let s=0;s<3;s++)festoon(b,t=>f(t+r*(2*s/3-1),l+.24),y+.08,2*r/3,.29,0xd5231f,.19)
    }
    yield
  }
  b.flat(ring(P,3.32,3.71),5.91,brass,56)
  if(near){
    b.lathe(...P(0,0),[[.27,9.56],[.48,9.72],[.32,9.84],[.39,10.04],[.24,10.32],[.09,10.49],[0,10.79]],gold,56,24)
    for(const side of [-1,1])for(const angle of [0,Math.PI/2]){
      const f=frame(0,0,angle)
      b.beam(f(.33*side,0),f(.8*side,0),9.76,10.18,.118,brass,56)
      b.lathe(...f(.8*side,0),[[.064,10.09],[.134,10.33],[.106,10.48],[0,10.59]],gold,56,24)
    }
  }
  // Four arched naga ribs curve above the open roof toward the trident.
  for(let i=0;i<4;i++){
    const f=frame(0,0,i*Math.PI/2)
    const curve=t=>[f(-3.43*(1-t),3.75*(1-t)),5.88+3.78*(1-(1-t)**3)+.27*Math.sin(t*3*Math.PI)]
    for(let j=0;j<16;j++){
      const [p,h]=curve(j/16),[q,k]=curve((j+1)/16)
      b.beam(p,q,h,k,.106,gold,56)
    }
    if(near){
      for(const s of [-1,1]){
        b.beam(f(s*1.81,1.81),f(0,0),9.38,9.66,.082,brass,56)
        b.beam(f(s*1.81,1.81),f(-s*1.81,1.81),6.06,8.55,.04,0x645348,56)
      }
      b.beam(f(-1.81,1.81),f(1.81,1.81),9.41,9.41,.082,brass,56)
      b.lathe(...f(-3.23,3.58),[[.24,5.72],[.14,6.09],[.25,6.22],[.14,6.42],[0,6.83]],gold,56,24)
      for(let j=0;j<9;j++)b.wall(f(-1.8+j*.4,1.79),f(-1.59+j*.4,1.79),8.12,8.5,j%2?gold:brass,32)
      b.beam(f(-1.81,1.81),f(1.81,1.81),8.56,8.56,.09,brass,56)
      b.box(...f(1.81,1.81),.08,.08,5.91,3.48,0x675b47,A,56)
    }
  }
  if(!near)for(let i=-1;i<=1;i++){
    b.beam(P(0,0),P(.51*i,.02),9.44,9.82,.107,gold,56)
    b.drum(...P(.51*i,0),9.78,.115,i?.53:.84,gold,56,.01,12)
  }
  yield
  for(let i=-1;i<=1;i++){
    const p=P(i*2.8,-9),h=i===-1?5.8:i?4.95:5.39
    const granite=i<0?0xabaca7:0xf1eadd
    b.box(...p,1,1,court,.24,i?0xb3583d:stone,A,53)
    b.drum(...p,.86,.236,h-1.4,granite,54,.161,near?24:6)
    if(near){
      b.drum(...p,.87,.39,.22,granite,54,.29,24)
      for(const z of [1.1,2.41,h-1.18])b.drum(...p,z,.264,.082,brass,56,.256,24)
      for(let k=0;k<10;k++){
        const t=k*Math.PI/5,r=k=>[p[0]+k*Math.cos(t),p[1]+k*Math.sin(t)]
        b.beam(r(.216),r(.171),2.5,h-.9,.049,i<0?0x817b76:0xb6aa99,53)
      }
      b.lathe(...p,[[.19,h-.88],[.29,h-.79],[.22,h-.66],[.37,h-.54],[.48,h-.22],[.37,h],[0,h]],i<0?0x867f77:brass,i<0?53:32,24)
      statue(b,i===-1?'singha':i?'nandi':'singhini',p,h,A+Math.PI,i===1?.47:.54,i<0?0x726e65:gold,i<0?53:56,1)
    }
  }
  yield
  if(near){
    for(const x of [-3,-1.5,0,1.5,3])for(const side of [-1,1]){
      const z=side*5.5
      b.drum(...P(x,z),court,.044,.86,0x7a6d61,56,.04)
      if(x!==3)for(const h of [.35,.86])b.beam(P(x,z),P(x+1.5,z),court+h,court+h,.042,0xc6c2b1,56)
    }
    for(let j=0;j<62;j++){
      const x=10*Math.sin(17*j),z=11*Math.sin(j*23)
      if(Math.abs(x)<5&&Math.abs(z)<5)continue
      b.flat(ring(frame(x,z,j),.22,.34),court+.024,0xb9a795,54,undefined,2)
    }
  }
  if(near)for(const x of [-5.7,5.7]){
    b.drum(...P(x,4.8),court,.051,6.9,brass,56,.032)
    for(const h of [6.41,7.09]){
      const flag=(j,y)=>[P(x+j*.16,4.8+.1*Math.sin(j*1.35)),y+.09*Math.sin(j+.6)+j*.029]
      for(let k=0;k<6;k++)b.quad([flag(k,h-.41),flag(k+1,h-.41),flag(k+1,h),flag(k,h)],k%2?gold:brass,56)
    }
  }
}
for(const s of [-1,1]){
  const w=s<0?20:13
  block(4.4+s*(3.11+w/2),-34.76,w,.4)
}
export const guhyeshwari={
  name:'Guhyeshwari Temple',ne:'गुह्येश्वरी मन्दिर',at:P(0,0),radius:49,
  ids:[112664308,341994425,913200310,913200311,913200312,913200313,913200314,913200315],
  trees,solids,floor,stops:[[...P(4.2,-37.72),'Bagmati entrance']],draw:withStatues(draw,44500)
}
// Daily life in the court. See court-life.js for the fields.
courtLife(guhyeshwari,[4369.1,-577.69,.614],[
  ['stall',-4.25,-35.75,3.142,'flower',0,'umbrella'],['stall',-6.75,-35.75,3.142,'puja',2,'sheet'],['stall',-9.4,-35.75,3.142,'cloth',1,'umbrella'],['stall',11.2,-35.75,3.142,'powder',3,'sheet'],
  ['chaitya',-14.2,-36.5,3.142,1.25,1],['litter',4,-37.9,0,9,2,34],['shoes',-1.7,-29.4,-1.571],['shoes',9.6,-30.6,1.571],['lamps',-7.6,-8.6,3.142,2.2],['lamps',7.4,-8.6,3.142,2.2],['bowl',-1.3,-12.2,0],['bowl',1.3,-12.2,0],
  ['row',0,-11.1,0,13,2],['bench',-1.8,-32.6,-1.571],['litter',0,-13.6,0,9,3,40],['plant',12.4,-14.8,0,3,1.2],['banner',-5.9,-13.2,0,6.4,0xc9402c],['banner',8.6,-13.2,0,6.4,0xe9ac2c]
],[
  [-4.2,-37,0,'offer'],[-9.2,-37,0,'photo'],[11.4,-37,0,'offer'],[-7.4,-9.9,0,'offer'],[2.9,-12.9,0,'offer'],[-2.7,-13.1,0,'listen'],[7.6,-32.9,-1.571,'offer']
])
