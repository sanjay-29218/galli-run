// Plays in several places as a person would and takes the player's view.
//   node scripts/play.mjs outDir [name ...]
process.env.GALLI_GPU??='metal'
const {openBrowser,capturePage}=await import('./headless.mjs')
const {mkdirSync}=await import('node:fs')
const {places}=await import('../src/places/index.js')
const [out,...only]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const b=await openBrowser()
const heading=(a,c)=>Math.atan2(c[0]-a[0],a[1]-c[1])
const spots=[...places.map(p=>({name:p.name.split(' ')[0].toLowerCase(),at:p.stops[0],face:heading(p.stops[0],p.at),keys:['w',2500]})),
  {name:'kalanki',at:[-2707,1423],face:0,ride:'moto',keys:['w',6000]},{name:'koteshwor',at:[3995,2296],face:2,ride:'moto',keys:['w',6000]},
  {name:'chabahil',at:[3684,-1540],face:1,ride:'scooter',keys:['w',5000]},{name:'suburb',at:[2900,1700],face:1,keys:['w',4000]}]
try{
  const p=await capturePage(b,1280,800)
  p.on('pageerror',e=>console.log('PAGE ERROR',e.message))
  for(const s of spots){
    if(only.length&&!only.includes(s.name))continue
    await p.evaluate(({at,face,ride})=>{const g=window.__probe;g.goto(at.slice(0,2),face);if(ride)g.mount(ride)},s)
    await p.waitForTimeout(1600);await p.screenshot({path:`${out}/${s.name}-a.png`})
    const before=await p.evaluate(()=>window.__probe.pose())
    await p.keyboard.down(s.keys[0]);await p.waitForTimeout(s.keys[1]);await p.screenshot({path:`${out}/${s.name}-b.png`});await p.keyboard.up(s.keys[0])
    const after=await p.evaluate(()=>({...window.__probe.pose(),fps:window.__probe.info().fps,stats:window.__probe.info().stats}))
    console.log(s.name,'moved',Math.hypot(after.pos[0]-before.pos[0],after.pos[1]-before.pos[1]).toFixed(1),'m, up',(after.y-before.y).toFixed(2),'speed',after.speed.toFixed(1),'fps',after.fps,'draws',after.stats.calls,'tris',after.stats.tris)
    if(s.ride)await p.keyboard.press('e')
  }
}finally{await b.close()}
