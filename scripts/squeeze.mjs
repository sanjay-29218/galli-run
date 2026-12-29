// Reorders bytes so that gzip finds more; the way back is src/shuffle.js.
import {gzipSync} from 'node:zlib'
import {MAGIC,unshuffle,rings,ringSizes} from '../src/shuffle.js'

export const gz=b=>gzipSync(b,{level:9})
const words=(b,Type)=>new Type(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
function filter(b,mode,stride){
  if(mode===0)return b
  const n=b.length/stride|0,used=n*stride,out=Buffer.alloc(b.length)
  let q=b
  if(mode>1){
    const Type=mode===2?Uint32Array:Uint16Array,a=words(b.subarray(0,used),Type),d=new Type(a.length),k=stride/Type.BYTES_PER_ELEMENT
    for(let i=0;i<a.length;i++){
      const step=a[i]-(i<k?0:a[i-k])
      d[i]=mode===2?(step|0)<<1^(step|0)>>31:(step<<16>>16)<<1^(step<<16>>31)
    }
    q=Buffer.from(d.buffer)
  }
  for(let k=0,p=0;k<stride;k++)for(let i=0,last=0;i<n;i++){
    const v=q[i*stride+k]
    out[p++]=mode===1?v-last&255:v
    last=v
  }
  b.copy(out,used,used)
  return out
}
function read(b,count){
  const v=new Uint32Array(count)
  for(let i=0,p=0;i<count;i++){
    let k=1,q
    do{q=b[p++];v[i]+=(q&127)*k;k*=128}while(q>127)
  }
  return v
}
// Outlines as differences from a guess (`rings` in src/shuffle.js), two planes a stream.
function outlines(b,count,corners){
  const ring=Int32Array.from(read(b,count),v=>v>>>1^-(v&1)),planes=ringSizes(corners).map(n=>Buffer.alloc(n*2)),at=planes.map(()=>0)
  rings(corners,ring,(s,i,guess)=>{
    const d=ring[i]-guess,v=d<0?-2*d-1:2*d,o=at[s]++
    if(v>65535)throw Error('An outline steps too far')
    planes[s][o]=v;planes[s][o+planes[s].length/2]=v>>8
  })
  return Buffer.concat(planes)
}
function numbers(b,count,stride){
  const v=read(b,count)
  const out=[]
  for(let a=0;a<stride;a++)for(let k=0;k<4;k++){
    const plane=Buffer.alloc(Math.ceil((count-a)/stride))
    for(let i=a,j=0;i<count;i+=stride)plane[j++]=v[i]>>>8*k
    out.push(plane)
  }
  return Buffer.concat(out)
}
// `sections` cover the bytes in order: {size, tries:[[mode,stride]...], count}. Sections of one
// `kind` (all positions, say) are laid out alike; the smallest layout is kept.
export function squeeze(bytes,sections){
  bytes=Buffer.from(bytes.buffer??bytes,bytes.byteOffset??0,bytes.byteLength)
  const kinds=new Map()
  let at=0
  for(const s of sections){
    s.data=bytes.subarray(at,at+=s.size)
    const k=s.kind??s;if(!kinds.has(k))kinds.set(k,[]);kinds.get(k).push(s)
  }
  if(at!==bytes.length)throw Error('Sections cover '+at+' of '+bytes.length)
  for(const group of kinds.values()){
    let best=Infinity
    for(const how of [[0,1],...group[0].tries??[]]){
      const done=group.map(s=>how[0]===5?outlines(s.data,s.count,s.corners):how[0]===4?numbers(s.data,s.count,how[1]):filter(s.data,...how)),size=gz(Buffer.concat(done)).length
      if(size<best){best=size;group.forEach((s,i)=>{s.how=how;s.out=done[i]})}
    }
  }
  const list=Buffer.from(JSON.stringify(sections.map(s=>s.how[0]>3?[...s.how,s.size,s.count]:[...s.how,s.size])))
  const head=Buffer.alloc(8);head.writeUInt32LE(MAGIC,0);head.writeUInt32LE(list.length,4)
  const out=Buffer.concat([head,list,...sections.map(s=>s.out)])
  if(!bytes.equals(unshuffle(out)))throw Error('Squeezed data does not come back whole')
  return out
}
// data/valley.bin: a header, then columns of variable-length numbers.
export function squeezeMap(b){
  const start=4+b.readUInt32LE(0),{columns}=JSON.parse(b.toString('utf8',4,start))
  let at=start,where,corners
  return squeeze(b,[{size:start},...columns.map(([name,count,size])=>{
    if(name==='corners'){where=at;corners=read(b.subarray(at,at+size),count)}
    at+=size
    return {size,count,corners,tries:name==='ring'?[[5,where]]:[[4,1],[4,2]]}
  })])
}
export function squeezeGLB(b){
  const start=28+b.readUInt32LE(12),{bufferViews}=JSON.parse(b.toString('utf8',20,start-8)),out=[{size:start}]
  let at=0
  for(const v of [...bufferViews].sort((a,b)=>(a.byteOffset??0)-(b.byteOffset??0))){
    const o=v.byteOffset??0
    if(o>at)out.push({size:o-at})
    out.push({size:v.byteLength,tries:v.byteStride?[[1,v.byteStride],[2,v.byteStride]]:v.target?[[3,2],[3,6]]:[]})
    at=o+v.byteLength
  }
  if(start+at<b.length)out.push({size:b.length-start-at})
  return squeeze(b,out)
}
// The cabins (bakeCockpit in src/cockpit.js): five streams for each mesh.
export function squeezeCabins(b){
  const start=4+b.readUInt32LE(0),out=[],info=JSON.parse(b.toString('utf8',4,start))
  const sizes=info.flatMap(([,i,n])=>[['index',i*2],['pos',n*6],['norm',n*3],['rgb',n*3],['finish',n+n%2]])
  out.push({size:b.length-sizes.reduce((n,s)=>n+s[1],0)})
  const tries={index:[[3,2],[3,6]],pos:[[3,6],[1,6]],norm:[[1,3]],rgb:[[1,3]],finish:[]}
  for(const [kind,size] of sizes)out.push({kind,size,tries:tries[kind]})
  return squeeze(b,out)
}
// Three levels of every carving, base64 in assets/runtime/carvings.js, bytes here.
export function squeezeCarvings(json){
  const list=[],parts=[],sections=[]
  for(const [name,levels] of Object.entries(json))levels.forEach(([n,text],lod)=>{
    const b=Buffer.from(text,'base64')
    list.push([name,lod,n,b.length]);parts.push(b)
    sections.push({kind:'mesh',size:n*12,tries:[[1,12],[3,12]]},{kind:'index',size:b.length-n*12,tries:[[3,2],[3,6]]})
  })
  const text=JSON.stringify(list),head=Buffer.from(text+' '.repeat((4-text.length%4)%4)),size=Buffer.alloc(4)
  size.writeUInt32LE(head.length,0)
  return squeeze(Buffer.concat([size,head,...parts]),[{size:4+head.length},...sections])
}
// The baked tiles of the start square (scripts/bake-start.mjs).
export function squeezeTiles(b){
  const len=b.readUInt32LE(0),base=4+len+3&~3,cuts=[]
  for(const t of JSON.parse(b.toString('utf8',4,4+len))){
    const add=(kind,o,size)=>{if(o>=0&&size)cuts.push([kind,base+o,size])}
    add('pos',t.posOff,t.n*12);add('shade',t.shadeOff,t.n*3);add('tile',t.tileOff,t.n);add('uv',t.uvOff,t.n*8);add('bend',t.bendOff,t.n*4)
    add('rise',t.srOff,t.n*4);add(t.u32?'index4':'index2',t.idxOff,t.ic*(t.u32?4:2));add('walls',t.wallsOff,t.wallsLen*4)
  }
  const tries={pos:[[2,12]],shade:[[1,3]],tile:[[1,1]],uv:[[2,8],[1,8]],bend:[],rise:[[2,4]],index4:[[2,4],[2,12]],index2:[[3,2],[3,6]],walls:[[2,4]]}
  const out=[];let at=0
  for(const [kind,o,size] of cuts.sort((a,b)=>a[1]-b[1])){
    if(o>at)out.push({kind:'gap',size:o-at})
    out.push({kind,size,tries:tries[kind]});at=o+size
  }
  if(at<b.length)out.push({size:b.length-at})
  return squeeze(b,out)
}
