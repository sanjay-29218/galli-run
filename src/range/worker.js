import {studio} from './bake.js'
const work=studio()
onmessage=({data:{id,job}})=>{
  try{
    for(const piece of work(job)){
      const give=[]
      const hand=v=>{if(v?.buffer instanceof ArrayBuffer&&ArrayBuffer.isView(v))give.push(v.buffer);else if(v&&typeof v==='object')for(const o of Object.values(v))hand(o)}
      hand(piece);postMessage({id,piece},[...new Set(give)])
    }
    postMessage({id,done:true})
  }catch(error){postMessage({id,done:true,fault:String(error?.stack??error)})}
}
