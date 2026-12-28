import {createMissions} from './missions.js'
import {typeOf} from './vehicles.js'
// Ties the missions to the player, the sound, the map and the browser's storage.
const KEY='galli-run-1'
const save={get:()=>JSON.parse(localStorage.getItem(KEY)??'{}'),set:o=>localStorage.setItem(KEY,JSON.stringify(o))}
export function quests({data,index,graph,places,session,world,audio,notify,way,release,finish,festival,parkAir}){
  const missions=createMissions({data,index,graph,places,save}),player={pos:[0,0],y:0,speed:0,heading:0,vehicle:null,airborne:false,crash:0}
  let offer=null,look=0,crash=0,target=null
  let scene
  function restore(){
    if(!scene)return
    const {hour,mode,storyHour,lit}=scene,now=world.clock()
    if(now.mode==='paused'&&Math.abs(now.hour-storyHour)<.001)world.setTime(hour,mode,true)
    if(lit)festival?.(false)
    scene=null
  }
  function park(p){
    world?.park(p.kind,p.pos[0],p.pos[1],Math.PI-p.heading,p.y)
    if(p.type==='air')parkAir?.(p.kind,...p.pos)
  }
  function begin(id=offer?.id){
    if(!id)return false
    // The current vehicle stays at the kerb, unless the job needs it.
    const wanted=missions.list().find(m=>m.id===id),ride=session.state().ride
    const swap=ride&&!(ride.kind===wanted?.vehicle&&wanted.kind==='taxi')
    if(swap&&!session.leavable()){notify(ride.type==='air'?'Land first.':'Slow down first.');return false}
    if(!missions.start(id))return false
    const r=missions.request;missions.request=null
    if(r?.give&&!(ride?.kind===r.give&&wanted.kind==='taxi')){
      if(ride){
        const p=session.dismount()
        if(!p){missions.quit();notify('Move to open ground first.');return false}
        park(p)
      }
      session.visit(r.at,r.heading)
      const s=session.spot(r.give,typeOf(r.give)==='air'?r.at:session.state().pos,r.heading)
      session.mount(r.give,s.at,s.heading)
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
  function quit(){if(!missions.state())return false;missions.quit();restore();target=null;way.clear();notify('Job dropped.');return true}
  function news(){
    while(missions.events.length){
      const [kind,a,b]=missions.events.shift()
      if(kind==='start')audio.play('missionStart')
      if(kind==='checkpoint')audio.play('checkpoint')
      if(kind==='fail'){restore();audio.play('missionFail');notify(a,4200);way.clear();target=null}
      if(kind==='say'){if(a==='Passenger')audio.play(/bus|shade|table|cold|cake/.test(b)?'passengerIn':'passengerOut');notify(a==='Passenger'||a==='Customer'?'“'+b+'”':b,a==='Passenger'||a==='Customer'?3200:5200)}
      if(kind==='done'){
        restore();audio.play('missionDone');audio.play('cash');way.clear();target=null
        if(finish)finish(a);else notify('Job complete · Rs '+a.reward,5000)
      }
    }
  }
  function update(dt,s){
    const r=s.ride
    player.pos=s.pos;player.y=s.y;player.speed=s.speed;player.heading=s.heading
    player.vehicle=r?.kind??null;player.airborne=r?.type==='air'?!r.landed:!!s.airborne;player.crash=crash;crash=0
    missions.update(dt,player);news()
    const now=missions.state()
    // Show the way along the streets to every new target.
    const next=now?.target??null
    // A manual pin can temporarily replace a job route. Restore the route
    // on reaching that pin, clearing it, or returning from fast travel.
    if(next!==target||next&&!way.active&&r?.type!=='air'){
      target=next
      if(target&&r?.type!=='air')way.mark(target.slice(0,2),now.title,true)
      else way.clear()
    }
    if((look-=dt)<0){look=.2;offer=now||r?.type==='air'&&!r.landed?null:missions.near(s.pos)}
  }
  function knockout(){const fee=missions.knockout();news();offer=null;return fee}
  return {update,begin,quit,knockout,crash:v=>{crash=Math.max(crash,v)},list:missions.list,state:missions.state,get offer(){return offer},get money(){return missions.money}}
}
