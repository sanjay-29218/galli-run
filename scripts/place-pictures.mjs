// Pictures for the place guide, rendered from our own game.
//   GALLI_OUT=checks/map/game.html node scripts/place-pictures.mjs checks/map/shots [name ...]
//   node scripts/place-pictures.mjs checks/map/shots --pack
// The first form photographs places (skipping those already there unless named),
// the second packs the photographs into the two sheets in assets/runtime/.
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {pictured,best,file,SMALL,LARGE,COLUMNS} from '../src/atlas-facts.js'
import {places} from '../src/places/index.js'

const [dir,...names]=process.argv.slice(2)
mkdirSync(dir,{recursive:true})

// Where a plain look from the arrival point is blocked or dull: eye and target.
const views=JSON.parse(process.env.GALLI_VIEWS||'null')??(await import('./place-views.json',{with:{type:'json'}})).default

function view(p){
  if(views[p.name])return views[p.name]
  const built=places.find(q=>q.name===p.name),[x,z]=p.at
  const stop=built?.stops?.[0]??[x+10,z+18]
  let dx=stop[0]-x,dz=stop[1]-z
  const n=Math.hypot(dx,dz)||1;dx/=n;dz/=n
  const r=built?.radius??14,d=Math.max(16,Math.min(110,r*1.15))
  return [[x+dx*d,4+d*.36,z+dz*d],[x,Math.min(9,2+r*.16),z]]
}

if(names[0]==='--pack'){
  const {default:sharp}=await import('sharp')
  async function sheet(list,[w,h],columns,out,quality){
    const rows=Math.ceil(list.length/columns)
    const layers=await Promise.all(list.map(async(p,i)=>({left:i%columns*w,top:Math.floor(i/columns)*h,
      input:await sharp(dir+'/'+file(p.name)+'.png').resize(w,h,{fit:'cover'}).modulate({saturation:1.08,brightness:1.03}).sharpen({sigma:.6}).png().toBuffer()})))
    const info=await sharp({create:{width:columns*w,height:rows*h,channels:3,background:'#e9dcbc'}})
      .composite(layers).webp({quality,effort:6}).toFile(out)
    console.log(out,list.length,'pictures',info.size,'bytes')
  }
  await sheet(pictured,SMALL,COLUMNS.small,'assets/runtime/place-small.webp',+(process.env.GALLI_QS||64))
  await sheet(best,LARGE,COLUMNS.large,'assets/runtime/place-large.webp',+(process.env.GALLI_QL||62))
}else{
  process.env.GALLI_GPU??='metal'
  const {openBrowser,capturePage}=await import('./headless.mjs')
  const list=names.length?pictured.filter(p=>names.includes(p.name)):pictured.filter(p=>!existsSync(dir+'/'+file(p.name)+'.png'))
  const start=Date.now(),b=await openBrowser()
  try{
    const page=await capturePage(b,880,600)
    await page.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
    await page.evaluate(()=>window.__probe.setTime(10.2,'paused',true))
    let done=0
    for(const p of list){
      // Stay under a minute per run; run again for the rest.
      if(Date.now()-start>(+process.env.GALLI_SECONDS||45)*1000)break
      const [eye,at]=view(p)
      // Blocks, the place and its trees arrive a step per picture.
      for(let i=0;i<5;i++){
        await page.evaluate(([e,a])=>window.__probe.look(e,a),[eye,at])
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      }
      await page.screenshot({path:dir+'/'+file(p.name)+'.png'})
      done++
    }
    console.log('photographed',done,'left',list.length-done)
  }finally{await b.close()}
}
