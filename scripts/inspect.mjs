// Captures every view mode, weather and map at once: node scripts/inspect.mjs outDir
process.env.GALLI_GPU??='metal'
const {openBrowser,capturePage}=await import('./headless.mjs')
const dir=process.argv[2]??'checks',b=await openBrowser()
const go=(p,at)=>p.evaluate(at=>{document.querySelector('#action').click();return window.__probe.sample(at)},at)
const shots={
  street:async p=>{await go(p,130);await p.keyboard.press('c')},
  roof:async p=>{await go(p,130);await p.keyboard.press('c');await p.keyboard.press('c')},
  rain:async p=>{await go(p,300);await p.locator('[data-weather=rain]').dispatchEvent('click')},
  night:async p=>{await go(p,300);await p.evaluate(()=>window.__probe.light(1,0))},
  map:async p=>{await go(p,130);await p.keyboard.press('m')},
  mobilemap:async p=>{await go(p,130);await p.keyboard.press('m')},
  landscape:async p=>{await go(p,130)}
}
const size={mobilemap:[390,844],landscape:[844,390]}
const todo=Object.entries(shots)
try{
  await Promise.all([0,1,2].map(async()=>{
    for(let job;job=todo.shift();){
      const [name,run]=job,p=await capturePage(b,...(size[name]??[1280,800]))
      await run(p);await p.waitForTimeout(1500);await p.screenshot({path:`${dir}/${name}.png`});await p.close()
    }
  }))
}finally{await b.close()}
