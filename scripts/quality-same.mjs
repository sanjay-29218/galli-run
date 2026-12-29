// Is the picture with the depth drawn first the same, dot for dot, as without? Three pictures in a
// row, with / without / with: what differs from both neighbours, while those agree, is the pass's doing.
import {openBrowser,gameURL} from './headless.mjs'
import sharp from 'sharp'
const level=process.argv[2]??'high',b=await openBrowser()
try{
  const p=await b.newPage({viewport:{width:1366,height:768}});p.on('pageerror',e=>console.log('PAGE ERROR',e.message))
  await p.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),level)
  await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe,null,{timeout:90000});await p.waitForTimeout(2500)
  await p.addStyleTag({content:'body>*:not(#stage),#stage>*:not(#world){visibility:hidden!important}'})
  for(const [name,at,h] of [['Square',[-330,262],.176],['Asan',[318,-151],1.056],['Kalanki',[-2707,1423],-.051],['Patan',[1570,3645],-2.869],['Boudha',[5228,-1715],.4]]){
    await p.evaluate(async([at,h])=>{const g=__probe;g.goto(at,h);await new Promise(r=>setTimeout(r,2200));g.manualFrames(true);g.bench(6)},[at,h])
    const shot=async on=>{
      const url=await p.evaluate(on=>new Promise(r=>requestAnimationFrame(()=>{galliQ.depth=on;__probe.bench(1);r(document.querySelector('#world').toDataURL('image/png'))})),on)
      return sharp(Buffer.from(url.split(',')[1],'base64')).removeAlpha().raw().toBuffer()
    }
    for(const other of [false,true]){
    const [x,y,z]=[await shot(true),await shot(other),await shot(true)];let own=0,moving=0,most=0
    for(let i=0;i<x.length;i+=3){
      const d=(a,b)=>Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2])),n=d(x,z)
      if(n>6)moving++;else{const m=Math.min(d(x,y),d(y,z));if(m>6){own++;most=Math.max(most,m)}}
    }
    console.log(name.padEnd(8),other?'control: all three with  ':'dots changed by the pass',own,'of',x.length/3,'most',most,'| moving anyway',moving)
    if(process.argv[3]&&!other){const d=Buffer.alloc(x.length);for(let i=0;i<x.length;i++)d[i]=Math.min(255,4*Math.abs(x[i]-y[i]));await sharp(d,{raw:{width:1366,height:768,channels:3}}).png().toFile(process.argv[3]+'/same-'+name+'.png')}
    }
    await p.evaluate(()=>__probe.manualFrames(false))
  }
}finally{await b.close()}
