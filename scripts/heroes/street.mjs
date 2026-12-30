// Take one picture of each player in the running game, on the street where a new game starts.
//   GALLI_OUT=…/game-pokhara.html node scripts/heroes/street.mjs outDir city [quality]
import {mkdirSync} from 'node:fs'
import {openBrowser,capturePage} from '../headless.mjs'
import {defaults,encodeStyle} from '../../src/characters/profile.js'
const [out='checks/heroes/pictures',city='kathmandu',quality='high']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const browser=await openBrowser()
try{
  for(const [id,name] of [['hero','man'],['heroHood','woman']]){
    const context=await browser.newContext({viewport:{width:960,height:620}})
    await context.addInitScript(s=>localStorage.setItem('galli-settings',s),JSON.stringify({character:id,quality,avatars:{[id]:encodeStyle(defaults(id))}}))
    const p=await capturePage({newPage:()=>context.newPage()},960,620,false,true)
    await p.waitForFunction(id=>__probe.character()===id,id)
    await p.waitForTimeout(3000)
    const at=await p.evaluate(()=>{
      const g=__probe,{pos:[x,z],y,heading:h}=g.pose()
      g.manualFrames(true);g.setTime(10,'paused',true);g.setWeather({rain:0,cloud:.15,fog:0},true)
      const eye=(a,d,up)=>[x+Math.sin(h+a)*d,y+up,z-Math.cos(h+a)*d]
      g.look(eye(-.42,2.7,1.5),[x,y+1.02,z],2)
      return {x,y,z,h}
    })
    // The finer model follows once the camera is near.
    await p.waitForFunction(()=>__probe.scene().getObjectByName('coat')?.geometry?.index.count/3>16000,null,{timeout:90000}).catch(()=>console.log('light model only'))
    await p.evaluate(({x,y,z,h})=>{
      window.paintView=true
      __probe.look([x+Math.sin(h-.42)*2.7,y+1.5,z-Math.cos(h-.42)*2.7],[x,y+1.02,z],1)
    },at)
    await p.screenshot({path:`${out}/${city}-${name}.jpg`,quality:90})
    console.log(city,name,at)
    await context.close()
  }
}finally{await browser.close()}
