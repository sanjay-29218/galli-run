// Automatic quality on a sharp screen: how large the picture grows and whether it stays smooth.
//   GALLI_OUT=game.html node scripts/retina-speed.mjs [out.png]    (env SIZE, DPR)
process.env.GALLI_GPU??='metal'
const {openBrowser,gameURL}=await import('./headless.mjs')
const [w,h]=(process.env.SIZE??'1512x860').split('x').map(Number),b=await openBrowser()
try{
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:+(process.env.DPR??2)});p.on('pageerror',e=>console.error(e.message))
  await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe);await p.waitForTimeout(4000)
  for(const [name,x,z,a] of [['Asan',332.15,-171.69,1.056],['Ring Road',-2711,1370.6,-.051],['Patan',1596.55,3580.61,-2.869]]){
    console.log(name,await p.evaluate(async([x,z,a])=>{
      const f=()=>new Promise(requestAnimationFrame);__probe.goto([x,z],a);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w'}))
      const until=performance.now()+9000;while(performance.now()<until)await f()
      const ms=[];let last=await f();for(let i=0;i<300;i++){const n=await f();ms.push(n-last);last=n}
      dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w'}));ms.sort((a,b)=>a-b)
      const g=galliWhere();return JSON.stringify({level:g.level,drawn:g.canvas.map(v=>Math.round(v*g.scale)),median:+ms[150].toFixed(1),p95:+ms[285].toFixed(1),worst:+ms.at(-1).toFixed(1),chip:JSON.parse(localStorage.getItem('galli-quality')).ms})
    },[x,z,a]))
  }
  if(process.argv[2]){await p.evaluate(()=>__probe.goto([332.15,-171.69],1.056));await p.waitForTimeout(2500);await p.screenshot({path:process.argv[2]})}
}finally{await b.close()}
