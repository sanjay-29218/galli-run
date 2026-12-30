// Drives at people who see it coming: at speed some freeze or leap too late, slowly or after
// the horn they get away, and children, elders and monks always do.  node scripts/run-over-check.mjs [seconds]
process.env.GALLI_GPU??='metal'
import {strict as assert} from 'node:assert'
import {openBrowser,rulesPage} from './headless.mjs'
// A second, repeatable sample for machines where drawing one round in
// Chromium takes longer than the entire sampling window. Same page inputs,
// simulation, time budget and verdict. The regular check still uses Chromium.
const rules=process.argv.includes('--rules'),seconds=+(process.argv.slice(2).find(a=>a!=='--rules')||60)
const clock=performance,b=rules?null:await openBrowser()
async function nodePage(){
  const game=await import('./whole-game.mjs')
  const g=await game.boot({before:()=>{location.hash='#qa'}})
  // The Node crowd uses adult stand-ins and has no gait renderer to
  // assign ages. Give it elders from the same sets of models as gait.js.
  for(const w of g.world.list)if(['M02','M03','F03'].includes(w.kind))w.elder=true
  return {errors:g.errors,evaluate:(fn,arg)=>fn(arg),async waitForTimeout(ms){
    for(let i=0;i<Math.round(ms*.06);i++)await game.root.pass(1000/60)
  }}
}
try{
  const p=rules?await nodePage():await rulesPage(b,640,400),errors=rules?p.errors:[]
  if(!rules)p.on('pageerror',e=>errors.push(e.message))
  const spots=[[455,668],[300,-160],[197,-997],[-246,229],[5228,-1625]]
  const total={},end=clock.now()+seconds*1000
  for(let k=0;clock.now()<end;k++){
    await p.evaluate(at=>{__probe.setTime(11,'paused',true);__probe.manualFrames(false);__probe.goto(at,0)},spots[k%spots.length]);await p.waitForTimeout(k?700:2500)
    const r=await p.evaluate(round=>{
      const g=__probe,out={};g.manualFrames(true)
      // Interleave cases. Four consecutive fast runs used up the clear
      // approaches before a driver with a horn ever got a turn.
      const cases=[['taxi 55 km/h','taxi',15.3],['taxi 15 km/h','taxi',4.2],['taxi 55 + horn','taxi',15.3,1],['moto 55 km/h','moto',15.3],['protected','taxi',15.3,0,1]]
      for(let n=0;n<4;n++){
        for(let j=0;j<cases.length;j++){
          const [name,kind,v,horn,safe]=cases[(j+n+round)%cases.length]
          const o=out[name]??={tries:0,hit:0,dead:0,kept:[]}
          const notice=1.6+v*(horn?1.05:.62),far=notice+v*.25,origin=g.pose().pos
          // Prefer a walker travelling along the clear lane. A crossing walker
          // can be two metres off the driver's line at the notice distance,
          // even on a collision course, and cannot be scored by this test.
          const approaches=[]
          const walkers=g.walkers().filter(w=>w.live&&w.at&&!w.dead&&!w.fight&&!w.job&&!w.reaction&&!w.sleep&&!w.worshipper&&!w.injury&&!w.role&&(safe?w.child||w.monk||w.kind==='M14'||w.elder:/^[MF]\d\d$/.test(w.kind)&&!w.child&&!w.monk&&!w.elder&&!['M14','M05'].includes(w.kind)))
          // A jump of over 15 metres repopulates the crowd (people.js).
          // Start near the current driver so the horn run, which begins
          // 21 m from the walker, still tracks the same person.
          for(const w of walkers)for(let i=0;i<16;i++){
            const a=i*Math.PI/8
            const jump=Math.hypot(w.at[0]-Math.sin(a)*far-origin[0],w.at[1]+Math.cos(a)*far-origin[1])
            if(jump>12)continue
            const crossing=w.still||w.waiting?0:Math.abs(Math.sin(a-w.yaw))*(w.speed||1)*notice/v
            approaches.push({w,a,rank:crossing+jump*.015+Math.random()*.2})
          }
          const found=approaches.sort((a,b)=>a.rank-b.rank).find(({w,a})=>{
            for(let d=-4;d<=22;d++)for(const s of [-1.6,0,1.6]){
              const x=w.at[0]-Math.sin(a)*d+Math.cos(a)*s,z=w.at[1]+Math.cos(a)*d+Math.sin(a)*s
              if(!g.clearAt(x,z,.5))return false
            }
            return true
          })
          const w=found?.w
          if(!w)continue
          // They notice at this distance; start a quarter of a second before it.
          const a=found.a,identity=w.outfit
          // Steer like a driver who means it: at where they will be.
          const was=[...w.at];g.combatStep(6);const vx=(w.at[0]-was[0])*10,vz=(w.at[1]-was[1])*10,t=far/v
          const aim=[w.at[0]+vx*t,w.at[1]+vz*t]
          g.mount(kind,[aim[0]-Math.sin(a)*far,aim[1]+Math.cos(a)*far],a);w.sees=null;w.jump=0
          if(horn)dispatchEvent(new KeyboardEvent('keydown',{code:'KeyH'}))
          let hit=false,at=aim
          let off=false,lined=false
          for(let i=0;i<110&&!hit;i++){if(!g.pose().ride){off=true;break}g.velocity(Math.max(v,0));g.combatStep(1);hit=!!(w.dead||w.injury||w.fight||w.reaction?.vehicle);const q=g.pose(),X=w.at[0]-q.pos[0],Z=w.at[1]-q.pos[1],ahead=X*Math.sin(a)-Z*Math.cos(a),side=X*Math.cos(a)+Z*Math.sin(a)
            if(ahead>notice&&w.live)lined=Math.abs(side)<.75
            if((q.pos[0]-at[0])*Math.sin(a)-(q.pos[1]-at[1])*Math.cos(a)>4)break}
          // Only runs that were on course count, not those that met a wall or another car.
          if(horn)dispatchEvent(new KeyboardEvent('keyup',{code:'KeyH'}))
          if(off||!lined||identity!==w.outfit)continue
          o.tries++;if(hit)o.hit++;if(w.dead){o.dead++;o.kept.push(+(g.pose().speed/v).toFixed(2))}
        }
      }
      return out
    },k)
    for(const n in r){const t=total[n]??={tries:0,hit:0,dead:0,kept:[]};t.tries+=r[n].tries;t.hit+=r[n].hit;t.dead+=r[n].dead;t.kept.push(...r[n].kept)}
  }
  for(const n in total){const t=total[n];console.log(n.padEnd(16),'tries',t.tries,'hit',t.hit,'dead',t.dead,'speed kept',t.kept.length?Math.min(...t.kept):'-')}
  for(const [name,sample] of Object.entries(total))assert(sample.tries>0,'no qualifying runs for '+name)
  const share=n=>total[n].hit/total[n].tries
  assert(share('taxi 55 km/h')>.45&&share('taxi 55 km/h')<.95);assert(share('taxi 15 km/h')<.2);assert(share('taxi 55 + horn')<.25);assert.equal(total.protected.hit,0)
  assert.deepEqual(errors,[])
}finally{await b?.close()}
