// Bake the four authored resolutions on Linux. Vertex occlusion uses the
// neighbours visible in 20 cosine-weighted directions in a 35 mm voxel grid.
// Reuse the car packer's exact meshopt layout, including the separate glass.
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {passengers,atlas} from './occupants.mjs'
import {Vector3} from 'three'
const [dir,...names]=process.argv.slice(2)
const cell=.035,step=[1,512,512*128]
const key=p=>Math.floor(p.x/cell)+Math.floor(p.y/cell)*step[1]+Math.floor(p.z/cell)*step[2]
function baked(parts,lv){
  const grid=new Set()
  for(const q of parts){
    const [tag,,,p,t]=q
    q.p=p.map(v=>new Vector3(...v))
    if(lv>1||tag%32===6||tag%32===7||tag%32===5||tag>=64)continue
    for(const [a,b,c] of t){
      const v=q.p[a],u=q.p[b],w=q.p[c]
      const n=Math.ceil(Math.max(v.distanceTo(u),v.distanceTo(w),u.distanceTo(w))/(cell*.8))
      const s=new Vector3(),f=new Vector3(),g=new Vector3()
      for(let i=0;i<=n;i++){
        f.lerpVectors(v,u,i/n);g.lerpVectors(v,w,i/n)
        for(let j=0;j<=n-i;j++)grid.add(key(s.lerpVectors(f,g,j/Math.max(1,n-i))))
      }
    }
  }
  const dirs=Array.from({length:20},(_,j)=>{
    const a=j*2.39996,y=(j+.5)/20,r=Math.sqrt(1-y*y)
    return new Vector3(Math.cos(a)*r,y,Math.sin(a)*r)
  })
  const u=new Vector3(),v=new Vector3()
  function ao(p,n){
    if(lv>1)return .92
    let s=0,w=0
    for(const d of dirs){
      const k=n.dot(d),wt=Math.abs(k)
      u.copy(p).addScaledVector(n,.04);v.copy(d).multiplyScalar(k<0?-cell:cell)
      let factor=1
      for(let i=1;i<11;i++){
        u.add(v)
        if(grid.has(key(u))){factor=i/11;break}
      }
      w+=wt;s+=wt*factor
    }
    return .38+.62*s/w
  }
  const out={p:[],n:[],uv:[],r:[],c:[],i:[]}
  for(const q of parts){
    const [tag,pivot,smooth,,tris,color,uv]=q,p=q.p,seen=new Map(),links=p.map(()=>[]),c=Math.cos(smooth)
    const valid=[]
    for(const t of tris){
      const [a,b,h]=t.map(i=>p[i]),n=b.clone().sub(a).cross(v.copy(h).sub(a))
      if(n.lengthSq()<1e-15)continue
      n.normalize();valid.push([t,n])
      for(const i of t)links[i].push(n)
    }
    for(const [t,n] of valid)for(const i of t){
      const N=new Vector3()
      for(const fn of links[i])if(n.dot(fn)>c)N.add(fn)
      N.normalize()
      const id=i+':'+N.toArray().map(x=>Math.round(x*100))
      if(!seen.has(id)){
        seen.set(id,out.p.length/3)
        out.p.push(...p[i].toArray());out.n.push(...N.toArray());out.uv.push(...uv[i]);out.r.push(tag,...pivot)
        out.c.push(...color,tag%32===6?1:ao(p[i],N))
      }
      out.i.push(seen.get(id))
    }
  }
  return out
}
for(const name of names){
  const [meta,src]=JSON.parse(readFileSync(dir+'/'+name+'.json'))
  const geom=JSON.parse(gunzipSync(Buffer.from(src,'base64')))
  const head={...meta,levels:[]},bin=[]
  let offset=0
  for(const [level,parts] of geom.entries()){
    const q=baked(parts,level)
    passengers(q,meta.people??[],level,name==='bijuli')
    const row={level,vertices:q.p.length/3,indices:q.i.length}
    console.log(name,level,q.i.length/3,'triangles')
    if(q.i.length/3>[45000,12000,2500,300][level])throw Error('Too many triangles')
    for(const [k,a] of Object.entries(q)){
      const part=Buffer.from(new (k==='i'?Uint32Array:Float32Array)(a).buffer)
      row[k]=offset;offset+=part.length;bin.push(part)
    }
    head.levels.push(row)
  }
  writeFileSync(dir+'/'+name+'-mesh.json',JSON.stringify(head));writeFileSync(dir+'/'+name+'-mesh.bin',Buffer.concat(bin))
  // The cars CLI expects a raw atlas even for coachwork with modelled seams.
  writeFileSync(dir+'/'+name+'-mesh-detail.raw',Buffer.alloc(2048*2048*3))
}
process.argv=[process.argv[0],process.argv[1],dir,...names.map(n=>n+'-mesh')]
await import('../cars/pack.mjs')
let bytes=0
for(const name of names){
  const file='assets/runtime/cars-'+name+'-mesh.glb'
  copyFileSync(file,dir+'/big-'+name+'.glb')
  bytes+=Math.ceil(gzipSync(readFileSync(file),{level:9}).length/3)*4
}
const art=Buffer.from(JSON.parse(readFileSync(dir+'/art.json')),'base64')
const {size}=await atlas(art).webp({quality:94,alphaQuality:98}).toFile(dir+'/big-art.webp')
console.log('tier 2 base64',bytes+Math.ceil(size/3)*4)
