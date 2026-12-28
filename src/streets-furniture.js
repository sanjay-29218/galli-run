import {crossings as junctions,busBay} from './junctions-map.js'
import {inSight,sites,spans} from './streets-sight.js'
import {board,destination} from './streets-signs.js'
import {clear,solid} from './streets-edge.js'
import {hash} from './streets-mesh.js'

const steel=0xcbd0d1,dark=0x393c3d,ivory=0xf2eee1
function light(b,f,s,k,detail){
  const {at,r,angle,l}=f,t=k*(r+.48),p=at(s,t),solar=l.name==='Ring Road',h=l.k===3?10.3:8.2
  b.drum(...p,.01,.104,h,steel,56,.047,6)
  b.drum(...p,.02,.176,.53,0x72767a,49,.14,6)
  solid(p,.18)
  const tip=at(s,t-k*2.43)
  b.beam(p,at(s,t-k*.88),h-.78,h-.17,.084,steel,56)
  b.beam(at(s,t-k*.88),tip,h-.17,h,.071,steel,56)
  b.box(...tip,.38,.94,h-.123,.16,0x818584,angle,56,56,.82)
  b.box(...tip,.31,.78,h-.173,.06,0xfff3d2,angle,89,89)
  if(solar){
    b.box(...p,.33,.28,h-1.79,.63,0xd5d7d1,angle,49,56)
    const panel=(u,v)=>[at(s+u,t+v),h+.34-.31*v]
    const rect=(a,c,d,e)=>[panel(a,d),panel(c,d),panel(c,e),panel(a,e)]
    b.beam(p,at(s,t+.02),h-.12,h+.34,.075,steel)
    b.quad(rect(-.87,.87,-.53,.53),0x273955,56)
    for(const a of [-.52,.52])b.beam(at(s-.89,t+a),at(s+.89,t+a),h+.37-.31*a,h+.37-.31*a,.046,steel)
    if(detail)for(let i=-4;i<=4;i++){
      const x=i*.21
      b.beam(at(s+x,t-.52),at(s+x,t+.52),h+.52,h+.20,.021,0xabb5c0)
    }
  }
}
function sign(b,f,s,dir,id){
  const {at,r}=f,t=-dir*(r+.55),p=at(s,t)
  const large=id<8||id===15,w=large?4.1:1.32,h=large?1.55:.56,y=large?5.45:2.7
  const c=large?t+dir*1.38:t
  b.drum(...p,0,large?.115:.065,y+h*.68,steel,56,large?.088:.05,7)
  solid(p,.15)
  // The mast and the braces sit behind a thin folded steel sheet.
  const atEdge=(offset,k)=>at(s+dir*offset,c+dir*k*w/2)
  b.wall(atEdge(.066,-1),atEdge(.066,1),y,y+h,0x858a83,56,w/2,h/2)
  for(const k of [-1,1])b.wall(atEdge(-.15,k),atEdge(.066,k),y,y+h,steel,56)
  b.beam(atEdge(-.06,-1),atEdge(-.06,1),y+h,y+h,.19,steel,56)
  board(b,atEdge(-.16,-1),atEdge(-.16,1),y,h,id)
  if(large)for(const a of [.22,1.27])b.beam(at(s+.13*dir,c-w/2),at(s+.13*dir,c+w/2),y+a,y+a,.087,steel,56)
}
function booth(b,f,s,t){
  const {at,angle}=f,p=at(s,t)
  b.box(...p,1.76,1.55,.01,.23,0xd5cdbf,angle,49,48)
  b.box(...p,1.56,1.34,.24,.94,0xe7e8df,angle,51,48)
  b.box(...p,1.58,1.37,.53,.21,0x295c87,angle,50,50)
  for(const u of [-.72,.72])for(const v of [-.61,.61])b.box(...at(s+u,t+v),.102,.102,1.18,1.26,0x426788,angle)
  b.box(...p,2.25,1.96,2.4,.17,0x365d84,angle,50,50)
  b.box(...p,2.14,1.89,2.57,.48,0x416991,angle,57,57,.39)
  for(const k of [-1,1])board(b,at(s+k, t+k*.998),at(s-k,t+k*.998),2.1,.43,9)
  solid(p,.86)
}
function advert(b,f,s,k){
  const {at,r,angle,l}=f,t=k*(r+3.07)
  for(const a of [-1.75,1.75]){
    const p=at(s+a,t)
    b.box(...p,.18,.18,0,6.8,dark,angle,56,56);solid(p,.15)
  }
  b.box(...at(s,t),5.8,.22,5,2.3,dark,angle,56,56)
  board(b,at(s-2.9*k,t-.132*k),at(s+2.9*k,t-.132*k),5,2.3,10+l.id%4)
}
function stop(b,f,s,dir){
  const {at,r,angle}=f,k=-dir,t=k*(r+1.55)
  sign(b,f,s+dir*2.3,dir,8)
  for(const u of [-1.62,1.62]){
    const p=at(s+u,t+k*.48)
    b.box(...p,.105,.105,.01,2.55,steel,angle,56,56);solid(p,.13)
    b.beam(at(s+u,t+k*.48),at(s+u,t-k*.53),1.98,2.54,.07,steel,56)
    b.box(...at(s+u*.59,t),.16,.46,.13,.4,dark,angle,56,56)
  }
  b.box(...at(s,t),4,1.61,2.54,.14,0x437991,angle,57,57)
  b.wall(at(s-1.6,t+k*.46),at(s+1.6,t+k*.46),.75,2.48,0x96a8ac,64,3,1)
  for(let i=-1;i<=1;i++)b.box(...at(s,t+k*.16*i),2.56,.14,.52,.065,0xc99963,angle,30,30)
  const bin=at(s-dir*2.52,t)
  b.drum(...bin,.12,.24,.81,0x2d7663,50,.32,9)
  b.drum(...bin,.92,.34,.078,dark,56,.33,9)
  b.drum(...bin,1,.254,.008,0x1f2929,40,.254,9)
}
// Signal heads face the approaching traffic. The mast stays on the left.
function signal(b,f,s,dir){
  const {at,r,angle}=f,t=-dir*(r+.39),p=at(s,t)
  b.drum(...p,0,.105,6.47,dark,56,.075,7);solid(p,.14)
  b.beam(p,at(s,t+dir*3),6.42,6.42,.1,dark,56)
  for(const [w,y] of [[0,2.42],[2.78,5.22]]){
    const u=t+dir*w
    b.box(...at(s,u),.34,.48,y,1.23,0x202526,angle)
    for(let a=0;a<3;a++){
      const c=[0x264d3a,0x634529,0xff3929][a],h=y+.23+.37*a
      b.blob(...at(s-.19*dir,u),h,.058,.137,.137,c,40,8,angle)
      b.box(...at(s-.29*dir,u),.27,.34,h+.144,.027,0x272c2c,angle)
    }
  }
}
function crossing(b,f,s,dir){
  const {at,r,h,l}=f
  const paint=(a,e,t,w,y=h+.007)=>b.flat([at(s+a*dir,t),at(s+e*dir,t),at(s+e*dir,t+w),at(s+a*dir,t+w)],y,ivory,42)
  for(let t=-r+.34;t<r-.45;t+=.89)paint(-1.75,1.75,t,.444)
  if(l.way&&dir!==l.way)return
  paint(-2.91,-2.53,l.way||dir===1?-r+.23:.1,l.way?2*r-.46:r-.33)
  const c=l.way?0:-dir*r*.5
  paint(-9.8,-6.78,c-.104,.208)
  const head=[at(s-7*dir,c-.63),at(s-5.69*dir,c),at(s-7*dir,c+.63),at(s-6.75*dir,c)]
  b.flat(head,h+.008,ivory,42)
}
export function furniture(b,f,index,detail,ctx){
  const {l,r,d,at,u,v,along,across,station}=f
  if(l.w<4)return
  const ring=l.name==='Ring Road',interval=ring?34:32
  const safe=(s,t,radius)=>clear(index,at(s,t),radius)
  for(let s=(interval-(station+8)%interval)%interval;s<d;s+=interval){
    const k=l.way?-l.way:Math.floor((station+s)/interval)%2?1:-1
    for(const t of [s,s-2,s+2])if(t>=0&&t<d&&safe(t,k*(r+.48),.27)&&!inSight(index,ctx,at(t,k*(r+.48)),.75)){light(b,f,t,k,detail);break}
  }
  if(l.w<5)return
  for(const [x,z,range,officer] of junctions){
    const p=[x,z],a=along(p),t=across(p)
    if(Math.abs(t)>range*.81||a< -range||a>d+range)continue
    for(const dir of [-1,1]){
      // Carry the stripes across both halves and their service lanes. The
      // stop line and signal belong only on the approach half.
      const s=a-dir*range
      if(s<0||s>=d)continue
      if(d<3||!l.way&&Math.abs(t)>r+4)continue
      crossing(b,f,s,dir)
      if(l.way&&dir!==l.way)continue
      if(!officer)for(const atS of [s+dir*2,s-dir*2,s-dir*4.5])if(safe(atS,-dir*(r+.39),.26)&&!inSight(index,ctx,at(atS,-dir*(r+.39)),.35)){
        signal(b,f,atS,dir);break
      }
      if(l.k===3&&dir*u>0){
        for(const off of [2,3.6,5])if(safe(s-dir*6,-dir*(r+off),1.32)){booth(b,f,s-dir*6,-dir*(r+off));break}
      }
    }
  }
  for(const {s,n,dir,sign:large} of sites(f)){
    const k=-dir
    if(large&&safe(s,k*(r+.55),.37)){
      const [x,z]=at(s)
      sign(b,f,s,dir,destination(x,z,u*dir,v*dir))
    }else if(busBay(safe,s,dir,r,n))stop(b,f,s,dir)
    else if([-2.8,-1.75,0,1.75,2.8].every(m=>safe(s+m,k*(r+3.07),.67)))advert(b,f,s,k)
  }
}

export function wear(b,f,index){
  const {l,d,at,h,r}=f
  if(l.k===0||d<10||r<1.5)return
  const n=Math.floor(d/18)+1
  for(let i=0;i<n;i++){
    const seed=l.id*93+i,roll=hash(seed),s=(i+.5)*d/n,t=r*(hash(seed+31)-.5)
    if(!clear(index,at(s,t),2.25,l))continue
    if(roll<.16){
      const p=at(s,t)
      b.drum(...p,h+.001,.38,.004,0x47413c,40,.38,14)
      b.drum(...p,h+.005,.328,.003,0x79746b,56,.328,14)
      for(let j=-2;j<=2;j++){
        const w=.255-.02*j*j
        b.flat([at(s-w,t+j*.089),at(s+w,t+j*.089),at(s+w,t+j*.089+.026),at(s-w,t+j*.089+.026)],h+.011,0x48433c)
      }
    }else if(roll<(l.k===3?.26:.52)){
      const length=1.65+hash(seed+2)*2.75
      const p=at(s-length/2,t-.61),q=at(s+length/2,t-.51)
      b.flat([p,q,at(s+length/2-.16,t+.84),at(s-length/2+.05,t+.73)],h+.003,0x989798,55,undefined,1.7)
      b.flat([p,q,at(s+length/2,t-.461),at(s-length/2,t-.562)],h+.005,0x524945)
    }else if(l.k===1){
      let p=at(s-2,t),q
      for(let j=1;j<=11;j++){
        q=at(s-2+.36*j,t+hash(seed+j*17)*.29)
        b.flat([p,q,[q[0]+f.v*.028,q[1]-f.u*.028],[p[0]+f.v*.028,p[1]-f.u*.028]],h+.004,0x453b33)
        p=q
      }
    }
  }
}

// Ground tile owns the entire span, so both ends stream together. The towers
// are solid at grade. All transverse members clear the carriageway by >5 m.
export function footbridges(b,i,j,index){
  for(const {l,at,d,angle} of spans){
    const c=at(d/2)
    if(Math.floor(c[0]/64)!==i||Math.floor(c[1]/64)!==j)continue
    if(!clear(index,l.a,1.18)||!clear(index,l.b,1.18))continue
    const blue=0x325a72,cream=0xe5e2d4,n=Math.ceil(d/2.55)
    for(const s of [0,d]){
      const p=at(s)
      solid(p,1.08)
      b.box(...p,1.36,1.36,.01,7.97,0x8caaae,angle,64,56)
      for(const a of [-.68,.68])for(const t of [-.68,.68])b.box(...at(s+a,t),.13,.13,.03,8,blue,angle,56)
      for(const h of [.03,2.5,4.1,5.72,7.88])b.box(...p,1.51,1.51,h,.16,cream,angle,49,49)
      for(const t of [-.7,.7])for(const a of [-.264,.264])b.box(...at(s+a,t),.514,.042,.19,2.12,steel,angle,56)
      b.box(...p,2.17,2.55,8.02,.23,blue,angle,56,56,.83)
    }
    b.box(...c,d,2.45,5.7,.29,cream,angle,49,48)
    b.flat([at(0,-1.22),at(d,-1.22),at(d,1.22),at(0,1.22)],5.699,0xb9b8b2,49)
    for(let a=0;a<=n;a++)b.beam(at(a*d/n,-1.25),at(a*d/n,1.25),5.7,5.7,.2,blue,56)
    for(const k of [-1,1]){
      const t=k*1.19
      for(const [y,w,c] of [[5.87,.39,blue],[6.04,.1,cream],[6.55,.05,steel],[7.37,.15,blue]]){
        b.beam(at(0,t),at(d,t),y,y,w,c,56)
      }
      for(let a=0;a<n;a++){
        const x=a*d/n,q=(a+1)*d/n
        b.box(...at(x,t),.1,.12,5.84,1.51,blue,angle,56)
        for(const p of [x,q])b.beam(at(p,t),at((x+q)/2,t),6.03,7.34,.09,blue,56)
      }
      const edge=a=>at(d/2+a*k,k*1.43)
      b.box(...at(d/2,k*1.33),3.86,.16,5.81,1.48,blue,angle,56)
      board(b,edge(-1.88),edge(1.88),5.84,1.42,14)
    }
  }
}
