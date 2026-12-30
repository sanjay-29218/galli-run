import {openingJobs} from './missions.js'
import {typeOf} from './vehicles.js'
import {begin as gesture} from './emotes.js'
/*city*/import {lakeSave} from './pokhara/save.js'
/*end*/// Ties the missions to the player, the sound, the map and the browser's storage.
const KEY='galli-run-1',notices=new Set(['Street','Ride','Time','Journal','Album','Prayer flags'])
const save=/*city*/globalThis.POKHARA?lakeSave(KEY):/*end*/{get:()=>JSON.parse(localStorage.getItem(KEY)??'{}'),set:o=>localStorage.setItem(KEY,JSON.stringify(o))}
export function quests({data,index,graph,places,session,world,audio,notify,way,release,finish,speak,festival,parkAir,refresh}){
  const missions=openingJobs({data,index,graph,places,save}),player={pos:[0,0],y:0,speed:0,heading:0,vehicle:null,airborne:false,crash:0}
  let offer=null,look=0,crash=0,target=null,taxi=null
  let scene,book,work
  globalThis.galliChapters=(factory,install)=>{
    missions.extend(factory)
    if(missions.state()&&!missions.state().work)missions.extra.start(missions.state(),missions.list().find(m=>m.id===missions.state().id))
    book=install({missions,session,world,notify,begin,way,index,park,release})
    refresh()
  }
  // The long story (src/story/index.js, a pack after Play) runs through the same offers, arrows and panel.
  let story=null
  globalThis.galliStory=install=>{story=install({offDuty:()=>work?.end(true),index,places,missions,session,world,audio,notify,speak,finish,festival,park,release,refresh,way,gesture,quit});refresh()}
  const running=()=>story?.state()??missions.state()
  function restore(){
    book?.restore()
    if(!scene)return
    const {hour,mode,storyHour,lit}=scene,now=world.clock()
    if(now.mode==='paused'&&Math.abs(now.hour-storyHour)<.001)world.setTime(hour,mode,true)
    if(lit)festival?.(false)
    scene=null
  }
  function park(p){
    world?.park(p.kind,p.pos[0],p.pos[1],Math.PI-p.heading,p.y,0,p.fleet)
    if(p.type==='air')parkAir?.(p.kind,...p.pos)
  }
  function begin(id){
    if(story?.state()){if(id!=null)notify('The story is under way. Pause it first.');return false}
    if((id??(taxi?null:offer?.id))?.startsWith?.('story:')){const ok=story.begin(id??offer.id);if(ok)offer=null;return ok}
    if(id==null&&taxi&&!session.state().ride)return taxi()
    // E can put us on the pavement between the offer and F.
    if(id==null&&offer?.kind==='taxi'&&session.state().ride?.kind!=='taxi'){
      const [x,z]=session.state().pos
      if(Math.hypot(x-offer.at[0],z-offer.at[1])>=10)return false
    }
    id??=offer?.id
    if(!id)return false
/*two*/    // The way to the other city (src/travel.js).
    const trip=missions.list().find(m=>m.id===id)?.go
    if(trip)return trip({session,notify,hour:world?.clock().hour})
/*one*/    // On duty straight from the kerb: nobody has looked for the nearest stand yet.
    if(id==='taxi'&&session.state().ride?.kind==='taxi')missions.stand(session.state().pos)
    // The current vehicle stays at the kerb, unless the job needs it.
    const wanted=missions.list().find(m=>m.id===id),ride=session.state().ride
    const swap=ride&&!(ride.kind===wanted?.vehicle&&wanted.kind==='taxi')
    if(swap&&!session.leavable()){notify(ride.type==='air'?'Land first.':'Slow down first.');return false}
    if(wanted?.unlocked)work?.end(true)
    if(!missions.start(id,ride?.kind==='taxi'))return false
    const r=missions.request;missions.request=null
    if(r?.give&&!(ride?.kind===r.give&&wanted.kind==='taxi')){
      if(ride){
        const p=session.dismount()
        if(!p){missions.quit();missions.events.length=0;notify('Move to open ground first.');return false}
        park(p)
      }
      session.visit(r.at.slice(0,2),r.heading)
      const s=session.spot(r.give,typeOf(r.give)==='air'?r.at:session.state().pos,r.heading)
      session.mount(r.give,s.at.slice(0,2),s.heading,r.at[2])
      world?.recenter(session.state().heading)
    }else if(!r&&ride&&!wanted.vehicle){const p=session.dismount();if(p)park(p)}
    if(wanted.intro===1)world?.recenter(wanted.heading)
    if(world&&wanted.hour!=null){
      const lit=wanted.tihar&&!world.around(session.state().pos).tihar
      scene={...world.clock(),storyHour:wanted.hour,lit}
      world.setTime(wanted.hour,'paused',true)
      if(lit)festival?.(true)
    }
    release();offer=null
    return true
  }
  function quit(){if(story?.quit()){target=null;way.clear();return true}if(!missions.state())return false;missions.quit();missions.events.length=0;restore();target=null;way.clear();speak?.();notify('Job dropped.');return true}
  // Somebody talking has a place and a name of their own. What the game itself has to say is a notice.
  const people=new Set(['Passenger','Customer'])
  function say(from,line){
    const [name,...rest]=line.split(' · ')
    if(!people.has('Mina'))for(const m of missions.list())if(m.speaker)people.add(m.speaker)
    if(people.has(name)&&rest.length){from=name;line=rest.join(' · ')}
    if(speak&&(people.has(from)||!notices.has(from)))speak(from,line)
    else notify(line,5200)
  }
  function news(){
    while(missions.events.length){
      const [kind,a,b]=missions.events.shift()
      if(kind==='start')audio.play('missionStart')
      if(kind==='checkpoint')audio.play('checkpoint')
      if(kind==='fail'){restore();speak?.();audio.play('missionFail');notify(a,4200);way.clear();target=null}
      if(kind==='say'){if(a==='Passenger')audio.play(/bus|shade|table|cold|cake/.test(b)?'passengerIn':'passengerOut');say(a,b)}
      if(kind==='paid'){restore();audio.play('cash');way.clear();target=null}
      if(kind==='done'){
        restore();audio.play('missionDone');audio.play('cash');way.clear();target=null
        if(finish){finish(a);book?.receipt(a)}else notify('Job complete · Rs '+a.reward,5000)
      }
    }
  }
  function update(dt,s){
    const r=s.ride
    player.pos=s.pos;player.y=s.y;player.speed=s.speed;player.heading=s.heading
    player.vehicle=r?.kind??null;player.airborne=r?.type==='air'?!r.landed:!!s.airborne;player.crash=crash;crash=0
/*city*/    if(globalThis.POKHARA&&s.excursion){player.vehicle=s.excursion.kind;player.airborne=false}
/*end*/    player.boarding=world?.combat?.takeover?.vehicle?.kind
    player.cars=r&&missions.state()?world?.cars():null
    player.skid=r?.skid;player.lift=r?.lift
    player.width=r?.type==='car'?1.65:.7
    missions.update(dt,player);news()
    book?.update(dt,s)
    story?.update(dt,player)
    const now=running()
/*city*/    if(globalThis.POKHARA&&now?.auto&&now.afoot&&r&&session.leavable()){const p=session.dismount();if(p)park(p);return}
/*end*/    // Show the way along the streets to every new target.
    const next=now?.hidden?null:now?.target??null
    // A manual pin can temporarily replace a job route. Restore the route
    // on reaching that pin, clearing it, or returning from fast travel.
    if(next!==target||next&&!way.active&&r?.type!=='air'/*city*/&&!s.excursion/*end*/){
      target=next
      if(target&&r?.type!=='air'/*city*/&&!s.excursion/*end*/)way.mark(target.slice(0,2),now.title,true,now.work?.route(now.step))
      else way.clear()
    }
    if((look-=dt)<0){look=.2;offer=now||r?.type==='air'&&!r.landed?null:missions.near(s.pos)}
  }
  function knockout(){story?.knockout();const fee=missions.knockout();work?.end(true);news();offer=null;return fee}
  function shift(m){
    if(story?.state()||!missions.start(m.id,true,m))return false
    offer=null;release();return true
  }
  return {pay:missions.pay,spend:cost=>missions.spend(cost),tower:missions.tower,update,begin,quit,knockout,shift,set work(w){work=w},get work(){return work},get book(){return story?.state()?story.book:book},crash:v=>{crash=Math.max(crash,v)},list:missions.list,state:running,set taxi(fn){taxi=fn},get offer(){return taxi?missions.list().find(m=>m.id==='taxi'):offer},get money(){return missions.money},wallet:missions.wallet}
}
