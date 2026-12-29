// Two shrine nodes (10068876012 and 1945526719), no building polygon.
// The shrine and the band of metal streamers face the southern approach.
import {front,ivory} from './valley-fronts.js'
import {torana} from './bhaktapur-craft.js'
import {craft,signs,wood,brass,copper} from './ktm-craft.js'
import {vendor} from './ktm-market.js'
import {statue} from '../statues.js'
const s=front(7526.7,3330.26,.065),{block,steps,frame,guest,plant,p}=s
block(0,0,5.2,5.2)
steps.push([0,0,9,9,.14,0xbfb5a6,54],[0,0,8.34,8.34,.32,0xceb9a0,54],[0,0,7.67,7.67,.5,0xd8c8b5,54])
for(const k of signs)for(const j of signs)block(3.46*k,3.46*j,.28,.28)
for(const k of signs)block(2.46+k*.62,5.58,.16,.2)
block(-2.45,6,.88,.88)
block(-6.86,7,1.95,.86)
plant(-7,6.32,'marigold',1.04,.74)
guest(-6.86,6.17,'sort',Math.PI)
guest(.74,4.94,'offer')
guest(-3.9,7.1,'photo',.37)
guest(2.6,5.4,'listen',-.31)
function* draw(b,near){
  const {masonry,roof,box,label,line,perch}=s.tools(b,near)
  for(const [w,h,y,W,H,r] of [[5.2,.5,4.08,9.4,1.67,1.96],[3.78,5.7,7.33,6.95,1.85,1.17],[2.29,9.13,10.54,4.85,1.67,.32]]){
    masonry(0,0,w,w,h,y-h+.13,0xd0a58e,59)
    roof(0,0,W,W,y,H,r,w/2,58,0xc9ad95,14)
    yield
    if(near)for(let i=0;i<4;i++){
      const f=frame(0,0,i*Math.PI/2),t=craft(b,f),z=w/2
      t.box(0,z,w+.17,.29,y-.41,.32,wood,27)
      t.panel(0,z+.16,w,y-.24,.081,brass,28,6)
      if(h>1)t.panel(0,z+.03,w-.21,h+.1,y-h-.56,0xb49276,29,4)
      for(let j=-3;j<=3;j++){
        const x=j*(z-.11)/3
        t.box(x,z+.06,.128,.19,h,y-h-.2,wood,27)
        if(j%2===0)t.line(x,W*.47,y-.13,x,z,y-1.18,.16,wood,27)
      }
      for(let j=-10;j<=10;j++){
        const x=j*W/22
        t.line(x,W*.49,y-.17+.28*(j/10)**6,x*.78,W*.36,y-.08,.094,wood,30)
      }
      if(h<1){
        t.box(3.46,3.46,.28,.28,.5,3.48,wood,27)
        t.box(3.46,3.46,.37,.38,.5,.25,0xb9ada0,53)
        for(const k of signs){
          t.line(k*3.46,3.46,3.04,k*2.59,3.46,3.9,.18,wood,27)
        }
        yield
        t.box(0,3.46,7.32,.29,3.7,.27,wood,30)
        t.panel(0,2.75,4.92,.64,2.92,0xb1876c,29,5,2)
        t.box(0,2.8,1.62,.19,.51,2.04,wood,31)
        torana(b,f,0,2.53,2.93,1.71,{gilt:true,steps:14})
        t.swag(0,3.11,1.94,2.79,.48)
        for(const k of signs){
          const x=k*2.32
          t.box(x,3.45,.21,.23,.5,3.34,wood,27)
          t.line(x,3.45,2.67,x+k*.74,3.45,3.64,.14,wood,27)
          t.swag(x,3.59,1.28,3.54,.36)
          const u=x+k*.47
          t.box(u,3.68,.027,.033,3.12,.61,copper,56)
          b.lathe(...f(u,3.68),[[.18,2.81],[.19,2.87],[.13,2.96],[.085,3.09],[0,3.17]],brass,56,24)
        }
        yield
        t.fringe(0,4.66,9.27,3.97,.19,.35)
        for(const k of signs){
          t.box(k*1.61,2.97,1.19,.41,.51,.34,0x755242,53)
          t.lamps(k*1.61,2.97,.85,4)
        }
      }
      yield
    }
  }
  b.lathe(...p(0,0),[[.39,12.19],[.45,12.32],[.23,12.49],[.31,12.73],[.14,12.94],[.25,13.11],[.091,13.19],[0,13.91]],brass,56,near?28:8)
  // Three individual repoussé bands following the stepped eave profile.
  yield
  for(const k of [-1,0,1]){
    yield
    const x=k*.52,path=[[.13,12.48],[2.55,10.71],[3.61,7.48],[4.88,4.22],[4.98,3+k*.17]]
    for(let i=1;i<path.length;i++){
      const [z,y]=path[i-1],[v,h]=path[i]
      b.quad([[p(x-.21,z),y],[p(x+.21,z),y],[p(x+.21,v),h],[p(x-.21,v),h]],k?0xe9bf67:0xc4a479,32,1,2)
      if(near){
        for(const j of signs)line(x+j*.2,z,y,x+j*.2,v,h,.05,brass)
        const n=Math.ceil((y-h)/.37)
        for(let j=0;j<n;j++){
          const t=j/n,d=z+t*(v-z)+.03,Y=y+t*(h-y)
          line(x-.19,d,Y,x+.19,d,Y,.026,j%2?brass:copper)
        }
      }
    }
    if(near)b.lathe(...p(x,4.98),[[0,2.57+k*.17],[.15,2.8+k*.17],[.08,3.04+k*.17]],brass,56,24)
  }
  yield
  box(-2.45,6,.88,.88,0,.53,0xb5a69a,53)
  b.lathe(...p(-2.45,6),[[.38,.52],[.26,.78],[.19,5.75],[.39,5.97],[.41,6.12],[.19,6.19]],0xd1b898,53,near?24:8)
  if(!near)return
  yield
  // The peacock on the high pillar.
  const bird=craft(b,frame(-2.45,6,1.4))
  bird.ball(0,0,6.34,.15,.2,.33,copper,56,12)
  bird.ball(0,.24,6.57,.085,.22,.092,brass,56,12)
  bird.ball(0,.25,6.79,.102,.095,.11,brass,56,12)
  bird.line(0,.31,6.79,0,.48,6.75,.05,copper)
  for(let i=-3;i<=3;i++)bird.line(0,-.12,6.36,i*.043,-.86,6.19+.06*Math.cos(i),.07,brass)
  yield
  for(let j=0;j<2;j++){
    const x=1.27+j*.85
    box(x,3.69,.24,.41,.51,.089,0x67433a,30)
    box(x+.29,3.71,.24,.39,.51,.087,0x513630,30)
  }
  for(let i=0;i<4;i++)perch(-3.1+i*.46,-4.34,.14,i)
  box(2.32,3.49,1.64,.21,.52,.74,wood,30)
  label('बालकुमारी',2.32,3.62,1.03,1.25,.28,ivory)
  label('BALKUMARI',2.32,3.62,.72,1.22,.15,brass)
  yield
  // Small arch and hanging bell along the south side of the court.
  for(const k of signs){
    box(2.46+k*.62,5.58,.16,.2,.02,2.53,wood,27)
    box(2.46+k*.62,5.58,.28,.33,.02,.26,0x9d8976,53)
    box(2.46+k*.62,5.58,.22,.25,2.03,.26,copper,32,1.32)
  }
  torana(b,p,2.46,2.42,5.58,1.47,{gilt:true,steps:12})
  box(2.46,5.6,.033,.036,1.94,.54,copper,56)
  b.lathe(...p(2.46,5.6),[[.24,1.52],[.25,1.59],[.17,1.73],[.11,1.92],[0,2.03]],brass,56,28)
  yield
  box(2.46,5.6,.047,.055,1.39,.22,copper,56)
  yield* vendor(b,frame(-6.86,7),statue,'flower',1)
}
export const balkumariThimi=s.place('Balkumari Temple, Thimi','बालकुमारी मन्दिर, थिमि',p(0,0),19,[],[.1,10.5],
  'Thimi celebrates Sindur Jatra here with vermilion powder and processions.',draw,'temple')
