import {prepareMap} from './open-map.js'
import {unshuffle} from './shuffle.js'

self.onmessage=({data})=>{
  const ready=new Map(),result=prepareMap(unshuffle(new Uint8Array(data),ready),ready),buffers=[]
  function collect(value){
    if(ArrayBuffer.isView(value))buffers.push(value.buffer)
    else if(value&&typeof value==='object')for(const part of Object.values(value))collect(part)
  }
  collect(result)
  self.postMessage(result,buffers)
}
