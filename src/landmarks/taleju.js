// Taleju Bhawani, Hanuman Dhoka. See research/landmarks/taleju/README.md.
// Dimensions in metres. In the temple's frame +v faces the southern stair.
const white=0xffffff, brick=0xffe6d9, paving=0xe5c7b4, wood=0xe1c4ae
const stone=0xffead5, gold=0xffce68, brass=0xbb8845, dark=0xad9183
const lerp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

export function taleju(batch,b,detail){
  const ring=b[0]
  if(b[5]!==2418||ring.length!==8)return false
  const corners=Array.from({length:4},(_,i)=>[ring[i*2]*.1,ring[i*2+1]*.1])
  const [x,z]=lerp(lerp(corners[0],corners[1],.5),lerp(corners[2],corners[3],.5),.5)
  if(Math.hypot(x+102.7,z-121.7)>2)return false

  // Start with the northern edge, retaining the slight skew of the survey.
  const start=corners.findIndex(p=>p[1]===Math.min(...corners.map(q=>q[1])))
  const dir=corners[(start+1)%4][0]>corners[start][0]?1:-1
  const base=corners.map((_,i)=>corners[(start+i*dir+4)%4])
  const angle=Math.atan2(base[1][1]-base[0][1],base[1][0]-base[0][0])
  const cos=Math.cos(angle),sin=Math.sin(angle)
  const point=(u,v)=>[x+cos*u-sin*v,z+sin*u+cos*v]
  // Four facades, indexed clockwise from north. r is distance from the axis.
  const face=(i,u,r)=>{
    if(i===0)return point(u,-r)
    if(i===1)return point(r,u)
    if(i===2)return point(-u,r)
    return point(-r,-u)
  }
  const box=(p,w,d,y,h,c,id=40,top=40,k=1)=>batch.box(...p,w,d,y,h,c,angle,id,top,k)
  const block=(i,u,r,w,d,y,h,c,id,top,k)=>box(face(i,u,r),i%2?d:w,i%2?w:d,y,h,c,id,top,k)
  const square=(r,y,h,c,id,scale=2)=>{
    for(let i=0;i<4;i++)batch.wall(face(i,-r,r),face(i,r,r),y,y+h,c,id,2*r/scale,h/scale)
    batch.flat([0,1,2,3].map(i=>face(i,-r,r)),y+h,c,36,undefined,2)
  }
  const terrace=8.16, floor=12.56
  // Cut a stairwell through the southern face of each platform. Only the
  // treads and the walls of the well are visible inside the cut.
  function course(pts,y,h,cut,half,trim){
    const [a,b,c,d]=pts
    const l=face(2,half,cut),r=face(2,-half,cut)
    const u=p=>(p[0]-x)*cos+(p[1]-z)*sin
    const at=t=>lerp(d,c,(t-u(d))/(u(c)-u(d)))
    const left=at(-half),right=at(half)
    const backL=lerp(a,b,(-half-u(a))/(u(b)-u(a)))
    const backR=lerp(a,b,(half-u(a))/(u(b)-u(a)))
    for(const [p,q] of [[a,b],[b,c],[c,right],[right,r],[l,left],[left,d],[d,a]]){
      batch.wall(p,q,y,y+h,trim?stone:brick,trim?33:37,length(p,q)/2,h/2)
    }
    for(const poly of [[a,backL,left,d],[backL,backR,r,l],[backR,b,c,right]])
      batch.flat(poly,y+h,trim?stone:paving,trim?33:36,undefined,1.9)
  }
  for(let j=0;j<12;j++){
    const lower=j<8, y=lower?j*1.02:terrace+(j-8)*1.1,h=lower?1.02:1.1
    const pts=offset=>lower?base.map(p=>lerp(p,[x,z],(.48*j+offset)/22.65)):
      base.map((_,i)=>{const r=11.7-.88*(j-8)-offset;return face(i,-r,r)})
    if(!detail){
      const p=pts(0)
      for(let i=0;i<4;i++)batch.wall(p[i],p[(i+1)%4],y,y+h,brick,37,length(p[i],p[(i+1)%4])/2,.5)
      batch.flat(p,y+h,paving,36,undefined,2)
      continue
    }
    const cut=lower?15.15:8.65, half=lower?2.1:1.76
    course(pts(j===0?0:.07),y,h-.135,cut,half,false)
    course(pts(0),y+h-.135,.135,cut,half,true)
  }
  function stairs(outer,inner,half,y,h,n){
    const step=h/n,run=(outer-inner)/n
    for(let j=0;j<n;j++){
      const r=outer-j*run,top=y+step*(j+1)
      const a=face(2,-half,r),b=face(2,half,r)
      batch.wall(a,b,top-step,top,stone,33,half,.22)
      batch.flat([a,b,face(2,half,r-run),face(2,-half,r-run)],top,stone,33,undefined,1.6)
    }
    for(const s of [-1,1]){
      const a=face(2,s*(half-.14),outer),b=face(2,s*(half-.14),inner)
      batch.beam(a,b,y+.38,y+h+.38,.32,stone,33)
      batch.quad([[a,y],[b,y],[b,y+h+.12],[a,y+.12]],brick,37,(outer-inner)/2,h/2)
    }
    batch.wall(face(2,-half,inner),face(2,half,inner),y,y+h,brick,37,half,h/2)
  }
  if(detail){
    stairs(22.78,15.15,2.1,0,terrace,36)
    stairs(13.9,8.65,1.76,terrace,floor-terrace,20)
    block(2,0,15.33,4.17,.59,terrace-.59,.62,stone,33,33)
  }

  // Slender rails surround the upper platform, open at the head of
  // the stair. Set the balusters back from the stone nosing.
  if(detail)for(let i=0;i<4;i++){
    for(const s of [-1,1]){
      const a=face(i,1.79*s,8.59),b=face(i,8.59*s,8.59)
      for(let k=0;k<4;k++){
        const p=lerp(a,b,k/4)
        box(p,.09,.09,floor,1.02,0x574841,42)
        box(p,.17,.17,floor,.2,stone,33,33)
      }
      batch.beam(a,b,floor+.94,floor+.94,.075,0x524137,42)
      batch.beam(a,b,floor+.42,floor+.42,.05,0x62514a,42)
    }
    box(face(i,8.59,8.59),.11,.11,floor,1.05,0x574841,42)
  }

  // Ring wall with pale folded-metal coping, projecting gatehouses and
  // closed leaves. Gate lintels carry a pointed, layered torana.
  function torana(i,u,r,y,w,h,c,id){
    const path=[[-.5,0],[-.37,.48],[-.15,.74],[0,1],[.15,.74],[.37,.48],[.5,0]]
    for(let j=1;j<path.length;j++){
      const [a,lo]=path[j-1],[b,hi]=path[j]
      const p=face(i,u+a*w,r),q=face(i,u+b*w,r)
      batch.quad([[p,y-.05],[q,y-.05],[q,y+hi*h],[p,y+lo*h]],c,id,b-a,1,.5+a)
      batch.beam(p,q,y+lo*h+.07,y+hi*h+.07,.095,gold)
    }
  }
  for(let i=0;i<4;i++){
    for(const sign of [-1,1]){
      const from=2.1,to=i%2?14.02:14.98
      const wall=(r,y,h,c,id)=>batch.wall(face(i,sign*from,r),face(i,sign*r,r),y,y+h,c,id,(to-from)/2,h/2)
      wall(14.84,terrace,2.04,brick,37)
      wall(14.16,terrace,2.04,brick,37)
      block(i,sign*(from+to)/2,14.5,to-from,.96,terrace+2,.22,white,33,34)
      if(detail){
        for(const side of [-1,1]){
          const a=14.5+side*.48,b=14.5+side*.14
          batch.wall(face(i,sign*from,a),face(i,sign*a,a),terrace+2.22,terrace+2.44,white,34,5,.27,face(i,sign*from,b),face(i,sign*b,b))
        }
        batch.flat([face(i,from*sign,14.36),face(i,from*sign,14.64),face(i,14.64*sign,14.64),face(i,14.36*sign,14.36)],terrace+2.44,white,34)
      }
    }
    block(i,0,14.5,4.26,1.22,terrace,3.05,brick,37,33)
    block(i,0,14.5,4.92,1.9,terrace+3.05,.43,white,34,34,.78)
    block(i,0,15.15,2.52,.2,terrace,2.55,wood,31,30)
    if(!detail)continue
    block(i,0,15.28,1.76,.12,terrace,2.22,white,12,30)
    for(const s of [-1,1]){
      block(i,s*1.1,15.34,.32,.35,terrace,2.47,white,27,30)
      block(i,s*1.61,15.16,.52,.22,terrace+.35,1.2,stone,27,33)
    }
    block(i,0,15.35,2.94,.54,terrace+2.37,.24,white,28,30)
    torana(i,0,15.67,terrace+2.58,2.72,.77,white,27)
  }

  // Twelve free-standing double-roofed miniature temples outside
  // the wall (four corners shared) and four more on the inner terrace.
  function shrine(u,v){
    const p=point(u,v)
    const slab=(r,y,h,c,id,top,k)=>box(p,2*r,2*r,terrace+y,h,c,id,top,k)
    if(detail){
      slab(1.49,0,.35,stone,33,33)
      slab(1.26,.35,.54,brick,37,33)
      slab(1.31,.89,.13,stone,33,33)
    }
    slab(.91,detail?1.02:0,detail?1.85:2.87,brick,37,30)
    for(const [y,r,neck,rise] of [[3.77,1.97,.62,.7],[5.15,1.29,.14,.57]]){
      const lower=r>1.5, w=lower?.91:.62
      slab(w,lower?2.87:4.47,lower?.9:.68,white,27,30,1.1)
      if(detail){
        slab(w*1.19,lower?2.78:4.48,.19,white,28,30)
        slab(r,y-.14,.14,wood,30,30)
        batch.flat([point(u-r,v-r),point(u+r,v-r),point(u+r,v+r),point(u-r,v+r)],terrace+y-.14,wood,30,undefined,1)
        for(const s of [-1,1])for(const t of [-1,1]){
          batch.beam(point(u+s*w,v+t*w),point(u+s*(r-.15),v+t*(r-.15)),terrace+y-.68,terrace+y-.06,.15,wood,27)
        }
      }
      slab(r,y,rise,lower?0xd2b9a5:0xdcc3ac,39,30,neck/r)
    }
    batch.drum(...p,terrace+5.71,.18,.58,gold,42,.015,5)
  }
  for(const sign of [-1,1])for(const t of [-1,1]){
    shrine(17.35*sign,17.15*t)
    shrine(6.31*sign,17.15*t)
    shrine(17.35*sign,6.31*t)
    shrine(12.55*sign,12.55*t)
  }

  // Gilded leaves set behind a deep timber surround, with a taller middle
  // doorway. The smaller, blind niches repeat on the upper brick storey.
  function doors(i,r){
    block(i,0,r+.075,8.66,.24,floor+.28,3.97,wood,31,30)
    for(let j=-1;j<=1;j++){
      const h=j===0?3.28:2.79,u=j*2.52
      block(i,u,r+.22,1.97,.19,floor+.39,h+.25,white,27,30)
      block(i,u,r+.34,1.42,.11,floor+.41,h,white,32,30)
      if(!detail)continue
      block(i,u,r+.42,.058,.075,floor+.41,h,brass)
      block(i,u,r+.43,1.53,.12,floor+.49,.16,gold,42)
      for(const s of [-1,1]){
        block(i,u+s*.92,r+.43,.28,.47,floor+.3,h+.71,white,27,30)
        block(i,u+s*.92,r+.48,.42,.52,floor+h+.81,.28,white,28,30)
      }
      torana(i,u,r+.49,floor+h+.41,1.49,.37,white,32)
    }
    if(detail){
      block(i,0,r+.36,9.26,.87,floor+4.18,.39,white,28,30)
      block(i,0,r+.39,9.94,.98,floor+4.57,.19,wood,30,30)
      torana(i,0,r+.91,floor+4.71,3.5,1.36,white,27)
      for(const s of [-1,1]){
        block(i,5.95*s,r+.14,.92,.37,floor+1.65,1.21,white,29,30)
        block(i,5.95*s,r+.17,1.07,.43,floor+1.48,.21,white,27,30)
        block(i,5.95*s,r+.18,1.25,.52,floor+2.86,.46,wood,27,30,.17)
      }
    }
  }
  const levels=[
    // core half-width, eave half-width, floor, eave, ridge, ridge half-width
    [7.28,11.64,floor,19.92,22.18,4.46],
    [4.46,7.42,22.18,26.44,28.02,2.51],
    [2.51,4.63,28.02,30.77,32.89,.87]
  ]
  for(const [level,[r,e,y,lip,ridge,cap]] of levels.entries()){
    square(r,y,lip-y,level===2?wood:brick,level===2?29:37,level===2?.85:2)
    for(let i=0;i<4;i++){
      const rail=(radius,bottom,h,c,id,n)=>batch.wall(face(i,-radius,radius),face(i,radius,radius),bottom,bottom+h,c,id,n)
      rail(r+.04,y,.37,white,28,r*1.5)
      if(level===0)doors(i,r)
      if(level===1){
        block(i,0,r+.12,3.01,.32,y+.6,1.97,white,4,30)
        if(detail)for(const s of [-1,1])block(i,s*3.21,r+.12,.74,.32,y+.79,1.52,white,27,30)
      }
      // Eaves shelter a coffered soffit. The beam ends follow the curved
      // fascia, with a larger carved console below each group of rafters.
      const foot=lip-[1.86,1.24,1.08][level]
      block(i,0,r,2*r+.7,.7,foot-.33,.41,white,28,30)
      rail(r+.08,foot+.08,lip-foot-.06,white,29,r*1.6)
      if(detail){
        rail(r+.19,foot-.54,.21,wood,27,r*2)
        rail(r+.37,foot-.14,.055,gold,42,r*2)
      }
      const lift=u=>Math.pow(Math.abs(u),8)*(level===0?.39:.29)
      const edge=(u,t)=>{
        const radius=e+(cap-e)*t
        return [face(i,u*radius,radius),lip+(ridge-lip)*(.71*t+.29*t*t)+lift(u)*(1-t)]
      }
      const n=detail?[24,16,12][level]:6, rows=detail?3:1
      const inside=(u)=>[face(i,u*r,r),foot+.37]
      for(let j=0;j<n;j++){
        const u=2*j/n-1,v=2*(j+1)/n-1
        const [p,h]=edge(u,0),[q,k]=edge(v,0)
        batch.quad([[p,h-.24],[q,k-.24],[q,k-(detail?.075:0)],[p,h-(detail?.075:0)]],wood,28,1,.9)
        if(detail)batch.quad([[p,h-.075],[q,k-.075],[q,k+.026],[p,h+.026]],gold,42)
        batch.quad([inside(u),inside(v),[q,k-.24],[p,h-.24]],dark,29,2*e/n/.72,(e-r)/.76)
        // Slight panel-to-panel variation in the weathered copper. Raised
        // seams converge on the square neck of the next storey.
        for(let m=0;m<rows;m++){
          const t=m/rows,s=(m+1)/rows
          const a=edge(u,t),b=edge(v,t),c=edge(v,s),d=edge(u,s)
          const sheet=(level===0?[0x85856a,0xac946f,0xa58f6b,0xa38e66]:
            [0xb29360,0xc5a572,0xc09f6b,0xb99a68])[(j+3*i+level)%4]
          batch.quad([a,b,c,d],sheet,56)
          if(detail){
            const width=j===0?.18:.046
            const strip=(p,t)=>[face(i,u*(e+(cap-e)*t)+width,e+(cap-e)*t),p[1]+.046]
            batch.quad([[a[0],a[1]+.046],strip(a,t),strip(d,s),[d[0],d[1]+.046]],j===0?gold:brass,56)
            if(j===0)batch.beam(a[0],d[0],a[1]+.14,d[1]+.14,.19,gold,42)
          }
        }
        if(!detail)continue
        // Carved roof braces and smaller exposed rafters.
        const outer=face(i,u*(e-.17),e-.17)
        if(j%2)batch.beam(face(i,u*r,r-.1),outer,foot+.39,h-.16,.12,white,30)
        if(j%2===0){
          const p=face(i,u*r,r-.09)
          batch.beam(p,outer,foot+.09,h-.16,.3,white,27)
          batch.beam(p,lerp(p,outer,.38),foot-.42,foot+(h-foot)*.35,.26,white,27)
        }
        // The wind bells flare towards the mouth. A narrow tongue drops
        // below each shell; larger pendants occupy the four hip ends.
        const mid=(u+v)*e/2,by=(h+k)/2
        batch.wall(face(i,mid-.022,e),face(i,mid+.022,e),by-.69,by-.24,brass)
        const bell=(s,t)=>face(i,mid+s*t,e+(1-Math.abs(s)*1.5)*t)
        for(const [a,b] of [[-1,0],[0,1],[1,-1]])
          batch.wall(bell(a,.102),bell(b,.102),by-.57,by-.4,gold,42,1,1,bell(a,.04),bell(b,.04))
      }
      const [tip,height]=edge(-1,0)
      batch.beam(tip,face(i,-e-.26,e+.26),height+.12,height+.53,.14,gold,42)
      if(!detail)continue
      const a=face(i,-e+.73,e-.73)
      if(level<2){
        const l=face(i,-e+.49,e-.97),r=face(i,-e+.97,e-.49)
        batch.wall(l,r,lip-1.69,lip-1.44,white,32)
        batch.wall(l,r,lip-1.44,lip-.41,white,28)
        batch.wall(l,r,lip-.41,lip-.1,white,32)
      }else{
        batch.drum(...a,lip-1.13,.21,.4,gold,42,.076,7)
        batch.drum(...a,lip-.73,.06,.67,brass,56,.05,5)
      }
    }
  }

  // A stepped lotus, bulb and spire held inside an open four-legged
  // pyramidal frame. Smaller kalashas sit at the corners of the crown.
  box([x,z],1.81,1.81,32.88,.17,white,28,32)
  const spire=(p,y,s,n)=>{
    const profile=detail&&s===1?[[0,.57],[.28,.68],[.49,.44],[.75,.53],[1.24,.31],[1.33,.47],
      [1.47,.28],[1.77,.33],[2.02,.16],[2.17,.27],[2.32,.15],[2.57,.22],[2.69,.11],[3.06,.015]]:
      [[0,.56],[.62,.69],[1.29,.35],[1.72,.47],[2.17,.24],[3.06,.015]]
    for(let j=1;j<profile.length;j++){
      const [h,r]=profile[j-1],[t,w]=profile[j]
      batch.drum(...p,y+h*s,r*s,(t-h)*s,j%3===0?brass:gold,56,w*s,n)
    }
  }
  spire([x,z],33.05,1,detail?10:6)
  for(let i=0;i<4;i++){
    const p=face(i,-.79,.79)
    batch.beam(p,face(i,-.1,.1),33.08,35.54,.123,gold,42)
    spire(p,33.05,.41,detail?5:4)
  }
  return true
}
