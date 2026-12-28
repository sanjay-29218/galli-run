// Jang Hiranya Hem Narayan, the white temple in the Kal Mochan ghat court.
// The actual worship area is 179199446. House 300635905 is the mandir.
// The four sattal outlines enclose it. +z in this frame looks west, towards the Garuda.
import {precinct} from './golden-temple.js'
import {statue,withStatues} from '../statues.js'
import {terraces,greatBell} from './tripureshwar.js'
const pi=Math.PI,site=precinct(682.29,1625.045,pi/2+.047)
const {p,frame,block,solids,floor}=site
const ivory=0xf2eadc,lime=0xeee6d8,shadow=0xb3ab9b,stone=0xa19a8b,bronze=0x906b41,gold=0xd8ab57,iron=0x625449
terraces(site,19.92,19.4,3,0,53,stone)
block(0,0,13.72,13.1)
block(-4.05,8.02,2.48,.5)
block(0,14.3,1.72,1.72)
const shrines=[[-13,-13],[-13,13],[13,12],[13,-11],[-18,-3]]
for(const q of shrines)block(...q,3.38,3.38)

// Inner eaves of the five ranges, clockwise from the north. The two west
// runs share a bent footprint. Keep the road-facing opening unbuilt.
const wings=[
  [[657.72,1608.26],[693.01,1587.85],[690.67,1583.86],[655.39,1604.26]],
  [[717.7,1617.99],[694.3,1656.88],[698.96,1657.26],[721.31,1620.14]],
  [[699.19,1657.28],[664.24,1654.43],[663.59,1662.32],[694.28,1664.82]],
  [[668.4,1654.77],[657.43,1642.76],[649.76,1644.76],[663.59,1662.32]],
  [[657.43,1642.76],[657.72,1608.26],[655.39,1604.26],[650.01,1606.91],[649.76,1644.76]]
]
solids.push(...wings,[[673.73,1647.26],[683.64,1647.83],[683.33,1653.19],[673.42,1652.62]])
function gallery(b,ring,d,floors){
  const [a,q]=ring,dx=q[0]-a[0],dz=q[1]-a[1],len=Math.hypot(dx,dz),angle=Math.atan2(dz,dx)
  const f=(t,v)=>[a[0]+t*dx-v*dz/len,a[1]+t*dz+v*dx/len]
  const h=3.07*floors,r=h+1.49,n=Math.round(len/2.47)
  for(let i=0;i<ring.length;i++){
    const l=ring[i],m=ring[(i+1)%ring.length],w=Math.hypot(m[0]-l[0],m[1]-l[1])
    b.wall(l,m,.01,h,0xdba788,59,w/1.6,h/1.6)
    if(d&&i&&w>7)b.wall([l[0]+(m[1]-l[1])*.04/w,l[1]-(m[0]-l[0])*.04/w],[m[0]+(m[1]-l[1])*.04/w,m[1]-(m[0]-l[0])*.04/w],.55,h-.46,0xdcb296,0,Math.round(w/3),floors)
  }
  const back=ring.at(-1),end=ring[2]
  const ridge=(x,y)=>[(x[0]+y[0])/2,(x[1]+y[1])/2]
  const A=ridge(a,back),B=ridge(q,end)
  b.wall(f(0,1.22),f(1,1.22),h-.3,r,0xca8862,57,len/2,2.5,A,B)
  b.wall(back,end,h,r,0xae7254,57,len/2,2,A,B)
  for(const [l,m,t] of [[a,back,A],[q,end,B]])b.wall(l,m,h,r,0xb88d71,37,3,1,t,t)
  if(ring.length===5)b.flat(ring,h,0xbd8f78,57,[1,2,3,1,3,4,1,4,0],2)
  b.wall(f(0,.06),f(1,.06),.42,2.89,0x9a7360,31,n,1)
  b.beam(f(0,1.22),f(1,1.22),h-.26,h-.26,.2,0xddae89,30)
  if(!d)return
  for(let i=0;i<=n;i++){
    b.box(...f(i/n,.38),.22,.24,.12,2.92,0xb18b70,angle,27,30)
    b.beam(f(i/n,.07),f(i/n,1.17),h-1.41,h-.32,.132,0xa27b63,27)
    if(i===n)continue
    for(let j=1;j<floors;j++){
      b.box(...f((i+.5)/n,.06),1.31,.18,j*3.07+.57,1.55,0xbd906e,angle,29,30)
      b.box(...f((i+.5)/n,.17),1.69,.39,j*3.07+2.08,.14,0xad8969,angle,27,30)
    }
  }
  for(const y of [.44,3.16])b.beam(f(0,.21),f(1,.21),y,y,.46,y<1?stone:0xcba184,y<1?53:30)
}

// Pointed cusps stand proud of the limewash. The top two dressings of each
// bay turn through shallow scallops rather than forming a semicircular arch.
function cusp(b,f,u,z,y,w,h,t,col){
  for(const sign of [-1,1]){
    let a=f(u+sign*w,z),v=y
    for(const [x,k] of [[.96,.28],[.82,.45],[.76,.43],[.68,.62],[.53,.71],[.47,.68],[.36,.83],[.21,.86],[0,1]]){
      const q=f(u+x*w*sign,z)
      b.beam(a,q,v,y+k*h,t,col,51)
      a=q;v=y+k*h
    }
  }
}
function* draw(b,d){
  const {masonry,box}=site.tools(b,d)
  const court=[[657.72,1608.26],[693.01,1587.85],[717.7,1617.99],[694.3,1656.88],[668.4,1654.77],[657.43,1642.76]]
  for(let i=0;i<court.length;i++)b.flat([p(0,0),court[i],court[(i+1)%court.length]],.072,i%2?0xe2d7c2:0xded4bf,54,[0,1,2],2)
  for(let i=0;i<3;i++){
    const w=20-i*2.1,y=(i+1)*.66
    masonry(0,0,w,w-.52,y-.17,.15,0xc7bbaa,54)
    if(d)masonry(0,0,w-.05,w-.57,y-.3,.104,0x89866a,53)
  }
  for(const sign of [-1,1])b.beam(p(sign*1.3,10.76),p(sign*1.3,7.42),.32,2.21,.2,0xb4aaa0,53)
  greatBell(b,frame(-4.05,8.02),1.32,d)
  masonry(0,0,13.72,13.1,1.98,7.76,lime,51)
  masonry(0,0,8.91,8.91,9.72,4.31,ivory,51)
  for(const [w,y,h,col,id] of [[14.34,2,.23,shadow,53],[14.14,2.23,.16,ivory,51],[13.96,2.4,.13,shadow,51],[13.91,4.85,.13,ivory,51],[14.03,8.62,.12,ivory,51],[14.32,8.77,.25,0xb87860,28],[14.64,9.03,.26,lime,51],[15.11,9.31,.17,ivory,51],[15.51,9.5,.24,0xe7e1d6,51],[9.12,13.18,.21,shadow,51],[9.54,13.4,.19,lime,51],[9.94,13.6,.23,ivory,51],[10.26,13.84,.24,0xd9d2c4,51]]){
    masonry(0,0,w,w-(y<10?.62:0),y,h,col,id)
  }
  if(d)yield
  for(let j=0;j<4;j++){
    const f=frame(0,0,pi*j/2),z=j%2?6.86:6.55
    box(f,0,z+.03,2.3,.21,2.04,3.69,0x674935,31)
    box(f,0,z+.055,1.2,.15,6.24,1.93,iron,29)
    for(const side of [-1,1]){
      const x=side*4.14
      for(const y of [2.96,6.54])box(f,x,z+.04,1.24,.13,y,y>4?1.18:1.49,iron,29)
      if(!d)continue
      for(const u of [2.1,6.01]){
        box(f,u*side,z+.05,.91,.23,2.56,3.65,ivory,51)
        box(f,u*side,z+.13,1.11,.32,6.04,.17,ivory,51)
        box(f,u*side,z+.12,1.23,.41,6.26,.12,ivory,51)
      }
      // Circular stucco reveals around the square upper jalis.
      const ring=a=>[f(x+1.06*Math.cos(a),z+.225),7.16+1.06*Math.sin(a)]
      for(let i=0;i<28;i++){
        const [a,h]=ring(i*pi/14),[q,v]=ring((i+1)*pi/14)
        b.beam(a,q,h,v,.14,ivory,51)
      }
      for(const y of [2.96,6.54]){
        box(f,x,z+.15,1.57,.37,y-.14,.13,shadow,51)
        for(let n=-2;n<=2;n++)box(f,x+n*.222,z+.131,.034,.047,y,y>4?1.18:1.49,0x52463e,56)
      }
      box(f,side*1.19,z+.17,.21,.36,2,3.86,shadow,51)
      box(f,side*1.03,z+.245,.139,.21,2.04,3.69,iron,27)
      box(f,side*.46,z+.159,.81,.1,2.03,3.52,0x93806b,30)
      box(f,side*.102,z+.24,.08,.073,3.55,.31,gold,56)
      cusp(b,f,side*2.75,4.64,11.64,1.05,1.12,.15,ivory)
      for(const s of [-1,1])box(f,side*2.75+s*1.05,4.52,.086,.14,9.8,1.84,ivory,51)
    }
    if(d)for(const k of [-1,1]){
      const q=f(k*1.48,z+.33)
      b.lathe(...q,[[.12,1.98],[.17,2.07],[.08,2.19],[.046,2.54],[.15,2.63],[.19,2.69],[0,2.69]],bronze,56,24)
      b.drum(...q,2.69,.045,.12,0xffb548,89,0,8)
    }
    // Projecting central jharokha under a little white cupola.
    box(f,0,4.52,1.79,.22,9.74,2.23,iron,31)
    box(f,0,5.03,2,1.37,11.89,.2,ivory,51)
    if(d){
      cusp(b,f,0,z+.33,5.69,1.31,.79,.21,ivory)
      cusp(b,f,0,z+.41,5.57,1.13,.71,.12,shadow)
      box(f,0,z+.19,2.15,.41,5.56,.18,woodTint,27)
      box(f,0,4.57,7.81,.27,12.88,.14,ivory,51)
      box(f,0,5.02,1.83,1.09,9.75,.43,shadow,51)
      for(const s of [-1,1])box(f,s*.78,5.5,.14,.16,10.1,1.82,iron,27)
      for(let i=-2;i<=2;i++)box(f,.3*i,5.51,.29,.18,10.17,.6,ivory,51,51,.06)
    }
    b.lathe(...f(0,5.02),[[.63,12.09],[.73,12.26],[.7,12.49],[.46,12.78],[.11,12.99],[0,13.51]],lime,51,d?24:8)
    if(d)yield
  }
  b.drum(...p(0,0),14.04,3.56,.46,0x9d4939,28,3.7,d?48:16)
  const dome=[[3.62,14.5],[3.79,15.11],[3.88,16.03],[3.76,16.96],[3.39,17.84],[2.73,18.62],[1.94,19.22],[1.16,19.57],[.56,19.7],[0,19.77]]
  b.lathe(...p(0,0),dome,d?0xece9dd:ivory,51,d?56:18,3)
  if(d){
    for(let j=0;j<48;j++){
      const a=j*pi/24,P=r=>p(r*Math.cos(a),r*Math.sin(a))
      b.beam(P(3.58),P(3.72),14.1,14.56,.083,0xb67551,32)
      if(j%4)continue
      for(let i=1;i<dome.length;i++){
        const [r,y]=dome[i-1],[R,Y]=dome[i]
        b.beam(P(r+.025),P(R+.025),y+.052,Y+.052,.045,0xc9c5b8,51)
      }
    }
    yield
  }
  b.lathe(...p(0,0),[[.89,19.62],[.72,19.89],[.41,20.53],[.22,20.75],[.36,20.96],[.32,21.14],[.12,21.35],[0,22.36]],gold,56,d?32:10,1)
  if(d)for(let j=0;j<4;j++){
    const f=frame(0,0,pi*j/2+.24)
    let q=f(0,.07),h=21.94
    for(const [r,y] of [[.38,21.56],[.42,21.19],[.73,20.83],[.72,20.39],[.97,20.31],[1.13,20.54],[1.09,20.77]]){
      const a=f(0,r)
      b.beam(q,a,h,y,.085,bronze,56)
      q=a;h=y
    }
    b.blob(...q,h,.11,.15,.12,gold,32,10)
  }
  for(let i=0;i<4;i++){
    const f=frame(0,0,pi*i/2),q=f(3.86,3.86)
    b.drum(...q,14.04,.56,.86,ivory,51,.56,8)
    if(d)for(let k=0;k<8;k++){
      const a=k*pi/4+pi/8
      b.box(q[0]-.53*Math.sin(a),q[1]+.53*Math.cos(a),.17,.046,14.3,.37,shadow,a,51,51,.5)
    }
    b.lathe(...q,[[.68,14.9],[.56,15.01],[.48,15.42],[.28,15.67],[0,15.92]],lime,51,d?24:8)
    if(!d)continue
    b.lathe(...q,[[.14,15.81],[.14,15.97],[0,16.22]],gold,56,24)
    const lion=f(i%2?6.13:6.58,i%2?6.58:6.13)
    b.box(...lion,1.41,1.29,9.74,.18,shadow,f.a,53,53)
    statue(b,i%2?'singha':'singhini',lion,9.92,f.a-.785,.92,0x705b43,56,1,true)
    yield
  }
  // Low brick store on the south of the court, below the gallery roof.
  const store=precinct(678.53,1650.23,.057)
  store.tools(b,d).masonry(0,0,9.93,5.37,.02,3.11,0xd49e7c,59)
  for(const x of [-3.2,0,3.2])b.box(...store.p(x,-2.72),1.74,.15,.22,2.39,0xa88c71,.057,31,30)
  for(const k of [-1,1])b.wall(store.p(-5.53,3.31*k),store.p(5.53,3.31*k),2.93,4.23,0xc0916a,57,5.4,1.7,store.p(-5.53,0),store.p(5.53,0))
  for(const k of [-1,1])b.wall(store.p(k*4.96,-2.69),store.p(k*4.96,2.69),3.13,4.23,0xc29476,59,3,1,store.p(k*4.96,0),store.p(k*4.96,0))
  masonry(0,14.3,1.72,1.72,.075,1.14,0xc5b6a2,53)
  masonry(0,14.3,1.91,1.91,1.22,.22,stone,54)
  if(d)statue(b,'garuda',p(0,14.3),1.44,p.a+pi,.77,0x735740,56,1,true)
  if(d)yield
  for(const [i,ring] of wings.entries()){
    gallery(b,ring,d,i===2?3:2)
    if(d)yield
  }
  for(const [u,v] of shrines){
    masonry(u,v,3.38,3.38,.08,.32,stone,54)
    masonry(u,v,2.91,2.91,.4,.29,shadow,53)
    masonry(u,v,2.19,2.19,.69,2.78,ivory,51)
    masonry(u,v,2.59,2.59,3.46,.22,lime,51)
    const f=frame(u,v,v>0?pi:0)
    box(f,0,1.14,.93,.16,.71,1.82,iron,31)
    if(d){
      cusp(b,f,0,1.2,2.49,.58,.54,.12,ivory)
      for(let k=0;k<4;k++){
        const g=frame(u,v,k*pi/2)
        for(const s of [-1,1])box(g,s*.87,1.1,.18,.24,.68,2.81,0xdbd4c7,51)
      }
    }
    b.lathe(...p(u,v),[[1.07,3.68],[1.18,4.12],[1,4.71],[.46,5.17],[.23,5.46],[0,5.51]],0xe3dcd2,51,d?24:8)
    b.lathe(...p(u,v),[[.27,5.46],[.13,5.62],[.2,5.81],[0,6.2]],gold,56,d?24:8)
    if(d){
      for(let j=0;j<14;j++){
        const g=frame(u,v,j*pi/7)
        for(const s of [-1,1]){
          b.beam(g(0,1.1),g(s*.219,1.18),3.72,4.12,.081,shadow,51)
          b.beam(g(s*.219,1.18),g(0,.97),4.12,4.81,.081,shadow,51)
        }
      }
      yield
    }
  }
}
const woodTint=0xba9c7d
export const kalmochan={
  name:'Kalmochan Temple',ne:'कालमोचन मन्दिर',at:p(0,0),radius:47,ids:[300635905,650461422,673545021,673545022,673545023,1374002887],
  solids,floor,stops:[[...p(0,12),'Garuda stair'],[...p(-16,6),'North court']],
  trees:[[-15,17,'bottlebrush',.98],[14,-14,'ashoka',.96],[12,16,'shrub',1.07],[-9,11,'marigold',.87],[-8,11,'marigold',1.06]].map(([x,z,k,r])=>[...p(x,z),k,r,0]),
  draw:withStatues(draw,32000)
}
