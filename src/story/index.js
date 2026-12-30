// The long story, a pack of its own after Play (scripts/build.mjs, loaded by src/map-book.js).
// Rules in rules.js, scenes in stage.js, words and places in chapters.js, the list in book.js.
import {createStory} from './rules.js'
import {chapters,home} from './chapters.js'
import {stage} from './stage.js'
import {storyBook} from './book.js'
import {autoDrive} from '../jobs-drive.js'
import {spec,typeOf} from '../vehicles.js'
const KEY='galli-story-1',far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function read(){try{const o=JSON.parse(localStorage.getItem(KEY)??'{}');return o&&typeof o==='object'?o:{}}catch{return {}}}
function install(kit){
  const {places,index,missions,session,world,audio,notify,speak,finish,festival,park,release,refresh,way,gesture}=kit
  // Written for Kathmandu: another city goes without it.
  if(!places.some(p=>p.name==='Swayambhunath')||!places.some(p=>p.name==='Boudhanath'))return null
  const saved=read(),{wardrobe}=missions.extra
  if(!Array.isArray(saved.friends))saved.friends=[]
  const story=createStory({chapters,saved,
    save(o){Object.assign(saved,o);try{localStorage.setItem(KEY,JSON.stringify(saved))}catch{}},
    pay:missions.pay,
    grant(g){
      if(g.give&&!wardrobe.owned.includes(g.give)){
        wardrobe.owned.push(g.give)
        const slot={teal:'coat',saffron:'coat',shell:'hat',sun:'decal'}[g.give]
        if(slot)wardrobe.wear[slot]=g.give
        missions.pay(0)
      }
      if(g.room)saved.room=true
      if(g.friend)saved.friends=[...new Set([...saved.friends,g.friend])]
    }})
  const show=stage({world,session,index,gesture,audio,release}),wheel=autoDrive(session,index)
  let sky=null,crossed=0
  // The next chapter stands among the jobs: on the map, as a mark in the street and under F.
  function relist(){
    const list=missions.list(),old=list.findIndex(m=>m.story),c=story.upcoming()
    if(old>=0)list.splice(old,1)
    if(c)list.push({id:'story:'+c.id,kind:'story',title:'Story '+(chapters.indexOf(c)+1)+' · '+c.title,place:c.place,blurb:c.blurb,at:c.at,vehicle:null,steps:[],best:null,medal:null,done:false,unlocked:true,generated:true,story:true})
  }
  relist()
  function leave(){
    const ride=session.state().ride
    if(!ride)return
    const p=session.dismount()
    if(p){park(p);return}
    const left=session.abandon()
    if(left&&!left.aloft)park(left)
  }
  function give(kind,at,heading,only){
    const s=session.state(),same=s.ride?.kind===kind||!only&&s.ride&&s.ride.type!=='air'&&typeOf(kind)!=='air'&&!at
    if(same&&(!at||far(at,s.pos)<45))return
    leave()
    const p=at??session.state().pos,h=heading??session.state().heading
    if(at&&far(at,session.state().pos)>45)session.visit(at,h)
    const q=session.spot(kind,p,h)
    session.mount(kind,q.at.slice(0,2),q.heading,typeOf(kind)==='air'?0:undefined)
    world?.recenter(q.heading)
  }
  function setSky(c){
    if(!world||c.hour==null)return
    const lit=!!c.tihar&&!world.around(session.state().pos).tihar
    sky??={...world.clock(),lit}
    sky.storyHour=c.hour;world.setTime(c.hour,'paused',true)
    if(lit)festival?.(true)
  }
  function restore(){
    show.leader(null);show.dismiss()
    if(session.state().auto)session.stop()
    wheel.reset()
    if(!sky)return
    const now=world.clock()
    if(now.mode==='paused'&&Math.abs(now.hour-sky.storyHour)<.001)world.setTime(sky.hour,sky.mode,true)
    if(sky.lit)festival?.(false)
    sky=null
  }
  function begin(id,travel=false){
    id=id.replace('story:','')
    const c=chapters.find(c=>c.id===id)
    if(!c||story.active||missions.state()||!story.open(c))return false
    const s=session.state()
    if(!session.leavable()||s.airborne){notify(s.ride?.type==='air'?'Land first.':'Slow down first.');return false}
    const place=story.run?.id===id&&!story.isDone(id)?resumeAt(c,story.run.beat):c.at
    if(travel||far(s.pos,place)>30){leave();session.visit(place,c.heading??0);world?.recenter(c.heading??0)}
    if(!story.start(id))return false
    kit.offDuty?.();release();setSky(c);audio.play('missionStart');news()
    return true
  }
  // Where one stood before the goal that is still open.
  function resumeAt(c,i){
    if(c.beats[i]?.from)return c.beats[i].from
    for(i--;i>=0;i--){const b=c.beats[i];if(b.where)return b.where;if(b.go&&!(b.go[2]>0))return b.go.slice(0,2);if(b.at)return b.at}
    return c.at
  }
  function quit(quiet){
    if(!story.quit())return false
    if(show.playing)show.close()
    restore();speak?.()
    if(!quiet)notify('Story paused. Go on with it from the pause menu.',4200)
    return true
  }
  function news(){
    const e=story.events
    while(e.length){
      const [kind,a,b,c,d]=e.shift()
      if(kind==='scene'){
        show.leader(null);speak?.()
        // On foot for the talk, unless one rides on straight after it.
        const beats=story.active.beats,after=beats.slice(beats.indexOf(a)+1).find(x=>!x.scene&&(!x.if||x.if(b))),ride=session.state().ride
        if(ride&&(!after||after.on!==ride.kind))leave()
        // A cut to another place, later the same day.
        if(a.where){leave();session.visit(a.where,0)}
        if(!world)story.next(a.pick?.options[0][0])
        else show.show(a,b,(chapters.indexOf(story.active)+1)+' · '+story.active.title,answer=>{story.next(answer);news()})
      }
      if(kind==='give')give(a,b,c,d)
      if(kind==='walk')leave()
      if(kind==='goal'){
        const beat=story.beat
        crossed=0;wheel.reset()
        if(beat.sunrise&&world&&sky){sky.storyHour=7.2;world.setTime(7.2,'paused',true)}
        if(!beat.walks&&!beat.chase)show.dismiss()
      }
      if(kind==='say'&&b)speak?speak(a==='You'?'You':name(a),b):notify(b)
      if(kind==='reached')audio.play('checkpoint')
      if(kind==='lost'){
        audio.play('missionFail');show.leader(null)
        const again={scene:'Not this time',lines:[],pick:{ask:a+' Once more?',options:[['yes','Try this part again'],['no','Leave it for now']]}}
        if(!world)story.retry()
        else show.show(again,{},story.active.title,answer=>{if(answer==='yes'){story.retry();news()}else quit()})
      }
      if(kind==='back')if(far(a,session.state().pos)>12){leave();session.visit(a.slice(0,2),b);world?.recenter(b)}
      if(kind==='done'){
        restore();audio.play('missionDone');audio.play('cash');relist();refresh()
        const n=chapters.indexOf(a)+1,pays=b?0:a.pays
        finish?.({medal:'chapter '+n,time:c.time,reward:pays,best:c.time})
        const g=b?null:a.grants,note=g?.note??(g?.room?'You have a room in Dallu now':g?.friend?g.friend+' is your friend now':g?.give?'New in your wardrobe':'')
        const next=story.upcoming()
        setTimeout(()=>notify([note,next?'Next: '+next.title+' · '+next.place:'The story is told. Thank you for riding.'].filter(Boolean).join(' · '),7000),4200)
      }
    }
  }
  // How fast the one ahead can go for what is in front: the street's own traffic and the player.
  function jam([x,z,h],p,half){
    let most
    const fx=Math.sin(h),fz=-Math.cos(h),side=show.lead?.side??0
    const block=(u,v,l,w,speed)=>{
      const dx=u-x,dz=v-z,along=dx*fx+dz*fz,across=dz*fx-dx*fz+side
      if(along>0&&along<l+4.6&&Math.abs(across)<w+half+.15)most=Math.min(most??99,speed)
    }
    for(const c of world?.cars()??[])if(!c.parked&&Math.abs(c.x-x)<14&&Math.abs(c.z-z)<14)block(c.x,c.z,c.l,c.w,Math.max(0,c.speed*(c.fx*fx+c.fz*fz)))
    block(p.pos[0],p.pos[1],1,.5,Math.max(0,p.speed*Math.cos(p.heading-h))*.95)
    return most
  }
  const name=who=>storyNames[who]??who
  function update(dt,p){
    show.update(dt)
    const s=story.state()
    if(!s)return
    // On the flat map there is nobody to fight.
    if(!world&&s.fight)s.defeated=s.fight
    if(!story.waiting){p.jam=s.leader&&!story.beat.chase?jam(s.leader,p,story.beat.follow?1:.45):undefined;story.update(dt,p)}
    news()
    const now=story.state(),beat=story.beat
    if(!now||story.waiting||!beat)return
    if(now.leader){
      if(beat.chase)show.runner(beat.runner,now.leader,now.v??0)
      else show.leader(beat.follow?'van':'scooter',now.leader,now.v??0,dt)
    }
    if(beat.walks)show.beside(beat.walks,session.state(),dt)
    if(now.auto&&!p.vehicle&&!session.state().auto){
      const st=session.state()
      if(far(st.pos,now.target)<36&&session.walkTo(now.target))return
      if(way.goal!=null&&!session.go(way.goal)&&!crossed){crossed=1;session.walkTo(now.target)}
      crossed=Math.max(0,crossed-dt)
    }
  }
  const book={
    auto(){
      const s=story.state(),b=story.beat
      if(!s||story.waiting)return true
      if(!b.go||b.on==='heli'||s.hidden){notify(s.hidden?'Ask your way there. The arrows come later.':'This one is yours to do.');return true}
      s.auto=!s.auto
      if(!s.auto)session.stop()
      notify(s.auto?'Auto · steer to take over':'Auto off')
      return true
    },
    drive(s,bars,dt,dir){
      const m=story.state()
      if(!m?.auto)return
      if(!bars){if(dir)m.auto=false;return}
      if(bars.steer||bars.throttle||bars.drift||way.pinned){m.auto=false;return}
      if(!way.active)return
      way.guide(s)
      if(!s.routing)wheel.drive(m,s,bars,dt,spec(s.ride.kind))
    },
    restore(){},receipt(){}
  }
  const api={state:()=>story.state(),update,begin,quit,book,story,show,
    knockout(){if(!story.active)return;const c=story.active;quit(true);notify('Chapter “'+c.title+'” waits for you. Go on with it from the pause menu.',5200)}}
  storyBook({story,saved,chapters,home,begin,session,world,notify,park,leave,release,give,pause:kit.quit,
    again(){saved.room=false;saved.friends=[];story.reset();relist();refresh()}})
  return api
}
import {people} from './chapters.js'
const storyNames=Object.fromEntries(Object.entries(people).map(([k,p])=>[k,p.name]))
globalThis.galliStory?.(install)
