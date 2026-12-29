import {withStatues} from '../statues.js'
import {rich,visitor} from './civic.js'
// Monument 120106732. The square mosaic is offset SW within park 938729525.
const X=1119.12,Z=1274.04,pi=Math.PI,turn=2*pi
const p=(r,t)=>[X+r*Math.cos(t),Z+r*Math.sin(t)]
const ivory=0xf3ebcc,blue=0x345988,red=0xc24043,ochre=0xf3bd46,jade=0x458578,ink=0x374858
const trees=[]
for(let i=0;i<4;i++){
  const a=i*pi/2
  for(let j=-11;j<=11;j++){
    if(Math.abs(j)<2)continue
    const x=12.4,z=j*.91
    trees.push([X+x*Math.cos(a)-z*Math.sin(a),Z+x*Math.sin(a)+z*Math.cos(a),i%2?'rose':'marigold',.9+.18*Math.cos(j*4),.08])
  }
  trees.push([...p(17.6,a+pi/4),'shrub',1.15,.08])
}
for(let i=0;i<18;i++)trees.push([1136+i*.65,1256-i*.74,'hedge',.95,.075,-.85])
const island=[[1099,1277],[1101,1269],[1108,1261],[1138,1240],[1146,1238],[1150,1242],[1144,1279],[1137,1291],[1127,1297],[1117,1297],[1107,1292],[1102,1286]]
function* draw(b,detail){
  const tile=(points,y,c)=>b.flat(points,y,c,50,undefined,2)
  for(let i=0;i<island.length;i++){
    const q=island[i],r=island[(i+1)%island.length]
    b.flat([[X,Z],q,r],.064,0xbfe3a4,45,[0,1,2],2.5)
    b.beam(q,r,.2,.2,.19,0xddd4bd,54)
  }
  const box=(x,z,w,d,y,h,c,id=52,a=0)=>b.box(x,z,w,d,y,h,c,a,id,id)
  box(X,Z,22.8,22.8,0,.25,0xcbd4d2,53)
  b.flat([[X-11.4,Z-11.4],[X+11.4,Z-11.4],[X+11.4,Z+11.4],[X-11.4,Z+11.4]],.272,jade,50,undefined,3)
  // Inlaid rings share edges. One plane per band avoids stacked coplanar disks.
  const ring=(a,d,c,n=detail?128:24,y=.3)=>{
    for(let i=0;i<n;i++){
      const t=turn*i/n,u=turn*(i+1)/n
      tile([p(a,t),p(d,t),p(d,u),p(a,u)],y,c)
    }
  }
  let last=0
  for(const [r,c] of [[1,ochre],[1.8,blue],[2,ivory],[2.42,red],[2.62,ochre],[7.46,ink],[7.66,ivory],[9.7,ochre],[9.87,red],[10.44,blue],[10.66,ivory]]){
    ring(last,r,c);last=r
  }
  for(let i=0;i<4;i++){
    const a=i*pi/2
    box(...p(11.26,a),.22,22.75,.25,.09,ivory,52,a)
    box(...p(11.72,a),.64,3,.06,.11,0xe3ddcf,54,a)
    const q=(u,v)=>[X+u*Math.cos(a)-v*Math.sin(a),Z+u*Math.sin(a)+v*Math.cos(a)]
    b.flat([q(10.99,10.99),q(10.99,4.24),q(4.24,10.99)],.31,i%2?red:blue,50,[0,1,2],2)
  }
  if(!detail)return
  yield
  // Outline each lotus lobe in ivory and draw the small inner teardrop.
  function lobe(angle,r0,r1,width,c,y,skew=0){
    const edge=(i,s)=>{
      const f=i/16
      return p(r0+f*(r1-r0),angle+skew*f+s*width*Math.pow(Math.sin(pi*f),.63)*(1.14-.31*f))
    }
    for(let j=0;j<16;j++)tile([edge(j,-1),edge(j+1,-1),edge(j+1,1),edge(j,1)],y,c)
  }
  for(let j=0;j<12;j++){
    const a=j*pi/6
    lobe(a,2.62,7.45,.264,ivory,.324)
    lobe(a,2.69,7.27,.241,[red,blue,ochre,jade][j%4],.348)
    lobe(a,3.12,6.36,.145,ochre,.372,.018)
    lobe(a,3.52,6.04,.105,ink,.396,.018)
    lobe(a,3.8,5.78,.084,ivory,.419,.018)
    lobe(a,.14,1.74,.225,j%2?red:ivory,.331)
  }
  for(let j=0;j<32;j++){
    if(j%8===0)yield
    const a=j*pi/16
    lobe(a,7.68,9.62,.094,red,.325,.034)
    lobe(a,7.79,9.39,.078,ivory,.35,.034)
    lobe(a,7.89,9.08,.062,j%2?jade:blue,.375,.034)
    b.drum(...p(10.15,a),.305,.135,.035,ochre,56,.12,10)
  }
  for(let i=0;i<4;i++){
    const t=(i+.5)*pi/2
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const a=t+s*(j-1)*.077
      box(...p(12.67+s*.42,a),1.38,.14,.325,.05,ochre,52,t+s*pi/4)
    }
    b.drum(...p(14.6,t),.05,.4,.43,0xc9c2ae,53,.36,12)
    b.drum(...p(14.6,t),.48,.32,.14,0xeaddad,89,.3,12)
  }
  for(let i=0;i<4;i++){
    const t=i*pi/2
    for(const sign of [-1,1])for(let j=0;j<9;j++){
      const u=3+j*.93
      box(...p(Math.hypot(13.15,u),t+sign*Math.atan2(u,13.15)),.29,.91,.07,.15,0xcac4b8,54,t)
    }
  }
  yield
  if(rich)for(let i=0;i<4;i++){
    const t=i*pi/2,q=(u,v)=>[X+u*Math.cos(t)-v*Math.sin(t),Z+u*Math.sin(t)+v*Math.cos(t)]
    for(const sign of [-1,1])for(let j=0;j<10;j++){
      box(...q(11.29,sign*(1.81+j)),.32,.98,.24,.18,ivory,52,t)
      box(...q(11.29,sign*(1.81+j)),.16,.78,.42,.048,j%2?ochre:red,52,t)
    }
    for(let j=0;j<5;j++){
      const w=2.38-j*.31
      box(...q(10.68,10.68),w,w,.34+j*.093,.094,j%2?red:ivory,52,t)
    }
    for(let j=0;j<50;j++){
      const pt=(j,r)=>q(8.14+(r+j*.017)*Math.cos(j*.25),8.14+(r+j*.017)*Math.sin(j*.25))
      tile([pt(j,.21),pt(j,.36),pt(j+1,.36),pt(j+1,.21)],.49,ochre)
    }
  }
  // National flag on the pointed end of the island.
  const x=1142,z=1247
  if(rich)for(let i=0;i<5;i++)box(x,z,3.8-.55*i,3.8-.55*i,.07+.16*i,.16,i%2?ivory:red,52,-.68)
  b.lathe(x,z,[[1,0],[1,.44],[.45,.65],[.24,1],[.15,1],[.09,21],[0,21.15]],0xc8c7bf,56,14)
  for(const [y,w] of [[20.8,5.8],[18.3,5.2]]){
    for(const [k,c,sign] of [[0,0x293f80,0],[.18,0xd02746,-1],[.18,0xd02746,1]]){
      const f=(u,h)=>b.vert([x-u,z+.3*Math.sin(u)+sign*k*.23],h,c,50,u/3,h/3)
      for(let i=0;i<12;i++){
        const a=i/12,d=(i+1)/12,v=t=>k+t*(w-4*k),h=t=>y-k*2-(3-3*k)*t
        f(v(a),y-3+k);f(v(a),h(a));f(v(d),h(d))
        f(v(d),h(d));f(v(d),y-3+k);f(v(a),y-3+k)
      }
    }
    for(const sign of [-1,1])for(let j=0;j<24;j++){
      const v=(r,t)=>{const u=1.36+r*Math.cos(t);b.vert([x-u,z+.3*Math.sin(u)+sign*.09],y-2+r*Math.sin(t),ivory,50,0,0)}
      if(y>20){
        const moon=(k,inner)=>{
          const t=k*pi/24,u=1.36+.6*Math.cos(t)
          b.vert([x-u,z+.3*Math.sin(u)+sign*.09],y-1.92-(inner?.18:.52)*Math.sin(t),ivory,50,0,0)
        }
        moon(j,0);moon(j+1,0);moon(j,1)
        moon(j,1);moon(j+1,0);moon(j+1,1)
        if(j<12)continue
      }
      const scale=y>20?.68:1
      v(0,0);v((j%2?.34:.53)*scale,j*pi/12);v((j%2?.53:.34)*scale,(j+1)*pi/12)
    }
  }
}
export const maitighar={name:'Maitighar Mandala',ne:'माइतिघर मण्डला',at:[X,Z],radius:48,ids:[],solids:[],trees,draw:withStatues(draw,35000),
  visitors:[visitor([1129,1288],-1.4,'photo')],floor(x,z){const d=Math.max(Math.abs(x-X),Math.abs(z-Z));return d<=11.41?.31:null},
  stops:[[1119,1293,'South garden'],[1136,1260,'Flag lawn']]}
