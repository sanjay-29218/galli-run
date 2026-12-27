// Close-ups of the runner through one stride, seen from the side and the front.
process.env.GALLI_GPU??='metal'
const {openBrowser,capturePage}=await import('./headless.mjs')
const dir=process.argv[2],b=await openBrowser()
try{
  const p=await capturePage(b,360,520)
  await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  await p.evaluate(()=>document.querySelector('#action').click())
  for(let i=0;i<8;i++){
    await p.evaluate(([at,side])=>{
      const s=window.__probe.sample(at),q=window.__probe.pose()
      const a=q.heading+(side?Math.PI/2:0),r=3
      window.__probe.look([q.pos[0]+Math.sin(a)*r,1.3,q.pos[1]-Math.cos(a)*r],[q.pos[0],.95,q.pos[1]])
    },[100+i*.35,i%2===0])
    await p.screenshot({path:`${dir}/run${i}.png`})
    await p.evaluate(()=>window.__probe.look(null))
  }
}finally{await b.close()}
