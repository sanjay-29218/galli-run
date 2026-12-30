// Between the game and its radio: what is going on (for the music), what the studio should know
// (hour, weather, junctions nearby) and the station's written lines on the screen.
import {crossings} from '../junctions-map.js'
import {STATIONS} from './stations.js'
const named=crossings.filter(c=>c[3])
export const label=name=>{
  const s=STATIONS.find(q=>q.name===name)
  return s?.at?s.name+' '+s.at+' · '+s.np+' · '+s.kind:'Radio off'
}
// Races against the clock carry on even when nobody runs behind.
const RACES=/^(gully|ring)$/
export function onAir({audio,notify,world,jobs,shown,festival}){
  const mood={fight:0,chase:0},out={mood,scene:null}
  let look=0,news=0,scene=null,line=null,old=0
  function feel(s){
    let foes=0,hunters=0
    const people=world?.people()
    if(people)for(const w of people){
      if(w.fight&&!w.fight.flee&&!w.dead)foes++
      else if(w.entry?.temper&&w.entry.age<5&&w.live)hunters++
    }
    mood.fight=foes?Math.min(1,.4+.25*foes):0
    const job=jobs.state?.()
    mood.chase=hunters?.85:job&&s.ride&&s.ride.type!=='air'&&RACES.test(job.kind)&&s.speed>2?job.timeLeft<20?1:.62:0
  }
  return (s,dt)=>{
    if((look-=dt)<=0){look=.3;feel(s)}
    scene=null
    if((news-=dt)<=0){
      news=7
      const {hour,rain=0,fog=0,cloud=0}=world?.clock()??{hour:12}
      const [x,z]=s.pos,near=named.map(c=>[Math.hypot(c[0]-x,c[1]-z),c[3]]).sort((a,b)=>a[0]-b[0]).slice(0,7)
      scene={hour,rain,fog,cloud,festival:!!festival?.(),junctions:near[0][0]<9000?near.map(n=>n[1]):[]}
    }
    // A line of the station waits until the game itself has nothing to say, but not for ever.
    old+=dt
    const next=audio.message()
    if(next){line=next;old=0}
    if(line&&old>9)line=null
    if(line&&s.ride?.type==='car'&&!shown()){
      const text=line.song?'♪ '+line.song+' · '+line.np:STATIONS[line.station].name+': '+line.say
      notify(text,line.song?3600:Math.min(8000,2600+text.length*48));line=null
    }
    out.scene=scene
    return out
  }
}
