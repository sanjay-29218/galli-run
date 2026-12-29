// The mouse turns the view without holding a button, as in any game on a computer.
// The browser hides the cursor and hands over the movement (pointer lock). Where that is
// refused, for example inside another page, plain movement turns the view and the sides of
// the window keep turning it.
const TURN=.0023,TILT=.0021
export function mouseLook({overlay,stage,world,fight,keys,riding,busy,pause,changed,notify,enabled,speed}){
  let worked=false,refused=false,asked=false,leaving=false,told=false,edge=0,again=0
  let recapture=false,pending=false,escape=false,escaped=-1e9,later=0
  const locked=()=>document.pointerLockElement===overlay
  const wanted=()=>enabled()&&!busy()
  function turn(dx,dy){
    // Some browsers now and then report one absurd jump.
    const k=speed(),x=Math.max(-180,Math.min(180,dx)),y=Math.max(-180,Math.min(180,dy))
    if(!x&&!y)return
    world.orbit(x*TURN*k,y*TILT*k,true);changed()
  }
  function failed(){
    pending=false
    // Only a refusal straight after a click means that it never works here.
    if(asked&&!worked){refused=true;world.steady=true}
    // Straight after Escape the browser makes a page wait for a second.
    else if(asked&&!again)again=setTimeout(()=>{again=0;capture()},1300)
    asked=false
  }
  function capture(click=false){
    if(!wanted()||!overlay.requestPointerLock||refused)return
    // The Escape that closed the map or a menu is still down. A browser takes the mouse away
    // again on that same press, which would look like the pause key: wait for its release.
    if(!click&&escape&&performance.now()-escaped<1500){clearTimeout(later);later=setTimeout(capture,1500);return}
    // Closing the map can beat the browser's unlock event. Finish that
    // release before asking again, or it looks like a second Escape.
    if(leaving){recapture=true;return}
    // A dialog close and a map close may arrive in the same turn.
    // Two pending grabs can generate two releases and a spurious pause.
    if(locked()||pending)return
    pending=true;asked=click
    try{overlay.requestPointerLock()?.catch?.(failed)}catch{failed()}
  }
  function free(){
    edge=0;recapture=false;clearTimeout(later);later=0
    if(!locked())return
    leaving=true;document.exitPointerLock()
  }
  // Heard only while the cursor is free: a held mouse is let go by the browser itself.
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!locked()){escape=true;escaped=performance.now()}},true)
  document.addEventListener('keyup',e=>{
    if(e.key!=='Escape')return
    escape=false
    if(later){clearTimeout(later);later=0;capture()}
  },true)
  document.addEventListener('pointerlockerror',failed)
  document.addEventListener('pointerlockchange',()=>{
    stage.classList.toggle('looking',locked());world.steady=locked()
    if(locked()){
      pending=false;worked=true;asked=false
      if(busy()){free();return}
      if(!told){told=true;notify('Move the mouse to look around · V shows the cursor · Esc pauses',4200)}
      return
    }
    keys.delete('mouseGuard')
    // Escape frees the mouse before the page hears of it, so that is the pause key here.
    if(!leaving&&document.hasFocus()&&!busy()&&performance.now()-escaped>600)pause()
    leaving=false
    if(recapture){recapture=false;capture()}
  })
  document.addEventListener('mousemove',e=>{
    if(locked())turn(e.movementX,e.movementY)
    else if(refused&&wanted()&&e.target===overlay){
      if(!e.buttons)turn(e.movementX,e.movementY)
      const x=e.clientX/innerWidth
      edge=x<.05?x/.05-1:x>.95?(x-.95)/.05:0
    }else edge=0
  })
  document.addEventListener('mouseleave',()=>{edge=0})
  // Two buttons at once only reach the page as mouse events.
  overlay.addEventListener('mousedown',e=>{
    if(!locked())return
    if(e.button===2){keys.add('mouseGuard');fight.input('guard')}
    else if(e.button===0&&!riding())fight.input('punch')
  })
  overlay.addEventListener('mouseup',e=>{if(e.button===2)keys.delete('mouseGuard')})
  return {
    capture,free,
    get locked(){return locked()},
    chosen(){const on=enabled();stage.classList.toggle('mouseLook',on);world.steady=on&&(locked()||refused);if(!on)free()},
    // Whether this press only takes hold of the mouse.
    press(e){
      if(e.pointerType!=='mouse'||e.button!==0||!wanted()||refused||!overlay.requestPointerLock)return false
      capture(true);return true
    },
    toggle(){if(locked())free();else capture(true)},
    tick(dt){if(edge&&wanted())turn(edge*dt*900,0)}
  }
}
