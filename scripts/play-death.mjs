// Exercise the actual offline build, including detached crowd rigs and the
// first use of every effect. Only placement and the simulation clock are staged.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {openBrowser,capturePage} from './headless.mjs'
import {valley} from './load.mjs'
import {stageBystanders} from './melee-fixture.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
process.env.GALLI_GPU??='metal'
const out='checks/death',index=cityIndex(valley(),places)
mkdirSync(out,{recursive:true})
const browser=await openBrowser()
try{
  const page=await capturePage(browser,1140,720,false,true),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const run=(fn,arg)=>page.evaluate(fn,arg),key=k=>page.keyboard.press(k)
  const step=n=>run(n=>__probe.combatStep(n),n)
  // Only CPU rasterisation is deferred between measured poses. Keep
  // every step, including the passage through the resting crowd.
  const paint=()=>run(()=>{window.paintView=true})
  const shot=async name=>{
    await page.screenshot({path:out+'/'+name+'.png',animations:'disabled'})
    await run(()=>{window.paintView=false})
  }
  const programs=await run(()=>{
    __probe.manualFrames(true)
    document.getElementById('mouseLook').click()
    window.place=(kind,x,z,yaw,job=null)=>{
      // An M02, M03 or F03 can be an elder. Preserve that protection and
      // stage a different adult of the same strength when none is available.
      const pool=__probe.walkers(),other={M02:'M08',M03:'M07',F03:'F08'}[kind]
      const free=w=>!w.role&&!w.entry&&!w.job&&!w.dead&&!w.hidden&&!w.fight&&!w.worshipper&&(kind!=='M02'||w.id%3!==1)
      const w=pool.find(w=>w.kind===kind&&free(w)&&(!other||w.elder===false))??
        (other&&pool.find(w=>w.kind===other&&free(w)))
      if(!w)throw Error('No '+kind)
      Object.assign(w,{live:true,job,still:true,sleep:false,stuck:true,newPose:true,at:[x,z],pos:[x,z],yaw,
        task:null,twist:0,hop:0,off2:[0,0],jump:0,shove:[0,0],reaction:null,cross:null,kerb:0,paved:false})
      w.player.play('idle',1,false)
      return w
    }
    return __probe.info().stats.programs
  })
  async function setup(x,z,kind='M02',yaw=Math.PI,night=false,rain=0,ride=null){
    // Restart parks the current vehicle. Leave the previous test's vehicle
    // outside the square so it can't block the next approach.
    await run(()=>{const r=__probe.pose().ride;if(r)__probe.mount(r.kind,[-252,281],0)})
    await key('r')
    const y=index.level(x,z)
    await run(({x,z,y,kind,yaw,night,rain,ride})=>{
      const g=__probe
      let seed=423
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
      g.look(null);g.light(night,rain);g.goto([x,z+(ride?2.45:1.04)],0)
      g.look([x+3.08,y+1.56,z+.51],[x,y+.94,z-.1])
      // A jump across the valley needs a few draws to stream the close tiles.
      for(let i=0;i<12;i++)g.combatStep(1)
      // Let the first street-job refresh finish before seating our seller.
      if(kind==='M07')for(let i=0;i<32;i++)g.combatStep(1)
      for(const w of g.walkers())if(w.live&&Math.hypot(w.pos[0]-x,w.pos[1]-z)<4&&!w.job)w.live=false
      window.actor=place(kind,x,z,yaw)
      g.combatStep(1)
      window.strikeVehicle=kind=>{
        const a=actor.at
        g.mount(kind,[a[0],a[1]+(kind==='taxi'?2.19:.96)],0);g.velocity(16);g.step(1)
      }
      if(ride)strikeVehicle(ride)
    },{x,z,y,kind,yaw,night,rain,ride})
  }
  async function pose(name){
    const result=await run(()=> {
      const w=actor,d=w.dead
      if(!d)throw Error('Alive '+JSON.stringify(__probe.combat()))
      const model=w.root.children[0].children.find(o=>o.skeleton),bones=model.skeleton.bones
      const sites={}
      for(const b of bones)if(/^Bip01_(Head|Pelvis|[LR]_(Hand|Foot|Calf|Forearm|Toe0))$/.test(b.name)){
        const p=b.position.clone().setFromMatrixPosition(b.matrixWorld).applyMatrix4(w.root.matrix)
        sites[b.name.slice(6)]=[p.x,p.y-d.y,p.z]
      }
      const heights={}
      for(const mesh of w.root.children[0].children)if(mesh.skeleton&&mesh.visible){
        mesh.skeleton.update()
        const v=w.root.position.clone()
        for(let i=0;i<mesh.geometry.attributes.position.count;i+=3){
          mesh.getVertexPosition(i,v)
          const tag=v.z>.61?'head':v.z<-.61?'feet':Math.abs(v.x)>.3?'arms':'body'
          heights[tag]=Math.min(heights[tag]??10,v.y)
        }
      }
      return {heights,at:w.at,y:d.y,sites,rev:model.skeleton.rig.userData.rev,visible:w.root.visible}
    })
    assert(result.visible)
    for(const [joint,[x,,z]] of Object.entries(result.sites))assert(!index.inside(x,z,.06),name+' '+joint+' through wall')
    console.log(name,result.at.map(v=>v.toFixed(2)),result.y,result.heights)
    return result
  }
  async function kill(name,x,z,kind,yaw,night=false,rain=0,ride=null){
    await setup(x,z,kind,yaw,night,rain,ride)
    const startPrograms=await run(()=>__probe.info().stats.programs)
    if(name==='punch'){
      // Let the kick window close after the first pair, then finish with fists.
      await key('j');await key('j');await step(90);await key('j');await key('j')
    }else if(!ride){
      await key('j')
      if(kind==='M02'){await key('j');await key('j')}
      else await key('k')
    }
    let state
    for(let i=0;i<55;i++){
      if(!ride)await run(stageBystanders,false)
      state=await step(ride?1:2)
      if(state.bodies.length)break
    }
    assert(state.bodies.length,name+' '+JSON.stringify(state))
    assert(!state.foes.length)
    if(name==='punch')assert.equal(state.hero.action,'right')
    await paint()
    state=await step(ride?1:5)
    assert(state.blood.spray>0)
    await shot(name+'-contact')
    if(ride){
      const travel=await run(()=>({z:actor.dead.z0-actor.dead.z,at:actor.at,ride:__probe.pose().pos}))
      console.log(name,'throw',travel)
      assert(travel.z>2.5&&travel.at[1]<travel.ride[1]-(ride==='taxi'?1.76:.8))
      await run(()=>__probe.velocity(0))
    }
    await step(60)
    await paint()
    await run(name=>{
      const {x,z,y,dx,dz}=actor.dead,g=__probe
      if(name==='wall'){g.look([x-1,y+1.54,z+2.63],[x,y+.14,z]);return}
      if(name==='phone'){g.look([x+1.3,y+2.85,z-3.25],[x,y+.1,z-.54]);return}
      g.look([x-dz*2.42-dx*.38,y+1.78,z+dx*2.42-dz*.38],[x,y+.16,z])
    },name)
    await shot(name+'-rest')
    const rest=await pose(name)
    await paint()
    state=await step(480)
    assert(state.bodies[0].rest&&state.blood.pools>0)
    assert.deepEqual(await pose(name+' 8s'),rest)
    await shot(name+'-8s')
    assert.equal(await run(()=>__probe.info().stats.programs),startPrograms)
  }
  await kill('punch',-248,234,'M02',Math.PI)
  await kill('combo',-254,204,'M02',Math.PI)
  await kill('kick',-248,234,'F03',Math.PI*.5)
  await kill('wall',-323,198.45,'M02',Math.PI)
  await kill('taxi',-249,232,'F03',0,false,0,'taxi')
  await run(()=>document.getElementById('blood').click())
  assert.equal(await run(()=>JSON.parse(localStorage.getItem('galli-settings')).blood),false)
  await setup(-246,229,'M02',0,false,0,'taxi')
  const off=await step(7)
  assert.equal(off.bodies.length,1,JSON.stringify(off));assert.deepEqual(off.blood,{spray:0,marks:0,pools:0})
  await run(()=>__probe.velocity(0));await step(160)
  await paint()
  await run(()=>{const {x,y,z}=actor.dead;__probe.look([x+1.9,y+3,z+1.7],[x,y+.15,z])})
  await shot('blood-off')
  assert(await run(()=>actor.dead&&!actor.stained))
  await run(()=>{document.getElementById('blood').click();__probe.goto([318,-161],0)})
  assert.equal((await step(1)).bodies.length,0)
  for(const kind of ['C01','M14','M07']){
    await setup(-248,234,kind)
    if(kind==='M07')await run(()=>{actor.job={x:-248,z:234,yaw:Math.PI,type:'sort',seat:.43,stool:true}})
    await key('k');await step(27)
    assert(await run(()=>!actor.stained&&!actor.dead&&!actor.fight&&!actor.injury),kind+' kick')
    if(kind==='M07')assert(await run(()=>actor.job?.seat))
    await run(()=>{strikeVehicle('taxi');const q=__probe.pose();if(q.speed<10||Math.hypot(q.pos[0]-actor.at[0],q.pos[1]-actor.at[1])>2.5)throw Error('Bad vehicle setup '+JSON.stringify({kind:actor.kind,at:actor.at,q,cars:__probe.cars().filter(c=>Math.hypot(c.x-actor.at[0],c.z-actor.at[1])<5)}))})
    const result=await step(3)
    assert(await run(()=>!actor.stained&&!actor.dead&&!actor.fight&&!actor.injury),kind+' taxi')
    if(kind==='M07')assert(await run(()=>actor.job?.seat))
    assert.equal(result.blood.marks,0);assert.equal(result.bodies.length,0)
  }
  await setup(-254,226)
  const crowd=await run(()=>{
    const g=__probe,all=g.walkers()
    for(const w of all)if(w.live&&!w.job&&Math.hypot(w.pos[0]+254,w.pos[1]-226)<11)w.live=false
    const roles=['M02','F03','M08','M17','F06','M03']
    const witnesses=place('F02',-253,223,1)
    for(let i=0;i<6;i++){
      const x=-254+i*1.63,z=226+(i%2)*1.1
      window.actor=place(roles[i],x,z,i*.83)
      strikeVehicle('taxi');g.combatStep(3)
      if(!actor.dead)throw Error('Missed '+actor.kind+' at '+[x,z])
      g.velocity(0);g.combatStep(8)
    }
    g.combatStep(78)
    window.paintView=true
    g.look([-248.5,7.65,227.6],[-248.25,.15,221.92])
    return {shocked:witnesses.reaction?.shock,scared:witnesses.lastLine,bodies:g.combat().bodies}
  })
  console.log('Crowd',crowd)
  assert.equal(crowd.bodies.length,6);assert(crowd.shocked)
  await shot('six')
  const passage=await run(()=>{
    const g=__probe,w=place('M15',-244,223,-Math.PI/2),b=actor
    // Move a walker's planned line through the middle of the resting body.
    // The page still supplies its usual elbow, obstacle and animation passes.
    w.player.play('walk',1,false)
    let min=10
    for(let i=-95;i<=95;i++){
      w.pos[0]=b.at[0]-i*.02;w.pos[1]=b.at[1]
      g.combatStep(1)
      min=Math.min(min,Math.hypot(w.at[0]-b.at[0],w.at[1]-b.at[1]))
    }
    return {min,passed:b.at[0]-w.at[0]}
  })
  console.log('Passage',passage)
  assert(passage.min>.38&&passage.passed>1)
  await paint()
  assert.equal((await step(3800)).bodies.length,6)
  await shot('six-passing')
  await run(()=>{const g=__probe;g.look(null);g.mount('taxi',[-249,280],Math.PI);g.combatStep(3)})
  assert.equal((await step(60)).bodies.length,0)
  assert(await run(()=>__probe.walkers().every(w=>!w.dead&&!w.stained)))
  await key('r')
  assert.equal((await step(1)).blood.marks,0)
  await kill('moto',-248,234,'M02',Math.PI*.5,true,1,'moto')
  await kill('asan',315,-159,'M02',Math.PI,false,1)
  await kill('steps',-1760.55,-975.22,'M02',Math.PI)
  await page.setViewportSize({width:390,height:844})
  await kill('phone',315,-159,'M02',Math.PI,false)
  assert.equal((await step(3650)).bodies.length,1,'near past a minute')
  assert.equal((await step(4050)).blood.marks,0,'stains have dried')
  assert.equal((await step(1)).bodies.length,1)
  await page.setViewportSize({width:1140,height:720})
  await run(()=>document.getElementById('blood').click())
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.__probe)
  assert.equal(await run(()=>document.getElementById('blood').checked),false)
  assert.deepEqual(errors,[])
  console.log('Programs',programs)
}finally{await browser.close()}
