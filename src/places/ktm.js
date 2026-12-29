import {gunzipSync} from 'fflate'
import {statue} from '../statues.js'

// Keep supplementary artwork out of the map, the opening bake and mobile.
export async function loadCourts(index,furnish){
  const data=await globalThis.galliBlob('courtyards')
  if(!data)return
  const url=URL.createObjectURL(new Blob([gunzipSync(data)],{type:'text/javascript'}))
  try{
    const {courts}=await import(url)
    index.courts=courts(statue,index,furnish)
    index.visitorSites=index.places.concat(index.courts.filter(p=>p.visitors))
  }finally{URL.revokeObjectURL(url)}
}
