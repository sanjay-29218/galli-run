import {DataTexture,LinearFilter,RGBAFormat,UnsignedByteType,Vector4} from 'three'
import {rise} from './terrain.js'
import {channel} from './streets-water.js'

// The shore round the player: how far each spot of water is from the nearest dry land, which way
// it runs, and how wide the water is there. One small picture, laid out again when the player has
// moved on, in slices; where there is no water in reach nothing is done at all.
//   red    distance to the shore, sqrt(metres/40)
//   green, blue   direction of the current
//   alpha  half the width of the water here, metres/40
export const SPAN=640
const REACH=40,CELL=5

// Which way a mapped bank runs downstream: +1 along the ring, -1 against it, for each edge.
// The outline goes down one bank and up the other. Its two ends are the tips where it turns
// back beside itself, about half the way round from each other; the higher one is the source.
const banks=new Map()
export function downstream(data,s){
  let b=banks.get(s)
  if(b)return b
  const r=data.shapes[s][1],n=r.length/2,at=new Float32Array(n+1),back=new Float32Array(n)
  for(let k=0;k<n;k++){const j=(k+1)%n;at[k+1]=at[k]+Math.hypot(r[2*j]-r[2*k],r[2*j+1]-r[2*k+1])*.1}
  const all=at[n],turn=Math.min(70,all*.12)
  const place=(a,out)=>{
    a=(a%all+all)%all
    let lo=0,hi=n
    while(hi-lo>1){const m=lo+hi>>1;if(at[m]<=a)lo=m;else hi=m}
    const j=hi%n,t=(a-at[lo])/(at[hi]-at[lo]||1)
    out[0]=(r[2*lo]+(r[2*j]-r[2*lo])*t)*.1;out[1]=(r[2*lo+1]+(r[2*j+1]-r[2*lo+1])*t)*.1
    return lo
  }
  const p=[0,0],q=[0,0]
  for(let k=0;k<n;k++){place(at[k]-turn,p);place(at[k]+turn,q);back[k]=Math.hypot(p[0]-q[0],p[1]-q[1])/turn}
  let top=0,low=n>>1,best=Infinity
  for(let k=0;k<n;k++){
    if(back[k]>best)continue
    for(let j=place(at[k]+all*.38,p),end=at[k]+all*.62,steps=0;steps<n;steps++,j=(j+1)%n){
      if((at[j]<at[k]?at[j]+all:at[j])>end)break
      const v=back[k]+back[j]
      if(v<best&&j!==k){best=v;top=k;low=j}
    }
  }
  // Heights are uneven under trees and houses; the valley as a whole drains to the south-west.
  const h=k=>{const x=r[2*k]*.1,z=r[2*k+1]*.1;return (rise(x,z)+rise(x+40,z)+rise(x-40,z)+rise(x,z+40)+rise(x,z-40))*.2+.003*(.6*x-.8*z)}
  if(h(low)>h(top))[top,low]=[low,top]
  b=new Int8Array(n)
  for(let k=0;k<n;k++)b[k]=(k-top+n)%n<(low-top+n)%n?1:-1
  banks.set(s,b)
  return b
}

export function shoreMap(data,small){
  const N=small?256:512,G=SPAN/CELL,m=SPAN/N
  const bytes=new Uint8Array(N*N*4),tex=new DataTexture(bytes,N,N,RGBAFormat,UnsignedByteType)
  tex.magFilter=tex.minFilter=LinearFilter;tex.needsUpdate=true
  // x, z of the corner, 1/span, and whether there is anything on it.
  const at=new Vector4(1e9,1e9,1/SPAN,0),extra=[]
  let work=null,boxes=null
  const outline=()=>{
    boxes=[]
    data.shapes.forEach(([kind,r],s)=>{
      if(kind!==1)return
      let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity
      for(let k=0;k<r.length;k+=2){a=Math.min(a,r[k]);c=Math.max(c,r[k]);b=Math.min(b,r[k+1]);d=Math.max(d,r[k+1])}
      boxes.push([a*.1,b*.1,c*.1,d*.1,s])
    })
  }
  const pace=function*(n){if(n%4===0)yield}
  function* draw(x0,z0){
    const x1=x0+SPAN,z1=z0+SPAN
    const near=boxes.filter(b=>b[0]<x1&&b[2]>x0&&b[1]<z1&&b[3]>z0).map(b=>({s:b[4],ring:data.shapes[b[4]][1],k:.1}))
      .concat(extra.filter(e=>e.box[0]<x1&&e.box[2]>x0&&e.box[1]<z1&&e.box[3]>z0))
    if(!near.length)return false
    // 1. What is water.
    const wet=new Uint8Array(N*N),cross=[]
    for(const {ring,k} of near){
      const n=ring.length/2
      let lo=Infinity,hi=-Infinity
      for(let i=1;i<ring.length;i+=2){lo=Math.min(lo,ring[i]);hi=Math.max(hi,ring[i])}
      const j0=Math.max(0,Math.ceil((lo*k-z0)/m-.5)),j1=Math.min(N-1,Math.floor((hi*k-z0)/m-.5))
      for(let j=j0;j<=j1;j++){
        const z=(z0+(j+.5)*m)/k
        cross.length=0
        for(let i=0,q=n-1;i<n;q=i++){
          const a=ring[2*i+1],b=ring[2*q+1]
          if(a>z!==b>z)cross.push((ring[2*q]-ring[2*i])*(z-a)/(b-a)+ring[2*i])
        }
        cross.sort((a,b)=>a-b)
        for(let c=0;c+1<cross.length;c+=2){
          const a=Math.max(0,Math.ceil((cross[c]*k-x0)/m-.5)),b=Math.min(N-1,Math.floor((cross[c+1]*k-x0)/m-.5))
          if(b>=a)wet.fill(1,j*N+a,j*N+b+1)
        }
        if(n>60)yield* pace(j)
      }
      yield
    }
    // 2. Distance to dry land (two passes of lower envelopes). The edge of the picture is no shore.
    const far=1e6,d=new Float32Array(N*N)
    for(let i=0;i<N;i++){
      let l=far
      for(let j=0;j<N;j++){const q=j*N+i;l=wet[q]?l+1:0;d[q]=l}
      l=far
      for(let j=N-1;j>=0;j--){const q=j*N+i;l=wet[q]?l+1:0;d[q]=Math.min(d[q],l)}
      yield* pace(i)
    }
    const v=new Int32Array(N),t=new Float32Array(N+1),f=new Float64Array(N)
    for(let j=0;j<N;j++){
      const row=j*N
      let any=false
      for(let i=0;i<N;i++){f[i]=Math.min(far,d[row+i])**2;any||=wet[row+i]}
      if(any){
        let k=0;v[0]=0;t[0]=-Infinity;t[1]=Infinity
        for(let q=1;q<N;q++){
          let s
          do s=(f[q]+q*q-f[v[k]]-v[k]*v[k])/(2*q-2*v[k]);while(s<=t[k]&&k-->0)
          k++;v[k]=q;t[k]=s;t[k+1]=Infinity
        }
        k=0
        for(let q=0;q<N;q++){while(t[k+1]<q)k++;d[row+q]=Math.min(REACH,Math.max(0,Math.sqrt((q-v[k])**2+f[v[k]])-.5)*m)}
      }
      yield* pace(j)
    }
    // 3. The current, on a coarse grid: every bank and every mapped middle line carries it along.
    const fx=new Float32Array(G*G),fz=new Float32Array(G*G),wide=new Float32Array(G*G),step=CELL/m
    const lay=(x,z,u,w,force)=>{
      const ci=(x-x0)/CELL-.5,cj=(z-z0)/CELL-.5
      for(let j=Math.max(0,Math.ceil(cj-6));j<=Math.min(G-1,cj+6);j++)for(let i=Math.max(0,Math.ceil(ci-6));i<=Math.min(G-1,ci+6);i++){
        const e=force/(1+((i-ci)**2+(j-cj)**2)*.7)**2
        fx[j*G+i]+=u*e;fz[j*G+i]+=w*e
      }
    }
    let count=0
    // Middle lines are mapped downstream and come first, then long reaches. A short one
    // whose heights say otherwise follows the water it joins.
    const runs=near.filter(e=>!e.flow&&e.s!==undefined&&channel(e.s)).sort((a,b)=>(b.s>=1808)-(a.s>=1808)||b.ring.length-a.ring.length)
    for(const {s,ring,k} of runs){
      const line=s>=1808&&ring.length===8,n=ring.length/2
      let sign=line?null:downstream(data,s)
      yield
      if(!line&&n<60){
        let same=0
        for(let i=0;i<n;i++){
          const j=(i+1)%n,gi=Math.floor((ring[2*i]*k-x0)/CELL),gj=Math.floor((ring[2*i+1]*k-z0)/CELL)
          if(gi>=0&&gj>=0&&gi<G&&gj<G)same+=sign[i]*((ring[2*j]-ring[2*i])*fx[gj*G+gi]+(ring[2*j+1]-ring[2*i+1])*fz[gj*G+gi])
        }
        if(same<0)sign=sign.map(v=>-v)
      }
      for(let i=0;i<(line?1:n);i++){
        const j=(i+1)%n,x=ring[2*i]*k,z=ring[2*i+1]*k,u=ring[2*j]*k-x,w=ring[2*j+1]*k-z,l=Math.hypot(u,w)
        if(l<.05||Math.max(x,x+u)<x0-30||Math.min(x,x+u)>x1+30||Math.max(z,z+w)<z0-30||Math.min(z,z+w)>z1+30)continue
        const way=line?1:sign[i],steps=Math.ceil(l/4)
        for(let a=0;a<steps;a++)lay(x+u*(a+.5)/steps,z+w*(a+.5)/steps,way*u/l,way*w/l,l/steps)
        if(++count%4===0)yield
      }
    }
    yield
    for(const {ring,k,flow} of near)if(flow)for(let i=0;i<ring.length;i+=2)lay(ring[i]*k,ring[i+1]*k,flow[0],flow[1],20)
    // 4. Half the width: the largest distance to the shore within some 25 m.
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const q=(j/step|0)*G+(i/step|0),e=d[j*N+i]
      if(e>wide[q])wide[q]=e
    }
    yield
    for(let turn=0;turn<4;turn++){
      const from=wide.slice()
      for(let j=0;j<G;j++)for(let i=0;i<G;i++){
        let most=from[j*G+i]
        if(i)most=Math.max(most,from[j*G+i-1]);if(i<G-1)most=Math.max(most,from[j*G+i+1])
        if(j)most=Math.max(most,from[j*G+i-G]);if(j<G-1)most=Math.max(most,from[j*G+i+G])
        wide[j*G+i]=most
      }
      yield
    }
    const next=new Uint8Array(N*N*4),grid=(a,x,z)=>{
      const i=Math.max(0,Math.min(G-1.001,x)),j=Math.max(0,Math.min(G-1.001,z)),u=i|0,w=j|0,p=i-u,q=j-w,k=w*G+u
      return (a[k]*(1-p)+a[k+1]*p)*(1-q)+(a[k+G]*(1-p)+a[k+G+1]*p)*q
    }
    for(let j=0;j<N;j++){
      for(let i=0;i<N;i++){
        const o=(j*N+i)*4,k=j*N+i
        // Half a step of blur takes the stairs out of the slanting banks.
        const e=i&&j&&i<N-1&&j<N-1?(d[k]*4+(d[k-1]+d[k+1]+d[k-N]+d[k+N])*2+d[k-N-1]+d[k-N+1]+d[k+N-1]+d[k+N+1])/16:d[k]
        const gx=(i+.5)/step-.5,gz=(j+.5)/step-.5,u=grid(fx,gx,gz),w=grid(fz,gx,gz),l=Math.hypot(u,w)
        next[o]=Math.round(255*Math.sqrt(Math.min(1,e/REACH)))
        next[o+1]=l>1e-6?Math.round(127.5+127.5*u/l):52
        next[o+2]=l>1e-6?Math.round(127.5+127.5*w/l):230
        next[o+3]=Math.round(255*Math.min(1,grid(wide,gx,gz)/REACH))
      }
      yield* pace(j)
    }
    bytes.set(next);tex.needsUpdate=true
    return true
  }
  // `whole`: a picture is taken at once. `ms`: time to spend.
  function update(p,whole=false,ms=.8){
    const off=Math.max(Math.abs(p[0]-at.x-SPAN/2),Math.abs(p[1]-at.y-SPAN/2))
    if(!work&&off<130)return
    if(!boxes){outline();if(!whole)return}
    if(!work||Math.max(Math.abs(p[0]-work.x-SPAN/2),Math.abs(p[1]-work.z-SPAN/2))>200){
      const x=Math.round(p[0])-SPAN/2,z=Math.round(p[1])-SPAN/2
      work={x,z,steps:draw(x,z)}
    }
    const until=performance.now()+ms
    for(;;){
      const s=work.steps.next()
      if(s.done){at.set(work.x,work.z,1/SPAN,s.value?1:0);work=null;return}
      if(!whole&&performance.now()>until)return
    }
  }
  return {tex,at,update,
    // A body that is not on the map: `ring` in metres [x,z,x,z,...].
    add(ring,flow){
      const xs=ring.filter((_,i)=>!(i&1)),zs=ring.filter((_,i)=>i&1),lo=a=>a.reduce((p,q)=>Math.min(p,q)),hi=a=>a.reduce((p,q)=>Math.max(p,q))
      const e={ring,k:1,flow,box:[lo(xs),lo(zs),hi(xs),hi(zs)]}
      extra.push(e);at.x=1e9;work=null
      return ()=>{const k=extra.indexOf(e);if(k<0)return;extra.splice(k,1);at.x=1e9;work=null}
    }}
}
