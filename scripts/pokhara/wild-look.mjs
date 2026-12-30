// Many pictures of the wild places from one opened page, put together on sheets.
//   GALLI_OUT=game.html scripts/pokhara/run scripts/pokhara/wild-look.mjs <folder> name[@hour][~] ...
// "~" rain. Also "x,h,z>x,h,z@hour" for a free camera. SHEET=columns:width, SIZE=960x600.
import {openBrowser,gameURL} from '../headless.mjs'
import {readFileSync,mkdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import sharp from 'sharp'
import {pokhara} from '../../src/city.js'
import {views} from './wild-views.mjs'
globalThis.TERRAIN=gzipSync(readFileSync(pokhara.packs+'/terrain.bin')).toString('base64')
const {rise}=await import('../../src/terrain.js')
const [out,...list]=process.argv.slice(2),[w,h]=(process.env.SIZE||'960x600').split('x').map(Number)
mkdirSync(out,{recursive:true})
const browser=await openBrowser(),files=[]
const num=q=>q.startsWith?.('=')?q:+q
try{
  const page=await browser.newPage({viewport:{width:w,height:h}});page.setDefaultTimeout(90000)
  page.on('pageerror',e=>console.error(String(e).slice(0,600)));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600))})
  await page.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),process.env.GALLI_QUALITY||'high')
  const start=Date.now()
  await page.goto(gameURL+'#qa');await page.waitForFunction(()=>window.__probe,null,{polling:200})
  await page.evaluate(()=>document.getElementById('loading')?.remove())
  await page.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  console.log('opened',Date.now()-start)
  let wet=null,n=0
  for(const item of list){
    const m=item.match(/^(.+?)(?:@([\d.]+))?(~)?$/),v=m[1].includes('>')?[...m[1].split('>').map(s=>s.split(',').map(num)),11]:views[m[1]]
    if(!v){console.log('no view',item);continue}
    const rain=m[3]?1:0,hour=+(m[2]??v.hour??v[2]??11),began=Date.now()
    if(rain!==wet){wet=rain;await page.evaluate(r=>window.__probe.setWeather(r?{rain:1,cloud:1,fog:.2}:{rain:0,cloud:.3,fog:0},true),rain)}
    let info
    if(v.walk){
      info=await page.evaluate(([way,h])=>{
        const q=window.__probe;q.look(null);q.setTime(h,'paused',true)
        const [a,b]=way;q.goto(a,Math.atan2(b[0]-a[0],a[1]-b[1]));let s=q.pose()
        for(const [x,z] of way.slice(1))for(let k=0;k<90;k++){const dx=x-s.pos[0],dz=z-s.pos[1];if(Math.hypot(dx,dz)<.35)break;s=q.step(5,[dx,dz,2.4])}
        return s
      },[v.walk,hour])
      await page.waitForTimeout(1200)
    }else{
      const y=(q,x,z)=>typeof q==='string'?+q.slice(1)-rise(x,z):q
      const eye=[v[0][0],y(v[0][1],v[0][0],v[0][2]),v[0][2]],at=[v[1][0],y(v[1][1],v[1][0],v[1][2]),v[1][2]]
      await page.evaluate(([e,t,h])=>{window.__probe.setTime(h,'paused',true);const l=Math.hypot(t[0]-e[0],t[2]-e[2])||1;window.__probe.goto([e[0]-(t[0]-e[0])/l*7,e[2]-(t[2]-e[2])/l*7],0)},[eye,at,hour])
      info=await page.evaluate(async([e,t,n])=>{
        // Done when nothing has streamed in for four rounds.
        let i,last='',same=0
        for(let k=0;k<n&&same<4;k++){i=window.__probe.look(e,t);await new Promise(r=>setTimeout(r,12));const s=i.stats,now=[s.built,s.geometries,s.textures,s.tris>>12].join();same=now===last?same+1:0;last=now}
        return i.stats},[eye,at,+(process.env.SETTLE||24)])
    }
    const f=`${out}/${m[1].includes('>')?'free'+n:m[1]}-${hour}${rain?'-wet':''}.jpg`;n++
    await page.screenshot({path:f,type:'jpeg',quality:90});files.push(f)
    console.log(item,Date.now()-began,JSON.stringify(info).slice(0,170))
  }
  // PROBE=x,z: which surfaces lie within a metre and a half of a point: tile id, tint, height.
  if(process.env.PROBE)for(const at of process.env.PROBE.split(';')){
    const hits=await page.evaluate(([x,z])=>{
      const found={}
      window.__probe.scene().traverse(m=>{
        const a=m.geometry?.attributes,p=a?.position;if(!p||m.isInstancedMesh||m.geometry.isInstancedBufferGeometry)return
        const names=Object.keys(a)
        for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-x)<1.5&&Math.abs(p.getZ(i)-z)<1.5){
          const t=names.filter(n=>n!=='position').map(n=>n+':'+[0,1,2,3].slice(0,a[n].itemSize).map(k=>a[n].getComponent(i,k).toFixed(2)).join('/')).join(' ')
          const k=(m.name||m.parent?.name||m.uuid.slice(0,4))+' '+t.slice(0,70);found[k]=(found[k]??0)+1;if(Object.keys(found).length>40)return
        }
      })
      return found
    },at.split(',').map(Number))
    console.log('probe',at,JSON.stringify(hits,null,1).slice(0,3000))
  }
}finally{await browser.close()}
const [cols,width]=(process.env.SHEET||'3:640').split(':').map(Number)
for(let s=0;s*9<files.length;s++){
  const tiles=await Promise.all(files.slice(s*9,s*9+9).map(f=>sharp(f).resize({width}).toBuffer({resolveWithObject:true}))),H=tiles[0].info.height
  await sharp({create:{width:width*cols,height:H*Math.ceil(tiles.length/cols),channels:3,background:'#111'}}).composite(tiles.map((t,i)=>({input:t.data,left:i%cols*width,top:Math.floor(i/cols)*H}))).jpeg({quality:86}).toFile(`${out}/sheet${s}.jpg`)
}
