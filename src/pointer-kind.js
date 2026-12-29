// Finger or mouse: whichever was used last decides which controls are shown. Laptops with a
// touch screen have both. A finger counts at once. A mouse counts when a button goes down or
// when it really moves: browsers report a small mouse move of their own after a touch, and a
// hand can brush the table while the other one is on the glass.
const QUIET=700,TRAVEL=9
export function pointerKind(target,{touch,mouse,now=()=>performance.now()}){
  const fingers=new Set()
  let last=-1e9,moved=0,seen=0,at=null
  const on=(type,fn)=>target.addEventListener(type,fn,{capture:true,passive:true})
  on('pointerdown',e=>{
    if(e.pointerType==='touch'){fingers.add(e.pointerId);last=now();moved=0;at=null;touch()}
    else if(e.pointerType==='mouse'&&!fingers.size&&now()-last>QUIET)mouse()
  })
  const up=e=>{if(e.pointerType==='touch'){fingers.delete(e.pointerId);last=now()}}
  on('pointerup',up);on('pointercancel',up)
  on('pointermove',e=>{
    if(e.pointerType!=='mouse')return
    const t=now(),before=at
    at=[e.clientX,e.clientY]
    if(fingers.size||t-last<=QUIET){moved=0;return}
    if(t-seen>400)moved=0
    seen=t
    // With the mouse in hand the cursor stands still and only the movement is told.
    if(before)moved+=Math.max(Math.hypot(at[0]-before[0],at[1]-before[1]),Math.hypot(e.movementX||0,e.movementY||0))
    if(moved>TRAVEL){moved=0;mouse()}
  })
  // A finger that left the window for good is not reported.
  return {forget(){fingers.clear()}}
}
