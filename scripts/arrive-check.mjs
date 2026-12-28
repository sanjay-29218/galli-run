// When crowd, traffic and the mission marker arrive after an instant Play, old and new build in turn.
//   GALLI_OUT=new.html RUNS=3 node scripts/arrive-check.mjs old.html
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
process.env.GALLI_GPU??='metal'
const {openBrowser}=await import('./headless.mjs')
const b=await openBrowser(),runs=+(process.env.RUNS||3),mid=a=>a.sort((x,y)=>x-y)[a.length>>1]
try{
  for(const [name,rate,phone] of [['desktop',1,false],['phone 4x',4,true]]){
    const got={}
    for(let r=0;r<runs;r++)for(const [label,file] of [['old',process.argv[2]],['new',process.env.GALLI_OUT||'dist/Galli-Run.html']]){
      const c=await b.newContext({viewport:phone?{width:390,height:844}:{width:1200,height:750},hasTouch:phone,isMobile:phone}),p=await c.newPage()
      if(rate>1)await(await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate})
      await p.goto(pathToFileURL(resolve(file))+'?welcome#qa',{waitUntil:'commit'})
      await p.waitForFunction(()=>document.getElementById('welcome')?.open)
      const o=await p.evaluate(()=>new Promise(done=>{
        const t0=performance.now(),o={},late=[];let last=0
        document.getElementById('play').click()
        const tick=t=>{
          const q=window.__probe,now=performance.now()-t0
          if(q&&!document.getElementById('welcome').open){
            o.play??=now;if(last&&t-last>25)(late.push(t-last),t-last>(o.big||0)&&(o.big=t-last,o.at=now));last=t
            if(q.people().length)o.people??=now
            if(q.cars().length)o.cars??=now
            const n=q.info().stats.programs;if(n!==o.n){o.n=n;o.settled=now}
          }
          if(now>9000||o.cars&&now-o.settled>2500){o.late=late.length;o.longest=Math.max(0,...late);done(o)}else requestAnimationFrame(tick)
        };requestAnimationFrame(tick)
      }))
      for(const k of ['play','people','cars','settled','late','longest','at'])((got[label]??={})[k]??=[]).push(Math.round(o[k]??-1))
      await c.close()
    }
    for(const l of ['old','new'])console.log(name.padEnd(9),l,Object.entries(got[l]).map(([k,v])=>k+' '+mid(v)).join('  '))
  }
}finally{await b.close()}
