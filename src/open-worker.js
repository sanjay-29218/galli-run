import {prepareMap} from './open-map.js'

self.onmessage=({data})=>{
  const result=prepareMap(new Uint8Array(data)),buffers=[]
  function collect(value){
    if(ArrayBuffer.isView(value))buffers.push(value.buffer)
    else if(value&&typeof value==='object')for(const part of Object.values(value))collect(part)
  }
  collect(result)
  self.postMessage(result,buffers)
}
