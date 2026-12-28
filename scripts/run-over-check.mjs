// Drives at people who see it coming: at speed some freeze or leap too late, slowly or after
// the horn they get away, and children and monks always do.  node scripts/run-over-check.mjs [seconds]
process.env.GALLI_GPU??='metal'
import {strict as assert} from 'node:assert'
import {openBrowser,capturePage} from './headless.mjs'
const seconds=+(process.argv[2]||60),b=await openBrowser()
try{
  const p=await capturePage(b,640,400),errors=[];p.on('pageerror',e=>errors.push(e.message))
  const spots=[[455,668],[300,-160],[197,-997],[-246,229],[5228,-1625]]
  const total={},end=Date.now()+seconds*1000
  for(let k=0;Date.now()<end;k++){
    await p.evaluate(at=>{__probe.setTime(11,'paused',true);__probe.manualFrames(false);__probe.goto(at,0)},spots[k%spots.length]);await p.waitForTimeout(k?700:2500)
    const r=await p.evaluate(()=>{
      const g=__probe,out={};g.manualFrames(true)
      for(const [name,kind,v,horn,safe] of [['taxi 55 km/h','taxi',15.3],['taxi 15 km/h','taxi',4.2],['taxi 55 + horn','taxi',15.3,1],['moto 55 km/h','moto',15.3],['protected','taxi',15.3,0,1]]){
        const o=out[name]={tries:0,hit:0,dead:0,kept:[]}
        for(let n=0;n<4;n++){
          const w=g.walkers().filter(w=>w.live&&w.at&&!w.dead&&!w.fight&&!w.job&&!w.reaction&&!w.sleep&&!w.worshipper&&!w.injury&&(safe?w.child||w.monk:/^[MF]\d\d$/.test(w.kind)&&!w.child&&!w.monk&&!['M14','M05'].includes(w.kind)))
            .map(w=>[w,Math.hypot(w.at[0]-g.pose().pos[0],w.at[1]-g.pose().pos[1])+Math.random()*14]).sort((a,b)=>a[1]-b[1]).map(([w])=>w).find(w=>{
              // A clear run-up along some direction.
              for(let i=0;i<16;i++){const a=i*Math.PI/8;let ok=true
                for(let d=-4;d<=22&&ok;d+=1)for(const s of [-1.6,0,1.6]){const x=w.at[0]-Math.sin(a)*d+Math.cos(a)*s,z=w.at[1]+Math.cos(a)*d+Math.sin(a)*s;if(!g.clearAt(x,z,.5)){ok=false;break}}
                if(ok){w.run=a;return true}}
            })
          if(!w)continue
          // They notice at this distance; start a quarter of a second before it.
          const a=w.run,notice=1.6+v*(horn?1.05:.62),far=notice+v*.25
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
          if(off||!lined)continue
          o.tries++;if(hit)o.hit++;if(w.dead){o.dead++;o.kept.push(+(g.pose().speed/v).toFixed(2))}
        }
      }
      return out
    })
    for(const n in r){const t=total[n]??={tries:0,hit:0,dead:0,kept:[]};t.tries+=r[n].tries;t.hit+=r[n].hit;t.dead+=r[n].dead;t.kept.push(...r[n].kept)}
  }
  for(const n in total){const t=total[n];console.log(n.padEnd(16),'tries',t.tries,'hit',t.hit,'dead',t.dead,'speed kept',t.kept.length?Math.min(...t.kept):'-')}
  const share=n=>total[n].hit/total[n].tries
  assert(share('taxi 55 km/h')>.45&&share('taxi 55 km/h')<.95);assert(share('taxi 15 km/h')<.2);assert(share('taxi 55 + horn')<.25);assert.equal(total.protected.hit,0)
  assert.deepEqual(errors,[])
}finally{await b.close()}
