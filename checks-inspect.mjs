import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {MeshoptDecoder} from 'meshoptimizer'
import fs from 'node:fs'
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
await MeshoptDecoder.ready
for(const f of process.argv.slice(2)){
 const g=await io.read(f),r=g.getRoot()
 console.log('\n==',f)
 const mats=r.listMaterials()
 for(const t of r.listTextures()){
   const name=t.getName(),img=t.getImage()
   console.log('tex',name,img?.byteLength,t.getMimeType())
   if(process.env.DUMP){fs.mkdirSync('checks/children/tex',{recursive:true});fs.writeFileSync('checks/children/tex/'+f.split('/').pop().replace('.glb','')+'_'+name+'.webp',img)}
 }
 for(const m of r.listMeshes()){
  const p=m.listPrimitives()[0],pos=p.getAttribute('POSITION'),idx=p.getIndices()
  let min=[9,9,9],max=[-9,-9,-9]
  for(let i=0;i<pos.getCount();i++){const v=pos.getElement(i,[]);for(let k=0;k<3;k++){min[k]=Math.min(min[k],v[k]);max[k]=Math.max(max[k],v[k])}}
  console.log('mesh',m.getName(),'mat',p.getMaterial().getName(),'verts',pos.getCount(),'tris',idx.getCount()/3,'min',min.map(x=>+x.toFixed(3)),'max',max.map(x=>+x.toFixed(3)))
  if(process.env.UV&&p.getMaterial().getName().includes('body')){
    const uv=p.getAttribute('TEXCOORD_0');let u0=[9,9],u1=[-9,-9]
    for(let i=0;i<uv.getCount();i++){const v=uv.getElement(i,[]);u0[0]=Math.min(u0[0],v[0]);u0[1]=Math.min(u0[1],v[1]);u1[0]=Math.max(u1[0],v[0]);u1[1]=Math.max(u1[1],v[1])}
    console.log(' uv range',u0,u1)
  }
 }
}
