// Bake three of the game's Rocketbox adults into the bus and tempo meshes.
// Use the original skin weights, then thin the posed head and outfit separately.
// This runs offline. No extra skeleton, texture, draw or animation clip at play.
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'
import {Vector3,Matrix4,Quaternion} from 'three'
import sharp from 'sharp'
await Promise.all([MeshoptDecoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
const adults=[],tiles=[]
for(const id of ['hero','heroHood','heroDenim']){
  const root=(await io.read('assets/runtime/'+id+'.glb')).getRoot(),parts=[]
  for(const node of root.listNodes().filter(n=>n.getMesh())){
    const prim=node.getMesh().listPrimitives()[0],skin=node.getSkin(),joints=skin.listJoints()
    const material=prim.getMaterial(),head=material.getName().endsWith('_head')
    // Last two rows of the existing sign sheet. The margin limits mip bleed.
    const size=head?182:146,left=adults.length*340+(head?4:192),top=1920-size/2
    const input=await sharp(material.getBaseColorTexture().getImage()).resize(size,size).removeAlpha().png().toBuffer()
    tiles.push({input,left,top})
    const bind=joints.map((j,i)=>new Matrix4().fromArray(j.getWorldMatrix()).multiply(new Matrix4().fromArray(skin.getInverseBindMatrices().getElement(i,[]))))
    parts.push({prim,joints,bind,head,size,left,top})
  }
  adults.push(parts)
}
// Older cached proofs may still have test lettering in the last two rows.
export const atlas=art=>sharp(art).extract({left:0,top:0,width:1024,height:1792})
  .extend({bottom:256,background:{r:0,g:0,b:0,alpha:0}}).composite(tiles)

const V=(...v)=>new Vector3(...v)
const Y=V(0,1,0),X=V(1,0,0)
const rotate=(axis,a)=>new Quaternion().setFromAxisAngle(axis,a)
const offset=p=>new Matrix4().makeTranslation(p.x,p.y,p.z)
function transform(from,to,q){
  return offset(to).multiply(new Matrix4().makeRotationFromQuaternion(q)).multiply(offset(from.clone().negate()))
}
function pose(joints,standing,id,driver){
  const joint=key=>V(...joints.find(j=>j.getName()==='Bip01 '+key).getWorldTranslation())
  const pelvis=joint('Pelvis'),base=offset(pelvis.clone().negate())
  const torso=transform(pelvis,V(),rotate(X,standing?.28:[.05,.14,-.03][id]))
  const head=joint('Head')
  const face=transform(head,head.clone().applyMatrix4(torso),rotate(Y,standing?-.52:[.16,-.22,.06][id]).multiply(rotate(X,standing?.09:.066)))
  const limbs={}
  for(const side of ['L ','R ']){
    const sign=side==='L '?1:-1
    const aim=(name,next,start,dir)=>{
      const a=joint(side+name),delta=joint(side+next).sub(a)
      const q=new Quaternion().setFromUnitVectors(delta.clone().normalize(),dir.normalize())
      limbs[side+name]=transform(a,start,q)
      return start.clone().add(delta.applyQuaternion(q))
    }
    const arm=joint(side+'UpperArm').applyMatrix4(torso)
    const elbow=aim('UpperArm','Forearm',arm,standing?V(sign*.083,-.258,.066):driver?V(sign*.037,-.231,.183):V(sign*.033,-.26,.095))
    const wrist=aim('Forearm','Hand',elbow,standing?V(sign>0?.167:-.013,sign>0?.154:-.228,sign>0?.009:.006):driver?V(-sign*.044,.141,.201):V(-sign*.107,-.13,.193))
    const palm=joint(side+'Hand'),finger=joint(side+'Finger1')
    limbs[side+'Hand']=transform(palm,wrist,new Quaternion().setFromUnitVectors(finger.sub(palm).normalize(),
      (standing?V(sign>0?.67:-.115,sign>0?-.212:-.514,sign>0?-.108:-.162):V(-sign*.66,-.21,.46)).normalize()))
    if(standing){
      // Rocketbox parents the thighs under a spine node. Keep both lower
      // limbs vertical while the chest leans out above the front step.
      limbs[side+'Thigh']=base
    }else{
      const knee=aim('Thigh','Calf',joint(side+'Thigh').sub(pelvis),V(.02*sign,-.06,.37))
      const ankle=aim('Calf','Foot',knee,V(.014*sign,-.38,-.065))
      limbs[side+'Foot']=transform(joint(side+'Foot'),ankle,rotate(Y,.094*sign))
    }
  }
  return joints.map(j=>{
    for(let n=j;n;n=n.getParentNode()){
      const key=n.getName().slice(6)
      if(limbs[key])return limbs[key]
      if(key==='Head')return face
      if(key==='Spine')return torso
    }
    return base
  })
}

const poses=new Map()
function simplify(id,standing,level,driver){
  const key=[id,standing,level,driver].join('/')
  if(poses.has(key))return poses.get(key)
  const parts=adults[id].map(({head,joints,prim,bind,left,top,size})=>{
    const transforms=pose(joints,standing,id,driver).map((m,i)=>m.clone().multiply(bind[i]))
    const attr=k=>prim.getAttribute(k)
    const count=attr('POSITION').getCount(),pos=new Float32Array(3*count),uv=new Float32Array(2*count)
    for(let i=0;i<count;i++){
      const p=V(...attr('POSITION').getElement(i,[])),j=attr('JOINTS_0').getElement(i,[])
      const weights=attr('WEIGHTS_0').getElement(i,[]),v=V()
      for(let a=0;a<4;a++)if(weights[a])v.addScaledVector(p.clone().applyMatrix4(transforms[j[a]]),weights[a])
      v.toArray(pos,3*i)
      uv.set(attr('TEXCOORD_0').getElement(i,[]),2*i)
    }
    const target=standing?(level?[87,163]:[608,1520]):(level?[44,74]:[155,254])
    const [indices]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(prim.getIndices().getArray()),pos,3,uv,2,[.022,.022],null,
      3*target[head?0:1],1,['Permissive','Prune'])
    const ids=[...new Set(indices)],map=new Map(ids.map((v,i)=>[v,i]))
    const verts=ids.map(i=>V().fromArray(pos,i*3)),normals=ids.map(()=>V()),tris=Array.from(indices,i=>map.get(i))
    for(let i=0;i<tris.length;i+=3){
      const a=tris[i],b=tris[i+1],c=tris[i+2]
      const n=verts[b].clone().sub(verts[a]).cross(verts[c].clone().sub(verts[a])).normalize()
      for(const j of [a,b,c])normals[j].add(n)
    }
    return {head,verts,normals,tris,coords:ids.map(i=>[(left+uv[2*i]*size)/1024,(top+uv[2*i+1]*size)/2048])}
  })
  poses.set(key,parts)
  return parts
}
export function passengers(q,list,level,tempo){
  if(level>1)return
  // Every vertex of a given passenger shares the same visibility threshold.
  // Medium seats three quarters. Ultra fills the remaining empty seats.
  const seated=list.filter(p=>!p[5]&&!p[6]&&!p[7]).length
  let regular=0,overflow=0
  for(const [x,y,z,number,turn,standing,driver,extra] of list){
    const share=driver||standing?0:((extra?seated+overflow++:regular++)+.5)/seated
    const id=standing?(number===1?0:2):number%3
    const scale=standing?.973:tempo?.842:.94,angle=rotate(Y,turn),hip=V(x,y,z)
    for(const {head,verts,normals,tris,coords} of simplify(id,standing,level,driver)){
      const first=q.p.length/3
      for(const i of tris)q.i.push(first+i)
      for(let i=0;i<verts.length;i++){
        const v=verts[i],p=v.clone().multiplyScalar(scale).applyQuaternion(angle).add(hip)
        q.p.push(p.x,p.y,p.z)
        q.n.push(...normals[i].clone().normalize().applyQuaternion(angle).toArray())
        q.c.push(...(head?[.58,.42,.325]:[.65,.58,.53]),.91)
        q.uv.push(...coords[i])
        // Left palm reaches around the rear jamb. Weight only wrist and hand.
        q.r.push(driver?79:standing?16:15,standing?Math.max(0,Math.min(1,(v.x-.337)*6)):share,0,0)
      }
    }
  }
}
