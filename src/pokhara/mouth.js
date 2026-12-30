// The entrances of Mahendra Cave and Bat Cave: a stair cut into the slope, walled with living
// rock, that ends under an outcrop; behind the lintel the lit hall begins.
import {rise} from '../terrain.js'
import {frame as craftFrame} from '../places/ktm-craft.js'
import {opening} from './holes.js'
import {cavern} from './cave.js'
import {sheet,boulder,fern,vine,roots,crag,noise,random,shade,blend,lerp,clamp,step} from './rock.js'
import {signs} from './boards.js'
import {fence,barrier} from './fence.js'
import {site,frame,rect,stairs,length} from './places/site.js'
const STONE=0xc6bfb0,PALE=0xdcd5c6
// toe: where the stair begins; yaw: angle of the way down, x = cos, z = sin. `hall`: the stations
// [ahead of the mouth, to the right, y below the mouth, half width, height].
// porch: where the gate stands on the way down; back: how far the outcrop runs out behind.
export function rockMouth({key,name,ne,toe,yaw,w,drop,hall,lamps,seed,tone,gate,boards,trees,stop,extra,tall=2.7,porch=-1.3,back=5.4}){
  const n=Math.ceil(drop/.17),D=n*.31,F=(u,v)=>[toe[0]+u*Math.cos(yaw)-v*Math.sin(yaw),toe[1]+u*Math.sin(yaw)+v*Math.cos(yaw)]
  const end=F(D,0),flight=stairs(toe,end,w+.9,0,-drop,n),at=F(D*.6,0),L=D+1.1
  const pit=opening([F(0,-w/2-.35),F(L,-w/2-.35),F(L,w/2+.35),F(0,w/2+.35)])
  const base=()=>rise(...end),H=(s,o)=>F(D+.8+s,o)
  const inPit=(x,z)=>{const u=(x-toe[0])*Math.cos(yaw)+(z-toe[1])*Math.sin(yaw),v=(z-toe[1])*Math.cos(yaw)-(x-toe[0])*Math.sin(yaw);return u>=0&&u<=L&&Math.abs(v)<=w/2+.35?[u,v]:null}
  const steps=(x,z)=>flight.floor(x,z)??(inPit(x,z)?.[0]>D-.01?-drop+base()-rise(x,z):null)
  const cave=cavern({at:end,seed,tone,smooth:.35,
    path:hall.map(([s,o,y,hw,h])=>[...H(s,o),-drop-y,hw,h]),
    lamps:[[...H(-1.6,0),-drop+3.2,1.7,0xe6eefc],...lamps.map(([s,o,y,p,c=0xffe4c0])=>[...H(s,o),-drop+y,p,c])],
    open:(x,z)=>inPit(x,z)?steps(x,z):null,shut:(extra?.shut??[]).map(([s,o,r])=>[...H(s,o),r])})
  const deep={...cave.deep,holes:()=>[pit],
    barred(x,z,y){const q=inPit(x,z);return y<-.7&&!!q&&Math.abs(q[1])>w/2-.25&&!cave.hall(x,z)||cave.deep.barred(x,z)}}
  function* draw(b,near){
    const D0=base(),nu=near?22:7,nv=near?11:3
    flight.draw(b,near)
    // Side walls, rising into the outcrop at the back.
    const crest=u=>.12+1.7*step(D*.45,L+1,u)
    for(const s of [-1,1]){
      const out=t=>[1.5,.75,.2][t]??0
      sheet(b,nu,nv+3,(i,j)=>{
        const u=(s<0?i:nu-i)/nu*(L+.6),top=rise(...F(u,s*w/2))-D0+crest(u)*(1+.35*noise(u*.7,s*3,seed)),deepest=-drop*Math.min(1,u/D+.06)-.25
        if(j<3){const o=1.5*[1.5,.9,.15][j]+crest(u)*[.95,.45,.1][j],p=F(u,s*(w/2+o));return [p[0],j?D0+lerp(top,rise(...p)-D0,[1,.42,.06][j]):rise(...p)-.12,p[1]]}
        const t=(j-3)/nv,y=lerp(top-.06,deepest,t),p=F(u,s*w/2),k=Math.max(-.05,.30-.75*crag(p[0],y,p[1],{bed:.8,ledge:.6,bulge:.4})*step(0,.5,t)*step(-.02,.12,u/D)),q=F(u,s*(w/2+Math.min(k,.5)))
        return [q[0],D0+y,q[1]]
      },(i,j,p)=>{const d=D0-p[1];return [shade(blend(STONE,PALE,.5+.5*noise(p[0]*.3,p[1],p[2]*.3)),.52+.48*Math.exp(-Math.max(0,d)/4.5)),clamp(.25+.1*d),.72-.09*Math.max(0,d)-(j>4?.2:0)]})
    }
    if(near)yield
    // The brow over the opening, and the back of the outcrop down to the grass.
    const W=w/2+4.2,rows=near?16:4,cols=near?26:6
    sheet(b,cols,rows,(i,j)=>{
      const o=(i/cols*2-1)*W,t=j/rows,hump=Math.sqrt(Math.max(0,1-(o/W)**4)),peak=(2.7+.9*noise(o*.55,4,seed))*hump+.12
      // j runs from the grass behind, over the crest, down to the underside of the lintel.
      if(t<.45){const k=t/.45,p=F(L+back*(1-k)+.2,o*(1+.22*(1-k)));return [p[0],k?lerp(rise(...p),D0+peak,Math.sin(k*1.5708)**.7)+.45*noise(p[0]*.8,k*3,p[1]*.8)*Math.sin(k*3):rise(...p)-.15,p[1]]}
      const k=(t-.45)/.55,y=lerp(peak,Math.abs(o)<w/2+.5?-drop+tall-.1-.25*noise(o*1.3,2,seed):-.35,k),q=F(L,o),f=F(L+.1-.5*Math.sin(k*2.6)-.8*crag(q[0],y,q[1],{bed:.9,ledge:.5,bulge:.4}),o)
      return [f[0],D0+y,f[1]]
    },(i,j,p,q)=>{const d=D0-p[1],t=j/rows;return [shade(blend(STONE,PALE,.4+.5*noise(p[0]*.3,p[1],p[2]*.3)),.52+.48*Math.exp(-Math.max(0,d)/4)),clamp(.3+.3*step(.45,1,t)),t<.3?.8:t<.5?.42:.22]})
    if(!near)return
    yield
    for(let i=0;i<9;i++){
      const r=k=>random(seed*19+i,k),s=i%2?1:-1,u=D*(.25+.85*r(1)),p=F(u,s*(w/2+1.5+1.6*r(2)))
      boulder(b,...p,.35*0-.1,.45+.55*r(3),.35+.4*r(4),.4+.5*r(5),{seed:seed*7+i,tint:PALE,moss:.45,n:12,datum:rise(...p)})
    }
    for(let i=0;i<11;i++){const r=k=>random(seed*23+i,k),s=i%2?1:-1,u=D*(.3+.7*r(1)),p=F(u,s*(w/2-.02));fern(b,p[0],rise(...p)+crest(u)*.7-.9*r(2)-.2,p[1],.45+.5*r(3),Math.atan2(Math.sin(yaw)*s,-Math.cos(yaw)*s)+0,i,{n:6})}
    const face=Math.atan2(-Math.cos(yaw),-Math.sin(yaw))
    for(let i=0;i<7;i++){const o=(i/6-.5)*(w+.8),p=F(L-.55,o);vine(b,p[0],D0+1.9+.5*random(i,seed)-Math.abs(o)*.35,p[1],1.6+1.8*random(i,seed+1),face,i+seed,{n:4,wide:.9})}
    roots(b,(s,h)=>{const p=F(L-.45,s*.9+w*.2);return [p[0],D0+1.8+h,p[1]]},5,2.4,seed)
    yield
    const sides=[-1,1].map(s=>[F(.1,s*(w/2+.62)),F(D*.55,s*(w/2+.62))])
    for(const l of sides)fence(b,l,true,{tint:0x3f6b4c,h:1.02})
    // Handrail down the middle.
    for(let i=0;i<=6;i++){const p=F(D*i/6,0),y=-drop*i/6;b.drum(...p,y-.1,.03,1.05,0xa9b0b2,56,.03,7)}
    b.beam(F(0,0),F(D,0),.95,.95-drop,.05,0xa9b0b2,56)
    if(gate)gate(b,craftFrame(...F(porch,0),yaw+Math.PI/2+Math.PI),w)
    if(boards)signs(b,key,boards(F,face))
  }
  function* inner(b,near){
    if(!near)return
    yield* cave.rock(b)
    cave.dripstone(b,extra?.drip??34);yield
    cave.bulbs(b)
    if(extra?.draw){const from=b.data.length;yield* extra.draw(b,H,cave,(p,y)=>-drop+y+base()-rise(...p));cave.relight(b,from)}
  }
  const whole=steps=>Object.assign((b,near)=>{for(const _ of steps(b,near));},{steps})
  const own=site(name,ne,at,D*.6+9.5,stop?.(F)??[...F(-2.6,0),'Stairs'],whole(draw),{
    floor:(x,z)=>steps(x,z),near:80,far:600,trees:trees(F),
    solids:[...[-1,1].flatMap(s=>[...barrier([F(.1,s*(w/2+.62)),F(L,s*(w/2+.62))],.3),...(gate?[rect(F(porch,s*(w/2+.55)),.5,.5,yaw)]:[])]),[F(L-.2,-w/2-3.8),F(L+Math.min(4.4,back),-w/2-3.4),F(L+Math.min(4.4,back),w/2+3.4),F(L-.2,w/2+3.8)]]})
  return {...own,sections:[own,{name:name+' hall',at:cave.middle,radius:cave.radius,near:26,far:27,decor:true,draw:whole(inner)}],deep,cave,D,F}
}
