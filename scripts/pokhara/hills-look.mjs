// One short look at the hills in the built page: the way to the platform, a whole jump step by step, then a
// village, a viewpoint board, the raft and the trike. Pictures go to the folder named first.
//   GALLI_CITY=pokhara node scripts/pokhara/hills-look.mjs out [bungee village view raft fly]
import {mkdirSync} from 'node:fs'
import sharp from 'sharp'
import {openBrowser,gameURL} from '../headless.mjs'
import {villages,views,banks} from '../../data/pokhara/hills.js'
const [out,...want]=process.argv.slice(2),on=k=>!want.length||want.includes(k),t0=Date.now(),faults=[]
const log=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(0)+' s',...a)
mkdirSync(out,{recursive:true})
const b=await openBrowser()
try{
  const p=await b.newPage({viewport:{width:640,height:400},deviceScaleFactor:1});p.setDefaultTimeout(1e6)
  p.on('pageerror',e=>{faults.push(String(e));console.error(String(e.stack??e).slice(0,700))})
  p.on('console',m=>['error','warning'].includes(m.type())&&log('console',m.text().slice(0,300)))
  await p.addInitScript(q=>{window.__stepViews=true;try{localStorage.setItem('galli-settings',JSON.stringify({quality:q}))}catch{}},process.env.GALLI_QUALITY||'low')
  await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe,null,{polling:1000});log('page')
  // The town arrives in parts between the pictures: let it, or the bridge has neither gorge nor platform.
  await p.waitForFunction(()=>performance.getEntriesByName('part:places').length,null,{polling:1000});log('places')
  await p.evaluate(()=>{document.getElementById('loading')?.remove();__probe.manualFrames(true);__probe.setTime(9.5,'paused',true)})
  const shot=async name=>{await sharp(await p.screenshot()).jpeg({quality:88}).toFile(out+'/'+name+'.jpg');log(name)}
  const stand=(at,h,pictures=4)=>p.evaluate(([at,h,n])=>{__probe.goto(at,h);for(let i=0;i<n;i++)__probe.tripDraw();const {trip,pos,y}=__probe.tripStep(0);return {trip:!!trip,pos,y}},[at,h,pictures])
  // Picture by picture until something happens, so that camera and figure follow as they do for a player.
  const until=(test,most=900,input={})=>p.evaluate(([test,most,input])=>{const ok=new Function('r','return '+test);let n=0;while(n<most&&__probe.trip()&&!ok(__probe.trip())){__probe.tripStep(2,input);n++}for(let i=0;i<2;i++)__probe.tripDraw();const r=__probe.trip();return r&&{phase:r.phase,y:r.y,vy:r.vy}},[test,most,input])
  if(on('bungee')){
    const {stage:S}=await import('../../src/pokhara/hills/index.js')
    log(await stand(S.at(S.t-9,3.6),S.heading+1.2,5));await shot('1-bridge')
    await stand(S.at(S.t,S.lip-1.7),S.heading);await shot('2-platform')
    await p.keyboard.press('e')
    for(const [name,test] of [['3-harness','r.prep>2.5'],['4-walk','r.phase==="walk"&&r.stride>1.2'],['5-count','r.count>2.2']]){log(await until(test));await shot(name)}
    await until('r.count>=3');await p.keyboard.press('e')
    for(const [name,test] of [['6-fall','r.clock>1'],['7-fast','r.clock>2.1'],['8-low','r.turns===1'],['9-rebound','r.turns===1&&r.clock>5.6'],['10-winch','r.phase==="winch"&&r.vy>3']]){log(await until(test));await shot(name)}
    await until('false',400);log(await p.evaluate(()=>({trip:!!__probe.trip(),...__probe.tripStep(0)})));await shot('11-back')
  }
  if(on('village')){const v=villages[0];await stand(v.stop,Math.atan2(v.at[0]-v.stop[0],v.stop[1]-v.at[1]),5);await shot('20-village')
    await p.evaluate(([x,z])=>__probe.look([x+38,34,z+38],[x,2,z]),v.at);await shot('21-village-above');await p.evaluate(()=>__probe.look(null))}
  if(on('view')){const v=views[1];await stand([v.at[0]-Math.sin(v.turn)*1.6,v.at[1]+Math.cos(v.turn)*1.6],v.turn,5);await shot('30-view')}
  if(on('raft')){await stand(banks[0],0,5);await shot('40-put-in');await p.keyboard.press('e');await until('r.white>.6',900,{throttle:1});await shot('41-rapid')}
  if(on('fly')){const {hangar}=await import('../../src/pokhara/hills/index.js');await p.evaluate(()=>location.reload());await p.waitForFunction(()=>window.__probe,null,{polling:1000});await p.evaluate(()=>{document.getElementById('loading')?.remove();__probe.manualFrames(true);__probe.setTime(9.5,'paused',true)})
    await stand(hangar,0,4);await p.keyboard.press('e');await until('r.time>75',2600);await shot('50-trike')}
  log('faults',faults.length)
  process.exitCode=faults.length?1:0
}finally{await b.close()}
