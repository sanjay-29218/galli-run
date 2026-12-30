import encoded from '../assets/runtime/foley.mp3'
import ranges from '../assets/runtime/foley.json'
import {packNames,packOf} from './field-packs.js'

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
    if(bytes)return split(bytes,ranges)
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

// Each tier-two field clip has its own MP3 frames and signed sample count.
// Trim by the leader rather than trusting the decoder's gapless policy.
export function fieldLibrary(phone=false,read=globalThis.galliBlob){
  const rate=phone?16000:24000,limit=phone?7000000:41000000
  const cache=new Map(),pending=new Map(),missing=new Set()
  // name -> promise of {index, body}; `here` holds those that have arrived, null if refused.
  const packs={},here={}
  const open=name=>packs[name]??=(async()=>{
    try{
      const data=await read?.(name)
      if(!data)return here[name]=null
      const end=4+new DataView(data.buffer,data.byteOffset).getUint32(0,true)
      return here[name]={index:JSON.parse(new TextDecoder().decode(data.subarray(4,end))),body:data.subarray(end)}
    }catch(e){console.warn('Field recordings unavailable',name,e);return here[name]=null}
  })()
  let worst=0
  let bytes=0,clock=0,decoder,queue=Promise.resolve()
  function get(key){
    // Touching a playing loop every frame must not grow the Map's backing store.
    const entry=cache.get(key)
    if(entry){entry.used=++clock;return entry.clip}
  }
  function load(key){
    if(cache.has(key))return Promise.resolve(get(key))
    if(missing.has(key))return Promise.resolve()
    if(pending.has(key))return pending.get(key)
    async function decode(bank){
      const range=bank.index[key]
      const raw=bank.body.subarray(range[0],range[0]+range[1])
      const begin=performance.now()
      decoder??=new OfflineAudioContext(1,1,rate)
      const count=new DataView(raw.buffer,raw.byteOffset).getInt32(0,true)
      const decoding=decoder.decodeAudioData(raw.slice(4).buffer)
      worst=Math.max(worst,performance.now()-begin)
      const track=await decoding,copy=performance.now()
      const data=track.getChannelData(0),scale=rate/24000
      let sync=0
      for(let i=1;i<3300*scale;i++)if(Math.abs(data[i])>Math.abs(data[sync]))sync=i
      const start=sync+Math.round(2400*scale),n=Math.round(Math.abs(count)*scale)
      if(start+n>data.length)throw Error('Short field clip '+key)
      const clip=decoder.createBuffer(1,n,rate)
      clip.copyToChannel(data.subarray(start,start+n),0)
      // Heal any sub-sample discontinuity left by MP3's overlapping frames.
      const a=clip.getChannelData(0)
      if(count>0){
        const delta=a[n-1]-a[0]
        for(let i=0;i<40;i++)a[i]+=delta*(1-i/40)**2
      }else for(let i=0;i<32;i++){a[i]*=i/32;a[n-1-i]*=i/32}
      cache.set(key,{clip,used:++clock});bytes+=n*4
      while(bytes>limit){
        let oldest,when=Infinity
        for(const [name,entry] of cache)if(entry.used<when){oldest=name;when=entry.used}
        bytes-=cache.get(oldest).clip.length*4
        cache.delete(oldest)
      }
      worst=Math.max(worst,performance.now()-copy)
      return clip
    }
    // Decoded one after the other, but a pack still on its way holds up nobody else's.
    const task=open(packOf(key)).then(bank=>{
      if(!bank?.index[key]){missing.add(key);return}
      return queue=queue.then(()=>decode(bank)).catch(e=>{missing.add(key);console.warn('Field recording unavailable',key,e)})
    }).finally(()=>pending.delete(key))
    pending.set(key,task)
    return task
  }
  function request(key){
    if(!pending.has(key)&&!cache.has(key)&&!missing.has(key))load(key)
  }
  // Whether asking for a clip can still bring it within a moment.
  const near=key=>!!here[packOf(key)]?.index[key]&&!missing.has(key)
  return {phone,load,get,request,near,async ahead(){for(const n of packNames){await open(n);await new Promise(r=>setTimeout(r,400))}},get worst(){return worst},get bytes(){return bytes}}
}
