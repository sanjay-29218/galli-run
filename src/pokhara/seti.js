// The gorge of the Seti through the middle of the town, 6.9 km from above K. I. Singh Pul to
// below the Chorsanghu: a slot a few metres wide that the milky river has sawn tens of metres
// deep into the gravel plain. The mapped line and the room beside it come from seti-line.js.
// The relief already has the wide valleys; here the ground is opened along the line, the walls
// begin on whatever height it has there and go down to a river that only ever falls.
import {rise} from '../terrain.js'
import {line,spans} from './seti-line.js'
import {carve,opening,holds} from './holes.js'
import {growing,water,boulder,fern,vine,crag,noise,random,shade,blend,lerp,clamp,step} from './rock.js'
import {mist} from './mist.js'
const N=line.length/4,GAP=8,PART=20 // stations to a drawn part: 160 m
const at=i=>[line[i*4]*.1,line[i*4+1]*.1]
const over=spans.map(([a,b,c,d,w,k,i])=>{
  const x=a*.1,z=b*.1,dx=c*.1-x,dz=d*.1-z,l=Math.hypot(dx,dz)
  return {x,z,u:dx/l,v:dz/l,l,w:w*.1,k,i}
})
// Under a bridge deck, `more` metres beside it included.
const decked=(x,z,more=0)=>over.some(s=>{const a=x-s.x,b=z-s.z,t=a*s.u+b*s.v;return t>-more&&t<s.l+more&&Math.abs(b*s.u-a*s.v)<s.w/2+(s.k?1.75:.2)+more})
// How far out on a footbridge: 1 at its rails, null beside it.
const plank=(x,z)=>{for(const s of over)if(!s.k){const a=x-s.x,b=z-s.z,t=a*s.u+b*s.v,o=Math.abs(b*s.u-a*s.v)/(s.w/2);if(t>-1&&t<s.l+1&&o<1.25)return o}return null}
let river=null,levelled=false
// The line and its openings alone. Safe while the modules load, before the relief is there.
export function shape(){
  if(river)return river
  const st=Array.from({length:N},(_,i)=>{
    const p=at(i),a=at(Math.max(0,i-1)),b=at(Math.min(N-1,i+1)),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1
    const nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l,L=line[i*4+2]*.1,R=line[i*4+3]*.1
    return {x:p[0],z:p[1],nx,nz,L,R,l:[p[0]-nx*L,p[1]-nz*L],r:[p[0]+nx*R,p[1]+nz*R]}
  })
  const holes=[],cells=new Map()
  for(let i=1;i<N;i++){
    const a=st[i-1],b=st[i]
    holes.push(opening([a.l,b.l,b.r,a.r],true))
    for(let x=Math.floor((Math.min(a.x,b.x)-16)/32);x<=Math.floor((Math.max(a.x,b.x)+16)/32);x++)for(let z=Math.floor((Math.min(a.z,b.z)-16)/32);z<=Math.floor((Math.max(a.z,b.z)+16)/32);z++){
      const k=x*8192+z
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(i)
    }
  }
  // Nearest point of the river: station, share of the way to the next, metres to the right.
  function near(x,z){
    const list=cells.get(Math.floor(x/32)*8192+Math.floor(z/32))
    if(!list)return null
    let best=null,d2=256
    for(const i of list){
      const a=st[i-1],b=st[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)),u=x-a.x-dx*t,v=z-a.z-dz*t,d=u*u+v*v
      if(d<d2){d2=d;best={i:i-1,t,o:Math.sqrt(d)*(dx*v-dz*u<0?-1:1)}}
    }
    return best
  }
  const holeAt=(x,z)=>{const list=cells.get(Math.floor(x/32)*8192+Math.floor(z/32));return !!list&&list.some(i=>holds(holes[i-1],x,z))}
  return river={st,holes,near,holeAt}
}
// How deep the river has sawn below the terrace, in metres: column five of data/pokhara/seti-rim.json.
export function incision(i){
  const e=Math.min(1,i/30,(N-1-i)/30)
  return (34+8.5*Math.cos((line[i*4+1]+23000)/8100)+3.2*Math.sin(i*4/117))*e*e*(3-2*e)
}
// The relief already has part of that in its dips. Two fifths on top of it leave walls of 11 to 55 m;
// all of it would dig 80 m where the plain stands high between two dips.
const SAWN=.4
export function seti(){
  const {st}=shape()
  if(levelled)return river
  levelled=true
  for(const s of st)s.bed=Math.min(rise(s.x,s.z),rise(...s.l),rise(...s.r))
  // The highest water that never runs uphill and nowhere falls faster than one in fourteen.
  let low=Infinity
  for(let i=0;i<N;i++)st[i].level=low=Math.min(low,st[i].bed-SAWN*incision(i))
  for(let i=N-2;i>=0;i--)st[i].level=Math.max(st[i+1].level,Math.min(st[i].level,st[i+1].level+GAP*.07))
  return river
}
// Ground of the gorge for whoever asks from height y. Null away from it and on the bridges.
function floor(x,z,y){
  if(x<1150||x>2900||z<-4600||z>1900)return null
  // The planks of a footbridge are ground of their own: no mapped lane has to carry them.
  if(!(y<-3)&&plank(x,z)!==null)return 0
  const g=seti(),n=g.near(x,z)
  if(!n)return null
  if(!g.holeAt(x,z))return Math.abs(n.o)<13&&!decked(x,z,1)?0:null
  if(!(y<-3)&&decked(x,z))return null
  return Math.min(-.3,lerp(g.st[n.i].level,g.st[n.i+1].level,n.t)-.35-rise(x,z))
}
export const gorge={
  box:[1150,-4600,2900,1900],carve,floor,
  holes:()=>seti().holes,
  dry(x,z){const n=seti().near(x,z);return !!n&&Math.abs(n.o)<15},
  torrent(x,z){return x>1150&&seti().holeAt(x,z)},
  barred(x,z,y){const o=y>-1&&x>1150?plank(x,z):null;return o!==null&&o>.62&&seti().holeAt(x,z)}
}

const PALE=0xe2dccd,WARM=0xd6c6aa,GREY=0xc4c2ba
// Daylight that still reaches a wall, by depth and by the width of the slot.
const day=(d,w)=>.60+.40*Math.exp(-d/(4.5*w))
// One part of the river. `m`: pieces per station.
function* draw(b,near,from,to){
  const {st}=seti(),m=near?4:1,nu=(to-from)*m
  const along=i=>{
    const f=from+i/m,k=Math.min(to-1,Math.floor(f)),t=f-k,a=st[k],c=st[k+1],q=s=>lerp(a[s],c[s],t)
    const L=[lerp(a.l[0],c.l[0],t),lerp(a.l[1],c.l[1],t)],R=[lerp(a.r[0],c.r[0],t),lerp(a.r[1],c.r[1],t)]
    const w=Math.hypot(R[0]-L[0],R[1]-L[1])||1
    return {f,L,R,w,u:[(R[0]-L[0])/w,(R[1]-L[1])/w],mid:[(L[0]+R[0])/2,(L[1]+R[1])/2],level:q('level')}
  }
  const S=Array.from({length:nu+1},(_,i)=>along(i))
  let deep=1
  for(const s of S)for(const q of [s.L,s.R])deep=Math.max(deep,rise(...q)-s.level)
  const rows=near?clamp(Math.round(deep/1.9),6,24):clamp(Math.round(deep/9),2,5),lipRows=near?3:1
  const halves=S.map(s=>[0,0])
  for(const side of [-1,1]){
    const lines=S.map((s,i)=>{
      const rim=side<0?s.L:s.R,top=rise(...rim),h=top-s.level,o=[s.u[0]*side,s.u[1]*side]
      const under=decked(...rim,2.5)?1:0
      // Shallow reaches have banks, deep ones a slot that widens below.
      const open=lerp(-Math.min(1.6,s.w*.22),1.3+.5*noise(s.f*.21,side*4,1),step(2,11,h))
      return {rim,top,h,o,under,open}
    })
    const nv=rows+lipRows
    const place=(i,j)=>{
      const s=S[i],l=lines[i]
      if(j<lipRows){
        // A lip of trodden stone laid over the cut edge of the ground.
        const e=near?[1.25,.55,.06][j]:.8,p=[l.rim[0]+l.o[0]*e,l.rim[1]+l.o[1]*e]
        const up=near?[-.06,.10+.07*noise(p[0],2,p[1]),.05][j]:.0
        return [p[0],rise(...p)+(l.under?Math.min(-.05,up-.12):up),p[1]]
      }
      // Closer rows where people look from: the first metres under the rim.
      const t=((j-lipRows)/rows)**(near&&l.h>18?1.75:1),y=j===lipRows?l.top-.12:lerp(l.top-.12,s.level-.7,t),d=l.top-y
      const X=l.rim[0]-l.o[0],Z=l.rim[1]-l.o[1]
      // Old floods have left scooped hollows one above the other, with noses of hard rock between.
      const cup=.95*noise(X*.085,y*.16+side*7,Z*.085)+.35*noise(X*.23,y*.33,Z*.23)
      const e=l.open*step(.04,.75,t)-(cup+crag(X,y,Z,{bed:near?2.6:7,ledge:near?1.15:.2,bulge:near?.7:.4,joints:.3}))*step(0,2.2,d)*Math.min(1,l.h/8)*Math.min(1,s.w/9)
      const at=Math.max(e,1.1-s.w/2)
      if(j===nv)halves[i][side<0?0:1]=s.w/2+at
      return [l.rim[0]+l.o[0]*at,y,l.rim[1]+l.o[1]*at]
    }
    // Rows run down; the front of the sheet has to face the river.
    const turn=side<0?i=>i:i=>nu-i
    yield* growing(b,nu,nv,(i,j)=>place(turn(i),j),(i,j,p)=>{
      const k=turn(i),s=S[k],l=lines[k],d=Math.max(0,l.top-p[1]),tone=noise(p[0]*.07,p[1]*.35,p[2]*.07)
      const dark=day(d,s.w)*(j<=lipRows?1:.96),wetFoot=step(4.5,0,p[1]-s.level)
      const c=blend(tone>0?PALE:GREY,WARM,clamp(.35+tone*.6))
      const moss=j<lipRows?.75:lerp(.78,.16,step(1,17,d))+.42*noise(p[0]*.09,p[1]*.10,p[2]*.09)-.5*wetFoot
      return [shade(c,dark),clamp(.25+.35*noise(p[0]*.13,7,p[2]*.13)+.7*wetFoot),l.under?-.6:moss]
    })
    if(!near)continue
    yield
    // What grows on the damp walls.
    for(let i=1;i<nu;i++){
      const r=(n)=>random(from*97+i*13+(side>0?5000:0),n),l=lines[i],s=S[i]
      if(l.h<1.5||l.under)continue
      const yaw=Math.atan2(-l.o[0],-l.o[1]),light=d=>day(d,s.w)
      for(let k=0;k<2;k++)if(r(1+k*20)<.72){
        const j=lipRows+1+Math.floor(r(2+k*20)**1.4*Math.min(rows-1,12)),p=place(i,j)
        if(p[1]>s.level+1)fern(b,p[0]-l.o[0]*.05,p[1],p[2]-l.o[1]*.05,.45+.65*r(3+k*20),yaw,i+k*31,{light:light(l.top-p[1]),n:8})
      }
      if(r(4)<.68)vine(b,l.rim[0]-l.o[0]*.18,l.top+.06,l.rim[1]-l.o[1]*.18,Math.min(l.h*.6,2+6.5*r(5)**1.5),yaw,i,{n:4,wide:2.3,fine:true,light:.8})
    }
  }
  yield
  // The river: grey-white with the lime it carries, white where it is squeezed or drops.
  const drop=i=>clamp((S[Math.max(0,i-1)].level-S[Math.min(nu,i+1)].level)/(GAP/m*2)/.05)
  const nw=near?6:2
  water(b,nw,nu,(j,i)=>{
    const s=S[i],a=halves[i][0]+.9,c=halves[i][1]+.9,o=lerp(-a,c,j/nw),e=1-Math.abs(j/nw*2-1)
    const y=s.level+(near?.16*noise(s.mid[0]*.35+o*.4,s.mid[1]*.35,3)*(1+drop(i))+.10*e:0)
    return [s.mid[0]+s.u[0]*o,y,s.mid[1]+s.u[1]*o]
  },(j,i)=>{
    const s=S[i],top=rise(...s.mid),d=top-s.level,narrow=step(11,5,halves[i][0]+halves[i][1])
    const riffle=step(.05,.6,noise(s.f*.45,4,8))
    return [.16+.42*drop(i)+.16*narrow+.26*riffle+(j%nw?0:.16),1.1+1.5*drop(i)+.7*narrow,.80*day(Math.max(0,d),s.w)+.10]
  })
  if(near){
    for(let i=1;i<nu;i+=2){
      const r=n=>random(from*31+i,n+60),s=S[i],side=r(1)<.5?0:1,o=(side?1:-1)*halves[i][side]*(.62+.4*r(2)),k=.35+1.1*r(3)**2
      if(r(4)<.72)boulder(b,s.mid[0]+s.u[0]*o,s.mid[1]+s.u[1]*o,s.level-.35*k,k*1.2,k*.8,k,{seed:from+i*7,tint:shade(GREY,day(rise(...s.mid)-s.level,s.w)*.92),wet:.9,moss:-.2,n:9})
    }
    const puffs=[]
    for(let i=m;i<nu;i+=m*3){const s=S[i];if(rise(...s.mid)-s.level>9)puffs.push([s.mid[0],s.mid[1],s.level-rise(...s.mid)+.4,.6+.5*drop(i),2.4])}
    mist(b,'seti'+from,puffs)
  }
}
// Drawn in parts of 160 m, each streaming by itself.
export const parts=[]
for(let i=0;i+1<N;i+=PART){
  const from=i,to=Math.min(N-1,i+PART)
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
  for(let k=from;k<=to;k++){const [x,z]=at(k);x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
  parts.push({name:'Seti gorge',at:[(x0+x1)/2,(z0+z1)/2],radius:Math.hypot(x1-x0,z1-z0)/2+16,near:70,far:1900,decor:true,flood:[0,0],draw:Object.assign((b,near)=>{for(const _ of draw(b,near,from,to));},{steps:(b,near)=>draw(b,near,from,to)})})
}
// The slot is hidden under its own wood: broad crowns lean out from both rims until they nearly
// touch, bamboo and shrubs fill the gaps, and bushes hang on the ledges below the edge. Only the
// bridges and the parks beside them look down on the water. The baked room keeps all of it two
// metres off streets and houses; big trunks ask for more.
export const rimGreen=[]
const parks=[[2040,-3984,34],[2338,-1003,26]]
for(let i=1;i<N-1;i++)for(const s of [0,1]){
  const p=at(i),a=at(i-1),c=at(i+1),l=Math.hypot(c[0]-a[0],c[1]-a[1])||1,nx=-(c[1]-a[1])/l*(s?1:-1),nz=(c[0]-a[0])/l*(s?1:-1),room=line[i*4+2+s]*.1
  const deep=incision(i)*.8,view=parks.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<q[2])
  const put=(along,out,kind,size,y=0,clear=2.5)=>{
    const x=p[0]+nx*(room+out)+(c[0]-a[0])/l*along,z=p[1]+nz*(room+out)+(c[1]-a[1])/l*along
    if(!decked(x,z,clear))rimGreen.push([x,z,kind,size,y])
  }
  for(let k=0;k<3;k++){
    const r=n=>random(i*6+s*3+k,n+300),t=(k-1)*2.7+1.6*(r(1)-.5)
    if(r(2)<(view?.3:.82))put(t,.7+.9*r(3),'shrub',.9+1.3*r(4))
    // On the wall: half in the rock, so only the leaves show.
    const down=2+r(6)**1.6*13
    if(deep>9&&down<deep*.6&&r(5)<.8)for(let m=0;m<3;m++)put(t+(m-1)*1.15+1.1*(r(m+40)-.5),-.2-.45*r(m+50),'shrub',.5+.85*r(m+60)**1.5,-down-2.2*r(m+70),1)
  }
  if(view)continue
  const r=n=>random(i*2+s,n+340)
  // A trunk every ten metres or so; where the room was cut short a house or a street is near.
  if(r(1)<.80&&room>4.6)put(6*(r(2)-.5),.9+.6*r(3),r(4)<.62?'camphor':r(4)<.80?'bamboo':r(4)<.92?'silkoak':'jacaranda',.78+.5*r(5),-.1,6)
  else if(r(6)<.5)put(4*(r(2)-.5),.8,'bamboo',.6+.3*r(5),-.1,5)
}
// Within 28 m of the river, but behind the rim: ground the town leaves to the wood.
const wide=new Map()
export function beside(x,z){
  if(x<1650||x>2700||z<-4100||z>1850)return false
  if(!wide.size)for(let i=0;i<N;i++){const [u,v]=at(i);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const k=(Math.floor(u/32)+a)*8192+Math.floor(v/32)+b;if(!wide.has(k))wide.set(k,[]);wide.get(k).push(i)}}
  const list=wide.get(Math.floor(x/32)*8192+Math.floor(z/32));if(!list)return false
  let d=1e9,n=0
  for(const i of list){const [u,v]=at(i),q=(u-x)**2+(v-z)**2;if(q<d){d=q;n=i}}
  return d<784&&d>(Math.max(line[n*4+2],line[n*4+3])*.1+2.6)**2&&!parks.some(q=>Math.hypot(x-q[0],z-q[1])<q[2])&&!decked(x,z,6)
}
export {over as crossings,decked}
