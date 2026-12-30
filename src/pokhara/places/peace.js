// World Peace Pagoda on the Anadu ridge. Outline, stair (481335200), court, monastery and
// paths from OpenStreetMap; heights and dress from photographs (research/pokhara/ridge.md).
import {statue} from '../../statues.js'
import {limb,looseShoes,shoeRack,stall} from '../../places/devotion.js'
import {ring,rect,slab,stairs,inside,mix,length,tau,white,gold,steel} from './site.js'
import {pad,local,hull,letter,board,shrineBox,flags,lungta,rail,balustrade,along,bench,pot,solarLamp,teaHouse,table,stool,petals,steps,person,hash,staged,nearLine,triangles,signs,stone,dark,pi} from './ridge.js'
const at=[-2332.5,949.6],turn=-1.2009,P=local(at,turn) // the stair looks east-south-east
const L1=4.5,L2=8,R0=7.65,R1=12.3,R2=16.25,W=2.95
const lime=0xf4f3ee,granite=0x8d9499,navy=0x1d2740,bronze=0xb98a45
const polar=(r,t)=>P(r*Math.sin(t),r*Math.cos(t)) // t from the stair's axis
const arc=(r,a,b,n)=>Array.from({length:n+1},(_,i)=>polar(r,a+(b-a)*i/n))
// ---- ground ----
const court=pad(hull([...ring(at,19.4,40),P(-16.5,34),P(13.5,34)]))
const flights=[stairs(P(0,28.5),P(0,19.4),2*W,0,L1,27),stairs(P(0,17),P(0,10.4),2*W,L1,L2-L1,21)]
const wing=s=>[P(s*W,14),P(s*4.9,14),P(s*4.9,19.3),P(s*W,19.3)]
const abbey=[[-2227.3,944.1],[-2216.4,945.3],[-2205,949],[-2205.5,957.4],[-2207.7,961.1],[-2228.7,955.1]]
const M=local([-2218.2,958.1],.278),abbeyMid=[-2217,952.4]
const abbeyPad=pad(hull([...abbey.map(p=>mix(abbeyMid,p,1.22)),M(-12,6.4),M(11.4,6.4)]),{slope:.95,reach:36})
const rest=[-2212.2,975.4],shelterPad=pad(ring(rest,6.1,16),{slope:.95})
const T=local([-2256,962.4],.06),teaPad=pad([T(-9,6.5),T(10,6.5),T(10,-6),T(-9,-6)],{slope:.8})
const pads=[court,abbeyPad,shelterPad,teaPad]
const monument=local(P(-11.2,27.4),turn)
const layers=(f,list)=>(x,z)=>{const [u,v]=f.back(x,z);let h=null;for(const [w,y] of list)if(Math.abs(u)<w&&Math.abs(v)<w)h=y;return h}
const plinth=layers(monument,[[3.1,.26],[2.55,.52]])
function stands(x,z){
  const dx=x-at[0],dz=z-at[1],r=Math.hypot(dx,dz)
  if(r>31)return null
  const [u,v]=P.back(x,z)
  let h=flights[1].floor(x,z)
  if(h!==null)return h
  if(r<=R1)return L2
  if(r<=R2)return L1
  if(Math.abs(u)<=4.9&&v>14&&v<=19.4)return L1
  h=flights[0].floor(x,z)
  return h??plinth(x,z)
}
const lift=(p,x,z,h)=>h===null?p.floor(x,z):p.at(x,z,h)
const abbeyStep=(x,z)=>{const [u,v]=M.back(x,z);return Math.abs(u)<2.6&&v>0&&v<2.6?.34:Math.abs(u)<2.9&&v>0&&v<2.95?.17:null}
function floor(x,z){
  let best=null
  const see=h=>{if(h!==null&&(best===null||h>best))best=h}
  if(x<-2268&&x>-2380)see(lift(court,x,z,stands(x,z)))
  if(x>-2270){
    see(lift(abbeyPad,x,z,abbeyStep(x,z)));see(shelterPad.floor(x,z))
    const [u,v]=T.back(x,z);see(lift(teaPad,x,z,Math.abs(u+3)<3.4&&v<.2&&v>-4.2?.12:null))
  }
  return best
}
// ---- walls ----
const solids=[ring(at,R0,48)]
for(let i=0;i<4;i++){const F=local(at,turn+i*pi/2);solids.push([F(-2.2,7),F(2.2,7),F(2.2,8.02),F(-2.2,8.02)])}
const cut1=Math.asin(4.9/16.02),cut2=Math.asin(3.3/12.07)
const rims=[[arc(16.02,cut1,tau-cut1,60),L1],[arc(12.07,cut2,tau-cut2,46),L2]]
for(const [line] of rims)solids.push(...along(line,.24))
const cheeks=[[28.5,19.4,0,L1],[17,10.4,L1,L2]]
for(const s of signs){
  for(const [a,c] of cheeks)solids.push([P(s*W,a),P(s*3.36,a),P(s*3.36,c),P(s*W,c)])
  solids.push(...along([P(s*3.36,19.2),P(s*4.8,19.2),P(s*4.8,15.3)],.22))
  solids.push([P(s*3.45,25.3),P(s*6.1,25.3),P(s*6.1,28.6),P(s*3.45,28.6)])
}
const table2=[T(3.4,3),T(6.4,2.4),T(5.2,.2)]
solids.push(rect(monument(0,-.25),3.5,3.1,turn),abbey,...ring(rest,4.1,6,.26).map(p=>rect(p,.3,.3)),
  [T(-6.2,-4.1),T(.2,-4.1),T(.2,-3.8),T(-6.2,-3.8)],[T(-6.2,-4),T(-5.9,-4),T(-5.9,0),T(-6.2,0)],[T(-.1,-4),T(.2,-4),T(.2,0),T(-.1,0)],[T(-6.2,-.2),T(-3.1,-.2),T(-3.1,.05),T(-6.2,.05)],
  ...table2.map(p=>rect(p,.86,.86,.06)),rect(T(7.4,-2.4),2.3,1,.06),
  ...[[-6.6,31.6,3],[7.4,31.2,2.6],[10.6,30.2,1.4]].map(([u,v,w])=>rect(P(u,v),w,.2,turn)),rect(P(4.5,29.9),.62,.5,turn),
  ...[P(-9.4,33.1),P(12.6,24)].map(p=>rect(p,.34,.34)),rect(P(-8.2,24.2),2.5,.45,turn))
// ---- the stupa ----
const damp=(t,y,k)=>{ // streaks of old rain, worst below a ledge
  const s=.5+.5*Math.sin(t*23+k)*Math.sin(t*61+k*2.3),d=1-.085*s*y-.03*Math.sin(t*9+k)
  const c=v=>Math.max(0,Math.min(255,Math.round(v*d)));return c(0xf5)<<16|c(0xf4)<<8|c(0xee+4*(1-y))
}
function shell(b,rows,n,skip){ // [radius, height, dampness], shaded smoothly
  for(let j=1;j<rows.length;j++){
    const [r,y,w]=rows[j-1],[R,Y,V]=rows[j],nr=Y-y,ny=r-R,l=Math.hypot(nr,ny)||1
    const slopeAt=k=>{const a=rows[Math.max(0,k-1)],c=rows[Math.min(rows.length-1,k+1)],s=rows[k][3]?[nr/l,ny/l]:[c[1]-a[1],a[0]-c[0]],m=Math.hypot(...s)||1;return [s[0]/m,s[1]/m]}
    const A=slopeAt(j-1),B=slopeAt(j)
    for(let i=0;i<n;i++){
      if(skip?.(i,y))continue
      const put=(k,q,h,d,s)=>{const t=k*tau/n,[x,z]=polar(q,t);b.vert([x,z],h,damp(t,d,j),50,t*R0/3,-h/3,[(x-at[0])/(q||1)*s[0],s[1],(z-at[1])/(q||1)*s[0]])}
      put(i,r,y,w,A);put(i+1,r,y,w,A);put(i+1,R,Y,V,B);put(i+1,R,Y,V,B);put(i,R,Y,V,B);put(i,r,y,w,A)
    }
  }
}
function seam(b,r,y,h,n,c=0xd9d7cd,skip){
  for(let i=0;i<n;i++){if(skip?.(i/n))continue;const p=polar(r,i*tau/n),q=polar(r,(i+1)*tau/n);b.wall(p,q,y,y+h,c,50)}
}
const portal=t=>{const d=Math.abs((t*4+.5)%1-.5)/4*tau;return d<.3}
function annulus(b,r,R,y,c,id,n,slot){
  const ends=slot?[Math.asin(slot[0]/R)]:[]
  const angles=[...Array.from({length:n+1},(_,i)=>i*tau/n),...ends,...ends.map(e=>tau-e)].sort((a,b)=>a-b)
  for(let i=1;i<angles.length;i++){
    const A=angles[i-1],B=angles[i],m=(A+B)/2,open=slot&&(m<ends[0]||m>tau-ends[0]),out=t=>open?slot[1]/Math.cos(t):R
    if(B-A<1e-6)continue
    b.flat([polar(r,A),polar(r,B),polar(out(B),B),polar(out(A),A)],y,c,id,undefined,2)
  }
}
// White parapet: solid foot, a row of little piers with sky between, heavy coping.
function parapet(b,line,y,near){
  for(let i=1;i<line.length;i++){
    const p=line[i-1],q=line[i],l=length(p,q),a=Math.atan2(q[1]-p[1],q[0]-p[0]),m=mix(p,q,.5)
    if(!near){b.box(...m,l+.05,.24,y,1.08,lime,a,50,50);continue}
    b.box(...m,l+.04,.22,y,.46,lime,a,50,50);b.box(...m,l+.06,.3,y+.9,.18,lime,a,50,52)
    for(let k=0;k<3;k++){const f=local(mix(p,q,k/3),a),w=k?.085:.15,d=k?.095:.135,c=[f(-w,d),f(w,d),f(w,-d),f(-w,-d)];for(let j=0;j<4;j++)b.wall(c[j],c[(j+1)%4],y+.46,y+.91,lime,50,.1,.2)}
  }
}
const facet=(b,F,u,y,v,w,h,c,lean=0)=>{ // a beaten leaf: four faces round a raised spine
  const C=Math.cos(lean),S=Math.sin(lean),p=(x,t,d=0)=>[F(u+x*C-t*S,v+d),y+x*S+t*C],m=p(0,-h*.15,.055)
  const r=[p(-w,-h*.2),p(0,-h),p(w,-h*.2),p(0,h)]
  for(let i=0;i<4;i++){const q=r[i],t=r[(i+1)%4];b.quad([q,t,m,m],i%2?c:0xf3cb68,56)}
}
function scroll(b,F,u,y,v,s,k){ // one gilt lotus with its leaves and stem
  for(const e of [-1,0,1])facet(b,F,u+e*.1*s,y+.05*s-.03*Math.abs(e)*s,v+.01,.085*s,.19*s,gold,-e*.55)
  for(const e of signs)facet(b,F,u+e*.17*s,y-.24*s,v,.09*s,.18*s,k%2?bronze:0xd6a03c,e*(k%2?1.9:1.2))
}
const inner=1.3,spring=12.1
const crown=t=>2.2+.55*Math.max(0,1-Math.abs(t-pi/2)/.62)**1.6
function frameOf(b,F,near){
  const front=7.95,n=near?18:8,c=t=>[Math.cos(t),Math.sin(t)]
  for(const s of signs){
    b.box(...F(s*1.75,7.45),.9,1,L2,spring-L2,navy,F.a,50,56)
    b.box(...F(s*1.75,7.5),1.06,1.06,L2,.42,granite,F.a,53,53)
    b.box(...F(s*1.75,7.52),1.14,1.12,spring-.42,.14,bronze,F.a,56,56);b.box(...F(s*1.75,7.52),1.22,1.2,spring-.02,.12,gold,F.a,56,56)
    if(!near)continue
    for(const e of signs)b.box(...F(s*1.75+e*.39,7.97),.12,.07,L2+.42,spring-L2-.84,bronze,F.a,56,56)
    b.box(...F(s*1.32,7.5),.06,.98,L2+.42,spring-L2-.84,bronze,F.a,28,56)
    for(let k=0;k<5;k++)facet(b,F,s*1.75-.44+k*.22,spring-.15,8.1,.12,.17,k%2?gold:bronze)
    for(let k=0;k<3;k++)scroll(b,F,s*1.75,L2+1.1+k*1.0,7.97,.95,k)
  }
  for(let i=0;i<n;i++){
    const A=i*pi/n,B=(i+1)*pi/n,[x,y]=c(A),[u,v]=c(B),p=(k,q,w)=>F(k*q,w),o=crown(A),e=crown(B)
    b.quad([[p(x,inner,front),spring+inner*y],[p(x,o,front),spring+o*y],[p(u,e,front),spring+e*v],[p(u,inner,front),spring+inner*v]],navy,50,.4,1)
    b.quad([[p(x,o,front+.05),spring+o*y],[p(x,o,6.9),spring+o*y],[p(u,e,6.9),spring+e*v],[p(u,e,front+.05),spring+e*v]],gold,56,1,.4)
    b.quad([[p(x,inner,front+.05),spring+inner*y],[p(x,inner,7.3),spring+inner*y],[p(u,inner,7.3),spring+inner*v],[p(u,inner,front+.05),spring+inner*v]],bronze,28,1,.4)
    if(!near)continue
    for(const [r,w,k] of [[inner+.12,.12,bronze],[-.07,.1,gold]]){
      const g=t=>r>0?r:crown(t)+r,m=g(A),h=g(B)
      b.quad([[p(x,m-w,front+.045),spring+(m-w)*y],[p(x,m+w,front+.045),spring+(m+w)*y],[p(u,h+w,front+.045),spring+(h+w)*v],[p(u,h-w,front+.045),spring+(h-w)*v]],k,56,.4,1)
    }
  }
  if(near)for(const s of signs)for(let k=0;k<4;k++){const t=pi/2+s*(.36+k*.31);scroll(b,F,Math.cos(t)*1.83,spring+Math.sin(t)*1.83+.04,front+.03,.8,k)}
  // The wheel of the law in the point of the arch.
  const hub=[0,spring+2.02],r=.34,m=near?16:8
  for(let i=0;i<m;i++){
    const w=(k,q)=>[F(hub[0]+q*Math.cos(k*tau/m),front+.09),hub[1]+q*Math.sin(k*tau/m)]
    b.quad([w(i,r),w(i+1,r),w(i+1,r*.8),w(i,r*.8)],0xf4cd66,56);if(near&&i%2===0)b.quad([w(i-.18,r*.82),w(i+.18,r*.82),w(i+.5,r*.14),w(i-.5,r*.14)],0xf4cd66,56)
  }
  if(near)b.blob(...F(0,front+.08),hub[1],.08,.08,.05,0xf4cd66,56,6,F.a)
}
function alcove(b,F,near,back){
  const v=6.1,n=near?12:6
  for(const s of signs)b.wall(F(s*inner,7.5),F(s*inner,v),L2,spring,lime,50,.5,1.3)
  for(let i=0;i<n;i++){
    const A=i*pi/n,B=(i+1)*pi/n,q=(t,w)=>[F(inner*Math.cos(t),w),spring+inner*Math.sin(t)]
    b.quad([q(A,7.5),q(A,v),q(B,v),q(B,7.5)],lime,50,.5,.3)
    b.quad([q(A,v),q(B,v),[F(0,v),spring],[F(0,v),spring]],back,50,.3,.3)
  }
  b.wall(F(-inner,v),F(inner,v),L2,spring,back,50,1,1.4)
  b.box(...F(0,6.85),2*inner,1.5,L2,.62,lime,F.a,50,52)
}
const leaf=t=>[Math.sin(t)*1.02*(1-.12*Math.max(0,Math.cos(t))),1.55-1.5*Math.cos(t)+(t>pi*.8?.35*((t-pi*.8)/(pi*.2))**2:0)]
function preacher(b,F,near){ // first turning of the wheel, before a gilt leaf with a vow in ink
  const v=6.42,y=8.62,m=near?26:10
  for(let i=0;i<m;i++){
    const p=k=>{const t=k*tau/m,s=t<=pi?1:-1,[u,h]=leaf(s>0?t:tau-t);return [F(s*u,v),y+h]}
    b.quad([p(i),p(i+1),[F(0,v),y+1.6],[F(0,v),y+1.6]],0xf0c24a,56,.4,.6)
  }
  if(near){
    const ink=0x17130f
    for(const [u,top,n,s] of [[0,2.95,4,1.5],[-.42,2.2,6,.72],[-.63,2.05,5,.62],[.42,2.25,6,.74],[.66,2.02,5,.62]])for(let k=0;k<n;k++)for(let j=0;j<3;j++){
      const g=hash(k*7+j*3+u*50),x=u+(hash(k+j*5+u)-.5)*.1*s,h=y+top-k*.21*s-j*.045*s,w=(.05+.07*g)*s,d=(hash(g*9)-.5)*.09*s,q=v+.03
      if(j<2)b.quad([[F(x-w,q),h-.012*s],[F(x+w,q),h+d-.012*s],[F(x+w,q),h+d+.014*s],[F(x-w,q),h+.014*s]],ink,50)
      else b.quad([[F(x+d-.012*s,q),h-.08*s],[F(x+d+.014*s,q),h-.08*s],[F(x+.014*s,q),h+.13*s],[F(x-.012*s,q),h+.13*s]],ink,50)
    }
  }
  petals(b,F(0,6.95),8.62,.78,near?16:8,.2,gold);b.drum(...F(0,6.95),8.62,.76,.17,bronze,56,.7,near?20:10)
  statue(b,'buddha',F(0,6.95),8.79,F.a,1.95,gold,56,near?1:2,true)
}
const tree=(b,F,u,y,h,v,lean,k,near)=>{
  limb(b,F(u,v),y,F(u+lean,v),y+h,.085,.05,gold,56,near?6:4)
  for(let i=0;i<(near?9:3);i++){const a=i*2.4+k,r=.12+.045*i;b.blob(...F(u+lean+r*Math.cos(a),v+.02),y+h+.12+r*.72*Math.sin(a),.15,.12,.05,i%2?gold:0xf0c45c,56,5,F.a)}
}
function sleeper(b,F,near){ // Kushinagar: between the sal trees, the brick stupa behind
  const v=6.2,y=8.62,n=near?8:5
  for(const [u,h,l,k] of [[-.98,1.9,.1,1],[-.42,2.5,-.06,2],[.4,2.55,.08,3],[.95,1.95,-.08,4]])tree(b,F,u,y+.4,h,v,l,k,near)
  b.box(...F(0,v+.12),1.5,.22,y+.4,.42,0xe0b04a,F.a,28,56);b.box(...F(0,v+.12),1.24,.2,y+.82,.55,gold,F.a,56,56)
  b.blob(...F(0,v+.16),y+1.42,.62,.34,.12,gold,56,near?12:7,F.a);b.lathe(...F(0,v+.12),[[.09,y+1.7],[.11,y+1.8],[.03,y+1.98],[0,y+2.12]],gold,56,6)
  if(near)for(const u of [-.42,.42])b.wall(F(u-.12,v+.26),F(u+.12,v+.26),y+.9,y+1.26,0x7a5a24,50)
  b.box(...F(0,v+.6),2.36,.62,y,.2,0xe7c068,F.a,28,56)
  // Reclining on the right side: head on the arm, long body under the robe.
  const body=[[-.86,.27,.13,.13],[-.62,.3,.2,.17],[-.38,.31,.24,.19],[-.1,.3,.25,.18],[.2,.29,.24,.17],[.5,.27,.22,.14],[.78,.25,.18,.11],[.98,.24,.09,.1]]
  for(const [u,h,w,t] of body)b.blob(...F(u,v+.62),y+h-.02,w,t,.2,0xd9a63c,56,n,F.a)
  b.blob(...F(-.99,v+.62),y+.36,.12,.14,.13,0x2d2a2a,56,n,F.a);b.blob(...F(-.97,v+.68),y+.35,.105,.13,.12,gold,56,n,F.a)
}
function robe(b,F,u,v,y,h,near){ // a standing figure in a falling robe
  const n=near?10:6,k=h
  b.lathe(...F(u,v),[[.17,0],[.15,.1],[.12,.38],[.105,.5],[.125,.62],[.13,.72],[.06,.79],[.045,.83]].map(([r,t])=>[r*k,y+t*k]),gold,56,n,.6)
  b.blob(...F(u,v),y+.9*k,.066*k,.085*k,.07*k,gold,56,n,F.a);b.blob(...F(u,v-.01),y+.985*k,.04*k,.04*k,.04*k,gold,56,6,F.a)
}
function birth(b,F,near){ // Lumbini: the queen holds the branch, the child points to heaven and earth
  const v=6.35,y=8.62
  tree(b,F,.62,y,2.5,6.2,.1,2,near);tree(b,F,-.95,y,1.9,6.2,.05,5,near)
  robe(b,F,.28,v+.1,y+.16,1.75,near);limb(b,F(.42,v+.1),y+1.42,F(.62,v+.02),y+2.1,.06,.04,gold,56,6);limb(b,F(.14,v+.1),y+1.4,F(.04,v+.2),y+.95,.06,.04,gold,56,6)
  petals(b,F(-.42,v+.55),y,.3,10,.16,0xf0c45c);robe(b,F,-.42,v+.55,y+.12,1.02,near)
  limb(b,F(-.5,v+.55),y+.82,F(-.56,v+.56),y+1.3,.04,.026,gold,56,6);limb(b,F(-.34,v+.55),y+.82,F(-.25,v+.6),y+.45,.04,.026,gold,56,6)
}
function awake(b,F,near){ // Bodh Gaya: the hand touches the earth, the pipal spreads behind
  const y=8.62;tree(b,F,0,y,2.35,6.2,.04,3,near)
  if(near)for(let i=0;i<22;i++){const a=i*2.4,r=.3+.036*i;b.blob(...F(r*1.05*Math.cos(a),6.2),y+2.55+r*.75*Math.sin(a),.1,.12,.03,i%3?gold:0xf0c45c,56,5,F.a)}
  b.drum(...F(0,6.9),y,.72,.18,bronze,56,.68,near?18:8);petals(b,F(0,6.9),y,.72,near?14:7,.2,gold)
  statue(b,'buddha',F(0,6.9),y+.18,F.a,1.5,0xd9a63c,56,near?1:2,true)
}
function grille(b,F){ // wrought screen across the opening
  const v=7.72,g=0xe0b24a
  for(const y of [8.68,9.28])b.beam(F(-inner,v),F(inner,v),y,y,.035,g,56)
  for(let i=0;i<=10;i++){const u=-inner+.02+i*(2*inner-.04)/10;b.drum(...F(u,v),8.62,.014,.78,g,56,.014,4);b.drum(...F(u,v),9.4,.034,.12,g,56,0,4)}
  for(let i=0;i<5;i++)for(let j=0;j<6;j++){const u=-1.04+i*.52,p=k=>[F(u+.15*Math.cos(k*tau/6),v),8.98+.19*Math.sin(k*tau/6)],[s,y]=p(j),[t,h]=p(j+1);b.quad([[s,y-.012],[t,h-.012],[t,h+.012],[s,y+.012]],g,56)}
  b.box(...F(0,7.62),1.1,.05,L2+.12,.36,0xe2bb58,F.a,56,56)
}
function stupa(b,near){
  const N=near?96:32
  // Drum: smooth plaster below, a ledge, boards of plaster, a second ledge, the dome.
  const hole=near?(i,y)=>y<13.4&&((i+3)%24)<6:()=>false
  shell(b,near?[[R0,L2,.9,1],[R0,10.8,.35,1],[R0,13.55,.5,1],[R0,14.2,1,1]]:[[R0,L2,.6,1],[R0,14.2,.6,1]],N,hole)
  shell(b,[[R0-.03,14.4,.4,1],[R0-.03,17.2,1,1]],N)
  const dome=[];for(let i=0;i<=(near?11:6);i++){const t=i/(near?11:6)*1.27;dome.push([7.72*Math.cos(t)**.94,17.42+6.25*Math.sin(t),.25+.6*(t>1?1:0)])}
  shell(b,dome,near?80:32)
  for(const [y,r] of [[14.18,7.83],[17.18,7.95]])b.lathe(...at,[[r-.32,y],[r,y+.06],[r,y+.2],[r-.3,y+.27]],0xe9e7df,50,near?64:18)
  if(near)b.lathe(...at,[[R0+.22,L2],[R0+.22,L2+.4],[R0,L2+.5]],0xdedcd3,50,near?64:24)
  if(near){
    for(const y of [9.6,10.7,11.8,12.9])seam(b,R0+.035,y,.028,64,0xdad8cf,portal)
    seam(b,R0+.035,13.85,.028,64)
    for(let i=0;i<120;i++){const t=i*tau/120,p=polar(R0-.03,t-.0035),q=polar(R0+.05,t),r=polar(R0-.03,t+.0035);b.wall(p,q,14.42,17.2,0xe2e0d8,50,.1,1);b.wall(q,r,14.42,17.2,0xf3f1ea,50,.1,1)}
    // Plaster joints on the dome: courses, and staggered uprights between them.
    for(let i=1;i<10;i++){
      const t=i*.125,q=t+.125,r=k=>7.72*Math.cos(k)**.94+.03,y=k=>17.44+6.25*Math.sin(k),n=48
      seam(b,r(t),y(t),.026,64,0xd6d4ca)
      if(i<9)for(let j=0;j<n;j+=i>6?2:1){const e=(j+(i%2)*.5)*tau/n,w=.012/r(t);b.quad([[polar(r(t),e-w),y(t)],[polar(r(t),e+w),y(t)],[polar(r(q),e+w),y(q)],[polar(r(q),e-w),y(q)]],0xdddbd2,50)}
    }
  }
  // Square neck with a gilt sun on each face, two horned cornices.
  const neck=(w,y,h,c=lime,id=50)=>b.box(...at,w,w,y,h,c,turn,id,50)
  neck(5.2,23.0,.45,0xe8e6de);neck(4.5,23.4,1.75);neck(5.3,25.12,.2);neck(6.1,25.32,.18);neck(6.7,25.5,.2);neck(5.6,25.7,.2)
  for(let i=0;i<4;i++){
    const F=local(at,turn+i*pi/2)
    if(near)for(const s of signs)b.box(...F(s*2.05,2.05),.55,.55,23.4,1.72,0xeceae2,F.a,50,50)
    if(near){b.blob(...F(0,2.27),24.3,.24,.24,.06,gold,56,10,F.a);for(let k=0;k<12;k++){const c=Math.cos(k*tau/12),s=Math.sin(k*tau/12);b.quad([[F(.26*c-.04*s,2.28),24.3+.26*s+.04*c],[F(.26*c+.04*s,2.28),24.3+.26*s-.04*c],[F(.46*c,2.28),24.3+.46*s],[F(.46*c,2.28),24.3+.46*s]],gold,56)}}
    // Horns rise from the corners and between them.
    b.quad([[F(2.75,3.35),25.7],[F(3.35,3.35),25.7],[F(3.5,3.5),26.32],[F(3.2,3.35),25.95]],lime,50);b.quad([[F(3.35,2.75),25.7],[F(3.35,3.35),25.7],[F(3.5,3.5),26.32],[F(3.35,3.2),25.95]],lime,50)
    if(near)for(const u of [-1.6,0,1.6])b.box(...F(u,3.2),.42,.24,25.7,.34,lime,F.a,50,50,.4)
  }
  // Gilt: eight-sided steps, a ringed cone, parasol, lotus and jewel.
  for(const [r,y,h,t,c] of [[2.35,25.88,.62,2.2,0xd79f3d],[2.62,26.5,.16,2.62,gold],[2.3,26.66,.4,1.75,0xb9782e],[1.85,27.06,.14,1.85,gold]])b.drum(...at,y,r,h,c,56,t,8)
  if(near)for(const p of ring(at,2.6,8,turn+tau/16))b.blob(...p,26.72,.12,.17,.12,gold,56,6)
  const cone=[[1.5,27.2]];for(let i=0;i<9;i++){const r=1.42-.105*i,y=27.28+i*.4;cone.push([r*.8,y],[r,y+.1],[r,y+.24],[r*.8,y+.34])}
  cone.push([.42,31],[.95,31.12],[.98,31.22],[.5,31.42],[.32,31.75],[.3,32],[.62,32.4],[.58,32.75],[.22,33.05],[.2,33.3],[.4,33.6],[.33,33.95],[.1,34.25],[.07,34.6],[0,35])
  b.lathe(...at,cone,gold,56,near?20:7,1.2)
  if(near){petals(b,at,31.05,.95,16,.3,0xf0c45c);petals(b,at,32.2,.55,10,.34,0xf0c45c)}
}
function niches(b,near){
  const story=[preacher,birth,sleeper,awake],blue=0x2453a6
  for(let i=0;i<4;i++){
    const F=local(at,turn+i*pi/2);frameOf(b,F,near)
    if(!near){b.wall(F(-inner,7.86),F(inner,7.86),L2,spring+inner*.7,i?0x3b5f9e:0xc79b4a,50);b.blob(...F(0,7.8),10,.8,1.3,.3,gold,56,8,F.a);continue}
    alcove(b,F,near,i?blue:lime);story[i](b,F,near);grille(b,F)
  }
}
function terraces(b,near){
  const n=near?72:28
  for(const [r,y,h] of [[R2,0,L1],[R1,L1,L2-L1]]){
    for(let i=0;i<n;i++){
      const A=i*tau/n,B=(i+1)*tau/n,p=polar(r,A),q=polar(r,B)
      const put=(t,k,d)=>{const w=polar(r,t);b.vert(w,k,damp(t*2,d,r),50,t*r/3,-k/3,[(w[0]-at[0])/r,0,(w[1]-at[1])/r])}
      if(r===R1&&Math.abs(Math.sin((A+B)/2)*r)<2.7&&Math.cos(A)>0)continue
      put(A,y,1);put(B,y,1);put(B,y+h,.7);put(B,y+h,.7);put(A,y+h,.7);put(A,y,1)
      if(near&&i%3===0&&!(Math.cos(A)>0&&Math.abs(Math.sin(A)*r)<(r===R2?5.4:3.6)))b.box(...polar(r+.05,A),.1,.42,y,h-.1,0xe9e7de,turn+pi/2-A,50,50)
      if(near&&!(Math.cos(A)>0&&Math.abs(Math.sin(A)*r)<4))for(const k of [1.4,2.8])if(k<h)b.wall(polar(r+.03,A),polar(r+.03,B),y+k,y+k+.025,0xd8d6cc,50)
    }
    const open=t=>r===R1&&(t<.262||t>tau-.262)
    for(let i=0;i<(near?n*2:n);i++){ // cornice, cut where the stair comes up
      const m=near?n*2:n,A=i*tau/m,B=(i+1)*tau/m;if(open((A+B)/2))continue
      const q=(t,k)=>polar(r+k,t);b.quad([[q(A,.02),y+h-.26],[q(B,.02),y+h-.26],[q(B,.14),y+h-.18],[q(A,.14),y+h-.18]],0xeceae2,50,.3,.1);b.wall(q(A,.14),q(B,.14),y+h-.18,y+h-.03,0xeceae2,50,.3,.1)
      if(near)b.quad([[q(A,.14),y+h-.03],[q(B,.14),y+h-.03],[q(B,-.1),y+h-.03],[q(A,-.1),y+h-.03]],0xe4e2da,50,.3,.1)
    }
    if(near)b.lathe(...at,[[r+.16,y],[r+.16,y+.34],[r,y+.42]],0xc9c6bb,53,n)
  }
  annulus(b,R1-.1,R2,L1,0xe4e0d5,54,n);annulus(b,R0-1,R1,L2,0xe4e0d5,54,n,[W+.02,10.4])
  if(near)for(const f of flights)f.draw(b,near)
  else for(const [a,c,y,h] of [[28.5,19.4,0,L1],[17,10.4,L1,L2]])b.quad([[P(-W,a),y],[P(W,a),y],[P(W,c),h],[P(-W,c),h]],0xc9c5ba,54,2,5)
  const block=[P(-W,19.4),P(W,19.4),P(W,16.9),P(-W,16.9)]
  b.flat(block,L1,0xe4e0d5,54,undefined,2)
  for(const s of signs){
    slab(b,wing(s),0,L1,lime,50,54)
    for(const [u,v,y,h] of cheeks){ // solid cheek with a raised coping that follows the flight
      const i=W+.02,o=3.36
      for(const k of [i,o])b.quad([[P(s*k,u),0],[P(s*k,v),0],[P(s*k,v),h+1.02],[P(s*k,u),y+.95]],lime,50,4,2.5)
      b.quad([[P(s*i,u),0],[P(s*o,u),0],[P(s*o,u),y+.95],[P(s*i,u),y+.95]],lime,50,.2,1);b.quad([[P(s*i,v),y],[P(s*o,v),y],[P(s*o,v),h+1.02],[P(s*i,v),h+1.02]],lime,50,.2,1)
      b.beam(P(s*3.17,u+.06),P(s*3.17,v-.06),y+1.1,h+1.17,.54,lime,52)
      if(near){const m=Math.round((u-v)/1.05);for(let k=0;k<m;k++){const t=(k+.5)/m,w=u+(v-u)*t;b.quad([[P(s*3.39,w+.32),y+(h-y)*(k+.2)/m+.42],[P(s*3.39,w-.32),y+(h-y)*(k+.8)/m+.42],[P(s*3.39,w-.32),y+(h-y)*(k+.8)/m+.82],[P(s*3.39,w+.32),y+(h-y)*(k+.2)/m+.82]],0xbcbab0,50)}}
      b.box(...P(s*3.17,u),.62,.62,y,1.26,lime,turn,50,52);b.box(...P(s*3.17,u),.74,.74,y+1.26,.12,lime,turn,50,52)
    }
    parapet(b,[P(s*3.36,19.2),P(s*4.8,19.2),P(s*4.8,15.45)],L1,near)
  }
  for(const [line,y] of rims)parapet(b,near?line:line.filter((_,i)=>i%3===0||i===line.length-1),y,near)
}
export const core=staged([stupa,niches,terraces].map(fn=>(b,near)=>court.lay(b,()=>fn(b,near))))
// ---- the court ----
function kiosk(b,s,near){ // inscriptions behind glass under a little stepped hat
  const F=local(P(s*4.78,27),turn),box=(u,v,w,d,y,h,c,id=50,k=1)=>b.box(...F(u,v),w,d,y,h,c,turn,id,50,k)
  box(0,0,2.66,3.3,0,.3,lime);for(const u of signs)for(const v of signs)box(u*1.08,v*1.4,.34,.34,.3,2.0,lime)
  box(0,0,1.9,2.6,.3,1.95,0xe5e3db);box(0,0,2.9,3.6,2.28,.2,lime);box(0,0,2.6,3.2,2.48,.62,lime,50,.25)
  for(const [u,v,w,t] of [[0,1.33,1.62,0],[s*.98,0,2.2,-s*pi/2]]){
    const G=local(F(u,v),turn+t);b.box(...G(0,.01),w,.05,.72,1.3,0x25282b,G.a,56,56);b.wall(G(-w*.45,.05),G(w*.45,.05),.8,1.94,0x1b1f22,52)
    if(near)for(let k=0;k<9;k++)b.wall(G(-w*.38,.075),G(w*(.38-.2*hash(k+s)),.075),1.8-k*.11,1.83-k*.11,0xd8c48a,50)
  }
}
function stele(b,near){
  const f=monument,box=(v,w,d,y,h,c=granite,k=1)=>b.box(...f(0,v),w,d,y,h,c,turn,53,48,k)
  box(0,6.2,6.2,-.3,.56,0xaeb3b4);box(0,5.1,5.1,.26,.26,0xa3a9ab);box(-.25,3.3,2.9,.52,.62,0x7f878c);box(-.25,2.7,2.3,1.14,.5,0x8d9499);box(-.25,1.95,1.5,1.64,.42,0x7a8287)
  box(-.25,1.1,.5,2.06,3.5,0x6e7a83);b.box(...f(0,-.25),1.14,.54,5.56,.16,0x7a868e,turn,53,53,.8)
  if(!near)return
  // Seven brush characters and the smaller line beneath, in gold.
  for(let k=0;k<7;k++)for(let j=0;j<5;j++){const u=(hash(k*5+j)-.5)*.3,y=5.1-k*.42+(hash(k+j*3)-.5)*.24,w=.08+.12*hash(j+k*9);j%2?b.wall(f(u-w,.02),f(u+w,.02),y,y+.035,0xf0c24a,56):b.wall(f(u-.018,.02),f(u+.018,.02),y-w,y+w,0xf0c24a,56)}
  b.wall(f(-.7,.52),f(.7,.52),1.72,1.98,0xe0b24a,56)
  b.box(...f(0,1.85),.8,.6,.52,.46,0x5d6569,turn,53,53);b.lathe(...f(0,1.85),[[.2,.98],[.27,1.1],[.24,1.22],[.2,1.22]],0x6d5a3a,56,12);for(let i=0;i<7;i++)b.drum(...f(.09*Math.sin(i*2.1),1.85+.09*Math.cos(i*2.1)),1.2,.006,.24,0x8a3a2a,50,.006,4)
  for(const s of signs){pot(b,f(s*1.9,1.9),.52,1.1,0x8a8f90);b.blob(...f(s*1.9,1.9),1.05,.32,.24,.32,0xe88a22,50,8)}
}
function grounds(b,near){
  court.bank(b,near)
  court.lay(b,()=>{
    b.flat(court.rim,0,0xeef4e4,45,triangles(court.rim),2.5)
    annulus(b,R2-.1,18.7,.035,0xd8d3c6,54,near?56:24)
    const front=[P(-3.6,34),P(3.6,34),P(7.2,30.4),P(7.2,24.9),P(3.3,24.9),P(-3.3,24.9),P(-7.2,24.9),P(-7.2,30.4)]
    b.flat(front,.06,0xe6e1d6,60,triangles(front),2)
    b.flat([P(-7.2,29),P(-3.6,29),P(-3.6,25.6),P(-7.2,25.6)].map(p=>p),.085,0xd8d3c6,54,undefined,2)
    if(near)for(const q of along(court.rim,.32,true))slab(b,q,-.35,.5,0xbdb8ac,53,54)
    for(const s of signs)kiosk(b,s,near)
    stele(b,near)
    if(!near)return
    // Shoes stay below; boards say so in two languages.
    shoeRack(b,P,-8.2,24.2,.0,2.4,3);looseShoes(b,P,-2.1,29.25,.08,9,1.5);looseShoes(b,P,2.2,29.2,.08,8,1.4);looseShoes(b,P,-6.9,24.9,.05,6,2)
    looseShoes(b,P,2.3,18.6,L1+.01,5,.9)
    board(b,P,-6.6,31.6,.02,3,1.35,.75,[['stupa',.36,.86],['stupaEn',.2,.52,0xf4d558],['quiet',.15,.18]],0x1f4f7a)
    board(b,P,7.4,31.2,.02,2.6,1.25,.75,[['shoes',.23,.86],['shoesEn',.15,.6,0xf4d558],['quietEn',.2,.2]],0x8a2320)
    board(b,P,10.6,30.2,.02,1.4,1.0,.8,[['notice',.22,.72]],0xe9e4d4,0x6d4a30,0x6d4a30)
    for(let i=0;i<5;i++)b.box(...P(10.12+i*.24,30.24),.19,.012,.95+.06*(i%2),.4,[0xffffff,0xf2e7b8,0xd8e6ee][i%3],turn,50,50)
    shrineBox(b,P,4.5,29.9,.08)
    // White marker stones and the steel fence behind the monument.
    for(const [u,v] of [[-7.6,33],[7.9,33.2],[-15.6,24]]){b.box(...P(u,v),.42,.24,0,.95,lime,turn,50,50);b.box(...P(u,v+.13),.24,.02,.3,.4,0x3b4247,turn,50,50)}
    const fence=[P(-7.9,33.6),P(-16.1,33.6),P(-19.1,3)];rail(b,fence.map(p=>[p,0]),near,{h:1.15,c:0x5b7f95,rows:3,gap:2.1})
    rail(b,[[P(13.1,33.4),0],[P(18.9,3),0]],near,{h:1.15,c:0x5b7f95,rows:3,gap:2.1})
    solarLamp(b,P(-9.4,33.1),0,turn);solarLamp(b,P(12.6,24),0,turn+1)
    for(const [u,v,r] of [[11.4,21.4,.2],[9.6,24.6,-.4],[-6.6,21.6,.5]])bench(b,local(P(u,v),turn+r),0,0,0)
    // Low kerbs round the flower beds.
    for(const bed of beds)for(const q of along(bed.ring,.14,true))slab(b,q,-.05,.21,0xf0eee6,50)
    for(const bed of beds)b.flat(bed.ring,.04,0xd8c4ae,46,triangles(bed.ring),1.5)
  })
}
const beds=[[8.6,23.4,3.4,1.5,.5],[-5.6,30,.01,.01,0],[11.2,27.4,2.8,1.8,0]].filter(b=>b[2]>1).map(([u,v,w,d,r])=>{const f=local(P(u,v),turn+r);return {f,w,d,ring:[f(-w/2,-d/2),f(w/2,-d/2),f(w/2,d/2),f(-w/2,d/2)]}})
for(const s of signs){ // crescents along the foot of the terrace
  const a=s>0?.42:-.95,n=6;beds.push({s,ring:[...Array.from({length:n},(_,i)=>polar(R2+.3,a+i*.106)),...Array.from({length:n},(_,i)=>polar(R2+1.25,a+(n-1-i)*.106))]})
}
function monastery(b,near){
  abbeyPad.bank(b,near)
  abbeyPad.lay(b,()=>{
    b.flat(abbeyPad.rim,0,0xe0dccf,60,triangles(abbeyPad.rim),2)
    const cream=0xefe6d0,brown=0x6b4634,tile=0x9b5a44
    slab(b,abbey,-.8,1.14,0xb4aea2,53,48);slab(b,abbey,.34,6.3,cream,50)
    // Hipped tile roof over the bent plan, with a skirt between the floors.
    const ends=[[-2221.6,951.2],[-2211.4,954.1]],near2=p=>length(p,ends[0])<length(p,ends[1])?ends[0]:ends[1]
    for(const [k,y,h,flat] of [[1.12,6.55,2.9,false],[1.1,3.42,.62,true]])abbey.forEach((p,i)=>{
      const q=abbey[(i+1)%abbey.length],o=v=>{const l=length(abbeyMid,v);return mix(abbeyMid,v,1+(k-1)*11/l)},A=o(p),B=o(q),l=length(A,B)
      const C=flat?mix(abbeyMid,q,1.005):near2(q),D=flat?mix(abbeyMid,p,1.005):near2(p)
      b.quad([[A,y],[B,y],[C,y+h],[D,y+h]],tile,58,l/2.2,flat?.6:2.6);b.quad([[A,y-.06],[B,y-.06],[mix(abbeyMid,q,1),y+.05],[mix(abbeyMid,p,1),y+.05]],brown,30,l/2,.5);b.beam(A,B,y+.05,y+.05,.17,brown,30)
      if(near&&!flat)b.beam(A,D,y+.1,y+h+.1,.2,0x84493a,58)
    })
    b.beam(...ends,9.62,9.62,.32,0x84493a,58);for(const e of ends)b.lathe(...e,[[.2,9.5],[.3,9.75],[.1,10],[.16,10.15],[0,10.6]],gold,56,near?12:6)
    const box=(u,v,w,d,y,h,c,id=50)=>b.box(...M(u,v),w,d,y,h,c,M.a,id,id)
    for(const y of [.34,3.95])for(let i=0;i<7;i++){
      const u=-9.3+i*3.1;if(y<1&&i===3)continue
      box(u,.05,1.75,.1,y+.8,1.45,brown,30);b.wall(M(u-.76,.13),M(u+.76,.13),y+.9,y+2.15,0x9cb7bf,64,2,1);if(near)box(u,.15,.05,.05,y+.88,1.28,brown,30);box(u,.12,1.95,.3,y+.7,.1,0xcfc6b2,53)
    }
    // Porch: two steps, posts, a small gable and the name.
    box(0,1.45,5.8,2.95,0,.17,0xb4aea2,54);box(0,1.3,5.2,2.6,.17,.17,0xc2bcb0,54)
    for(const s of signs){box(s*2.2,2.35,.26,.26,.34,2.55,brown,30);b.quad([[M(s*2.95,2.95),2.98],[M(s*2.95,0),2.98],[M(0,0),4.15],[M(0,2.95),4.15]],tile,58,1.4,1.5)}
    b.quad([[M(-2.6,2.7),3],[M(2.6,2.7),3],[M(0,2.7),4],[M(0,2.7),4]],cream,50);box(0,2.5,4.9,.2,2.76,.24,brown,30)
    box(0,.08,2.1,.12,.34,2.35,0x3a2a22,30);for(const s of signs)box(s*.5,.16,.92,.05,.4,2.2,0x7a4f36,30)
    if(!near)return
    letter(b,M,'monastery',0,2.75,3.22,.34,0x7a1f1a,1.9);b.blob(...M(0,2.72),3.78,.12,.12,.04,gold,56,8,M.a)
    // The big prayer drum of the order on its stand, and a hanging bell.
    b.lathe(...M(1.75,1.0),[[.32,.95],[.44,1.05],[.47,1.3],[.44,1.55],[.32,1.65],[0,1.65]],0x8a4a30,30,14);for(const s of signs)box(1.75+s*.38,1.0,.07,.6,.34,.7,brown,30)
    for(const s of signs)pot(b,M(s*3.4,2.9),0,1.2)
    shoeRack(b,M,-4.6,.55,0,1.9,2);looseShoes(b,M,-1.6,3.3,.0,6,1.2)
    bench(b,M,6.4,2.6,0);solarLamp(b,M(-10.8,5.6),0,M.a)
    ;[0x2f5a9e,0xeeeae0,0xc0352c,0x3c8a56,0xe9b52e].forEach((c,i)=>lungta(b,M(8.6+i*.8,5.4),0,6.2+.3*(i%2),c,M.a+.3))
    for(const q of along([M(-12,6.3),M(-3,6.3)],.3))slab(b,q,-.35,.85,0xb7b1a5,53,54)
  })
}
function shelter(b,near){
  shelterPad.bank(b,near)
  shelterPad.lay(b,()=>{
    b.flat(shelterPad.rim,0,0xd8d3c6,54,triangles(shelterPad.rim),2)
    const posts=ring(rest,4.1,6,.26),eave=ring(rest,5,6,.26)
    for(const p of posts){if(!near){b.box(...p,.24,.24,0,2.75,lime,.26,50,50);continue}b.drum(...p,0,.13,2.75,lime,50,.11,10);b.box(...p,.42,.42,0,.3,0xaaa598,.26,53,53)}
    eave.forEach((p,i)=>{const q=eave[(i+1)%6];b.quad([[p,2.72],[q,2.72],[rest,4.35],[rest,4.35]],0xa4574a,58,2.4,2.4);b.beam(p,q,2.76,2.76,.14,0x6b4634,30);b.quad([[p,2.7],[q,2.7],[rest,2.95],[rest,2.95]],0xcabda4,30,2,2)})
    b.lathe(...rest,[[.22,4.2],[.28,4.4],[.08,4.7],[0,5]],gold,56,8)
    if(near)posts.forEach((p,i)=>{if(i===3||i===0)return;const q=posts[(i+1)%6],m=mix(p,q,.5),F=local(mix(m,rest,.09),Math.atan2(q[1]-p[1],q[0]-p[0]));b.box(...F(0,0),3.2,.42,.38,.07,0x8a6a4a,F.a,30,30);for(const s of signs)b.box(...F(s*1.3,0),.16,.36,0,.38,0xaaa598,F.a,53,53)})
  })
}
function tea(b,near){
  teaPad.bank(b,near)
  teaPad.lay(b,()=>{
    b.flat(teaPad.rim,0,0xe2d3bf,46,triangles(teaPad.rim),2.5)
    teaHouse(b,Object.assign((u,v)=>T(u-3,v),{a:T.a}),0,near)
    if(!near)return
    table2.forEach((p,i)=>{const f=local(p,T.a+.2*i);table(b,f,0,0,0,[0x3b7fa6,0xb5342a,0x3f7a57][i]);for(const s of signs)stool(b,f(s*.82,.05),0,[0xb5342a,0x2f6f9c][i%2])})
    stall(b,T,7.4,-2.4,0,'tea',2,'sheet');bench(b,T,-6.8,3.6,0)
    flags(b,T(-9,-5),3.4,T(9.6,-5),3.2,near);b.drum(...T(-9,-5),0,.045,3.5,0xb59a62,30,.03,6);b.drum(...T(9.6,-5),0,.045,3.3,0xb59a62,30,.03,6)
  })
}
export const yard=staged([grounds,monastery,shelter,tea])
// ---- the way up from Phewa lake, ways 239279341 and 302393860 ----
const trail=[[-2235.7,466.9],[-2233.7,477.8],[-2233.1,494.4],[-2236.6,516.3],[-2244,544.4],[-2251.2,551.9],[-2259.7,560.6],[-2269.7,571],[-2281,585.4],[-2302.7,601],[-2288.5,612.4],[-2305.1,627.6],[-2310,629.4],[-2316.1,633.1],[-2310,639.6],[-2319.3,646.8],[-2309.4,658.5],[-2325.9,659],[-2327.2,671.9],[-2349.7,675.7],[-2361.9,684.1],[-2363.8,696.4],[-2348.5,709.1],[-2343.6,723.9],[-2345.3,739.2],[-2344.4,752.5],[-2340.4,760.3],[-2334.3,759.4],[-2323.6,755.7],[-2317,757.5],[-2313.7,773.6],[-2314.9,781.5],[-2311.4,799.8],[-2304.6,819.2],[-2294.5,824.5],[-2284.3,827.6],[-2259.1,843.3],[-2250.2,857.5],[-2257.9,871.8],[-2260,881.6]]
const ridgeWay=[[-2207.6,935.2],[-2214.9,933.3],[-2224.9,931.3],[-2245.1,935.9],[-2265.7,936.2],[-2276.9,930.7],[-2289.9,918.7],[-2304.7,903.5],[-2318.2,893.4],[-2323.2,890.3],[-2331.3,891],[-2349.3,898]]
const south=[[-2293.7,1049.8],[-2292.5,1047.4],[-2292.1,1044.5],[-2290.7,1041.3],[-2287.9,1035.7]]
function forest(b,near){
  if(!near)return
  steps(b,trail,near);steps(b,ridgeWay,near,1.5,1.3)
  for(const [i,k] of [[4,1],[16,-1],[25,1],[34,-1]]){ // resting walls where the climb bends
    const f=local(trail[i],hash(i)*6),p=f(0,1.7*k);b.box(...p,1.9,.55,-.6,1.05,0xb1aca0,f.a,53,54)
  }
  const s=local(trail[39],2.6);board(b,s,1.6,.4,0,1.9,.6,1.3,[['trail',.2,.2]],0x3a5a3c,0xd8cfae,0x6d4a30)
  const t=trail[31];flags(b,[t[0]-6,t[1]-2],3.6,[t[0]+7,t[1]+3],3.8,near)
}
// ---- planting: beds in rows, open lawn on the crest, forest below it ----
const trees=[]
for(const bed of beds){
  if(bed.f)for(let u=-bed.w/2+.4;u<bed.w/2-.2;u+=.62)for(let v=-bed.d/2+.4;v<bed.d/2-.2;v+=.6)trees.push([...bed.f(u,v),v<0?'rose':'marigold',.75+.3*hash(u*9+v)])
  else for(let i=0;i<9;i++){const a=(bed.s>0?.42:-.95)+.03+i*.06;trees.push([...polar(R2+.78,a),i%3?'marigold':'rose',.8+.25*hash(i)])}
}
for(const [u,v,k,s] of [[-14.8,20.5,'shrub',1],[-9,20.2,'shrub',.9],[12.2,19.4,'shrub',1.1],[-13,31.9,'rose',1],[-14,31.5,'rose',.9],[12.2,32.4,'bottlebrush',.55]])trees.push([...P(u,v),k,s])
for(const [u,v,k,s] of [[-9.6,4.6,'rose',1],[-8.8,4.7,'marigold',1],[9.4,2.3,'bottlebrush',.7],[3.4,3.2,'marigold',.9],[-3.4,3.2,'marigold',.9]])trees.push([...M(u,v),k,s])
const houses=(x,z)=>z>1022||Math.hypot(x+2264.6,z-992.7)<8
const paths=[[[-2185.9,991.3],[-2201,989.1],[-2205.4,984.7],[-2226.2,980.7],[-2271.3,971.4],[-2281.2,965.8],[-2291.7,960.6]],ridgeWay,trail,[[-2202,961.1],[-2205.2,965.3],[-2214,966.1],[-2226.2,980.7]],[[-2322.9,890],[-2372,914],[-2399,935],[-2472,934]]]
const nearPath=(x,z,r)=>nearLine(paths,x,z,r)
for(let i=-18;i<=18;i++)for(let j=-18;j<=18;j++){
  const g=hash(i*31+j*7.7),x=at[0]+(i+.8*hash(i+j*13)-.4)*7.2,z=at[1]+(j+.8*hash(i*17+j)-.4)*7.2,d=Math.hypot(x-at[0],z-at[1])
  if(d>131||houses(x,z)||nearPath(x,z,2.6)||pads.some((p,k)=>p.gap(x,z)<(k?3.2:5.5)))continue
  // The view stays open to the lake and the snows, and along the crest.
  const crest=z>925&&z<985&&x>-2310,lake=z<at[1]-18&&Math.abs(x-at[0])<46
  if(crest&&g>.2||lake&&d<52&&g>.24||g>.86)continue
  // The south bank is a garden at the crest, growing into taller
  // forest down the slope. Keep the white dome visible above the trees.
  const southBank=z>at[1]+8&&d<57
  const bush=(lake||crest||d<36)&&g<.16||southBank&&d<33
  const height=southBank?.42+.58*Math.max(0,(d-32)/25):1
  trees.push([x,z,bush?'shrub':['camphor','silkoak','pine','camphor','jacaranda','camphor','bamboo'][Math.floor(g*61)%7],bush?1.3:height*(.62+.42*hash(g*77))])
}
const visitors=[
  person(P,-1.7,30.6,'photo',pi),person(P,1.2,32.4,'photo',pi,{kind:'F02'}),person(P,-.4,31.4,'talk',1.2),person(P,.5,31.7,'talk',-1.9),
  person(P,5.7,30.4,'offer',pi+.5),person(P,-4.6,30.2,'read',pi),person(P,8,29.7,'talk',.8),person(P,8.8,30.1,'listen',-2),
  person(P,1.7,18.4,'photo',.3),person(P,-1.2,9.0,'offer',pi),person(P,1.3,9.2,'offer',pi,{kind:'M14'}),person(P,4.6,10.4,'photo',.5),person(P,-5.2,10.2,'talk',-.2),person(P,-6.1,9.8,'talk',.5),
  person(local(at,turn+pi/2),.6,9.3,'offer',pi),person(local(at,turn+pi/2),-2,11.2,'photo',0),person(local(at,turn-pi/2),.4,9.3,'offer',pi),person(local(at,turn-pi/2),2.4,11.2,'photo',.2),person(local(at,turn+pi),-.8,9.4,'offer',pi),
  person(polarFrame(14,.9),0,0,'photo',0),person(polarFrame(14.4,1.5),0,0,'phone',.2),person(polarFrame(14.2,-1.1),0,0,'photo',0),person(polarFrame(14.2,-1.22),0,0,'talk',1.4),person(polarFrame(14.4,2.4),0,0,'talk',.3),
  person(local(P(11.4,21.4),turn+.2),.4,0,'talk',0,{seat:.45,kind:'M08'}),person(local(P(11.4,21.4),turn+.2),-.4,0,'tea',0,{seat:.45,kind:'M03'}),
  person(M,.9,3.6,'talk',.4,{kind:'M14'}),person(M,6.4,2.7,'read',0,{seat:.45,kind:'M07'}),
  person(T,-3.6,-1.1,'sort',0),person(T,-2,1.4,'tea',pi),...table2.map((p,i)=>person(local(p,.26),-.82,.05,['tea','talk','tea'][i],-pi/2,{seat:.43,kind:['M07','M02','M08'][i]})),person(T,7.4,-3.4,'call',0),person(T,6.9,-1.1,'talk',pi)
]
function polarFrame(r,t){return local(polar(r,t),turn-t)}
export const peace={name:'World Peace Pagoda',ne:'विश्व शान्ति स्तूप',at,radius:172,far:5200,flood:[3,34],budget:45000,
  stops:[[...P(0,32.8),'East stair'],[...M(0,5.2),'Monastery'],[...T(1.5,4.6),'Tea house']],ids:[596603713,481335200,596603710,596603712,684248881],
  solids,floor,trees,visitors,noStreetProps:(x,z,r=0)=>Math.hypot(x-at[0],z-at[1])<38+r,
  draw(b,near){core(b,near);yard(b,near)}}
peace.sections=[
  {name:peace.name,at,radius:34,far:5200,flood:[3,34],draw:core},
  {name:peace.name,part:'court',flood:[1,30],at,radius:158,near:40,far:900,draw:yard},
  {name:peace.name,part:'trail',at:[-2290,682],radius:270,near:20,far:0,decor:true,flood:[0,0],draw:forest}
]
