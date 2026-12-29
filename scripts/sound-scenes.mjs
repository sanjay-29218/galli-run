// Renders the real mix of eight places for listening, with loudness, peak, stereo and voices at once.
//   node scripts/sound-scenes.mjs [out folder] [scene ...]     SECONDS=20  NOPACK=1 (stand-ins only)  PHONE=1
import {build} from 'esbuild'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {openBrowser} from './headless.mjs'
import {fieldPacks} from './field-pack.mjs'
const out=process.argv[2]||'checks/sound2/scenes',only=process.argv.slice(3),seconds=+(process.env.SECONDS||20)
mkdirSync(out,{recursive:true})
const {outputFiles}=await build({stdin:{contents:"export {sound} from './src/sound.js';export {fieldLibrary} from './src/foley.js';export {bank} from './src/bank.js'",resolveDir:process.cwd()},loader:{'.mp3':'base64'},bundle:true,write:false,format:'iife',globalName:'audio'})
const packs=process.env.NOPACK?{}:Object.fromEntries(fieldPacks().map(([k,d])=>[k,d.toString('base64')]))
for(const n of ['voices.json','voices.mp3'])packs[n]=readFileSync('assets/runtime/'+n).toString('base64')
const names=only.length?only:['asan-morning','ring-road-noon','pashupatinath','boudha','fields','thamel-night','rain-motorbike','flying-high']
const browser=await openBrowser()
async function scene(name){
  const page=await browser.newPage()
  page.on('console',m=>['warning','error'].includes(m.type())&&console.log(name,m.text()))
  page.on('pageerror',e=>console.error(name,e.message))
  await page.addScriptTag({content:outputFiles[0].text})
  const r=await page.evaluate(async({name,packs,seconds,phone})=>{
    let seed=name.length*977+41
    Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    globalThis.galliBlob=async n=>packs[n]?Uint8Array.from(atob(packs[n]),x=>x.charCodeAt(0)):null
    const rate=44100,ctx=new OfflineAudioContext(2,seconds*rate,rate)
    let live=0,most=0
    const make=ctx.createBufferSource.bind(ctx)
    ctx.createBufferSource=()=>{
      const n=make(),start=n.start.bind(n),stop=n.stop.bind(n)
      let on=false
      const off=()=>{if(on){on=false;live--}}
      n.start=(...a)=>{on=true;live++;most=Math.max(most,live);start(...a)}
      n.stop=(...a)=>stop(...a)
      n.addEventListener('ended',off)
      return n
    }
    const fields=audio.fieldLibrary(phone),game=audio.sound({context:ctx,fields,bankData:audio.bank()})
    await game.prepare();await new Promise(r=>setTimeout(r,60))
    const heard=new Set(),load=fields.load
    const step=.05,costs=[]
    // Traffic runs along a road east to west, the listener looking north.
    const street=(t,list)=>list.map(([kind,speed,z,at],i)=>{
      const d=speed<0?-1:1,span=190,x=((at+speed*t+95)%span+span)%span-95
      return {kind,x,z,speed:Math.abs(speed),dx:d,dz:0}
    }).filter(c=>Math.hypot(c.x,c.z)<90).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)).slice(0,6)
    function tick(i){
      const t=i*step,s={dt:step,pos:[0,0],yaw:0,temples:[],crowd:.3,traffic:[],aircraft:[],signals:[]}
      const at=(when,what,o)=>{if(i===Math.round(when/step))game.play(what,o)}
      if(name==='asan-morning'){
        Object.assign(s,{pos:[318+t*.7,-151],place:'Asan',old:true,hour:7.2,crowd:.55,speed:t<13?1.35:0,enclosed:.5,ground:'stone',temples:[[330,-160]]})
        s.traffic=street(t,[['moto',4,9,-40],['scooter',-3.5,12,70]]).map(c=>({...c,x:c.x+s.pos[0],z:c.z+s.pos[1]}))
        at(5,'horn',{kind:'scooter',dx:14,dz:9,gain:.22});at(11,'flutter',{dx:-7,dz:-4,gain:.45});at(15,'bark',{dx:22,dz:9,gain:.2})
      }
      if(name==='ring-road-noon'){
        Object.assign(s,{pos:[0,0],hour:12.5,mainRoad:true,crowd:.25,ground:'asphalt',speed:t<4?1.3:0})
        s.traffic=street(t,[['bus',9,6,-70],['moto',13,5,-20],['micro',-10,10,60],['tipper',8,6.5,-130],['taxi',-12,11,20],['scooter',10,4.5,40],['moto',-14,10,-70],['bus',-8,11,150]])
        for(const [w,k,x] of [[3,'bus',-30],[7.5,'moto',18],[11,'taxi',34],[14,'tipper',-22]])at(w,'horn',{kind:k,dx:x,dz:8,gain:.4})
        at(9,'conductor',{dx:9,dz:6,gain:.6})
      }
      if(name==='pashupatinath'){
        Object.assign(s,{pos:[3912,-495],place:'Pashupatinath',old:true,hour:18.2,night:.35,water:.5,crowd:.4,speed:t<8?1.2:0,ground:'stone',temples:[[3925,-505]]})
        at(9,'screech',{dx:-12,dz:4,gain:.5});at(13,'flutter',{dx:6,dz:-8,gain:.4})
      }
      if(name==='boudha'){
        Object.assign(s,{pos:[5228,-1715],place:'Boudhanath',hour:7.4,crowd:.35,speed:1.2,ground:'stone',temples:[[5240,-1720]]})
        at(4,'wheel',{dx:3,dz:1,gain:.8});at(10,'flutter',{dx:-9,dz:-3,gain:.6});at(14,'wheel',{dx:4,dz:-1,gain:.7})
      }
      if(name==='fields')Object.assign(s,{pos:[-3000+t*1.4,5000],hour:9.5,crowd:0,speed:1.4,ground:'grass'})
      if(name==='thamel-night'){
        Object.assign(s,{pos:[100,-900],place:'Thamel',old:true,hour:21.5,night:1,crowd:.7,speed:t<12?1.3:0,enclosed:.6,ground:'stone'})
        s.traffic=street(t,[['moto',4,10,-45],['taxi',-3,13,60]]).map(c=>({...c,x:c.x+100,z:c.z-900}))
        at(6,'horn',{kind:'taxi',dx:-16,dz:12,gain:.25});at(12,'bark',{dx:25,dz:-20,gain:.2})
      }
      if(name==='rain-motorbike'){
        const v=t<1.6?0:t<11?Math.min(14,(t-1.6)*2.6):t<14?14:Math.max(0,14-(t-14)*3.2)
        Object.assign(s,{ride:'baagh',speed:v,throttle:t>1.6&&t<13.5?.75:0,braking:t>14.5?.7:0,ground:'asphalt',mainRoad:true,rain:.9,wet:.9,hour:15,crowd:.1})
        s.traffic=street(t,[['taxi',-9,5,60],['micro',-7,6,150]])
        if(i===2)game.play('kick')
        at(12,'horn',{kind:'baagh'});at(8,'thunder',{far:true,gain:.6})
      }
      if(name==='flying-high')Object.assign(s,{ride:'heli',rotor:.95,throttle:.6,airspeed:24+8*Math.sin(t*.4),altitude:120,y:120,hour:11,crowd:0})
      if(name==='flying-plane')Object.assign(s,{ride:'plane',rotor:.9,throttle:.7,airspeed:40,altitude:160,y:160,hour:11,crowd:0})
      if(name==='bus')Object.assign(s,{ride:'bus',speed:t<2?0:Math.min(11,(t-2)*1.6)*(t>15?Math.max(0,1-(t-15)/3):1),throttle:t<14?.8:0,braking:t>15?.8:0,ground:'asphalt',mainRoad:true,hour:13,crowd:.2,radio:false})
      if(name==='bullet')Object.assign(s,{ride:'gorkha',speed:Math.max(0,Math.min(16,(t-3)*2)),throttle:t>3?.7:0,ground:'asphalt',hour:13,mainRoad:true})
      if(name==='street-pan')Object.assign(s,{hour:12,mainRoad:false,place:'x',traffic:[{kind:'bus',x:-60+t*8,z:6,speed:8,dx:1,dz:0}]})
      if(name==='interface'){
        Object.assign(s,{place:'x',hour:3});['tap','mapOpen','mapClose','pickup','missionStart','stamp','cash','done','missionFail'].forEach((k,j)=>at(.6+j*2,k,{}))
      }
      const a=performance.now();game.update(s);costs.push(performance.now()-a)
    }
    game.start()
    // Let every clip the scene wants arrive first: run it once silently in the library's eyes.
    globalThis.probe=null
    tick(0)
    // One tick may ask for clips; decoding is real time, the render is not, so wait between ticks at first.
    const stops=Array.from({length:Math.floor(seconds/step)-1},(_,i)=>ctx.suspend((i+1)*step))
    const done=ctx.startRendering()
    for(let i=0;i<stops.length;i++){
      await stops[i];tick(i+1)
      if(i<12||i%20===0)await new Promise(r=>setTimeout(r,i<12?70:15))
      ctx.resume()
    }
    const b=await done,L=b.getChannelData(0),R=b.getChannelData(1),pcm=new Int16Array(L.length*2)
    let clip=0
    for(let i=0;i<L.length;i++){pcm[2*i]=Math.max(-1,Math.min(1,L[i]))*32767;pcm[2*i+1]=Math.max(-1,Math.min(1,R[i]))*32767;if(Math.abs(L[i])>.99)clip++}
    let raw='';const u=new Uint8Array(pcm.buffer)
    for(let i=0;i<u.length;i+=32768)raw+=String.fromCharCode(...u.subarray(i,i+32768))
    costs.sort((a,b)=>a-b)
    // Balance over time, for the stereo proof: right minus left in dB per second.
    const side=[]
    for(let s=0;s<seconds;s++){let l=0,q=0;for(let i=s*rate;i<(s+1)*rate;i++){l+=L[i]**2;q+=R[i]**2}side.push(Math.round(10*Math.log10((q+1e-12)/(l+1e-12))))}
    return {wav:btoa(raw),rate,most,mean:costs.reduce((a,b)=>a+b,0)/costs.length,p99:costs[Math.floor(costs.length*.99)],side,decode:fields.worst,bytes:fields.bytes}
  },{name,packs,seconds,phone:!!process.env.PHONE})
  await page.close()
  const pcm=Buffer.from(r.wav,'base64'),h=Buffer.alloc(44)
  h.write('RIFF');h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22)
  h.writeUInt32LE(r.rate,24);h.writeUInt32LE(r.rate*4,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40)
  const file=`${out}/${name}`
  writeFileSync(file+'.wav',Buffer.concat([h,pcm]))
  execFileSync('ffmpeg',['-v','error','-y','-i',file+'.wav','-b:a','160k',file+'.mp3'])
  execFileSync('ffmpeg',['-v','error','-y','-i',file+'.wav','-lavfi','showspectrumpic=s=1000x240:legend=0:scale=log:fscale=log:stop=12000:drange=90',file+'.png'])
  const log=spawnSync('ffmpeg',['-hide_banner','-i',file+'.wav','-af','ebur128=peak=true','-f','null','-'],{encoding:'utf8'}).stderr.split('Summary:').at(-1)
  const num=k=>+(log.match(new RegExp(k+':\\s+(-?[\\d.]+)'))?.[1]??NaN)
  if(!process.env.KEEP)rmSync(file+'.wav')
  console.log(name.padEnd(16),'LUFS',num('I'),'range',num('LRA'),'peak dB',num('Peak'),'sources',r.most,'cpu ms',r.mean.toFixed(3),'p99',r.p99.toFixed(2),'decode main ms',r.decode.toFixed(1),'cache MB',(r.bytes/1e6).toFixed(1),'R-L',r.side.join(' '))
}
try{
  const queue=[...names]
  await Promise.all([0,1,2].map(async()=>{while(queue.length)await scene(queue.shift())}))
}finally{await browser.close()}
