// Models the driver's places in src/cabins.js and bakes the daylight that comes in through
// their windows into the colours: node scripts/cabins.mjs → assets/runtime/cars-cabins.bin
// Eye coordinates in metres: right +x, up +y, forward -z. All of it is our own work.
import * as T from 'three'
import {writeFileSync,readFileSync,mkdirSync,rmSync} from 'node:fs'
import {mergeVertices,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {PLASTIC,CHROME,SATIN,MIRROR,CLOTH,ENAMEL,WOOD,LEATHER,PRINT,PETAL,BODY,LINING,SKIN,RUBBER} from '../src/cabins.js'
const {PI,sin,cos,abs,min,max,sign,sqrt,hypot}=Math,sides=[-1,1],V=p=>new T.Vector3(...p)
const mix=(a,b,t)=>a+(b-a)*t,step=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}

// ------------------------------------------------------------ a mesh being built
let soup
const fresh=()=>soup=[]
// Every edge over `most` is halved, whichever triangle asks, so that neighbours never part.
function finer(g,most){
  const P=g.attributes.position.array,Q=g.attributes.normal.array
  let list=[];for(let i=0;i<P.length/3;i+=3)list.push([0,1,2].map(j=>[...P.slice(3*(i+j),3*(i+j)+3),...Q.slice(3*(i+j),3*(i+j)+3)]))
  for(let round=0;round<7;round++){
    let cut=false;const next=[]
    for(const t of list){
      const long=[0,1,2].map(j=>{const a=t[j],b=t[(j+1)%3];return hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])>most}),n=long.filter(Boolean).length
      if(!n){next.push(t);continue}
      cut=true;const m=[0,1,2].map(j=>t[j].map((v,k)=>(v+t[(j+1)%3][k])/2))
      if(n===3)next.push([t[0],m[0],m[2]],[m[0],t[1],m[1]],[m[2],m[1],t[2]],[m[0],m[1],m[2]])
      else if(n===1){const j=long.indexOf(true);next.push([t[j],m[j],t[(j+2)%3]],[m[j],t[(j+1)%3],t[(j+2)%3]])}
      else{const j=(long.indexOf(false)+1)%3,a=t[j],b=t[(j+1)%3],c=t[(j+2)%3];next.push([m[j],b,m[(j+1)%3]],[a,m[j],m[(j+1)%3]],[a,m[(j+1)%3],c])}
    }
    list=next;if(!cut)break
  }
  const o=new T.BufferGeometry(),flat=k=>new T.Float32BufferAttribute(list.flatMap(t=>t.flatMap(v=>v.slice(k,k+3))),3)
  o.setAttribute('position',flat(0));o.setAttribute('normal',flat(3));return o
}
// Triangles of any geometry, long edges cut so that the light has corners to stand on.
function put(g,color,f,{edge=.10,crease=0}={}){
  g=g.index?g.toNonIndexed():g
  for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k)
  if(edge)g=finer(g,edge)
  if(crease)g=toCreasedNormals(g,crease)
  soup.push({p:g.attributes.position.array,n:g.attributes.normal.array,c:color,f})
}
const place=(g,p,rx=0,ry=0,rz=0)=>g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(...p))
const box=(c,f,p,w,h,d,r=.008,rx,ry,rz,edge)=>put(place(r?new RoundedBoxGeometry(w,h,d,2,min(r,w*.49,h*.49,d*.49)):new T.BoxGeometry(w,h,d),p,rx,ry,rz),c,f,{edge})
const ball=(c,f,p,w,h,d,rx,ry,rz,n=14)=>put(place(new T.SphereGeometry(1,n,max(4,n*.6|0)).scale(w,h,d),p,rx,ry,rz),c,f,{edge:0})
// A stuffed cushion: a sphere pulled towards its box.
function pillow(c,f,p,w,h,d,rx,ry,rz,e=.42,n=18){
  const g=new T.SphereGeometry(1,n,n*.7|0),a=g.attributes.position,q=v=>sign(v)*abs(v)**e
  for(let i=0;i<a.count;i++)a.setXYZ(i,q(a.getX(i))*w/2,q(a.getY(i))*h/2,q(a.getZ(i))*d/2)
  g.computeVertexNormals()
  // The seam and the poles of the sphere share their normals.
  g.deleteAttribute('uv');const m=mergeVertices((g.deleteAttribute('normal'),g),1e-4);m.computeVertexNormals()
  put(place(m,p,rx,ry,rz),c,f,{edge:0})
}
const ring=(c,f,p,r,t,rx,ry,rz,n=40,m=8,arc)=>put(place(new T.TorusGeometry(r,t,m,n,arc),p,rx,ry,rz),c,f,{edge:0})
function rod(c,f,a,b,r,end=r,n=10,open=false){
  const d=V(b).sub(V(a)),mid=V(a).lerp(V(b),.5)
  put(new T.CylinderGeometry(end,r,d.length(),n,1,open).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize())).translate(...mid.toArray()),c,f,{edge:.12})
}
const tube=(c,f,pts,r,n=12,m=7)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V)),n,r,m),c,f,{edge:0})
// Surface through rows of points; rows run across, points along.
// Faces the driver unless `flip` says otherwise.
function sheet(c,f,rows,{crease=.6,flip,edge=0}={}){
  if(flip===undefined){
    let sum=0
    for(let i=0;i+1<rows.length;i++)for(let j=0;j+1<rows[0].length;j++){
      const a=V(rows[i][j]),n=V(rows[i+1][j]).sub(a).cross(V(rows[i][j+1]).sub(a));sum-=n.dot(a)
    }
    flip=sum<0
  }
  const pos=[]
  for(let i=0;i+1<rows.length;i++)for(let j=0;j+1<rows[0].length;j++){
    const a=rows[i][j],b=rows[i][j+1],d=rows[i+1][j],e=rows[i+1][j+1]
    pos.push(...(flip?[a,b,d,b,e,d]:[a,d,b,b,d,e]).flat())
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals()
  put(crease?toCreasedNormals(g,crease):g,c,f,{edge})
}
const span=(a,b,n)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n))
// Corners of a line [y,z,radius] rounded off.
function soften(pts,n=4){
  const out=[]
  pts.forEach((p,i)=>{
    const r=p[2]??0
    if(!r||!i||i===pts.length-1){out.push([p[0],p[1]]);return}
    const to=q=>{const d=hypot(q[0]-p[0],q[1]-p[1]),k=min(r,d*.49)/d;return [p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k]}
    const a=to(pts[i-1]),b=to(pts[i+1])
    for(let k=0;k<=n;k++){const t=k/n;out.push([0,1].map(j=>(1-t)**2*a[j]+2*t*(1-t)*p[j]+t*t*b[j]))}
  })
  return out
}
// A picture from the cabin's sheet, [x,y,w,h] in dots of 1020 x 510. `lamp` says when it shines.
function print(area,p,w,h,rx=0,ry=0,rz=0,lamp=0){
  const g=place(new T.PlaneGeometry(w,h),p,rx,ry,rz).toNonIndexed()
  const [x,y,a,b]=area,uv=g.attributes.uv.array
  soup.push({p:g.attributes.position.array,n:g.attributes.normal.array,f:PRINT,uv:Array.from({length:6},(_,i)=>[(x+a*uv[2*i])/1020,(y+b*(1-uv[2*i+1]))/510,lamp/255])})
}
// ------------------------------------------------------------ what every car has
function shell(o){
  const {s,W,Wr,belt,roof,hz,hy,by,bz,bulge,back,pillar=.034,trim,lining,door,tall=0}=o,Wb=o.Wb??W-.03
  const base=u=>[-s+u*Wb,by,bz-bulge*(1-u*u)],head=u=>[-s+u*(Wr-.03),hy+.02*(1-u*u),hz-.05*(1-u*u)]
  // Lining from the header over the seats to the tail, sagging at the sides.
  const zs=[0,.03,.08,.15,.25,...span(.42,back-hz,7)]
  sheet(lining,LINING,zs.map(d=>span(-1,1,14).map(u=>{
    const [x,y,z]=head(u),t=step(0,.25,d);return [mix(x,-s+u*Wr,t),mix(y-.010,roof-.055*u*u-.045*abs(u)**7,t),mix(z,hz,t)+d]
  })),{crease:.9})
  tube(trim,SATIN,span(-1,1,12).map(head),pillar*.62,24,8)
  for(const k of sides){
    const x=-s+k*W,xr=-s+k*(Wr+.006)
    // Windscreen pillar, a little deeper than wide, with its seal.
    const foot=base(k),top=head(k),A=[foot[0]+k*.015,foot[1]-.03,foot[2]+.01],B=[top[0]+k*.022,top[1]+.004,top[2]+.012]
    const m=[(A[0]+B[0])/2+k*.012,(A[1]+B[1])/2+.012,(A[2]+B[2])/2-.012]
    tube(o.pillarColour??lining,LINING,[A,m,B],pillar,10,9)
    tube(0x101214,RUBBER,[[A[0]-k*pillar*.8,A[1],A[2]-.014],[m[0]-k*pillar*.8,m[1],m[2]-.016],[B[0]-k*pillar*.8,B[1]-.006,B[2]-.014]],.0065,10,5)
    // Rail over the doors, middle and rear pillars.
    tube(o.pillarColour??lining,LINING,[B,[xr,roof-.09,hz+.25],[xr,roof-.095,.4],[xr,roof-.1,back]],pillar*.8,14,8)
    for(const [z,r] of [[o.B??.16,1.35],[back-.2,1.8]])tube(o.pillarColour??lining,LINING,[[x,belt-.05,z-.03],[mix(x,xr,.55),mix(belt,roof,.5),z],[xr,roof-.09,z+.02]],pillar*r,6,8)
    // Door: sill, card with a dished middle, seal along the glass.
    const zf=bz+.02,zc=span(zf,back,10)
    sheet(door,o.doorFinish??PLASTIC,zc.map(z=>[[belt,0],[belt-.004,.03],[belt-.03,.055],[belt-.10,.05],[belt-.14,.03],[belt-.36,.03],[belt-.40,.06],[belt-.62,.06],[-1.02,.05]].map(([y,d])=>[x+k*.03-k*d,y,z])),{crease:.8})
    rod(0x0e1012,RUBBER,[x+k*.022,belt+.004,zf],[x+k*.022,belt+.004,back],.009,.009,6)
    // Mirror outside, turned towards the driver.
    const mx=x+k*(.15+tall*.03),my=belt+.055+tall*.13,mz=bz+.17,turn=k>0?-.26:.47,mw=tall?.13:.175,mh=tall?.235:.115
    if(tall){rod(0x15171a,SATIN,[x+k*.02,my-.12,mz-.06],[mx,my-.09,mz],.009);rod(0x15171a,SATIN,[x+k*.02,my+.1,mz-.06],[mx,my+.09,mz],.009)}
    else box(0x15171a,SATIN,[x+k*.055,my-.045,mz-.02],.10,.035,.05,.012)
    box(o.mirror??0x17191c,o.mirror?BODY:SATIN,[mx,my,mz-.03],mw,mh,.075,.03,-.135,turn)
    box(0xb9c4c8,MIRROR,[mx+sin(turn)*.0395,my+.004,mz-.03+cos(turn)*.0395],mw*.88,mh*.84,.004,.002,-.135,turn,0,0)
  }
  // Footwell beside the bulkhead.
  for(const k of sides)sheet(0x232528,PLASTIC,[bz+.04,bz-.12,bz-.28,-1.34].map(z=>[min(by-.02,by*z/bz-.05),-.60,-.8,-1.04].map(y=>[-s+k*(W-.015),y,z])))
  // Floor, tail and the wall behind the last seat.
  sheet(0x17181a,CLOTH,span(-1.25,back,8).map(z=>span(-1,1,6).map(u=>[-s+u*(W+.02),-1.02,z])))
  sheet(0x1a1b1e,PLASTIC,span(-1,1,6).map(u=>[[-1.02,-1.24],[-.7,-1.20],[-.45,-1.06]].map(([y,z])=>[-s+u*(W+.02),y,z])))
  sheet(door,PLASTIC,span(-1,1,6).map(u=>[[-1.02,back],[-.5,back],[belt,back]].map(([y,z])=>[-s+u*(W+.02),y,z])))
  if(o.bonnet)sheet(0xffffff,BODY,span(0,1,14).map(t=>span(-1,1,28).map(u=>[-s+u*(Wb-.02),by-(o.tall===.35?.075:.035)-o.bonnet[1]*t*t-.05*u**4-(t===0?.04:0)+.012*step(.62,.52,abs(u))+.008*step(.08,.0,abs(u)),mix(bz-bulge-.03+.12*u*u,-o.bonnet[0],t)])),{crease:.9})
  // Bulkhead between glass and bonnet, with the slots of the ventilation.
  sheet(0x101113,RUBBER,[0,.09].map(d=>span(-1,1,12).map(u=>{const [x,y,z]=base(u);return [x,y-.012-d*.2,z-d]})))
  return {base,head}
}
function seat(x,z,c,f,{w=.48,c2=c,f2=f,low=0,rest=true,tilt=.24,h=.6}={}){
  const y=-.70+low
  pillow(c2,f2,[x,y,z-.02],w,.17,.52,.09,0,0)
  pillow(c,f,[x,y+.035,z-.03],w*.62,.13,.47,.09,0,0,.5)
  for(const k of sides)pillow(c2,f2,[x+k*w*.39,y+.045,z-.02],w*.21,.13,.49,.09,0,0,.55)
  pillow(c2,f2,[x,y+.36,z+.31],w*.96,h,.15,tilt)
  pillow(c,f,[x,y+.36,z+.275],w*.6,h*.9,.12,tilt,0,0,.5)
  for(const k of sides)pillow(c2,f2,[x+k*w*.37,y+.34,z+.262],w*.2,h*.86,.14,tilt,0,0,.55)
  if(rest){
    for(const k of sides)rod(0xa9adb0,CHROME,[x+k*.05,y+.62,z+.37],[x+k*.05,y+.74,z+.40],.006)
    pillow(c,f,[x,y+.78,z+.40],.26,.16,.1,tilt)
  }
}
function bench(o,z,c,f,n=2){
  const w=o.W*1.86
  pillow(c,f,[-o.s,-.68,z],w,.2,.5,.08,0,0,.25,26);pillow(c,f,[-o.s,-.32,z+.3],w,.62,.17,.2,0,0,.25,26)
}
// Louvres in a frame. Faces the driver.
function vent(x,y,z,w,h,{rx=0,ry=0,c=0x1a1c1f,rim=0x24272b,rf=SATIN,n=4}={}){
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,0,'YXZ')).setPosition(x,y,z),at=(a,b,d)=>new T.Vector3(a,b,d).applyMatrix4(m).toArray()
  box(0x050506,PLASTIC,at(0,0,-.012),w,h,.01,.001,rx,ry,0,0)
  for(const k of sides){box(rim,rf,at(k*w/2,0,0),.007,h+.007,.022,.003,rx,ry,0,0);box(rim,rf,at(0,k*h/2,0),w+.007,.007,.022,.003,rx,ry,0,0)}
  for(let i=0;i<n;i++)box(c,SATIN,at(0,h*((i+.5)/n-.5),-.002),w-.008,.0035,.016,.001,rx+.45,ry,0,0)
  box(c,SATIN,at(0,0,.006),.012,h*.34,.008,.002,rx,ry,0,0)
}
function roundVent(x,y,z,r,rim,rx=0,ry=0){
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,0,'YXZ')).setPosition(x,y,z),at=(a,b,d)=>new T.Vector3(a,b,d).applyMatrix4(m).toArray()
  rod(0x050506,PLASTIC,at(0,0,-.02),at(0,0,-.012),r,r,20)
  ring(rim,CHROME,at(0,0,.004),r,.0055,rx,ry,0,30,7)
  for(const k of [-.55,0,.55])box(0x1a1c1f,SATIN,at(0,k*r,0),2*r*sqrt(1-k*k)-.006,.004,.014,.001,rx+.35,ry,0,0)
  rod(0x2b2e32,SATIN,at(0,0,-.006),at(0,0,.006),r*.24,r*.2,12)
}
function knob(x,y,z,r,c=0x1a1c1f,rx=0,rim=0x9da2a5){
  const a=[x,y,z],b=[x,y-.02*sin(rx),z+.02*cos(rx)]
  rod(rim,CHROME,a,[x,mix(y,b[1],.35),mix(z,b[2],.35)],r*1.18,r*1.12,18);rod(c,SATIN,a,b,r,r*.86,18)
  box(0xe8e8e2,PLASTIC,[x,b[1]+r*.5,b[2]+.0008],r*.12,r*.55,.001,0,rx,0,0,0)
}
// Dials: a backlit face, its rim, and where the needle turns.
let meta
function dial(kind,area,p,r,tilt,rim=0x9a9fa2,rf=CHROME,lens=.85){
  print(area,p,2*r,2*r,tilt)
  ring(rim,rf,[p[0],p[1]-.004*sin(tilt),p[2]+.004*cos(tilt)],r*1.015,.0036,tilt,0,0,40,6)
  if(kind)meta.dials.push([kind,p[0],p[1]-.0035*sin(tilt),p[2]+.0035*cos(tilt),r*lens,tilt])
}
// Lamps under the glass: 1 left, 2 right, 3 lights, 4 brake, 5 always a screen.
const lamp=(n,x,y,z,w,tilt)=>print([780+(n-1)*48,144,48,48],[x,y,z],w,w,tilt,0,0,n)

function marigold(p,r,red,n=9){
  const c=red?0xc83a10:0xf08a0c
  ball(c,PETAL,p,r*.8,r*.72,r*.8,0,0,0,7)
  for(let i=0;i<n;i++){const a=i*2.4,h=1-2*(i+.5)/n,q=sqrt(1-h*h);ball(i%2?0xffa716:c,PETAL,[p[0]+r*.62*q*cos(a),p[1]+r*.62*h,p[2]+r*.62*q*sin(a)],r*.46,r*.42,r*.46,0,0,0,5)}
}
function garland(pts,n,r,red=4){
  const c=new T.CatmullRomCurve3(pts.map(V))
  c.getSpacedPoints(n).forEach((p,i)=>marigold(p.toArray(),r*(.9+.2*((i*7)%5)/5),i%red===0,7))
}
function mirrorInside(x,y,z,turn,w=.235,top){
  box(0x0f1113,SATIN,[x,y,z],w,.07,.032,.014,.075,turn)
  box(0xb9c4c8,MIRROR,[x+sin(turn)*.018,y,z+.0175],w*.93,.054,.003,.001,.075,turn,0,0)
  tube(0x15171a,SATIN,[[x,y+.01,z-.015],[x-.01,(y+top[0])/2+.01,z-.045],[x-.01,top[0]-.004,top[1]+.035]],.008,8,7)
}
function legs(c=0x27364d){
  for(const k of sides){
    tube(c,CLOTH,[[k*.10,-.60,.16],[k*.13,-.555,-.12],[k*.155,-.565,-.36]],.078,8,10)
    tube(c,CLOTH,[[k*.155,-.565,-.36],[k*.16,-.62,-.42],[k*.15,-.98,-.60]],.062,8,9)
    pillow(0x1b1816,LEATHER,[k*.15,-1.0,-.68],.1,.08,.27)
  }
}
function pedals(x=0){for(const [a,w] of [[-.13,.06],[-.01,.07],[.11,.045]]){box(0x15161a,RUBBER,[x+a,-.84,-.93],w,.07,.012,.004,.6);rod(0x4a4c4f,CHROME,[x+a,-.82,-.94],[x+a,-.6,-1.08],.007)}}
function gear(x,z,len,c=0x15171a,gaiter=true,base=-.80){
  if(gaiter)for(let i=0;i<5;i++)ring(0x131416,LEATHER,[x,base+.012*i,z-.003*i],.052-.008*i,.010,PI/2,0,0,16,6)
  rod(0xb8bcbe,CHROME,[x,base,z],[x+.01,base+len,z+.05],.0065)
  ball(c,SATIN,[x+.011,base+len+.018,z+.054],.026,.03,.026)
}
function stalks(y,z,c=0x15171a){
  for(const k of sides){tube(c,SATIN,[[k*.03,y,z],[k*.10,y+.022,z+.004],[k*.165,y+.04,z+.012]],.0075,8,7);box(0xd9d9d2,SATIN,[k*.135,y+.034,z+.016],.018,.004,.006,.001,0,0,k*.25,0)}
  rod(0x17181a,PLASTIC,[0,y-.05,z-.16],[0,y-.005,z+.05],.044,.036,18)
}
// Two small hands of plastic flowers in a brass pot, and a seated golden figure.
function flowers(x,y,z){
  rod(0xb8862b,CHROME,[x,y,z],[x,y+.03,z],.016,.022,14)
  const c=[0xd01f4c,0xf4d8df,0xf3b01d,0xc82b6c,0xe9557c]
  for(let i=0;i<7;i++){
    const a=i*2.4,r=i?.032:0,p=[x+r*cos(a),y+.072+.014*(i%3),z+r*sin(a)]
    rod(0x2f6b2c,PETAL,[x,y+.025,z],p,.0016,.0016,4)
    for(let j=0;j<5;j++)ball(c[i%5],PETAL,[p[0]+.010*cos(j*1.257),p[1],p[2]+.010*sin(j*1.257)],.0085,.005,.0085,0,0,0,6)
    ball(0xf7c93a,PETAL,[p[0],p[1]+.004,p[2]],.004,.004,.004,0,0,0,5)
    ball(0x2e7431,PETAL,[x+.03*cos(a+1),y+.045,z+.03*sin(a+1)],.017,.004,.009,0,-a,.4,6)
  }
}
function figure(x,y,z,k=1){
  const g=0xd8a02c,at=(a,b,c)=>[x+a*k,y+b*k,z+c*k],b=(p,w,h,d)=>ball(g,CHROME,at(...p),w*k,h*k,d*k,0,0,0,12)
  rod(0x7d1522,ENAMEL,at(0,0,0),at(0,.010,0),.036*k,.036*k,20);rod(g,CHROME,at(0,.010,0),at(0,.017,0),.033*k,.029*k,20)
  b([0,.026,.004],.030,.010,.020);b([0,.045,-.002],.0155,.021,.011);b([0,.073,0],.0095,.0115,.0095);b([0,.086,0],.0045,.006,.0045)
  for(const s of sides){b([s*.017,.045,.004],.0055,.016,.006);b([s*.010,.031,.014],.012,.005,.005)}
  ring(g,CHROME,at(0,.066,-.008),.022*k,.0016*k,0,0,0,24,5)
}
function fringe(c,x0,x1,y,z,len,n,z1=z){
  for(let i=0;i<n;i++){const t=(i+.5)/n,x=mix(x0,x1,t),q=mix(z,z1,t);rod(c,CLOTH,[x,y,q],[x,y-len*(.9+.1*((i*5)%3)),q+.002],.0028,.0042,4)}
}

// ------------------------------------------------------------ steering wheels, round their own middle
function wheel({r=.186,t=.0135,c=0x141517,f=LEATHER,spokes=[PI*.02,PI*.98,PI*1.5],metal,pad=[.125,.095],flat=0,thin}){
  ring(c,f,[0,0,0],r,t,0,0,0,72,10)
  if(!thin)for(let i=0;i<14;i++){const a=PI*1.13+i*PI*.74/13;ball(c,f,[(r-t*.8)*cos(a),(r-t*.8)*sin(a),-.004],.008,.008,.008,0,0,0,5)}
  for(const a of spokes){
    const u=[cos(a),sin(a)]
    if(metal){for(const k of sides)rod(metal,CHROME,[.02*u[0]-k*.006*u[1],.02*u[1]+k*.006*u[0],-flat],[(r-.004)*u[0]-k*.006*u[1],(r-.004)*u[1]+k*.006*u[0],0],.004,.004,7)}
    else for(let i=0;i<5;i++){const d=mix(.03,r-.012,i/4);pillow(c,LEATHER,[d*u[0],d*u[1],-flat*(1-i/4)],.052,mix(.052,.026,i/4),.02,0,0,a,.6,10)}
  }
  if(thin){rod(0x1a1b1d,SATIN,[0,0,-flat-.02],[0,0,-flat+.018],.040,.034,22);ring(0xb8bcbe,CHROME,[0,0,-flat+.016],.030,.002,0,0,0,24,5);ball(0x2a2c30,ENAMEL,[0,0,-flat+.016],.026,.026,.008)}
  else{
    pillow(c,SATIN,[0,-.006,-flat+.006],pad[0],pad[1],.046,0,0,0,.55,20)
    // A plain ring stands where a maker's badge would be.
    ring(0xaeb3b6,CHROME,[0,-.004,-flat+.029],.014,.0018,0,0,0,24,5)
  }
}

// ------------------------------------------------------------ the five places
const dark=0x2a2c30
const MAKES={
  // Small old taxi: flat shelf, parcel tray, two round dials, meter, flowers, garland, covered seats.
  maya(){
    const o={s:.338,W:.64,Wr:.52,belt:-.235,roof:.235,hz:-.40,hy:.196,by:-.335,bz:-.86,bulge:.13,back:1.32,trim:0x24262a,lining:0xa8a59b,door:0x3a3c40,bonnet:[1.9,.10],B:.2,pillar:.029,mirror:0}
    shell(o);const x0=-o.s-.63,x1=-o.s+.63
    const prof=u=>soften([[-.332,-.875-.13*(1-u*u)],[-.302,-.79,.02],[-.298,-.708,.02],[-.330,-.690,.012],[-.392,-.694,.008],[-.398,-.80,.01],[-.474,-.80,.01],[-.478,-.694,.008],[-.520,-.690,.015],[-.545,-.74,.02],[-.62,-.98]],3)
    sheet(0x2b2d31,PLASTIC,span(-1,1,26).map(u=>prof(u).map(([y,z])=>[-o.s+u*.63,y,z])),{crease:.7})
    for(const x of [x0,x1])box(0x2b2d31,PLASTIC,[x,-.42,-.77],.02,.25,.17,.006)
    // Tray divider and the face in front of the driver.
    box(0x232529,PLASTIC,[-.215,-.436,-.735],.014,.09,.10,.004)
    box(0x26282c,PLASTIC,[0,-.440,-.715],.41,.082,.06,.008)
    // Instrument box.
    box(0x1b1c1f,PLASTIC,[0,-.352,-.735],.40,.160,.11,.012,-.16)
    box(0x202226,PLASTIC,[0,-.262,-.690],.415,.017,.13,.007,.10)
    for(const k of sides)box(0x202226,PLASTIC,[k*.2,-.342,-.680],.014,.16,.07,.005,-.16)
    const t=-.17
    dial('speed',[0,0,240,240],[.078,-.354,-.668],.060,t,0x55595c,SATIN);dial('rev',[240,0,240,240],[-.078,-.354,-.668],.060,t,0x55595c,SATIN)
    lamp(1,-.020,-.300,-.677,.017,t);lamp(2,.020,-.300,-.677,.017,t);lamp(3,0,-.324,-.673,.015,t);lamp(4,0,-.398,-.660,.015,t)
    // Radio, sliders, vents and switches.
    const X=-o.s
    box(0x131416,SATIN,[X,-.352,-.69],.185,.056,.03,.004);print([500,144,276,84],[X,-.352,-.6735],.17,.05,0,0,0,5)
    for(const k of sides)knob(X+k*.083,-.352,-.675,.0095)
    for(const k of sides)vent(X+k*.155,-.352,-.682,.085,.050,{n:4})
    vent(x0+.075,-.352,-.684,.10,.05);vent(x1-.055,-.352,-.684,.075,.05)
    box(0x1a1b1e,SATIN,[X,-.436,-.70],.20,.07,.03,.004)
    for(let i=0;i<3;i++){box(0x0a0a0b,PLASTIC,[X,-.418-i*.018,-.6845],.15,.004,.002,0,0,0,0,0);box(0xc8c9c4,SATIN,[X-.05+i*.045,-.418-i*.018,-.681],.012,.011,.01,.002,0,0,0,0)}
    // Velvet mat with a fringe, the meter, the figure and the flowers on it.
    sheet(0x7a1524,CLOTH,span(-.93,-.235,10).map(x=>{const u=(x+o.s)/.63;return [[-.322,-.86-.13*(1-u*u)],[-.2985,-.79],[-.2925,-.715],[-.301,-.700],[-.328,-.6845]].map(([y,z])=>[x,y+.002,z])}),{crease:.9})
    fringe(0xd9a441,-.93,-.60,-.323,-.683,.022,40);fringe(0xd9a441,-.52,-.235,-.323,-.683,.018,0)
    box(0x16181b,SATIN,[-.315,-.252,-.765],.128,.066,.085,.006,-.12,.30);print([500,232,252,120],[-.315+.043*sin(.3)+.001,-.248,-.765+.043*cos(.3)+.0025],.112,.053,-.12,.30,0,5)
    box(0xb8bcbe,CHROME,[-.315,-.290,-.765],.05,.014,.05,.003)
    figure(-.55,-.292,-.775,1.05);flowers(-.80,-.297,-.80)
    garland([[-.45,-.275,-.755],[-.50,-.285,-.735],[-.60,-.285,-.735],[-.65,-.275,-.765]],13,.0125)
    mirrorInside(-.36,.095,-.52,.30,.215,[.20,-.455])
    for(const x of [-.10,-.60])box(0x9b988e,LINING,[x,.200,-.30],.29,.018,.13,.008,-.16)
    seat(-2*o.s,.0,0x6d1626,CLOTH,{c2:0xb9a888,w:.45});seat(0,.0,0x6d1626,CLOTH,{c2:0xb9a888,w:.45});bench(o,1.0,0x6d1626,CLOTH)
    for(const k of sides){ // winder, pull and lock on each door
      const x=-o.s+k*(o.W-.035);rod(0xb4b8ba,CHROME,[x,-.50,-.42],[x-k*.035,-.50,-.42],.012);rod(0xb4b8ba,CHROME,[x-k*.032,-.50,-.42],[x-k*.036,-.45,-.36],.0055);ball(0x15171a,SATIN,[x-k*.05,-.447,-.357],.02,.011,.011)
      box(0x17191c,SATIN,[x-k*.02,-.43,-.18],.03,.03,.24,.012)
    }
    stalks(-.41,-.55);legs();pedals();gear(-o.s,-.36,.27)
    meta.wheel=[0,-.408,-.468,-.44,.180];meta.wipers=[[-.78,-.330,-.93,.42],[-.20,-.330,-.955,.42]]
    return {o,wheel:{r:.180,t:.0115,f:RUBBER,c:0x17181b,spokes:[PI*-.06,PI*1.06],pad:[.21,.062],flat:.01}}
  },
  // Today's hatchback and saloon: one sweeping dash, screen, silver lines, beige below.
  chital(){
    const o={s:.382,W:.69,Wr:.555,belt:-.215,roof:.245,hz:-.42,hy:.205,by:-.33,bz:-.84,bulge:.27,back:1.42,trim:0x4b4a48,lining:0xb9b3a6,door:0x202226,bonnet:[1.9,.13],B:.2,pillar:.036,mirror:1}
    shell(o);const X=-o.s
    // How far the face stands out: a wave over the passenger, a tower in the middle.
    const prof=(u,x)=>{
      const mid=Math.exp(-(((x-X)/.13)**4)),hump=Math.exp(-((x/.21)**4)),z=-.70+.018*mid-.035*step(.35,1,abs(u)),top=-.293+.012*hump-.018*u*u
      return soften([[-.33,-.85-.27*(1-u*u)],[top+.002,-.86,.05],[top,z-.05,.03],[top-.03,z,.03],[top-.085,z-.018,.02],[top-.105,z+.012,.012],[top-.16,z+.016,.015],[top-.185,z-.004,.02],[-.545,z+.0,.05],[-.60,z-.07,.05],[-.80,-1.05]],4)
    }
    const rows=span(-1,1,40).map(u=>prof(u,X+u*.675).map(([y,z])=>[X+u*.675,y,z])),cut=17
    sheet(dark,PLASTIC,rows.map(r=>r.slice(0,cut+1)),{crease:1});sheet(0x8f8371,PLASTIC,rows.map(r=>r.slice(cut)),{crease:1})
    // Silver line that runs through the vents.
    tube(0xb4b8bb,CHROME,rows.filter((_,i)=>i>1&&i<39&&(i<24||i>36)).slice(0,22).map(r=>[r[cut][0],r[cut][1]+.012,r[cut][2]+.002]),.0042,60,6)
    // Binnacle: hood and deep tubes for the dials.
    const t=-.24,arch=(r,z,y=-.352)=>span(-1,1,18).map(u=>{const a=u*PI*.5;return [sign(sin(a))*abs(sin(a))**.8*r[0],y+r[1]*max(0,cos(a))**.62,z]})
    sheet(0x17191c,PLASTIC,[arch([.178,.086],-.80,-.36),arch([.192,.092],-.72,-.358),arch([.196,.096],-.655,-.352),arch([.190,.088],-.640,-.350),arch([.180,.078],-.652,-.352),arch([.168,.070],-.70,-.358)],{crease:1.2})
    box(0x0c0d0f,SATIN,[0,-.372,-.712],.35,.165,.02,.004,t)
    dial('rev',[240,0,240,240],[-.083,-.368,-.692],.061,t);dial('speed',[0,0,240,240],[.083,-.368,-.692],.061,t)
    print([500,0,120,120],[0,-.361,-.694],.046,.06,t,0,0,5)
    lamp(1,-.030,-.314,-.708,.016,t);lamp(2,.030,-.314,-.708,.016,t);lamp(3,-.013,-.408,-.683,.014,t);lamp(4,.013,-.408,-.683,.014,t)
    // Screen, vents and climate knobs in the tower.
    const ry=.16
    box(0x0b0c0e,SATIN,[X,-.318,-.672],.222,.132,.016,.008,-.10,ry);print([500,144,276,156],[X+.0085*sin(ry),-.3172,-.672+.0088],.206,.116,-.10,ry,0,5)
    for(const k of sides)vent(X+k*.054,-.412,-.676,.092,.036,{rx:-.05,n:3,rim:0xa9adb0,rf:CHROME})
    box(0x16181b,SATIN,[X,-.474,-.682],.215,.066,.03,.01,.05)
    for(let i=-1;i<=1;i++)knob(X+i*.068,-.474,-.667,i?.0215:.017,0x1a1c1f,.05)
    print([500,304,276,44],[X,-.522,-.676],.17,.027,.08)
    roundVent(X-.585,-.352,-.715,.036,0xb4b8bb,0,.25);roundVent(X+.590,-.352,-.722,.032,0xb4b8bb,0,-.12)
    // Glove box line, its catch, console with lever and brake.
    box(0x6f6558,PLASTIC,[X-.36,-.548,-.687],.38,.003,.004,0,0,0,0,0);box(0xa9adb0,CHROME,[X-.36,-.495,-.687],.06,.012,.008,.003)
    pillow(0x1d1f22,PLASTIC,[X,-.74,-.30],.21,.24,.86,0,0,0,.25,20);box(0xa9adb0,CHROME,[X,-.632,-.46],.135,.012,.19,.02,.08);box(0x141518,SATIN,[X,-.627,-.46],.12,.012,.175,.02,.08)
    gear(X,-.45,.125,0x17181b,true,-.62);rod(0x17181b,LEATHER,[X+.075,-.60,.02],[X+.075,-.55,-.18],.016,.014)
    for(const z of [-.27,-.18])ring(0x0c0d0e,SATIN,[X-.03,-.618,z],.036,.006,PI/2,0,0,24,6)
    pillow(0x8f8371,LEATHER,[X,-.60,.12],.16,.08,.30)
    mirrorInside(X+.02,.105,-.56,.30,.24,[.215,-.49])
    for(const x of [-.06,-.70])box(0xb0aa9d,LINING,[x,.213,-.32],.33,.016,.15,.008,-.15)
    const c=0x9a8c77,d=0x2a2b2e
    seat(-2*o.s,.0,c,CLOTH,{c2:d,f2:CLOTH});seat(0,.0,c,CLOTH,{c2:d,f2:CLOTH});bench(o,1.08,c,CLOTH)
    for(const k of sides){
      const x=X+k*(o.W-.05);pillow(0x8f8371,LEATHER,[x-k*.012,-.41,-.12],.075,.05,.52,0,0,0,.35);tube(0xa9adb0,CHROME,[[x+k*.014,-.315,-.52],[x-k*.004,-.318,-.46],[x+k*.012,-.32,-.38]],.0085,8,7)
      box(0x111214,SATIN,[x-k*.014,-.386,-.26],.05,.012,.16,.004);for(let i=0;i<(k>0?4:1);i++)box(0x34373b,SATIN,[x-k*.014+(i%2?.011:-.011),-.378,-.295+(i>>1)*.04],.016,.007,.028,.002,0,0,0,0)
      ring(0x111214,CLOTH,[x+k*.012,-.60,-.5],.07,.006,0,PI/2,0,24,5)
    }
    stalks(-.405,-.555);legs(0x2b2f38);pedals()
    meta.wheel=[0,-.408,-.468,-.42,.183];meta.wipers=[[-.92,-.325,-1.02,.46],[-.22,-.325,-1.085,.46]]
    return {o,wheel:{metal:0,spokes:[PI*.03,PI*.97,PI*1.5]}}
  },
  // SUV and pickup: tall square dash, grab handles, a band of wood.
  sagar(){
    const o={s:.405,W:.72,Wr:.60,belt:-.27,roof:.27,hz:-.42,hy:.222,by:-.335,bz:-.88,bulge:.17,back:1.45,trim:0x2a2c30,lining:0x9c9a94,door:0x1f2124,bonnet:[2.15,.06],B:.2,pillar:.039,mirror:1,tall:.0}
    shell(o);const X=-o.s
    const prof=(u,x)=>{
      const mid=Math.exp(-(((x-X)/.155)**6)),z=-.695+.035*mid-.045*Math.exp(-((x/.2)**6)),top=-.288
      return soften([[-.335,-.89-.17*(1-u*u)],[top-.002,-.84,.03],[top,z-.05,.02],[top-.028,z-.004,.025],[top-.066,z,.006],[top-.070,z+.008,.004],[top-.125,z+.010,.004],[top-.129,z,.004],[-.53,z+.004,.02],[-.565,z-.03,.03],[-.80,-1.08]],3)
    }
    const rows=span(-1,1,40).map(u=>prof(u,X+u*.70).map(([y,z])=>[X+u*.70,y,z]))
    sheet(dark,PLASTIC,rows,{crease:.8})
    // Wood on the band, between two silver threads.
    for(const [a,b] of [[X-.69,X-.165],[.225,X+.69]]){
      const w=b-a
      box(0x6a3a1c,WOOD,[(a+b)/2,-.3855,-.684],w,.052,.012,.004);for(const k of sides)box(0xb4b8bb,CHROME,[(a+b)/2,-.3855+k*.0285,-.682],w,.0035,.014,.001,0,0,0,0)
    }
    const t=-.20
    box(0x16181b,PLASTIC,[0,-.268,-.725],.41,.026,.17,.012,.07);for(const k of sides)box(0x16181b,PLASTIC,[k*.197,-.342,-.70],.018,.16,.11,.008,-.12)
    box(0x0b0c0e,SATIN,[0,-.362,-.722],.385,.165,.02,.004,t)
    dial('speed',[0,0,240,240],[.090,-.364,-.704],.063,t);dial('rev',[240,0,240,240],[-.090,-.364,-.704],.063,t)
    dial('fuel',[620,0,120,120],[0,-.331,-.711],.024,t);dial('temp',[740,0,120,120],[0,-.389,-.699],.024,t)
    lamp(1,-.162,-.300,-.717,.016,t);lamp(2,.162,-.300,-.717,.016,t);lamp(3,-.164,-.396,-.697,.015,t);lamp(4,.164,-.396,-.697,.015,t)
    // Tower: vents, screen, climate.
    for(const k of sides)vent(X+k*.066,-.327,-.655,.118,.046,{n:4,rim:0xa9adb0,rf:CHROME})
    box(0x0b0c0e,SATIN,[X,-.408,-.656],.262,.108,.016,.006);print([500,144,276,156],[X,-.408,-.6470],.19,.100,0,0,0,5);for(const k of sides)for(let i=0;i<3;i++)box(0x2b2e32,SATIN,[X+k*.113,-.376-i*.032,-.6475],.020,.022,.006,.002,0,0,0,0)
    for(let i=-1;i<=1;i++)knob(X+i*.086,-.502,-.655,.0245,0x1a1c1f);print([500,304,276,44],[X,-.546,-.658],.18,.026,.2)
    vent(X-.63,-.327,-.69,.10,.05,{n:4,rim:0xa9adb0,rf:CHROME});vent(X+.645,-.327,-.69,.075,.05,{n:4,rim:0xa9adb0,rf:CHROME})
    // Handles: on the dash, and on both windscreen pillars.
    tube(0x141518,LEATHER,[[X-.58,-.318,-.682],[X-.55,-.312,-.635],[X-.40,-.310,-.625],[X-.25,-.312,-.635],[X-.22,-.318,-.682]],.0125,18,8)
    {const P=(t,d)=>[mix(X-.69,X-.57,t)+d,mix(-.335,.222,t),mix(-.88,-.42,t)+d*.4];tube(0x202225,LEATHER,[P(.28,.02),P(.33,.065),P(.52,.075),P(.70,.065),P(.75,.02)],.0105,14,8)}
    // Compass and slope meter on top.
    box(0x17191c,PLASTIC,[X,-.262,-.80],.15,.05,.08,.014);for(const k of sides)dial(null,[k<0?860:620,k<0?0:0,120,120],[X+k*.033,-.262,-.7585],.0195,0,0x9a9fa2)
    pillow(0x1b1d20,PLASTIC,[X,-.76,-.28],.25,.30,.88,0,0,0,.22,20);box(0x6a3a1c,WOOD,[X,-.612,-.44],.17,.012,.26,.016,.05)
    gear(X-.02,-.45,.155,0x17181b,true,-.61);gear(X+.052,-.36,.10,0x17181b,false,-.61);pillow(0x24262a,LEATHER,[X,-.585,.10],.19,.09,.34)
    mirrorInside(X+.02,.125,-.56,.30,.25,[.235,-.49]);for(const x of [-.06,-.74])box(0x8f8d87,LINING,[x,.232,-.33],.35,.016,.16,.008,-.12)
    seat(-2*o.s,.0,0x33302d,LEATHER,{c2:0x232427,f2:LEATHER,w:.52});seat(0,.0,0x33302d,LEATHER,{c2:0x232427,f2:LEATHER,w:.52});bench(o,1.1,0x33302d,LEATHER)
    for(const k of sides){
      const x=X+k*(o.W-.05);pillow(0x2a2c30,LEATHER,[x-k*.012,-.45,-.12],.08,.055,.54,0,0,0,.35);box(0x6a3a1c,WOOD,[x+k*.018,-.345,-.28],.012,.042,.46,.004);tube(0xa9adb0,CHROME,[[x+k*.008,-.385,-.54],[x-k*.012,-.387,-.48],[x+k*.006,-.389,-.40]],.009,8,7)
      box(0x111214,SATIN,[x-k*.014,-.422,-.26],.05,.012,.16,.004)
    }
    stalks(-.415,-.555);legs(0x3a3b36);pedals()
    meta.wheel=[0,-.418,-.470,-.42,.188];meta.wipers=[[-.92,-.330,-.985,.40],[-.22,-.330,-1.02,.40]]
    return {o,wheel:{r:.188,t:.0145,spokes:[PI*.04,PI*.96,PI*1.36,PI*1.64],pad:[.135,.105]}}
  },
  // Old jeep: painted sheet metal, an upright screen, gauges in the middle, levers from the floor.
  pahad(){
    const o={s:.42,W:.73,Wr:.67,Wb:.70,belt:-.27,roof:.31,hz:-.575,hy:.245,by:-.262,bz:-.775,bulge:.015,back:1.7,trim:0x2b2d2f,lining:0x8d8b80,door:0xffffff,doorFinish:BODY,bonnet:[2.35,.0],B:.22,pillar:.027,pillarColour:0x33352f,mirror:0,tall:.35}
    shell(o);const X=-o.s
    const prof=()=>soften([[-.262,-.775],[-.262,-.70,.02],[-.285,-.676,.02],[-.50,-.672,.012],[-.515,-.69,.01],[-.515,-.735],[-.75,-.98]],4)
    sheet(0xffffff,BODY,span(-1,1,30).map(u=>prof().map(([y,z])=>[X+u*.71,y,z])),{crease:.8})
    tube(0x17181a,RUBBER,[[X-.70,-.258,-.69],[X,-.257,-.688],[X+.70,-.258,-.69]],.012,20,7)
    // Screws round pressed panels.
    const screw=(x,y)=>{rod(0x9ea3a5,CHROME,[x,y,-.676],[x,y,-.669],.0052,.0044,8)}
    const plate=(x,y,w,h,c=0x17181a)=>{box(c,SATIN,[x,y,-.671],w,h,.008,.004);for(const a of sides)for(const b of sides)screw(x+a*(w/2-.012),y+b*(h/2-.012))}
    const t=0
    plate(0,-.372,.27,.152);dial('speed',[0,0,240,240],[0,-.366,-.6655],.062,t,0xa9adb0);
    plate(X,-.366,.40,.165)
    dial('rev',[240,0,240,240],[X+.110,-.362,-.6655],.050,t,0xa9adb0)
    dial('fuel',[620,0,120,120],[X-.004,-.334,-.6655],.030,t,0xa9adb0);dial('temp',[740,0,120,120],[X-.004,-.403,-.6655],.030,t,0xa9adb0)
    dial(null,[860,0,120,120],[X-.088,-.334,-.6655],.030,t,0xa9adb0);dial(null,[860,0,120,120],[X-.088,-.403,-.6655],.030,t,0xa9adb0)
    lamp(1,-.106,-.322,-.6660,.020,t);lamp(2,.106,-.322,-.6660,.020,t);lamp(3,-.106,-.366,-.6660,.018,t);lamp(4,.106,-.366,-.6660,.018,t)
    for(let i=0;i<5;i++){const x=X-.15+i*.068;rod(0xb4b8ba,CHROME,[x,-.478,-.676],[x,-.478,-.662],.0095,.008,10);rod(0xb4b8ba,CHROME,[x,-.478,-.665],[x,-.470+(i%2)*-.016,-.640],.003,.0045,7)}
    for(const x of [.09,-.09]){rod(0x111214,SATIN,[x,-.478,-.676],[x,-.478,-.650],.013,.012,12)}
    // Glove box, handle bar in front of the passenger, a hung cloth bag.
    plate(X-.44,-.37,.36,.19,0x23251f);box(0xb4b8ba,CHROME,[X-.44,-.30,-.665],.05,.014,.012,.004)
    tube(0x9ea3a5,CHROME,[[X-.62,-.288,-.675],[X-.62,-.284,-.625],[X-.56,-.283,-.618],[X-.32,-.283,-.618],[X-.26,-.284,-.625],[X-.26,-.288,-.675]],.0095,22,8)
    // Windscreen frame: a flat pane in a painted frame, catches at the top.
    box(0x3a3c36,ENAMEL,[X,-.232,-.752],1.38,.035,.022,.006,-.3)
    figure(X+.02,-.250,-.722,.8);garland([[X-.09,-.243,-.70],[X-.03,-.247,-.682],[X+.05,-.247,-.682],[X+.11,-.243,-.70]],11,.0105)
    mirrorInside(X+.02,.12,-.62,.30,.22,[.235,-.585])
    gear(X+.05,-.42,.42,0x15171a,true,-.90);gear(X-.05,-.36,.30,0x8f1a1a,true,-.90);rod(0x9ea3a5,CHROME,[X+.10,-.85,-.05],[X+.10,-.60,-.24],.008);rod(0x15171a,RUBBER,[X+.10,-.615,-.23],[X+.10,-.58,-.255],.013)
    pillow(0xffffff,BODY,[X,-.99,-.42],.42,.26,1.0,0,0,0,.35,16)
    seat(-2*o.s,.0,0x2b2a27,LEATHER,{rest:false,h:.46});seat(0,.0,0x2b2a27,LEATHER,{rest:false,h:.46});bench(o,1.15,0x2b2a27,LEATHER)
    for(const k of sides){const x=X+k*(o.W-.035);rod(0xb4b8ba,CHROME,[x,-.56,-.42],[x-k*.035,-.56,-.42],.012);rod(0xb4b8ba,CHROME,[x-k*.032,-.56,-.42],[x-k*.036,-.50,-.37],.0055);ball(0x15171a,SATIN,[x-k*.05,-.497,-.367],.02,.011,.011);tube(0x15171a,LEATHER,[[x-.0,-.40,-.42],[x-k*.03,-.41,-.36],[x-k*.03,-.41,-.22],[x,-.40,-.16]],.010,12,7)}
    rod(0x2a2c2f,ENAMEL,[0,-.60,-.80],[0,-.425,-.52],.018,.018,12);tube(0x15171a,SATIN,[[-.01,-.45,-.54],[-.10,-.44,-.53],[-.16,-.425,-.52]],.006,8,6);ball(0x15171a,SATIN,[-.165,-.423,-.518],.012,.012,.012)
    legs(0x5b5544);pedals()
    meta.wheel=[0,-.415,-.462,-.50,.205];meta.wipers=[[-.86,-.245,-.785,.20],[-.20,-.245,-.785,.20]];meta.upright=1
    return {o,wheel:{r:.205,t:.0092,c:0x141517,f:RUBBER,spokes:[PI*.0,PI,PI*1.5],metal:0xb4b8ba,thin:true,flat:.03}}
  },
  // Microbus, van, ambulance: high seat, broad flat dash, big flat wheel, long lever.
  yatri(){
    const o={s:.405,W:.74,Wr:.64,belt:-.33,roof:.40,hz:-.46,hy:.262,by:-.420,bz:-.90,bulge:.22,back:2.2,trim:0x3a3c40,lining:0xb3b1a9,door:0x44474b,B:.24,pillar:.034,mirror:0,tall:.8,bonnet:[1.75,.20]}
    shell(o);const X=-o.s
    const prof=(u,x)=>{const hump=Math.exp(-((x/.24)**6));return soften([[-.42,-.91-.22*(1-u*u)],[-.405,-.84,.03],[-.398+.050*hump,-.735,.03],[-.425+.045*hump,-.705,.02],[-.480,-.692,.01],[-.484,-.76,.008],[-.545,-.76,.008],[-.549,-.690,.01],[-.63,-.70,.03],[-.86,-.98]],3)}
    sheet(0x3b3e42,PLASTIC,span(-1,1,36).map(u=>prof(u,X+u*.72).map(([y,z])=>[X+u*.72,y,z])),{crease:.8})
    const t=-.42
    box(0x1a1c1f,PLASTIC,[0,-.405,-.728],.40,.13,.05,.012,t);box(0x232529,PLASTIC,[0,-.326,-.735],.415,.018,.12,.008,.14);for(const k of sides)box(0x232529,PLASTIC,[k*.2,-.385,-.70],.014,.13,.07,.006,t)
    dial('speed',[0,0,240,240],[.074,-.402,-.696],.058,t,0x55595c,SATIN);dial('rev',[240,0,240,240],[-.074,-.402,-.696],.058,t,0x55595c,SATIN)
    dial('fuel',[620,0,120,120],[-.160,-.408,-.693],.023,t,0x55595c,SATIN);dial('temp',[740,0,120,120],[.160,-.408,-.693],.023,t,0x55595c,SATIN)
    lamp(1,-.162,-.362,-.7125,.017,t);lamp(2,.162,-.362,-.7125,.017,t);lamp(3,0,-.362,-.7125,.015,t);lamp(4,0,-.425,-.685,.015,t)
    box(0x131416,SATIN,[X-.0,-.452,-.70],.185,.05,.03,.004);print([500,144,276,84],[X,-.452,-.6838],.17,.044,0,0,0,5)
    for(const k of sides)vent(X+k*.155,-.452,-.694,.09,.045);vent(X-.62,-.452,-.694,.12,.045)
    for(let i=0;i<5;i++)box(i%2?0x8a1c1c:0x15171a,SATIN,[X-.06+i*.03,-.585,-.690],.02,.03,.014,.003,0,0,0,0)
    // Engine cover between the seats, lever out of the floor.
    pillow(0x33363a,PLASTIC,[X,-.86,.0],.36,.36,.85,0,0,0,.28,18);sheet(0x7a1524,CLOTH,span(-.17,.17,6).map(u=>span(-.36,.36,8).map(z=>[X+u,-.676-.6*u*u-.12*z*z,z])))
    gear(X+.09,-.60,.44,0x15171a,true,-.98);rod(0x17181b,LEATHER,[.30,-.70,.0],[.30,-.62,-.20],.015,.013)
    box(0xe8e4d8,PLASTIC,[X-.40,-.395,-.80],.21,.003,.15,0,.06,.2);box(0xd6d8da,PLASTIC,[X-.36,-.391,-.79],.21,.003,.15,0,.06,-.15);box(0x1c4a7a,PLASTIC,[X-.52,-.392,-.82],.10,.012,.15,.002,.06,.1)
    mirrorInside(X+.02,.10,-.60,.30,.27,[.27,-.53])
    for(const x of [-.06,-.74])box(0xa3a199,LINING,[x,.305,-.36],.36,.018,.17,.008,-.05)
    seat(0,.0,0x7b2a22,LEATHER,{c2:0x26282c,f2:LEATHER,h:.66});seat(-2*o.s,.0,0x7b2a22,LEATHER,{c2:0x26282c,f2:LEATHER,h:.66});bench(o,1.0,0x7b2a22,LEATHER);bench(o,1.75,0x7b2a22,LEATHER)
    for(const k of sides){const x=X+k*(o.W-.035);rod(0xb4b8ba,CHROME,[x,-.60,-.42],[x-k*.035,-.60,-.42],.012);rod(0xb4b8ba,CHROME,[x-k*.032,-.60,-.42],[x-k*.036,-.54,-.37],.0055);ball(0x15171a,SATIN,[x-k*.05,-.537,-.367],.02,.011,.011);box(0x17191c,SATIN,[x-k*.02,-.50,-.18],.03,.03,.26,.012)}
    rod(0x232529,SATIN,[0,-.72,-.78],[0,-.49,-.52],.038,.034,16);for(const k of sides)tube(0x15171a,SATIN,[[k*.02,-.49,-.55],[k*.11,-.468,-.555],[k*.17,-.455,-.55]],.0075,8,7)
    legs(0x2c3038);pedals()
    meta.wheel=[0,-.462,-.455,-.86,.218];meta.wipers=[[-.92,-.412,-1.06,.42],[-.20,-.412,-1.09,.42]]
    return {o,wheel:{r:.218,t:.0125,c:0x191a1d,f:RUBBER,spokes:[PI*-.05,PI*1.05],pad:[.15,.10],flat:.035}}
  }
}
// Things on a string swing with the car, seen from their hook.
const HANGS={
  maya(){garland(Array.from({length:9},(_,i)=>{const a=i*PI/8;return [.058*cos(a),-.02-.105*sin(a),0]}),17,.0115);for(let j=-2;j<=2;j++)rod(j%2?0xb81826:0xffb42e,CLOTH,[0,-.128,0],[.005*j,-.178,0],.0022,.0036,5);return [-.36,.085,-.505]},
  chital(){rod(0x7a5a30,CLOTH,[0,0,0],[0,-.06,0],.001,.001,4);for(let i=0;i<14;i++){const a=i*PI/7;ball(0x5a2f18,LEATHER,[.022*sin(a),-.085+.028*cos(a),0],.0048,.0048,.0048,0,0,0,6)}rod(0xb81826,CLOTH,[0,-.113,0],[0,-.145,0],.003,.006,8);return [-.362,.09,-.548]},
  sagar(){rod(0x2b2b2b,CLOTH,[0,0,0],[0,-.055,0],.001,.001,4);box(0xd8a02c,CHROME,[0,-.075,0],.026,.036,.003,.001);box(0x8a1522,ENAMEL,[0,-.075,.0018],.018,.026,.002,.0005);return [-.385,.11,-.548]},
  pahad(){garland([[0,0,0],[.004,-.05,0],[-.003,-.11,0]],7,.0115);for(let j=-2;j<=2;j++)rod(0xb81826,CLOTH,[0,-.115,0],[.005*j,-.155,0],.0022,.0034,5);return [-.40,.11,-.605]},
  yatri(){garland(Array.from({length:9},(_,i)=>{const a=i*PI/8;return [.07*cos(a),-.02-.10*sin(a),0]}),17,.013);for(let j=-2;j<=2;j++)rod(j%2?0xb81826:0xffb42e,CLOTH,[0,-.125,0],[.006*j,-.185,0],.0024,.004,5);return [-.385,.09,-.585]}
}
// Additions for one use of the van.
const EXTRAS={
  // Pelmet with tassels over the glass, curtain at the side, route board from behind, stickers.
  'yatri-micro'(){
    const X=-.405,top=u=>[X+u*.60,.238+.02*(1-u*u),-.492-.05*(1-u*u)]
    const rows=span(-1,1,64).map((u,i)=>{const [x,y,z]=top(u),w=(i%2?.006:-.004);return [[0,0],[-.018,.3],[-.045,1]].map(([d,k])=>[x,y+d,z+.012+w*k])})
    sheet(0x8c1230,CLOTH,rows,{crease:0,flip:false});sheet(0x8c1230,CLOTH,rows,{crease:0,flip:true})
    for(let i=0;i<34;i++){const [x,y,z]=top(-1+2*(i+.5)/34);ball(i%2?0xf0b429:0x1f7a5a,CLOTH,[x,y-.052,z+.013],.006,.006,.006,0,0,0,6);rod(i%2?0xf0b429:0x1f7a5a,CLOTH,[x,y-.055,z+.013],[x,y-.080,z+.014],.003,.0055,5)}
    for(const z of [.0,.62]){const r=span(0,1,16).map((t,i)=>[[.262,0],[-.02,.5],[-.30,1]].map(([y,k])=>[X+.655+.09*k*.7+(i%2?.010:-.008),y,z+.02+t*.17]));sheet(0x8c1230,CLOTH,r,{crease:0,flip:false});sheet(0x8c1230,CLOTH,r,{crease:0,flip:true})}
    box(0xc9c2ae,PLASTIC,[X-.33,-.352,-.965],.40,.118,.006,.001,-.30,.10);print([0,384,408,124],[X-.33+.0004,-.3512,-.9612],.392,.110,-.30,.10)
    figure(X-.06,-.399,-.80,1.1);flowers(X+.10,-.400,-.80)
    garland([[X-.17,-.385,-.785],[X-.10,-.39,-.755],[X-.02,-.39,-.755],[X+.05,-.385,-.785]],13,.0125)
  },
  // Siren box, handset on its coil, map light, gloves.
  'yatri-ambulance'(){
    const X=-.405
    box(0x15171a,SATIN,[X,-.365,-.775],.20,.062,.10,.006,-.10);print([0,250,240,72],[X,-.3645,-.7235],.186,.054,-.10,0,0,5)
    box(0x17191c,SATIN,[X+.165,-.42,-.672],.052,.085,.034,.010,.1);tube(0x101113,RUBBER,span(0,1,44).map(t=>[X+.165-.12*t+.006*cos(t*70),-.46-.09*sin(t*PI)+.006*sin(t*70),-.672+.006*cos(t*70)]),.0028,90,4)
    box(0xe9ecee,PLASTIC,[X-.40,-.375,-.80],.20,.055,.11,.010,.05,.1);box(0x1c62a8,PLASTIC,[X-.40,-.347,-.80],.09,.003,.025,.001,.05,.1);box(0x1c62a8,PLASTIC,[X-.40,-.3465,-.80],.025,.003,.09,.001,.05,.1)
  }
}

// ------------------------------------------------------------ daylight
function bvh(list){
  const tris=[];for(const s of list)for(let i=0;i<s.p.length;i+=9)tris.push([...s.p.slice(i,i+9),s.c==null?.4:lum(s.c),s.f])
  const mid=tris.map(t=>[0,1,2].map(k=>(t[k]+t[k+3]+t[k+6])/3)),ids=tris.map((_,i)=>i),nodes=[]
  function split(a,b){
    const n={lo:[9,9,9],hi:[-9,-9,-9],a,b},at=nodes.push(n)-1
    for(let i=a;i<b;i++)for(let k=0;k<3;k++)for(let j=0;j<3;j++){const v=tris[ids[i]][k+3*j];n.lo[k]=min(n.lo[k],v);n.hi[k]=max(n.hi[k],v)}
    if(b-a>6){
      const k=[0,1,2].sort((p,q)=>(n.hi[q]-n.lo[q])-(n.hi[p]-n.lo[p]))[0],part=ids.slice(a,b).sort((p,q)=>mid[p][k]-mid[q][k]);for(let i=a;i<b;i++)ids[i]=part[i-a]
      n.l=split(a,(a+b)>>1);n.r=split((a+b)>>1,b)
    }
    return at
  }
  split(0,tris.length)
  return (o,d)=>{ // nearest hit: [distance, brightness] or null
    let best=1e9,hit=null;const inv=d.map(v=>1/(v||1e-9)),stack=[0]
    while(stack.length){
      const n=nodes[stack.pop()];let t0=0,t1=best
      for(let k=0;k<3;k++){const a=(n.lo[k]-o[k])*inv[k],b=(n.hi[k]-o[k])*inv[k];t0=max(t0,min(a,b));t1=min(t1,max(a,b))}
      if(t0>t1)continue
      if(n.l){stack.push(n.l,n.r);continue}
      for(let i=n.a;i<n.b;i++){
        const t=tris[ids[i]],e=[t[3]-t[0],t[4]-t[1],t[5]-t[2]],f=[t[6]-t[0],t[7]-t[1],t[8]-t[2]]
        const p=[d[1]*f[2]-d[2]*f[1],d[2]*f[0]-d[0]*f[2],d[0]*f[1]-d[1]*f[0]],q=e[0]*p[0]+e[1]*p[1]+e[2]*p[2]
        if(abs(q)<1e-12)continue
        const s=[o[0]-t[0],o[1]-t[1],o[2]-t[2]],u=(s[0]*p[0]+s[1]*p[1]+s[2]*p[2])/q
        if(u<0||u>1)continue
        const r=[s[1]*e[2]-s[2]*e[1],s[2]*e[0]-s[0]*e[2],s[0]*e[1]-s[1]*e[0]],v=(d[0]*r[0]+d[1]*r[1]+d[2]*r[2])/q
        if(v<0||u+v>1)continue
        const w=(f[0]*r[0]+f[1]*r[1]+f[2]*r[2])/q
        if(w>1e-4&&w<best){best=w;hit=t[9]}
      }
    }
    return hit==null?null:[best,hit]
  }
}
const tint=c=>new T.Color(c),lum=c=>{const t=tint(c);return .3*t.r+.6*t.g+.1*t.b}
const N=72,dirs=Array.from({length:N},(_,i)=>{const r=sqrt((i+.5)/N),a=i*2.39996;return [r*cos(a),r*sin(a),sqrt(1-r*r)]})
function daylight(p,n,trace,spin){
  const up=abs(n[1])<.9?[0,1,0]:[1,0,0],a=V(up).cross(V(n)).normalize(),b=V(n).cross(a),o=p.map((v,k)=>v+n[k]*.0015)
  let sum=0
  for(const [u0,v0,w] of dirs){
    const u=u0*cos(spin)-v0*sin(spin),v=u0*sin(spin)+v0*cos(spin),d=[0,1,2].map(k=>a.getComponent(k)*u+b.getComponent(k)*v+n[k]*w),h=trace(o,d)
    // Sky above, street and house fronts level with the car, the road below.
    if(!h)sum+=d[1]>.1?1:d[1]>-.15?.62:.34
    else sum+=min(1,h[0]/.35)*(.10+.32*h[1])
  }
  return sum/N
}
const info=[],chunks=[]
function save(name,extra,trace,near=false){
  const gain=1
  // Same place, same normal, same stuff: one corner.
  // Nearest part first for eyes at the origin: what lies behind it is then never shaded.
  if(near){
    const far=new Map(soup.map(q=>{let d=0;for(let i=0;i<q.p.length;i+=3)d+=hypot(q.p[i],q.p[i+1],q.p[i+2]);return [q,3*d/q.p.length]}))
    soup.sort((a,b)=>far.get(a)-far.get(b))
  }
  const map=new Map(),index=[],pos=[],norm=[],rgb=[],fin=[],light=new Map(),q=5
  for(const s of soup){
    const flat=s.c==null?null:tint(s.c)
    for(let i=0;i<s.p.length/3;i++){
      // The eyes never leave their place in here: what faces away from them is left out.
      if(near&&i%3===0){
        const [a,b,c]=[0,3,6].map(k=>V(s.p.slice(3*i+k,3*i+k+3))),n=b.clone().sub(a).cross(c.sub(a))
        if(n.dot(a)>.05*n.length()*a.length()){i+=2;continue}
      }
      const p=[0,1,2].map(k=>s.p[3*i+k]),n0=[0,1,2].map(k=>s.n[3*i+k]),len=hypot(...n0)||1,n=n0.map(v=>v/len)
      const P=p.map(v=>s.uv?Math.round(v*1e4):Math.round(v*1e4/q)*q),M=n.map(v=>Math.max(-127,min(127,Math.round(v*31)*4)))
      const col=s.cs?tint(s.cs[i]):flat
      const key=[...P,...M,s.cs?.[i]??s.c??s.uv[i].join(),s.f].join()
      let at=map.get(key)
      if(at===undefined){
        at=fin.length;map.set(key,at);pos.push(...P);norm.push(...M);fin.push(s.f)
        if(s.uv)rgb.push(...s.uv[i].map(v=>Math.round(v*255)))
        else{
          const l=trace?.16+1.15*daylight(p,n,trace,((P[0]*7+P[1]*13+P[2]*29)%97)*.065):.62
          rgb.push(...[col.r,col.g,col.b].map(v=>Math.round(255*sqrt(min(1,v*min(1,l*gain))))))
        }
      }
      index.push(at)
    }
  }
  // No triangles without area after rounding.
  const tidy=[];for(let i=0;i<index.length;i+=3){const [a,b,c]=index.slice(i,i+3);if(a!==b&&b!==c&&a!==c)tidy.push(a,b,c)}
  if(fin.length>65535)throw Error('Too many corners in '+name)
  info.push([name,tidy.length,fin.length,extra])
  for(const a of [new Uint16Array(tidy),new Int16Array(pos),new Int8Array(norm),new Uint8Array(rgb),new Uint8Array(fin)])chunks.push(Buffer.from(a.buffer))
  if(fin.length%2)chunks.push(Buffer.alloc(1))
  console.log(name.padEnd(16),fin.length,'corners',tidy.length/3,'triangles')
}
const only=process.argv[2]
if(!only){
  // Every place in a process of its own, three at a time.
  const jobs=[...Object.keys(MAKES),'hands'],{spawn}=await import('node:child_process')
  const left=jobs.slice()
  await Promise.all([1,2,3].map(async()=>{for(let j;j=left.shift();)await new Promise((ok,no)=>spawn(process.execPath,[process.argv[1],j],{stdio:'inherit'}).on('exit',c=>c?no(Error(j+' failed')):ok()))}))
  for(const j of jobs){info.push(...JSON.parse(readFileSync('checks/cabins/'+j+'.json')));chunks.push(readFileSync('checks/cabins/'+j+'.part'))}
  rmSync('checks/cabins',{recursive:true})
}
for(const name in MAKES)if(only===name){
  meta={dials:[]};const body=fresh(),{o,wheel:w}=MAKES[name]()
  const extras=Object.keys(EXTRAS).filter(k=>k.startsWith(name+'-')).map(k=>{fresh();EXTRAS[k]();return [k,soup]})
  const trace=bvh(body)
  // Openings for the sun: middle, half width at belt and roof, belt, roof, header and foot of the glass.
  meta.sun=[-o.s,o.W,o.Wr,o.belt,o.roof-.06,o.hz,o.hy,o.by,o.bz,o.bulge,o.B??.16,o.back-.2]
  fresh();meta.hang=HANGS[name]();const hang=soup
  soup=body;save(name,meta,trace,true)
  const all=bvh(body.filter(s=>s.f!==SKIN));for(const [k,list] of extras){soup=list;save(k,0,bvh([...body,...list]),true)}
  // The wheel turns: lit as it stands straight.
  fresh();wheel(w);const list=soup,[x,y,z,tilt]=meta.wheel,m=new T.Matrix4().makeRotationX(tilt).setPosition(x,y,z),im=m.clone().invert()
  const lit=(o,d)=>all(V(o).applyMatrix4(m).toArray(),V(d).transformDirection(m).toArray())
  save(name+'-wheel',0,(o,d)=>{return lit(o,d)});soup=hang;save(name+'-hang',0,null)
}
// ------------------------------------------------------------ hands
// The player's own hands (assets/runtime/heroHD.glb) closed round a wheel. Origin: where the
// fist holds the rim; axes: x right, y up, z out of the wheel towards the driver.
if(only==='hands'){
  const {NodeIO}=await import('@gltf-transform/core'),{ALL_EXTENSIONS}=await import('@gltf-transform/extensions'),{MeshoptDecoder}=await import('meshoptimizer'),{default:sharp}=await import('sharp')
  await MeshoptDecoder.ready
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
  const doc=await io.read('assets/runtime/heroHD.glb'),plain=await io.read('assets/runtime/hero.glb')
  const cloth=plain.getRoot().listMaterials().find(m=>m.getName()==='m024_body').getBaseColorTexture().getImage()
  const {data:dots,info:{width,height}}=await sharp(cloth).removeAlpha().raw().toBuffer({resolveWithObject:true})
  const node=doc.getRoot().listNodes().find(n=>n.getMesh()&&n.getMesh().listPrimitives()[0].getMaterial().getName()==='m024_body')
  const prim=node.getMesh().listPrimitives()[0],skin=node.getSkin(),joints=skin.listJoints(),ibm=skin.getInverseBindMatrices(),name=j=>j.getName().replace(/^Bip01 /,'')
  const at=k=>prim.getAttribute(k),idx=prim.getIndices().getArray(),count=at('POSITION').getCount()
  for(const side of ['L','R']){
    const k=side==='R'?1:-1,q=new T.Quaternion(),X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1)
    const root=doc.getRoot().listNodes().find(n=>n.getName()==='Bip01 '+side+' Forearm'),mats=new Map(),rest=new Map()
    const world=(n,parent,posed)=>{
      const nm=name(n),m=new T.Matrix4().compose(new T.Vector3(...n.getTranslation()),new T.Quaternion(...n.getRotation()),new T.Vector3(...n.getScale()))
      if(posed&&/Finger/.test(nm)){
        const r=new T.Quaternion(...n.getRotation())
        if(/Finger0$/.test(nm))r.copy(q.setFromAxisAngle(Y,(k<0?1:-1)*.72))
        else if(/Finger0/.test(nm))r.multiply(q.setFromAxisAngle(Z,.25))
        else r.copy(q.setFromAxisAngle(Z,CURL*(/\d\d$/.test(nm)?1.08:.86)))
        m.compose(new T.Vector3(...n.getTranslation()),r,new T.Vector3(...n.getScale()))
      }
      m.premultiply(parent);(posed?mats:rest).set(nm,m);for(const c of n.listChildren())world(c,m,posed)
    }
    const CURL=1.18
    world(root,new T.Matrix4(),true)
    const pos=n=>new T.Vector3().setFromMatrixPosition(mats.get(side+' '+n)),wrist=pos('Hand')
    // The hand's own frame: along the fingers, across the knuckles to the index finger, out of the palm.
    const middle=pos('Finger2').add(pos('Finger3')).multiplyScalar(.5),K=pos('Finger1').sub(pos('Finger4')).normalize(),F=middle.clone().sub(wrist).normalize()
    K.addScaledVector(F,-K.dot(F)).normalize();const P=new T.Vector3().crossVectors(F,K).normalize()
    if(P.dot(pos('Finger22').sub(middle))<0)P.negate()
    // Where that frame lies on the rim at two o'clock (or ten).
    const th=.42,er=new T.Vector3(k*cos(th),sin(th),0),et=new T.Vector3(-k*sin(th),cos(th),0),phi=.72
    const f=new T.Vector3(0,0,-cos(phi)).addScaledVector(er,sin(phi)),p=er.clone().multiplyScalar(-cos(phi)).add(new T.Vector3(0,0,-sin(phi)))
    const from=new T.Matrix4().makeBasis(F,K,P),to=new T.Matrix4().makeBasis(f,et,p),turn=to.multiply(from.invert())
    const hold=middle.clone().addScaledVector(P,.0335).addScaledVector(F,.012),move=new T.Matrix4().makeTranslation(-hold.x,-hold.y,-hold.z).premultiply(turn)
    // The forearm runs to an elbow beside the ribs.
    const w=wrist.clone().applyMatrix4(move),elbow=new T.Vector3(k*.17,-.20,.27).sub(w).normalize(),dir=new T.Vector3().setFromMatrixPosition(mats.get(side+' Forearm')).applyMatrix4(move).sub(w).normalize()
    const bend=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(dir,elbow)),arm=new T.Matrix4().makeTranslation(w.x,w.y,w.z).multiply(bend).multiply(new T.Matrix4().makeTranslation(-w.x,-w.y,-w.z)).multiply(move)
    const joint=joints.map((j,i)=>{const n=name(j);if(!mats.has(n))return null;return new T.Matrix4().multiplyMatrices(mats.get(n),new T.Matrix4().fromArray(ibm.getElement(i,[]))).premultiply(/Forearm/.test(n)?arm:move)})
    const P0=new Array(count),cl=[],N0=[],C0=[],own=[]
    for(let i=0;i<count;i++){
      const p=new T.Vector3(...at('POSITION').getElement(i,[])),n=new T.Vector3(...at('NORMAL').getElement(i,[])),js=at('JOINTS_0').getElement(i,[]),ws=at('WEIGHTS_0').getElement(i,[]),sp=new T.Vector3(),sn=new T.Vector3()
      let sum=0;js.forEach((j,c)=>{const m=joint[j];if(!m||!ws[c])return;sum+=ws[c];sp.addScaledVector(p.clone().applyMatrix4(m),ws[c]);sn.addScaledVector(n.clone().transformDirection(m),ws[c])})
      own[i]=sum>.55;P0[i]=sp.multiplyScalar(1/(sum||1)).toArray();N0[i]=sn.normalize().toArray()
      const [u,v]=at('TEXCOORD_0').getElement(i,[]),x=min(width-1,max(0,u*width|0)),y=min(height-1,max(0,v*height|0)),o=3*(y*width+x);
      // One colour for the sleeve, the pattern of the shirt is too coarse for its few corners.
      const [R,G,B]=dots.subarray(o,o+3),bare=js.some((j,c)=>ws[c]>.3&&/Hand|Finger/.test(name(joints[j])))
      C0[i]=bare?(R*.80|0)<<16|(G*.67|0)<<8|(B*.58|0):0x7d1f22;cl[i]=bare?SKIN:CLOTH
    }
    fresh();const lists=new Map()
    for(let i=0;i<idx.length;i+=3){
      const t=[idx[i],idx[i+1],idx[i+2]];if(!t.every(j=>own[j]))continue
      soup.push({p:t.flatMap(j=>P0[j]),n:t.flatMap(j=>N0[j]),cs:t.map(j=>C0[j]),f:cl[t[0]]===cl[t[1]]?cl[t[0]]:cl[t[2]]})
    }
    // From the elbow the sleeve goes on up to the shoulder, for whoever looks down at himself.
    const E=new T.Vector3().setFromMatrixPosition(mats.get(side+' Forearm')).applyMatrix4(arm),on=t=>E.clone().lerp(w,t).toArray()
    const along=w.clone().sub(E),L=along.lengthSq(),far=t=>[0,1,2].some(i=>V([...t.p].slice(3*i,3*i+3)).sub(E).dot(along)/L<.16)
    soup=soup.filter(t=>!far(t))
    tube(0x7d1f22,CLOTH,[on(.42),on(.2),on(.04),[E.x-k*.004,E.y+.012,E.z+.06],[E.x-k*.03,E.y+.06,E.z+.20],[E.x-k*.06,E.y+.13,E.z+.36]],.053,14,14)
    console.log('elbow',E.toArray().map(v=>+v.toFixed(3)))
    console.log(side,'wrist',w.toArray().map(v=>+v.toFixed(3)),'size',soup.length)
    const trace=bvh(soup.map(s=>({...s,c:0x888888})));save('hand-'+side,0,trace)
  }
}
if(only){
  mkdirSync('checks/cabins',{recursive:true});writeFileSync('checks/cabins/'+only+'.json',JSON.stringify(info));writeFileSync('checks/cabins/'+only+'.part',Buffer.concat(chunks));process.exit()
}
const head=Buffer.from(JSON.stringify(info,(k,v)=>typeof v==='number'?+v.toFixed(4):v)),len=Buffer.alloc(4);len.writeUInt32LE(head.length)
const out=Buffer.concat([len,head,Buffer.alloc(head.length%2),...chunks])
writeFileSync('assets/runtime/cars-cabins.bin',out)
const {squeezeCabins}=await import('./squeeze.mjs'),{gzipSync}=await import('node:zlib')
console.log('bytes',out.length,'packed',gzipSync(squeezeCabins(out),{level:9}).length)
