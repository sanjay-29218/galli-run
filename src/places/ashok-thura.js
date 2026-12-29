// Patan's cardinal thuras share a wheel gallery and four recessed shrines.
// r is the radius inside the mapped walking circuit, h the full height.
import {prayerWheel} from '../life-wheels.js'
import {withStatues} from '../statues.js'
import {statue,lean,rafter,some} from './lean.js'
import {court,signs,torana} from './bhaktapur-craft.js'
import {flags} from './charumati.js'
const pi=Math.PI,tau=2*pi,white=0xf2eee2,grey=0xc2b9ae,red=0xb2543d,bronze=0x976836,gold=0xe6b34d,black=0x363039
export function thura(direction,ne,x,z,r,h,angle,id,arrival){
  const site=court(x,z,angle),{p,frame,block,solids}=site
  const west=direction==='Western',north=direction==='Northern',south=direction==='Southern',east=direction==='Eastern'
  const pt=(d,a)=>p(d*Math.cos(a),d*Math.sin(a))
  const circuit=r+(north?4.2:south?4.65:east?1.26:3.07)
  const mast=r+(north?3.37:south?3.75:.04),trees=[]
  solids.push(Array.from({length:72},(_,i)=>pt(r,i*tau/72)))
  for(let i=0;i<4;i++){
    const f=frame(0,0,i*pi/2)
    solids.push([f(-1.34,r-.64),f(1.34,r-.64),f(1.34,r+.52),f(-1.34,r+.52)])
    if(north||south){
      for(const a of [.32,.5,.68])block(mast*Math.cos((i+a)*pi/2),mast*Math.sin((i+a)*pi/2),.1,.1)
      for(const s of signs)trees.push([...f(s*2.13,r+.64),'marigold',.9,.088])
    }
  }
  function* draw(b,near){
    const {box}=site.tools(b,near),n=near?some(96,.75,.55):28
    const ring=(u,v,y,c,id)=>{for(let i=0;i<n;i++)
      b.flat([pt(u,i*tau/n),pt(v,i*tau/n),pt(v,(i+1)*tau/n),pt(u,(i+1)*tau/n)],y,c,id,undefined,2)}
    ring(r-.2,circuit,.088,grey,54)
    b.lathe(x,z,[[r-.06,.018],[r-.06,.45],[r-.31,.52],[r-.31,1.66],[r-.12,1.76],[r-.18,1.89]],north||east?white:south?0xa08a78:0xc25a48,north||east?51:59,n,1.85)
    b.lathe(x,z,[[r,.42],[r,.65],[r-.4,.66]],grey,54,n)
    b.lathe(x,z,[[r-.28,1.59],[r+.02,1.71],[r+.02,1.8],[r-.19,1.85]],north?white:east?0x4f88a0:south?0x4aa0d6:0xd9a02a,north?51:south?57:56,n)
    if(east){
      b.lathe(x,z,[[r+.03,1.6],[r+.19,1.62],[r+.19,1.71],[r-.12,1.85]],0x568a9d,57,n)
      b.lathe(x,z,[[r+.02,.34],[r+.02,.44]],red,50,n)
    }
    if(near)yield
    const top=north?h-7.8:south?h-2.3:east?h-4:h-4.8
    const mound=Array.from({length:14},(_,i)=>{
      const t=i/13
      return [(r-.16)*(1-t**1.23),1.83+(top-1.83)*(1-(1-t)**(south?1.10:1.44))]
    })
    b.lathe(x,z,mound,north?white:south?0xdce7af:east?0xdad3ae:0xc9bc8e,north?51:45,n,2.42)
    if(near&&south)for(const [a0,turn] of [[.28,.22],[1.62,-.12],[3.3,.2],[4.9,-.18]])for(let i=2;i<13;i++){
      // Paths worn by the men who climb up to hang the flags.
      const w=.13+.05*Math.sin(i*2),at=(j,s)=>{const [d,y]=mound[j],t=a0+turn*Math.sin(j*.37);return [pt(d,t+s*w/Math.max(d,1.4)),y+.035]}
      b.quad([at(i-1,-1),at(i-1,1),at(i,1),at(i,-1)],i%3?0x7d8a4c:0x8c7a50,45,.3,1)
    }
    yield
    // The shoulders of the central chaitya emerge through the turf.
    const w=north?3.12:south?1.62:2.41,base=top-.26,Y=north?top+2:south?top+.28:top+1.05
    box(p,0,0,w+.47,w+.47,base-.24,.33,white,51,51,.91)
    box(p,0,0,w,w,base,Y-base,white,51)
    box(p,0,0,w+.27,w+.27,Y,.16,north?0x508e82:bronze,56)
    const neck=h-(south?1.45:east?.93:1.83)
    if(east){
      // Teta Thura has a miniature white dome and a second painted
      // harmika on its square base, below a short gilded spire.
      b.lathe(x,z,[[1.08,Y+.14],[1.02,Y+.38],[.85,Y+.62],[.58,Y+.79],[.36,Y+.82]],white,51,near?32:12)
      box(p,0,0,.87,.87,Y+.76,.53,white,51)
      box(p,0,0,1.03,1.03,Y+1.29,.088,0x487769,56)
      if(near)for(let i=0;i<4;i++){
        const f=frame(0,0,i*pi/2)
        for(const s of signs){
          b.blob(...f(.176*s,.45),Y+1.04,.117,.046,.022,black,50,10,f.a)
          b.blob(...f(.176*s,.48),Y+1.04,.057,.025,.021,white,50,8,f.a)
          b.beam(f(.05*s,.451),f(.31*s,.451),Y+1.11,Y+1.16,.035,black,50)
        }
      }
      b.lathe(x,z,[[.423,Y+1.37],[.385,Y+1.46],[.275,neck],[.354,neck+.047]],gold,56,near?28:10)
    }else{
      for(let i=0;i<13;i++){
        const W=w+.26-i*w*.066,H=(neck-Y-.16)/13
        box(p,0,0,W,W,Y+.16+i*H,H+.006,north||east?white:grey,51,51,1-w*.066/W)
        if(near)box(p,0,0,W+.047,W+.047,Y+.16+i*H,.027,north?grey:gold,north?51:56)
      }
    }
    b.lathe(x,z,[[.47,neck],[.72,neck+.13],[.63,neck+.35],[.44,neck+.49],[.21,neck+.55],[.35,neck+(east?.61:.77)],[.24,neck+(east?.67:.93)],[.07,h-(east?.2:.47)],[.13,h-(east?.12:.26)],[0,h]],gold,56,near?32:12,1)
    if(near){
      b.lathe(x,z,[[.728,neck+.13],[.695,neck+.28]],bronze,32,32,.38)
      for(let i=0;i<20;i++){
        const t=tau*i/20,q=pt(.669,t)
        b.drum(...q,neck+.08,.033,.25,i%3===0?red:gold,56,.044,8)
      }
      for(let i=0;i<4&&north;i++){
        yield
        const f=frame(0,0,i*pi/2)
        for(const s of signs){
          for(let j=0;j<20;j++){
            const P=(k,t)=>{
              const u=k/20,v=Math.sin(pi*u)
              return [f(s*(.17+1.17*u),w/2+.055),top+.83+.12*u+t*v]
            }
            for(const [lo,hi,c] of [[-.165,.177,black],[-.116,.127,white],[.28,.359,black]])
              b.quad([P(j,lo),P(j+1,lo),P(j+1,hi),P(j,hi)],c,50)
          }
          b.blob(...f(s*.626,w/2+.086),top+.88,.121,.142,.038,black,50,12,p.a)
        }
        for(let j=0;j<32;j++){
          const spiral=k=>[f((.042+.005*k)*Math.cos(k*.285),w/2+.06),top+.62+(.042+.005*k)*Math.sin(k*.285)-.01*k]
          if(j%2)continue
          const [l,A]=spiral(j),[q,B]=spiral(j+2)
          b.beam(l,q,A,B,.032,black,50)
        }
      }
    }
    if(near&&north){
      for(let i=0;i<4;i++){
        const f=frame(0,0,i*pi/2)
        b.blob(...f(0,w/2+.087),top+1.29,.071,.075,.031,red,50,12,f.a)
        for(const s of signs){
          const pupil=f(s*.626,w/2+.112)
          b.blob(...pupil,top+.89,.081,.087,.046,0x264567,50,12,f.a)
          b.blob(...f(s*.626-.032,w/2+.155),top+.927,.024,.021,.016,white,50,9,f.a)
        }
      }
    }
    yield
    for(let i=0;i<4;i++){
      const f=frame(0,0,i*pi/2)
      box(f,0,r-.26,2.72,1.56,.07,2.23,white,51)
      box(f,0,r-.26,2.97,1.87,2.3,.21,grey,54)
      box(f,0,r-.26,2.81,1.68,2.51,.78,white,51,51,.31)
      if(near&&south){
        for(const s of signs){
          box(f,s*1.04,r+.574,.44,.13,1.43,.32,gold,32,32,.27)
          box(f,s*1.04,r+.579,.41,.13,.58,.12,gold,28)
        }
      }
      b.lathe(...f(0,r-.26),[[.34,3.28],[.3,3.45],[.14,3.53],[0,3.88]],gold,56,near?24:8)
      if(!near)continue
      box(f,0,r+.54,1.18,.11,.37,1.46,black,31)
      for(const s of signs)box(f,s*.66,r+.54,.15,.2,.32,1.56,bronze,27)
      box(f,0,r+.55,2.15,.51,.28,.17,grey,54)
      // A stepped sill for the lamps and pierced side screens.
      box(f,0,r+.58,2.64,.16,.09,.19,grey,53)
      for(const s of signs){
        box(f,s*1.03,r+.53,.4,.06,.63,.79,0xd9982a,29)
        for(let j=0;j<3;j+=2){
          const l=f(s*(.46+.22*j),r+.712)
          b.lathe(...l,[[.071,.451],[.042,.501],[.109,.565],[.091,.602],[0,.574]],bronze,56,24)
          if(j!==1)b.drum(...l,.58,.029,.087,0xffcc77,89,0,8)
        }
        box(f,s*.68,r+.636,.14,.083,.53,1.11,gold,32)
      }
      box(f,0,r+.571,2.77,.124,2.24,.085,north?white:gold,north?51:28)
      if(east){
        for(const y of [1.21,2.18])box(f,0,r+.55,2.83,.097,y,.075,gold,56)
      }else torana(b,f,0,1.82,r+.64,1.39,{gilt:true,steps:10})
      statue(b,'buddha',f(0,r+.661),.44,f.a,.587,i%2?0xc28b52:gold,56,1)
      yield
      // Ring mouldings under the gallery and thin brass axle rails.
      const count=some(south?44:26,.75,.55),skip=1.61/r
      for(let k=0;k<count;k++){
        const t=i*pi/2+skip+(k+.5)*(pi/2-2*skip)/count
        const span=(pi/2-2*skip)/count
        for(const y of [.775,1.462])b.beam(pt(r-.09,t-.5*span),pt(r-.09,t+.5*span),y,y,.063,bronze,56)
        prayerWheel(b,pt(r-.092,t),.84,.164,.554)
        if(k%5===0)b.drum(...pt(r,t-.5*(pi/2-2*skip)/count),.65,.045,1.03,south||west?0xe2ad22:bronze,56,.045,8)
        if(k%10===9)yield
      }
      for(const a of [.32,.5,.68]){
        const q=pt(mast,(i+a)*pi/2)
        b.drum(...q,.072,.047,3.94,bronze,56,.038,8)
        b.drum(...q,4,.084,.18,gold,56,.01,8)
        flags(b,p(0,0),q,neck+.35,4.1,some(Math.round(mast*2.14),.75,.55))
      }
      yield
    }
  }
  return {name:direction+' Ashok Stupa',ne,at:[x,z],radius:Math.ceil(circuit+3),ids:id?[id]:[],solids,trees,
    floor(X,Z){const d=Math.hypot(X-x,Z-z);return d>=r-.2&&d<=circuit ? .088 : null},
    stops:[[...p(...arrival),'Wheel gallery']],draw:withStatues(lean(draw),44000)}
}
