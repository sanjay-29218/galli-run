import {visitor} from './civic.js'
// Planted island 194581975 inside the ring of way 171020947.
// Its geometric centre is about 5 m east of the Jawalakhel POI.
import {withStatues} from '../statues.js'
import {statue,lean,rafter} from './lean.js'
const X=452.94,Z=3669.43,pi=Math.PI,stone=0xcabfae,green=0x35574c,gold=0xcba55b,cream=0xe6ddbf
const point=(r,a)=>[X+r*Math.cos(a),Z+r*Math.sin(a)]
const circle=(r,n)=>Array.from({length:n},(_,i)=>point(r,i*2*pi/n))
const trees=[],solids=[circle(7.19,48)],fence=[]
for(let i=0;i<60;i++){
  const a=i*pi/30
  if(i%30===0||i%30===29)continue
  const b=a+pi/30
  fence.push(a)
  solids.push([point(16.52,a),point(16.52,b),point(16.74,b),point(16.74,a)])
  if(i%5===2)trees.push([...point(13.4,a+.05),i%10===2?'palm':'shrub',.86+.15*Math.sin(i*9),.2])
  trees.push([...point(9.2+.28*Math.sin(i),a),i%3?'marigold':'rose',1.12+.1*Math.sin(i*6),.2])
  if(i%3)trees.push([...point(15.55,a),'shrub',.88+.11*Math.cos(i),.2])
}
function* draw(b,near){
  const n=near?120:40
  for(let i=0;i<n;i++){
    const a=i*2*pi/n,c=(i+1)*2*pi/n
    for(const [r,R,y,col,id] of [[7.1,8.51,.206,cream,54],[8.51,16.35,.2,0x99c091,45],[16.35,17.15,.2,i%2?cream:0x46484a,51]]){
      b.flat([point(r,a),point(R,a),point(R,c),point(r,c)],y,col,id,undefined,2.5)
    }
    b.wall(point(17.15,a),point(17.15,c),.02,.2,i%2?cream:0x46484a,51)
    if(near&&i%40===39)yield
  }
  // Swept buttresses separated by four shallow reflecting pools.
  b.drum(X,Z,.02,7.21,.47,stone,53,7.21,near?72:32)
  b.lathe(X,Z,[[7.22,.43],[7.25,.58],[6.88,.58],[6.88,.45]],cream,54,near?80:32)
  b.flat(circle(6.89,64),.513,0xc2d3cf,44,Array.from({length:62},(_,i)=>[0,i+1,i+2]).flat(),1)
  const profile=[[6.8,.52],[5.61,.73],[4.53,1.16],[3.61,1.76],[2.88,2.58],[2.26,3.52],[1.72,4.56],[1.25,5.79],[1.07,6.47]]
  for(let j=0;j<4;j++){
    const t=j*pi/2+.53
    const edge=(i,s)=>{
      const [r,y]=profile[i],w=.41+.4*i/8
      return [point(Math.hypot(w,r),t+s*Math.atan2(w,r)),y]
    }
    for(let i=1;i<profile.length;i++){
      const l=edge(i-1,-1),r=edge(i-1,1),L=edge(i,-1),R=edge(i,1)
      b.quad([l,r,R,L],cream,54)
      for(const s of [-1,1]){
        const a=edge(i-1,s),c=edge(i,s),core=(q,h)=>[point(.65,t+q*.79),h]
        b.quad([a,c,core(s,c[1]),core(s,a[1])],stone,53)
        if(near)b.beam(a[0],c[0],a[1]+.051,c[1]+.051,.074,cream,54)
      }
    }
    if(near)for(let i=0;i<4;i++){
      const a=t+.32+.32*i
      b.drum(...point(6.12,a),.51,.08,.22,green,56,.05,10)
      b.drum(...point(6.12,a),.73,.061,.058,cream,89,.061,10)
    }
  }
  b.drum(X,Z,.46,.79,6.11,stone,53,.91,near?32:12)
  b.lathe(X,Z,[[1.18,6.38],[1.29,6.54],[1.29,6.75],[1.04,6.8],[0,6.8]],0xb35b48,50,near?48:16)
  b.drum(X,Z,6.8,.95,.14,gold,56,.95,near?32:12)
  yield
  // A generic bronze with the game's own king carving.
  statue(b,'king',[X,Z],6.94,2.84,1.23,0x57746a,49,near?0:2,true)
  if(!near)return
  yield
  for(const a of fence){
    const c=a+pi/30
    for(const y of [.33,.97,1.19])b.beam(point(16.64,a),point(16.64,c),y,y,.052,y>1?gold:green,56)
    for(let j=0;j<8;j++){
      const t=a+(c-a)*j/8,l=j?.034:.086
      b.box(...point(16.64,t),l,l,.2,j?.94:1.08,green,t,56,56)
      if(!j)b.drum(...point(16.64,t),1.28,.068,.115,gold,56,.01,8)
    }
    if(Math.round(a*30/pi)%10===9)yield
  }
}
const visitors=[visitor(point(12,.29),-1.28,'photo'),visitor(point(11,3.3),1.73,'phone')]
export const jawalakhel={name:'Jawalakhel Chowk',ne:'जावलाखेल चोक',at:[X,Z],visitors,group:'square',
  fact:'The sacred vest is displayed at Jawalakhel during the Rato Machhindranath chariot festival.',
  radius:20,ids:[],solids,trees,
  floor(x,z){const r=Math.hypot(x-X,z-Z);return r>17.15||r<7.19?null:r<8.51?.206:.2},
  stops:[[X+12.47,Z,'Garden path']],draw:withStatues(lean(draw),18000)}

// ---- Close work: hoops and marigolds round the basin, clipped balls in
// yellow hedge rings, agaves, floodlights, arrow signs, the bus shelter.
import {layers,someone,some,level,umber,brass,vermilion,soot,iron} from './bhaktapur-life.js'
import {yard} from './ashok-life.js'
import {frame} from './ktm-craft.js'
const out=t=>frame(X,Z,t-pi/2)
// Clipped shrub: leafy dome with a darker skirt, on a ring of low hedge.
function topiary(l,x,z,k,ringed){
  l.ball(x,z,.2+.42*k,.62*k,.5*k,.62*k,0x35562a,61,12);l.ball(x,z,.2+.3*k,.68*k,.34*k,.68*k,0x29461f,61,12)
  if(!ringed)return
  const n=some(14,.8,.6);for(let i=0;i<n;i++){const a=i*2*pi/n;l.ball(x+1.02*k*Math.cos(a),z+1.02*k*Math.sin(a),.3,.27*k,.16,.27*k,i%3?0xb9b13a:0xa3a02f,61,5)}
}
function* garden(b){
  const l=yard(b,frame(X,Z,0)),P=(r,a)=>[r*Math.cos(a),r*Math.sin(a)]
  // White wire hoops along the flower bed.
  const n=some(64,.7,.5);for(let i=0;i<n;i++){const a=i*2*pi/n,m=2*pi/n*1.25,at=t=>[point(9.95,a+m*t),.2+.3*Math.sin(pi*t)];const u=some(6,.7,.5);for(let k=0;k<u;k++){const [p,y]=at(k/u),[q,Y]=at((k+1)/u);b.quad([[p,y-.012],[q,Y-.012],[q,Y+.014],[p,y+.014]],0xeeeae0,56)}}yield
  // Orange and yellow heads massed between them and the stone rim.
  const m=some(210,.6,.35);for(let i=0;i<m;i++){const a=i*2.39996,r=8.75+1.05*((i*.618)%1),q=point(r,a),h=.34+.16*((i*.37)%1),s=.042+.008*(i%3);b.lathe(...q,[[s*.4,h-s*.7],[s,h],[0,h+s*.4]],[0xf0921e,0xf6b52a,0xe8741a,0xf3d24a][i%4],50,4);if(i%2&&level())b.quad([[point(r,a-.0012),.2],[point(r,a+.0012),.2],[point(r,a+.0008),h],[point(r,a-.0008),h]],0x4c6d2c,50)}yield
  for(const [i,a] of [.38,1.35,2.45,3.6,4.55,5.6].entries())topiary(l,...P(12.4,a),[1.25,.7,1,1.3,.75,1.1][i],i%2===0);yield
  // Agaves: stiff grey-green blades with a pale edge.
  for(const [i,a] of [.85,1.9,3.05,4.1,5.1].entries()){const [x,z]=P(11.4,a);for(let j=0;j<some(16,.75,.5);j++){const t=j*2.4,k=.75+.3*Math.sin(j*3+i),o=.42+.25*((j*.37)%1),C=Math.cos(t),S=Math.sin(t),q=(r,w,y)=>[point(0,0).map((v,e)=>v+[x+C*r-S*w,z+S*r+C*w][e]),y];b.quad([q(.06,-.06,.2),q(.06,.06,.2),q(o*k,.05,.2+.62*k),q(o*k,-.05,.2+.62*k)],j%3?0x7f9a86:0x93a98f,50);b.quad([q(o*k,-.05,.2+.62*k),q(o*k,.05,.2+.62*k),q(o*k*1.7,0,.2+.95*k),q(o*k*1.7,0,.2+.95*k)],0x8ba48c,50)}}yield
  // Black floodlights and speaker boxes, white switch cabinet.
  for(const a of [.2,1.8,3.35,4.95]){const g=yard(b,out(a+pi));g.box(0,-7.75,.42,.32,.21,.46,0x17181a,50);g.panel(0,-7.58,.32,.28,.34,0x3d4145,56);g.box(.5,-7.8,.3,.12,.42,.24,0x1d1f21,50);g.box(.5,-7.8,.04,.04,.2,.24,iron,56)}
  const c=yard(b,out(2.6));c.box(0,8.1,.62,.45,.2,.75,0xe9e7e1,50);c.panel(0,8.33,.5,.27,.6,0xd6d3cb);c.box(.18,8.34,.03,.03,.52,.1,iron,56)
  // White service pipe round the inside of the pool, with jets.
  const w=some(40,.8,.6);for(let i=0;i<w;i++)b.beam(point(6.35,i*2*pi/w),point(6.35,(i+1)*2*pi/w),.68,.68,.07,0xf1f1ee,50)
  for(let i=0;i<some(20,.7,.5);i++){const a=i*pi/10,P=t=>[6.35-.95*t,.7+2.2*t*(1-t)-.15*t*t];for(let k=0;k<4;k++){const [r,y]=P(k/4),[R,Y]=P((k+1)/4),w=.0016+.0008*k;b.quad([[point(r,a-w),y],[point(r,a+w),y],[point(R,a+w+.0008),Y],[point(R,a-w-.0008),Y]],0xcfe4ea,50)}}yield
  // The king: red and gold cap of the tower, national flag, a garland.
  b.lathe(X,Z,[[1.31,6.42],[1.33,6.56],[1.33,6.7]],0xc0362c,50,32);b.lathe(X,Z,[[1.34,6.7],[1.36,6.8],[1.2,6.85],[.98,6.86]],0xe0b23c,56,32)
  const F=X+.62,G=Z+.1;b.beam([F,G],[F,G],7,10.35,.045,0xd8d8d4,56);const V=(u,y)=>[[F+u,G+.05*Math.sin(u*7)],y]
  for(const [o,col] of [[0,0x23408f],[.035,0xc8202e]]){b.quad([V(o*.2,9.78+o*.5),V(.58-o*2.4,9.8+o*.5),V(o*.2,10.28-o*1.4),V(o*.2,10.28-o*1.4)],col,50);b.quad([V(o*.2,9.4+o*.5),V(.62-o*2.4,9.42+o*.5),V(o*.2,9.92-o*1.4),V(o*.2,9.92-o*1.4)],col,50)}
  for(let i=0;i<6;i++)l.bird(1.05*Math.cos(i*1.1),1.05*Math.sin(i*1.1),6.86,i)
}
function* rim(b){
  for(const [i,a] of [0,pi/2,pi,1.5*pi].entries()){
    // Blue keep-left discs and sponsors' boards on the railing.
    const l=yard(b,out(a+.32))
    l.box(0,16.9,.05,.05,.2,.9,0xc9cbcd,56);const n=some(18,.8,.6);for(const [r,z,col] of [[.36,0,0xf2f2ef],[.32,.012,0x1f5fae]])for(let k=0;k<n;k++){const t=k*2*pi/n,T=(k+1)*2*pi/n,f=out(a+.32),Q=(t,r)=>[f(r*Math.cos(t),16.98+z),1.1+r*Math.sin(t)];b.quad([Q(t,r),Q(T,r),Q(0,0),Q(0,0)],col,50)}
    const f=out(a+.32),R=(u,y)=>[f(u,17.01),1.1+y];b.quad([R(-.06,-.045),R(.22,-.045),R(.22,.045),R(-.06,.045)],0xf4f4f0,50);b.quad([R(-.24,0),R(-.05,-.15),R(-.05,.15),R(-.05,.15)],0xf4f4f0,50)
    const s=yard(b,out(a+.75));s.box(0,16.86,1.9,.04,.42,.62,0x2d3034,56);s.panel(0,16.89,1.84,.45,.56,[0x232a4e,0x7e1f24,0x1f5a45,0xe8e4d6][i]);s.panel(-.62,16.9,.4,.55,.36,[0xe3b63c,0xf1ede2,0xe8e4d6,0xc03a2e][i]);for(let k=0;k<3;k++)s.panel(.2,16.9,1-.2*k,.86-.13*k,.06,i===3?0x33363c:0xeae7dc);yield
  }
  // Yellow box hedge just inside the railing, clipped flat.
  const n=some(54,.75,.55);for(let i=0;i<n;i++){const a=i*2*pi/n+.03,A=(i+1)*2*pi/n-.01;if(Math.cos(a)>.985||Math.cos(a)<-.985)continue;const r=15.9,R=16.25,y=.62+.03*Math.sin(i*5),c=i%3?0x9fa336:0x8b962f;b.quad([[point(R,a),.2],[point(R,A),.2],[point(R,A),y],[point(R,a),y]],c,61);b.quad([[point(r,A),.2],[point(r,a),.2],[point(r,a),y],[point(r,A),y]],c,61);b.flat([point(r,a),point(R,a),point(R,A),point(r,A)],y,c,61,undefined,1)}
}
// The shelter over the road where the micros stop.
const stand=frame(X+30.6,Z-1.4,pi/2)
solids.push(...[-1,1].flatMap(s=>[-1,1].map(t=>[[-.16,-.16],[.16,-.16],[.16,.16],[-.16,.16]].map(([u,v])=>stand(s*2.4+u,t*1.1+v)))),[[-1.9,-.75],[1.9,-.75],[1.9,-.25],[-1.9,-.25]].map(q=>stand(...q)))
function* shelter(b){
  const l=yard(b,stand),blue=0x2f6fb5
  l.box(0,0,5.6,3,.02,.13,0x6f94bd,54);for(const s of [-1,1]){for(const t of [-1,1]){l.box(s*2.4,t*1.1,.3,.3,.15,2.35,blue,51);l.box(s*2.4,t*1.1,.4,.4,.15,.3,0x24589a,51)}l.box(0,s*1.1,5.1,.2,2.5,.25,blue,51);l.box(s*2.4,0,.2,2.4,2.5,.25,blue,51)}
  l.box(0,-.5,3.8,.5,.15,.42,0x3f7fc4,51);l.box(0,-.5,3.9,.56,.57,.06,0x9db9d6,54);yield
  const R=(u,v,y)=>[stand(u,v),y];for(const s of [-1,1]){b.quad([R(-3.1,s*1.8,2.72),R(3.1,s*1.8,2.72),R(1.3,0,3.75),R(-1.3,0,3.75)],0xb8573f,58,3,1);b.quad([R(s*3.1,-1.8,2.72),R(s*3.1,1.8,2.72),R(s*1.3,0,3.75),R(s*1.3,0,3.75)],0xb8573f,58,1.6,1);b.quad([R(-3.1,s*1.8,2.6),R(3.1,s*1.8,2.6),R(3.1,s*1.8,2.74),R(-3.1,s*1.8,2.74)],0xd8d4c8,51);b.quad([R(s*3.1,-1.8,2.6),R(s*3.1,1.8,2.6),R(s*3.1,1.8,2.74),R(s*3.1,-1.8,2.74)],0xd8d4c8,51)}
  b.flat([stand(-3.05,-1.75),stand(3.05,-1.75),stand(3.05,1.75),stand(-3.05,1.75)],2.62,0x8fa9c4,51)
  l.sign(0,1.9,2.78,'JAWALAKHEL',{k:.055,back:0x1d2530});for(const u of [-1.35,1.35])l.turned(u,0,3.7,.6,[[.16,0],[.2,.1],[.07,.24],[0,.5]],0xb8573f,50,8)
  l.plaque(-1.3,-1.02,1.05,.9,.7,{frame:0x24589a,seed:2});l.plaque(1.2,-1.02,1.05,.7,.9,{frame:0x24589a,back:0xf0d9a0,seed:5});l.motorbike(4.4,.4,.02,1);l.bicycle(-4.2,-.2,.02,0,3);l.birds(0,-2.4,.02,6,2,2)
}
layers(jawalakhel,[[[X,Z],11,16,garden],[[X,Z],17,14,rim],[stand(0,0),4,30,shelter]])
jawalakhel.visitors=[someone(stand,-1.2,-.42,'phone',{seat:.48,level:.15}),someone(stand,.3,-.42,'talk',{seat:.48,level:.15}),someone(stand,1.2,-.42,'tea',{seat:.48,level:.15}),someone(stand,1.9,1.6,'phone'),someone(out(0),.4,11.2,'photo',{level:.2,turn:pi}),someone(out(.3),0,13.4,'talk',{level:.2,turn:1}),someone(out(1.05),0,10.7,'sort',{level:.2,turn:pi})]
jawalakhel.noStreetProps=(x,z)=>Math.hypot(x-stand(0,0)[0],z-stand(0,0)[1])<5.2
