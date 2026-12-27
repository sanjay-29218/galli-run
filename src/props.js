import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {receiveCityShadows} from './sunlight.js'

const REACH=62,CELL=32
// [model, weight, clear space needed from the lane centre, how it stands, radius, cap]
const STREET=[
  ['scooter',9,1.35,'park',.5,9],['moto',7,1.35,'park',.5,8],['cargo',5,1.3,'park',.5,6],['cycle',4,1.15,'lean',.4,5],
  ['cart',5,1.95,'face',.95,4],['cloth',8,1.55,'face',.75,7],['pottery',4,1.5,'face',.75,3],
  ['fruit',6,1.15,'face',.36,12],['sack',7,1.0,'face',.3,14],['pots',4,1.45,'face',.7,4],['flowers',5,.95,'face',.3,12]
]
const TREES=['fig','alder','palm']

// Merge a model into at most two draws: textured surfaces and plain colours.
function flatten(gltf,uniforms){
  const groups=new Map()
  gltf.scene.updateMatrixWorld(true)
  gltf.scene.traverse(o=>{
    if(!o.isMesh)return
    const m=o.material,key=m.map?m.map.uuid:'plain'
    const g=new T.BufferGeometry(),src=o.geometry,n=src.attributes.position.count
    const read=(name,size)=>{
      const out=new Float32Array(n*size),a=src.attributes[name]
      if(a)for(let i=0;i<n;i++)for(let k=0;k<size;k++)out[i*size+k]=a.getComponent(i,k)
      return new T.BufferAttribute(out,size)
    }
    g.setAttribute('position',read('position',3));g.setAttribute('normal',read('normal',3));g.setAttribute('uv',read('uv',2))
    // Some props carry their paint per vertex on top of the texture.
    const color=new Float32Array(n*3),paint=src.attributes.color,base=m.color.toArray()
    for(let i=0;i<n;i++)for(let k=0;k<3;k++)color[i*3+k]=base[k]*(paint?paint.getComponent(i,k):1)
    g.setAttribute('color',new T.BufferAttribute(color,3))
    g.setIndex(src.index?Array.from(src.index.array):[...Array(n).keys()])
    g.applyMatrix4(o.matrixWorld)
    if(!groups.has(key))groups.set(key,{map:m.map,cut:false,parts:[]})
    const group=groups.get(key);group.parts.push(g);group.cut||=m.alphaTest>0||m.transparent
  })
  return [...groups.values()].map(({map,cut,parts})=>{
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:cut?.4:0,side:cut?T.DoubleSide:T.FrontSide})
    return {geometry:mergeGeometries(parts),material:receiveCityShadows(mat,uniforms)}
  })
}
function random(seed){
  let s=seed*2654435761>>>0
  return ()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
}
// Street furniture stands where the mapped walls leave room beside the lane, so
// it never moves or blocks an OpenStreetMap street.
function layout(data,index){
  const cells=new Map()
  const near=(x,z,r)=>{
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
      for(const s of cells.get((Math.floor(x/CELL)+i)+','+(Math.floor(z/CELL)+j))??[])if(Math.hypot(s.x-x,s.z-z)<r+s.r)return true
    return false
  }
  const add=s=>{const k=Math.floor(s.x/CELL)+','+Math.floor(s.z/CELL);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s)}
  const total=STREET.reduce((n,s)=>n+s[1],0)
  for(const lane of index.lanes){
    if(lane.w<2||lane.w>10)continue
    const next=random(lane.id+11),d=Math.sqrt(lane.d2),ux=lane.dx/d,uz=lane.dz/d
    for(let at=1.2+next()*3;at<d-1;at+=lane.k===2?3+next()*6:1.5+next()*3.6){
      const side=next()<.5?-1:1,nx=-uz*side,nz=ux*side
      const x0=lane.a[0]+ux*at,z0=lane.a[1]+uz*at
      let roll=next()*total,item=STREET[0]
      for(const s of STREET){item=s;roll-=s[1];if(roll<0)break}
      const [name,,clear,how,r]=item
      // Walk outward until the wall, then stand just in front of it.
      let gap=0
      for(let o=.5;o<6.2;o+=.15){if(index.inside(x0+nx*o,z0+nz*o,r+.1))break;gap=o}
      if(gap>6){
        // Open square: traders set up just off the lane instead.
        if(how!=='face'||next()<.45)continue
        gap=lane.w*.5+.7+r+next()*2.6
      }
      if(gap<clear)continue
      const x=x0+nx*gap,z=z0+nz*gap,other=index.nearest(x,z)
      if(other&&other.d<clear-.05||near(x,z,r+.15))continue
      const inward=Math.atan2(-nx,-nz)
      const turn=how==='park'?inward+(gap>2.4?.35+next()*.5:1.2+next()*.25)*(next()<.5?-1:1):how==='lean'?inward+Math.PI/2:inward+(next()-.5)*.25
      add({name,x,z,r,turn,scale:name==='fruit'||name==='sack'?1+next()*.25:1,y:index.level(x,z)})
      if((name==='sack'||name==='fruit'||name==='flowers')&&next()<.75){
        const s=(r*2+.08)*(next()<.5?-1:1),x2=x+ux*s,z2=z+uz*s
        if(!index.inside(x2,z2,r)&&index.nearest(x2,z2)?.d>clear-.05&&!near(x2,z2,r*.8))add({name,x:x2,z:z2,r,turn:turn+(next()-.5)*.6,scale:.9+next()*.25,y:index.level(x2,z2)})
      }
    }
  }
  data.trees.forEach(([x,z],i)=>{
    const next=random(i+977),hit=index.nearest(x,z)
    if(index.inside(x,z,.4)||hit&&hit.d<.8)return
    const name=next()<.36?'fig':next()<.85?'alder':'palm'
    add({name,x,z,r:.5,turn:next()*6.28,scale:name==='fig'?.52+next()*.14:.72+next()*.3,y:0})
  })
  return cells
}
export function props(scene,models,uniforms,data,index,small){
  const cells=layout(data,index),kinds={}
  for(const [name,cap] of [...STREET.map(s=>[s[0],s[5]]),...TREES.map(t=>[t,small?8:14])]){
    const max=small?Math.ceil(cap*.6):cap
    kinds[name]={max,meshes:flatten(models[name],uniforms).map(({geometry,material})=>{
      const mesh=new T.InstancedMesh(geometry,material,max)
      mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);return mesh
    })}
  }
  const last=[Infinity,Infinity],m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),v=new T.Vector3(),k=new T.Vector3()
  // Returns true when the set changed, so the cached shadow map can follow.
  return p=>{
    if(Math.hypot(last[0]-p[0],last[1]-p[1])<7)return false
    last[0]=p[0];last[1]=p[1]
    const found=[],n=Math.ceil(REACH/CELL),i0=Math.floor(p[0]/CELL),j0=Math.floor(p[1]/CELL)
    for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const s of cells.get((i0+i)+','+(j0+j))??[]){
      const d=Math.hypot(s.x-p[0],s.z-p[1])
      if(d<REACH*(TREES.includes(s.name)?1.5:1))found.push([d,s])
    }
    found.sort((a,b)=>a[0]-b[0])
    for(const kind of Object.values(kinds))kind.n=0
    for(const [,s] of found){
      const kind=kinds[s.name]
      if(kind.n>=kind.max)continue
      m.compose(v.set(s.x,s.y,s.z),q.setFromAxisAngle(up,s.turn),k.setScalar(s.scale))
      for(const mesh of kind.meshes)mesh.setMatrixAt(kind.n,m)
      kind.n++
    }
    for(const kind of Object.values(kinds))for(const mesh of kind.meshes){mesh.count=kind.n;mesh.visible=kind.n>0;mesh.instanceMatrix.needsUpdate=true}
    return true
  }
}
