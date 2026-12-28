// Microsoft Rocketbox, MIT (see LICENSE-ROCKETBOX.md). The FBX skeleton
// uses the same local Biped axes as the converted avatars. Only the root
// differs: bake Bip01 into the pelvis and convert centimetres to metres.
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js'
import {AnimationMixer,LoopOnce,Quaternion,Vector3} from 'three'
import {readFileSync} from 'node:fs'
import {MeshoptSimplifier} from 'meshoptimizer'

export function running(doc,sex){
  const root=doc.getRoot(),buffer=root.listBuffers()[0]
  for(const [name,file] of [['run','neutral'],['sprint','fast_01']]){
    const data=readFileSync(new URL('./'+sex[0]+'_run_'+file+'.max.fbx',import.meta.url))
    const rig=new FBXLoader().parse(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
    const clip=rig.animations[0],mixer=new AnimationMixer(rig)
    const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
    action.clampWhenFinished=true
    const frames=Math.round(clip.duration*30)
    const times=Float32Array.from({length:frames+1},(_,i)=>clip.duration*i/frames)
    const input=doc.createAccessor().setType('SCALAR').setArray(times).setBuffer(buffer)
    const anim=doc.createAnimation(name)
    const keys=[]
    function track(node,path,sample){
      const size=path==='rotation'?4:3
      const values=new Float32Array(size*times.length)
      const output=doc.createAccessor().setType('VEC'+size).setArray(values).setBuffer(buffer)
      const sampler=doc.createAnimationSampler().setInput(input).setOutput(output)
      anim.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(sampler))
      keys.push(i=>sample().toArray(values,i*size))
    }
    for(const n of root.listNodes()){
      const bone=rig.getObjectByName(n.getName().replaceAll(' ','_'))
      if(!bone||!/^Bip01 (Pelvis|Spine\d?|Neck|Head|[LR] (Thigh|Calf|Foot|Toe0|Clavicle|UpperArm|Forearm|Hand|Finger\d+))$/.test(n.getName()))continue
      if(n.getName()==='Bip01 Pelvis'){
        track(n,'translation',()=>bone.getWorldPosition(new Vector3()).multiplyScalar(.01))
        track(n,'rotation',()=>bone.getWorldQuaternion(new Quaternion()))
      }else track(n,'rotation',()=>bone.quaternion)
    }
    times.forEach((t,i)=>{mixer.setTime(t);for(const write of keys)write(i)})
  }
}

// Share the vertex buffers and textures across all distances. Only ship extra
// index buffers. The last set has very few triangles, even on the silhouette.
export function levels(doc){
  for(const mesh of doc.getRoot().listMeshes()){
    for(const p of mesh.listPrimitives()){
      const pos=p.getAttribute('POSITION'),verts=new Float32Array(3*pos.getCount())
      for(let i=0;i<pos.getCount();i++)verts.set(pos.getElement(i,[]),i*3)
      const src=Uint32Array.from(p.getIndices().getArray())
      for(const ratio of [.44,.14]){
        const [idx]=MeshoptSimplifier.simplify(src,verts,3,Math.floor(src.length*ratio/3)*3,.06,['Permissive','RegularizeLight'])
        const lod=p.clone().setIndices(p.getIndices().clone().setArray(Uint16Array.from(idx)))
        mesh.addPrimitive(lod)
      }
    }
  }
}

// One level of curved midpoint subdivision on the face only. The two
// endpoint tangent planes determine the bulge. Suppress it on sharp folds
// (lips, ear canal) and bound displacement in quantised model space.
// Keep duplicate seam vertices, skin weights, normals and all expression deltas.
export function refineFace(p){
  const position=p.getAttribute('POSITION'),normal=p.getAttribute('NORMAL')
  const count=position.getCount(),edges=[],seen=new Map(),indices=[]
  const midpoint=(i,j)=>{
    const key=Math.min(i,j)*count+Math.max(i,j)
    if(!seen.has(key)){seen.set(key,count+edges.length);edges.push([i,j])}
    return seen.get(key)
  }
  // The F012 lip hoop has its own round silver UV island. Drop both sides
  // before subdivision, leaving the actual lips and expression deltas intact.
  const hoop=p.getMaterial().getName()==='f012_head'
  const uv=p.getAttribute('TEXCOORD_0')
  const old=p.getIndices().getArray()
  for(let k=0;k<old.length;k+=3){
    const a=old[k],b=old[k+1],c=old[k+2]
    if(hoop){
      const [u,v]=uv.getElement(a,[])
      if(Math.hypot(u-.3635,v-.842)<.045)continue
    }
    const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a)
    indices.push(a,ab,ca,ab,b,bc,bc,c,ca,ca,ab,bc)
  }
  p.getIndices().setArray(Uint16Array.from(indices))
  const attributes=new Set([...p.listAttributes(),...p.listTargets().flatMap(t=>t.listAttributes())])
  const joints=p.getAttribute('JOINTS_0'),weights=p.getAttribute('WEIGHTS_0')
  for(const attr of attributes){
    const src=attr.getArray(),array=new src.constructor((count+edges.length)*attr.getElementSize())
    array.set(src);attr.setArray(array)
  }
  function vector(attr,i){return new Vector3().fromArray(attr.getElement(i,[]))}
  edges.forEach(([a,b],i)=>{
    const at=count+i,delta=vector(position,b).sub(vector(position,a))
    const n=vector(normal,a),m=vector(normal,b)
    const offset=n.clone().multiplyScalar(-n.dot(delta)).addScaledVector(m,m.dot(delta))
    offset.multiplyScalar(n.dot(m)>.68?.125:0).clampLength(0,.0018)
    position.setElement(at,vector(position,a).addScaledVector(delta,.5).add(offset).toArray())
    normal.setElement(at,n.add(m).normalize().toArray())
    const mix=new Map()
    for(const k of [a,b]){
      const ids=joints.getElement(k,[]),w=weights.getElement(k,[])
      ids.forEach((id,j)=>mix.set(id,(mix.get(id)||0)+w[j]))
    }
    const best=[...mix].sort((a,b)=>b[1]-a[1]).slice(0,4)
    const total=best.reduce((s,e)=>s+e[1],0)
    joints.setElement(at,[0,1,2,3].map(j=>best[j]?.[0]??0))
    // Quantise the residual into the dominant influence. Independent
    // rounding produces sums of 254/256, a visible error at face scale.
    const parts=[0,1,2,3].map(j=>Math.round((best[j]?.[1]??0)/total*255))
    parts[0]=255-parts[1]-parts[2]-parts[3]
    weights.setElement(at,parts.map(v=>v/255))
    for(const attr of attributes){
      if(attr===position||attr===normal||attr===joints||attr===weights)continue
      const y=attr.getElement(b,[])
      attr.setElement(at,attr.getElement(a,[]).map((x,j)=>(x+y[j])*.5))
    }
  })
}
