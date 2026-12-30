import {gunzipSync} from 'fflate'
import {Batch} from '../batch.js'
import {statue} from '../statues.js'
import {boudhanath} from '../places/boudhanath.js'
// Opens the famous places one can walk into. Runs before the places are listed for drawing.
export async function loadInsides(index){
  const data=await globalThis.galliBlob('insides')
  if(!data)return
  const url=URL.createObjectURL(new Blob([gunzipSync(data)],{type:'text/javascript'}))
  try{
    const {insides,doings}=await import(url)
    const list=insides({statue,centre:boudhanath.at})
    index.enter(list)
    index.courts=(index.courts??[]).concat(list)
    index.visitorSites=(index.visitorSites??index.places).concat(list.filter(p=>p.visitors.length))
    index.doings=doings(list.concat(index.interiors),Batch)
  }finally{URL.revokeObjectURL(url)}
}
