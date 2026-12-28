// The dark shikhara on the other side of path 1159188302. Way 1352865374.
import {precinct} from './golden-temple.js'
import {statue,withStatues} from '../statues.js'
import {cloth} from './banseswor.js'
const site=precinct(78.828,-25.755,.259),{p,frame,steps,block,solids,floor}=site
const pi=Math.PI,stone=0xb6aca0,dark=0x948e84,soot=0x4d4847,brass=0xd2a54b,signs=[-1,1]
for(let i=0;i<3;i++)steps.push([0,0,4.45-i*.37,4.29-i*.37,.47+i*.493,stone,54])
for(let i=0;i<6;i++)steps.push([0,3.337-i*.284,1.55,.284,1.456*(i+1)/6,stone,54])
block(0,0,1.81,1.81)
for(const s of signs){
  for(const x of [-1.61,-.56,.56,1.61])block(x,s*1.61,.14,.14)
  for(const z of [-.56,.56])block(1.61*s,z,.14,.14)
}
function* draw(b,d){
  const {box,masonry}=site.tools(b,d)
  masonry(0,0,1.81,1.81,1.455,1.93,dark,53)
  for(const [w,y,h,c] of [[3.55,3.24,.32,dark],[3.69,3.56,.134,stone],[3.82,3.69,.074,soot],[3.92,3.76,.19,stone],[4.03,3.95,.13,dark],
      [1.54,4.08,1.15,stone],[1.82,5.21,.13,dark],[1.94,5.34,.073,stone]])
    masonry(0,0,w,w,y,h,c,53)
  for(let j=0;j<4;j++){
    const f=frame(0,0,j*pi/2)
    for(const u of [-1.61,-.56,.56]){
      box(f,u,1.61,.146,.15,1.456,1.83,stone,53)
      if(!d)continue
      for(const h of [1.47,1.61,2.72,2.91,3.11])box(f,u,1.61,h>3?.34:.218,.23,h,.124,dark,53)
    }
    box(f,0,.948,.81,.13,1.46,1.43,soot,30)
    if(!d)continue
    for(const x of [-1.085,0,1.085]){
      const arch=i=>[f(x+.533*Math.cos(i*pi/14),1.68),2.83+.375*Math.sin(pi*i/14)]
      for(let i=0;i<14;i++){
        const [a,h]=arch(i),[q,H]=arch(i+1)
        b.beam(a,q,h,H,.118,stone,53)
        b.quad([[a,h],[q,H],[q,3.31],[a,3.31]],dark,53)
      }
    }
    for(const s of signs){
      box(f,.401*s,1.023,.071,.13,1.48,1.36,brass,32)
      box(f,.417*s,1.05,.136,.14,2.81,.17,brass,28)
      box(f,s*.46,.91,.137,.16,4.1,.77,dark,53)
    }
    box(f,0,.82,.71,.12,4.08,.85,soot,30)
    statue(b,'king',f(0,.94),4.08,f.a,.34,stone,53,2,true)
    box(f,0,.953,1.07,.29,4.87,.17,dark,53)
    for(let i=0;i<19;i++)box(f,(i-9)*.199,1.91,.112,.09,3.68,.127,stone,53)
    for(let i=0;i<12;i++){
      const pt=i=>[f(.44*Math.cos(i*pi/12),1.049),2.83+.32*Math.sin(i*pi/12)]
      const [a,h]=pt(i),[q,H]=pt(i+1)
      b.beam(a,q,h,H,.084,brass,32)
    }
    // Lower relief band and the little cusped portico on the upper tier.
    for(let k=-5;k<=5;k++)b.blob(...f(k*.299,1.787),3.382,.087,.07,.048,k%3?dark:stone,53,8,f.a)
    for(let k=0;k<10;k++){
      const pt=i=>[f(.411*Math.cos(pi*i/10),1.06),4.56+.305*Math.sin(pi*i/10)]
      const [a,h]=pt(k),[q,H]=pt(k+1)
      b.beam(a,q,h,H,.102,stone,53)
    }
    for(const s of signs){
      box(f,s*.255,1.032,.49,.085,1.51,1.28,0x715741,27)
      box(f,s*.39,1.118,.094,.12,1.52,1.33,brass,32)
    }
    statue(b,'mask',f(0,1.075),2.91,f.a,.19,brass,56,2,true)
    yield
    if(j===0)for(const s of signs)cloth(b,f,1.33*s,2.03,1.23,5,.83)
    if(j%2){
      cloth(b,f,0,2.12,.91,15,.71)
      cloth(b,f,0,1.91,1.46,15,.63)
    }
    yield
  }
  for(const s of signs)for(const t of signs){
    const q=p(1.38*s,1.38*t)
    b.lathe(...q,[[.31,4.08],[.323,4.21],[.254,4.26],[.242,4.63],[.331,4.74],[.229,4.88],[.13,5.02],[0,5.19]],dark,53,d?24:8)
    if(d){
      for(let i=0;i<8;i++){
        const a=pi*i/4
        b.drum(...p(1.38*s+.23*Math.cos(a),1.38*t+.23*Math.sin(a)),4.21,.054,.48,stone,53,.047,8)
      }
      yield
    }
  }
  for(let i=0;i<5;i++){
    const w=1.57-i*.226
    box(p,0,0,w,w,5.41+i*.181,.188,i%2?dark:stone,53,53,.89)
  }
  b.lathe(...p(0,0),[[.28,6.3],[.36,6.37],[.34,6.49],[.19,6.52],[.23,6.66],[.119,6.81],[.141,6.88],[0,7.07]],dark,53,d?32:10)
}
export const santaneshwor={name:'Santaneshwor Mahadev',ne:'सन्तानेश्वर महादेव',at:p(0,0),radius:6,ids:[1352865374],solids,floor,
  stops:[[...p(0,4.41),'Stone arcade']],draw:withStatues(draw,18000)}
