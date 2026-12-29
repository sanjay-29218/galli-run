// Turns the kit's meshes into packs: node pack.mjs <mesh folder> <out folder> <bike>...
// bikes-<name>.glb: <name>_0 split into its moving parts, <name>_1.. for traffic and distance.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {Document,NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS,EXTMeshoptCompression,KHRMeshQuantization} from '@gltf-transform/extensions'
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'
import {gzipSync} from 'node:zlib'
// Triangles of the ridden bike, near traffic, middle and far.
const BUDGET=[44000,9600,2000,300]
await Promise.all([MeshoptSimplifier.ready,MeshoptEncoder.ready,MeshoptDecoder.ready])
const [from,to,...names]=process.argv.slice(2)
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
const PARTS=['body','fork','wheel_F','wheel_R','kickstand']
function read(path){
  const b=readFileSync(path),n=b.readUInt32LE(0),h=JSON.parse(b.subarray(4,4+n))
  let o=4+n
  const take=(A,c)=>{const a=new A(b.buffer.slice(b.byteOffset+o,b.byteOffset+o+c*A.BYTES_PER_ELEMENT));o+=c*A.BYTES_PER_ELEMENT;return a}
  return {...h,P:take(Float32Array,h.v*3),N:take(Float32Array,h.v*3),U:take(Float32Array,h.v*2),L:take(Uint8Array,h.v*4),I:take(Uint32Array,h.t*3)}
}
// Collapse edges until the level fits. Normals and the look of a surface count as
// much as its outline; every material and moving part keeps its own border.
function fit(m,most){
  if(m.t<=most)return m
  const A=new Float32Array(m.v*5)
  for(let i=0;i<m.v;i++){A.set(m.N.subarray(i*3,i*3+3),i*5);A[i*5+3]=m.L[i*4+2]/255;A[i*5+4]=m.U[i*2]+m.U[i*2+1]}
  let [I]=MeshoptSimplifier.simplifyWithAttributes(m.I,m.P,3,A,5,[.012,.012,.012,.01,.02],null,most*3,1,['Prune'])
  // The far bike is a few pixels tall: its outline is all that counts.
  if(I.length>most*3.3)[I]=MeshoptSimplifier.simplifyWithAttributes(m.I,m.P,3,A,5,[.001,.001,.001,0,0],null,most*3,1,['Prune','Permissive'])
  if(I.length>most*3.3&&most<1000)[I]=MeshoptSimplifier.simplifySloppy(m.I,m.P,3,null,most*3,1)
  console.log('  ',m.name,m.q,m.t,'→',I.length/3)
  return {...m,I,t:I.length/3}
}
for(const name of names){
  const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene()
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
  doc.createExtension(KHRMeshQuantization).setRequired(true)
  const meta=JSON.parse(readFileSync(`${from}/${name}.json`))
  function mesh(m,part,origin=[0,0,0]){
    let tri=[]
    for(let i=0;i<m.I.length;i+=3)if(part<0||m.L[m.I[i]*4+1]===part)tri.push(m.I[i],m.I[i+1],m.I[i+2])
    if(!tri.length)return null
    const map=new Map(),order=[]
    tri=tri.map(i=>{let k=map.get(i);if(k===undefined){k=order.length;map.set(i,k);order.push(i)}return k})
    const n=order.length,P=new Int16Array(n*3),N=new Int16Array(n*3),U=new Uint16Array(n*2),L=new Uint8Array(n*4)
    order.forEach((v,k)=>{
      for(let c=0;c<3;c++){P[k*3+c]=Math.round((m.P[v*3+c]-origin[c])*1e4);N[k*3+c]=Math.round(m.N[v*3+c]*511)*64}
      for(let c=0;c<2;c++)U[k*2+c]=Math.round(Math.min(1,Math.max(0,m.U[v*2+c]))*65535)
      for(let c=0;c<4;c++)L[k*4+c]=m.L[v*4+c]
    })
    const acc=(type,a,norm=false)=>doc.createAccessor().setType(type).setArray(a).setNormalized(norm).setBuffer(buffer)
    return doc.createMesh().addPrimitive(doc.createPrimitive().setIndices(acc('SCALAR',n>65535?new Uint32Array(tri):new Uint16Array(tri)))
      .setAttribute('POSITION',acc('VEC3',P)).setAttribute('NORMAL',acc('VEC3',N,true)).setAttribute('TEXCOORD_0',acc('VEC2',U,true)).setAttribute('_LOOK',acc('VEC4',L)))
  }
  const hero=fit(read(`${from}/${name}-0.mesh`),BUDGET[0]),nodes={}
  PARTS.forEach((p,i)=>{
    const at=meta.pivots[p]??[0,0,0],parent=p==='wheel_F'?nodes.fork:null
    const node=doc.createNode(p).setTranslation(at.map((v,c)=>v-(parent?.getTranslation()[c]??0)))
    const g=mesh(hero,i,at);if(g)node.setMesh(g)
    ;(parent?parent:scene).addChild(node);nodes[p]=node
  })
  for(const q of [1,2,3])if(existsSync(`${from}/${name}-${q}.mesh`))scene.addChild(doc.createNode(name+'_'+(q-1)).setMesh(mesh(fit(read(`${from}/${name}-${q}.mesh`),BUDGET[q]),-1)))
  const bytes=await io.writeBinary(doc),file=`${to}/bikes-${name}.glb`
  writeFileSync(file,bytes)
  console.log(file,bytes.length,'bytes,',gzipSync(bytes,{level:9}).length,'gzipped')
}
