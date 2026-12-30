// Is everything drawn where the game says it is? Compares each visible object's place with the
// matrix the graphics chip gets, with crowds, aircraft, traffic police, rides and rain on screen.
//   GALLI_OUT=build.html node scripts/drawn-check.mjs [outDir]
import {mkdirSync} from 'node:fs'
process.env.GALLI_GPU??='metal'
const {openBrowser,capturePage}=await import('./headless.mjs')
const out=process.argv[2];if(out)mkdirSync(out,{recursive:true})
const spots=[['Kalanki',[-2712,1423],0],['Koteshwor',[3995,2296],0,'taxi'],['airport',[4929,571],0],['helipad',[-183,256],.4],['in the air',[-183,256],.4,'heli'],['Boudha',[5228,-1625],0],['start',[-330,262],-1.07,'moto'],['Patan',[1570,3645],0]]
const b=await openBrowser();let bad=0
try{
  const p=await capturePage(b,1000,640,false,true)
  p.on('pageerror',e=>{bad++;console.log(e.message)})
  for(const [name,at,h,kind] of spots){
    await p.evaluate(([at,h,k])=>{const g=__probe;g.setTime(11,'paused',true);g.goto(at,h);if(k)g.mount(k,at,h)},[at,h,kind])
    if(kind)await p.keyboard.down(kind==='heli'?' ':'w')
    await p.waitForTimeout(kind?2200:1400)
    // In software, draw the measured frame in full and keep it for the still.
    if(process.env.GALLI_GPU==='software')await p.evaluate(()=>{window.paintView=true})
    const r=await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>{
      if(window.paintView)__probe.manualFrames(true)
      const wrong=[];let seen=0
      const mul=(a,b)=>{const o=Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
      const walk=(o,world,path)=>{
        if(!o.visible||o.isBone||o.isLight||o.isCamera)return
        const m=o.matrix.clone();if(o.matrixAutoUpdate)m.compose(o.position,o.quaternion,o.scale)
        const mine=mul(world,m.elements),e=o.matrixWorld.elements,name=path+'/'+(o.name||o.type)
        seen++
        const shift=Math.hypot(mine[12]-e[12],mine[13]-e[13],mine[14]-e[14]),turn=Math.max(...[0,1,2,4,5,6,8,9,10].map(i=>Math.abs(mine[i]-e[i])))
        const still=Math.hypot(o.position.x-m.elements[12],o.position.y-m.elements[13],o.position.z-m.elements[14])
        // One picture's movement is allowed: this runs just before the next one is drawn.
        if(shift>1.5||turn>.2||still>1e-3)wrong.push([name,+shift.toFixed(1),+turn.toFixed(2),+still.toFixed(1)])
        for(const c of o.children)walk(c,mine,name)
      }
      const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];walk(__probe.scene(),I,'')
      done({seen,wrong})
    })))
    if(kind)await p.keyboard.up(kind==='heli'?' ':'w')
    if(out)await p.screenshot({path:`${out}/${name}.png`})
    if(process.env.GALLI_GPU==='software')await p.evaluate(()=>{window.paintView=false;__probe.manualFrames(false)})
    if(r.wrong.length)bad++
    console.log((r.wrong.length?'BAD ':'ok  ')+name.padEnd(11),r.seen+' objects',r.wrong.length?r.wrong.length+' misplaced [name, metres off, turn, unused position] '+JSON.stringify(r.wrong.slice(0,8)):'')
  }
}finally{await b.close()}
console.log(bad?bad+' problems':'Everything is drawn where it is')
process.exitCode=bad?1:0
