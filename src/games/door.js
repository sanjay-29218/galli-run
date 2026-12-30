// The games in the main game: a prompt where one is played, and the pack behind it, which is
// fetched when somebody comes near. Away from the games this is one short look four times a second.
import {three} from '../three-kit.js'
import {spec} from '../vehicles.js'
import {limbs} from '../life-pose.js'
import {spots} from './spots.js'

export function gameDoor(ctx){
  const {session,world,jobs,notify,stage}=ctx
  let games=null,coming=null,near=null,wait=0,again=0
  const prompt=document.createElement('button')
  prompt.id='gameOffer';prompt.hidden=true;prompt.innerHTML='<kbd>F</kbd><span><b></b><small></small></span>'
  document.getElementById('actions').append(prompt)
  async function fetchPack(){
    const bytes=await globalThis.galliInflate(await globalThis.galliBlob('games'))
    const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}))
    try{const {cityGames}=await import(url);return games=cityGames({...ctx,three,spec,limbs,spots,city:world.setGames})}
    finally{URL.revokeObjectURL(url)}
  }
  const load=()=>coming??=performance.now()<again?null:fetchPack().catch(error=>{coming=null;again=performance.now()+8000;console.warn('Games unavailable',error)})
  async function open(p=near){
    if(!p||games?.on)return
    const g=games??await load()
    if(!g)return notify('The players are still on their way. Try again in a moment.')
    if(jobs.state())return notify('Finish or drop your job first.')
    show(null);g.open(p)
  }
  function show(p){
    if(p===near)return
    near=p;prompt.hidden=!p;stage.classList.toggle('gameNear',!!p)
    if(p){prompt.querySelector('b').textContent=p.name;prompt.querySelector('small').textContent=p.ne+' · Play'}
  }
  prompt.onclick=()=>open()
  // Before the game's own keys, and only while the prompt is up.
  addEventListener('keydown',e=>{
    if(!near||e.code!=='KeyF'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||ctx.busy()||document.querySelector('dialog[open]'))return
    e.preventDefault();e.stopImmediatePropagation();open()
  },true)
  return {
    spots,open:id=>open(spots.find(p=>p.id===id||p.race===id)),get now(){return games},
    get holds(){return !!games?.holds},
    // Every frame before the player moves. Returns the wish to move, which a game may change.
    tick(dt,s,dir,bars){
      if(games?.on){show(null);return games.tick(dt,s,dir,bars)}
      if((wait-=dt)<0){
        wait=.25
        let best=null,far=Infinity
        for(const p of spots){const d=Math.hypot(p.at[0]-s.pos[0],p.at[1]-s.pos[1])-p.near;if(d<far){far=d;best=p}}
        if(far<120)load()
        show(games&&!s.interior&&!s.water&&far<0&&!jobs.state()&&(!s.ride||s.ride.type==='bike'&&s.speed<4)&&!ctx.busy()?best:null)
        games?.idle(s,far<200?best:null)
      }
      return dir
    }
  }
}
