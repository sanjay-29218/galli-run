// Things to play in the city: the card before a game, the game itself, and the result after it.
// Loaded by src/games/door.js. A view knows one game: `start`, `tick`, `stop`, and its keys.
import {css} from './look.js'
import {toolkit} from './kit.js'
import {race} from './view-race.js'
import {football} from './view-football.js'
import {badminton} from './view-badminton.js'
import {kite} from './view-kite.js'
import {carrom} from './view-carrom.js'

const STORE='galli-games'
export function cityGames(ctx){
  const {session,world,audio,notify,stage,release,spots}=ctx
  const style=document.createElement('style');style.textContent=css;document.head.append(style)
  const box=document.createElement('div');box.id='games'
  box.innerHTML='<div id="gameBar" hidden></div><div id="gameCall" role="status"></div><div id="gameTip" hidden></div><div id="gamePower" hidden><i></i></div><div id="gameTouch" hidden></div>'+
    '<div id="gameLeave" hidden><button data-do="again">Restart</button><button data-do="leave">Leave</button></div><div id="gameCard" role="dialog" aria-label="Game" hidden></div><div id="gameEnd" role="dialog" aria-label="Result" hidden></div>'
  stage.append(box)
  const $=id=>box.querySelector('#'+id),el={bar:$('gameBar'),call:$('gameCall'),tip:$('gameTip'),power:$('gamePower'),touch:$('gameTouch'),leave:$('gameLeave'),card:$('gameCard'),end:$('gameEnd')}
  let saved={}
  try{saved=JSON.parse(localStorage.getItem(STORE))??{}}catch{}
  const save=()=>{try{localStorage.setItem(STORE,JSON.stringify(saved))}catch{}}

  const actor={cars:null,near:null,hero:null}
  const city=ctx.city(actor),kit=toolkit(ctx,city)
  let on=null,spot=null,view=null,level=saved.level??0,pick=null,ended=false,tipFor=0
  const keys=new Set(),held={}
  // What a view may ask of the page.
  const ui={
    text(node,str){if(node.__s!==str){node.textContent=str;node.__s=str}},
    bar(...parts){
      const key=parts.map(p=>p.join('|')).join('/');if(el.bar.__s===key)return
      el.bar.__s=key;el.bar.hidden=!parts.length
      while(el.bar.children.length<parts.length)el.bar.append(document.createElement('span'))
      while(el.bar.children.length>parts.length)el.bar.lastChild.remove()
      parts.forEach(([big,small,kind],i)=>{const n=el.bar.children[i];n.className=kind??'';n.textContent=big;if(small){const s=document.createElement('small');s.textContent=small;n.append(s)}})
    },
    call(big,small='',seconds=1.1){
      const c=el.call;c.textContent=big;if(small){const s=document.createElement('small');s.textContent=small;c.append(s)}
      c.classList.remove('on');void c.offsetWidth;c.style.setProperty('--t',seconds+'s');c.classList.add('on')
    },
    tip(text,seconds=6){el.tip.textContent=text;el.tip.hidden=!text;tipFor=seconds},
    power(v){el.power.hidden=v==null;if(v!=null)el.power.firstChild.style.transform='scaleX('+v.toFixed(3)+')'},
    play:(name,options)=>audio.play(name,options)
  }
  // Games on foot want daylight. A room of friends shares one sky, so there it stays as it is.
  function daylight(hour,before){
    if(ctx.online())return null
    if(hour==null){if(before)world.setTime(before.hour,before.mode,true);return null}
    const now=world.clock()
    if(before||now.hour>6.6&&now.hour<17.3)return before
    world.setTime(hour,'paused',true);return {hour:now.hour,mode:now.mode}
  }
  // The wish to move, stopped at the edges [left, right, back, front] of a place `F`.
  function fence(dir,F,[u,v],[a,b,c,d]){
    const co=Math.cos(F.heading),si=Math.sin(F.heading)
    let x=dir[0]*co+dir[1]*si,y=dir[0]*si-dir[1]*co
    if(u<a&&x<0||u>b&&x>0)x=0
    if(v<c&&y<0||v>d&&y>0)y=0
    if(Math.hypot(x,y)<.1)return undefined
    const n=Math.hypot(x,y);dir[0]=(co*x+si*y)/n;dir[1]=(si*x-co*y)/n;return dir
  }
  const env={...ctx,...kit,kit,ui,daylight,fence,keys,held,actor,city,save:()=>saved,get level(){return level}}
  const views={race:race(env),football:football(env),badminton:badminton(env),kite:kite(env),carrom:carrom(env)}
  const best=()=>saved[pick]?.[level]??null

  function card(){
    const v=view,routes=v.routes?.()
    el.card.innerHTML='<h2></h2><p></p><ul id="gameKeys"></ul>'+(routes?'<div class="gameRow routes"></div>':'')+'<div class="gameRow three"></div><div class="gameGo"><button data-do="start">Start</button><button data-do="close">Not now</button><span></span></div>'
    const route=routes?.find(r=>r.id===v.route),h=el.card.querySelector('h2'),ne=document.createElement('span')
    h.textContent=route?.name??spot.name;ne.lang='ne';ne.textContent=route?.ne??spot.ne;h.append(ne)
    el.card.querySelector('p').textContent=route?.text??v.text
    for(const [key,what] of ctx.touch()?v.touch:v.keys){
      const li=document.createElement('li'),b=document.createElement('b');b.textContent=key;li.append(b,what);el.card.querySelector('ul').append(li)
    }
    const button=(row,name,small,pressed,act)=>{
      const b=document.createElement('button'),s=document.createElement('small');b.textContent=name;s.textContent=small;b.append(s)
      b.setAttribute('aria-pressed',String(pressed));b.onclick=act;row.append(b)
    }
    if(routes)for(const r of routes)button(el.card.querySelector('.routes'),r.name,(r.length/1000).toFixed(1)+' km · '+r.bike+(saved['race-'+r.id]?.[level]?' · '+v.tell(saved['race-'+r.id][level]):''),r.id===v.route,()=>{v.route=r.id;pick='race-'+r.id;card()})
    v.levels.forEach((l,i)=>button(el.card.querySelector('.three'),['Easy','Fair','Hard'][i]+'\n'+l.ne,l.name,i===level,()=>{level=i;card()}))
    el.card.querySelector('.gameGo span').textContent=best()?'Best: '+v.tell(best()):'No best yet'
    el.card.hidden=false
  }
  function open(p){
    spot=p;view=views[p.id];if(p.race)view.route=p.race
    pick=p.race?'race-'+p.race:p.id;on='card';release();ctx.mouse()?.free();box.classList.add('on');stage.classList.add('playing')
    card()
  }
  function start(){
    if(!view.ready())return notify('The players are still putting on their shoes. One moment.')
    const again=on==='play'||on==='end'
    if(again)view.stop(true)
    saved.level=level;save()
    el.card.hidden=el.end.hidden=true;ended=false;on='play';release();keys.clear();for(const k in held)delete held[k]
    ctx.way.clear();el.leave.hidden=false;ui.power(null);el.bar.__s=null
    stage.classList.toggle('still',!!view.still)
    el.touch.replaceChildren(...view.buttons.map(([id,name,big])=>{
      const b=document.createElement('button');b.textContent=name;b.className=big?'big':'';b.setAttribute('aria-label',name)
      b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('down');held[id]=true;view.press?.(id)}
      b.onlostpointercapture=()=>{b.classList.remove('down');held[id]=false;view.lift?.(id)}
      return b
    }))
    el.touch.hidden=!view.buttons.length
    const intro=view.start({level,seed:Math.floor(Math.random()*1e9),again,spot})
    ui.tip(intro??'',7);document.activeElement?.blur?.();ctx.focus()
    if(view.look)ctx.mouse()?.capture()
  }
  function finish(){
    ended=true;on='end'
    const r=view.result(),old=best(),news=view.better(old,r)&&(r.won||r.time||r.us>0)
    if(news){const {title,big,line,list,...kept}=r;(saved[pick]??={})[level]=kept;save()}
    ui.play(r.won?'missionDone':'missionFail',{gain:.8})
    ctx.mouse()?.free();release()
    el.end.innerHTML='<h2></h2><strong></strong><div></div><ol></ol><div class="gameGo"><button data-do="again">Again</button><button data-do="card">Change</button><button data-do="leave">Leave</button></div>'
    el.end.querySelector('h2').textContent=r.title;el.end.querySelector('strong').textContent=r.big
    el.end.querySelector('div').textContent=news?(old?'A new best. It was '+view.tell(old)+'.':'Your first best. Written on the wall.'):old?'Best: '+view.tell(old):r.line??''
    const list=el.end.querySelector('ol')
    for(const [name,value,you] of r.list??[]){const li=document.createElement('li'),s=document.createElement('span');li.textContent=name;s.textContent=value;if(you)li.className='you';li.append(s);list.append(li)}
    el.end.hidden=false;el.tip.hidden=true;ui.power(null);el.leave.hidden=el.touch.hidden=true
  }
  function leave(){
    if(!on)return
    if(on!=='card')view.stop(false)
    on=null;el.card.hidden=el.end.hidden=el.bar.hidden=el.tip.hidden=el.leave.hidden=el.touch.hidden=true;el.bar.__s=null;ui.power(null);el.call.classList.remove('on')
    stage.classList.remove('playing','still');box.classList.remove('on');release();ctx.focus();ctx.mouse()?.capture();ctx.redraw()
  }
  function again(){
    // From the card behind a finished game the same places are used once more.
    if(on==='play'||on==='end')start()
  }
  const does={start,close:leave,leave,again,card:()=>{el.end.hidden=true;view.stop(false);on='card';stage.classList.remove('still');card()}}
  box.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)does[b.dataset.do]()})

  const mine=new Set(['KeyU','KeyB','Digit1','Digit2','Digit3','Digit4','Digit6','Digit7','Digit8','KeyF','KeyR','Escape','KeyE','KeyJ','KeyK','KeyL','KeyQ','KeyT','KeyY','KeyO','KeyX','Space','Enter'])
  const covered=()=>ctx.covered()
  addEventListener('keydown',e=>{
    if(!on||covered()||e.ctrlKey||e.metaKey||e.altKey)return
    const press=on==='play'&&(view.uses?.includes(e.code)||mine.has(e.code))
    if(on!=='play'){
      if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();return leave()}
      if((e.code==='KeyF'||e.code==='KeyR'||e.code==='Enter'&&!(e.target instanceof HTMLButtonElement))&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();return start()}
      if(on==='card'&&/^Digit[123]$/.test(e.code)){level=+e.code[5]-1;card()}
      if(e.code!=='Tab'&&!(e.target instanceof HTMLButtonElement&&(e.code==='Enter'||e.code==='Space'))&&e.code!=='KeyN')e.stopImmediatePropagation()
      return
    }
    if(!press||view.pass?.includes(e.code))return
    e.preventDefault();e.stopImmediatePropagation()
    if(e.repeat)return
    if(e.code==='KeyR')return again()
    if(e.code==='Escape'||e.code==='KeyX')return leave()
    keys.add(e.code);view.key?.(e.code)
  },true)
  addEventListener('keyup',e=>{if(keys.delete(e.code)&&on==='play')view.up?.(e.code)},true)
  addEventListener('blur',()=>{keys.clear();for(const k in held)held[k]=false})
  // The free cursor on the picture. A finger keeps the thumb stick on the left.
  const stick=e=>e.pointerType==='touch'&&!view.still&&e.clientX<innerWidth*.48&&e.clientY>innerHeight*.42
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','wheel'])ctx.overlay.addEventListener(type,e=>{
    if(!on||view.look&&on==='play'||covered()||type==='pointerdown'&&stick(e)&&on==='play')return
    if(on!=='play'){if(type!=='pointermove')e.stopImmediatePropagation();return}
    // The stick's own finger may slide over to this side: it stays the stick's.
    if(e.pointerType==='touch'&&type!=='pointerdown'&&!pressed.has(e.pointerId))return
    e.stopImmediatePropagation()
    if(type==='pointerdown'){pressed.add(e.pointerId);ctx.overlay.setPointerCapture?.(e.pointerId)}
    if(type==='pointerup'||type==='pointercancel')pressed.delete(e.pointerId)
    view.pointer?.(type.slice(7)||'wheel',e)
  },true)
  const pressed=new Set()

  return {
    open,start,leave,again,views,kit,get on(){return on},get holds(){return !!on&&!(on==='play'&&view.look)},saved:()=>saved,
    set level(v){level=v},
    idle(s,near){for(const k in views)views[k].idle?.(s,near?.id===k)},
    tick(dt,s,dir,bars){
      if(covered())return dir
      // Knocked down: the game is over before the doctor comes.
      if(ctx.down()){leave();return dir}
      if(on==='card'){if(bars){bars.throttle=bars.steer=0;bars.boost=false;if(s.ride.v>.3)bars.throttle=-1}return undefined}
      if(tipFor>0&&(tipFor-=dt)<=0)el.tip.hidden=true
      if(s.auto&&!view.look)session.stop?.()
      dir=view.tick(dt,s,dir,bars,ended)
      if(on==='play'&&view.over())finish()
      return dir
    }
  }
}
