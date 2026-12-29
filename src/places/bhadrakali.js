import {civic,limewash,rich,visitor} from './civic.js'
import {statue as carve,withStatues} from '../statues.js'
// Bhadrakali on its island in the traffic. The goddess sits in the open air
// behind iron rails; the mapped long building 342674779 at her back is the
// white lodging house. The temple POI is 193705372. +z is south.
import {precinct} from './golden-temple.js'
const site=precinct(767,739.5,0),{p,frame,solids,block}=site
const gold=0xedb83f,stone=0x777169,plaster=0xf1ede3,red=0xb03029,pi=Math.PI
const rim=(i,k=1)=>p(27*k*Math.cos(i*pi/32),16*k*Math.sin(i*pi/32))
const rails=[]
for(let i=0;i<64;i++){
  if(i%16<2||i%16>=14)continue
  const a=rim(i,.99),q=rim(i+1,.99)
  rails.push([a,q])
  solids.push([a,q,rim(i+1,.978),rim(i,.978)])
}
const hall={u:-1.3,v:-.25,w:34.5,d:7.6},shrine=frame(0,11.1)
block(hall.u,hall.v,hall.w,hall.d)
// Rails on three sides; the gate stays open to walk in.
for(const s of [-1,1]){
  block(s*3.2,8.1,.24,6)
  block(s*2.6,11.1,1.35,.24)
  block(s*4.7,12.6,1.3,1.7)
}
block(0,5.1,6.4,.24);block(0,6.1,3.2,1.2);block(0,13,2.5,.95)
const sellers=[[-8.6,9.6,.5,0xd8433a],[9,8.8,-.4,0x3d74b4],[11.6,10.6,-.7,0xe2a02c]]
function* draw(b,d){
  limewash(b,plaster)
  const {box}=site.tools(b,d)
  const n=d?64:32
  for(let i=0;i<n;i++){
    const a=rim(i*64/n),q=rim((i+1)*64/n)
    b.wall(a,q,.01,.23,stone,53)
    b.flat([p(0,0),a,q],.23,0xe2d4bf,54,[0,1,2],2)
  }
  yield
  for(const [j,[a,q]] of rails.entries()){
    if(d&&j%16===15)yield
    for(const y of d?[.43,.98,1.24]:[1.24])b.beam(a,q,y,y,.07,stone,56)
    const m=d?6:1
    for(let i=0;i<m;i++)b.drum(...a.map((v,k)=>v+(q[k]-v)*i/m),.23,i?.025:.064,i?1:1.11,stone,56,i?.025:.064,5)
  }
  yield
  // White two-storey lodging house: iron grilles below, lattices above, and
  // rusty sheets with green tarpaulins on the roof.
  const {u,v,w,d:deep}=hall,front=v+deep/2,x0=u-w/2,x1=u+w/2,H=5.7,R=7.7
  const face=(a,c,z,y,h,col,id,m=1,l=1)=>b.wall(p(a,z),p(c,z),y,y+h,col,id,m,l)
  face(x0,x1,front,.2,H-.2,plaster,50,12,2);face(x1,x0,v-deep/2,.2,H-.2,plaster,50,12,2)
  for(const x of [x0,x1]){
    b.wall(p(x,v-deep/2),p(x,front),.2,H,plaster,50,3,2)
    b.wall(p(x,v-deep/2),p(x,front),H,R,plaster,50,3,1,p(x,v),p(x,v))
  }
  const bays=15,k=w/bays
  for(let i=0;i<bays;i++){
    const a=x0+i*k,c=a+k,tarp=[2,3,4,9,10].includes(i)
    for(const s of [1,-1])b.wall(p(a,v+s*(deep/2+.9)),p(c,v+s*(deep/2+.9)),H-.25,R,tarp&&s>0?0x3aa374:i%3?0x8d5a45:0x9b6a50,tarp&&s>0?42:57,2,2.4,p(a,v),p(c,v))
    face(a+.14,c-.14,front+.03,.3,2.55,0x26302c,42)
    if(!d){if(i%4===3)yield;continue}
    face(a+.2,c-.2,front+.07,.35,2.4,0x4f8069,29,2,2)
    box(p,a,front+.12,.24,.26,.23,2.75,red,42)
    for(let j=0;j<4;j++)face(a+j*k/4,a+(j+1)*k/4,front+(j%2?.32:.26),2.62,.42,j%2?0xc5312c:0x9d231f,42)
    if(i%2){
      box(p,a+k/2,front+.03,1.5,.14,3.75,1.15,0x35302c,30)
      face(a+k/2-.62,a+k/2+.62,front+.12,3.85,.95,0x6a5f55,29)
      box(p,a+k/2,front+.1,1.7,.26,3.62,.12,0x5d4a3d,30)
    }
    if(i%3===2)yield
  }
  box(p,u,front+.2,w,.5,3.04,.13,0x7b5a48,30)
  yield* civic.openShrine(b,shrine,d&&rich)
  for(const s of [-1,1]){
    // Black stone lions on stepped plinths.
    box(p,s*4.7,12.6,1.3,1.7,.23,.24,0x3d3b39,53);box(p,s*4.7,12.6,1.05,1.4,.47,.42,0x35332f,53);box(p,s*4.7,12.6,1.2,1.55,.89,.12,0x3d3b39,53)
    if(d)yield
    carve(b,s<0?'singha':'singhini',p(4.7*s,12.6),1.01,p.a,1.15,0x34322f,53,d?0:2)
    if(d)yield
  }
  civic.recumbent(b,frame(0,13),d)
  for(const [i,j,a,col] of sellers)civic.flowerSeller(b,frame(i,j,a),col,d&&rich)
  if(!d)return
  yield
  // Vermilion-smeared stones and the great bell in its frame.
  for(const [i,j] of [[-5.6,8.4],[-5.6,6.6],[5.6,7.6]]){
    b.lathe(...p(i,j),[[.5,.23],[.5,.33],[.36,.33],[.3,.62],[.2,.86],[0,.95]],0x5b5450,53,12)
    b.blob(...p(i,j+.24),.66,.13,.13,.09,red,42,7)
  }
  for(const s of [-1,1])box(p,-6.8+s*.8,11.7,.26,.26,.23,2.5,0xd98634,42)
  box(p,-6.8,11.7,2.3,.4,2.7,.28,0xd98634,42)
  b.lathe(...p(-6.8,11.7),[[.46,1.35],[.47,1.42],[.33,1.62],[.27,2],[.12,2.15],[.05,2.4],[.05,2.7]],0xa57d45,56,16)
}
export const bhadrakali={name:'Bhadrakali Temple',ne:'भद्रकाली मन्दिर',at:p(0,0),radius:29,ids:[193705372,342674779],solids,
  visitors:[visitor(p(2.2,14.6),2.9,'listen'),visitor(p(-7.6,10.8),2.2,'talk'),visitor(p(-2,7.6),2.5,'listen','M03'),visitor(p(9.4,10.2),3.4,'talk')],draw:withStatues(draw,30000),
  floor(x,z){return ((x-767)/27)**2+((z-739.5)/16)**2<=1?.23:null},
  trees:[[-15,8,'pipal',1.1],[13,12.4,'camphor',.8],[-21,-4,'ashoka',.91],[19,-7,'pipal',.9],[20,6,'shrub',1.12]].map(([x,z,k,s])=>[...p(x,z),k,s,.23]),
  stops:[[766,754,'Lion gate']]}
