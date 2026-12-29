import {front,shell,ivory,steel,slate,glass} from './valley-fronts.js'
import {signs} from './ktm-craft.js'
// The two east parcels meet at the seam between the shop and cinema wings.
const s=front(388.55,747.05,Math.atan2(-36.5,5.5)),{p,solids,plant,guest}=s
solids.push([[373.3,726.1],[367.8,762.6],[320.4,755.5],[322.3,743.1],[320.5,742.8],[322.1,732.3],[323.9,732.6],[325.9,719]],
 [[372.1,733.9],[373.3,726.1],[391.3,728.8],[390.1,736.6]],
 [[367.8,762.6],[372.1,733.9],[390.1,736.6],[385.8,765.3]])
for(const k of signs){
  guest(k*3.8,1.34,k>0?'phone':'listen',.31*k,true)
  plant(k*7,.61,'palm',.85)
}
function* draw(b,near){
  const {box,panel,line,label,doors}=s.tools(b,near)
  for(const [i,ring] of solids.entries())shell(b,ring,i?27.9:31,0xddd9d6,49)
  // The north-south service lane runs close to the glass. Keep the
  // entrance strip narrow and start the wider paving beyond the lane.
  b.flat([p(-18,.01),p(18,.01),p(18,.68),p(-18,.68)],.083,ivory,52,undefined,2)
  b.flat([p(-14,5.51),p(1.84,5.51),p(1.84,18.61),p(-14,18.61)],.073,0xd0c7b9,60,undefined,2)
  panel(0,.16,36.67,3.48,22.51,0x8fbce6,64,34,19)
  box(0,.13,36.94,.77,26,2.07,ivory,49)
  box(0,.29,36.93,.58,14.04,.61,0xaa4b47,50)
  box(0,.48,7.12,.83,5.28,23.07,slate,50)
  box(0,.74,7.76,.63,27.41,1.8,0x933b36,50)
  label('CIVIL MALL',0,1.09,28.31,6.87,.88,ivory)
  label('QFX',0,.95,23.96,3.74,.94,ivory)
  for(const k of signs){
    box(k*14.51,.68,7.45,.43,7.61,6.04,ivory,51)
    box(k*10.9,.35,14.41,.41,21.89,.76,0xb95a53,50)
    box(k*14.51,.93,.11,.31,7.62,6.18,slate,56)
    box(k*10.9,.44,14.41,.63,23.5,2.61,ivory,49)
    for(let i=0;i<4;i++)box(k*(4.79+i*4.12),.8,.41,.63,16.97+.58*(i%2),9.72,steel,56)
    for(let j=0;j<3;j++){
      const x=k*(6.01+j*4.83)
      doors(x,.18,.14,4.68,3.14,4)
      box(x,.46,4.81,.62,3.27,1.12,j===2?slate:ivory,50)
      box(x+k*2.38,.39,.27,.78,.1,4.29,steel,49)
    }
    if(near)for(let i=0;i<13;i++){
      if(i%3===1){
        const u=k*(3.84+i*1.18)
        box(u,.49,.77,.41,17.63+.78*Math.sin(i),1.28,slate,56)
        box(u,.57,.66,.24,8.87+.73*Math.cos(i),1.07,slate,56)
      }
      const x=k*(3.84+i*1.18)
      box(x,.34,.054,.24,4.49,21.21,steel,56)
      if(i%2)box(x,.59,.061,.14,23.51,2.71,slate,56)
      if(i%3===0)box(x,1.11,.66,.51,26.76,.31,ivory,89)
    }
    yield
  }
  for(const k of signs){
    box(k*4.07,.33,.48,.65,0,4.25,0x737779,53)
    if(near)for(let i=0;i<3;i++)box(k*(5.67+i*4.92),.74,3.54,.24,3.75,.094,ivory,89)
  }
  doors(0,.28,.13,7.09,4.04,6)
  box(0,.95,10.42,1.74,4.18,.63,0xba4636,50)
  label('सिभिल मल',0,1.85,4.51,3.82,.45,ivory)
  yield
  for(const [y,r,h] of [[15.55,4.48,.88],[19.28,2.94,2.56],[21.84,3.16,.42]]){
    const n=near?26:8
    for(let i=0;i<n;i++){
      const q=j=>p(r*Math.cos(j*Math.PI/n),.97+r*.53*Math.sin(j*Math.PI/n))
      b.wall(q(i),q(i+1),y,y+h,h>1?glass:ivory,h>1?64:49,1,1)
      if(near&&h>1)b.box(...q(i),.061,.061,y,h,steel,0,56,56)
      for(const Y of [y,y+h]){
        b.vert(p(0,.97),Y,steel,49,0,0)
        b.vert(q(i),Y,steel,49,1,0)
        b.vert(q(i+1),Y,steel,49,1,1)
      }
    }
  }
  if(!near)return
  yield
  // Louvred plant enclosures and the service bands on the cinema roof.
  for(const k of signs){
    box(k*9,-45,9.42,4.31,30.94,1.89,steel,57)
    for(let i=0;i<5;i++)box(k*9,-42.76,8.76,.18,31.12+i*.31,.13,slate,56)
    for(let i=0;i<6;i++){
      const y=4.62+i*4.15
      box(k*18.52,-41.9,.52,44.81,y,.29,steel,49)
      for(let j=0;j<3;j++)box(k*18.64,-29.5-j*10,.24,5.16,y+.31,1.59,0x777e83,57)
    }
    yield
  }
  for(let i=0;i<7;i++){
    if(i===3)yield
    const x=(i-3)*.81
    box(x,.95,.035,.11,16.62,2.57,steel,56)
    for(let j=0;j<3;j++)box(x,1.21,.74,.23,24.84+j*.59,.41,steel,57)
  }
  panel(0,.93,5.57,5.31,5.64,ivory,51)
  for(const k of signs){
    box(k*3.51,.68,.17,.86,14.67,12.73,ivory,49)
    box(k*10.8,.61,14.34,.52,24.1,.16,steel,56)
    for(let j=0;j<12;j++)box(k*(4.03+j*1.18),.73,.07,.21,24.12,1.89,steel,56)
  }
  yield
  // Suspended red and gold kite with a folded centre.
  for(const k of signs){
    b.quad([[p(0,1.6),15.22],[p(k*1.94,1.16),13.85],[p(0,1.6),11.33],[p(k*.83,1.81),13.95]],0xf2b83f,56)
    b.quad([[p(0,1.6),15.22],[p(k*.83,1.81),13.95],[p(0,1.6),11.33],[p(0,2.01),13.95]],0xe32f39,50)
    line(k*1.71,1.13,13.85,0,1.64,15.27,.061,ivory)
  }
  for(const k of signs)line(k*1.22,1.05,6,k*2.46,1.05,7.73,.12,0xc34b52,50)
  label('CIVIL MALL',0,1,8.43,4.55,.73,0xb62d3c)
  for(let i=0;i<3;i++)box(0,.98,3.7-i*.59,.08,7.49-i*.31,.13,slate,50)
  for(let j=0;j<3;j++){
    const y=6.15+j*3.17
    for(let i=0;i<22;i++){
      if(i===11)yield
      const q=t=>[p((t/22-.5)*35,1.44),y+1.66*(t/11-1)**2]
      const [u,h]=q(i),[v,H]=q(i+1)
      b.beam(u,v,h,H,.021,slate,56)
      b.drum(...u,h-.19,.076,.18,0xffdf92,89,.044,8)
    }
    yield
  }
}
export const civilMall=s.place('Civil Mall','सिभिल मल',p(0,-33),50,[239379146,650007502,673546437],[0,7.7],
  'Civil Mall in Sundhara houses the QFX cinema.',draw,'market')
