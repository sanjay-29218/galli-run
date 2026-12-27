// Screenshots of the built game from a fixed camera.
//   node scripts/shot.mjs out.png eyeX,eyeY,eyeZ atX,atY,atZ [more triples...] [--size 1280x800] [--sky rain|night]
// Metres: x east, y up, z south. Uses the Mac GPU. Build first.
process.env.GALLI_GPU??='metal'
const {openBrowser,capturePage}=await import('./headless.mjs')
const args=process.argv.slice(2),opt=n=>{const i=args.indexOf('--'+n);return i<0?null:args.splice(i,2)[1]}
const [w,h]=(opt('size')??'1280x800').split('x').map(Number),sky=opt('sky')
const b=await openBrowser()
try{
  const p=await capturePage(b,w,h)
  if(sky==='rain')await p.locator('[data-weather=rain]').click()
  await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  for(let i=0;i+2<args.length;i+=3){
    const [eye,at]=[args[i+1],args[i+2]].map(s=>s.split(',').map(Number))
    const info=await p.evaluate(([e,a])=>window.__probe.look(e,a),[eye,at])
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    await p.screenshot({path:args[i]})
    console.log(args[i],JSON.stringify(info.stats))
  }
}finally{await b.close()}
