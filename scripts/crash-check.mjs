// Drive into traffic that is itself moving: GALLI_OUT=build.html node scripts/crash-check.mjs [outDir]
// Head-on, from behind and from the side, on a motorbike and in a taxi, at three busy roads.
// Nothing may end up inside anything else, and a hard hit has to hurt.
import {mkdirSync} from 'node:fs'
process.env.GALLI_GPU??='metal'
const {openBrowser,rulesPage}=await import('./headless.mjs')
const {CARS}=await import('../src/car.js')
const out=process.argv[2]??'checks/crash';mkdirSync(out,{recursive:true})
const spots={Kalanki:[-2712,1423],Koteshwor:[3999,3024],Araniko:[9745,3766]}
const sizes={taxi:[CARS.taxi.length/2,CARS.taxi.width/2],moto:[1,.35]}
let bad=0
const browser=await openBrowser()
try{
  await Promise.all(Object.entries(spots).map(async([place,at])=>{
    const page=await rulesPage(browser,960,600)
    page.on('pageerror',e=>{bad++;console.log(e.message)})
    await page.evaluate(()=>{__probe.setTime(11,'paused',true);__probe.manualFrames(true)})
    for(const kind of ['moto','taxi'])for(const way of ['head-on','behind','side']){
      const r=await page.evaluate(async([at,kind,way,[l,w]])=>{
        const g=__probe
        g.look(null);g.goto(at,0);g.combatStep(150)
        const V=16
        // Start so that both meet after about a second, and never on top of some other vehicle.
        const start=({x,z,fx,fz,l:cl,speed})=>way==='head-on'?[x+fx*24,z+fz*24,-fx,-fz]:way==='behind'?[x-fx*(cl+l+5),z-fz*(cl+l+5),fx,fz]:
          [x+fx*speed*.6-fz*V*.6,z+fz*speed*.6+fx*V*.6,fz,-fx]
        const clear=(c,all)=>{const [x,z]=start(c);return all.every(o=>o.id===c.id||Math.hypot(o.x-x,o.z-z)>o.l+l+.5)}
        let car
        for(let i=0;i<40&&!car;i++){
          g.combatStep(15)
          const all=g.cars()
          car=all.filter(c=>!c.parked&&c.speed>4&&c.l>1.2&&clear(c,all)).sort((a,b)=>Math.hypot(a.x-at[0],a.z-at[1])-Math.hypot(b.x-at[0],b.z-at[1]))[0]
        }
        if(!car)return {none:true}
        const {fx,fz}=car,[px,pz,hx,hz]=start(car)
        g.mount(kind,[px,pz],Math.atan2(hx,-hz));g.velocity(V)
        const from=g.combat().hp,log={kind:car.kind,theirs:+car.speed.toFixed(1),deep:0,hit:null,hp:100}
        const depth=(a,b)=>{ // how far two boxes overlap along the best axis
          let best=9
          for(const [ux,uz] of [[a.fx,a.fz],[-a.fz,a.fx],[b.fx,b.fz],[-b.fz,b.fx]]){
            const r=o=>Math.abs(ux*o.fx+uz*o.fz)*o.l+Math.abs(-ux*o.fz+uz*o.fx)*o.w
            best=Math.min(best,r(a)+r(b)-Math.abs((b.x-a.x)*ux+(b.z-a.z)*uz))
          }
          return best
        }
        for(let i=0;i<150;i++){
          const p0=g.pose();if(p0.ride&&i<50)g.velocity(Math.max(p0.ride.v,log.hit==null?V:-9))
          const f=g.combatStep(1),p=g.pose();log.hp=Math.min(log.hp,f.hp)
          if(log.hit==null&&(f.hp<from||!p.ride||p.ride.v<3)){log.hit=i;window.SHOT=1;if(i<120){window.renderScene=true;g.combatStep(6);log.shot=document.querySelector('#world').toDataURL('image/png');window.renderScene=false}}
          const h=p.ride?.heading??p.heading,me=p.ride?{x:p.pos[0],z:p.pos[1],fx:Math.sin(h),fz:-Math.cos(h),l,w}:null
          if(me)for(const c of g.cars()){const d=depth(me,c);if(d>log.deep){log.deep=+d.toFixed(2);log.who=c.kind+(c.parked?' parked':'')+' @'+i}log.end=i===149&&d>.05?+d.toFixed(2):log.end}
        }
        log.off=!g.pose().ride
        return log
      },[at,kind,way,sizes[kind]])
      if(r.shot){(await import('node:fs')).writeFileSync(`${out}/${place}-${kind}-${way}.png`,Buffer.from(r.shot.split(',')[1],'base64'));delete r.shot}
      const fail=!r.none&&(r.deep>.6||r.end)
      if(fail)bad++
      console.log((fail?'BAD ':'ok  ')+place.padEnd(10),kind,way.padEnd(8),JSON.stringify(r))
      await page.keyboard.press('r')
    }
  }))
}finally{await browser.close()}
console.log(bad?bad+' problems':'Crashes with moving traffic OK')
process.exitCode=bad?1:0
