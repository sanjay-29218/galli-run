// Run once per built page, alternating builds. Each row has the same
// position, direction and hour, unlike the worst of four headings in cost.mjs.
// GALLI_GPU=metal GALLI_OUT=game.html node scripts/pokhara/promenade-cost.mjs auto run.json
// Append ghat to use the walk from Love Garden to the ferry, plus two controls.
import {openBrowser,gameURL} from '../headless.mjs'
import {writeFileSync} from 'node:fs'

const [profile='auto',out,section]=process.argv.slice(2),phone=profile==='phone'
if(!['auto','phone','low','medium','high'].includes(profile))throw Error('Choose auto, phone, low, medium or high')
if(section&&section!=='ghat')throw Error('Omit the last argument or choose ghat')
const spots=section==='ghat'?[
  ['hallan',-1055,-489,3.14],['high-tide',-1258.6,-100,-.103],
  ['love-garden',-1251,-32,-3],['wall',-1252.2,10,-2.82],
  ['field',-1266.3,54,-3.02],['shelter',-1267.6,108,.25],['gate',-1270.1,145,-3.02],
  ['approach',-1251.2,181.4,-1.75],['ticket',-1294.88,181.07,2.76,15.5,2.23],
  ['landing',-1301.52,182.77,.11,11,1.92],['return',-1303.35,182.14,1.85,11,1.8],
  ['moorings',-1276.65,124.5,-1.18,19.7,1.91],['wall-evening',-1252.2,10,-2.82,19.7],
  ['queue',-1294.48,175.78,3.13,17.9,2.23],['ticket-night',-1291.61,178.4,-2.69,19.7,2.23],
  ['landing-night',-1302.4,182.9,-.14,19.7,1.86]
]:[
  ['high-tide',-1258.6,-100,-.103],['yard',-1262.5,-140,.62],['lookout',-1254.5,-60,-1.29],
  ['hallan',-1055,-489,3.14],['bank',-1271,-106,-1.5],['tide-evening',-1255.86,-97,.15,19.55],
  ['yard-evening',-1263.7,-149,2.9,19.55]
]
const views=spots.map(([name,x,z,h,time=11,y=1.64])=>
  [name,time,[x,y,z],[x+15*Math.sin(h),y+.08,z-15*Math.cos(h)],h])
// The eight photo cameras. Leave the swing empty so the older build can take part.
if(!section&&!phone&&profile!=='low')views.push(
  ['01-tide1',19.78,[-1256.1,1.62,-95.32],[-1251.32,3.07,-120.7]],
  ['02-entry3',12.6,[-1265.56,1.63,-162.59],[-1260.8,1.6,-140.66]],
  ['03-trees',17,[-1251.35,1.6,-29.3],[-1264.47,1.17,-60.6]],
  ['04-garden',11.5,[-1260.54,1.96,-55.98],[-1273.4,2.03,-56]],
  ['05-raft',15.66,[-1266.5,1.68,-86.5],[-1281.19,.62,-85]],
  ['06-late',20.28,[-1266.88,1.68,-153.75],[-1258.09,2,-130.98]],
  ['07-quiet',19.61,[-1274.6,1.6,-102.74],[-1281.9,2.1,-140.52]],
  ['08-swing',16.5,[-1273.25,1.7,-113.95],[-1270.6,1.13,-117.4]]
)

const browser=await openBrowser(),rows=[],errors=[]
try{
  const viewport=phone?{width:820,height:464}:{width:1440,height:900}
  const page=await browser.newPage({viewport,hasTouch:phone,isMobile:phone})
  page.setDefaultTimeout(75000)
  page.on('pageerror',e=>errors.push(e))
  await page.addInitScript(quality=>localStorage.setItem('galli-settings',JSON.stringify({quality})),phone?'auto':profile)
  await page.goto(gameURL+'#qa')
  await page.waitForFunction(()=>window.__probe,null,{polling:500})
  const gpu=await page.evaluate(()=>{
    document.getElementById('loading')?.remove()
    const q=window.__probe
    q.setTime(11,'paused',true)
    q.goto([-1258.6,-100],0)
    return [JSON.parse(localStorage.getItem('galli-quality')).gpu,window.galliLevel]
  })
  console.log('gpu',gpu)
  // Let the normal frame loop load the neighbourhood before taking over.
  await page.evaluate(()=>new Promise(resolve=>{
    let n=0
    const frame=()=>++n>100?resolve():requestAnimationFrame(frame)
    frame()
  }))
  await page.evaluate(()=>window.__probe.manualFrames(true))
  for(const [name,time,eye,at,h=Math.atan2(at[0]-eye[0],eye[2]-at[2])] of views){
    await page.evaluate(([eye,at,h,time])=>{
      const q=window.__probe
      q.setTime(time,'paused',true)
      q.goto([eye[0],eye[2]],h)
      q.look(eye,at,6)
    },[eye,at,h,time])
    for(let i=0;i<7;i++)await page.evaluate(()=>{
      for(let k=0;k<6;k++)window.__probe.tripDraw()
      return new Promise(resolve=>requestAnimationFrame(resolve))
    })
    const m=await page.evaluate(()=>{
      const q=window.__probe
      const a=[q.bench(8),q.bench(8),q.bench(8)].sort((a,b)=>a.frameMs-b.frameMs)
      const s=q.info().stats
      return {...a[1],batches:a.map(b=>b.frameMs),tris:s.tris,calls:s.calls,scale:s.scale,shader:window.galliLevel}
    })
    rows.push([name,m])
    console.log(name,Math.round(m.tris/1000)+'k',m.calls,m.frameMs+'ms',m.shader)
  }
  if(errors.length)throw errors[0]
  if(out)writeFileSync(out,JSON.stringify({profile,gpu,rows,views},null,2))
}finally{await browser.close()}
