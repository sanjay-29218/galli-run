// Gets into the helicopter at the old town, flies to a famous place, and drives a taxi.
process.env.GALLI_GPU??='metal'
const {openBrowser,capturePage}=await import('./headless.mjs')
const {mkdirSync}=await import('node:fs')
const out=process.argv[2];mkdirSync(out,{recursive:true})
const b=await openBrowser()
try{
  const p=await capturePage(b,1280,800);p.on('pageerror',e=>console.log('PAGE ERROR',e.message));p.on('console',m=>/error|warn/i.test(m.type())&&console.log(m.type(),m.text().slice(0,300)))
  const pose=()=>p.evaluate(()=>{const q=window.__probe.pose(),i=window.__probe.info();return {pos:q.pos.map(v=>Math.round(v)),y:+q.y.toFixed(1),v:+q.speed.toFixed(1),beside:q.beside,ride:q.ride?.kind,agl:q.ride?.agl?.toFixed?.(0),fps:i.fps,slow:i.slow,draws:i.stats.calls,tris:i.stats.tris}})
  const shot=async n=>{await p.screenshot({path:`${out}/${n}.png`});console.log(n,JSON.stringify(await pose()))}
  await p.evaluate(()=>window.__probe.goto([-183,256],.3));await p.waitForTimeout(1200);await shot('heli-1')
  await p.keyboard.press('e');await p.keyboard.down(' ');await p.waitForTimeout(3000);await shot('heli-2')
  await p.keyboard.down('w');await p.waitForTimeout(1500);await p.keyboard.up(' ');await p.waitForTimeout(3500);await shot('heli-3')
  await p.waitForTimeout(5000);await shot('heli-4')
  await p.keyboard.down('a');await p.waitForTimeout(1200);await shot('heli-5');await p.keyboard.up('a');await p.keyboard.up('w')
  await p.keyboard.down('Shift');await p.waitForTimeout(6000);await shot('heli-6');await p.keyboard.up('Shift')
  await p.evaluate(()=>window.__probe.goto([-2707,1423],0));await p.waitForTimeout(500);await p.evaluate(()=>window.__probe.mount('taxi',[-2712,1423],0))
  await p.keyboard.down('w');await p.waitForTimeout(3500);await shot('taxi-1');await p.waitForTimeout(4000);await shot('taxi-2');await p.keyboard.up('w')
  await p.keyboard.down(' ');await p.waitForTimeout(1500);await p.keyboard.up(' ');await p.keyboard.press('e');await p.waitForTimeout(700);await shot('taxi-3')
}finally{await b.close()}
