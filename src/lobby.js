// The title screen once the game's code is running: where to start, at what hour and under
// what sky, and what stands behind the menu. open-start.js has the part that runs before it.
import {places,hours,skies} from './lobby-views.js'

const $=id=>document.getElementById(id),KEY='galli-lobby'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const find=(list,id,other)=>list.find(x=>x.id===id)??list.find(x=>x.id===other)
const scene=p=>p.id==='swayambhu'?'first':p.id
const facing=p=>Math.atan2(p.face[0]-p.stop[0],p.stop[1]-p.face[1])

// Call as soon as the session exists: a remembered place is where the city should be built.
export function lobby(session,opening){
  let stored,restored=false
  try{stored=JSON.parse(localStorage.getItem(KEY))}catch{}
  try{restored=!!sessionStorage.getItem('galli-run-place')}catch{}
  const choice={place:find(places,stored?.place,'basantapur'),hour:find(hours,stored?.hour,'day'),sky:find(skies,stored?.sky,'sun')}
  const home=session.state(),start={pos:[...home.pos],heading:home.heading}
  // Where the player stands; null when a lost picture brought them back where they were.
  let at='basantapur',picked=false
  function move(){
    const p=choice.place
    if(at===p.id)return false
    if(p.stop)session.visit(p.stop,facing(p))
    else session.visit(start.pos,start.heading)
    at=p.id;return true
  }
  if(!restored)move();else at=null
  const prepared=at??'basantapur'
  let world,eye,dirty,play,done=false,waiting=false,shown=prepared,token=0,closed=false

  function save(){
    try{localStorage.setItem(KEY,JSON.stringify({place:choice.place.id,hour:choice.hour.id,sky:choice.sky.id}))}catch{}
  }
  function label(){
    const from=$('playFrom')
    if(from)from.textContent='from '+choice.place.en
  }
  function drift(out,t){
    const {view:[e],sway}=find(places,shown)
    out[0]=e[0]+Math.sin(t)*sway;out[1]=e[1]+Math.sin(t*.7)*sway*.2;out[2]=e[2]+Math.cos(t)*sway*.57
  }
  function look(id){
    shown=id;drift(eye,0)
    const {view:[,[x,y,z]],drop=0}=find(places,id)
    world.inspect(eye,[x,y-drop,z]);dirty()
  }
  // The place's picture stands in until its own streets are built behind it.
  const cover=on=>{$('loading').hidden=!on}
  const buildable=p=>world&&(done||p.id===prepared&&p.id==='basantapur')
  async function show(){
    const mine=++token,p=choice.place
    cover(true)
    // A picture still on its way must not hold the place back.
    await Promise.race([opening.scene(scene(p)),sleep(900)])
    if(!buildable(p))return
    await sleep(650)
    if(mine!==token||closed)return
    if(shown!==p.id)look(p.id)
    // The full view is drawn at once; trees and people take a few pictures more.
    await sleep(900)
    if(mine===token&&!closed)cover(false)
  }
  function picture(img,name){
    opening.picture(name).then(url=>{if(url)img.src=url})
  }
  function cards(box,list,key,name,thumbnail,apply){
    for(const item of list){
      const card=document.createElement('label'),input=document.createElement('input'),img=document.createElement('img')
      card.className='pick'
      input.type='radio';input.name=name;input.value=item.id;input.checked=choice[key]===item
      input.setAttribute('aria-label',item.en+(item.note?', '+item.note:''))
      img.alt='';img.decoding='async';picture(img,thumbnail+item.id)
      const ne=document.createElement('b'),en=document.createElement('span')
      ne.lang='ne';ne.textContent=item.ne;en.textContent=item.en
      card.append(input,img,ne,en)
      input.onchange=()=>{choice[key]=item;picked=true;save();apply(item)}
      card.title=item.note??item.en
      box.append(card)
    }
  }
  function sky(instant){
    if(!world)return
    world.setTime(choice.hour.hour,'cycle',instant)
    sky.weather(choice.sky.id)
    if(instant)world.setWeather(sky.presets[choice.sky.id],true)
    dirty()
  }
  return {
    drift,
    // The game is built and about to draw its first picture.
    open(game,given){
      world=game;eye=given.eye;dirty=given.dirty;play=given.play
      sky.weather=given.selectWeather;sky.presets=given.presets
      cards($('startPick'),places,'place','startFrom','card-',()=>{label();show()})
      if(world){
        cards($('hourPick'),hours,'hour','hour','hour-',()=>sky())
        cards($('skyPick'),skies,'sky','sky','sky-',()=>sky())
        if(choice.hour.id!=='day'||choice.sky.id!=='sun')sky(true)
        for(const b of $('portraits').children){
          const img=document.createElement('img')
          img.alt='';picture(img,'face-'+b.dataset.hero);b.append(img)
        }
      }else $('hourPick').hidden=$('skyPick').hidden=true
      label()
      if(world){look(shown)}
    },
    // The first picture is drawn. `hydrated` resolves once trees, people and landmarks stand.
    ready(hydrated){
      opening.progress(.88)
      $('welcome').classList.toggle('wait',!!opening.requested)
      const waitFor=!world||choice.place.id!=='basantapur'
      if(waitFor){opening.scene(scene(choice.place))}
      else cover(false)
      const timer=setInterval(()=>{
        if(world)opening.progress(.88+(world.people().length?.04:0)+(world.cars().length?.04:0))
      },200)
      hydrated.catch(e=>console.warn(e.stack)).then(()=>{
        done=true;clearInterval(timer);opening.progress(1)
        if(closed)return
        if(waiting)play()
        else if(world&&!$('loading').hidden)show()
      })
    },
    // Play was pressed. False when the chosen place is still being built; it plays itself then.
    go(){
      if(closed)return true
      const stays=restored&&!picked
      if(!stays&&world&&!done&&!(at===choice.place.id&&at==='basantapur')){
        waiting=true
        const button=$('play')
        button.textContent='Starting…';button.setAttribute('aria-busy','true')
        $('welcome').classList.add('wait')
        opening.scene(scene(choice.place));cover(true)
        return false
      }
      const moved=!stays&&(move()||choice.place.id!=='basantapur'||prepared!=='basantapur')
      if(world&&moved){
        const s=session.state(),[x,z]=s.pos,h=s.heading
        world.recenter(h)
        // One whole picture of the street, so that no half-built one is ever seen.
        world.inspect([x-Math.sin(h)*5,3,z+Math.cos(h)*5],[x,1.3,z])
        world.draw(s,0)
      }
      closed=true;cover(false)
      return true
    }
  }
}
