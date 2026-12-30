// Maju Dega: up the eastern stair of the nine terraces, round the colonnade, and a seat above
// the whole square. The sanctum behind its doors stays closed. Drawn by src/landmarks/maju-dega.js.
import {inside,finish,tools,signs,pi,brass,copper,red,wood} from './kit.js'
const DECK=7.2
export function majuDega(){
  // The surveyed plinth is slightly crooked, as in the landmark: point(x,z) is bilinear there.
  const k=inside('Maju Dega',-278.75,192.4,.294,17,60)
  const corners=[[-264.8,185],[-271.3,206.2],[-292.8,199.8],[-286.1,178.6]]
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  const point=(x,z)=>mix(mix(corners[3],corners[0],.5+x/22.4),mix(corners[2],corners[1],.5+x/22.4),.5+z/22.4)
  // Plinth coordinates of a place on the map: three rounds are exact to a millimetre.
  function plinth(X,Z){
    let x=0,z=0
    for(let i=0;i<4;i++){
      const [a,b]=point(x,z),[c,d]=point(x+1,z),[e,f]=point(x,z+1)
      const ux=c-a,uz=d-b,vx=e-a,vz=f-b,det=ux*vz-uz*vx,p=X-a,q=Z-b
      x+=(p*vz-q*vx)/det;z+=(q*ux-p*uz)/det
    }
    return [x,z]
  }
  const rect=(x,z,w,d)=>[point(x-w/2,z-d/2),point(x+w/2,z-d/2),point(x+w/2,z+d/2),point(x-w/2,z+d/2)]
  const solid=(...r)=>k.solids.push(rect(...r))
  k.opens.push(point(0,0))
  k.floor=(X,Z)=>{
    if(Math.hypot(X+278.75,Z-192.4)>16.4)return null
    const [x,z]=plinth(X,Z),m=Math.max(Math.abs(x),Math.abs(z))
    if(m>11.2)return null
    // The stair: 36 treads from the foot of the plinth to the colonnade.
    if(Math.abs(z)<1.43&&x>4.9)return .2*Math.min(36,Math.floor((11.2-x)/.175)+1)
    return Math.min(DECK,.8*(Math.floor((11.2-m)/.7+1e-6)+1))
  }
  // Stone cheeks beside the stair, then the shrine and the colonnade.
  for(const s of signs)solid(8.05,s*1.2,6.3,.46)
  solid(0,0,7.1,7.1)
  for(let i=0;i<4;i++)for(let j=0;j<5;j++){
    const u=(j-2.5)*1.94,[x,z]=[[4.85,u],[-u,4.85],[-4.85,-u],[u,-4.85]][i]
    solid(x,z,.34,.34)
  }
  k.rooms.push({y:9.86,has:(X,Z)=>{
    if(Math.hypot(X+278.75,Z-192.4)>8)return false
    const [x,z]=plinth(X,Z);return Math.max(Math.abs(x),Math.abs(z))<4.7
  }})
  const act=(kind,x,z,label,text,r)=>k.acts.push({kind,at:point(x,z),y:DECK,r,label,text,place:k.name})
  act('look',4.15,0,'Look through the door','A Shiva lingam in the dark, a lamp, wet flowers. Only the priest goes in.\nRiddhi Lakshmi, mother of King Bhupalendra Malla, had the temple built around 1690.',1.3)
  act('bell',4.2,1.75,'Ring the bell','It is heard down to the flower sellers.',1.1)
  act('sit',5.6,-3.2,'Sit on the top step','The best seat in the square: roofs, pigeons and everyone who passes.',1.5)
  act('look',0,4.2,'Look at the struts','Shiva stands on the painted struts with his many arms.\nThe small figures below him are cheerful lovers, said to keep lightning away.',1.3)
  const person=(x,z,i,j,type,o={})=>{
    const p=point(x,z),q=point(i,j)
    k.visitors.push({x:p[0],z:p[1],yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),type,night:false,...o})
  }
  person(5.9,2.6,12,3,'photo');person(5.3,-1.95,0,-.6,'offer');person(-5.7,1.2,-12,1,'read',{kind:'M03'})
  person(.8,5.75,1.9,5.75,'talk');person(1.95,5.75,.8,5.75,'listen')
  function* steps(b){
    const t=tools(b,k),{lamps}=t
    const frame=i=>{const a=[-pi/2,0,pi/2,pi][i];return Object.assign((u,v)=>point(...[[v,-u],[u,v],[-v,u],[-u,-v]][i]),{a:k.a+a})}
    for(let i=0;i<4;i++){
      const g=frame(i)
      // Boards and joists over the walk, between shrine and posts.
      b.quad([[g(-4.85,4.95),9.88],[g(4.85,4.95),9.88],[g(3.5,3.5),9.88],[g(-3.5,3.5),9.88]],wood,30,5,.8)
      for(let j=-6;j<=6;j++)b.beam(g(j*.55,3.5),g(j*.74,4.85),9.88,9.88,.1,0x6b4a3b,30)
      // Threshold with lamps, tika and flowers in front of each closed door.
      lamps(0,3.98,DECK+.14,i?3:7,g,.24)
      t.tray(.95,4,DECK+.14,g)
      t.garland(0,3.76,2.2,9.7,.4,g)
      t.panel(0,3.6,1.5,DECK+.2,2.4,0x17100d,40,1,1,g)
      yield
    }
    t.bell(-1.75,4.2,9.8,.62,.17,frame(0))
    // The image behind the eastern door, only just caught by the lamp.
    const g=frame(0)
    b.drum(...g(0,3.63),DECK+.2,.19,.42,0x3a332f,53,.17,12);b.blob(...g(0,3.63),DECK+.64,.17,.15,.05,0x4a423c,53,12,g.a)
    t.pot(.4,3.66,DECK+.2,.05,.3,copper,56,.05,8,g);t.lamps(.4,3.7,DECK+.5,1,g)
  }
  return finish(k,steps)
}
