// The shops, homes and own vehicles come as a script of their own after Play (scripts/build.mjs).
import {gunzipSync} from 'fflate'
export async function openEconomy(kit){
  const packed=await window.galliBlob('economy')
  if(!packed)return null
  const code=window.DecompressionStream?await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():gunzipSync(packed)
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
  try{return (await import(url)).economy(kit)}finally{URL.revokeObjectURL(url)}
}
