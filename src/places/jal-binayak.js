import {courtLife} from './court-life.js'
// Shrine 1559324575 and river arcade 342753225. Keep 136446706 open
// through the arrival court, and 1559324586 clear along the Bagmati.
import {court,signs,torana,wood,brick,gold,stone} from './bhaktapur-craft.js'
import {statue,withStatues} from '../statues.js'
const site=court(-1569.15,5282.74,2.026),{p,steps,floor,block,solids,frame}=site
const lime=0xf2e9d6,grey=0xbeb6a1,red=0xc24f38,blue=0x3d676c,black=0x625958
block(0,0,13.55,10.12)
steps.push([1.7,-1.9,30.1,29.56,.086,stone,54],[0,0,15.37,11.4,.266,brick,59],[0,0,14.65,10.92,.43,stone,54],
  [0,5.75,3.48,2.16,.27,stone,54],[0,5.61,3.01,1.72,.46,stone,54],[0,5.55,2.84,1.05,.65,stone,54],
  [2,-14.45,31.03,6.36,.25,stone,54])
for(const s of signs)block(s*2.16,6.13,1,1.17)
for(const v of [-11.67,-17.21])for(let i=0;i<=10;i++)block(-13.2+i*3.04,v,.66,.68)
for(const s of signs)block(-5.41+s*1.02,9.42,.43,.43)
block(-5.41,9.42,1.86,.68)
function* draw(b,near){
  const {box,masonry,roof,lamp}=site.tools(b,near)
  for(const [j,[w,d,W,D,y,r,k,Y]] of [[13.55,10.12,17.7,14.3,5.73,2.17,3.41,.42],[9.12,6.72,13.1,10.7,9.93,1.96,2.07,7.72],[6.22,4.23,9.18,7.19,13.71,1.9,.12,11.76]].entries()){
    masonry(0,0,w,d,Y,y-Y+.04,j?brick:red,j?59:50)
    if(near)yield
    roof(0,0,W,D,y,r,k,0,58,0xd9baa5,10)
    if(!near)continue
    yield
    for(let i=0;i<4;i++){
      if(i===2)yield
      const f=frame(0,0,i*Math.PI/2),l=i%2?d:w,v=(i%2?w:d)/2,A=(i%2?D:W)/2,B=(i%2?W:D)/2
      for(const h of [Y+.05,y-.87,y-.4])box(f,0,v,l+.33,.36,h,.22,wood,30)
      box(f,0,v,l+.61,.42,y-.63,.11,gold,28)
      const n=Math.ceil(l/1.27)
      for(let m=0;m<=n;m++){
        const t=2*m/n-1,u=t*(l/2-.09)
        box(f,u,v,.155,.161,Y,y-Y-.31,wood,27)
        b.beam(f(u,v+.08),f((A-.23)*t,B-.31),y-1.77,y+.047+.29*t**6,.187,wood,27)
        b.beam(f(u,v+.25),f((A-.23)*t,B-.31),y-1.77,y-.12+.29*t**6,.078,red,30)
        if(m<n&&(j||Math.abs(u+l/n/2)>1.67)){
          box(f,u+l/n/2,v,l/n-.203,.138,Y+.37,j?.91:2.8,wood,29)
          if(!j)box(f,u+l/n/2,v+.105,l/n-.24,.128,Y+3.21,.51,blue,28)
        }
      }
      if(!j){
        box(f,0,v,3.31,.243,.61,3.65,black,i?29:31)
        for(const s of signs)box(f,s*1.69,v+.15,.23,.22,.48,3.6,wood,27)
        torana(b,f,0,3.87,v+.23,2.95,{gilt:true,steps:14})
        for(const s of signs)for(let j=1;j<=5;j++){
          const x=s*(1.93+j*.51)
          box(f,x,v+.23,.044,.059,1.08,1.72,0xb99367,56)
          b.drum(...f(x,v+.23),.87,.14,.25,gold,56,.05,16)
        }
      }
    }
    yield
  }
  for(let i=-1;i<=1;i++)b.lathe(...p(.86*i,0),[[.18,15.54],[.28,15.72],[.11,15.93],[.19,16.07],[.081,16.27],[0,i?16.83:17.28]],gold,56,near?28:8)
  // Open round-headed arcade. The upper storey only covers the south bays.
  masonry(2,-14.45,31.16,6.68,4.21,.36,grey,54)
  masonry(11.14,-14.45,12.43,6.12,4.57,3.73,lime,51)
  roof(11.14,-14.45,13.73,7.35,8.31,.95,.17,0,58,brick)
  roof(-4.02,-14.45,18.92,7.42,4.64,1.21,.19,0,58,brick)
  for(const v of [-11.67,-17.21]){
    for(let i=0;i<=10;i++){
      const x=-13.2+i*3.04
      box(p,x,v,.66,.68,.25,4.01,lime,51)
      if(!near)continue
      box(p,x,v,.83,.85,.25,.58,grey,53)
      box(p,x,v,.8,.81,2.41,.2,lime,51)
      if(i===10)continue
      const arch=(j,s)=>[p(x+1.52+1.19*Math.cos(j*Math.PI/16),v+.33*s),2.54+1.31*Math.sin(j*Math.PI/16)]
      for(let j=0;j<16;j++){
        for(const s of signs){
          const q=arch(j,s),Q=arch(j+1,s)
          b.quad([q,Q,[Q[0],4.24],[q[0],4.24]],lime,51,.16,.48)
        }
        b.quad([arch(j,1),arch(j,-1),arch(j+1,-1),arch(j+1,1)],grey,51)
      }
      if(i>=6){
        box(p,x+1.52,v,1.45,.88,5.28,2.35,wood,29)
        box(p,x+1.52,v,1.76,1.06,7.61,.22,grey,53)
      }
      if(i%4===0)yield
    }
  }
  if(!near)return
  // Brass lattice, red cloth and an oil lamp at the dark inner door.
  for(let i=-6;i<=6;i++)box(p,.215*i,5.21,.047,.047,.71,2.46,0xb88c58,56)
  for(const y of [.82,1.93,3.08])box(p,0,5.23,2.83,.063,y,.07,0xb88c58,56)
  box(p,0,5.24,3.04,.076,3.22,.43,red,50)
  for(const s of signs){
    masonry(s*2.16,6.13,1,1.17,.086,.74,grey,53)
    statue(b,s>0?'singha':'singhini',p(s*2.16,6.13),.826,p.a,.74,black,53,1)
    lamp(s*1.86,5.32,.43)
    yield
  }
  for(const s of signs)masonry(-5.41+s*1.02,9.42,.43,.43,.086,3.05,grey,53)
  masonry(-5.41,9.42,2.82,.63,3.13,.4,stone,53)
  b.lathe(...p(-5.41,9.42),[[.82,.96],[.83,1.09],[.68,1.21],[.57,1.65],[.55,2.07],[.43,2.21],[.14,2.29],[.076,3.16]],0xa27747,56,32)
  for(const y of [1.1,1.83,2.02])b.drum(...p(-5.41,9.42),y,y===1.1?.794:.593,.069,gold,56,y===1.1?.794:.593,32)
  b.drum(...p(-5.41,9.42),.81,.09,.24,black,56,.05,12)
}
export const jalBinayak={name:'Jal Binayak Temple',ne:'जलविनायक मन्दिर',at:p(0,0),radius:27,ids:[1559324575,342753225],
  stops:[[...p(-.27,22.76),'Temple steps']],trees:[[...p(14.5,7.5),'pipal',.88,.086],[...p(-12.22,1),'camphor',.9,.086]],solids,floor,draw:withStatues(draw,22000)}
// Daily life in the court. See court-life.js for the fields.
courtLife(jalBinayak,[-1569.15,5282.74,2.026],[
  ['row',-4.4,5.9,0,9,2],['row',4.4,5.9,0,9,2],['stall',7.4,10.4,3.142,'flower',0,'umbrella'],['stall',10.4,9.9,3.142,'puja',2,'sheet'],['shoes',-9.2,8.4,-1.571],['litter',0,8.6,0,6,3,34],['bench',12.6,-2,1.571],['line',-12.6,-6,1.571,4.6],['sadhu',-10.6,5,-1.571],['plant',9,5.9,0,3,1.2],['wood',-11.97,-10.31,0],['rope',0,11.8,0,3]
],[
  [7.2,9.1,0,'offer'],[.6,8,3.142,'offer'],[-1,8.4,3.142,'listen'],[-9,5.2,1.571,'offer']
])
