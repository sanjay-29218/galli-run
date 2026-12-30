// The big map's own script: list, search, card, names and filters. It is kept out of the first
// download and loaded a moment after Play (src/atlas.js). scripts/build.mjs hands it the modules
// named here from the running game instead of packing a second copy of them.
export {placeGuide} from './atlas-guide.js'
export {mapSheet,filters} from './map-draw.js'

import {neighbourhood} from './jobs-story.js'
import {jobBook} from './jobs-book.js'
/*city*/import {saga,sagaBook} from './pokhara/saga/index.js'
/*end*/import {boarding,leave} from './travel.js'
import {other} from './cities.js'

function withTravel(ctx){
  const town=neighbourhood(ctx)
  town.jobs.push(...boarding(ctx))
  return town
}
globalThis.galliChapters?.(/*city*/globalThis.POKHARA?saga(withTravel):/*end*/withTravel,/*city*/globalThis.POKHARA?sagaBook(jobBook):/*end*/jobBook)
const bus=globalThis.document?.getElementById('cityBus')
if(bus){
  bus.textContent='Bus to '+(other()==='pokhara'?'Pokhara':'Kathmandu')
  bus.onclick=()=>leave('bus',other(),globalThis.galliWhere?.().hour)
  bus.hidden=false
}
if(!globalThis.POKHARA)(async()=>{
  const bytes=await globalThis.galliInflate(await globalThis.galliBlob('story')),url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}))
  try{await import(url)}finally{URL.revokeObjectURL(url)}
})().catch(error=>console.error('Left out: story',error))
