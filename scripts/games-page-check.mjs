// One short look at every game in the built page: it opens, starts, runs without an error, and
// leaves the street as it was. The page is stepped by hand, so that a slow renderer draws only
// the pictures that are kept. They go to checks/games.
//   node scripts/games-page-check.mjs [football kite carrom badminton thamel]
import assert from 'node:assert/strict'
import {openBrowser,gameURL} from './headless.mjs'
const began=Date.now(),say=(...a)=>console.log(((Date.now()-began)/1000).toFixed(0)+' s',...a)
const b=await openBrowser(),faults=[],only=process.argv.slice(2)
// [key, held] in turn, with the frames that pass after each.
const plays={
  football:[['KeyW',1,70],['KeyJ',1,1],['KeyJ',0,40]],badminton:[['KeyJ',1,1],['KeyJ',0,34]],carrom:[['Space',1,45],['Space',0,30]],
  kite:[['Space',1,90],['KeyD',1,20]],thamel:[['KeyW',1,330]]
}
try{
  const p=await b.newPage({viewport:{width:640,height:360},deviceScaleFactor:1});p.setDefaultTimeout(600000)
  const fault=t=>{faults.push(t);say('FAULT',t.slice(0,600))}
  p.on('pageerror',e=>fault(String(e.stack??e)));p.on('console',m=>{if(m.type()==='error')fault(m.text())})
  await p.addInitScript(q=>{try{localStorage.setItem('galli-settings',JSON.stringify({quality:q}))}catch{}},process.env.GALLI_QUALITY||'low')
  // The software renderer takes minutes for pictures nobody looks at. Whatever is drawn at the
  // shape of the window is left out until `look` is set; baked textures and shadows are drawn.
  await p.addInitScript(()=>{
    const G=WebGL2RenderingContext.prototype,view=G.viewport,wide=innerWidth/innerHeight;let skip=true;window.look=false
    G.viewport=function(x,y,w,h){skip=Math.abs(w/h-wide)<.02;return view.call(this,x,y,w,h)}
    for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']){const f=G[k];G[k]=function(...a){if(window.look||!skip)return f.apply(this,a)}}
  })
  await p.goto(gameURL+'#qa')
  // A busy machine without a graphics chip may take minutes; say how far the page has come.
  for(let i=0,was='';;i++){
    const [ready,at]=await p.evaluate(()=>[!!window.__probe,performance.getEntriesByType('mark').map(m=>m.name+' '+(m.startTime/1000).toFixed(0)).slice(-3).join(', ')+' | '+(document.querySelector('#loading [role=status]')?.textContent??'')])
    if(at!==was)say(was=at)
    if(ready)break
    assert(!faults.length&&i<400,'the page never opened: '+at);await p.waitForTimeout(3000)
  }
  await p.evaluate(()=>document.getElementById('loading')?.remove());say('page open')
  await p.evaluate(()=>{__probe.manualFrames(true);window.press=(code,down)=>document.getElementById('overlay').dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code,bubbles:true,cancelable:true}))})
  // A few pictures in full, so that whatever builds up over several is there.
  const shot=async name=>{await p.evaluate(()=>{look=true;for(let i=0;i<3;i++)__probe.combatStep(1)});await p.screenshot({path:'checks/games/'+name+'.png'});await p.evaluate(()=>{look=false});say('picture',name)}
  const run=n=>p.evaluate(n=>{__probe.combatStep(n)},n)
  for(const [id,play] of Object.entries(plays)){
    if(only.length&&!only.includes(id))continue
    await p.evaluate(id=>{const s=__probe.games().spots.find(p=>p.id===id||p.race===id);__probe.goto(s.stop??s.at,0);return __probe.games().open(id)},id)
    assert.equal(await p.evaluate(()=>__probe.games().now?.on),'card',id+' does not open')
    if(id==='football')await shot('card')
    for(let i=0;i<30&&await p.evaluate(()=>{press('KeyF',1);press('KeyF',0);return __probe.games().now.on})!=='play';i++){await run(6);await p.waitForTimeout(400)}
    assert.equal(await p.evaluate(()=>__probe.games().now.on),'play',id+' does not start');say(id,'started')
    // The streets round a new place stream in over some pictures.
    for(let i=0;i<8;i++)await run(12)
    for(const [code,down,frames] of play){await p.evaluate(([c,d])=>press(c,d),[code,down]);await run(frames)}
    await shot(id)
    say(id,await p.evaluate(()=>document.getElementById('gameBar').textContent),JSON.stringify(await p.evaluate(()=>{const s=__probe.pose(),i=__probe.info().stats;return [s.pos.map(Math.round),s.ride?.kind??null,i.calls,i.tris]})))
    // Later the kite stands lower, over the roofs.
    if(id==='kite'){await p.evaluate(()=>{press('Space',0);press('KeyD',0)});await run(840);await shot('roofs')}
    // The same on a phone held upright, as a layout only.
    if(id==='thamel'){
      const phone=on=>p.evaluate(on=>document.getElementById('stage').classList.toggle('touch',on),on)
      await p.setViewportSize({width:390,height:700});await phone(true);await shot('phone');await phone(false);await p.setViewportSize({width:640,height:360})
    }
    await p.evaluate(()=>{for(const c of ['KeyW','KeyD','Space'])press(c,0);__probe.games().now.leave()})
    assert.equal(await p.evaluate(()=>document.getElementById('stage').classList.contains('playing')),false)
  }
}finally{await b.close()}
assert.deepEqual(faults,[]);console.log('Games open and play.')
