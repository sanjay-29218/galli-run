// Relief as a wavelet (CDF 9/7, on whole samples): the coarse bands travel before Play, the
// finer ones after it, and nothing is sent twice. Written by scripts/mountains.mjs.
//
// A pack: uint32 length of a JSON head, the head, then planes of bytes. Head: {grids:[{name,
// cell,x0,z0,w,h,levels,bands:[{level,kind,step,at,n}]}]}. A grid has (w+1) x (h+1) samples; the
// approximation after k halvings is itself a grid of cell*2^k on every 2^k-th sample. Each band
// is its low bytes, then its high bytes, zigzag, so gzip finds the zeros.
const A=-1.586134342,B=-.05298011854,C=.8829110762,D=.4435068522,K=1.230174105
// One line of n samples, whole-sample symmetric at both ends. Even places carry the coarse half.
function forward(s,n){
  const lift=(from,k)=>{for(let i=from;i<n;i+=2)s[i]+=k*((i?s[i-1]:s[1])+(i<n-1?s[i+1]:s[n-2]))}
  lift(1,A);lift(0,B);lift(1,C);lift(0,D)
  for(let i=0;i<n;i++)s[i]*=i&1?K:1/K
}
export function analyse(a,w,h){
  const line=new Float32Array(Math.max(w,h))
  for(let j=0;j<h;j++){for(let i=0;i<w;i++)line[i]=a[j*w+i];forward(line,w);for(let i=0;i<w;i++)a[j*w+i]=line[i]}
  for(let i=0;i<w;i++){for(let j=0;j<h;j++)line[j]=a[j*w+i];forward(line,h);for(let j=0;j<h;j++)a[j*w+i]=line[j]}
}
// Rows are lifted whole, so the second direction runs along the memory too.
export function synthesise(low,w,h,bands){
  const out=new Float32Array(w*h),lw=(w+1)>>1
  for(let j=0;j<h;j++){
    const even=!(j&1),r=j>>1,o=j*w,left=even?low:bands.lh,right=even?bands.hl:bands.hh,m=w>>1
    for(let i=0,k=r*lw;o+i<o+w;i+=2)out[o+i]=left?left[k++]*(even?K*K:1):0
    if(right)for(let i=1,k=r*m;i<w;i+=2)out[o+i]=right[k++]*(even?1:1/K/K)
  }
  const rows=(from,k)=>{
    for(let j=from;j<h;j+=2){
      const o=j*w,p=(j?j-1:1)*w,q=(j<h-1?j+1:h-2)*w
      for(let i=0;i<w;i++)out[o+i]-=k*(out[p+i]+out[q+i])
    }
  }
  rows(0,D);rows(1,C);rows(0,B);rows(1,A)
  for(let j=0;j<h;j++){
    const o=j*w
    for(const [from,k] of [[0,D],[1,C],[0,B],[1,A]]){
      let i=from
      if(!i){out[o]-=2*k*out[o+1];i=2}
      for(;i<w-1;i+=2)out[o+i]-=k*(out[o+i-1]+out[o+i+1])
      if(i===w-1)out[o+i]-=2*k*out[o+i-1]
    }
  }
  return out
}
export function readPack(raw){
  const n=new DataView(raw.buffer,raw.byteOffset).getUint32(0,true)
  const head=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+n))),data=raw.subarray(4+n)
  for(const g of head.grids)for(const b of g.bands)b.data=data
  return head
}
function band(b){
  const out=new Float32Array(b.n),lo=b.data.subarray(b.at,b.at+b.n),hi=b.wide?b.data.subarray(b.at+b.n,b.at+2*b.n):null
  for(let i=0,last=0;i<b.n;i++){
    const z=lo[i]|(hi?hi[i]<<8:0)
    let v=z&1?-(z+1>>1):z>>1
    // The coarsest heights are steps from their neighbour; details rest a little nearer to zero.
    if(b.kind==='ll')out[i]=(last+=v)*b.step
    else if(v)out[i]=(v-Math.sign(v)*.12)*b.step
  }
  return out
}
// Heights of one grid from the packs at hand; `stop` leaves that many of the finest halvings out.
export function decode(packs,name,stop=0){
  const parts=packs.map(p=>p.grids.find(g=>g.name===name)).filter(Boolean),g=parts[0]
  const bands=new Map(parts.flatMap(p=>p.bands).map(b=>[b.level+b.kind,b]))
  let level=g.levels
  const size=(n,k)=>(n>>k)+1
  let a=band(bands.get(level+'ll'))
  while(level>stop&&['hl','lh','hh'].every(k=>bands.has(level+k))){
    const d=Object.fromEntries(['hl','lh','hh'].map(k=>[k,band(bands.get(level+k))]))
    level--
    a=synthesise(a,size(g.w,level),size(g.h,level),d)
  }
  return {name,cell:g.cell<<level,x0:g.x0,z0:g.z0,w:g.w>>level,h:g.h>>level,heights:a,level}
}
