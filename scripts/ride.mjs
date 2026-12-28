// Rides with real key presses: gets on the nearest bike with E, then checks each
// kind for pose and handling.   node scripts/ride.mjs outDir [--touch]
process.env.GALLI_GPU??='metal'
const {openBrowser,gameURL}=await import('./headless.mjs')
const {mkdirSync}=await import('node:fs')
const dir=process.argv[2],touch=process.argv.includes('--touch'),b=await openBrowser()
mkdirSync(dir,{recursive:true})
async function open(w=1280,h=800){
  const p=await b.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch})
  p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,600))});p.on('pageerror',e=>console.error(e))
  await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe);await p.evaluate(()=>document.getElementById('loading').remove())
  return p
}
const pose=p=>p.evaluate(()=>window.__probe.pose())
const hold=async(p,keys,ms)=>{for(const k of keys)await p.keyboard.down(k);await p.waitForTimeout(ms);for(const k of keys)await p.keyboard.up(k)}
async function street(){
  const p=await open()
  for(let i=0;i<12&&!(await pose(p)).beside;i++)await hold(p,['w'],180)
  console.log('beside',(await pose(p)).beside);await p.screenshot({path:`${dir}/0-beside.png`})
  await p.keyboard.press('e');await p.waitForTimeout(500);const s=await pose(p);console.log('on',s.ride?.kind);await p.screenshot({path:`${dir}/1-on.png`})
  // Off again: the player and the bike must both be back in the street.
  await p.keyboard.press('e');await p.waitForTimeout(400);const o=await pose(p);console.log('off',!o.ride,'beside',o.beside);await p.screenshot({path:`${dir}/2-off.png`});await p.close()
}
async function handling(kind){
  // A long open straight on Pako Sadak.
  const p=await open()
  await p.evaluate(k=>window.__probe.mount(k,[112,304],-2.822),kind);await p.waitForTimeout(500)
  const at=(await pose(p)),[x,z]=at.pos,h=at.heading,f=[Math.sin(h),-Math.cos(h)],r=[Math.cos(h),Math.sin(h)]
  const eye=(a,c,y)=>[x+f[0]*a+r[0]*c,y,z+f[1]*a+r[1]*c]
  for(const [name,a,c,y] of [['side',.2,-2.7,1.2],['front',2.4,1.3,1.4]]){
    await p.evaluate(([e,t])=>window.__probe.look(e,t),[eye(a,c,y),[x,.8,z]]);await p.waitForTimeout(150);await p.screenshot({path:`${dir}/${kind}-${name}.png`})
  }
  await p.evaluate(()=>window.__probe.look(null))
  await p.keyboard.down('w');await p.waitForTimeout(1500);console.log(kind,'after 1.5 s',(await pose(p)).speed.toFixed(1),'m/s')
  await p.keyboard.down('Shift');await p.waitForTimeout(700);await p.screenshot({path:`${dir}/${kind}-boost.png`});await p.keyboard.up('Shift')
  await p.keyboard.down('d');await p.waitForTimeout(350);await p.screenshot({path:`${dir}/${kind}-turn.png`});await p.keyboard.up('d');await p.keyboard.up('w')
  await hold(p,[' '],900);console.log(kind,'after slide',(await pose(p)).speed.toFixed(1),'m/s, fps info',JSON.stringify(await p.evaluate(()=>window.__probe.info().fps)))
  await p.close()
}
// The first key press builds the sounds; it must not freeze the game.
async function audio(){
  const p=await open()
  const wait=await p.evaluate(()=>new Promise(done=>{let worst=0,then=performance.now(),n=0;const f=t=>{worst=Math.max(worst,t-then);then=t;++n<90?requestAnimationFrame(f):done(worst)};requestAnimationFrame(f);setTimeout(()=>dispatchEvent(new KeyboardEvent('keydown',{code:'KeyJ',key:'j'})),300)}))
  await p.keyboard.press('j');await p.waitForTimeout(200);const s=await pose(p);console.log('sound',s.audio,'ready',s.heard,'longest frame',Math.round(wait),'ms');await p.close()
}
async function thumbs(){
  const p=await open(390,844),cdp=await p.context().newCDPSession(p),send=(type,...pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts})
  await p.evaluate(()=>window.__probe.mount('moto',[112,304],-2.822));await p.waitForTimeout(400)
  await send('touchStart',{x:80,y:600,id:1});await send('touchMove',{x:80,y:548,id:1});await p.waitForTimeout(1300)
  await p.screenshot({path:`${dir}/touch-go.png`});console.log('touch',(await pose(p)).speed.toFixed(1),'m/s')
  await send('touchMove',{x:120,y:560,id:1});await p.waitForTimeout(400);await p.screenshot({path:`${dir}/touch-turn.png`});await send('touchEnd')
  await p.close()
}
try{
  if(process.argv.includes('--sound'))await audio()
  else if(touch)await thumbs()
  else{await Promise.all([street(),handling('moto'),handling('cycle')]);await Promise.all([handling('scooter'),handling('cargo')])}
}finally{await b.close()}
