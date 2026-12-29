import {courtLife} from './court-life.js'
// Chobhar hilltop, node 1818580586. The three wings sit between the
// surrounding houses. Enter from the south, beside way 1062793531.
import {court,torana,signs,gold,wood,brick,stone} from './bhaktapur-craft.js'
import {withStatues,statue} from '../statues.js'
const site=court(-1736.4,4457.1,1.605),{p,block,steps,frame,solids,floor}=site
const soot=0x594644,iron=0x79706a,bronze=0xbe8452,plaster=0xe9dfcd,red=0xc24736
block(0,0,6,5.82)
block(-8.21,7.65,2.24,13.6)
block(0,15.21,17.8,1.62)
block(8.41,2.43,2.11,7.2)
block(-2,10.9,2.72,2.72)
block(2.94,6.53,.6,.6)
steps.push([0,6.41,17.02,17.17,.077,stone,54],[0,.15,7.65,6.68,.26,stone,54],
 [0,3.51,2.67,1.82,.255,stone,54],[0,3.41,2.47,1.24,.44,stone,54],[0,3.24,2.27,.88,.61,stone,54],
 [-2,10.9,3.64,3.64,.27,stone,53],[-2,10.9,3.15,3.15,.48,stone,54])
// Thin rim, hollow interior and a curved lip viewed from the court.
function utensil(b,f,x,y,v,k,i){
  const c=[bronze,iron,0xcf986c,0xb9b4a6,0x877067,0xd6c4ad][i%6]
  const point=(a,r,d)=>[f(x+k*r*Math.cos(a),v+d*k),y+k*r*Math.sin(a)]
  const n=14
  for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n,A=(j+1)*2*Math.PI/n
    for(const [r,d,R,D,col] of [[.72,.08,1,.48,c],[1,.48,.91,.55,0xd9b57e],[.91,.55,.64,.19,c],[.64,.19,0,.19,i%3?c:soot]]){
      b.quad([point(a,r,d),point(A,r,d),point(A,R,D),point(a,R,D)],col,56,.24,.25)
    }
  }
  if(i%3===2)for(const s of signs){
    const handle=f(x+s*k*1.19,v+.05)
    b.beam(f(x+s*k*.82,v+.076),handle,y-.075,y,.032,c,56)
    b.beam(f(x+s*k*.82,v+.076),handle,y+.075,y,.032,c,56)
  }
  b.beam(f(x,v+.09),f(x+k*.22,v+.07),y+k*.75,y+k*1.56,.037,c,56)
}
// Red ochre walls, folded metal sheets, gilded roof edges and bells.
function* draw(b,near){
  const {box,masonry,roof,lamp}=site.tools(b,near)
  for(const [j,[w,d,W,y,h,r,Y]] of [[6,5.82,10.3,4.83,1.77,2.1,.26],[4.28,4.28,7.68,8.56,1.67,1.26,6.46],[2.67,2.67,5.48,12.12,2.31,.11,10.09]].entries()){
    masonry(0,0,w,d,Y,y-Y+.06,j?brick:red,j?59:50)
    if(near)yield
    roof(0,0,W,W,y,h,r,0,56,[0x8b8978,0x908b7e,0x949382][j],8)
    if(!near)continue
    yield
    for(let i=0;i<4;i++){
      if(i===2)yield
      const f=frame(0,0,i*Math.PI/2),l=i%2?d:w,v=(i%2?w:d)/2
      for(const t of [Y+.08,y-.65,y-.33])box(f,0,v,l+.3,.33,t,.18,wood,30)
      for(let a=-1;a<=1;a++){
        const u=l*a*.304
        if(j||a)box(f,u,v,l*.274,.2,Y+.37,j?y-Y-1.06:2.43,wood,29)
        for(const s of signs)box(f,u+l*s*.143,v+.065,.114,.19,Y+.25,y-Y-.5,wood,27)
      }
      for(let a=-4;a<=4;a++){
        const q=a/4
        b.beam(f(q*l*.47,v),f(q*(W/2-.56),W/2-.51),y-1.32,y+.04+.33*q**6,.157,wood,27)
      }
      if(!j){
        box(f,0,v,2.25,.28,.51,2.68,soot,31)
        for(const s of signs)box(f,s*1.14,v+.16,.21,.26,.46,2.72,gold,32)
        torana(b,f,0,3.09,v+.23,2.23,{gilt:true,steps:14})
        for(const s of signs)lamp(...[[s*1.53,3.13],[-3.23,s*1.53],[s*1.53,-2.83],[3.23,s*1.53]][i],.26)
      }
    }
    yield
  }
  b.lathe(...p(0,0),[[.29,14.38],[.41,14.62],[.26,14.82],[.15,14.9],[.26,15.09],[.12,15.22],[.19,15.47],[.06,15.61],[0,16]],gold,56,near?24:8)
  for(const [x,z,w,d,a] of [[-8.21,7.65,2.24,13.6,-Math.PI/2],[0,15.21,17.8,1.62,Math.PI],[8.41,2.43,2.11,7.2,Math.PI/2]]){
    const f=frame(x,z,a),l=Math.max(w,d),v=Math.min(w,d)/2
    masonry(x,z,w,d,.04,5.54,plaster,51)
    roof(x,z,w+1.39,d+1.39,5.61,.86,.13,0,58,brick,7)
    if(!near)continue
    yield
    const n=Math.ceil(l/2.7)
    for(let i=0;i<n;i++){
      const u=l*((i+.5)/n-.5)
      box(f,u,v,l/n*.62,.21,.1,2.23,wood,31)
      box(f,u,v,l/n*.66,.23,3.48,1.2,wood,29)
      for(const s of signs)box(f,u+s*l/n*.35,v+.09,.14,.23,.08,2.65,wood,27)
    }
    for(const y of [2.55,3.2,4.86])box(f,0,v,l,.365,y,.17,wood,30)
    for(let j=0;j<2;j++)for(let i=0;i<Math.floor(l/.48);i++){
      const u=-l/2+.27+.48*i,k=.168+.067*Math.sin(i*1.33+j)**2
      utensil(b,f,u,2.88+j*2.24+.032*Math.sin(i*4),v+.16,k,i+j)
      if(i%8===7)yield
    }
    yield
  }
  // Stone chaitya with a prayer-wheel drum, and a separate ceremonial standard.
  const q=p(-2,10.9),n=near?32:10
  b.lathe(...q,[[1.37,.48],[1.29,.72],[1.17,.79],[1.17,1.88],[1.35,2.04],[1.08,2.31],[.92,2.87],[.59,3.8],[.22,4.34],[0,4.48]],iron,53,n)
  b.lathe(...q,[[.26,4.28],[.33,4.61],[.09,4.87],[0,5.37]],bronze,56,n)
  b.lathe(...p(2.94,6.53),[[.3,.076],[.3,.4],[.112,.6],[.065,8.29],[.21,8.48],[0,8.86]],gold,56,n)
  if(near){
    for(let j=0;j<18;j++){
      const t=j*Math.PI/9
      b.drum(...p(-2+1.19*Math.sin(t),10.9+1.19*Math.cos(t)),.93,.156,.72,bronze,32,.156,16)
    }
    yield
    statue(b,'buddha',p(0,3.09),.61,p.a,.69,gold,56,1)
  }
}
export const adinath={name:'Adinath Lokeshwar',ne:'आदिनाथ लोकेश्वर',at:p(0,0),radius:21,ids:[],solids,floor,
  stops:[[...p(11.5,8.79),'South passage']],draw:withStatues(draw,42000)}
// Daily life in the court. See court-life.js for the fields.
courtLife(adinath,[-1736.4,4457.1,1.605],[
  ['lamps',5,3.6,1.571,2],['shoes',6.83,-0.60,1.571],['row',-1.5,3.75,0,5,2],['row',1.5,3.75,0,5,2],['litter',0,5,0,5,2.4,30],['plant',-6.5,1.5,1.571,3,1.1],['bench',5.8,12.9,3.142],['grain',-4.4,13.2,0,1],['bowl',4,7.6,0],['pots',6.4,9.6,1.571]
],[
  [3.9,3.5,-1.571,'offer'],[-.4,5.2,3.142,'offer'],[4.8,12.2,3.142,'talk']
])
