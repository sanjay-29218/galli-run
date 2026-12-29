import {civic,limewash,visitor} from './civic.js'
// Nepali Jame Masjid beside Jame Market. Three prayer floors and the
// exposed octagonal corner minaret, with the lower gate facing Durbar Marg.
import {ShapeUtils,Vector2} from 'three'
import {precinct} from './golden-temple.js'
import {withStatues} from '../statues.js'
const ivory=0xfff6dc,cream=0xf4ddad,ochre=0xd5ad64,red=0xb36149,iron=0x424442,gold=0xe3b451
const pi=Math.PI
const ring=[[749.23,-95.98],[750.73,-96.32],[749.51,-100.7],[769.23,-105.47],[770.72,-99.8],[773.48,-100.52],[771.41,-106.43],[780.64,-104.09],[782.64,-103.48],[783.97,-108],[790.13,-108.17],[782.52,-83.78],[786.99,-83.24],[786.24,-75.33],[788.84,-74.64],[787.81,-70.02],[783,-69.62],[776.17,-71.73],[772.74,-71.63],[753.88,-74.15]]
const gate=precinct(739.01,-76.8,1.797),{p,block,solids}=gate
solids.push(ring)
block(-17.35,0,29.94,.39)
for(const t of [-1,1])block(t*2.08,0,.59,.8)
for(const t of [-1,1])block(t*1.99,-1.25,.1,1.7)
block(3,0,1.38,.32)
const shaft=[752.58,-76.5]
solids.push(Array.from({length:8},(_,i)=>[shaft[0]+1.28*Math.sin(i*pi/4),shaft[1]+1.28*Math.cos(i*pi/4)]))

// Local +z projects towards the street. Also used for the neighbouring
// Takiya's arcade and its small rooftop crescents.
export function facade(a,q){
  const angle=Math.atan2(q[1]-a[1],q[0]-a[0]),w=Math.hypot(q[0]-a[0],q[1]-a[1]),c=Math.cos(angle),s=Math.sin(angle)
  return Object.assign((x,z)=>[a[0]+x*c-z*s,a[1]+x*s+z*c],{a:angle,w})
}
export function shell(b,poly,h,col){
  const tri=ShapeUtils.triangulateShape(poly.map(p=>new Vector2(...p)),[]).flat()
  b.flat(poly,h,0xb4aba0,48,tri,3)
  for(let i=0;i<poly.length;i++){
    const a=poly[i],q=poly[(i+1)%poly.length],w=Math.hypot(q[0]-a[0],q[1]-a[1])
    b.wall(a,q,.01,h,col,50,w/3,h/3)
    b.beam(a,q,h+.08,h+.08,.19,red,50)
  }
}
export function crescent(b,q,y,a,r,c=gold){
  const f=(x)=>[q[0]+x*Math.cos(a),q[1]+x*Math.sin(a)]
  for(let s of [-1,1]){
    let l=f(0),h=y
    for(let i=1;i<=10;i++){
      const t=i*.253,p=f(r*s*Math.sin(t)),v=y+r*(1-Math.cos(t))
      b.beam(l,p,h,v,r*(.27-.022*i),c,56)
      h=v;l=p
    }
  }
}
export function lancet(b,f,x,z,y,w,h,c,id,point=.27){
  const t=y+h-w*point
  b.wall(f(x-w/2,z),f(x+w/2,z),y,t,c,id)
  b.wall(f(x-w/2,z),f(x+w/2,z),t,y+h,c,id,1,.32,f(x,z),f(x,z))
}
function* draw(b,d){
  limewash(b,ivory,0xfefefe,cream,ochre)
  shell(b,ring,15.52,cream)
  b.flat([p(-31,0),p(4,0),p(4,-16.4),p(-31,-16.4)],.074,0xd4c7b8,60,undefined,2)
  yield
  yield* civic.jameMinaret(b,shaft,d)
  // Stair head, black water tanks and a second crescent on the roof slab.
  b.box(774,-96,5.4,4.6,15.52,2.9,cream,-.24,50,48);b.box(774,-96,6,5.2,18.42,.18,red,-.24,50,48)
  for(const [x,z] of [[767,-98],[769,-98.4],[778,-90]]){b.drum(x,z,16.1,.62,1.25,0x24272a,42,.62,d?14:6);if(d){b.drum(x,z,17.35,.62,.2,0x24272a,42,.24,14);b.box(x,z,1.5,1.5,15.5,.6,0x8b8d8c,0,50,48)}}
  b.drum(753.9,-75.1,15.5,.05,2.6,0x5b6062,56,.04,6);crescent(b,[753.9,-75.1],18.1,1.25,.42,0xf4f4ee)
  if(d){
    // Small domed canopy over the paired entrance leaves.
    const f=facade(ring[0],ring[19])
    for(let i=0;i<16;i++){
      const at=t=>[f(f.w*(.375+.25*t),1.31),3.41+Math.sqrt(Math.max(0,1-(2*t-1)**2))*.96]
      const [a,y]=at(i/16),[z,h]=at((i+1)/16)
      b.wall(a,z,3.35,3.41,0x675142,51)
      b.quad([[a,3.41],[z,3.41],[z,h],[a,y]],0x7a433a,50)
      b.quad([[a,y],[z,h],[f(f.w*(.375+.25*(i+1)/16),.12),h],[f(f.w*(.375+.25*i/16),.12),y]],0x2f8f80,57,.31,1)
    }
    for(const t of [.375,.625])b.beam(f(f.w*t,.18),f(f.w*t,1.29),2.92,3.43,.081,iron,56)
  }
  yield
  for(let i=0;i<ring.length;i++){
    const f=facade(ring[(i+1)%ring.length],ring[i]),front=i===19,side=i===18
    if(f.w<3.1)continue
    const n=front?8:Math.round(f.w/(side?4.5:3.38))
    for(let j=0;j<n;j++){
      const w=f.w/n,x=(j+.5)*w
      if(!d){
        b.wall(f(x-w*.25,.08),f(x+w*.25,.08),.7,14.12,0x827f74,64,1,3)
        continue
      }
      if(front||side){
        const h=14.53
        b.box(...f(j*w,.22),.24,.52,.05,h-1.06,ivory,f.a,50,51)
        for(const s of [-1,1]){
          b.beam(f(x+s*w/2,.38),f(x+s*w*.28,.38),h-1.05,h-.47,.29,ivory,51)
          b.beam(f(x+s*w*.28,.38),f(x,.38),h-.47,h,.29,ivory,51)
        }
        b.beam(f(x-w/2,.06),f(x+w/2,.06),15.65,15.65,.28,0x9e5841,50)
      }
      for(let k=0;k<3;k++){
        const y=k*4.79+.94,W=side?1.84:1.14,H=side?3.27:2.45
        if(front&&k===0&&(j===3||j===4)){
          lancet(b,f,x,.13,.1,w-.25,3.93,iron,31)
          continue
        }
        if(k>0)b.wall(f(x-w/2,.082),f(x+w/2,.082),y-1.14,y,red,59,w/1.6,.72)
        lancet(b,f,x,.12,y-.05,W+.27,H+.26,ivory,50,.44)
        lancet(b,f,x,.16,y,W,H,(j+k)%3?0x596261:0x837e75,64,.44)
        b.box(...f(x,.194),.1,.093,y,H,ivory,f.a,51,51)
        b.box(...f(x,.196),W,.09,y+H-W*.44,.087,ivory,f.a,51,51)
        for(const s of [-1,1])b.beam(f(x,.22),f(x+s*.34*W,.22),y+H-W*.42,y+H-W*.17,.066,ivory,50)
        b.box(...f(x,.19),W+.39,.29,y-.13,.12,ivory,f.a,51,51)
      }
      if(j%5===4)yield
    }
    if(i%3===0)yield
  }
  const box=(x,z,w,t,y,h,c,id=50)=>b.box(...p(x,z),w,t,y,h,c,p.a,id,id)
  // Bands and knee walls return towards Jame Market at the open entrance.
  for(const s of [-1,1]){
    box(2.99+s*.67,.01,.16,.28,.07,3.9,cream)
    box(2.99+s*.67,.01,.29,.4,3.97,.12,ochre)
  }
  box(3.04,0,1.3,.19,.08,3.12,iron,29)
  box(3.04,0,1.36,.34,3.1,.68,cream)
  box(-17.35,0,29.94,.39,.02,3.73,cream)
  box(-17.35,0,30.12,.56,3.75,.16,ochre)
  box(-17.35,0,29.94,.46,.025,.62,red,59)
  yield* civic.jameGate(b,p,d)
  if(!d)return
  for(let j=0;j<7;j++){
    const z=-2-j*1.08
    box(-12.3,z,4.2,.92,.081,.015,j%2?0xbd9485:0xd8be9f,54)
  }
  yield
  for(let i=0;i<13;i++){
    const x=-3.55-i*2.3
    const tall=i%4===2,brass=0xe2b54a
    if(tall){
      // Raised bay with a pointed niche and paired gilt lancets.
      box(x,.02,2.5,.66,.04,4.5,cream);box(x,.02,2.8,.9,4.54,.16,ivory);box(x,.02,2.5,.7,.04,.6,0xa8443a,59)
      lancet(b,p,x,.37,.7,2,3.5,ivory,50,.5);lancet(b,p,x,.4,.7,1.8,3.3,cream,50,.5)
      for(const s of [-1,1])lancet(b,p,x+s*.44,.43,.8,.62,2.3,brass,28,.6)
      for(const s of [-1,1])b.lathe(...p(x+s*1.1,0),[[.14,4.7],[.2,4.9],[.13,5.1],[0,5.35]],0xe9d9ac,42,10)
    }else{
      lancet(b,p,x,.24,.66,2.1,2.85,ochre,50,.42)
      for(const s of [-1,1])lancet(b,p,x+s*.5,.27,.68,.9,2.2,ivory,51,.5)
      if(i%2)b.lathe(...p(x+1.15,0),[[.16,3.91],[.22,4.1],[.14,4.3],[0,4.55]],0xe9d9ac,42,10)
    }
    if(i%5===4)yield
  }
}
export const jameMasjid={
  name:'Nepali Jame Masjid',ne:'नेपाली जामे मस्जिद',at:[763,-89],radius:37,ids:[194746239],solids,
  visitors:[visitor(p(-5,-1),1.32,'talk')],stops:[[...p(0,1.21),'Durbar Marg gate'],[...p(-13,-4),'Prayer hall']],
  trees:[[-24,-3,'camphor',1.04],[-18,-1.43,'shrub',.94],[-23,-1.42,'shrub',1.14],[-7,-2,'rose',1]].map(([x,z,k,r])=>[...p(x,z),k,r,0]),
  draw:withStatues(draw,20000)
}
