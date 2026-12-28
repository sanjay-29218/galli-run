import {inflateSync} from 'fflate'
import {base,packed} from './shop-map.js'

// Building delta, edge and bay are unsigned varints, then a trade byte
// (bit 4 = upstairs) and zero-terminated UTF-8. Decode names only nearby.
export {base}
const decoder=new TextDecoder()
export const shops=new Map()
let bytes=null
export function initShopData(raw){
  if(bytes||!raw)return
  bytes=raw
  let at=0
  function read(){
    let n=0,k=1,b
    do{b=bytes[at++];n+=(b&127)*k;k*=128}while(b&128)
    return n
  }
  for(let n=0;at<bytes.length;){
    n+=read()
    const i=read(),j=read(),trade=bytes[at++],start=at
    at=bytes.indexOf(0,start)+1
    if(!shops.has(n))shops.set(n,[])
    shops.get(n).push({i,j,k:trade&15,high:!!(trade&16),start,end:at-1})
  }
}
if(packed)initShopData(inflateSync(Uint8Array.fromBase64?Uint8Array.fromBase64(packed):Uint8Array.from(atob(packed),c=>c.charCodeAt(0))))
export const title=r=>decoder.decode(bytes.subarray(r.start,r.end))
