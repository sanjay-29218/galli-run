import {farmland} from './land.js'
import {facets,rise,terrainOn} from './terrain.js'
import {dressing,dressed} from './dressing.js'
import {Box3,BufferAttribute,BufferGeometry,Mesh,Sphere,Vector3,Frustum,Matrix4,ShapeUtils,Vector2} from 'three'
import {streetVisibility,tiledMesh} from './street-visibility.js'
import {Batch,ringPoints} from './batch.js'
import {building,farHouse,oldTown} from './houses.js'
import {roadway,localWires,streetSigns} from './streets.js'
import {sites} from './landmarks/index.js'
import {TILE as SIZE} from './valley.js'
export {Batch}
// Lawn, water, woods, fields, playgrounds: [surface, tint, height, metres per repeat].
const LAND=[[45,0xffffff,.018,2.5],[44,0xffffff,.03,1],[62,0xffffff,.014,3],[63,0xffffff,.01,3],[46,0xf0e6d6,.022,2.5]]
const BIG=256
function visibleBox(frustum){return frustum.intersectsBox(this.geometry.boundingBox)}
function unpackBaked(buf){
  if(!buf)return null
  const len=new DataView(buf).getUint32(0,true)
  const list=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,len)))
  const base=(4+len+3)&~3,map=new Map()
  for(const e of list)map.set(e.key,e)
  return {buf,base,map}
}
function hydrateMesh(baked,e,mat){
  const {buf,base}=baked,g=new BufferGeometry(),n=e.n
  g.setAttribute('position',new BufferAttribute(new Float32Array(buf,base+e.posOff,n*3),3))
  g.setAttribute('shade',new BufferAttribute(new Uint8Array(buf,base+e.shadeOff,n*3),3,true))
  g.setAttribute('tile',new BufferAttribute(new Uint8Array(buf,base+e.tileOff,n),1))
  g.setAttribute('uv',new BufferAttribute(new Float32Array(buf,base+e.uvOff,n*2),2))
  g.setAttribute('bend',new BufferAttribute(new Float32Array(buf,base+e.bendOff,n),1))
  if(e.srOff>=0)g.setAttribute('siteRise',new BufferAttribute(new Float32Array(buf,base+e.srOff,n),1))
  const idx=e.u32?new Uint32Array(buf,base+e.idxOff,e.ic):new Uint16Array(buf,base+e.idxOff,e.ic)
  g.setIndex(new BufferAttribute(idx,1))
  const b=e.box,box=g.boundingBox=new Box3(new Vector3(b[0],b[1],b[2]),new Vector3(b[3],b[4],b[5]))
  g.boundingSphere=box.getBoundingSphere(new Sphere())
  const mesh=new Mesh(g,mat)
  mesh.matrixAutoUpdate=false
  mesh.intersectsFrustum=visibleBox
  return mesh
}
// The city around the player: full houses close by, plain ones to the edge of sight, and
// whole 256 m tiles of simple houses behind them. `small` trims all of that on phones.
export function createCity(scene,distant,material,data,index,small=false,crops=material,prebaked=null) {
  const baked=terrainOn?unpackBaked(prebaked):null
  streetSigns(material)
  const dress=dressing(material,small),farms=farmland(data,index,small)
  const nearby=small?7:17,famous=small?42:70,far=small?120:165
  const keep=small?70:110,frustum=new Frustum(),m=new Matrix4(),sphere=new Sphere(new Vector3())
  const visibility=streetVisibility()
  const blocks=new Map(),tiles=new Map(),cache=new Set()
  let tick=0,visible=0,built=0,peak=0
  const inView=(x,y,z,r)=>{sphere.center.set(x,y+rise(x,z),z);sphere.radius=r*1.06;return frustum.intersectsSphere(sphere)}
  function block(i,j){
    const key=(i+4096)*8192+j+4096
    let c=blocks.get(key)
    if(!c){
      if(blocks.size>4000)for(const [k,b] of blocks)if(!b.mesh)blocks.delete(k)
      c={i,j,cx:(i+.5)*SIZE,cz:(j+.5)*SIZE,mesh:null,lod:-1,last:0,rad:47,near:sites.some(s=>Math.floor(s[0]/SIZE)===i&&Math.floor(s[1]/SIZE)===j)?famous:nearby}
      const list=data.tile(i,j);c.count=list.length||+(farms.enclosed(i,j)||dressed(i,j)||index.lanesIn(i,j).some(l=>l.k>=2))
      for(const [ring] of list)for(let k=0;k<ring.length;k+=2)c.rad=Math.max(c.rad,Math.hypot(ring[k]*.1-c.cx,ring[k+1]*.1-c.cz)+5)
      blocks.set(key,c)
    }
    return c
  }
  // Bucket land shapes by 256 m tile AABB so triangulation and terrain clipping
  // happen only for tiles actually visited, preserving exact polygon order.
  const shapeTiles=new Map(),clipped=terrainOn?new Array(data.shapes.length):null,plain=terrainOn?null:new Batch()
  for(let s=0;s<data.shapes.length;s++){
    const [kind,r]=data.shapes[s]
    if(kind===3)continue // cropped directly into the underlying parcels
    if(plain){
      const ps=ringPoints(r),faces=ShapeUtils.triangulateShape(ps.map(p=>new Vector2(...p)),[])
      const [id,c,h,scale]=LAND[kind]
      plain.flat(ps,h,c,id,faces.flat(),scale)
      continue
    }
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
    for(let k=0;k<r.length;k+=2){
      const x=r[k],z=r[k+1]
      if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z
    }
    const i0=Math.floor(x0*.1/BIG),i1=Math.floor(x1*.1/BIG),j0=Math.floor(z0*.1/BIG),j1=Math.floor(z1*.1/BIG)
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      const key=i+','+j
      let list=shapeTiles.get(key)
      if(!list)shapeTiles.set(key,list=[])
      list.push(s)
    }
  }
  if(plain)distant.add(plain.finish(material))
  function* ground(t){
    const hit=baked?.map.get('G:'+t.i+','+t.j)
    if(hit){
      const mesh=hydrateMesh(baked,hit,hit.cutout?crops:material)
      const parts=hit.parts.map(p=>({bit:p.bit,start:p.start,end:p.end,bounds:new Box3(new Vector3(...p.min),new Vector3(...p.max))}))
      return tiledMesh(mesh,parts,null,visibility)
    }
    const b=new Batch(),n=BIG/SIZE,key=t.i+','+t.j
    for(const s of shapeTiles.get(key)??[]){
      let byTile=clipped[s]
      if(!byTile){
        byTile=clipped[s]=new Map()
        const [kind,r]=data.shapes[s],ps=ringPoints(r),faces=ShapeUtils.triangulateShape(ps.map(p=>new Vector2(...p)),[])
        const [id,c,h,scale]=LAND[kind]
        for(let f=0;f<faces.length;f++){
          facets(faces[f].map(i=>ps[i]),poly=>{
            const k=Math.floor((poly[0][0]+poly[1][0]+poly[2][0])/(3*BIG))+','+Math.floor((poly[0][1]+poly[1][1]+poly[2][1])/(3*BIG))
            let list=byTile.get(k)
            if(!list)byTile.set(k,list=[])
            list.push([poly,h,c,id,scale])
          })
          if((f&31)===31)yield
        }
        yield
      }
      for(const [poly,h,c,id,scale] of byTile.get(key)??[]){
        for(let k=2;k<poly.length;k++)b.flat(poly,h,c,id,[0,k-1,k],scale)
      }
    }
    b.part(65536)
    for(let u=0;u<n;u++)for(let v=0;v<n;v++){
      const i=t.i*n+u,j=t.j*n+v
      farms.ground(b,i,j)
      b.subdivide=terrainOn
      roadway(b,i,j,index,data,oldTown,material)
      b.subdivide=false
      b.part(1<<v*n+u)
      yield
    }
    const mesh=b.finish(b.cutout?crops:material)
    if(globalThis.__galliBake&&mesh)mesh.userData.bake={key:'G:'+t.i+','+t.j,cutout:!!b.cutout,parts:b.parts}
    return tiledMesh(mesh,b.parts,null,visibility)
  }
  function* houses(t){
    const hit=baked?.map.get('H:'+t.i+','+t.j)
    if(hit){
      const mesh=hydrateMesh(baked,hit,material)
      const parts=hit.parts.map(p=>({bit:p.bit,start:p.start,end:p.end,bounds:new Box3(new Vector3(...p.min),new Vector3(...p.max))}))
      return tiledMesh(mesh,parts,t,visibility)
    }
    const b=new Batch(true),n=BIG/SIZE
    for(let u=0;u<n;u++)for(let v=0;v<n;v++){
      for(const h of data.tile(t.i*n+u,t.j*n+v))farHouse(b,h,0,index)
      b.part(1<<v*n+u)
      yield
    }
    const mesh=b.finish(material)
    if(globalThis.__galliBake&&mesh)mesh.userData.bake={key:'H:'+t.i+','+t.j,cutout:false,parts:b.parts}
    return tiledMesh(mesh,b.parts,t,visibility)
  }
  function* detail(cell,lod){
    const hit=baked?.map.get('B:'+cell.i+','+cell.j+','+lod)
    if(hit){
      const mesh=hydrateMesh(baked,hit,hit.cutout?crops:material)
      const walls=hit.wallsLen?Array.from(new Float32Array(baked.buf,baked.base+hit.wallsOff,hit.wallsLen)):(lod?[]:null)
      drop(cell.mesh,scene)
      cell.walls=walls;cell.mesh=mesh;cell.lod=lod
      if(hit.solidCount!=null)
        mesh.onBeforeRender=(_r,_s,_c,g,mat)=>g.setDrawRange(0,mat.isMeshDepthMaterial?hit.solidCount:Infinity)
      scene.add(mesh);cache.add(cell);built++
      return
    }
    const batch=new Batch(true)
    if(lod)batch.walls=[]
    let count=0
    for(const b of data.tile(cell.i,cell.j)){
      building(batch,b,!!lod,index)
      if(++count%4===0)yield
    }
    const walls=batch.walls
    batch.walls=null
    localWires(batch,index.lanesIn(cell.i,cell.j),index,data,lod,small)
    dress(batch,cell.i,cell.j,lod)
    farms.dress(batch,cell.i,cell.j,lod)
    yield
    const mesh=batch.finish(batch.cutout?crops:material)
    // Swap atomically, keeping the previous LOD and its blockers together.
    drop(cell.mesh,scene)
    cell.walls=walls;cell.mesh=mesh;cell.lod=lod
    if(mesh){
      // Only solid walls cast in the depth override, never whole crop cards.
      const limit=batch.solidCount
      const solidCount=limit!==undefined&&limit<batch.data.length/10?limit:null
      if(solidCount!==null)
        mesh.onBeforeRender=(_r,_s,_c,g,mat)=>g.setDrawRange(0,mat.isMeshDepthMaterial?solidCount:Infinity)
      if(globalThis.__galliBake)mesh.userData.bake={key:'B:'+cell.i+','+cell.j+','+lod,cutout:!!batch.cutout,solidCount,walls}
      scene.add(mesh);cache.add(cell)
    }else{cache.delete(cell);if(lod)cell.count=0}
    built++
  }
  // Hold at most one partial batch per queue. A jump, reversal or a new
  // priority discards only an unfinished batch, never the visible mesh.
  let partial=null,widePartial=null
  function drop(mesh,from){if(mesh){from.remove(mesh);mesh.geometry.dispose()}}
  // `budget` is the time for new blocks in ms, unless everything is wanted at once (`full`).
  // `reach` is how far the houses go; `eye` is the height of the camera.
  function update(camera,p,full,reach,budget=3.2){
    tick++
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    // High up, the simple houses do: full blocks count as further away.
    const lift=Math.max(0,camera.position.y-rise(camera.position.x,camera.position.z)-14)*.9,queue=[],R=Math.ceil((far+60)/SIZE),pi=Math.floor(p[0]/SIZE),pj=Math.floor(p[1]/SIZE)
    visible=0
    for(const c of cache)c.mesh.visible=false
    for(let i=pi-R;i<=pi+R;i++)for(let j=pj-R;j<=pj+R;j++){
      const cell=block(i,j)
      const r=Math.hypot(cell.cx-p[0],cell.cz-p[1],lift)
      if(!cell.count&&r>=cell.near+cell.rad)continue
      if(!(r<cell.rad+21||r<cell.rad+far&&inView(cell.cx,12,cell.cz,cell.rad+7)))continue
      if(cell.mesh)cell.mesh.visible=true
      visible++;cell.last=tick
      const lod=+(r<cell.near+cell.rad+(cell.lod===1?8:0))
      if(cell.lod!==lod)queue.push({cell,lod,score:r+(cell.mesh?94:0)})
    }
    // Wide tiles: ground and roads everywhere in sight, simple houses beyond the blocks.
    const wide=[],W=Math.ceil(reach/BIG)+1,ti=Math.floor(p[0]/BIG),tj=Math.floor(p[1]/BIG),n=BIG/SIZE
    for(const t of tiles.values())t.seen=false
    for(let i=ti-W;i<=ti+W;i++)for(let j=tj-W;j<=tj+W;j++){
      const cx=(i+.5)*BIG,cz=(j+.5)*BIG,r=Math.max(0,Math.hypot(cx-p[0],cz-p[1])-181)
      if(r>reach)continue
      const key=i+','+j;let t=tiles.get(key)
      if(!t)tiles.set(key,t={i,j,ground:undefined,houses:undefined,mask:0})
      t.seen=inView(cx,10,cz,205);t.last=tick;t.r=r
      if(!t.seen&&r>40)continue
      if(t.ground===undefined)wide.push({t,kind:'ground',score:r})
      if(t.houses===undefined)wide.push({t,kind:'houses',score:r+60})
    }
    queue.sort((a,b)=>a.score-b.score);wide.sort((a,b)=>a.score-b.score)
    const begin=performance.now(),late=()=>!full&&performance.now()-begin>budget
    function stream(w){
      const {kind,t}=w
      if(widePartial?.t!==t||widePartial.kind!==kind)
        widePartial={t,kind,work:kind==='ground'?ground(t):houses(t)}
      do{
        const step=widePartial.work.next()
        if(step.done){
          t[kind]=step.value
          if(step.value)distant.add(step.value)
          if(kind==='houses')built++
          widePartial=null
          return true
        }
      }while(!late())
      return false
    }
    let left=0
    for(const w of wide)if(w.kind==='ground'){
      if(late()||!stream(w))left++
    }
    for(const {cell,lod} of queue){
      if(late()){left++;continue}
      if(partial?.cell!==cell||partial.lod!==lod)partial={cell,lod,work:detail(cell,lod)}
      do{
        if(partial.work.next().done){partial=null;break}
      }while(!late())
      if(partial)left++
    }
    for(const w of wide)if(w.kind==='houses'){
      if(late()||!stream(w))left++
    }
    if(!left)partial=widePartial=null
    for(const [key,t] of tiles){
      if(t.last!==tick&&t.r!==undefined&&Math.hypot((t.i+.5)*BIG-p[0],(t.j+.5)*BIG-p[1])>reach+BIG*1.6){drop(t.ground,distant);drop(t.houses,distant);tiles.delete(key);continue}
      // Simple houses make way for the full blocks that stand by now.
      t.mask=0
      if(t.last===tick)for(let u=0;u<n;u++)for(let v=0;v<n;v++){
        const c=blocks.get((t.i*n+u+4096)*8192+t.j*n+v+4096)
        if(c?.mesh&&c.last===tick)t.mask|=1<<v*n+u
      }
      if(t.ground)t.ground.visible=t.seen
      if(t.houses)t.houses.visible=t.seen&&t.mask!==65535
    }
    if(cache.size>keep)for(const cell of [...cache].sort((a,b)=>a.last-b.last)){
      if(cache.size<=keep||cell.last===tick)break
      drop(cell.mesh,scene);cell.mesh=null;cell.lod=-1;cache.delete(cell)
    }
    peak=Math.max(peak,cache.size)
    return left>0
  }
  return {update,cull:(camera,walkers)=>visibility.cull(camera,cache,walkers),restore:visibility.restore,stats:()=>({visible,active:cache.size,built,peak,tiles:tiles.size,total:data.count})}
}
