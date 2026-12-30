// GALLI_OUT=checks/light/game.html ~/.local/bin/heavy node scripts/light-check.mjs round-1 [width] [--low]
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {Color,Vector3,HemisphereLight,DirectionalLight} from 'three'
import {presets,kathmandu,timeLabel} from '../src/weather.js'
import {solar,atmosphere,headlights} from '../src/light.js'
import assert from 'node:assert/strict'
process.env.GALLI_GPU??='metal'
const {openBrowser,waitForCity,gameURL}=await import('./headless.mjs')
const out='checks/light',name=process.argv[2]??'review',width=Number(process.argv[3])||1440,height=Math.round(width*5/8)
const low=process.argv.includes('--low')||height<560
// heights in look() count from the ground
const views=process.env.GALLI_CITY==='pokhara'?[
  ['Lakeside',[-1300,3,-150],[-400,300,-5150]],
  ['Sarangkot',[-1957,8,-4014],[-1057,300,-9014]],
  ['Peace Pagoda',[-2320,22,980],[-1420,300,-4020]],
  ['Lake',[-1500,2,-300],[-2600,5,300]],
  ['South',[-1957,60,-4014],[-1000,0,6000]],
  ['Old bazaar',[1665,1.7,-2574],[1661,3.5,-2619]],
  ['Air west',[0,900,0],[-9000,100,-1500]],
  ['Air east',[0,900,0],[9000,100,3000]]
]:[
  ['Start',[-294,2.45,231],[-317,6,229]],
  ['Asan',[322,2.5,-163.5],[318,4,-151]],
  ['Kalanki',[-2707,3,1423],[-2707,4,1370]],
  ['Rani Pokhari',[604,3,-120],[604,1,-200]],
  ['Swayambhu',[-1811,82,-970],[-1835,89,-990]],
  ['Boudha',[5247,6,-1671],[5224,16,-1715]],
  ['Valley',[0,140,600],[0,20,0]],
  ['Suburb',[-1215,3,-2037],[-1227,5,-2060]]
]
const scenes=[['06:00',6],['09:00',9],['13:00',13],['17:45',17.75],['19:15',19.25],['23:00',23],['Rain',13,'rain'],['Fog',7,'fog']]
assert(solar(6).x>.9&&solar(18).x<-.9&&solar(12).y>.9&&solar(0).y<0)
assert.equal(timeLabel(kathmandu(Date.UTC(2026,0,1)).hour),'05:45')
const u={sunDir:{value:new Vector3()},fogColor:{value:new Color()},sunPower:{},wet:{},night:{}}
const light=atmosphere(u,new HemisphereLight(),new DirectionalLight())
light.setTime(23.5,'cycle',true)
for(let i=0;i<600;i++)light.tick(.1,i*.1)
assert(Math.abs(light.clock().hour-.5)<1e-6)
light.setTime(6,'paused',true);light.setWeather(presets.rain)
light.tick(.1,0)
assert(light.clock().rain>0&&light.clock().rain<1)
for(let i=0;i<30;i++)light.tick(.1,i*.1)
assert.equal(light.clock().hour,6)
assert.equal(light.clock().rain,1)
light.setWeather(presets.overcast)
for(let i=0;i<24;i++)light.tick(.1,i*.1)
assert.equal(light.clock().rain,0)
assert(light.clock().damp>.8)
for(let i=0;i<420;i++)light.tick(.1,i*.1)
assert.equal(light.clock().damp,0)
light.setWeather({rain:.35},true)
assert.equal(light.clock().damp,.35)
light.setWeather(presets.sun,true)
assert.equal(light.clock().damp,0)
const beams=headlights()
beams.follow([], [0,0],{type:'car',kind:'taxi',heading:0,pos:[0,0]},0,1.765,1)
assert.equal(beams.uniforms.playerCar.value,true)
assert.equal(beams.uniforms.beamCount.value,1)
beams.setHeadlights(Array(9).fill({position:[0,1,2],direction:[0,0,1]}))
assert.equal(beams.uniforms.playerCar.value,false)
assert.equal(beams.uniforms.beamCount.value,6)
beams.setHeadlights([])
assert.equal(beams.uniforms.beamCount.value,0)
beams.setHeadlights(null)
beams.follow([], [0,0],{type:'bike',kind:'moto',heading:0,pos:[0,0]},0,.82,1)
assert.equal(beams.uniforms.playerCar.value,false)
assert.equal(beams.uniforms.beamCount.value,1)
mkdirSync(out,{recursive:true})
const b=await openBrowser(),errors=[],rows=[],frames=[],stats=[]
try{
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:low})
  p.on('console',msg=>{if(msg.type()==='error'||/GL_INVALID|Using map mode/.test(msg.text())){errors.push(msg.text());if(errors.length<4)console.error(msg.text().slice(0,2500))}})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  if(process.env.GALLI_GPU==='software')await p.addInitScript(waitForCity)
  await p.goto(gameURL+'#qa')
  await p.waitForFunction(()=>window.__probe)
  assert(!errors.length,errors[0])
  const info=await p.evaluate(()=>{
    const gl=document.querySelector('#world').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
    return {device:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',timer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2')}
  })
  console.log(info)
  if(process.argv.includes('--controls')){
    await p.locator('#skyMenu').click({timeout:4000})
    await p.locator('[data-clock=paused]').click({timeout:4000})
    assert.equal(await p.evaluate(()=>window.__probe.clock().mode),'paused')
    await p.locator('#skyDial').fill('1095')
    await p.waitForFunction(()=>window.__probe.clock().hour===18.25)
    for(const preset of ['haze','overcast','drizzle','fog']){
      await p.locator('[data-weather='+preset+']').click()
      assert.equal(await p.evaluate(()=>window.__probe.info().weatherMode),preset)
    }
    await p.locator('[data-clock=now]').click()
    assert.equal(await p.evaluate(()=>window.__probe.clock().mode),'now')
    await p.locator('[data-clock=cycle]').click()
    assert.equal(await p.evaluate(()=>window.__probe.clock().mode),'cycle')
    await p.keyboard.press('Escape')
    assert.equal(await p.locator('#skyControls').isVisible(),false)
    const quality=await p.evaluate(async()=>{
      const q=document.getElementById('quality'),api=window.__probe,out=[]
      for(const level of ['low','high']){
        q.value=level;q.dispatchEvent(new Event('change'))
        while(galliQ.name!==level)await new Promise(r=>setTimeout(r,20))
        out.push(api.inspectLight().samples)
      }
      return out
    })
    assert(quality[0]===(low?0:2)&&quality[1]>2)
  }
  const w=360,h=225,label=26
  for(const [i,[view,eye,at]] of views.entries()){
    await p.evaluate(([e,a])=>window.__probe.look(e,a),[eye,at])
    assert(!errors.length,errors[0])
    for(const [j,[title,hour,weather='sun']] of scenes.entries()){
      const result=await p.evaluate(async ({hour,weather,measure})=>{
        const api=window.__probe
        api.setTime(hour,'paused',true);api.setWeather(weather,true)
        const source=document.querySelector('#world'),gl=source.getContext('webgl2')
        const frame=api.inspectLight()
        const error=gl.getError()
        const copy=document.createElement('canvas');copy.width=source.width;copy.height=source.height
        const ctx=copy.getContext('2d');ctx.drawImage(source,0,0)
        const bytes=ctx.getImageData(0,0,copy.width,copy.height).data
        let clipped=0,sum=0
        for(let k=0;k<bytes.length;k+=4){
          if(Math.max(bytes[k],bytes[k+1],bytes[k+2])>=254)clipped++
          sum+=bytes[k]*.21+bytes[k+1]*.72+bytes[k+2]*.07
        }
        const n=bytes.length/4
        const data=copy.toDataURL('image/jpeg',.94).split(',')[1]
        const times=[]
        for(let trial=0;trial<measure;trial++){
          const passes=(await api.inspectLight(true)).timings
          // Metal can overlap adjacent query intervals. Measure the complete
          // render separately instead of adding overlapping pass timings.
          const complete=(await api.inspectLight('whole')).timings
          const post=(await api.inspectLight('post')).timings
          times.push({...passes,whole:complete.finish,post:post.finish})
        }
        let refresh
        if(measure===3){
          // Advance enough to invalidate both cached building maps.
          api.setTime(hour+.02,'paused',true)
          refresh=(await api.inspectLight('whole')).timings.finish
        }
        return {frame,error,mean:sum/n,clipped:clipped/n,data,times,refresh}
      },{hour,weather:presets[weather],measure:j===2?3:1})
      const {frame,error,mean,clipped,data,times,refresh}=result
      assert(!errors.length,errors[0])
      if(error||frame.invalid||mean<=2||mean>=249||hour===13&&clipped>.03){
        const issue=JSON.stringify({view,title,frame,error,mean,clipped})
        console.error(issue);process.exitCode=1
      }
      const image=Buffer.from(data,'base64')
      frames.push({input:await sharp(image).resize(w,h).jpeg({quality:92}).toBuffer(),left:j*w,top:i*h+label})
      if(process.env.LIGHT_STILLS)writeFileSync(out+'/'+name+'-'+i+'-'+j+'.jpg',image)
      rows.push({view,title,frame,mean,clipped,times,refresh})
      if(j===2)stats.push(...times)
    }
    console.log(view,rows.slice(-8).map(r=>r.mean.toFixed(0)).join(' '))
  }
  const labels=scenes.map(([t],j)=>`<text x="${j*w+12}" y="19">${t}</text>`).join('')+views.map(([t],i)=>`<rect x="0" y="${i*h+label}" width="128" height="24" fill="#10121a" opacity=".8"/><text x="7" y="${i*h+label+18}">${t}</text>`).join('')
  frames.push({input:Buffer.from(`<svg width="${8*w}" height="${8*h+label}"><g fill="white" font-family="sans-serif" font-size="16">${labels}</g></svg>`),left:0,top:0})
  await sharp({create:{width:8*w,height:8*h+label,channels:3,background:'#10121a'}}).composite(frames).jpeg({quality:94}).toFile(out+'/'+name+'.jpg')
  const middle=list=>list.sort((a,b)=>a-b)[list.length>>1]
  const median=Object.fromEntries(Object.keys(stats[0]).map(k=>[k,middle(stats.map(o=>o[k]))]))
  const renderMs=Object.fromEntries(scenes.map(([title])=>[title,middle(rows.filter(r=>r.title===title).flatMap(r=>r.times.map(t=>t.whole)))]))
  renderMs.refresh=middle(rows.map(r=>r.refresh).filter(Number.isFinite))
  console.log(rows[0].frame,info.timer?'GPU ms':'synchronized wall ms',median)
  writeFileSync(out+'/'+name+'.json',JSON.stringify({info,low,median,renderMs,rows},null,2))
  if(process.argv.includes('--controls')){
    // The street views don't normally look straight at the sun or moon.
    const sky=[]
    for(const hour of [6.8,17.45,23]){
      const eye=new Vector3(0,140,600),at=eye.clone().addScaledVector(solar(hour),hour===23?-100:100)
      const frame=await p.evaluate(({eye,at,hour,weather})=>{
        const api=window.__probe
        api.setTime(hour,'paused',true);api.setWeather(weather,true)
        api.look(eye,at)
        const scan=api.inspectLight()
        return {scan,data:document.querySelector('#world').toDataURL('image/jpeg',.96).split(',')[1]}
      },{eye:eye.toArray(),at:at.toArray(),hour,weather:presets.sun})
      assert.equal(frame.scan.invalid,0)
      const input=await sharp(Buffer.from(frame.data,'base64')).resize(640,400).toBuffer()
      sky.push({input,left:640*sky.length,top:0})
    }
    await sharp({create:{width:1920,height:400,channels:3,background:'#000'}}).composite(sky).jpeg({quality:94}).toFile(out+'/'+name+'-sky.jpg')
    assert(!errors.length,errors[0])
  }
}finally{await b.close()}
