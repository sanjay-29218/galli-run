import {inflateSync} from 'fflate'
import {plots} from './plots-map.js'
import {mix} from './houses-plan.js'
import {oldTown} from './towns.js'
import {tint} from './batch.js'
import {faces,starts} from './houses-map.js'
import {rowPiece,card} from './crops.js'
// What stands on the ground that the map leaves empty between the houses. scripts/plots.mjs
// finds the free rectangles; what each becomes follows from its size and its place, so nothing
// but the rectangle is stored. Collision and drawing read the same pieces (`stuff`).
export const YARD=0,GARDEN=1,WASTE=2,BUILDER=3,SHED=4,COURT=5,PARKING=6,CORNER=7
const key=(i,j)=>i*8192+j,tiles=new Map(),made=new Map()
let cols=null
export function kindOf(w,d,s,old,front){
  const area=4*w*d,r=(s>>>3)%100,pick=list=>{for(const [n,k] of list)if(r<n)return k}
  if(front)return pick(area>=34&&Math.min(w,d)>=2.1?[[40,COURT],[62,YARD],[80,PARKING],[100,CORNER]]:[[45,CORNER],[75,COURT],[100,PARKING]])
  if(area>=34&&Math.min(w,d)>=2.1)return pick(old?[[22,YARD],[46,COURT],[70,GARDEN],[84,WASTE],[93,BUILDER],[100,PARKING]]
    :[[36,YARD],[56,GARDEN],[79,WASTE],[90,BUILDER],[100,PARKING]])
  if(area>=13&&Math.min(w,d)>=1.25)return pick(old?[[16,SHED],[38,GARDEN],[52,BUILDER],[74,COURT],[88,CORNER],[100,WASTE]]
    :[[24,SHED],[44,GARDEN],[62,BUILDER],[70,COURT],[84,CORNER],[93,WASTE],[100,PARKING]])
  return pick([[36,CORNER],[56,BUILDER],[80,GARDEN],[100,WASTE]])
}
function ensure(){
/*city*/  if(globalThis.POKHARA)return false
/*end*/
  if(cols)return true
  const raw=plots?inflateSync(Uint8Array.fromBase64?Uint8Array.fromBase64(plots):Uint8Array.from(atob(plots),c=>c.charCodeAt(0))):globalThis.galliPack?.plotsMap
  if(!raw)return false
  const [m,n]=new Uint32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+8)),at=8+4*m
  cols=[0,1,2,3,4].map(k=>raw.subarray(at+k*n,at+k*n+n))
  for(let k=0,t=0,first=0;k<m;k++){
    const o=8+4*k,count=raw[o+3]
    t+=raw[o]|raw[o+1]<<8|raw[o+2]<<16
    tiles.set(t-(1<<20),[first,count]);first+=count
  }
  return true
}
function plot(i,j,n){
  const x=i*64+cols[0][n]/4,z=j*64+cols[1][n]/4,front=cols[2][n]>127,a=(cols[2][n]&127)*Math.PI/64,w=cols[3][n]/4,d=cols[4][n]/4
  const s=mix(cols[0][n]*7919+cols[1][n]*104729+Math.imul(i,139117)+Math.imul(j,285161)+cols[2][n]),old=oldTown(x,z)
  const kind=kindOf(w,d,s,old,front)
  // The survey leaves 1 m between adjacent plots. Set the walls back from
  // both boundaries so a walker can turn the corner to reach either gate.
  const inset=kind===YARD?.35:0
  return {x,z,a,u:Math.cos(a),v:Math.sin(a),w:w-inset,d:d-inset,s,old,front,kind}
}
export const plotted=(i,j)=>ensure()&&(tiles.has(key(i,j))||i>=6&&i<=7&&(j===-1||j===-2))
export function plotsIn(i,j){
  if(!ensure())return []
  const id=key(i,j),known=made.get(id)
  if(known)return known
  const [first,count]=tiles.get(id)??[0,0],out=[]
  for(let n=first;n<first+count;n++)out.push(plot(i,j,n))
  if(made.size>900)made.clear()
  made.set(id,out);return out
}
// Whether a trunk or a crop would stand in the middle of something. Yards, gardens and
// waste ground take trees.
export function onPlot(x,z,r=0){
  if(!ensure())return false
  const i=Math.floor(x/64),j=Math.floor(z/64)
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
    if(x<a*64-9||x>a*64+73||z<b*64-9||z>b*64+73)continue
    for(const p of plotsIn(a,b)){
      if(p.kind<=WASTE)continue
      if(Math.abs((x-p.x)*p.u+(z-p.z)*p.v)<p.w+r&&Math.abs((z-p.z)*p.u-(x-p.x)*p.v)<p.d+r)return true
    }
  }
  return false
}
const at=(P,p,q)=>[P.x+P.u*p-P.v*q,P.z+P.v*p+P.u*q]
const quad=(P,p,q,w,d)=>[at(P,p-w,q-d),at(P,p+w,q-d),at(P,p+w,q+d),at(P,p-w,q+d)]
// The gate of a walled yard: [middle, half width], in the wall that looks at the street.
function gate(P){
  const g=P.w>2.9?1.35:.86,room=P.w-g-.45
  return [room*(((P.s>>>9)%7)/3-1),g]
}
const T=.12
// Everything solid on a plot as [kind, across, along, half width, half depth, height, seed].
export function stuff(P){
  const {w,d,s,kind,old}=P,out=[],add=(what,p,q,a,b,h)=>out.push([what,p,q,a,b,h,mix(s+out.length*77)])
  const stack=(p,q,a=.62+(s%3)*.12)=>add('bricks',p,q,a,.42,.55+(s>>>4)%4*.14)
  if(kind===YARD){
    // Against the back wall, away from the gate.
    const side=s&1?1:-1,use=(s>>>5)%5
    if(use===2&&d>2.6)stack(side*(w-1.9),-d+.8,Math.min(1.6,w-1.1))
    else if(use===3&&w>2.6)add('tank',side*(w-.95),-d+.95,.5,.5,1.75)
    else if(use===4&&w>3.4&&d>3)add('shed',side*(w-1.75),-d+1.45,1.45,1.15,2.15)
  }else if(kind===BUILDER){
    const m=Math.min(w,d)
    if(m>1.6)stack(-w+1.7,-d+.8,Math.min(1.5,w-.8))
    else stack(0,0)
  }else if(kind===SHED)add('shed',0,0,Math.min(w-.3,2.3),Math.min(d-.3,1.7),2.05+(s>>>7)%4*.12)
  else if(kind===COURT){
    const big=Math.min(w,d)>2,what=old?['well','chaitya','tulsi','tap','chaitya','tulsi'][(s>>>6)%6]:['tulsi','tap','tank','tulsi'][(s>>>6)%4]
    if(what==='well')add('well',0,0,.8,.8,.72)
    else if(what==='chaitya')add('chaitya',0,0,big?.85:.5,big?.85:.5,big?1.9:1.3)
    else if(what==='tulsi')add('tulsi',0,big?-.4:0,.36,.36,.92)
    else if(what==='tank')add('tank',w-.8,-d+.8,.5,.5,1.75)
    else add('tap',0,-d+.5,.26,.2,1.0)
  }else if(kind===CORNER){
    const what=(s>>>6)%4
    if(what===0)add('tank',0,-d+.62,.5,.5,1.75)
    else if(what===1)add('wood',0,-d+.45,Math.min(w-.1,1.3),.36,.8+(s>>>8)%3*.18)
    else if(what===2)stack(0,-d+.5)
  }
  return out
}
// Called while the collision index is made, for the whole valley at once: one outline a plot,
// the things against the back wall of a yard included, and nothing made for the rest.
export function plotSolids(block){
/*city*/  if(globalThis.POKHARA)return
/*end*/
  for(const [x,z,X,Z] of ARMY){const L=Math.hypot(X-x,Z-z),u=(X-x)/L*.15,v=(Z-z)/L*.15;block([[x+v,z-u],[X+v,Z-u],[X-v,Z+u],[x-v,z+u]],{b:{2:Math.round(ARMY_H*10)}})}
  block([[441.5,-45.5],[444.5,-45.5],[444.5,-42.5],[441.5,-42.5]],{b:{2:92}})
  for(const k of [0,1])block([[454.9+k*9,-24.1-k*.9],[455.1+k*9,-24.1-k*.9],[455.1+k*9,-23.9-k*.9],[454.9+k*9,-23.9-k*.9]],{b:{2:24}})
  if(!ensure())return
  for(const [id,[first,count]] of tiles){
    const i=Math.round(id/8192),j=id-i*8192
    for(let n=first;n<first+count;n++){
      const P=plot(i,j,n)
      if(P.kind===GARDEN||P.kind===WASTE||P.kind===PARKING)continue
      const list=stuff(P)
      if(P.kind===YARD){
        const [m,g]=gate(P),{w,d}=P,back=[]
        for(const [,p,q,a,b] of list){const l=Math.max(-w+T,p-a),r=Math.min(w-T,p+a);back.push([l,-d+T],[l,q+b],[r,q+b],[r,-d+T])}
        block([[m+g,d-T],[m+g,d+T],[w+T,d+T],[w+T,-d-T],[-w-T,-d-T],[-w-T,d+T],[m-g,d+T],[m-g,d-T],[-w+T,d-T],[-w+T,-d+T],...back,[w-T,-d+T],[w-T,d-T]]
          .map(([p,q])=>at(P,p,q)),{b:{2:Math.round(wallHeight(P)*10)}})
      }else for(const [,p,q,a,b,h] of list)block(quad(P,p,q,a,b),{b:{2:Math.round(h*10)}})
    }
  }
}
// The army's ground east of Asan, mapped as closed ground without buildings: a wall with two
// gates, a worn parade ground, trees along the wall. Straight runs, clear of houses and lanes.
const ARMY=[[405.2,-49.6,404.6,-33],[404.4,-28.2,403.9,-10],[403.9,-10,478.7,-1.1],[478.7,-1.1,481.6,-24],[482.3,-29.4,490.3,-95.2],[490.3,-95.2,466.6,-97.6],[466.6,-97.6,464.2,-75.7],[464.2,-75.7,449.6,-77.4]]
const ARMY_H=2.1
export const armyTrees=[[409,-37,'camphor',.9],[408,-22,'silkoak',.95],[411,-13.5,'jacaranda',.9],[424,-11.5,'camphor',1],[438,-10,'jacaranda',.95],[452,-8.4,'camphor',.9],[466,-6.6,'pipal',.8],[474.5,-14,'silkoak',1],
  [478,-39,'camphor',.95],[480,-53,'jacaranda',1],[482,-67,'silkoak',.95],[484,-81,'camphor',1],[478,-90,'jacaranda',.85],[469.5,-86,'bottlebrush',.9],[458,-71,'camphor',.85],[424,-56,'bottlebrush',.9]]
function army(b,i,j,lod){
  if(i<6||i>7||j<-2||j>-1)return
  const own=(x,z)=>Math.floor(x/64)===i&&Math.floor(z/64)===j,put=(p,q,w,d,y,h,c,a,id=50,top=49)=>own(p,q)&&b.box(p,q,w,d,y,h,c,a,id,top)
  for(const [x,z,X,Z] of ARMY){
    const L=Math.hypot(X-x,Z-z),n=Math.ceil(L/9),a=Math.atan2(Z-z,X-x)
    for(let k=0;k<n;k++){
      const t=(k+.5)/n,p=x+(X-x)*t,q=z+(Z-z)*t
      if(!own(p,q))continue
      const u=Math.cos(a)*L/n/2,v=Math.sin(a)*L/n/2,e=T/Math.hypot(u,v),s=[[p-u,q-v],[p+u,q+v]]
      for(const k of [-1,1]){
        const [f,g]=s.map(([x,z])=>[x-v*e*k,z+u*e*k]),l=L/n/2
        b.cut([[...f,-.1,0,.3],[...g,-.1,l,.3],[...g,.6,l,0],[...f,.6,0,0]],0xa8604a,50)
        b.cut([[...f,.6,0,.75],[...g,.6,l,.75],[...g,ARMY_H,l,0],[...f,ARMY_H,0,0]],0xefe3c8,50)
      }
      b.box(p,q,L/n+.02,.36,ARMY_H-.01,.09,0xb9b2a4,a,49,49)
      if(lod){const [f]=s;b.box(...f,.34,.34,-.05,ARMY_H+.3,0xefe3c8,a,50,49);for(const k of [-1,1])b.beam(...s.map(([x,z])=>[x-v*e*k*.6,z+u*e*k*.6]),ARMY_H+.36,ARMY_H+.36,.022,0x4a4a48);}
    }
  }
  // Flagpole on its plinth, a net, whitewashed stones along the way between the gates.
  put(443,-44,3,3,-.02,.22,0xd8d2c4,.1,49,48);put(443,-44,1.5,1.5,.2,.25,0xf0ece2,.1,50,49)
  if(own(443,-44)){
    b.drum(443,-44,.4,.06,9.2,0xe8e8e4,42,.035,8)
    for(const [y,k] of [[9.3,1],[8.75,.8]])b.quad([[[443.04,-44],y-.62*k],[[443.04+.95*k,-43.9],y-.62*k],[[443.04+.95*k,-43.9],y-.6*k],[[443.04,-44],y]],0xc21f3a,42)
  }
  if(!lod)return
  for(const k of [0,1])put(455+k*9,-24-k*.9,.09,.09,0,2.4,0x5a6a72,0,42,42)
  if(own(459.5,-24.5))for(let k=0;k<5;k++)b.quad([[[455,-24],1.45+k*.23],[[464,-24.9],1.45+k*.23],[[464,-24.9],1.47+k*.23],[[455,-24],1.47+k*.23]],0xe6e6e0)
  for(let k=0;k<=30;k++)for(const s of [-1,1]){const t=k/30,x=406.5+t*73.5,z=-30.6+t*3.9+s*2.3;put(x,z,.3,.2,-.03,.16,0xf0ede4,k%5*.3,42,42)}
}
function armyGround(b,i,j){
  if(i!==6||j!==-1)return
  // A worn way between the gates, and the parade ground.
  for(let k=0;k<8;k++){
    const p=k/8,e=(k+1)/8,x=t=>404.9+77*t,z=t=>-30.5+3.8*t
    for(const [o,q,u,v] of [[-2.6,-1.2,0,1],[-1.2,1.2,1,1],[1.2,2.6,1,0]])
      b.cut([[x(p),z(p)+o,.02,u,1],[x(e),z(e)+o,.02,u,1],[x(e),z(e)+q,.02,v,1],[x(p),z(p)+q,.02,v,1]],0xe9e1d4,121)
  }
  patch(b,{x:445,z:-44,u:.994,v:.108,s:77},0xd9d6cf,2,.016,18,10)
}
const wallHeight=P=>P.old?1.25+(P.s%5)*.13:1.55+(P.s%5)*.13
const plaster=[0xe9dcc6,0xd9d2c0,0xe2c9a4,0xcfd3c8,0xdcb9a0,0xd6dbe0]
function finish(P){
  const r=(P.s>>>12)%10
  if(P.old)return r<7?[59,0xc9b8ac]:r<9?[53,0xd8d0c2]:[50,plaster[P.s%6]]
  return r<4?[59,0xd6c8bc]:r<7?[50,plaster[P.s%6]]:r<9?[49,0xc9c6bd]:[57,[0x9fb0b4,0xb58d78,0x8fa7bd][P.s%3]]
}
// The ground of a plot (id 121 of the ground shader): a skirt that melts into the earth round
// it, unless walls hold the edge. `what`: 0 grass, 1 soil, 2 gravel, 3 concrete.
function patch(b,P,c,what,h,W=P.w,D=P.d,held=false){
  const put=(p,q,k)=>[...at(P,p,q),h,k,what+(P.old?4:0)]
  if(held)return b.cut([[-W,-D],[W,-D],[W,D],[-W,D]].map(([p,q])=>put(p,q,1)),c,121)
  const n=Math.max(8,Math.min(14,Math.round((W+D)*1.3))),out=[],inn=[]
  for(let k=0;k<n;k++){
    const t=(k+.5)/n*2*Math.PI,C=Math.cos(t),S=Math.sin(t),r=(Math.abs(C)**5+Math.abs(S)**5)**-.2*(1-.12*(mix(P.s+k*13)&255)/255)
    out.push(put(C*r*(W+.6),S*r*(D+.6),0));inn.push(put(C*r*Math.max(.3,W-.7),S*r*Math.max(.3,D-.7),1))
  }
  for(let k=0;k<n;k++){const e=(k+1)%n;b.cut([out[k],out[e],inn[e],inn[k]],c,121)}
  b.cut(inn,c,121)
}
function paved(b,P,W,D,c,id,scale){b.cut([[-W,-D],[W,-D],[W,D],[-W,D]].map(([p,q])=>{const e=at(P,p,q);return [...e,.02,e[0]/scale,e[1]/scale]}),c,id)}
const court=P=>[Math.min(P.w,3.2+(P.s>>>18&3)*.5),Math.min(P.d,3+(P.s>>>20&3)*.4)]
// Lies in the wide ground mesh, so it is there at every distance and from the air.
export function plotGround(b,i,j){
/*city*/  if(globalThis.POKHARA)return
/*end*/
  armyGround(b,i,j)
  for(const P of plotsIn(i,j)){
    const {s,kind,old,w,d}=P,shade=.88+((s>>>16)&15)*.014
    if(kind===YARD){
      const use=(s>>>5)%5
      patch(b,P,tint(use===0?0xb2a79a:0xf2f0ea,shade),use===3?3:use===1||use===4?0:1,.013,w-.05,d-.05,true)
    }else if(kind===GARDEN)patch(b,P,tint(0xa3978a,shade),1,.014)
    else if(kind===WASTE)patch(b,P,tint(0xfaf6ee,shade),0,.013)
    else if(kind===BUILDER)patch(b,P,tint(0xf6ecdc,shade),s&1?1:2,.012)
    else if(kind===COURT)old?paved(b,P,...court(P),tint(0xe0d5c8,shade),36,1.61):paved(b,P,...court(P),tint(0xc9c4ba,shade),60,2)
    else if(kind===PARKING&&!P.front)patch(b,P,tint(0xd8d4cc,shade),2,.012)
    else if(kind===SHED)patch(b,P,tint(0xe6dccd,shade),1,.012)
  }
}
function runs(P){
  const {w,d}=P,[m,g]=gate(P)
  return [[-w-T,-d,w+T,-d],[w,-d+T,w,d-T],[-w,-d+T,-w,d-T],[m+g,d,w+T,d],[-w-T,d,m-g,d]]
}
function walls(b,P,lod){
  const h=wallHeight(P),[id,c]=finish(P),tin=id===57,cap=P.old?0x8f7f75:0xb9b2a4
  for(const [p0,q0,p1,q1] of runs(P)){
    const L=Math.hypot(p1-p0,q1-q0)
    if(L<.12)continue
    const along=p1!==p0,t=tin?.03:T,box=along?[[p0,q0-t],[p1,q0-t],[p1,q0+t],[p0,q0+t]]:[[p0-t,q0],[p0+t,q0],[p0+t,q1],[p0-t,q1]]
    const ring=box.map(([p,q])=>at(P,p,q))
    for(let k=0;k<4;k++){
      const a=ring[k],e=ring[(k+1)%4],l=Math.hypot(e[0]-a[0],e[1]-a[1])
      if(l<.3&&!lod)continue
      const r=tin?1.1:2
      b.cut([[...a,-.05,0,h/r],[...e,-.05,l/r,h/r],[...e,h,l/r,0],[...a,h,0,0]],c,id)
    }
    if(tin)continue
    // A coping of concrete or tile stands out over both faces.
    const o=lod?.05:0,top=along?[[p0-o,q0-T-o],[p1+o,q0-T-o],[p1+o,q0+T+o],[p0-o,q0+T+o]]:[[p0-T-o,q0],[p0+T+o,q0],[p0+T+o,q1],[p0-T-o,q1]]
    const lid=top.map(([p,q])=>at(P,p,q)),H=h+(lod?.07:.01)
    b.cut(lid.map(q=>[...q,H,q[0]/2,q[1]/2]),cap,P.old?58:49)
    if(lod)for(let k=0;k<4;k++){const a=lid[k],e=lid[(k+1)%4];b.cut([[...a,h-.01,0,.1],[...e,h-.01,1,.1],[...e,H,1,0],[...a,H,0,0]],cap,49)}
  }
  if(!lod)return
  const [m,g]=gate(P),a=P.a
  for(const k of [-1,1])b.box(...at(P,m+k*(g+.02),P.d),.3,.3,-.05,h+.28,tin?0xb9b2a4:c,a,tin?49:id,49)
  if(g>1){
    // Two leaves of sheet steel, folded back into the yard.
    const iron=[0x3f5a4a,0x5a3830,0x37485a,0x55585a][P.s%4]
    for(const k of [-1,1]){
      const p=m+k*(g-.05),q=P.d-.1-g/2
      b.box(...at(P,p,q),.045,g*.94,.12,h-.2,iron,a,56,56)
      for(const y of [.16,h*.5,h-.16])b.box(...at(P,p-k*.03,q),.05,g*.96,y,.05,tint(iron,.6),a,40,40)
    }
  }else b.box(...at(P,m-g+.04,P.d-g*.9),.045,g*1.7,.1,h-.2,0x6b4a35,a,42,42)
}
// ---- the pieces ----
const leaves=[0x6f8f49,0x86a35a,0x5d7c45,0x9aa866]
// Fresh bricks, dry laid: courses with gaps, stepped down at one end, the top one half taken.
function bricks(b,P,[,p,q,w,d,h,s],lod){
  const step=w>.9?w*(.5+(s%4)*.12):0,put=(x,z,k,l,y,H,id=59)=>b.box(...at(P,x,z),k,l,y,H,0xdcc0ac,P.a,id,59)
  put(p-step/2,q,2*w-step,2*d,-.02,h-.06)
  if(step)put(p+w-step/2,q,step,2*d-.04,-.02,h*.55)
  if(!lod)return
  const n=Math.floor((2*w-step)/.25),m=Math.floor(2*d/.125)
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const r=mix(s+i*37+j*131);if(r%7<2+(i>n*.6?3:0))continue
    b.box(...at(P,p-w+.13+i*.25,q-d+.07+j*.125),.232,.112,h-.07,.07,tint(0xb9785c,.80+(r>>>16&15)*.024),P.a+((r>>>8&7)-3.5)*.012,42,42)
  }
  for(let k=0;k<8;k++){
    const r=mix(s+k*31),x=p-w-.1+(r&255)/255*(2*w+.4),z=q+d+.1+(r>>>8&255)/255*.5
    b.box(...at(P,x,z),.232,.112,-.02,.075,tint(0xb9785c,.75+(r>>>16&15)*.02),P.a+r%7*.4,42,42)
  }
}
// Loose stuff tipped from a cart: a steep crown, a foot that has run out, one side dug away.
function heap(b,P,p,q,r,h,c,id,lod){
  const [x,z]=at(P,p,q),n=lod?16:9,rows=[[1.02,-.04],[.90,.07],[.60,.50],[.26,.93],[0,1]],s=P.s
  const pt=(k,j)=>{
    const a=(k%n)/n*6.2832,e=mix(s+(k%n)*17),dug=Math.max(0,Math.cos(a-s%6))**3
    const R=r*rows[j][0]*(.86+.2*(e&255)/255+.1*Math.sin(a*2+s%5))*(1-.3*dug*(j<4)),y=h*rows[j][1]*(1+.12*Math.sin(a*3+s%7)*(j===2))
    return [[x+Math.cos(a)*R,z+Math.sin(a)*R*.86],y,[Math.cos(a)*.62,.9,Math.sin(a)*.62]]
  }
  for(let j=0;j<4;j++)for(let k=0;k<n;k++){
    const v=[pt(k,j),pt(k+1,j),pt(k+1,j+1),pt(k,j+1)]
    for(const i of j<3?[0,1,2,0,2,3]:[0,1,2])b.vert(v[i][0],v[i][1],c,id,v[i][0][0]/1.7,v[i][0][1]/1.7,j===3&&i>1?[0,1,0]:v[i][2])
  }
}
function tank(b,P,[,p,q,,,,s],lod){
  const [x,z]=at(P,p,q),c=[0x2c3134,0x2c3134,0x2f6ea8,0xd8b83a][s%4]
  b.box(x,z,1,1,-.02,.52,0xd8c4b4,P.a,59,49)
  b.lathe(x,z,[[.42,.5],[.46,.56],[.46,1.36],[.38,1.52],[.17,1.6],[.17,1.68],[0,1.68]].filter((_,k)=>lod||k!==0&&k!==5),c,42,lod?12:7)
  if(!lod)return
  for(const h of [.74,1.05])b.lathe(x,z,[[.46,h],[.485,h+.03],[.46,h+.06]],c,42,12)
  b.beam(at(P,p-.5,q+.3),at(P,p-.62,q+.3),.36,.36,.045,0xa87c45)
}
function shed(b,P,[,p,q,w,d,h,s],lod){
  const tin=s%3===0,id=tin?57:s%3===1?59:49,c=tin?[0xa9b4b2,0xb08a72,0x8aa3b5][s%5%3]:id===59?0xe3cdbd:0xcfcbc1,F=h,B=h-.32
  const o=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([a,e])=>at(P,p+a,q+e)),top=[B,B,F,F],r=tin?1.1:2
  for(let k=0;k<4;k++){const a=o[k],e=o[(k+1)%4],n=(k+1)%4,l=Math.hypot(e[0]-a[0],e[1]-a[1])/r;b.cut([[...a,-.05,0,h/r],[...e,-.05,l,h/r],[...e,top[n],l,0],[...a,top[k],0,0]],c,id)}
  // The sheets reach over the walls, higher at the front; stones and a tyre keep them down.
  const W=w+.28,D=d+.34,rise=.32/(2*d),rust=[0xa8aeac,0xa5745a,0x9d8f86,0x7f97a8][(s>>>4)%4]
  const roof=[[-W,-D],[W,-D],[W,D],[-W,D]].map(([a,e])=>[at(P,p+a,q+e),B+.05+(e+d)*rise])
  b.quad(roof.map(([a,y])=>[a,y+.03]),rust,57,W*1.5,D*1.5)
  b.quad([roof[3],roof[2],roof[1],roof[0]],tint(rust,.5),57,W*1.5,D*1.5)
  if(!lod)return
  b.quad([[roof[3][0],roof[3][1]-.05],[roof[2][0],roof[2][1]-.05],[roof[2][0],roof[2][1]+.03],[roof[3][0],roof[3][1]+.03]],tint(rust,.7),40)
  const door=(s&8?-1:1)*Math.max(0,w-.75),y=h-.28
  b.box(...at(P,p+door,q+d+.02),.86,.05,.02,Math.min(1.8,y),[0x4f6b75,0x6b4a35,0x7a3f33][s%3],P.a,42,42)
  b.box(...at(P,p+door+.3,q+d+.06),.03,.04,.9,.12,0x2b2a28,P.a)
  if(w>1.3)b.box(...at(P,p-Math.sign(door||1)*w*.45,q+d+.015),.6,.04,1.05,.5,0x2d2f30,P.a,42,42)
  for(let k=0;k<4;k++){const r=mix(s+k*51),a=-W*.7+(r&255)/255*W*1.4,e=-D*.7+(r>>>8&255)/255*D*1.4;b.blob(...at(P,p+a,q+e),B+.13+(e+d)*rise,.12,.07,.1,0x9a9184,43,6)}
}
function well(b,P,[,p,q],lod){
  const [x,z]=at(P,p,q)
  b.lathe(x,z,[[1.05,0],[1.05,.1],[.8,.1],[.8,.72],[.62,.74],[.62,.2]],0xd3c6b8,53,lod?14:8)
  if(!lod)return
  b.drum(x,z,.18,.62,.02,0x26302e,42,.62,14)
  b.drum(...at(P,p+.95,q+.45),.1,.13,.24,0x2f62a0,42,.16,8)
}
function chaitya(b,P,[,p,q,w,,h,s],lod){
  const [x,z]=at(P,p,q),k=h/1.9,stone=s%3?0xcbc4b6:0xf0ece2,id=s%3?53:51
  b.box(x,z,2*w,2*w,-.02,.24*k+.02,0xd9bfae,P.a,59,54);b.box(x,z,1.5*w,1.5*w,.24*k,.2*k,stone,P.a,id,id)
  b.box(x,z,1.05*w,1.05*w,.44*k,.34*k,stone,P.a,id,id);b.box(x,z,1.3*w,1.3*w,.78*k,.07*k,stone,P.a,id,id)
  b.lathe(x,z,[[.52*w,.85*k],[.54*w,.98*k],[.44*w,1.18*k],[.2*w,1.3*k],[.12*w,1.32*k]],stone,id,lod?12:6)
  b.box(x,z,.3*w,.3*w,1.3*k,.13*k,stone,P.a,id,id);b.lathe(x,z,[[.17*w,1.43*k],[.02,1.84*k],[0,1.9*k]],0xe0b04a,56,lod?8:5)
  if(!lod)return
  for(let t=0;t<4;t++){const a=P.a+t*Math.PI/2,X=x+Math.sin(a)*.53*w,Z=z+Math.cos(a)*.53*w;b.box(X,Z,.34*w,.05,.5*k,.22*k,0x4a3a33,-a,42,42)}
  // Vermilion, marigolds and rice of the morning.
  for(let t=0;t<9;t++){const r=mix(s+t*19);const e=p-.4*w+(r&255)/255*.8*w,f=q+w*.86,o=.028+(r>>>8&3)*.006;b.quad([[at(P,e-o,f-o),.25*k],[at(P,e+o,f-o),.25*k+.02],[at(P,e+o,f+o),.25*k+.02],[at(P,e-o,f+o),.25*k]].reverse(),r%3?0xf09a1c:0xc02c22,40)}
}
function tulsi(b,P,[,p,q,,,,s],lod){
  const [x,z]=at(P,p,q),c=[0xd98a5a,0x7fb0a8,0xe9dfc8,0xd9a24a][s%4]
  b.box(x,z,.72,.72,-.02,.16,0xc9c2b4,P.a,49,49);b.box(x,z,.46,.46,.14,.56,c,P.a,50,50);b.box(x,z,.62,.62,.7,.16,tint(c,.85),P.a,50,46)
  if(!lod)return
  for(let t=0;t<9;t++){const r=mix(s+t*7);card(b,x+((r&15)-7)*.012,z+((r>>>4&15)-7)*.012,.84,(r>>>8)%628/100,.25+(r>>>17&3)*.12,.3+(r>>>19&3)*.05,.24,.04,.02,3+r%150,7+r%150,1,[.8,1],leaves[r%4],110,.5)}
}
function tap(b,P,[,p,q],lod){
  b.box(...at(P,p,q),.34,.3,-.02,1,0xcbc3b5,P.a,53,49);b.box(...at(P,p,q+.55),1.15,.8,-.02,.1,0xb9b2a5,P.a,49,48)
  if(!lod)return
  b.box(...at(P,p,q+.55),.86,.52,.085,.02,0x5d625c,P.a,42,42);b.beam(at(P,p,q+.12),at(P,p,q+.32),.78,.74,.05,0xc08d3f)
  b.drum(...at(P,p+.1,q+.6),.1,.15,.26,0xc9732f,56,.1,9);b.drum(...at(P,p-.42,q+.95),0,.13,.25,0x2f7a55,42,.16,8)
}
function wood(b,P,[,p,q,w,d,h,s],lod){
  if(!lod)return b.box(...at(P,p,q),2*w,2*d,0,h,0x8d7458,P.a,42,42)
  b.box(...at(P,p,q),2*w-.1,2*d-.12,0,h-.05,0x3f3227,P.a,42,42)
  const n=Math.floor(2*w/.15),m=Math.floor(h/.13)
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const r=mix(s+i*37+j*101);if(r%9===0)continue;const c=tint(0xb0906a,.72+(r&31)*.014);const m0=p-w+.08+i*.15+(j%2)*.05,n0=.01+j*.13,o=((r>>>5&7)-3.5)*.012
    for(const f of [-1,1])b.quad([[at(P,m0-f*.062,q+f*(d+o)),n0],[at(P,m0+f*.062,q+f*(d+o)),n0],[at(P,m0+f*.062,q+f*(d+o)),n0+.115],[at(P,m0-f*.062,q+f*(d+o)),n0+.115]],c,42)
  }
  b.quad([[-w,-d],[w,-d],[w,d],[-w,d]].reverse().map(([a,e])=>[at(P,p+a,q+e),h-.05]),0x9a7c5c,42)
}
const draw={bricks,tank,shed,well,chaitya,tulsi,tap,wood}
// ---- loose things, close by only ----
function weeds(b,P,p0,q0,p1,q1,much,lod){
  const n=Math.round((p1-p0)*(q1-q0)*much)
  for(let k=0;k<n;k++){
    const r=mix(P.s+k*131+7),e=mix(r+3),p=p0+(r&1023)/1023*(p1-p0),q=q0+(r>>>10&1023)/1023*(q1-q0),[x,z]=at(P,p,q)
    const dry=(e&3)>1,tall=(e>>>2&7)===0
    for(let t=0;t<2;t++)card(b,x,z,-.02,((e>>>5)+t*160)%628/100,.18+(e>>>13&3)*.1,(tall?.62:.26)+(e>>>15&7)*.03,.3+(e>>>18&3)*.08,.05,.05,3+(e+t*31)%150,(tall?7:10)+(e+t*31)%150,1,[.8,1],dry?[0xc3b27c,0xa89a66][e>>>20&1]:leaves[e>>>20&3],dry?112:110,.5)
  }
}
// A cabbage like that of the fields, in fewer pieces: gardens have hundreds.
function head(b,x,z,r){
  const H=.34+(r>>>3&15)*.008,u=3+(r>>>12)%170,a=(r>>>8)%628/100,c=[0x7ea57c,0x8fb184,0xa3c394,0x96b98c][r&3]
  card(b,x,z,.016,a+.5,.28,H*.6,H*.8,.07,.06,-u,-u-1,1,[.48,.92],r%3?0xb6c785:0xe2dea8,110,.55)
  for(let k=0;k<4;k++)card(b,x,z,-.025,a+k*1.571+((r>>k*3+2)&7)*.04,.78+(r>>k+1&3)*.08,H,H*1.2,.12,.16,-u-k*3,-u-k*3-1,1,[.40,.95],tint(c,.92+k*.035),110,.8)
}
function beds(b,P,p0,q0,p1,q1){
  // Rows across the plot; every bed has a crop of its own.
  const long=p1-p0,n=Math.max(1,Math.round((q1-q0)/.62)),codes=[20,60,94,20,210,70] // bands of land-tone.js
  for(let k=0;k<n;k++){
    const q=q0+(k+.5)*(q1-q0)/n,bed=mix(P.s+(k/3|0)*91),code=codes[bed%6]
    if(k%4===3)continue
    if(code<34)for(let t=0;t<long/.5;t++){const r=mix(bed+k*61+t);if(r%8)head(b,...at(P,p0+(t+.5)*.5,q+((r>>>4&7)-3.5)*.012),r)}
    else for(let t=0;t<long;t+=1.6){const r=mix(bed+k*17+t*10|0),e=Math.min(long,t+1.6);if(e-t>.4)rowPiece(b,...at(P,p0+t,q),...at(P,p0+e,q),code,r,true)}
  }
}
// Beans on canes.
function trellis(b,P,p,q,L,s){
  const n=Math.round(L/.55)
  for(let k=0;k<=n;k++){
    const r=mix(s+k*53),x=p+k*L/n,h=1.5+(r&7)*.06,c=at(P,x,q),e=at(P,x+((r>>>3&7)-3.5)*.05,q+.12)
    b.beam(c,e,.02,h,.028,0xa38d5c,42)
    // Broad leaves up the pole, thick at the foot, thin at the tip.
    for(let t=0;t<10;t++){
      const v=mix(r+t*7),f=(t/10)**1.15,y=.08+h*.94*f,az=t*2.4+(v&7)*.12,X=c[0]+(e[0]-c[0])*y/h,Z=c[1]+(e[1]-c[1])*y/h,n=.30-.10*f+(v>>>16&3)*.02
      card(b,X,Z,y,az,1.05+(v>>>14&3)*.16,n,n*.92,.34,.05,-3-v%150,-4-v%150,1,[.25,1],leaves[v>>>20&3],110,.6)
    }
    if(k){const f=at(P,x-L/n,q+.1),g=at(P,x,q+.1);b.beam(f,g,1.32,1.34,.02,0xa38d5c,42)}
  }
}
function washing(b,P,p0,p1,q,s){
  const posts=[at(P,p0,q),at(P,p1,q)],L=p1-p0,H=1.95
  for(const c of posts)b.drum(...c,-.02,.03,H+.05,0x9c8a6a,42,.025,5)
  const y=t=>H-.16*4*t*(1-t),line=(a,e)=>b.quad([[at(P,p0+L*a,q),y(a)-.012],[at(P,p0+L*e,q),y(e)-.012],[at(P,p0+L*e,q),y(e)],[at(P,p0+L*a,q),y(a)]],0xd8d4c8)
  for(let k=0;k<6;k++)line(k/6,(k+1)/6)
  const cloth=[0xb23a48,0xe6dcc6,0x34608f,0xe0a030,0x6d3f72,0xf0eeea,0x2f7d6a,0xc85a28,0x9fb6c8]
  for(let t=.06,k=0;t<.9;k++){
    const r=mix(s+k*47),w=Math.min(.24+(r&7)*.075,(.95-t)*L),h=.42+(r>>>3&7)*.1,e=t+w/L,sway=((r>>>8&7)-3.5)*.012
    b.quad([[at(P,p0+L*t+.01,q+sway),y(t)-h],[at(P,p0+L*e-.01,q+sway*1.4),y(e)-h+.02],[at(P,p0+L*e,q),y(e)],[at(P,p0+L*t,q),y(t)]],cloth[(r>>>6)%9],42,w*2,h*2)
    t=e+(.05+(r>>>11&3)*.05)/L
  }
}
function rubble(b,P,p,q,r,n,s){
  for(let k=0;k<n;k++){
    const e=mix(s+k*29),a=(e&1023)/1023*6.283,t=Math.sqrt((e>>>10&1023)/1023),[x,z]=at(P,p+Math.cos(a)*r*t,q+Math.sin(a)*r*t),m=.07+(e>>>20&7)*.018
    b.box(x,z,m*2,m*1.3,-.02+.16*(1-t),m*1.1,e%3?tint(0xb9745a,.8+(e>>>4&15)*.02):0xaaa395,a,e%3?42:43,43)
  }
}
function pots(b,P,p,q,n,s){
  for(let k=0;k<n;k++){
    const r=mix(s+k*23),[x,z]=at(P,p+k*.42,q+((r&7)-3.5)*.02),R=.12+(r>>>3&3)*.02
    b.drum(x,z,0,R*.72,.22,r%3?0xb5653f:0x8f9296,42,R,6)
    for(let t=0;t<3;t++){const e=mix(r+t);card(b,x,z,.18,(e&1023)%628/100,.35,.3+(e>>>10&3)*.05,.30,.04,.05,3+e%150,7+e%150,1,[.8,1],leaves[e%4],110,.5)}
  }
}
function poles(b,P,p,q,L,s){for(let k=0;k<6;k++){const r=mix(s+k*17),o=(k%3)*.12,y=.04+(k>2?.06:0);b.beam(at(P,p+(r>>>10&7)*.05,q+o+(k>2?.05:0)),at(P,p+L-(r&7)*.09,q+o+((r>>>3&7)-3.5)*.05),y+.03,y+.03,.058,tint(0xa99a72,.72+(r>>>6&15)*.028),42)}}
export function plotDress(b,i,j,lod,small){
/*city*/  if(globalThis.POKHARA)return
/*end*/
  const list=plotsIn(i,j)
  army(b,i,j,lod)
  for(const P of list){
    if(P.kind===YARD)walls(b,P,lod)
    for(const e of stuff(P))draw[e[0]](b,P,e,lod)
    if(P.kind===BUILDER&&P.w>1.6)heap(b,P,P.w-1.3,P.d*.2,1.15,.52+(P.s>>>9)%3*.08,P.s%3?0xc3b190:0xb9b5ac,P.s%3?43:55,lod)
  }
  if(!lod)return
  // Plants are cut out of cards and come after everything that casts a shadow.
  const loose=()=>{
    for(const P of list){
      const {w,d,s,kind}=P,use=(s>>>5)%5
      if(kind===YARD){
        if(use===3&&w>2.4)washing(b,P,-w+.5,Math.min(w-1.9,-w+4.6),-d*.3,s)
        if(use===2)poles(b,P,-w+.5,d*.1,Math.min(2.8,w*1.4),s)
      }else if(kind===BUILDER&&w>2.2)poles(b,P,-w+.6,d-.5,Math.min(3,w*1.5),s)
      else if(kind===WASTE&&s%3===0)rubble(b,P,w*.3,-d*.3,Math.min(1.2,w*.6),18,s)
      else if(kind===COURT&&w>2.2&&s%2)washing(b,P,-w+.4,Math.min(w-.4,-w+4),-d+.35,s)
      else if(kind===CORNER&&(s>>>6)%4===3)washing(b,P,-w+.1,w-.1,0,s)
    }
  }
  loose()
  return ()=>{
    for(const P of list){
      const {w,d,s,kind}=P,use=(s>>>5)%5,m=small?.45:1
      if((kind===GARDEN||kind===YARD&&use===0)&&s%3!==1&&w>1.6)trellis(b,P,-w+.5,-d+.45,Math.min(3.2,w*1.4),s)
      if(kind===YARD){
        if(use===0)beds(b,P,-w+.5,-d+.5,w-.5,d-2)
        else weeds(b,P,-w+.3,-d+.3,w-.3,d-1.2,(use===1?.75:.22)*m)
      }else if(kind===GARDEN)beds(b,P,-w+.25,-d+.25,w-.25,d-.25)
      else if(kind===WASTE)weeds(b,P,-w,-d,w,d,.9*m)
      else if(kind===BUILDER||kind===SHED)weeds(b,P,-w,-d,w,-d+.5,1.1*m)
      else if(kind===COURT||kind===CORNER){if(s%3===0&&w>1)pots(b,P,-w+.3,d-.25,Math.min(5,Math.floor(w*2/.5)),s)}
    }
  }
}
// Ways worn from the doors to the street, into the map of the surroundings (src/surfaces.js).
// The old towns are paved to the door.
export function footpaths(ctx,data,index,i,j){
  if(oldTown(i*64+32,j*64+32))return
  ctx.beginPath()
  for(const [a,b] of data.ranges(i,j))for(let n=a;n<b;n++){
    if(data.hidden(n)||(data.kind[n]&3))continue
    const f=starts[n],o=data.start[n],m=data.start[n+1]-o
    for(let e=0;e<m;e++)if(faces[f+e+1]&32){
      const p=2*(o+e),q=2*(o+(e+1)%m),x=(data.xy[p]+data.xy[q])*.05,z=(data.xy[p+1]+data.xy[q+1])*.05,hit=index.closest(x,z)
      if(!hit||hit.d<4||hit.d>26)break
      const {lane:l,t}=hit,X=l.a[0]+l.dx*t,Z=l.a[1]+l.dz*t,k=mix(n)%5-2
      ctx.moveTo(x,z);ctx.quadraticCurveTo((x+X)/2+k*(Z-z)*.06,(z+Z)/2-k*(X-x)*.06,X,Z)
      break
    }
  }
  ctx.lineWidth=1.3;ctx.strokeStyle='#060';ctx.stroke()
}
// Bikes left on a plot, for src/props.js: [x, z, turn, name].
export function parkedOn(i,j){
  const out=[]
  for(const P of plotsIn(i,j)){
    const {w,d,s,kind,a}=P
    if(kind===PARKING)for(let k=0,n=Math.min(5,Math.floor(2*w/.95));k<n;k++){
      const r=mix(s+k*41);if(r%4===0)continue
      out.push([...at(P,-w+.55+k*.95,-d+1.15+(r>>>4&7)*.02),-a+(k&1?0:Math.PI)+((r>>>8&7)-3.5)*.03,r%9===0?'cycle':r%2?'moto':'scooter'])
    }else if(kind===YARD&&w>3.2&&d>2.6&&s%3===0)out.push([...at(P,(s&1?-1:1)*(w-.8),d-2.6),-a,s%2?'moto':'scooter'])
  }
  return out
}
