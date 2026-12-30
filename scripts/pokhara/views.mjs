// Run against the Pokhara file itself. Both camera and target are above local ground.
import {openBrowser,gameURL} from '../headless.mjs'
import {dirname} from 'node:path'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {pokhara} from '../../src/city.js'
globalThis.TERRAIN=gzipSync(readFileSync(pokhara.packs+'/terrain.bin')).toString('base64')
const {rise}=await import('../../src/terrain.js')
const views=[
  ['lakeside',-971,325,1.75,-50,-12,1,9.15],
  ['sunrise',-1420,391,4,-5,-120,9,6.3],
  ['night',-971,325,2,-50,-12,1,20],
  ['south',-1929,-4003,65,-15,160,-45,9],
  ['overlook',-1970,-3970,105,-30,155,-44,15],
  ['shore',-1420,391,3,-12,-120,8,9.15],
  ['sarangkot',-1929,-4003,22,7,-140,12,6.3],
  ['pagoda',-2332,950,48,10,-130,-17,9.15],
  ['seti',2474,-2980,78,-62,102,-76,10],
  ['gorge',2378,-2220,68,-26,104,-53,14],
  ['mahendra',2223,-1512,4,45,-2,0,11],
  ['prithvi',1683,6,5,-110,1,1,10],
  ['bazaar',1770,-2530,36,-30,-70,-24,14],
  ['bindhyabasini',1541,-3131,55,56,-98,-21,16],
  ['north',-855,-454,4,25,56,0,15],
  ['airport',5550,2520,160,-50,-115,-62,14],
  ['dam',-94,1545,110,-40,-120,-34,17.9],
  ['ridge',-1607,-3730,9,95,-54,-25,8],
  ['bend',-1832,-3621,13,92,-48,-22,16],
  ['takeoff',-1846,-3928,12,10,105,-35,9],
  ['ascent',-604,-3122,7,-94,-65,15,9],
  ['sunset',-1929,-4003,26,7,-140,12,18.25],
  ['lake',-1940,-301,2,-130,-29,10,11]
]
// Pick cameras on the actual uphill track, looking along the next bend.
const track=dirname(process.env.GALLI_OUT)+'/climb.json'
if(process.argv.includes('--climb')){
  const points=JSON.parse(readFileSync(track))
  for(const i of [3,8,13,18,23,28,33]){
    if(!points[i+1])continue
    const [x,z]=points[i],[u,v]=points[i+1]
    views.push(['hill'+i,x,z,11,u-x,v-z,rise(u,v)-rise(x,z)-13,15])
  }
}
// Look along real residential lanes, from just inside one kerb.
const {areas}=await import('../../data/pokhara/areas.js')
const {valley}=await import('../load.mjs')
const {cityIndex}=await import('../../src/spatial.js')
const index=cityIndex(valley(),[])
for(const name of ['Baidam','Birauta chowk','RatoPairo','Ratna Chowk','Zero Kilometer','Amar Singh Chok','Kundhar','Methlang','Bagar','Tallo Dip']){
  const {at}=areas.find(a=>a.name===name)
  const {lane:l}=index.closest(...at,l=>l.k===1&&l.w>=4&&l.d2>400)
  const d=Math.sqrt(l.d2),u=l.dx/d,v=l.dz/d
  const x=l.a[0]+l.dx*.35-v*l.w*.32,z=l.a[1]+l.dz*.35+u*l.w*.32
  const dx=u*24+v*3,dz=v*24-u*3
  views.push([name.replaceAll(' ','-'),x,z,1.68,dx,dz,rise(x+dx,z+dz)-rise(x,z)-1,10])
}
views.push(['glide',-1350,-1700,480,120,150,-103,14],['high',0,-250,950,100,-110,-105,10],
  ['bridge',2287,-1502,4,-2,18,-23,10],['rim',2418,-2555,12,-27,-42,-32,12])
// Check night visibility with the same rain preset as the wet handling runs.
for(const name of ['lakeside','prithvi','mahendra','bindhyabasini','Bagar']){
  const [,x,z,y,a,b,c]=views.find(v=>v[0]===name)
  views.push(['wet-'+name,x,z,y,a,b,c,22])
}
const browser=await openBrowser()
try{
  const page=await browser.newPage({viewport:{width:560,height:350}})
  page.setDefaultTimeout(480000)
  page.on('pageerror',error=>console.error(error))
  page.on('console',msg=>console.log(msg.text().slice(0,1400)))
  await page.addInitScript(quality=>{
    localStorage.setItem('galli-settings',JSON.stringify({quality}))
    window.__stepViews=true
    new PerformanceObserver(list=>{for(const entry of list.getEntries())console.log(entry.name,Math.round(entry.startTime))}).observe({type:'mark'})
  },process.env.GALLI_QUALITY||'low')
  await page.goto(gameURL+'#qa')
  await page.waitForFunction(()=>window.__probe)
  await page.evaluate(()=>document.fonts.ready)
  console.log('spawn',await page.evaluate(()=>window.__probe.pose().pos))
  await page.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  for(const [name,x,z,y,dx,dz,dy,hour] of views){
    if(process.argv[2]&&process.argv[2]!=='--climb'&&!process.argv.slice(2).includes(name))continue
    const eye=[x,y,z],target=[x+dx,y+dy+rise(x,z)-rise(x+dx,z+dz),z+dz]
    const stats=await page.evaluate(([e,t,h])=>{
      if(h===22)window.__probe.setWeather({cloud:1,rain:1,fog:.25},true)
      window.__probe.setTime(h,'paused',true)
      return window.__probe.look(e,t).stats
    },[eye,target,hour])
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    await page.screenshot({path:dirname(process.env.GALLI_OUT)+'/'+name+'.png'})
    console.log(name,Math.round(rise(x,z)),stats.calls,stats.tris)
    if(['lakeside','south','bazaar','glide','rim'].includes(name))
      console.log('bench',name,await page.evaluate(()=>window.__probe.bench(2)))
  }
}finally{await browser.close()}
