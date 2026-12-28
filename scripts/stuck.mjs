// What stands around a map position in the running game: node scripts/stuck.mjs x,z [kind] [size]
process.env.GALLI_GPU??='metal'
const {openBrowser,capturePage}=await import('./headless.mjs')
const [at,kind='taxi',size='14']=process.argv.slice(2),[x,z]=at.split(',').map(Number),b=await openBrowser()
try{
  const p=await capturePage(b,900,600);p.on('pageerror',e=>console.log('PAGE ERROR',e.message))
  await p.evaluate(([x,z,kind])=>{window.__probe.goto([x,z],0);window.__probe.mount(kind,[x,z],0)},[x,z,kind]);await p.waitForTimeout(2500)
  const all=await p.evaluate(([x,z,n])=>{const seen={};for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const o of window.__probe.around(x+i,z+j))seen[o[0].toFixed(1)+','+o[1].toFixed(1)]=[o[0],o[1],o[2]];return Object.values(seen)},[x,z,+size])
  console.log(all.map(o=>`${o[0].toFixed(1)},${o[1].toFixed(1)} r ${o[2].toFixed(2)}  offset ${(o[0]-x).toFixed(1)},${(o[1]-z).toFixed(1)}`).join('\n')||'nothing solid')
}finally{await b.close()}
