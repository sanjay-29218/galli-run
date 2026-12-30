// Pictures of hurt vehicles in the real page, and a list of shader faults if there are any.
//   GALLI_OUT=… node scripts/damage-views.mjs outDir [taxi,bus,…]      Slow without a graphics chip.
import {mkdirSync} from 'node:fs'
import {openBrowser,capturePage} from './headless.mjs'
const out=process.argv[2]??'checks/damage',kinds=(process.argv[3]??'taxi,hatch,bus').split(',')
mkdirSync(out,{recursive:true})
const b=await openBrowser()
let bad=0
try{
  const p=await capturePage(b,+(process.env.W??800),+(process.env.H??500))
  const errors=await p.evaluate(async()=>{
    const q=window.__probe;q.manualFrames(true)
    const t=performance.now()
    while(!q.damage?.()&&performance.now()-t<2e5)await new Promise(r=>setTimeout(r,400))
    return q.damage?.()?null:'damage never arrived'
  })
  if(errors)throw Error(errors)
  await p.addStyleTag({content:'#stage>:not(#world):not(#lower){visibility:hidden!important}'})
  for(const kind of kinds){
    const info=await p.evaluate(kind=>{
      const q=window.__probe,at=[5002,1047]
      q.setTime(10,'paused',true);q.mount(kind,at,0);q.sample(0)
      const d=q.damage();q.step(1);d.tick(1/60,{...q.pose(),ride:q.ride(),speed:0},q.mending)
      d.hurt(.75,1,15);d.hurt(1,.1,9);d.hurt(-.6,1,10)
      d.mine.w.tyres[0]=1;d.mine.w.scratch=[.7,.3,.9,.5];d.mine.w.mud=.5;d.mine.w.panes=[1,0,2,0];d.mine.w.version++
      for(let i=0;i<3;i++)q.combatStep(1)
      return {wound:d.mine.w,pos:q.pose().pos}
    },kind)
    const [x,z]=info.pos,far=kind==='bus'?9:4.4
    for(const [name,dx,dz,h] of [['front',-.75,-1,1.5],['left',-1,.1,1.4]]){
      await p.evaluate(([e,a])=>window.__probe.look(e,a),[[x+dx*far,h,z+dz*far],[x,.75,z]])
      await p.screenshot({path:`${out}/${kind}-${name}.jpg`,type:'jpeg',quality:86})
    }
    console.log(kind,JSON.stringify(info.wound))
  }
  bad=await p.evaluate(()=>{
    const gl=document.getElementById('world').getContext('webgl2');return gl.getError()
  })
  console.log('GL error',bad)
}finally{await b.close()}
