// Original carvings from scripts/sculpt.mjs. All instances share the city's
// buffers and shaders. Like Batch.box, angle rotates local +X towards +Z.
import carvingsImported from '../assets/runtime/carvings.js'
const cache=new Map()
let carvingsData=carvingsImported
function shell(name,lod){
  const key=name+lod
  if(cache.has(key))return cache.get(key)
  carvingsData??=globalThis.galliBlobSync?.('carvings')
  // Base64 from the source file, plain bytes in the built game.
  const levels=carvingsData[name]
  if(!levels[lod])return shell(name,2)
  const [n,data]=levels[lod],bytes=typeof data==='string'?Uint8Array.from(atob(data),c=>c.charCodeAt(0)):data.slice()
  const mesh={n,pos:new Int16Array(bytes.buffer,0,n*6),normal:new Int8Array(bytes.buffer,0,n*12),indices:new Uint16Array(bytes.buffer,n*12)}
  cache.set(key,mesh)
  return mesh
}
// LOD 0 for individual figures, 1 for groups, 2 for skyline and niche work.
export function statue(batch,name,[x,z],y,angle,scale,tint,id=53,lod=0,relief=false){
  const {n,pos,normal,indices}=shell(name,lod),c=Math.cos(angle),s=Math.sin(angle)
  const mask=id-id%128,palette=[tint,0x392d27,0xe6b654,0xa4482c,0xe3d4b6]
  const v=new Float32Array(n*10),k=scale/8000
  for(let j=0;j<n;j++){
    const i=j*6,h=j*12,p=j*10,X=pos[i]*k,Y=pos[i+1]*k,Z=pos[i+2]*k
    const A=normal[h+6],B=normal[h+7],C=normal[h+8],m=relief?0:normal[h+10]
    const color=palette[m],ao=(normal[h+9]&255)/65025
    v[p]=x+X*c-Z*s;v[p+1]=y+Y;v[p+2]=z+X*s+Z*c
    v[p+3]=(color>>16)*ao;v[p+4]=(color>>8&255)*ao;v[p+5]=(color&255)*ao
    v[p+6]=m===2?56+mask:m?50+mask:id
    v[p+7]=X*.63+Z*.28;v[p+8]=-Y*.54+Z*.14
    const a=A*c-C*s,b=B,d=A*s+C*c,r=1/(Math.abs(a)+Math.abs(b)+Math.abs(d)||1)
    let u=a*r,t=d*r
    if(b<0){const old=u;u=(1-Math.abs(t))*(u<0?-1:1);t=(1-Math.abs(old))*(t<0?-1:1)}
    v[p+9]=1+Math.round((u*.5+.5)*4094)*4096+Math.round((t*.5+.5)*4094)
  }
  const out=batch.data
  for(let j=0;j<indices.length;j++){
    const i=indices[j]*10
    out.push(v[i],v[i+1],v[i+2],v[i+3],v[i+4],v[i+5],v[i+6],v[i+7],v[i+8],v[i+9])
  }
}

// Large courts can emit millions of floats. Repeatedly growing an ordinary
// array to add the figures can cost more than the carving itself. Accumulate
// whole Batch vertices in a typed buffer and pass its used range to finish().
class VertexStream {
  length=0
  constructor(triangles){this.buffer=new Float32Array(30*triangles)}
  push(x,y,z,r,g,b,id,u,v,bend){
    const n=this.length
    if(n===this.buffer.length){
      const more=new Float32Array(n*2)
      more.set(this.buffer)
      this.buffer=more
    }
    const a=this.buffer
    a[n]=x;a[n+1]=y;a[n+2]=z;a[n+3]=r;a[n+4]=g;a[n+5]=b
    a[n+6]=id;a[n+7]=u;a[n+8]=v;a[n+9]=bend
    this.length+=10
  }
}
// A generator lets a large court pause between groups of carvings. Direct
// callers (aircraft survey, first frame) still get the whole thing at once.
export function withStatues(draw,capacity=48000){
  function* steps(batch,detail){
    const stream=detail&&!batch.data.length?new VertexStream(capacity):null
    if(stream)batch.data=stream
    const parts=draw(batch,detail)
    if(parts)yield* parts
    if(stream)batch.data=stream.buffer.subarray(0,stream.length)
  }
  function complete(batch,detail){
    const work=steps(batch,detail)
    while(!work.next().done){}
  }
  return Object.assign(complete,{steps})
}
