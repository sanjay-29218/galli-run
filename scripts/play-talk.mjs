// One look at a talk in the built page: greeting, the way to a place, and by touch size. Pictures into a folder.
//   GALLI_OUT=… node scripts/play-talk.mjs [folder]
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {openBrowser,gameURL} from './headless.mjs'
const out=process.argv[2]??'checks/talk',browser=await openBrowser()
mkdirSync(out,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:720,height:450},deviceScaleFactor:1}),errors=[],shot=name=>page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:82})
  page.setDefaultTimeout(600000);page.on('pageerror',e=>{errors.push(e.message);console.log('FAULT',e.stack)})
  await page.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),process.env.GALLI_QUALITY||'low')
  const began=Date.now(),mark=name=>console.log(Math.round((Date.now()-began)/1000)+' s',name)
  await page.goto(gameURL+'#qa')
  // A busy machine without a graphics chip takes minutes to start: say how far it is. Nothing is drawn meanwhile once that can be told.
  for(let was='';;){
    const [ready,at]=await page.evaluate(()=>{window.__probe?.manualFrames(true);return [!!window.__probe?.talk()?.now,(performance.getEntriesByType('mark').at(-1)?.name??'')+(window.__probe?' probe':'')]})
    if(at!==was)mark(was=at)
    if(ready)break
    assert.deepEqual(errors,[]);await page.waitForTimeout(2000)
  }
  await page.evaluate(()=>document.getElementById('loading')?.remove());mark('talk')
  const step=n=>page.evaluate(n=>{__probe.combatStep(n);return __probe.talk().now.inspect()},n)
  await page.evaluate(()=>{__probe.setTime(9.4,'paused',true);__probe.goto([-318,248],0)})
  const free="w=>w.live&&!w.child&&!w.job&&/^F03|M02|M07|F14/.test(w.kind)"
  for(let k=0;k<20;k++){await step(6);if(await page.evaluate('__probe.walkers().some('+free+')'))break;await page.waitForTimeout(400)}
  mark('street')
  // The nearest person who stands about comes to where the player is.
  await page.evaluate(()=>{
    const {pos}=__probe.pose(),w=__probe.walkers().filter(w=>w.live&&!w.child&&!w.job&&/^F03|M02|M07|F14/.test(w.kind))[0]
    Object.assign(w,{still:true,cross:null,waiting:false,off:0,kerb:0,yaw:2});w.pos=[pos[0]+.6,pos[1]-1.6];w.at=w.pos.slice();w.off2=[0,0];w.shove=[0,0]
  })
  let now=await step(16);console.log('beside',now.beside)
  assert.notEqual(now.beside,null);await shot('talk-offer')
  await page.keyboard.press('i');now=await step(10);console.log(now.talk?.name,now.talk?.en,now.talk?.answers);assert.ok(now.talk);await shot('talk-hello')
  await page.keyboard.press('1');await step(2);await page.keyboard.press('1');now=await step(14);console.log(now.talk.ne,now.talk.en);assert.match(now.talk.en,/metres/);await shot('talk-way');mark('way')
  await page.setViewportSize({width:390,height:780});await step(3);await shot('talk-phone');mark('phone')
  await page.keyboard.down('w');await step(70);await page.keyboard.up('w');now=await step(2);assert.equal(now.talk,null)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
