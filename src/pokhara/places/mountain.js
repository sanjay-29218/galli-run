import {ShapeUtils,Vector2} from 'three'
import {ring,slab,edges,length,mix,frame,rect,inside,stairs,white,steel,gold} from './site.js'
import {rings} from './rings.js'
import {sitesOf} from './outlines.js'
import {boulder} from '../rock.js'
import {light,creeper,tarmac,pavers,bays,bed,plants,boundary,boundarySolid,guard,notices,nepal,bin,pot,kerb,cart,TAR} from './grounds.js'
import {level,levelFloor,levelTrees,boxes,oblong,lay,sign,signWidth,board,bench,person,flags,ink,PI,cos,sin,abs,max,min,round,hypot,atan2} from './kit.js'

// The museum is a rubble-stone hall under three green peaks. Each peak stands
// highest over the north front and falls away to the south like a mountain ridge.
const core=[1098.1,2262],hull=rings[108189936],green=0x3b8a74,clad=0x2e7462,rubble=0xcbe2f6
const peaks=[[1049.5,1070,1101,14.6],[1101,1108,1123,15.4],[1123,1131,1146.6,18.6]],eave=7.2
const H=(x,z)=>{
  const [l,m,r,h]=peaks.find(p=>x<=p[2])??peaks[2],t=x<m?(x-l)/(m-l):(r-x)/(r-m)
  return eave+.35+(h-eave)*max(0,min(1,t))*(1-.82*max(0,min(1,(z-2240)/46)))
}
function clip(poly,k,at,s){
  const out=[]
  edges(poly,(p,q)=>{const a=(p[k]-at)*s>=0,b=(q[k]-at)*s>=0;if(a)out.push(p);if(a!==b)out.push(mix(p,q,(at-p[k])/(q[k]-p[k])))})
  return out
}
let sheets=ShapeUtils.triangulateShape(hull.map(p=>new Vector2(...p)),[]).map(f=>f.map(i=>hull[i]))
for(const [k,list] of [[0,peaks.flatMap(p=>[p[1],p[2]]).slice(0,-1)],[1,[2248,2257,2266,2275]]])for(const v of list)
  sheets=sheets.flatMap(p=>[clip(p,k,v,-1),clip(p,k,v,1)]).filter(p=>p.length>2)
const north=(p,q)=>{const m=mix(p,q,.5);return abs(q[0]-p[0])>abs(q[1]-p[1])*1.05&&m[1]<2256}
function building(b,near){
  slab(b,hull,-2,2,0xcbe2f6,53,48)
  for(const s of sheets)for(let k=2;k<s.length;k++)for(const p of [s[0],s[k-1],s[k]])b.vert(p,H(...p),green,57,p[0]/2,p[1]/2)
  edges(hull,(p0,q0)=>{
    const cuts=[0,1];for(const x of peaks.flatMap(p=>[p[1],p[2]])){const t=(x-p0[0])/(q0[0]-p0[0]);if(t>0&&t<1)cuts.push(t)}
    cuts.sort((a,b)=>a-b)
    for(let i=1;i<cuts.length;i++){
      const p=mix(p0,q0,cuts[i-1]),q=mix(p0,q0,cuts[i]),l=length(p,q)
      b.quad([[p,eave-.1],[q,eave-.1],[q,H(...q)],[p,H(...p)]],clad,57,l/1.4,max(1,(H(...p)-eave)/2))
      b.beam(p,q,H(...p)+.18,H(...q)+.18,.42,0x276456,57)
      if(near&&north(p0,q0))b.beam(p,q,(H(...p)+eave)/2,(H(...q)+eave)/2,.12,0x3f9079,56)
    }
    const l=length(p0,q0),a=atan2(q0[1]-p0[1],q0[0]-p0[0]),F=frame(p0,a),o=inside(hull,...F(l/2,.4))?-1:1,K=boxes(b,F,a)
    if(north(p0,q0)){
      // White plinth with low lights, a dark ribbon of glass, and a green awning.
      b.wall(p0,q0,0,3.1,0xf3f1ea,50,l/3,1);b.wall(p0,q0,3.1,6.3,0x7f9aa0,64,l/1.3,2);b.wall(p0,q0,6.2,eave,clad,57,l/2,.5)
      b.quad([[F(-.2,o*2.7),5.85],[F(l+.2,o*2.7),5.85],[F(l,0),eave+.35],[F(0,0),eave+.35]],green,57,l/2,1.4)
      b.beam(F(-.2,o*2.7),F(l+.2,o*2.7),5.9,5.9,.2,0x276456,50)
      if(near){
        b.beam(F(0,o*.1),F(l,o*.1),3.15,3.15,.2,white,50)
        for(let u=.6;u<l;u+=1.5)K(u,o*.1,.62,.2,1.1,.6,0x44555c,64)
        for(let u=0;u<l;u+=2.6)K(u,o*.1,.14,.24,3.1,3.2,0x35544c,50)
      }
    }else{
      b.wall(p0,q0,0,eave,rubble,53,l/2.4,3)
      if(near&&l>5)for(const [y,h,gap,off] of [[1.3,1.15,5.4,1.8],[4.5,1.1,4.3,2.6]])for(let u=off;u<l-1;u+=gap){
        const at=F(u,0);if(abs(at[0]-1146.4)<2&&abs(at[1]-2259.9)<7.8)continue // the glass entrance
        const w=.75+.55*((round(u*7)%3)/2);K(u,0,w,.2,y,h,0x33424a,64)
        K(u,0,w+.4,.36,y+h,.2,white,50);K(u,0,w+.4,.36,y-.14,.16,white,50);for(const s of [-1,1])K(u+s*(w/2+.09),0,.16,.32,y,h,white,50)
      }
    }
  })
  // Stone piers part the bays.
  for(const [x,z] of [[1100.9,2238],[1123.2,2243.2],[1141.4,2246.3],[1088,2236.6],[1068.9,2240.3],[1053.7,2251.7]]){b.box(x,z-1.2,1.7,3.8,-1,8.1,rubble,.05,53,53,.9)}
  entry(b,near)
}
const E=frame([1146.4,2259.9],0),walk=stairs(E(9.4,0),E(1.6,0),13,-.6,2.85,16)
function entry(b,near){
  const B=boxes(b,E,0)
  walk.draw(b,near)
  B(.4,0,2.6,13.4,-.5,2.72,0xa9a69c,54,54)
  B(-.1,0,.4,11,2.25,3.7,0x587079,64);for(let i=-3;i<=3;i++)B(.12,i*1.83,.12,.14,2.25,3.7,0xdfe3e0,56)
  B(.14,0,.1,11,4.9,.16,0xdfe3e0,56)
  b.quad([[E(6.2,-8),6.25],[E(6.2,8),6.25],[E(-.2,8),7.7],[E(-.2,-8),7.7]],green,57,8,3)
  b.quad([[E(6.1,-8),6.08],[E(6.1,8),6.08],[E(-.2,8),7.2],[E(-.2,-8),7.2]],0xe9e5d8,50,5,2);b.beam(E(6.2,-8),E(6.2,8),6.32,6.32,.3,0x276456,50)
  for(const s of [-1,1]){B(5.6,s*7,.42,.42,0,6.15,0xdcd6c6,50);B(5,s*7,9.6,.8,-.9,1.75,rubble,53);B(1.6,s*7,2.8,.8,.8,1.7,rubble,53)}
  if(!near)return
  B(.2,0,.2,10.4,6,.85,0xd9c98f,50);sign(b,'INTERNATIONAL MOUNTAIN MUSEUM',(l,y)=>[E(.33,-l),6.26+y],.36,0x6a4a14)
  // Potted crotons climb both cheeks and the middle of the stair.
  for(let i=0;i<9;i++)for(const v of [-6.2,0,6.2]){const u=8.6-i*.8,y=-.6+2.85*min(1,(i*.8+.8)/7.8);b.drum(...E(u,v),y+.02,.15,.3,0xb0603f,50,.2,8)}
  // The black name board below the south-east wall, and the red lattice mast.
  const Q=frame([1144.6,2277.5],-.27+PI);b.box(1146.6,2276.6,.14,11.5,.35,1,ink,.27,50)
  sign(b,'INTERNATIONAL MOUNTAIN MUSEUM',(l,y)=>[frame([1146.72,2276.6],.27)(0,-l),.62+y],.4,white)
  const m=[1139.2,2286.4];for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])b.box(m[0]+i*.55+2.6,m[1]+j*.55,.12,.12,0,8.2,0xa34a30,0,56,56)
  for(let y=0;y<8;y+=1.1)for(const [p,q] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]]){const c=(k,d=0)=>[m[0]+2.6+k[0]*.55,m[1]+k[1]*.55];b.beam(c(p),c(q),y+.1,y+1.1,.06,0xa34a30,56);b.beam(c(p),c(q),y+.1,y+.1,.05,0xa34a30,56)}
  b.box(m[0]+2.6,m[1],2.2,2.2,8.2,1.3,0xe6dcb8,0,50,50)
}

// Manaslu in stone and whitewash, 9.5 m high, with steps up its west ridge.
const M=[1284.6,2277.4],mR=[12.2,9.6]
// Ridges run down from two summits; the ground between them falls away evenly and is cut by gullies.
const crest=[[-.2,-1.5,6.6,-11.8,-1.3,-.9],[-.2,2.3,6.6,-11.8,2.1,-.9],[1.2,-.3,9.6,3.7,-1.9,7.9],[1.2,-.3,9.6,-2.6,.4,6.1],[-2.6,.4,6.1,-11.8,.4,-.9],[3.7,-1.9,7.9,8.4,-6,1.4],[3.7,-1.9,7.9,11.4,.6,.9],[1.2,-.3,9.6,2.4,4.2,4.8],[2.4,4.2,4.8,6.4,8.2,.4],[2.4,4.2,4.8,-2.4,8.6,.2],[1.2,-.3,9.6,-.6,-4,4.9],[-.6,-4,4.9,-4.6,-8.4,.3],[-2.6,.4,6.1,-6.4,5.8,.6],[-2.6,.4,6.1,-7.6,-4.8,.5]]
const fold=(x,z)=>.55*abs(sin(x*1.7+1.3*sin(z*.9)))+.3*abs(sin(z*2.6+1.1*sin(x*1.9)))+.15*sin(x*5.3-z*4.1)
const hill=(u,v)=>{
  const r=hypot(u/mR[0],v/mR[1]);if(r>=1)return -.5
  let h=-.5
  for(const [a,b,y,c,d,z] of crest){const t=max(0,min(1,((u-a)*(c-a)+(v-b)*(d-b))/((c-a)**2+(d-b)**2))),k=hypot(u-a-(c-a)*t,v-b-(d-b)*t),e=y+(z-y)*t-1.35*k**.93-.42*k**.5*fold(u*.8+a,v*.8+b);if(e>h)h=e}
  // The steps climb a ledge cut into the west ridge.
  if(abs(v-.4)<1.15&&u<-.4)h=min(h,-.5+6.7*max(0,min(1,(u+11.6)/9)))
  return h*min(1,(1-r)*7)-.5*(1-min(1,(1-r)*7))
}
const climb=stairs([M[0]-11.6,M[1]+.4],[M[0]-2.6,M[1]+.4],1.9,-.3,6.6,22,0xcbe2f6),summit=[M[0]-1.6,M[1]+.4]
function manaslu(b,near){
  const n=near?52:18,m=near?42:14,X=i=>-mR[0]+i*2*mR[0]/n,Z=j=>-mR[1]+j*2*mR[1]/m,grid=[]
  const tall=[];for(let j=-1;j<=m+1;j++)for(let i=-1;i<=n+1;i++)tall.push(hill(X(i),Z(j)))
  const T=(i,j)=>tall[(j+1)*(n+3)+i+1],ex=4*mR[0]/n,ez=4*mR[1]/m
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)grid.push([[M[0]+X(i),M[1]+Z(j)],T(i,j),[(T(i-1,j)-T(i+1,j))/ex,1,(T(i,j-1)-T(i,j+1))/ez]])
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const q=[grid[j*(n+1)+i],grid[j*(n+1)+i+1],grid[(j+1)*(n+1)+i+1],grid[(j+1)*(n+1)+i]],top=max(...q.map(k=>k[1]));if(top<=-.45)continue
    for(const f of abs(q[0][1]-q[2][1])<abs(q[1][1]-q[3][1])?[[0,2,1],[0,3,2]]:[[0,3,1],[1,3,2]]){
      const y=f.reduce((s,k)=>s+q[k][1],0)/3,g=f.reduce((s,k)=>s+q[k][2][1]/hypot(...q[k][2]),0)/3,snow=y>7.6||y>2.2+.7*sin(X(i)*1.3)+.5*sin(Z(j)*2.1)&&g>.52-.028*y
      for(const k of f)b.vert(q[k][0],q[k][1],snow?0xfdfdff:0xa9b3c2,snow?51:120,snow?q[k][0][0]/2:0,snow?q[k][0][1]/2:0,q[k][2])
    }
  }
  climb.draw(b,near)
  b.box(...summit,2.2,2.2,3,3.32,0xe2eef8,0,53,54)
  if(!near)return
  for(let i=0;i<34;i++){const t=i*.62,r=1+.09*sin(i*5),s=.28+.2*abs(sin(i*3));boulder(b,M[0]+mR[0]*r*cos(t),M[1]+mR[1]*r*sin(t),s*.3,s*1.3,s,s,{seed:i,tint:0xaab0b8,n:7})}
  for(const s of [-1,1])for(let i=0;i<6;i++){const u=-10.8+i*1.7,y=6.3*i*1.7/9;b.box(M[0]+u,M[1]+.4+s*1,.06,.06,max(0,y-.2),1.2,steel,0,56,56);if(i<5)b.beam([M[0]+u,M[1]+.4+s],[M[0]+u+1.7,M[1]+.4+s],y+.95,y+2.12,.05,steel,56)}
  flags(b,[M[0]+1.2,M[1]],9.4,[M[0]-13,M[1]-9],2.4,1.2);flags(b,[M[0]+1.2,M[1]],9.4,[M[0]+12,M[1]+10],2.4,1.4);b.drum(M[0]+1.2,M[1],8.9,.04,1.2,0x7a6a50,30,.03,5)
  for(const v of [-1])b.box(M[0]-14,M[1]-3,.1,.1,0,2.2,ink,0,56,56)
  board(b,frame([M[0]-14,M[1]-3],PI/2),PI/2,0,0,1.35,2.2,.75,0x23539c,[['MANASLU 8163 M',0xf4d43a]],1);b.box(M[0]-14,M[1]-2,.1,.1,0,1.4,ink,0,56,56);b.box(M[0]-14,M[1]-4,.1,.1,0,1.4,ink,0,56,56)
}
const slabRing=(b,[x,z],near)=>{const n=near?28:12;for(let i=0;i<n;i++){const p=k=>[x+(mR[0]+1.5)*cos(k*2*PI/n),z+(mR[1]+1.5)*sin(k*2*PI/n)];b.beam(p(i),p(i+1),.42,.42,.55,0xcbe2f6,53)}}
const pond=(b,near)=>{edges(pondR,(p,q)=>{b.wall(p,q,-1.4,.42,0xcbe2f6,53,6,1);b.beam(p,q,.42,.42,.5,0xcbe2f6,53)});b.flat(pondR,.12,0x6f9a86,44,[0,1,2,0,2,3])}
// Artificial wall for climbers: leaning panels full of bright holds on a steel frame.
const W=[1252,2297]
const wallP=frame(W,-.35)
function climbing(b,near){
  // One broad foot that narrows to a needle under a flat square roof on four lattice towers.
  const K=boxes(b,wallP,-.35),prof=[[0,5.4,2.5],[2.2,4.5,2.1],[4.6,3.6,1.7],[7.4,2.6,1.35],[10,1.9,1.1],[13,1.35,.95],[16.2,1,.85]]
  const at=y=>{for(let i=1;i<prof.length;i++)if(y<=prof[i][0]){const [a,w,d]=prof[i-1],[c,e,f]=prof[i],t=(y-a)/(c-a);return [w+(e-w)*t,d+(f-d)*t]}return prof.at(-1).slice(1)}
  const n=near?22:8,step=16.2/n,white1=0xd9d8d2,pink=0xb4477e,yellow=0xd9a438
  for(const s of [-1,1])for(let j=0;j<n;j++){
    const y=j*step,z=y+step,[w,d]=at(y),[e,f]=at(z),edge=(y,w)=>[0,min(w,y*.42),min(w,2.5+y*.34),w],A=edge(y,w),C=edge(z,e)
    for(let k=0;k<3;k++)for(const o of [-1,1])b.quad([[wallP(o*A[k],s*d),y],[wallP(o*A[k+1],s*d),y],[wallP(o*C[k+1],s*f),z],[wallP(o*C[k],s*f),z]],[white1,pink,yellow][k],49,1,1)
    for(const o of [-1,1])if(s>0)b.quad([[wallP(o*w,-d),y],[wallP(o*w,d),y],[wallP(o*e,f),z],[wallP(o*e,-f),z]],y<6?yellow:white1,49,1,1)
  }
  K(0,0,10.6,10.6,18.9,.5,0x3f4a4c,57);K(0,0,11.2,11.2,19.4,.14,0x59646a,57);K(0,0,2,1.7,16.1,2.8,0xb9b8b2,49)
  for(const s of [-1,1])for(const t of [-1,1]){
    const c=(i,j)=>wallP(s*4.9+i*.28,t*4.9+j*.28);for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])b.beam(c(i,j),c(i,j),-.5,18.9,.08,0x4d575c,56)
    if(near)for(let k=0;k<18;k++)for(const [p,q] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]])b.beam(c(...(k%2?p:q)),c(...(k%2?q:p)),k*1.05,k*1.05+1.05,.035,0x4d575c,56)
    b.beam(wallP(s*4.7,t*4.7),wallP(s*2.2,t*2.2),15.4,18.9,.09,0x4d575c,56)
  }
  if(!near)return
  // Bolted holds, dark bolt holes and two ropes; crash mats, a low white rail and helmets.
  for(let i=0;i<190;i++){const y=.7+15*((i*.618)%1),[w,d]=at(y),x=(((i*7.31)%2)-1)*w*.88,s=i%2?1:-1,big=.07+.07*((i*5)%3)/2;b.blob(...wallP(x,s*(d+.03)),y,big*1.3,big,.09,[0xd8432f,0x2f7fc4,0xf0c02e,0x3f9b52,0x33383c][i%5],50,5,-.35)}
  for(const [u,s] of [[-1.2,1],[.9,-1]])b.beam(wallP(u*.6,s*1.1),wallP(u*2.4,s*3.6),16,.9,.03,0xe0c23a,50)
  for(const s of [-1,1]){K(0,s*3.6,8,2,.03,.22,0x2f5f9a);for(let i=0;i<8;i++)K(-6.4+i*1.83,s*6.6,.07,.07,0,1,0xeceae2,56);b.beam(wallP(-6.4,s*6.6),wallP(6.4,s*6.6),1,1,.06,0xeceae2,56);b.beam(wallP(-6.4,s*6.6),wallP(6.4,s*6.6),.55,.55,.05,0xeceae2,56)}
  for(let i=0;i<6;i++)b.blob(...wallP(6.2+.3*(i%3),2+.3*(i>2)),.13,.14,.13,.16,[0xe8452f,0x2f7fc4,0xf2c531][i%3],50,8)
}
const park=sitesOf.park[1],pondR=[[1150,2271],[1166,2274],[1163,2290],[1147,2287]]
// Flagged court before the steps with its flags, the visitors' gate on the north path, cars beside the drive.
const plaza=[[1149.4,2251.8],[1157.6,2247.4],[1166.6,2248.2],[1172.4,2254.6],[1171.4,2261.8],[1163,2268],[1149.4,2268]]
const carA=.217,CP=frame([1127,2224.6],carA),ga=-2.667,GP=frame([1202.2,2213.2],ga),stoneWall=[[GP(3.2,0),GP(13,0),GP(19,-3)],[GP(-3.2,0),GP(-11,0)]]
const hedges=[[[1183.6,2246.6],[1198.6,2217.6]],[[1187.8,2254.4],[1199.8,2259.6],[1227.4,2267]],[[1176.6,2261.4],[1163.8,2285.4]]]
const beds=[[frame([1177.4,2247.6],-1.09),-1.09,9,3],[frame([1190,2239],-1.09),-1.09,14,2.2],[frame([1210,2269.4],.27),.27,16,3],[frame([1240,2266.6],.15),.15,14,2.4]]
function arrival(b,near){
  pavers(b,plaza,0xc9c9c6,.1,54);tarmac(b,oblong(CP,0,0,27,6.6));bays(b,CP,carA,-10.8,-3.1,8,near)
  for(let i=0;i<5;i++){const p=[1169.6-.5*abs(i-2),2249.4+[0,3.1,6.2,12.4,15.5][i]];if(i===2)nepal(b,p,9.4,near,1.1);else{b.drum(...p,0,.06,8.6,0xdfe2e2,56,.035,near?8:5);if(near)b.box(...p,.6,.6,-.2,.4,0xcbe2f6,0,53,54);const w=y=>.1*sin(y*4+i);b.quad([[p,7.2],[[p[0]+1.5,p[1]+.4+w(1)],7.1],[[p[0]+1.5,p[1]+.4+w(2)],8.2],[p,8.4]],[0xf4f1e8,0x2f63b5,0,0x3f8f5a,0xf0c23a][i],50)}}
  for(const [P,,w,d] of beds)bed(b,oblong(P,0,0,w,d),near,{soil:true,kerbs:{c:0xb9b4a6}})
  // Gate: two drums of rubble with creepers on top and the name let into the stone.
  for(const s of [-1,1]){const p=GP(s*4.7,0);b.lathe(...p,[[1.7,-.6],[1.62,2.7],[1.75,2.72],[1.75,2.9],[0,2.95]],0xcbe2f6,53,near?20:9,2.2);creeper(b,(e,q)=>{const t=e*6.283,k=1.7*Math.sqrt(q);return [[p[0]+k*cos(t),p[1]+k*sin(t)],3.1+.3*(1-q)-(q>.85?.8*abs(sin(e*23)):0)]},700,near,{size:.12,share:0,seed:s})}
  for(const w of stoneWall)boundary(b,w,near,{h:1.05,c:0xcbe2f6,id:53,cap:0xb9b4a6})
  board(b,GP,ga,8.6,.3,.62,6.4,.62,0xe9ece8,[['INTERNATIONAL MOUNTAIN MUSEUM',0x2e7462,.6]],1,near);board(b,GP,ga,-8,.3,.62,4.6,.62,0xe9ece8,[['अन्तर्राष्ट्रिय पर्वतीय सङ्ग्रहालय',0x2e7462,.66]],1,near)
  for(const p of [[1151.2,2251.2],[1164,2246.9],[1172.8,2262.4],[1158.6,2268.6],GP(3.6,-7),GP(-3.4,-16),[1229,2271.4],[1262,2277.4]])light(b,p,near)
  if(!near)return
  for(const s of [-1,1])for(let k=0;k<12;k++){const e=ga+(s<0?PI/2-.35:PI/2+.35),q=GP(s*3,0),r=k*.2;b.box(q[0]-cos(e)*r,q[1]-sin(e)*r,.035,.035,.15,2,0x5f8fae,0,56,56)}
  guard(b,GP,ga,6.6,-3.4,near,{c:0xe9e2cf,trim:0x2e7462,sign:'TICKETS'});notices(b,GP,ga,-6.6,-2.6,near,{w:2.8,c:0x2e7462})
  for(const p of [[1160,2266.8],[1170.4,2262.6],GP(-4,-4.6),[1262,2270.4]])bin(b,p,near);for(const p of [[1150.4,2252.8],[1150.4,2267],[1158,2248.6],[1163,2266.6]])pot(b,p,near,.1,1.4)
  for(const [x,z,t] of [[1160.6,2250.2,.1],[1167.4,2264.2,2.4],[1156,2266.4,PI]])bench(b,frame([x,z],t),t,0,0,near);cart(b,CP,carA,16,.6,near,3)
}
// One part per picture while the player comes near.
function* garden(b,near){
  arrival(b,near);yield
  level(M,manaslu)(b,near);yield
  slabRing(b,M,near);level(W,climbing)(b,near);level([1158,2280],pond,.4)(b,near);yield
  // Still pond under the south-east wall.
  if(!near)return
  const paths=[[[1158.2,2259.1],[1180.1,2256.4]],[[1182.7,2251.3],[1203.5,2210.7]],[[1180.1,2256.4],[1161,2293.7]],[[1182.7,2251.3],[1199.4,2261.3],[1228.7,2269.5],[1270.7,2276]]]
  for(const path of paths)for(let i=1;i<path.length;i++){const p=path[i-1],q=path[i],F=frame(p,atan2(q[1]-p[1],q[0]-p[0]));lay(b,oblong(F,length(p,q)/2,0,length(p,q)+1.4,2.6),.1,0xd2cec2,54,2,[0,1,2,0,2,3])}
  // Tall upright prayer flags, bent by the valley wind.
  for(const [x,z,c] of [[1172,2243,0x5da24e],[1190,2247,0xe8c33a],[1200,2236,0x2f63b5],[1176,2266,0xf4f1e8],[1212,2262,0xc8372e]]){
    b.drum(x,z,0,.45,.5,0xcbe2f6,53,.35,8);b.drum(x,z,.4,.06,8.4,0xcdbb94,30,.035,6)
    for(let i=0;i<7;i++){const w=y=>.13*sin(y*1.7+x),y=2+i*.95;b.quad([[[x+.06,z+w(y)],y],[[x+.8+.12*sin(y+x),z+.3+w(y)],y-.12],[[x+.8+.12*sin(y+.95+x),z+.3+w(y+.95)],y+.84],[[x+.06,z+w(y+.95)],y+.95]],c,50)}
  }
  // Whitewashed chortens on the lawn.
  for(const [x,z] of [[1168,2232],[1226,2247]]){for(const [y,w,h] of [[0,2.2,.4],[.4,1.7,.35],[.75,1.2,.8]])b.box(x,z,w,w,y,h,0xf5f3ec,0,50,50);b.lathe(x,z,[[.75,1.55],[.8,1.9],[.42,2.35],[.3,2.4],[.24,2.75],[.02,3.5]],0xf7f5ee,50,16,1);b.drum(x,z,3.4,.08,.3,gold,56,.02,8)}
  for(let i=0;i<22;i++){const x=1166+((i*37)%96),z=2224+((i*53)%60),s=.3+.35*abs(sin(i));boulder(b,x,z,s*.25,s*1.4,s*.8,s,{seed:i+40,tint:0xb0b4b8,n:8})}
  for(const [x,z,t] of [[1186,2262,0],[1207,2252,1.2],[1262,2268,.4],[1236,2286,2]])bench(b,frame([x,z],t),t,0,0,near)
}
const trees=[]
const shrubs=[...hedges.flatMap(path=>path.slice(1).flatMap((q,i)=>{const p=path[i],l=length(p,q),n=round(l/.66),a=atan2(q[1]-p[1],q[0]-p[0]);return Array.from({length:n},(_,k)=>[...mix(p,q,k/n),'hedge',.72,0,a])})),...beds.flatMap(([P,a,w,d])=>plants(P,a,0,0,w,d)),...[[1150.4,2252.8],[1150.4,2267],[1158,2248.6],[1163,2266.6]].map(p=>[...p,'shrub',.8,.64]),
  [1174.6,2243.4,'ashoka',.7,0],[1166.4,2270.4,'palm',.6,0],[1183,2268,'jacaranda',.7,0],[1218,2255,'camphor',.75,0],[1246,2256,'jacaranda',.8,0],[1222,2212,'jacaranda',.8,0],[1180,2207,'camphor',.7,0],[1264,2262,'bottlebrush',.7,0],[1274,2297,'camphor',.7,0],[1148,2221,'silkoak',.6,0],[1114,2216,'ashoka',.7,0],[1104,2215,'ashoka',.7,0]]
for(let i=0;i<9;i++)for(const s of [-1,0,1])trees.push([1155-i*.8,2259.9+s*6.2,i%2?'marigold':'rose',.95,-.3+2.85*min(1,(i*.8+.8)/7.8)])
for(const [x,z,s] of [[1152,2250,.75],[1155,2247.6,.62],[1151.6,2270.2,.7],[1149.6,2246,.55]])trees.push([x,z,'palm',s,0])
for(let i=0;i<30;i++){const t=i/30;trees.push([1062+t*84,2229-1.5*sin(t*3),i%3?'shrub':'rose',.9+.2*sin(i),0])}
for(let i=0;i<40;i++){const t=i*2*PI/40;trees.push([1213+7*cos(t),2238+4.6*sin(t),i%2?'marigold':'rose',1,0])}
for(const [x,z,k,s] of [[1175,2215,'pine',.55],[1190,2222,'silkoak',.6],[1238,2222,'camphor',.8],[1258,2232,'silkoak',.7],[1296,2246,'camphor',.8],[1312,2262,'silkoak',.75],[1315,2282,'pine',.5],[1296,2296,'silkoak',.72],[1228,2306,'jacaranda',.8],[1200,2305,'camphor',.75],[1180,2300,'bamboo',.8],[1335,2255,'jacaranda',.85],[1340,2230,'silkoak',.8],[1360,2262,'camphor',.9],[1062,2222,'bottlebrush',.8],[1090,2216,'jacaranda',.7],[1130,2220,'bottlebrush',.75]])trees.push([x,z,k,s,0])
const main={name:'International Mountain Museum',at:core,radius:66,far:1600,draw:level([1112,2258],building)}
const grounds={name:main.name,at:[1210,2255],radius:112,far:700,draw:Object.assign((b,near)=>{for(const part of garden(b,near));},{steps:garden})}
const halves=[-1,1].map(s=>{ // the rock either side of the steps
  const e=1.05,z=M[1]+.4;return s<0?[[M[0]-9.6,z-e],[M[0]-.4,z-e],[M[0]-.4,z],[M[0]+11.6,z],[M[0]+7,M[1]-7.4],[M[0]-1,M[1]-9],[M[0]-7,M[1]-6]]:[[M[0]-9.6,z+e],[M[0]-.4,z+e],[M[0]-.4,z],[M[0]+11.6,z],[M[0]+7,M[1]+7.4],[M[0]-1,M[1]+9],[M[0]-7,M[1]+6]]})
// Never below the ground beside it, and through to the door.
const upSteps=levelFloor([1112,2258],(x,z)=>walk.floor(x,z)??(x>1144.8&&x<1148.3&&abs(z-2259.9)<6.6?2.25:null)),stepsFloor=(x,z)=>{const y=upSteps(x,z);return y==null?y:max(0,y)}
const rockFloor=levelFloor(M,(x,z)=>climb.floor(x,z)??(abs(x-summit[0])<1.1&&abs(z-summit[1])<1.1?6.3:null))
export const mountain={
  name:main.name,ne:'अन्तर्राष्ट्रिय पर्वतीय सङ्ग्रहालय',at:core,radius:222,far:1600,ids:[108189936,419608937],
  sections:[main,grounds],draw(b,near){main.draw(b,near);grounds.draw(b,near)},
  solids:[hull,...halves,pondR,rect(wallP(0,0),10,4.4,-.35),...[-1,1].flatMap(s=>[-1,1].map(t=>rect(wallP(s*4.9,t*4.9),.7,.7,-.35))),...[-1,1].map(s=>ring(GP(s*4.7,0),1.65,12)),...stoneWall.flatMap(w=>boundarySolid(w)),oblong(GP,6.6,-3.4,2.1,2.1),oblong(CP,16,.6,1.8,.9),...[-1,1].map(s=>rect(E(5,s*7),9.6,.8)),rect([1141.8,2286.4],1.6,1.6)],
  floor:(x,z)=>stepsFloor(x,z)??rockFloor(x,z),
  noTrees:(x,z)=>hypot(x-W[0],z-W[1])<24||hypot(x-M[0],z-M[1])<22,
  bare:(x,z)=>inside(park,x,z)||inside(hull,x,z)||hypot(x-1100,z-2258)<58,trees:[...levelTrees([1112,2258],trees.slice(0,18)),...trees.slice(18),...shrubs],
  parked:[['jeep',...CP(-9.4,-.6),carA,1],['micro',...CP(-4,-.6),carA,2],['taxi',...CP(4.1,-.6),carA+PI,1],['suv',...CP(-1.3,-.5),carA,4],...Array.from({length:6},(_,i)=>['moto',...CP(6+i*.8,-1.9),carA+.1*sin(i*3),i])],
  visitors:[person([1161.6,2252.4],.6,'talk'),person([1162.6,2253.2],-2.4,'listen'),person([1168,2262.6],-1.8,'phone'),person(GP(5.6,-1.6),PI-ga,'talk'),person(GP(-6.6,-1),-ga,'read'),person(CP(15.4,1.9),-carA,'offer','M05'),person(CP(2,2.4),1,'call'),person(wallP(-1.4,5.6),PI+.35,'photo'),person(wallP(2.6,4.8),PI+.6,'talk'),person(wallP(3.6,4.9),-1.2,'listen'),person([1160,2262],-1.57,'photo'),person([1163,2257],1.2,'talk'),person([1164.4,2257.6],-1.9,'listen'),person([1268,2272],1.3,'photo'),person([1266,2281],1.6,'talk'),person([1256,2305.5],3,'photo'),person([1184,2264],.4,'phone'),person([1207,2254],2,'listen')],
  stops:[[1166,2260,'Museum steps'],[1267,2276,'Manaslu model'],[1090,2222,'North lawn']]
}
