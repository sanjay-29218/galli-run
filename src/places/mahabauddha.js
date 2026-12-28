// The south-east passage is way 439041647. OSM puts the shrine node on
// one corner of a narrow generic building, across the foot of the tower.
import {statue,withStatues} from '../statues.js'
import {court,torana,signs,stone,brick,wood,gold} from './bhaktapur-craft.js'
const site=court(1788.8,4098.1,-.875),{p,block,frame,steps,solids,floor}=site
const fired=0xcd9986,shade=0x936d63,brass=0xb7824f
block(0,0,6.55,6.55)
steps.push([0,1,15,18,.083,stone,54],[0,0,9.26,9.26,.26,0xcac3b8,54],[0,0,8.58,8.58,.45,brick,59],
  [0,0,7.96,7.96,.63,stone,54],[-1,15.5,2.9,11,.078,brick,36])
// The court closes over the lane at first-storey height.
const wings=[[-8.2,-.5,3.3,14,11.4],[8.3,-.5,3.5,14,13.9],[0,-8.7,13.1,3,10],[4.4,8,8,3,11.4],[-4.45,7.05,4.1,1.1,9.7]]
for(const w of wings)block(...w)
function* draw(b,near){
  const {box,masonry}=site.tools(b,near)
  for(const [x,z,w,d,h] of wings){
    masonry(x,z,w,d,.01,h,brick,59,48)
    const long=d>w,f=frame(x,z,long?Math.sign(x)*Math.PI/2:z<0?0:Math.PI),l=long?d:w,v=(long?w:d)/2
    if(!near)continue
    const back=frame(x,z,f.a-p.a+Math.PI)
    box(f,0,0,l+.2,v*2+.24,h,.22,stone,48)
    for(let y=0;y<h-2;y+=3.08){
      b.wall(back(-l/2,v+.03),back(l/2,v+.03),y+.03,y+2.92,0xddbaa7,y?4:0,Math.ceil(l/3.1),1)
      box(back,0,v,l,.33,y+2.91,.14,wood,30)
      const n=Math.ceil(l/2.95)
      for(let i=0;i<n;i++){
        const u=l*((i+.5)/n-.5)
        box(f,u,v,l/n-.41,.19,y+(y?.82:.13),y?1.71:2.35,wood,y?29:31)
        for(const a of signs)box(f,u+a*(l/n-.36)/2,v+.09,.11,.16,y+(y?.74:.12),y?1.83:2.46,wood,27)
      }
      box(f,0,v,l+.08,.53,y+2.57,.19,wood,30)
      box(f,0,v+.18,l,.27,y+2.75,.09,stone,53)
    }
    yield
  }
  masonry(-1,7.5,3.05,2,2.67,7,brick,59)
  if(near){
    box(p,-1,8.55,1.76,.26,3.2,1.8,wood,29)
    torana(b,p,-1,5,8.73,2,{steps:10})
    for(const s of signs)box(p,-1+s*1.34,8.52,.19,.23,.08,2.65,wood,27)
    box(p,-1,8.5,3.1,.46,2.51,.3,wood,27)
    box(p,-1,8.72,.13,.08,5.76,3.51,gold,56)
  }
  // Each baked tile has a recessed votive niche, projecting lotus sill,
  // seated figure in relief and a pointed aureole. Keep the upper rows light.
  function tablet(f,x,z,y,w,h,tone){
    const pt=(i,j,k)=>[f(x+i*w,z+k),y+j*h]
    b.quad([pt(-.46,.04,.01),pt(.46,.04,.01),pt(.46,.84,.01),pt(-.46,.84,.01)],shade,27)
    for(const s of signs){
      b.quad([pt(0,.15,.112),pt(s*.34,.17,.076),pt(s*.29,.32,.067),pt(0,.4,.105)],tone,51)
      b.quad([pt(s*.47,.12,.04),pt(s*.32,.12,.055),pt(s*.27,.71,.06),pt(s*.44,.74,.03)],tone,53)
      b.quad([pt(s*.44,.74,.03),pt(s*.27,.71,.06),pt(0,.87,.06),pt(0,1,.04)],tone,53)
      b.quad([pt(0,.31,.086),pt(s*.14,.31,.05),pt(s*.21,.51,.055),pt(0,.57,.096)],tone,51)
    }
    b.quad([pt(-.084,.59,.085),pt(.084,.59,.085),pt(.124,.74,.091),pt(-.124,.74,.091)],tone,51)
    b.quad([pt(-.124,.74,.091),pt(.124,.74,.091),pt(.033,.84,.075),pt(-.033,.84,.075)],tone,53)
    b.quad([pt(-.49,.01,.08),pt(.49,.01,.08),pt(.45,.14,.055),pt(-.45,.14,.055)],tone,53)
  }
  masonry(0,0,6.55,6.55,.63,3.65,brick,59)
  masonry(0,0,4.18,4.18,4.21,3.23,brick,59)
  for(const [y,w,h,col,id] of [[.64,6.94,.25,shade,53],[1,6.8,.13,fired,27],[3.52,6.88,.2,shade,27],[3.72,7.15,.23,fired,53],[3.95,7.53,.22,wood,30],[4.17,7.64,.09,brass,56],[6.72,4.57,.21,shade,27],[6.93,4.93,.27,fired,53],[7.2,5.16,.22,brick,59]])
    if(near||w>7||y>7)masonry(0,0,w,w,y,h,col,id)
  yield
  for(let j=0;j<4;j++){
    const f=frame(0,0,j*Math.PI/2)
    if(near){
      for(const s of signs){
        for(let i=0;i<2;i++)for(let k=0;k<4;k++)tablet(f,s*(1.23+.47*i),2.1,4.5+k*.53,.46,.52,0xd3a48b)
        box(f,s*1.91,2.14,.24,.21,4.27,2.5,fired,27)
      }
      yield
      for(const [z,y,w,h] of [[3.31,.63,1.58,2.16],[2.14,4.26,1.29,1.47]]){
        box(f,0,z,w,.16,y,h,0x775e4a,j||y>1?29:31)
        for(const s of signs){
          box(f,s*w*.54,z+.11,.16,.26,y,h,wood,27)
          box(f,s*w*.65,z+.08,.07,.22,y,h,brass,56)
        }
        torana(b,f,0,y+h,z+.23,w*1.08,{gilt:j===0,steps:10})
      }
      if(j===0){
        yield
        statue(b,'buddha',f(0,3.4),.68,f.a,.59,gold,56,0)
        yield
      }
      for(const s of signs){
        yield
        for(let i=0;i<5;i++)for(let k=0;k<5;k++)
          tablet(f,s*(1.23+i*.44),3.28,1.17+.46*k,.438,.46,[0xcb947b,0xe1af92,0xd29b84][(k*4+i+j)%3])
        for(const x of [1.07,2.32,3.21])box(f,s*x,3.34,.1,.19,.92,2.6,fired,27)
        for(let i=0;i<5;i++){
          const x=s*(1.27+.43*i)
          box(f,x,3.56,.16,.52,3.8,.18,wood,27)
          if(i%2===0)box(f,x,3.64,.036,.036,.63,.51,brass,56)
          b.lathe(...f(x,3.64),[[.028,1.12],[.096,1.18],[.091,1.2],[0,1.19]],brass,56,24)
          if((i+j)%3===0)b.drum(...f(x,3.64),1.2,.023,.079,0xffb666,89,0,6)
        }
        box(f,s*2.15,3.64,1.97,.074,1.06,.07,brass,56)
      }
      yield
    }
    // Receding courses, with deeper projecting quoins and central ribs.
    for(let k=0;k<17;k++){
      const y=7.42+k*.486,r=2.08-.018*k-.00265*k*k
      if(!j){
        box(p,0,0,2*r,2*r,y,.49,k%2?brick:fired,59,53,.974)
        if(near||k%4===0)box(p,0,0,2*r+.18,2*r+.18,y,.082,shade,53,53)
      }
      if(!near)continue
      const n=2*Math.floor(r/(k>7?.58:.48))+1
      for(let i=0;i<n;i++){
        const x=2*r*((i+.5)/n-.5)
        tablet(f,x,r-.001,y+.076,2*r/n,.4,(i+3*k)%4?0xe1ae94:0xc6977a)
      }
      for(const s of signs)box(f,s*(r-.1),r,.24,.28,y,.48,fired,27)
      if(k%4===3)yield
    }
    if(near)for(const [y,r,w] of [[8.13,2.17,1.07],[11.55,1.9,.81],[14.06,1.45,.6]]){
      box(f,0,r,w,.27,y,w*1.24,wood,31)
      for(const s of signs)box(f,s*w*.51,r+.1,.13,.24,y,1.24*w,brick,27)
      torana(b,f,0,y+1.27*w,r+.17,w,{steps:8})
    }
    const q=f(2.72,2.72)
    for(let k=0;k<7;k++)b.box(...q,1.04-k*.091,1.04-k*.091,4.26+k*.352,.36,fired,p.a,27,53,.88)
    b.lathe(...q,[[.28,6.71],[.33,6.86],[.18,7.03],[.19,7.14],[0,7.49]],brass,56,near?24:8)
    yield
  }
  b.lathe(...p(0,0),[[1.09,15.68],[1.25,15.81],[1.2,16.07],[.94,16.49],[.57,16.72],[.33,16.8]],fired,53,near?40:10)
  b.lathe(...p(0,0),[[.48,16.71],[.53,16.83],[.27,16.96],[.33,17.2],[.23,17.41],[.09,17.53],[.14,17.64],[0,18]],gold,56,near?32:10)
}
export const mahabauddha={name:'Mahabauddha Temple',ne:'महाबुद्ध मन्दिर',at:p(0,0),radius:23,ids:[643344180],
  stops:[[...p(-1,15),'Temple passage']],solids,floor,draw:withStatues(draw,44000),trees:signs.map(s=>[...p(s*2.91,4.13),'marigold',.83,.45])}
