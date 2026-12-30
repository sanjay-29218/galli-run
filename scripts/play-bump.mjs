// Real movement inputs in the offline page. An idle pedestrian from the live
// pool is placed in the test lane so the same approach can be repeated.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {openBrowser,capturePage} from './headless.mjs'
process.env.GALLI_GPU??='metal'
const out=process.argv[3]??'checks/bump',browser=await openBrowser()
const foley=JSON.parse(readFileSync('assets/runtime/foley.json'))
mkdirSync(out,{recursive:true})
try{
  const page=await capturePage(browser,940,610,false,true),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const run=(fn,arg)=>page.evaluate(fn,arg),key=page.keyboard
  const device=await page.context().newCDPSession(page)
  await device.send('Emulation.setTouchEmulationEnabled',{enabled:true})
  const touch=(type,y)=>device.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:284,y}]:[]})
  async function start(pace){
    if(pace==='walk'){
      await touch('touchStart',410);await touch('touchMove',388)
    }else{
      if(pace==='sprint')await key.down('Shift')
      await key.down('w')
    }
  }
  async function stop(pace){
    if(pace==='walk')await touch('touchEnd')
    else{await key.up('w');await key.up('Shift')}
  }
  const advance=n=>run(n=>{
    for(;n>0;n-=3)__probe.combatStep(Math.min(3,n))
    const w=window.actor
    return {at:w.at,move:w.reaction?.pace,down:w.reaction?.down,fight:!!w.fight,
      hp:__probe.combat().hp,pos:__probe.pose().pos}
  },n)
  await run(()=>{
    __probe.manualFrames(true);__probe.setTime(9.4,'paused',true)
    const quality=document.getElementById('quality')
    quality.value='high';quality.dispatchEvent(new Event('change'))
    const play=AudioBufferSourceNode.prototype.start
    window.heard=[]
    AudioBufferSourceNode.prototype.start=function(...args){
      if(!this.loop&&this.buffer)heard.push([this.buffer.length,this.playbackRate.value])
      return play.apply(this,args)
    }
  })
  // Fast-forwarding skips the wall time the audio worker normally gets
  // before reaching the first pedestrian. Unlock the device and wait for it.
  await key.press('Control')
  await page.waitForFunction(()=>__probe.pose().heard)
  async function place(who,face,lane=false){
    await key.press('r')
    await run(({who,face,lane})=>{
      // On software GL defer the eight camera-settling draws, then paint
      // the entire approach and each timed reaction in full.
      window.paintView=false
      // The square keeps through traffic out of the run-up.
      const g=__probe,[x,z]=lane?[313,77]:[-248,234]
      // Move the focus over 6 m to refresh jobs, under 15 m to keep the crowd.
      if(who==='seller'){g.look(null);g.goto([x-9,z],0);g.combatStep(1)}
      if(!g.clearAt(x,z,.4)||!g.clearAt(x,z+2.6,.4))throw Error('Obstructed bump fixture')
      g.goto([x,z+2.6],0)
      g.look(lane?[x+.67,1.78,z+3.6]:[x+3.72,1.42,z+1.12],[x,1,z-.31])
      window.paintView=true
      if(who==='seller')g.combatStep(1)
      const list=g.walkers()
      const kind={man:'M02',woman:'F03',child:'C01',monk:'M14',seller:'M07'}[who]
      // The adult sprint and repeated-contact cases need an adult who
      // can fall or react. Elder variants stay protected like the monks.
      const other={man:'M08',woman:'F08'}[who]
      const free=o=>!o.job&&!o.hidden&&!o.worshipper&&!o.role&&!o.entry&&(who!=='man'||o.id%3!==1)
      const w=window.actor=list.find(o=>o.kind===kind&&free(o)&&(!other||o.elder===false))??
        (other&&list.find(o=>o.kind===other&&free(o)))
      if(!w)throw Error('No '+who+' available for the approach')
      const set=(o,x,z,yaw,job=null)=>{
        Object.assign(o,{job,live:true,hidden:false,sleep:false,still:true,newPose:true,stuck:false,
          pos:[x,z],at:[x,z],yaw,twist:0,hop:0,off2:[0,0],jump:0,shove:[0,0],cross:null,kerb:0,paved:false})
        o.player.play('idle',1,false)
      }
      // Retiring an extra immediately respawns them, sometimes between the
      // courier and the staged actor. Keep the approach clear for this strike.
      for(const o of list)if(o!==w&&o.live&&Math.abs(o.pos[0]-x)<1.9&&Math.abs(o.pos[1]-z)<4.2){
        if(o.job)o.live=false
        else set(o,x+(o.id%2?1:-1)*(3.2+o.id%4),z+4-o.id%9,0)
      }
      const yaw={front:Math.PI,side:Math.PI*.5,behind:0}[face]
      set(w,x+.035,z,yaw,who==='seller'?{x:x+.035,z,yaw,seat:.43,stool:true,type:'sort'}:null)
      set(list.find(o=>o.kind==='M03'&&!o.job),x-(lane?.36:2.8),z-(lane?3:1.5),1.5)
      g.combatStep(1)
      window.initial=w.at.slice();heard.length=0
    },{who,face,lane})
  }
  async function strike(pace,hold=false){
    await start(pace)
    const data=await run(()=>{
      const g=__probe,w=actor,n=w.bumps
      let closest=100,drift=0
      for(let i=0;i<52;i++){
        const before=g.pose()
        g.combatStep(3)
        const s=g.pose(),d=Math.hypot(w.at[0]-s.pos[0],w.at[1]-s.pos[1])
        closest=Math.min(d,closest)
        if(w.bumps>n){
          const b=w.reaction
          return {initial,id:w.lastLine,mood:b.mood,pace:b.pace,rank:b.rank,down:b.down,bumps:w.bumps,closest,drift,
            watching:g.walkers().filter(o=>o.reaction?.watch).length,hp:g.combat().hp,
            speed:[before.speed,s.speed],programs:g.info().stats.programs,visible:[...document.querySelectorAll('.scold:not([hidden])')].map(el=>el.textContent)}
        }
        if(!n)drift=Math.max(drift,Math.hypot(w.at[0]-initial[0],w.at[1]-initial[1]))
      }
      throw Error('Missed '+JSON.stringify({closest,p:g.pose(),at:w.at,n,kind:w.kind,live:w.live,job:w.job?.type}))
    })
    if(!hold)await stop(pace)
    assert(data.closest>=.5)
    assert(data.drift<.01,'moved before contact')
    assert(data.watching<=3)
    assert(data.visible.length<=2)
    return data
  }
  const shot=name=>page.screenshot({path:out+'/'+name+'.png'})
  const faces=['front','side','behind']
  for(const lane of [false,true])for(const who of ['man','woman','child','monk','seller'])for(const [i,pace] of ['walk','jog','sprint'].entries())for(const face of faces){
    const name=(lane?'lane-':'')+[who,pace,face].join('-')
    if(process.argv[2]&&!name.match(process.argv[2]))continue
    await place(who,face,lane)
    const b=await strike(pace)
    console.log(name,JSON.stringify(b))
    assert.equal(b.rank,i)
    assert(b.speed[1]<b.speed[0]*[.85,.55,.24][i])
    assert(b.visible.length)
    assert.equal(b.hp,i===2?98:100)
    assert.equal(b.down,i===2&&['man','woman'].includes(who))
    if(who==='child'||who==='monk')assert.equal(b.id,who==='child'?'aama':'calm')
    assert(b.watching>=1)
    const sound=await run(async grunt=>{
      const bytes=await galliBlob('voices.json')
      if(!bytes)return heard.find(([length])=>length===grunt)
      const table=JSON.parse(new TextDecoder().decode(bytes)),w=actor
      const name=w.lastLine+(w.child||w.gender==='female'?'-f':'-m')
      return heard.find(([length])=>length===table[name]?.[1])??null
    },foley[who==='woman'?'hurtF':'hurt'][1])
    assert(sound,'missing voice '+b.id)
    assert(who==='child'?Math.abs(sound[1]-1.35)<1e-5:sound[1]>=.9&&sound[1]<=1.1)
    await shot(name+'-0')
    await advance(18);await shot(name+'-300')
    const r=await advance(42);await shot(name+'-1000')
    const d=Math.hypot(r.at[0]-b.initial[0],r.at[1]-b.initial[1])
    console.log('displacement',d.toFixed(3))
    if(who==='seller')assert(d<.001)
    else assert(d>.36)
    if(b.down)assert(!(await advance(96)).down)
  }
  if(!process.argv[2]||'other'.match(process.argv[2])){
    await place('man','front',true)
    const b=await strike('jog',true)
    const r=await advance(64);await stop('jog')
    console.log('lane',b,r)
    assert(r.pos[1]<76)
    await shot('lane')
    for(const who of ['man','woman','job']){
      await place(who==='job'?'man':who,'front')
      if(who==='job')assert(await run(()=>__probe.jobs.begin('steps')))
      for(let i=1;i<=3;i++){
        if(i>1)await run(()=>{const [x,z]=actor.at;__probe.goto([x,z+1.73],0);__probe.combatStep(2)})
        const b=await strike('jog')
        assert.equal(b.bumps,i)
        assert.equal(b.mood,i===3?'angry':'hard')
        const r=await advance(69)
        console.log('memory',who,i,r)
        assert.equal(r.fight,who==='man'&&i===3)
      }
      await shot(who+'-third')
      if(who==='job')assert.equal(await run(()=>__probe.jobs.state()?.id),'steps')
    }
    await place('woman','front')
    await run(()=>{__probe.goto([actor.at[0],actor.at[1]+.68],0)})
    await advance(90)
    assert.equal(await run(()=>actor.bumps),0)
    await key.press('r')
    await run(()=>{__probe.look(null);__probe.goto([318,-151],0);__probe.combatStep(3)})
    await key.press('t')
    const auto=await run(()=>{
      const g=__probe,a=g.pose().pos
      let near=99
      for(let i=0;i<95;i++){
        g.combatStep(3)
        const p=g.pose().pos
        for(const w of g.walkers())if(w.live&&w.at)near=Math.min(near,Math.hypot(w.at[0]-p[0],w.at[1]-p[1]))
      }
      const s=g.pose()
      return {near,metres:Math.hypot(s.pos[0]-a[0],s.pos[1]-a[1]),auto:s.auto,bumps:g.walkers().filter(w=>w.bumps).length}
    })
    console.log('Asan',auto)
    assert(auto.metres>6&&auto.bumps===0&&auto.near>.49)
    await shot('asan')
    await place('man','side')
    await run(()=>document.getElementById('talkBack').click())
    assert(!(await strike('jog')).visible.length)
    assert.equal(await run(()=>JSON.parse(localStorage.getItem('galli-settings')).talkBack),false)
    await run(()=>document.getElementById('talkBack').click())
    await place('woman','front')
    await key.press('n')
    const muted=await strike('jog')
    assert(muted.visible.length)
    assert.deepEqual(await run(()=>heard),[])
    await key.press('n')
    for(const kind of ['moto','taxi']){
      // Reset parks the previous bike where it stopped. Clear the taxi's run-up first.
      await run(()=>{const ride=__probe.pose().ride;if(ride)__probe.mount(ride.kind,[-252,281],0)})
      await place('man','front')
      const yell=await run(kind=>{
        const at=[initial[0]-.035,initial[1]+2.6]
        __probe.mount(kind,at,0)
        if(Math.hypot(...__probe.pose().pos.map((v,i)=>v-at[i]))>.01)throw Error('Vehicle displaced from run-up')
        __probe.velocity(10)
        for(let i=0;i<12;i++)__probe.combatStep(1)
        return {line:actor.lastLine,leap:actor.jump,hit:!!actor.fight,
          injured:actor.reaction?.vehicle&&actor.reaction.down&&actor.injury>0&&actor.injury<61&&!actor.dead,
          count:document.querySelectorAll('.scold:not([hidden])').length}
      },kind)
      console.log(kind,yell)
      if(kind==='taxi')assert(yell.injured)
      else assert(yell.leap||yell.hit||yell.injured)
      assert(['ouch','mad','donkey','owl','shame'].includes(yell.line)&&yell.count===1)
    }
  }
  if(!process.argv[2]||'phone'.match(process.argv[2])){
    await page.setViewportSize({width:390,height:844})
    await page.emulateMedia({reducedMotion:'reduce'})
    await place('woman','front',true)
    const b=await strike('jog')
    assert(b.visible.length)
    await advance(18)
    const boxes=await run(()=>[...document.querySelectorAll('.scold:not([hidden])')].map(el=>{
      const box=el.getBoundingClientRect()
      return [box.left,box.right,box.top,box.bottom,getComputedStyle(el).animationName,el.getAttribute('aria-hidden')]
    }))
    console.log('phone',boxes)
    assert(boxes.length&&boxes.every(([l,r,t,b,a,h])=>l>=0&&r<=390&&t>=0&&b<=844&&a==='none'&&h==='true'))
    await shot('phone')
    for(const eye of [[313,1.7,80],[319,1.7,77]]){
      const count=await run(eye=>{
        __probe.look(eye,eye[0]===313?[313,1,85]:[313,1,77])
        __probe.combatStep(1)
        return document.querySelectorAll('.scold:not([hidden])').length
      },eye)
      assert.equal(count,0,'bubble visible behind camera or through a wall')
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
