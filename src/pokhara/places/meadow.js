// The old paragliding take-off below Sarangkot (way 341399497): a steep mown field that falls
// towards the lake, wings spread on the grass, jeeps on the shelf above.
import {ShapeUtils,Vector2} from 'three'
import {stall} from '../../places/devotion.js'
import {site,rect,ring,slab,inside,mix,length,tau,white,red,steel} from './site.js'
import {rings} from './rings.js'
import {field as mown,patches} from '../turf.js'
import {pad,local,board,letter,flags,rail,along,bench,jeep,person,hash,staged,descent,triangles,signs,dark,pi} from './ridge.js'
export function field(name,ne,at,id,stop,pole){
  const [x,z]=pole
  const faces=ShapeUtils.triangulateShape(rings[id].map(p=>new Vector2(...p)),[]).flat()
  return site(name,ne,at,97,stop,(b,near)=>{
    // Bare where the wings touch down and are folded.
    if(near)mown(b,rings[id],patches([[at[0],at[1],13,5,.5,.72],[at[0]+13,at[1]+9,6,4,1.2,.6],[x+3,z+2,4,3,0,.7]],.12),{y:.065,cell:4})
    else b.flat(rings[id],.065,0xdfe3b8,45,faces,2.5)
    b.drum(x,z,0,.07,5.2,steel,56,.045,8)
    for(let i=0;i<6;i++){
      const point=(j,k)=>[[x+j*.4,z+(.38-j*.035)*Math.cos(k)],5.1-.028*j*j+(.38-j*.035)*Math.sin(k)]
      for(let k=0;k<10;k++){
        const a=k*Math.PI/5,t=a+Math.PI/5
        b.quad([point(i,a),point(i+1,a),point(i+1,t),point(i,t)],i%2?white:red,50)
      }
    }
    for(const s of [-1,1])for(let i=0;i<4;i++)b.box(at[0]+s*4,at[1]+i*4,.55,2,.08,.03,white,0,50,50)
  },{solids:[rect(pole,.15,.15)]})
}
const at=[-1668.2,-3764.4],turf=rings[341399497],down=-1.12 // u along the slope's contour, +v downhill
const G=(x,z,t=0)=>local([x,z],down+t)
const S=local([-1711,-3766.5],-1.095),shelf=pad([S(-10.5,-3.6),S(10.5,-3.6),S(10.5,3.7),S(-10.5,3.7)],{slope:.9})
const way=descent(shelf,S,7.2,3.7,2,.24,.32)
const schemes=[[0xd8322a,0xf4f1e6,0xf2b21f],[0x1f6fc2,0xf4f1e6,0x9fd13a],[0xf07a1c,0x2a2f3c,0xf4f1e6],[0x1fa39a,0xf6d23a,0xf4f1e6]]
// Spread wings: nose uphill, lines run down to the harness.
const laid=[[...[-1683,-3757],.1,0],[...[-1676,-3772.5],-.12,1],[...[-1674.5,-3738],.16,3]]
const lifted=G(-1664,-3783,.06) // this pair is about to run
const pole=[-1688.5,-3748.6]
const cellColour=(k,n,[A,B,C])=>{const t=Math.abs((k+.5)/n*2-1);return t<.16?C:t<.38?A:t<.5?B:t<.8?A:C}
const shade=(c,k)=>[16,8,0].reduce((s,d)=>s|Math.min(255,Math.round((c>>d&255)*k))<<d,0)
function spread(b,f,colours,near,seed){
  const n=near?26:10,span=5.6
  const edge=(k,q)=>{const t=k/n*2-1,chord=2.7*Math.sqrt(1-.8*t*t)*(.9+.1*Math.cos(t)),bow=1.35*t*t,fold=.14*Math.sin(k*1.7+seed)*q
    return [f(t*span,-4.2-chord*q+bow*.8+fold+(q>.9?.18*Math.sin(k*2.3+seed):0)),.07+(near?1:.7)*(.3*Math.sin(pi*Math.min(1,q*1.05))*(1-.55*t*t)*(.75+.35*hash(k%n+seed)))*(k%2?1:.62)]}
  // Nose at q=1 lies uphill, tail at q=0 downhill next to the lines.
  const rows=near?[0,.3,.62,.86,1]:[0,.5,1]
  for(let k=0;k<n;k++){
    const c=cellColour(k,n,colours)
    for(let j=1;j<rows.length;j++)b.quad([edge(k,rows[j-1]),edge(k+1,rows[j-1]),edge(k+1,rows[j]),edge(k,rows[j])],shade(j===2&&k%5===0?0xffffff:c,k%2?1:.88),50,.3,.6)
    if(near){const [p,y]=edge(k,1),[q,h]=edge(k+1,1);b.wall(p,q,.04,(y+h)/2+.05,0x33363c,50)}
  }
  if(!near)return
  for(const s of signs)for(let k=0;k<7;k++){const t=.1+k*.13;b.beam(f(s*.22,1.1),f(s*t*span,-4.1+1.1*t*t),.34,.12,.012,k%3?0xd9b84a:0xc23a30,50)}
  harness(b,f,0,1.5,0,colours[0])
}
function harness(b,f,u,v,y,c){ // seat shell with its bag, helmet beside it
  b.box(...f(u,v),.5,.62,y+.03,.24,dark,f.a,50,50,.85);b.box(...f(u,v+.24),.48,.2,y+.05,.62,c,f.a,50,50,.8)
  for(const s of signs)b.beam(f(u+s*.18,v+.2),f(u+s*.2,v-.36),y+.62,y+.12,.05,0x1c1e22,50)
  b.blob(...f(u+.62,v+.1),y+.15,.15,.15,.17,0xf0efe8,50,8);b.blob(...f(u+.95,v-.4),y+.25,.3,.26,.42,shade(c,.7),50,8,f.a)
}
function flying(b,f,colours,near){ // wing overhead, risers tight to two people in their harness
  const n=near?24:10,R=6.4,lean=.32,top=q=>[0,.16,.55,1][q]
  const at=(k,q,up)=>{const t=(k/n*2-1)*1.0,chord=2.5*Math.sqrt(1-.78*t*t),r=R+(up?[.06,.34,.26,0][q]:[-.02,-.05,-.02,0][q])*(1-.6*t*t),y=1.25+r*Math.cos(t)
    return [f(r*Math.sin(t)*.93,-lean*y+.9+chord*(.42-top(q))),y]}
  for(let k=0;k<n;k++){
    const c=cellColour(k,n,colours)
    for(let q=1;q<4;q++)b.quad([at(k,q-1,1),at(k+1,q-1,1),at(k+1,q,1),at(k,q,1)],shade(c,k%2?1:.9),50,.3,.6)
    for(let q=1;q<4;q++)b.quad([at(k,q-1,0),at(k+1,q-1,0),at(k+1,q,0),at(k,q,0)],shade(c,.7),50,.3,.6)
    b.quad([at(k,0,1),at(k+1,0,1),at(k+1,0,0),at(k,0,0)],0x2b2d33,50)
  }
  if(!near)return
  for(const s of signs)for(let k=0;k<6;k++)for(const q of [0,2]){const i=n/2+s*(k*2+1),[p,y]=at(i,q,0);b.beam(f(s*.24,.02),p,1.42,y,.011,q?0xd9b84a:0xc23a30,50)}
  for(const [v,c] of [[-.12,colours[0]],[.5,0x2f3c57]]){b.box(...f(0,v-.2),.46,.2,.72,.62,c,f.a,50,50,.85);b.box(...f(0,v-.02),.42,.34,.68,.12,dark,f.a,50,50)}
}
function sock(b,near){
  const [x,z]=pole;b.box(...pole,.6,.6,0,.3,0xa8a294,0,53,53);b.drum(...pole,.3,.06,6,white,56,.035,near?8:4)
  const n=near?10:5,f=local(pole,down+.5),p=(j,k)=>{const r=.36-j*.045,o=j*.46;return [f(r*Math.cos(k*tau/n),-.05-o),6.05-.05*j*j+r*Math.sin(k*tau/n)]}
  for(let i=0;i<5;i++)for(let k=0;k<n;k++)b.quad([p(i,k),p(i,k+1),p(i+1,k+1),p(i+1,k)],i%2?white:0xf0701a,50)
}
function ground(b,near){
  // Where a thousand take-offs have worn the grass down to earth: the runs, the place where the
  // wings are laid out, and the path down from the jeeps.
  if(near)mown(b,turf,patches([[-1661.5,-3781,8.5,2.4,down+pi/2,.95],[-1668.5,-3768.5,5.2,1.9,down+pi/2,.85],[-1658,-3773,3.4,1.7,down+pi/2,.75],[-1651,-3791,5,2,down+pi/2,.8],[-1690.5,-3756.5,4.2,2.4,.7,1],[-1681,-3763,8,1.3,-.62,.7],[-1676,-3735,3.6,1.8,.9,.7]],.12))
  else b.flat(turf,.05,0xdfe3b8,45,triangles(turf),2.5)
  sock(b,near);laid.forEach(([x,z,t,k],i)=>spread(b,G(x,z,t),schemes[k],near,i*3.1));flying(b,lifted,schemes[2],near)
  if(!near)return
  // Wings still in their sacks, a line of streamers, and the boards at the top of the field.
  for(const [x,z,c] of [[-1692.6,-3753.6,0x2f6f9c],[-1693.4,-3755,0xb5342a],[-1691.6,-3756.4,0x4a4e57]]){b.blob(x,z,.34,.4,.34,.55,c,50,10,x);b.box(x,z,.5,.1,.62,.05,dark,x,50,50)}
  const f=G(-1691.8,-3761.6,pi);board(b,f,0,0,0,2.9,1.4,.75,[['takeoff',.27,.95],['takeoffEn',.17,.62,0xf4d558],['keep',.18,.2]],0x1f4f7a)
  rail(b,[[-1697.2,-3752.4],[-1689.4,-3742.3],[-1681.8,-3732.4],[-1674.4,-3722.4]].map(p=>[p,0]),near,{h:.8,c:0xb08a54,rows:1,gap:3,id:30})
  for(const p of [[-1684,-3789.6],[-1657.5,-3737]])b.drum(...p,0,.03,2.2,0xb59a62,30,.02,5),b.quad([[p,2.15],[[p[0]+.9,p[1]+.35],2.0],[[p[0]+.9,p[1]+.35],1.88],[p,1.95]],0xf0701a,50)
  bench(b,G(-1688,-3764.6),0,0,0);bench(b,G(-1684.4,-3745.6),0,0,0)
}
function parking(b,near){
  shelf.bank(b,near,0xdfe8cf)
  shelf.lay(b,()=>{
    b.flat(shelf.rim,0,0xd6c6ae,46,triangles(shelf.rim),2.4)
    slab(b,rect(S(-1.9,3.55),17,.34,S.a),-1.3,1.55,0xaba496,53,48);way.draw(b,near)
    ;[[-8.6,0xe9e6dc,0],[-5.6,0x2f5a7e,1],[-2.6,0x8f2a26,2],[.4,0x3f6b4a,1]].forEach(([u,c,k])=>{
      if(near)jeep(b,S(u,.6+.2*hash(u)),S.a+.05*(hash(u*3)-.5),0,c,k);else{b.box(...S(u,.6),1.6,3.9,.4,.7,c,S.a,50,50);b.box(...S(u,0),1.45,2.4,1.1,.75,c,S.a,50,50)}
    })
    // Ticket window of the flying companies.
    const f=local(S(4.4,-1.6),S.a),box=(u,v,w,d,y,h,c,id=50)=>b.box(...f(u,v),w,d,y,h,c,f.a,id,id)
    box(0,0,2.5,1.9,0,2.35,0xe9c24a);b.quad([[f(-1.6,1.7),2.35],[f(1.6,1.7),2.35],[f(1.6,-1.2),2.85],[f(-1.6,-1.2),2.85]],0x35608a,57,1.6,1.4)
    if(!near)return
    b.wall(f(-.75,.96),f(.75,.96),1.0,1.85,0x26292e,50);box(0,1.05,1.7,.3,.92,.06,0x8a6a48,30);letter(b,f,'ticket',0,.97,1.95,.26,0x8a2320);letter(b,f,'takeoffEn',0,.97,.5,.14,0x1f4f7a,2.2)
    for(const s of signs)box(s*1.5,1.6,.06,.06,0,2.36,0x6b5a45,30)
    stall(b,local(S(9.1,-1.5),S.a),0,0,0,'tea',2,'sheet')
    flags(b,S(-10.2,-3.3),3.3,S(10.2,-3.3),3.3,near);for(const u of [-10.2,10.2])b.drum(...S(u,-3.3),0,.05,3.4,0xb59a62,30,.035,6)
  })
}
const inG=(f,u,v,type,turn=0,o={})=>person(f,u,v,type,turn,o),wings=laid.map(([x,z,t])=>G(x,z,t))
const visitors=[
  inG(lifted,0,-.12,'touch',0,{kind:'M02'}),inG(lifted,0,.5,'listen',0,{kind:'F03'}),inG(lifted,2.6,2,'photo',2.4),inG(lifted,-2.4,1.4,'talk',-1.8),
  inG(wings[0],-1.2,1.6,'sort',1.4),inG(wings[0],.2,2.7,'talk',pi),inG(wings[0],1.4,2.4,'listen',-2.2),inG(wings[0],5.9,-4.6,'sort',-1.4),
  inG(wings[1],-1.1,1.4,'sort',1.5),inG(wings[1],1.6,2.2,'call',-.3),inG(wings[2],1.2,1.5,'sort',-1.5),inG(wings[2],-.9,2.6,'photo',pi),
  person(G(-1688,-3764.6),-.4,0,'photo',0,{seat:.45}),person(G(-1688,-3764.6),.4,0,'talk',0,{seat:.45}),person(G(-1684.4,-3745.6),0,0,'tea',0,{seat:.45}),
  person(S,-7.1,2.5,'phone',0,{kind:'M08'}),person(S,-1.1,2.7,'talk',1.5,{kind:'M07'}),person(S,-.4,2.8,'talk',-1.5,{kind:'M03'}),person(S,4.2,.6,'offer',pi),person(S,5.2,1.3,'talk',pi+.4),person(S,8.4,.2,'tea',pi)
]
const trees=[]
for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
  const g=hash(i*13.1+j*3.7),x=at[0]+(i+.8*hash(i+j*5)-.4)*6.4,z=at[1]+(j+.8*hash(i*9+j)-.4)*6.4,d=Math.hypot(x-at[0],z-at[1])
  // Open below the field for the run, terraced farmland on both sides: trees only on its margins.
  if(d>58||g>.42||turf.some((p,k)=>{const q=turf[(k+1)%turf.length];for(let t=0;t<1;t+=.1)if(length(mix(p,q,t),[x,z])<4.5)return true})||inside(turf,x,z)||shelf.gap(x,z)<5||x>-1662&&z<-3745||Math.hypot(x+1712.8,z+3740.5)<5||x<-1717||x<-1690&&z<-3776)continue
  trees.push([x,z,['camphor','shrub','silkoak','shrub','bamboo'][Math.floor(g*97)%5],.45+.4*hash(g*51)])
}
const solids=[rect(pole,.6,.6),...[-8.6,-5.6,-2.6,.4].map(u=>rect(S(u,.65),1.75,4.2,S.a)),rect(S(4.4,-1.6),2.5,1.9,S.a),rect(S(9.1,-1.5),2.2,1,S.a),rect(S(-1.9,3.55),17,.34,S.a),rect([-1691.8,-3761.6],2.9,.2,down+pi)]
const floor=(x,z)=>{const h=shelf.floor(x,z),s=way.floor(x,z);return h===null?s:s===null?h:Math.max(h,s)}
export const meadow={name:'Sarangkot Takeoff',ne:'सराङकोट उडान स्थल',at,radius:75,far:2400,flood:[0,0],ids:[341399497],
  stops:[[-1670.5,-3777.5,'Run south'],[...S(7.2,1.6),'Jeep stand']],solids,floor,trees,visitors,noStreetProps:(x,z,r=0)=>shelf.gap(x,z)<1+r||inside(turf,x,z),
  draw:staged([ground,parking])}
