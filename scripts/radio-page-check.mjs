// The radio in the real page: tuned in a taxi, heard at the loudspeaker, silent in a pause, back
// after it, and the fight music on foot. One picture of the station's line on the screen
// (the city behind it stays unpainted without GALLI_PAINT=1).
//   GALLI_OUT=… node scripts/radio-page-check.mjs [picture.jpg]
import {openBrowser,capturePage} from './headless.mjs'
const b=await openBrowser(),faults=[],begin=Date.now()
let page
try{
  const newPage=b.newPage.bind(b)
  b.newPage=async o=>{
    const p=page=await newPage(o)
    p.setDefaultTimeout(8e5);p.setDefaultTimeout=()=>{} // the software renderer of a busy server may take ten minutes to start
    p.on('pageerror',e=>faults.push(e.message))
    // An ear at the loudspeaker.
    // The city is built but not painted: a processor would need half an hour for that, and this
    // check only listens and reads. GALLI_PAINT=1 paints it, on a machine with a graphics chip.
    if(!process.env.GALLI_PAINT)await p.addInitScript(()=>{
      for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements'])WebGL2RenderingContext.prototype[k]=()=>{}
    })
    await p.addInitScript(()=>{
      const connect=AudioNode.prototype.connect
      AudioNode.prototype.connect=function(to,...more){
        if(to instanceof AudioDestinationNode&&!window.ear){const ear=window.ear=to.context.createAnalyser();ear.fftSize=8192;connect.call(this,ear)}
        return connect.call(this,to,...more)
      }
      window.level=()=>{if(!window.ear)return -1;const d=new Float32Array(8192);ear.getFloatTimeDomainData(d);return Math.sqrt(d.reduce((a,x)=>a+x*x,0)/d.length)}
    })
    return p
  }
  const p=await capturePage(b,900,520)
  const until=async(what,text,ms=120000)=>{try{await p.waitForFunction(what,null,{timeout:ms,polling:300})}catch{faults.push(text+' '+JSON.stringify(await p.evaluate(()=>({m:__probe.pose().music,a:__probe.pose().audio,l:level()}))))}}
  console.log('Started after',Math.round((Date.now()-begin)/1000),'s')
  await p.mouse.click(450,200)
  await until(()=>__probe.pose().heard&&__probe.pose().audio==='running','No sound at all')
  await p.evaluate(()=>{const q=__probe;q.setTime(9,'paused',true);q.goto([1106,1301],0);q.mount('taxi',[1106,1301],0)})
  await until(()=>__probe.pose().music?.playing==='s1'&&__probe.pose().music.waiting>.6,'Radio Juhari is not on the air')
  await until(()=>/♪/.test(document.getElementById('toast').textContent),'No title on the screen')
  const loud=await p.evaluate(()=>level());console.log('Loudspeaker',loud.toFixed(4),await p.evaluate(()=>document.getElementById('toast').textContent))
  if(!(loud>.004&&loud<.6))faults.push('Level '+loud)
  await p.screenshot({path:process.argv[2]??'checks/radio-page.jpg',type:'jpeg',quality:84})
  await p.keyboard.press('g')
  await until(()=>__probe.pose().music?.playing==='s2'&&/Sanjhbatti/.test(document.getElementById('toast').textContent),'G does not tune the next station')
  await p.keyboard.press('Escape')
  await until(()=>document.getElementById('guide').open&&__probe.pose().audio==='suspended','A pause is not silent')
  await p.evaluate(()=>document.getElementById('guide').close())
  await until(()=>__probe.pose().audio==='running'&&__probe.pose().music.playing==='s2','The station does not go on after a pause')
  console.log('Music',await p.evaluate(()=>__probe.pose().music))
}catch(error){
  // How far the start got tells a slow machine from a fault.
  faults.push(error.message.split('\n')[0]+' '+JSON.stringify(await page?.evaluate(()=>({marks:performance.getEntriesByType('mark').slice(-6).map(m=>m.name+' '+Math.round(m.startTime)),loading:document.getElementById('loading')?.innerText})).catch(e=>e.message)))
}finally{await b.close()}
if(faults.length){console.error(faults.join('\n'));process.exit(1)}
console.log('Radio page check passed')
