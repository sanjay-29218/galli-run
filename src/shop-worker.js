import {W,H,paint} from './shop-art.js'
const c=new OffscreenCanvas(W,H).getContext('2d',{willReadFrequently:true})
self.onmessage=async({data:{fonts,p}})=>{
  try{
    if(fonts){
      await Promise.all(fonts.map(async([family,src])=>{
        self.fonts.add(await new FontFace(family,src,{weight:family==='Barlow'?'800':'400'}).load())
      }))
      self.postMessage(true)
    }else{
      paint(c,p)
      const pixels=c.getImageData(0,0,W,H).data
      self.postMessage({p,pixels},[pixels.buffer])
    }
  }catch{self.postMessage(false)}
}
