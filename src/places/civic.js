import art from './civic-art.js'
import {gunzipSync} from 'fflate'

// Node surveys draw directly. The offline page keeps the same functions after
// Play and loads them before the first place can enter the streaming queue.
export let civic=art,rich=true
export async function loadCivic(small){
  rich=!small
  if(civic)return
  const bytes=await window.galliBlob('civic')
  const url=URL.createObjectURL(new Blob([gunzipSync(bytes)],{type:'text/javascript'}))
  try{civic=(await import(url)).default}finally{URL.revokeObjectURL(url)}
}

export const visitor=([x,z],yaw,type,kind,night=false)=>({x,z,yaw,type,kind,night})
// Freshly painted fronts: near-white plaster stays clean instead of taking the
// black rain streaks of the photographed plaster.
export function limewash(b,...tones){
  const put=b.vert
  b.vert=function(p,y,c,id,u,v,n){
    const i=id===50||id===51?tones.indexOf(c):-1
    // Coloured washes after the first two keep their own tone.
    if(i>=0){id=42;if(i<2)c=i?0xf6f3ed:0xfbfaf6}
    put.call(this,p,y,c,id,u,v,n)
  }
}
