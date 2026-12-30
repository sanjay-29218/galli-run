// The page's side of the long story: the list of chapters and trekking days in the pause menu, what each
// chapter leaves one, the breath under the job, and the ties from the rules to scenes, light and weather.
import {sceneView} from './scene.js'
import {company,burden} from './props.js'
import {docks,launch} from '../activities.js'
const css=`
#sagaOpen{width:100%;min-height:50px;margin:0 0 12px;padding:7px 15px 0;border-radius:3px;font:400 20px/1 var(--sign);color:#fff;background:var(--teeth) repeat-x top/12px 7px,var(--enamel);border:2px solid var(--haldi)}
#sagaBook{width:min(940px,calc(100% - 24px));max-height:min(94%,calc(100% - 20px));padding:7px 0 0;color:var(--chuna);background:var(--teeth) repeat-x top/12px 7px,var(--lac);border:2px solid var(--brass);border-radius:4px}
#sagaBook::backdrop{background:#140c09b8}
#sagaBook :is(h2,h3,p,small,ol){margin:0;padding:0;border:0;text-shadow:none;color:inherit}
#sagaBook header{position:sticky;top:-7px;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px 8px 22px;background:var(--lac);border-bottom:2px solid #c49a4a66}
#sagaBook h2{font:400 27px/1.2 var(--sign);color:var(--haldi)}#sagaBook h2 span{color:var(--chuna);font-size:19px;margin-left:8px}
#sagaBook button{min-height:44px;padding:4px 16px;border-radius:3px;font:700 15px/1.15 DM,sans-serif;color:var(--chuna);background:#2f241d;border:1px solid #c49a4a80}
#sagaBook button.now{background:var(--sindoor);border-color:var(--haldi)}
#sagaBook button:focus-visible{outline:3px solid #fff;outline-offset:2px}
#sagaBook section{padding:14px 22px 6px}
#sagaBook h3{font:800 17px/1.2 var(--cond);letter-spacing:.09em;text-transform:uppercase;color:var(--haldi);margin-bottom:6px}
#sagaBook li{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:9px 0;border-top:1px solid #c49a4a3d;list-style:none}
#sagaBook li>i{font:400 24px/1 var(--sign);color:var(--haldi);text-align:center}
#sagaBook li b{display:block;font:700 17px/1.25 DM,sans-serif}#sagaBook li small{display:block;font:500 14px/1.4 DM,sans-serif;letter-spacing:0;color:var(--soft,#cdbd9c)}
#sagaBook li.shut{opacity:.5}#sagaBook footer{position:sticky;bottom:0;min-height:20px;padding:6px 22px 10px;background:var(--lac);font:600 14px/1.3 DM,sans-serif;color:var(--haldi)}
#sagaNote{grid-column:1/-1;margin:3px 0 0;font:700 14px/1.2 DM,sans-serif;color:var(--chuna)}#sagaNote[hidden]{display:none!important}
#sagaNote i{display:inline-block;width:92px;height:6px;margin-left:8px;border-radius:3px;background:#0007;vertical-align:middle;overflow:hidden}
#sagaNote i::before{content:'';display:block;height:100%;background:var(--haldi);transform-origin:left;transform:scaleX(var(--air,1))}
@media(max-width:560px){#sagaBook li{grid-template-columns:26px minmax(0,1fr)}#sagaBook li button{grid-column:2;justify-self:start}#sagaBook section{padding:12px 14px 4px}}`
const el=(tag,cls,words)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(words!=null)e.textContent=words;return e}
export function storyBook(base,rules,{missions,session,index,world,notify,begin,way,park,release}){
  const guide=document.getElementById('guide'),first=document.getElementById('jobsOpen')
  // The runner stands still and boats drift on while somebody talks. Loads and hills cost breath.
  let view=null
  const step=session.step,none={throttle:0,steer:0,drift:true},lead=[0,0,0]
  // Under the ground the street map is no help to Auto: there it goes from mark to mark.
  const below=()=>{const s=rules.state;return s?.auto&&!session.state().ride&&rules.job.steps[s.step-1]?.deep?s.target:null}
  session.step=(dt,dir,input)=>{
    if(input?.excursion)rules.boat(dt,input.excursion)
    else if(view?.on)return step(dt,null,session.state().ride?none:input)
    else if(rules.state&&!session.state().ride){
      const to=dir?null:below()
      if(to){
        const [x,z]=session.state().pos,d=Math.hypot(to[0]-x,to[1]-z)
        if(d>.4){lead[0]=(to[0]-x)/d;lead[1]=(to[1]-z)/d;lead[2]=Math.min(2.6,.6+d);dir=lead}
      }
      dir=rules.pace(dt,dir,session.state().speed)
    }
    return step(dt,dir,input)
  }
  const follow=base.update
  base={...base,update(dt,s){if(below()){if(s.auto)session.stop()}else follow(dt,s)}}
  if(!world||!first)return base
  const style=el('style','',css);document.head.append(style)
  view=sceneView({world,index,session,release})
  const people=company(index),load=burden(world)
  rules.scene=m=>{people.opening(m);view.play(m.scene,()=>{const s=rules.state;if(s)people.gather(m,s,m.steps[s.step-1])})}
  rules.ask=view.ask;rules.busy=()=>view.on
  rules.lamp=load.lamp
  rules.entered=(m,s,t)=>{if(s.step>1||!m.scene)people.gather(m,s,t)}
  const note=el('p');note.id='sagaNote';note.hidden=true
  const air=el('i'),words=el('span');note.append(words,air)
  document.getElementById('taskInstruction')?.after(note)
  let sky=null,touched=null,tick=0,shown='',run=null
  function display(s,m){
    const t=m.steps[s.step-1],up=m.trek&&t.up!=null?Math.round((m.steps[s.step-2]?.up??m.up)+(t.up-(m.steps[s.step-2]?.up??m.up))*(s.gone??0)):null
    const line=[up!=null?up+' m above the lake':'',m.eggs&&s.load?s.eggs+' eggs':'',s.lamps?s.lamps+' of 5 lamps lit':'',s.load||m.trek?s.winded?'Catch your breath':'Breath':''].filter(Boolean).join(' · ')
    note.hidden=!line
    if(line!==shown){shown=line;words.textContent=line}
    air.hidden=!(s.load||m.trek)
    air.style.setProperty('--air',(s.breath??1).toFixed(2))
  }
  // Only what the story changed goes back, and only if nobody turned the dial meanwhile.
  function restore(){
    view.stop();people.clear();load.drop();note.hidden=true
    if(touched!=null){if(Math.abs(world.clock().hour-touched)<.4)world.setTime(run.hour??run.light[0],'paused',true);touched=null}
    if(sky){world.setWeather(sky,true);sky=null}
    run=null;rules.lose()
    base.restore()
  }
  function update(dt,s){
    base.update(dt,s)
    const on=missions.state(),state=rules.state
    if(!state)return
    if(on!==state){restore();return}
    const m=run=rules.job
    view.update(dt)
    load.update(state.load&&!s.water&&!s.excursion&&s.ride?.type!=='car'?state.load:null,s)
    if((tick-=dt)>0)return
    tick=.25
    if(!view.on&&!state.waiting)display(state,m)
    const h=rules.hour(state,m),now=world.clock()
    if(h!=null&&(touched==null||Math.abs(now.hour-touched)<.4)){if(Math.abs((touched??-9)-h)>.004){touched=h;world.setTime(h,'paused')}}
    const w=rules.sky(state,m)
    if(w){sky??={cloud:now.cloud,rain:now.rain,fog:now.fog,mist:now.mist};world.setWeather(w)}
  }
  function receipt(a){
    const won=rules.won;rules.won=null
    base.receipt(a)
    if(!won||!won.first||!won.m.gift)return
    rules.gift(won.m.id)
    setTimeout(()=>notify(won.m.gift[0]+' · '+won.m.gift[1],6500),4300)
  }

  const dialog=el('dialog'),button=el('button','','Wind and Water · the long story')
  dialog.id='sagaBook';dialog.setAttribute('aria-label','Wind and Water, the long story of Pokhara')
  button.id='sagaOpen';button.type='button';first.before(button);document.body.append(dialog)
  const feet=el('footer');feet.setAttribute('role','status')
  function leave(){dialog.close();guide.close();release()}
  // On foot and free to go, or the reason why not.
  function free(){
    const s=session.state()
    if(missions.state())return 'Finish or drop the job on hand first.'
    if(s.excursion||!session.leavable()||s.airborne)return 'Stop or land first.'
    if(s.ride){const r=session.dismount();if(!r)return 'Move to open ground first.';park(r)}
    return ''
  }
  function go(at,heading,hour,clear){
    const no=free()
    if(no){feet.textContent=no;return false}
    session.visit(at,heading);world.recenter(heading)
    if(hour!=null)world.setTime(hour,'cycle',true)
    if(clear)world.setWeather({cloud:.06,rain:0,fog:0},true)
    leave();return true
  }
  function play(m){
    const s=session.state()
    if(missions.state()){feet.textContent='Finish or drop the job on hand first.';return}
    if(s.excursion||!session.leavable()||s.airborne){feet.textContent='Stop or land first.';return}
    if(!m.vehicle){
      const no=free();if(no){feet.textContent=no;return}
      session.visit(m.resume?m.steps[m.resume.step-1].at:m.at,m.heading??0);world.recenter(m.heading??0)
    }
    if(begin(m.id))leave()
    else feet.textContent='Move to open ground first.'
  }
  const tower=[-1935.1,-4062.2],pagoda=[-2084.4,210.8]
  const lists=()=>missions.list().find(m=>m.kind==='flags')
  // What the finished chapters are good for from now on.
  const favours={
    eggs:['Wake up on the ridge',()=>go([-1956.1,-4030.3],-.3,5.2)],
    radio:['Sun, please',()=>weather(.06,0,'Anu · Sun it is. Hang out the washing!'),'Some cloud',()=>weather(.6,0,'Anu · Clouds, soft ones, by request.'),'Rain',()=>weather(1,.75,'Anu · Rain! The frogs say thank you.')],
    bhunte:['Seek, Bhunte!',()=>{
      const p=session.state().pos,left=lists()?.tokens.filter(t=>!t.done)??[]
      if(!left.length){feet.textContent='He looks at you. There are no flags left to find!';return}
      const t=left.reduce((a,b)=>Math.hypot(a.at[0]-p[0],a.at[1]-p[1])<Math.hypot(b.at[0]-p[0],b.at[1]-p[1])?a:b)
      way.mark(t.at.slice(0,2),'Prayer flags');leave();notify('Bhunte runs ahead · '+t.instruction,4200)
    }],
    storm:docks.flatMap(d=>[d.name,()=>go(d.ashore.slice(),Math.atan2(d.water[0]-d.ashore[0],d.ashore[1]-d.water[1]))]),
    wings:['To the launch',()=>go(launch.slice(),Math.PI)],
    lamps:['Pagoda path at dusk',()=>go(pagoda,-.5,18.1)],
    sunrise:['That morning again',()=>go(tower,0,5.75,true)]
  }
  function weather(cloud,rain,words){world.setWeather({cloud,rain,fog:0});leave();notify(words,4200)}
  function row(m,next){
    const li=el('li',m.unlocked?'':'shut'),body=el('div'),mark=el('i','',m.done?'✓':m.trek?m.part.split(' ')[1]:m.part)
    body.append(el('b','',m.title),el('small','',!m.unlocked?'After '+m.lockedBy:m.resume?'Stopped at '+(m.resume.step+1)+' of '+m.steps.length:m.speaker+' · '+(m.done&&m.ending?m.ending:m.blurb)))
    li.append(mark,body)
    if(m.unlocked){
      const b=el('button',next?'now':'',m.resume?'Go on':m.done?'Again':'Start');b.type='button'
      b.setAttribute('aria-label',b.textContent+': '+m.title);b.onclick=()=>play(m);li.append(b)
    }
    return li
  }
  function show(){
    const all=missions.list(),story=all.filter(m=>m.saga&&!m.trek),days=all.filter(m=>m.trek),next=story.find(m=>!m.done)
    const head=el('header'),h=el('h2','','Wind and Water'),ne=el('span','','हावा र पानी'),back=el('button','','Back')
    ne.lang='ne';h.append(ne);back.type='button';back.onclick=()=>dialog.close();head.append(h,back)
    const list=(title,rows)=>{const s=el('section'),ol=el('ol');ol.append(...rows);s.append(el('h3','',title),ol);return s}
    const gifts=story.filter(m=>m.done).map(m=>{
      const li=el('li'),body=el('div'),box=el('div'),key=m.id.slice(5),f=favours[key]??[]
      body.append(el('b','',m.gift[0]),el('small','',m.gift[1]))
      for(let i=0;i<f.length;i+=2){const b=el('button','',f[i]);b.type='button';b.onclick=f[i+1];b.style.margin='2px 0 2px 6px';box.append(b)}
      li.append(el('i','',m.part),body,box);return li
    })
    feet.textContent=''
    dialog.replaceChildren(head,list(story.filter(m=>m.done).length+' of '+story.length+' chapters',story.map(m=>row(m,m===next))),
      list('Trekking days with Captain Tek',days.map(m=>row(m,false))),...(gifts.length?[list('What your friends do for you',gifts)]:[]),feet)
  }
  button.onclick=()=>{show();dialog.showModal();dialog.scrollTop=0;dialog.querySelector('.now')?.focus()}
  return {...base,update,restore,receipt,show(){button.click()}}
}
