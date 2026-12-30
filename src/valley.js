import {rowColours} from './houses-row.js'
import {ShapeUtils,Vector2} from 'three'
import {settle} from './towns.js'
// The whole map in one compact binary: a JSON header, then columns of variable-length
// numbers. Buildings stay packed in typed arrays; footprints are unpacked only for the
// 64 m tiles around the player.
export const TILE=64
const zig=n=>n<0?-n*2-1:n*2
export function encode(header,columns){
  const names=Object.keys(columns),parts=names.map(k=>{
    const out=[]
    for(let v of columns[k]){v=zig(v);while(v>127){out.push(v%128+128);v=Math.floor(v/128)}out.push(v)}
    return Uint8Array.from(out)
  })
  const head=new TextEncoder().encode(JSON.stringify({...header,columns:names.map((k,i)=>[k,columns[k].length,parts[i].length])}))
  const out=new Uint8Array(4+head.length+parts.reduce((n,p)=>n+p.length,0))
  new DataView(out.buffer).setUint32(0,head.length,true);out.set(head,4)
  let at=4+head.length
  for(const p of parts){out.set(p,at);at+=p.length}
  return out
}
export function decode(bytes){return openValley(unpack(bytes))}
// Only packed columns cross the worker boundary. In particular, do not clone
// hundreds of thousands of JS arrays or the per-tile lookup functions.
export function unpack(bytes,ready){
  const size=new DataView(bytes.buffer,bytes.byteOffset,4).getUint32(0,true)
  const {columns,...head}=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+size)))
  const col={};let at=4+size
  for(const [name,n,len] of columns){
    const done=ready?.get(at)
    if(done){col[name]=done;at+=len;continue}
    const out=new Int32Array(n)
    for(let i=0,p=at;i<n;i++){
      // Every column fits 31 bits (`encode` would have to write a step of over 10,000 km).
      let b=bytes[p++],v=b&127
      for(let k=7;b>127;k+=7){b=bytes[p++];v|=(b&127)<<k}
      out[i]=v>>>1^-(v&1)
    }
    col[name]=out;at+=len
  }
  const c=col
  // Buildings: `at[n]`..`at[n+1]` are the corners of building n in `xy`, decimetres.
  const count=c.corners.length,start=new Uint32Array(count+1),xy=c.ring
  const first=new Uint32Array(c.tiles.length/2+1)
  for(let n=0;n<count;n++)start[n+1]=start[n]+c.corners[n]
  let n=0,id=0
  const [ti0,tj0,across]=head.grid
  for(let t=0;t<c.tiles.length/2;t++){
    id+=c.tiles[t*2]
    first[t]=n
    const ox=(id%across+ti0)*TILE*10,oz=(Math.floor(id/across)+tj0)*TILE*10
    for(const end=n+c.tiles[t*2+1];n<end;n++){
      let x=ox,z=oz
      for(let j=start[n];j<start[n+1];j++){xy[j*2]=x+=c.ring[j*2];xy[j*2+1]=z+=c.ring[j*2+1]}
    }
  }
  first[c.tiles.length/2]=n
  const tops=c.height,kind=Uint8Array.from(c.info)
  settle(tops,kind,start,xy)
  delete c.corners;delete c.info
  return {head,c,start,first,kind}
}
// Nodes and trees in centimetres, each stored as the step from the one before.
const points=list=>{const out=new Array(list.length/2);let x=0,z=0;for(let i=0;i<out.length;i++){x+=list[i*2];z+=list[i*2+1];out[i]=[x/100,z/100]}return out}
export function streetData(head,c){
  const nodes=points(c.nodes)
  let p=0,last=0
  const roads=new Array(c.road.length/5)
  for(let i=0;i<roads.length;i++){
    const at=i*5,w=c.road[at],name=c.road[at+1],flags=c.road[at+2],n=c.road[at+3],ids=new Array(n)
    for(let j=0;j<n;j++)ids[j]=last+=c.path[p++]
    // [width, name, kind, node ids, open to all, one-way: 1 along the ids, -1 against, 0 both]
    roads[i]=[w/100,head.names[name],flags&7,ids,flags>>3&1,(flags>>4&3)-1]
  }
  return {nodes,roads}
}
export function openValley({head,c,start,first,kind}){
  const {names,grid,...rest}=head,[ti0,tj0,across]=grid
  const {nodes,roads}=streetData(head,c),trees=points(c.trees)
  const count=kind.length,xy=c.ring,tops=c.height,seed=c.seed
  const key=new Map(),seams=new Map()
  for(let t=0,id=0;t<first.length-1;t++){
    id+=c.tiles[t*2]
    // A tile on a survey seam can span several runs, and the made-up houses
    // (scripts/fill-houses.mjs, bit 32 of `kind`) stand in runs behind all others.
    const k=key.get(id)
    if(k===undefined)key.set(id,t)
    else if(seams.has(k))seams.get(k).push([first[t],first[t+1]])
    else seams.set(k,[[first[k],first[k+1]],[first[t],first[t+1]]])
  }
  const shapes=[];let p=0
  for(let i=0;i<c.shape.length;i+=2){
    const ring=new Array(c.shape[i+1]*2);let x=0,z=0
    for(let j=0;j<ring.length;j+=2){ring[j]=x+=c.edge[p++];ring[j+1]=z+=c.edge[p++]}
    shapes.push([c.shape[i],ring])
  }
  const colour=rowColours(first,start,xy,seed)
  const extra=new Map(),made=new Map()
  const slot=(i,j)=>key.get((j-tj0)*across+i-ti0)
  // [ring, triangles, height dm, model type, height source, seed, number, row colour]
  function building(n){
    let b=made.get(n)
    if(b)return b
    const ring=Array.from(xy.subarray(start[n]*2,start[n+1]*2)),pts=[]
    for(let i=0;i<ring.length;i+=2)pts.push(new Vector2(ring[i],ring[i+1]))
    b=[ring,ShapeUtils.triangulateShape(pts,[]).flat(),tops[n],kind[n]&3,kind[n]>>2&3,seed[n],n,colour(n)]
    if(made.size>16000)made.clear()
    made.set(n,b);return b
  }
  const empty=[]
  const ranges=(i,j)=>{
    const t=i<ti0||i>=ti0+across?undefined:slot(i,j)
    return t===undefined?empty:seams.get(t)??[[first[t],first[t+1]]]
  }
  return {...rest,nodes,roads,trees,shapes,count,start,xy,tops,kind,seed,building,ranges,
    // Buildings whose footprint the hand-built places replace stay on the map only.
    hide(n){kind[n]|=16},hidden:n=>kind[n]>>4&1,
    add(list){for(const b of list){const i=Math.floor(b[0][0]/10/TILE),j=Math.floor(b[0][1]/10/TILE),k=i+','+j;b[6]=-1-extra.size;extra.set(k,[...extra.get(k)??[],b])}},
    extras:()=>[...extra.values()].flat(),
    // Everything to draw in one tile.
    tile(i,j){
      const out=[]
      for(const [a,b] of ranges(i,j))for(let n=a;n<b;n++)if(!(kind[n]&16))out.push(building(n))
      return extra.size?[...out,...extra.get(i+','+j)??[]]:out
    }}
}
