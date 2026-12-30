// The crowd's skeletons for Node: the packed avatars without their pictures.
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export async function cast(){
  const models={}
  for(const name of ['M08','F08','M02','F14','male','female']){
    const glb=readFileSync('assets/runtime/'+name+'.glb'),end=20+glb.readUInt32LE(12),json=JSON.parse(glb.subarray(20,end))
    if(json.materials)json.materials=json.materials.map(({name})=>({name}))
    glb.fill(32,20,end);glb.write(JSON.stringify(json),20)
    models[name]=await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'')
  }
  return models
}
