// Walks the delivery and captures the real player's view at chosen distances.
//   node scripts/tour.mjs outDir 0,60,200 [--size 390x844]
process.env.GALLI_GPU??='metal'
const {openBrowser,capturePage}=await import('./headless.mjs')
const args=process.argv.slice(2),i=args.indexOf('--size'),[w,h]=(i<0?'1280x800':args.splice(i,2)[1]).split('x').map(Number)
const [dir,list]=args,b=await openBrowser()
try{
  const p=await capturePage(b,w,h)
  for(const at of list.split(',').map(Number)){
    if(at){await p.evaluate(()=>{const s=document.querySelector('#action span').textContent;if(s==='Auto')document.querySelector('#action').click()})}
    const info=await p.evaluate(at=>window.__probe.sample(at),at)
    await p.waitForTimeout(700)
    await p.screenshot({path:`${dir}/${w}-${String(at).padStart(3,'0')}.png`})
    console.log(at,JSON.stringify(info.stats),info.travel.toFixed(0),'phase',info.state)
  }
}finally{await b.close()}
