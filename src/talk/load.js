// People to talk to come after Play, as the pack `talk` (src/talk/game.js). Until it is here `now` is null.
export function talks(context){
  const box={now:null}
  box.ready=(async()=>{
    const bytes=await globalThis.galliInflate(await globalThis.galliBlob('talk'))
    const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}))
    try{box.now=(await import(url)).talker(context)}finally{URL.revokeObjectURL(url)}
  })().catch(error=>console.warn('Nobody to talk to',error))
  return box
}
