// Prints what each runtime model contains: size, triangles, bones and clips.
import {NodeIO,getBounds} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {MeshoptDecoder} from 'meshoptimizer'
import {readdirSync} from 'node:fs'
await MeshoptDecoder.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
for(const f of readdirSync('assets/runtime').filter(f=>f.endsWith('.glb'))){
  const d=await io.read('assets/runtime/'+f),r=d.getRoot()
  const s=r.listScenes()[0]
  let tris=0;for(const m of r.listMeshes())for(const p of m.listPrimitives())tris+=(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3
  const bb=s?getBounds(s):null
  const fx=v=>v.map(n=>n.toFixed(2)).join(',')
  console.log(f,'tris',tris,'meshes',r.listMeshes().length,'prims',r.listMeshes().flatMap(m=>m.listPrimitives()).length,'mats',r.listMaterials().map(m=>m.getName()+':'+m.getAlphaMode()).join('|'),'skins',r.listSkins().map(s=>s.listJoints().length).join(),bb?fx(bb.min)+' → '+fx(bb.max):'', r.listAnimations().map(a=>a.getName()+'('+a.listChannels().length+')').join(' ').slice(0,500),'tex',r.listTextures().map(t=>t.getSize()?.join('x')+':'+t.getMimeType()).join())
}
