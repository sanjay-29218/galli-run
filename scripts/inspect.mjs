import {openBrowser,capturePage} from './headless.mjs'
const b=await openBrowser()
try{
 const p=await capturePage(b)
 const shot=async(name)=>{await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));await p.screenshot({path:'checks/'+name+'.png'})}
 console.log(await p.evaluate(()=>[window.__probe.info(),window.__probe.ready]))
 await shot('start')
 await p.getByRole('button',{name:'Change camera'}).click()
 await shot('street')
 await p.keyboard.press('c')
 await shot('roof')
 await p.keyboard.press('m')
 await shot('map')
 await p.keyboard.press('m');await p.keyboard.press('r')
 await p.setViewportSize({width:390,height:844});await shot('mobile')
 await p.keyboard.press('m');await shot('mobilemap')
}finally{await b.close()}
