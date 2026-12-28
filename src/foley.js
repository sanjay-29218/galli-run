import encoded from '../assets/runtime/foley.mp3'
import ranges from '../assets/runtime/foley.json'

// Decode once, off the startup path. One track keeps the codec overhead
// down. A sync click in the unused leader accounts for MP3 priming across
// decoders that honour different amounts of gapless metadata.
let pending,speech
export function recordings(){
  return pending??=new Promise(resolve=>setTimeout(resolve,0)).then(async()=>{
    let bytes
    if(encoded){
      const raw=atob(encoded);bytes=new Uint8Array(raw.length)
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
    }else bytes=await globalThis.galliBlob?.('foley')
    return split(bytes,ranges)
  })
}
export function voices(){
  return speech??=Promise.resolve(globalThis.galliBlob?.('voices.json')).then(async manifest=>{
    if(!manifest)return
    const bytes=await globalThis.galliBlob('voices.mp3')
    if(bytes)return split(bytes,JSON.parse(new TextDecoder().decode(manifest)))
  })
}
async function split(bytes,table){
  const ctx=new OfflineAudioContext(1,1,24000)
  const track=await ctx.decodeAudioData(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)),data=track.getChannelData(0)
  let sync=0
  for(let i=1;i<3500;i++)if(Math.abs(data[i])>Math.abs(data[sync]))sync=i
  const out={}
  for(const [name,[offset,n]] of Object.entries(table)){
    const start=offset+sync-1200
    const clip=out[name]=ctx.createBuffer(1,n,24000)
    clip.copyToChannel(data.subarray(start,start+n),0)
  }
  return out
}
