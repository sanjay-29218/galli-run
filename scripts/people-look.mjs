// The same people in the same places, up close and in the street, to compare two builds.
//   GALLI_OUT=build.html node scripts/people-look.mjs outDir [faces,bodies,back,walk,hero,street,slide] [day,night,rain]
// LEVEL=low (medium, high, ultra) chooses the graphics.
// Everybody is stood up by hand (nobody else is in the picture), so a change of the look is all that differs.
process.env.GALLI_GPU??='metal'
import {mkdirSync} from 'node:fs'
import sharp from 'sharp'
const {openBrowser,capturePage}=await import('./headless.mjs')
const [out='checks/people-look',what='faces,bodies,back,walk,hero',when='day']=process.argv.slice(2)
const wants=k=>what.split(',').includes(k),W=1500,H=940
mkdirSync(out,{recursive:true})
const b=await openBrowser()
const sheet=async(name,tiles,cols,w,h)=>{
  const rows=Math.ceil(tiles.length/cols)
  const list=await Promise.all(tiles.map(async(t,i)=>({input:await sharp(t).resize(w,h).toBuffer(),left:(i%cols)*w,top:Math.floor(i/cols)*h})))
  await sharp({create:{width:w*cols,height:h*rows,channels:3,background:'#222'}}).composite(list).jpeg({quality:88}).toFile(`${out}/${name}.jpg`)
  console.log(`${out}/${name}.jpg`)
}
try{
  const ctx=await b.newContext()
  const p=await capturePage({newPage:o=>ctx.newPage(o).then(async p=>{
    await p.addInitScript(()=>{let s=4891;Math.random=()=>((s=s*16807%2147483647)/2147483647)})
    if(process.env.LEVEL)await p.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),process.env.LEVEL)
    return p})},W,H)
  await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  await p.waitForFunction(()=>window.__probe.walkers()?.length>40,null,{timeout:60000});await p.waitForTimeout(2500)
  const groups=[['M07','F03','M02','F05','M17','F08'],['M08','M03','M14','M05','M15','F06'],['F14','F02','C01','C02','C03','C04']]
  // Open pavement, everybody faces east-south-east into the morning light. f = facing, r = to the right of the camera.
  const F=1.35,f=[Math.sin(F),-Math.cos(F)],r=[f[1],-f[0]],base=[461+4.95*r[0]+.9*f[0],664+4.95*r[1]+.9*f[1]]
  const spot=(side,front,y)=>[base[0]+r[0]*side+f[0]*front,y,base[1]+r[1]*side+f[1]*front]
  // The crowd is not asked: a stood-up person keeps place, clothes and task whatever the simulation decides.
  const stand=(kinds,turn,walk=0)=>p.evaluate(([kinds,turn,[x,z],F,r,walk])=>{
    const q=__probe,pin=(w,o)=>{for(const [k,v] of Object.entries(o))Object.defineProperty(w,k,{get:Array.isArray(v)?()=>[...v]:()=>v,set(){},configurable:true})}
    q.manualFrames(true)
    const all=q.walkers(),keys=['live','pos','at','off2','shove','sleep','job','still','hidden','dead','twist','jump','reaction','social','companion','yaw']
    for(const w of all)for(const k of keys){const v=w[k]??(k==='at'?w.pos:w[k]);delete w[k];w[k]=k==='pos'||k==='at'?[...v]:k==='job'||k==='shove'||k==='reaction'||k==='social'||k==='companion'?null:v}
    const chosen=kinds.map(k=>{const [kind,n=0]=k.split(':');return all.filter(w=>w.kind===kind)[+n]})
    for(const w of all)if(!chosen.includes(w)){pin(w,{dead:{frozen:true}});w.root.visible=false}
    chosen.forEach((w,i)=>{
      const o=(i-(chosen.length-1)/2)*.76,at=[x+r[0]*o,z+r[1]*o]
      w.cross=w.fight=w.entry=null;w.waiting=false;w.held=-1;w.outfit=100+i*37;w.newPose=true;w.paved=false
      pin(w,{live:true,pos:at,at,off2:[0,0],shove:null,sleep:false,still:true,hidden:false,dead:null,twist:0,jump:0,reaction:null,companion:null,yaw:F+turn,job:null})
      w.player.play(walk?'walk':'idle',1,false);w.player.time=walk?.2*i:.37*i;w.childRank=-1
    })
    q.goto([x-9,z+9],0)
  },[kinds,turn,base,F,r,walk])
  const place=async(...a)=>{await look(spot(.9,3.7,1.5),spot(0,0,.93));await stand(...a)}
  const look=(eye,at)=>p.evaluate(([e,a])=>{__probe.look(e,a)},[eye,at])
  const snap=clip=>p.screenshot({clip})
  for(const time of when.split(',')){
    await p.evaluate(t=>{const q=__probe;q.setTime(t==='night'?20.4:10.4,'paused',true);q.setWeather({rain:t==='rain'?1:0,cloud:t==='rain'?1:.1,fog:0},true)},time)
    if(wants('faces')){
      const tiles=[]
      for(const g of groups){
        await place(g,0)
        for(let i=0;i<6;i++){
          const o=(i-2.5)*.76,c=g[i][0]==='C',y=c?1.16:g[i][0]==='F'?1.56:1.63
          await look(spot(o+.16,.98,y+.05),spot(o,0,y));tiles.push(await snap({x:W/2-300,y:H/2-330,width:600,height:660}))
        }
      }
      await sheet('faces-'+time,tiles,6,400,440)
    }
    for(const [name,turn,walk] of [['bodies',.25],['back',Math.PI-.3],['walk',1.35,1]])if(wants(name)){
      const tiles=[]
      for(const g of groups){
        await place(g,turn,walk)
        for(let i=0;i<6;i++){
          const o=(i-2.5)*.76,h=g[i][0]==='C'?.74:.92
          await look(spot(o+.1,2.45,h+.32),spot(o,0,h));tiles.push(await snap({x:W/2-210,y:0,width:420,height:H}))
        }
      }
      await sheet(name+'-'+time,tiles,6,378,846)
    }
    if(wants('hero')){
      const tiles=[]
      await place([],0)
      await p.evaluate(([at,h])=>__probe.goto(at,h),[base,F])
      for(const [e,a] of [[[.2,1,1.72],[0,0,1.66]],[[1.4,2.2,1.5],[0,0,.98]],[[-1.6,-2.6,1.9],[0,0,1.05]]]){await look(spot(...e),spot(...a));tiles.push(await snap({x:W/2-350,y:0,width:700,height:H}))}
      await sheet('hero-'+time,tiles,3,700,H)
    }
  }
  if(wants('street')){await stand([],0);await p.evaluate(()=>{for(const w of __probe.walkers()){delete w.dead;w.dead=null;w.live=false}})}
  if(wants('street')){
    for(const time of when.split(','))for(const [name,at,h] of [['asan',[318,-151],1.056],['newroad',[455,668],0],['thamel',[197,-997],.2]]){
      await p.evaluate(async([t,at,h])=>{
        const q=__probe;q.setTime(t==='night'?19.6:10.4,'paused',true);q.setWeather({rain:t==='rain'?1:0,cloud:t==='rain'?1:.1,fog:0},true)
        q.look(null);q.manualFrames(false);q.goto(at,h);await new Promise(r=>setTimeout(r,2600))
      },[time,at,h])
      await p.screenshot({path:`${out}/${name}-${time}.jpg`,quality:88,type:'jpeg'});console.log(`${out}/${name}-${time}.jpg`)
    }
  }
  // Best alone: people who were posed for a sheet do not walk on at once.
  if(wants('slide'))for(const [at,h] of [[[318,-151],1.056],[[455,668],0],[[197,-997],.2]]){
    // Speed over the ground of the ball of the slower foot of everybody who walks, in cm/s: a planted one stands still.
    const rows=await p.evaluate(async([at,h])=>{
      const q=__probe,all=[];q.look(null);q.manualFrames(false);q.goto(at,h);await new Promise(r=>setTimeout(r,2600))
      const end=performance.now()+8000,old=new Map()
      while(performance.now()<end){
        const t=await new Promise(requestAnimationFrame)
        for(const w of q.walkers())if(w.root.visible&&w.live&&!w.job&&!w.still&&!w.waiting&&!w.dead&&Math.hypot(w.root.position.x-at[0],w.root.position.z-at[1])<13){
          let feet=w.lookFeet;if(!feet){const s=[];w.root.traverse(o=>o.skeleton&&s.push(o.skeleton));const bones=s.flatMap(k=>k.bones);feet=w.lookFeet=['L','R'].map(k=>bones.find(b=>b.name==='Bip01_'+k+'_Toe0'))}
          const e=w.root.matrix.elements,now=feet.map(b=>{const m=b.matrixWorld.elements;return [e[0]*m[12]+e[8]*m[14]+e[12],e[5]*m[13],e[2]*m[12]+e[10]*m[14]+e[14]]})
          const trail=old.get(w)??[];old.set(w,trail);trail.push({t,now,at:[e[12],e[14]]});while(trail.length>2&&t-trail[1].t>90)trail.shift()
          const was=trail[0];if(t-was.t<70||t-was.t>150)continue
          const dt=(t-was.t)/1000,go=[0,1].map(k=>100*Math.hypot(now[k][0]-was.now[k][0],now[k][2]-was.now[k][2])/dt),v=Math.hypot(e[12]-was.at[0],e[14]-was.at[1])/dt
          if(v>.3)all.push([Math.min(...go),v*100])
        }else old.delete(w)
      }
      const s=all.map(r=>r[0]).sort((a,b)=>a-b);return {samples:s.length,median:s[s.length>>1],p90:s[Math.floor(s.length*.9)],pace:all.reduce((n,r)=>n+r[1],0)/all.length}
    },[at,h]);console.log('foot slide cm/s',at.join(),JSON.stringify(rows))
  }
}finally{await b.close()}
