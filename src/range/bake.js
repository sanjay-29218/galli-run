// Everything made from the relief before it can be drawn: meshes, the picture of the surface
// (its lean, folds and openness) and where the sun's shadow stands. Pure sums, run by
// src/range/worker.js, or by the page itself where there is no worker.
import {gunzipSync} from 'fflate'
import {readPack as open,decode} from './codec.js'
import {errors,tiles} from './mesh.js'
import {allowance} from './plan.js'

const readPack=b=>open(b[0]===31&&b[1]===139?gunzipSync(b):b)
// Running means along rows, then columns: the ground's height round about.
function around(H,W,h,r){
  const a=new Float32Array(H.length),out=new Float32Array(H.length),k=1/(2*r+1)
  for(let j=0;j<h;j++){
    const o=j*W;let s=0
    for(let i=-r;i<=r;i++)s+=H[o+Math.max(0,i)]
    for(let i=0;i<W;i++){a[o+i]=s*k;s+=H[o+Math.min(W-1,i+r+1)]-H[o+Math.max(0,i-r)]}
  }
  const sum=new Float64Array(W)
  for(let j=-r;j<=r;j++){const o=Math.max(0,j)*W;for(let i=0;i<W;i++)sum[i]+=a[o+i]}
  for(let j=0;j<h;j++){
    const o=j*W,p=Math.min(h-1,j+r+1)*W,q=Math.max(0,j-r)*W
    for(let i=0;i<W;i++){out[o+i]=sum[i]*k;sum[i]+=a[p+i]-a[q+i]}
  }
  return out
}
// r,g: lean east and south. b: ridge or gully close by. a: summit or valley floor at large.
export function surface({w,h,cell,heights:H}){
  const W=w+1,N=h+1,out=new Uint8Array(W*N*4),byte=v=>v<0?0:v>255?255:v+.5|0
  const close=around(H,W,N,2),wide=around(H,W,N,Math.max(2,Math.round(900/cell)))
  for(let j=0;j<N;j++)for(let i=0;i<W;i++){
    const k=j*W+i,o=k*4
    const dx=(H[i?k-1:k]-H[i<w?k+1:k])/((i&&i<w?2:1)*cell),dz=(H[j?k-W:k]-H[j<h?k+W:k])/((j&&j<h?2:1)*cell)
    const l=127.5/Math.sqrt(1+dx*dx+dz*dz)
    out[o]=byte(127.5+dx*l);out[o+1]=byte(127.5+dz*l)
    out[o+2]=byte(128+(H[k]-close[k])/cell*300)
    out[o+3]=byte(128+(H[k]-wide[k])*.25)
  }
  return out
}
// Meshes of up to `most` cells a side: [x,height*4,z,0] in cells and quarter metres, sorted from
// the city outwards, with a curtain below the outer rims and round the holes for finer grids.
function meshes(grid,E,tile,holes,middle,most){
  const {w,h,cell,x0,z0,heights:H}=grid,W=w+1,groups=new Map()
  const inside=(x,y)=>holes.some(o=>x0+x*cell>=o[0]&&z0+y*cell>=o[1]&&x0+(x+tile)*cell<=o[2]&&z0+(y+tile)*cell<=o[3])
  for(const t of tiles(grid,E,tile,inside)){
    const key=Math.floor(t.x/most)+','+Math.floor(t.y/most)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(t)
  }
  const out=[],slot=new Int32Array(W*(h+1)).fill(-1)
  const lines=[[0,0,w,h],...holes.map(o=>[(o[0]-x0)/cell,(o[1]-z0)/cell,(o[2]-x0)/cell,(o[3]-z0)/cell])]
  // On which of those lines each sample lies, a bit a line.
  const line=new Uint16Array(W*(h+1))
  lines.forEach(([a,b,c,d],n)=>{
    for(let j=b;j<=d;j++){line[j*W+a]|=1<<4*n;line[j*W+c]|=2<<4*n}
    for(let i=a;i<=c;i++){line[b*W+i]|=4<<4*n;line[d*W+i]|=8<<4*n}
  })
  for(const [key,list] of groups){
    const [gx,gy]=key.split(',').map(n=>n*most),n=list.reduce((n,t)=>n+t.index.length/3,0)
    const tri=new Uint32Array(n*3);let at=0
    for(const t of list){tri.set(t.index,at);at+=t.index.length}
    const far=new Float32Array(n),order=new Uint32Array(n)
    for(let i=0;i<n;i++){
      const k=tri[i*3+2],x=x0+k%W*cell-middle[0],z=z0+Math.floor(k/W)*cell-middle[1]
      far[i]=x*x+z*z;order[i]=i
    }
    order.sort((a,b)=>far[a]-far[b])
    let used=new Int16Array(n*4+64),index=new Uint32Array(n*3+64),verts=0,count=0,low=1e9,high=-1e9
    const vertex=(x,y,z)=>{
      if(verts*4+4>used.length){const more=new Int16Array(used.length*2);more.set(used);used=more}
      used[verts*4]=x;used[verts*4+1]=y;used[verts*4+2]=z
      return verts++
    }
    const quarter=v=>Math.max(-32768,Math.min(32767,Math.round(v*4)))
    for(const o of order){
      if(count+21>index.length){const more=new Uint32Array(index.length*2);more.set(index);index=more}
      for(let e=0;e<3;e++){
        const k=tri[o*3+e]
        if(slot[k]<0){
          const v=H[k],i=k%W
          if(v<low)low=v
          if(v>high)high=v
          slot[k]=vertex(i-gx,quarter(v),(k-i)/W-gy)
        }
        index[count++]=slot[k]
      }
      for(let e=0;e<3;e++){
        const a=tri[o*3+e],b=tri[o*3+(e+1)%3]
        if(!(line[a]&line[b]))continue
        const p=vertex(a%W-gx,quarter(H[a]-500),Math.floor(a/W)-gy),q=vertex(b%W-gx,quarter(H[b]-500),Math.floor(b/W)-gy)
        index[count++]=slot[a];index[count++]=p;index[count++]=slot[b];index[count++]=slot[b];index[count++]=p;index[count++]=q
      }
    }
    for(let i=0;i<tri.length;i++)slot[tri[i]]=-1
    out.push({at:[x0+gx*cell,z0+gy*cell],size:most*cell,low:low-500,high,vertex:used.slice(0,verts*4),index:verts>65535?index.slice(0,count):Uint16Array.from(index.subarray(0,count))})
  }
  return out
}
// `job`: {packs:[Uint8Array], grids:[names, finest first], stop, share, middle}. `stop` leaves the
// finest halvings out, `share` below 1 allows larger triangles.
export function* build(job){
  const packs=job.packs.map(readPack),fine=packs.length>1
  const holes=[]
  for(const name of job.grids){
    const grid=decode(packs,name,job.stop??0),{cell,x0,z0,w,h}=grid
    // Tiles keep whole numbers of cells at any fineness.
    const tile=Math.min(128,w&-w,h&-h),most=Math.max(tile,Math.min(512,32768/cell))
    yield {name,cell,x0,z0,w,h,image:surface(grid)}
    yield {name,cell,meshes:meshes(grid,errors(grid,allowance(name,fine,job.share),tile),tile,holes,job.middle,most)}
    holes.push([x0,z0,x0+w*cell,z0+h*cell])
  }
}

// ---- The sun's shadow over the whole country
const half=v=>{
  // Heights as half floats, by hand: no table to build.
  const s=v<0?32768:0;v=Math.abs(v)
  if(v<6.2e-5)return s
  const e=Math.min(15,Math.floor(Math.log2(v)))
  return s|(e+15<<10)|Math.min(1023,(v/2**e-1)*1024)
}
export function shadowField(packs,names,box,cell){
  // Coarse heights of all grids on one lattice.
  const w=Math.round((box[2]-box[0])/cell)+1,h=Math.round((box[3]-box[1])/cell)+1,H=new Float32Array(w*h)
  const list=names.map(n=>decode(packs,n)).reverse()
  for(const {x0,z0,w:gw,h:gh,cell:c,heights} of list)
    for(let j=0;j<h;j++){
      const v=(box[1]+j*cell-z0)/c;if(v<0||v>gh)continue
      const b=Math.min(gh-1,v|0),f=v-b
      for(let i=0;i<w;i++){
        const u=(box[0]+i*cell-x0)/c;if(u<0||u>gw)continue
        const a=Math.min(gw-1,u|0),g=u-a,k=b*(gw+1)+a
        H[j*w+i]=(heights[k]*(1-g)+heights[k+1]*g)*(1-f)+(heights[k+gw+1]*(1-g)+heights[k+gw+2]*g)*f
      }
    }
  const S=new Float32Array(w*h)
  // Up to which height the ground's own relief shades each place, for light from (x,y,z).
  return ([x,y,z])=>{
    const flat=Math.hypot(x,z)||1e-6,wide=Math.abs(x)>=Math.abs(z)
    const long=Math.max(Math.abs(x),Math.abs(z))/flat,run=cell/long
    // Seen from several kilometres up the sun stands a degree higher over its horizon.
    const fall=run*(y/flat+.016),lean=(wide?z/Math.abs(x):x/Math.abs(z))||0
    const n=wide?w:h,m=wide?h:w,step=wide?1:w,side=wide?w:1,up=(wide?x:z)>0
    for(let a=0;a<n;a++){
      const i=up?n-1-a:a,o=i*step,p=(up?i+1:i-1)*step
      for(let b=0;b<m;b++){
        const k=o+b*side
        let s=-9e3
        if(a){
          const v=Math.min(m-1,Math.max(0,b+lean)),c=Math.min(m-2,Math.floor(v)),f=v-c
          s=S[p+c*side]*(1-f)+S[p+(c+1)*side]*f-fall
        }
        S[k]=Math.max(H[k],s)
      }
    }
    const out=new Uint16Array(w*h)
    // Rests on the ground where nothing shades it: put it well below there, so that slopes lit
    // at a slant do not flicker in their own shade.
    for(let k=0;k<S.length;k++)out[k]=half(S[k]>H[k]+2?S[k]:H[k]-240)
    return {w,h,data:out}
  }
}
// Places where a cloud would hang: on slopes near its height, spread over the view.
export function perches(packs,name,{height,apart,count,middle,least}){
  const {x0,z0,w,h,cell,heights:H}=decode(packs,name),W=w+1,found=[]
  const step=Math.max(1,Math.round(1000/cell))
  for(let j=step;j<h-step;j+=step)for(let i=step;i<w-step;i+=step){
    const v=H[j*W+i],x=x0+i*cell,z=z0+j*cell,dx=x-middle[0],dz=z-middle[1],d=Math.hypot(dx,dz)
    if(d<least||Math.abs(v-height)>height*.16)continue
    // The slope must look towards the city and be steep.
    const gx=(H[j*W+i+step]-H[j*W+i-step])/(2*step*cell),gz=(H[(j+step)*W+i]-H[(j-step)*W+i])/(2*step*cell)
    const face=(gx*dx+gz*dz)/d
    if(face>.16)found.push([face*Math.min(1,least*1.6/d)*(.6+.8*Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453%1)),x,v,z])
  }
  found.sort((a,b)=>b[0]-a[0])
  const out=[]
  for(const [,x,y,z] of found){
    if(out.length>=count)break
    if(out.every(o=>Math.hypot(o[0]-x,o[2]-z)>apart))out.push([x,y,z])
  }
  return out
}
// The highest summits, `apart` metres from one another.
export function summits(packs,name,{apart,count}){
  const {x0,z0,w,h,cell,heights:H}=decode(packs,name),W=w+1,all=[]
  for(let j=2;j<h-1;j++)for(let i=2;i<w-1;i++){
    const k=j*W+i,v=H[k]
    if(v>4300&&v>=H[k-1]&&v>=H[k+1]&&v>=H[k-W]&&v>=H[k+W])all.push([v,x0+i*cell,z0+j*cell])
  }
  all.sort((a,b)=>b[0]-a[0])
  const out=[]
  for(const [v,x,z] of all){
    if(out.length>=count)break
    if(out.every(o=>Math.hypot(o[0]-x,o[2]-z)>apart))out.push([x,v,z])
  }
  return out
}
// One request, one or more answers. Kept between calls: the packs and the shadow's lattice.
export function studio(){
  let packs=null,shade=null
  return function*(job){
    if(job.packs)packs=job.packs.map(readPack)
    if(job.box)shade=shadowField(packs,job.grids,job.box,job.cell)
    if(job.do==='build')yield* build(job)
    else if(job.do==='shade')yield {shade:shade(job.sun)}
    else if(job.do==='places')yield {places:{
      clouds:job.clouds.flatMap(c=>perches(packs,c.grid,{...c,middle:job.middle}).map(p=>[...p,c.size])),
      peaks:job.peaks?summits(packs,job.peaks.grid,job.peaks):[]}}
  }
}
