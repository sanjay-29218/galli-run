// The still stays sharp even on Low. The game prepares the selected street
// behind it, then takes the camera only when the player presses Play.
const $=id=>document.getElementById(id)
export function lobby(session,opening,restored=false,returning=false){
  const {choice}=opening,s=session.state(),start={pos:[...s.pos],heading:s.heading}
  let at=restored?null:'basantapur',world,play,done=false,waiting=false,closed=false
  opening.returning=returning
  function move(){
    const p=choice.place
    if(at===p.id)return false
    if(p.stop)session.visit(p.stop,Math.atan2(p.face[0]-p.stop[0],p.stop[1]-p.face[1]))
    else session.visit(start.pos,start.heading)
    at=p.id;return true
  }
  if(!restored)move()
  const prepared=at
  return {
    open(game,given){
      world=game;play=given.play
      opening.apply=field=>{
        if(!world||field==='place')return
        world.setTime(choice.hour.hour,'cycle',true)
        given.selectWeather(choice.sky.id)
        world.setWeather(given.presets[choice.sky.id],true)
        given.dirty()
      }
      if(choice.hour.id!=='day'||choice.sky.id!=='sun')opening.apply()
      for(const b of $('portraits').children){
        const img=new Image();img.alt='';b.append(img)
        opening.picture('face-'+b.dataset.hero).then(url=>{if(url)img.src=url})
      }
      opening.label()
    },
    ready(hydrated){
      opening.progress(.88)
      if(!opening.requested)opening.ready()
      hydrated.catch(e=>console.warn(e.stack)).then(()=>{
        done=true;opening.progress(1)
        if(!closed&&waiting)play()
      })
    },
    go(){
      if(closed)return true
      const stays=restored&&!opening.picked
      if((!stays||returning)&&world&&!done&&!(at===choice.place.id&&at==='basantapur')){
        waiting=true;opening.queue();return false
      }
      const moved=!stays&&(move()||choice.place.id!=='basantapur'||prepared!=='basantapur')
      if(world&&moved){
        const s=session.state(),[x,z]=s.pos,h=s.heading
        world.recenter(h)
        world.inspect([x-Math.sin(h)*5,3,z+Math.cos(h)*5],[x,1.3,z])
        world.draw(s,0)
      }
      if(opening.requested)opening.ready()
      closed=true;$('loading').hidden=true
      return true
    }
  }
}
