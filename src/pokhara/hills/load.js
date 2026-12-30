// Brings the pack of the hills into the game after Play (part `places` in src/world.js).
import {gunzipSync} from 'fflate'
import {rise} from '../../terrain.js'
import {kit,baked,jumpSite,ring,hangar,strip,stage,MATE} from './index.js'
export {kit}
export async function loadHills(index){
  if(kit.ready)return
  const bytes=await globalThis.galliBlob('hills')
  if(!bytes)return
  const url=URL.createObjectURL(new Blob([gunzipSync(bytes)],{type:'text/javascript'}))
  // Without the sports the town still stands: the places must not wait for this pack in vain.
  try{kit.open((await import(url)).default,index)}catch(e){console.warn('hills',e)}finally{URL.revokeObjectURL(url)}
}
// Also for the checks in Node, which bring the module directly.
kit.open=(hills,index)=>{
  const game={rise,index,baked,site:jumpSite,stage,mate:MATE,ring,hangar,strip,get host(){return kit.host}}
  return kit.ready=hills(game)
}
