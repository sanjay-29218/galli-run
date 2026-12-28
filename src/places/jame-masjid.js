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
function minaret(b,d){
  const drum=(r,y,h,c,R=r)=>b.drum(...shaft,y,r,h,c,50,R,8)
  drum(1.23,.02,17.61,ochre)
  for(const y of [4.07,10.27,15.83]){
    drum(1.22,y,.38,ivory,1.54)
    drum(1.59,y+.38,.24,cream)
    drum(1.53,y+.62,.79,ochre)
    drum(1.67,y+1.41,.15,ivory)
    if(d){
      drum(1.42,y-.28,.16,ivory)
      drum(1.46,y+1.56,.1,0xece5d3)
      for(let i=0;i<8;i++){
        const f=precinct(...shaft,i*pi/4+pi/8).p
        lancet(b,f,0,1.43,y+.72,.79,.61,ivory,50)
        lancet(b,f,0,1.17,y-2.76,.54,2.21,0x937342,29)
      }
    }
  }
  drum(1.25,17.38,1.26,cream,.28)
  b.lathe(...shaft,[[.24,18.6],[.13,18.78],[.21,18.93],[.06,19.16],[.041,19.59]],gold,56,d?24:8)
  crescent(b,shaft,19.59,1.25,.38)
}
function* draw(b,d){
  shell(b,ring,15.52,cream)
  b.flat([p(-31,0),p(4,0),p(4,-16.4),p(-31,-16.4)],.074,0xd4c7b8,60,undefined,2)
  if(d)yield
  minaret(b,d)
  if(d){
    // Small domed canopy over the paired entrance leaves.
    const f=facade(ring[0],ring[19])
    for(let i=0;i<16;i++){
      const at=t=>[f(f.w*(.375+.25*t),1.31),3.41+Math.sqrt(Math.max(0,1-(2*t-1)**2))*.96]
      const [a,y]=at(i/16),[z,h]=at((i+1)/16)
      b.wall(a,z,3.35,3.41,0x675142,51)
      b.quad([[a,3.41],[z,3.41],[z,h],[a,y]],0x7a433a,50)
      b.quad([[a,y],[z,h],[f(f.w*(.375+.25*(i+1)/16),.12),h],[f(f.w*(.375+.25*i/16),.12),y]],red,57,.31,1)
    }
    for(const t of [.375,.625])b.beam(f(f.w*t,.18),f(f.w*t,1.29),2.92,3.43,.081,iron,56)
  }
  if(d)yield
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
    if(d&&i%3===0)yield
  }
  const box=(x,z,w,t,y,h,c,id=50)=>b.box(...p(x,z),w,t,y,h,c,p.a,id,id)
  // Bands and knee walls return towards Jame Market at the open entrance.
  for(const s of [-1,1]){
    box(2.99+s*.67,.01,.16,.28,.07,3.9,cream)
    box(2.99+s*.67,.01,.29,.4,3.97,.12,ochre)
  }
  box(3.04,0,1.3,.19,.08,3.12,iron,29)
  box(3.04,0,1.36,.34,3.1,.68,cream)
  lancet(b,p,3.04,.24,3.18,1.23,.72,iron,50)
  box(-17.35,0,29.94,.39,.02,3.73,cream)
  box(-17.35,0,30.12,.56,3.75,.16,ochre)
  box(-17.35,0,29.94,.46,.025,.62,red,59)
  for(const s of [-1,1]){
    box(s*2.08,0,.59,.8,.03,5.88,cream)
    box(s*2.08,0,.74,.98,5.82,.23,ivory)
    if(!d)continue
    // Open folded leaves against the back of both jambs.
    for(let i=0;i<17;i++)box(s*1.99,-.46-i*.104,.061,.051,.15,4.22,iron,56)
    for(const y of [.22,1.86,4.27])box(s*1.99,-1.24,.086,1.71,y,.12,iron,56)
    b.drum(...p(s*2.08,0),6.05,.15,.21,gold,56,.09,24)
  }
  box(0,0,4.16,.66,4.59,.36,cream)
  lancet(b,p,0,.18,4.9,4.11,1.52,iron,50,.22)
  if(!d)return
  for(const s of [-1,1])b.beam(p(s*2.19,.26),p(0,.26),5.58,6.52,.16,gold,56)
  // Raised ribs and fine brass trim on the two leaf piers.
  for(const s of [-1,1]){
    for(const y of [.61,4.47,5.51])box(s*2.08,0,.7,.91,y,.13,ochre)
    for(const t of [-1,1])box(s*2.08+t*.17,.44,.066,.09,.74,3.73,ivory)
    box(s*2.08,.513,.22,.124,3.94,.37,iron,56)
    box(s*2.08,.581,.167,.055,3.995,.23,ivory,89)
    const q=p(s*2.08,0)
    b.lathe(...q,[[.13,6.24],[.21,6.41],[.12,6.59],[0,6.83]],gold,56,24)
  }
  crescent(b,p(0,.25),5.23,p.a,.4,ivory)
  yield
  for(let i=0;i<13;i++){
    const x=-3.55-i*2.3
    lancet(b,p,x,.24,.65,2.07,2.8,ochre,50)
    lancet(b,p,x,.27,.65,1.92,2.65,ivory,51)
    if(i%3===0){
      box(x,.287,.1,.14,.61,1.98,ochre)
      for(const s of [-1,1])b.beam(p(x,.302),p(x+s*.76,.302),2.58,2.96,.095,ochre,51)
    }
    if(i%3===1){
      box(x,.04,2.36,.61,3.78,.36,ivory)
      b.lathe(...p(x,0),[[.19,4.13],[.26,4.36],[.17,4.58],[0,4.84]],ochre,56,24)
      for(const s of [-1,1])lancet(b,p,x+s*.45,.31,.65,.65,1.96,cream,50,.68)
    }
  }
}
export const jameMasjid={
  name:'Nepali Jame Masjid',ne:'नेपाली जामे मस्जिद',at:[763,-89],radius:37,ids:[194746239],solids,
  stops:[[...p(0,1.21),'Durbar Marg gate'],[...p(-13,-4),'Prayer hall']],
  trees:[[-24,-3,'camphor',1.04],[-18,-1.43,'shrub',.94],[-23,-1.42,'shrub',1.14],[-7,-2,'rose',1]].map(([x,z,k,r])=>[...p(x,z),k,r,0]),
  draw:withStatues(draw,12500)
}
