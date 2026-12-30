// One short look at the festivals and events in the real page, with every shader's link state.
//   GALLI_NAME=events GALLI_CMD='node scripts/events-views.mjs folder [name,name]' ~/galli-away/slot
import {mkdirSync} from 'node:fs'
import {openBrowser,gameURL} from './headless.mjs'
const views={
  // festival or event, hour, player, eye, target
  indra:['indra',16.5,[-240,226],[-236,2.3,231],[-222,2,241]],
  lakhe:['indra',16.8,[-256,214],[-257,1.8,215],[-263,1.2,209.5]],
  rato:['rato',16,[1206,3527],[1236,2.6,3541],[1195,7,3522]],
  bisket:['bisket',16.5,[11862,3856],[11868,2.4,3857],[11856,3,3847]],
  shivaratri:['shivaratri',19.5,[3800,-506],[3799,2,-505],[3808,1,-496]],
  holi:['holi',11.5,[-196,256],[-196,2.2,257],[-203,1.5,246]],
  losar:['losar',9,[5213,-1671],[5214,2,-1668],[5226,1.2,-1671]],
  buddha:['buddha',7,[-1530,-928],[-1526,2.2,-922],[-1545,1.4,-931]],
  dashain:['dashain',10.5,[650,432],[652,2.2,426],[640,3,410]],
  wedding:['!wedding',12,[318,-151]],cricket:['!cricket',16,[318,-151]],tanker:['!tanker',8,[318,-151]],powercut:['!powercut',20,[-330,262]],bricks:['!bricks',9,[318,-151]]
}
const [out,names]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const b=await openBrowser(),page=b.newPage.bind(b)
// A shader that does not link says so, with the part of the game it belongs to.
b.newPage=async options=>{
  const p=await page(options)
  await p.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype,link=gl.linkProgram;window.links=0
    gl.linkProgram=function(program){
      link.call(this,program);const text=this.getAttachedShaders(program).map(s=>this.getShaderSource(s)).join('\n');if(!/bonesAt|attribute float stuff|vec4 hue/.test(text))return
      window.links++
      if(!this.getProgramParameter(program,this.LINK_STATUS))console.error('Shader link failed '+this.getProgramInfoLog(program)+this.getAttachedShaders(program).map(s=>this.getShaderInfoLog(s)).join(' '))
    }
  });return p
}
try{
  // Without a graphics chip the start alone can take many minutes: say how far it is.
  const [w,h]=(process.env.SIZE??'960x600').split('x').map(Number),p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});let started=Date.now()
  p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,1200))});p.on('pageerror',e=>console.log('PAGE ERROR',e.stack?.slice(0,900)))
  await p.addInitScript(q=>{try{localStorage.setItem('galli-settings',JSON.stringify({quality:q}))}catch{}},process.env.GALLI_QUALITY||'high')
  p.setDefaultTimeout(900000);await p.goto(gameURL+'#qa')
  for(let last='';;){
    const now=await Promise.race([p.evaluate(()=>({ready:!!window.__probe,marks:performance.getEntriesByType('mark').slice(-3).map(m=>m.name+' '+Math.round(m.startTime/1000)+' s').join(', ')})),new Promise(r=>setTimeout(r,20000,{marks:'busy'}))])
    if(now.marks!==last)console.log(Math.round((Date.now()-started)/1000)+' s:',last=now.marks)
    if(now.ready)break
    if(Date.now()-started>800000)throw Error('The page never got ready')
    await new Promise(r=>setTimeout(r,4000))
  }
  await p.evaluate(()=>document.getElementById('loading')?.remove());started=Date.now()
  await p.waitForFunction(()=>window.__probe.event(),null,{timeout:500000});console.log('Pack here after',Math.round((Date.now()-started)/1000),'s')
  await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  for(const name of (names??'indra,rato,bisket,shivaratri,wedding').split(',')){
    const [what,hour,at,eye,to]=views[name]
    const info=await p.evaluate(async([what,hour,at,eye,to])=>{
      const q=window.__probe;q.manualFrames?.(true);q.setTime(hour,'paused',true);q.goto(at,0)
      let e=null,from=eye,look=to
      if(what[0]==='!')q.feast('none');else q.feast(what)
      for(let i=0;i<3;i++){q.look([at[0],2,at[1]],[at[0]+5,1.5,at[1]+5]);await new Promise(r=>setTimeout(r,20))}
      if(what[0]==='!'){
        e=q.event(what.slice(1));if(!e)return {failed:what}
        const [x,z]=e.at,dx=x-at[0],dz=z-at[1],l=Math.hypot(dx,dz)||1,s=Math.min(1,9/l);from=[x-dx*s,2.4,z-dz*s];look=[x,1.2,z]
      }
      const until=performance.now()+38000
      for(let i=0;i<14&&performance.now()<until;i++){const v=q.event();q.look(from,look);await new Promise(r=>setTimeout(r,10));if(i>5&&v.casts.length&&!v.casts.some(c=>/…/.test(c)))break}
      return {now:q.event(),stats:q.look(from,look).stats}
    },[what,hour,at,eye,to])
    await p.screenshot({path:`${out}/${name}.jpg`,type:'jpeg',quality:84})
    console.log(name,JSON.stringify(info).slice(0,700))
  }
  console.log('Programs',JSON.stringify(await p.evaluate(()=>{
    const c=document.querySelector('#world'),gl=c.getContext('webgl2');return {ours:window.links,error:gl.getError(),lost:gl.isContextLost()}
  })))
}finally{await b.close()}
