// The sports as the player meets them: where E starts what, what the crew says, what is written on the
// screen and kept as a record. The rules are in rules.js, the pictures in rigs.js.
import {bungee,jump,leap,back,STRAPS,STRAPPED,raft,paddle,trike,fly,race,ride,clock,framed,RACE,STATION} from './rules.js'
const near=(p,q,r)=>(p[0]-q[0])**2+(p[1]-q[1])**2<r*r
const KEY='galli-hills',cycles=new Set(['mountain','roadster','vendor','cycle'])
export const TOUR=[
  {at:[-700,330],y:235,name:'Phewa Tal',text:'Phewa Tal. The white dot on the island is Tal Barahi; the boats below carry people who pray and people who want a photo.'},
  {at:[-2230,640],y:445,name:'World Peace Pagoda',text:'The World Peace Pagoda, white on its ridge. Behind it on the next hill sits Shiva of Pumdikot.'},
  {at:[-2750,-1750],y:640,name:'Khapaudi',text:'The marsh at the end of the lake, where the Harpan brings its mud. Rice below, terraces up every slope.'},
  {at:[-2380,-4330],y:925,name:'Sarangkot',text:'Sarangkot, 1592 metres. The paragliders jump off just under us. Wave, but keep your hand inside.'},
  {at:[-900,-5500],y:930,name:'The range',text:'There they are: Annapurna South on the left, then Machhapuchhre, the fishtail. Nobody has stood on its top, it is sacred.'},
  {at:[1500,-3250],y:520,name:'Bindhyabasini and the gorge',text:'Bindhyabasini on her little hill, and right of it the Seti: a river you cannot see, only the crack it hides in.'}
]
export function sports(game){
  const {rise,baked,site,marks,water}=game,{trail,banks,views,peaks}=baked
  let run=null,ui,effects,big,title,line,button,said='',saidUntil=0,time=0,last=null,flash=0,shown=0
  const host=()=>game.host??{}
  const ground=(x,z)=>game.index?.wet?.(x,z)?rise(x,z):rise(x,z)+Math.max(0,game.index?.raised?.(x,z)??0)
  const book=()=>{try{return JSON.parse(localStorage.getItem(KEY)??'{}')||{}}catch{return {}}}
  const keep=o=>{try{localStorage.setItem(KEY,JSON.stringify({...book(),...o}))}catch{}}
  const say=(text,seconds=4)=>{said=text;saidUntil=time+seconds}
  const sound=(name,o)=>host().audio?.play(name,o),buzz=v=>{try{globalThis.navigator?.vibrate?.(v)}catch{}}
  const names=v=>marks(v,peaks).map(m=>m.name+' '+m.h.toLocaleString('en-US')+' m')
  const gates=trail.checks.map(c=>[c[0],c[1]]),first=[trail.gate[0],trail.gate[1]]
  const list=[
    {point:()=>site().at,radius:3.3,label:'Bungee jump · 56 m',make(){const r=bungee(site());say(STRAPS[0][1],1.6);sound('tap');return r}},
    {point:()=>banks[0],radius:13,label:'White water rafting',make(){const w=water();last=null;say('Feet under the tubes, helmets tight. When I shout, you paddle!',5);return Object.assign(raft(w),{w})}},
    {point:()=>game.hangar,radius:16,label:'Ultralight over Pokhara',make(){say('Seat belt? Headset? Then we go. I show you my city.',5);return trike({strip:game.strip,from:rise(...game.strip[0]),tour:TOUR})}},
    {point:()=>first,radius:12,label:'Downhill to the lake · 4.4 km',act(s){
      const {session,release,world,way,notify}=host(),turn=Math.PI/2+trail.gate[2]
      release();session.mount('mountain',first,turn);world.recenter(session.state().heading)
      run=race(gates,book().trail??null);way?.mark(gates[0],'Gate 1',true);notify('Down to Phewa! Keep to the path, brake before the bends.',3500);sound('missionStart')
    }},
    ...views.map(v=>({point:()=>v.at,radius:8,view:v,label:s=>framed({at:v.at,heading:v.turn},{pos:s.pos,yaw:host().world?.yaw??s.heading})?'Photo of the range':'Read the board',act(s){
      if(this.label(s)!=='Photo of the range'){say(names(v).join(' · ')+'. Look over the board for the photo.',9);shown=2;return}
      const done=new Set(book().views??[]),fresh=!done.has(v.key);done.add(v.key);keep({views:[...done]})
      flash=1;sound('checkpoint',{gain:.7});shown=2
      say((fresh?'':'Again! ')+v.name+' · '+(done.size===views.length?'All six viewpoints. The Annapurnas know your face now.':done.size+' of '+views.length+' viewpoints photographed.'),6)
    }}))
  ]
  // What E would do here, for src/pokhara/trips.js.
  function offer(s){
    if(run)return null
    const o=list.find(o=>near(s.pos,o.point(),o.radius)&&(o.radius>4||s.y>.7))
    return o&&{...o,label:typeof o.label==='function'?o.label(s):o.label,act:o.act&&(q=>o.act(q))}
  }
  const own=r=>r&&(r.kind==='bungee'||r.kind==='whitewater'||r.kind==='ultralight')
  let guide=true
  function press(r){
    if(!own(r))return false
    if(r.kind==='bungee'){if(r.phase==='count')r.count>.4&&leap(r);else if(r.phase==='harness'||r.phase==='walk')back(r)}
    else if(r.kind==='ultralight'){guide=!guide;say(guide?'I have the bar. Back to the tour.':'You have the bar! Gently, she listens to two fingers.',4)}
    return true
  }
  // One picture's worth of a sport. Returns undefined for somebody else's trip, else {at,text,heading} at its end.
  function tick(r,dt,input){
    if(!own(r))return
    time+=dt
    if(r.kind==='bungee'){
      const phase=r.phase,second=Math.floor(r.count),turns=r.turns,prep=r.prep
      jump(r,dt,{go:input.drift||input.throttle>0||input.boost,steer:input.steer})
      if(phase==='harness'){for(const [t,text] of STRAPS)if(prep<t&&r.prep>=t){say(text,1.7);sound('tap');buzz(20)}
        if(r.phase==='walk')say('Small steps, tied feet. Toes over the edge, look at the horizon.',3)}
      if(r.phase==='count'&&(phase!=='count'||Math.floor(r.count)!==second)){if(r.count<3){sound('tap',{gain:1.2});buzz(35)}else if(second<3){sound('missionStart');buzz([60,40,60])}}
      if(r.phase==='fall'&&phase==='count'){said='';sound('mount',{gain:.6})}
      if(r.turns>turns){sound('tap',{gain:.5});buzz(Math.max(10,70-12*r.turns));if(r.turns===1)say(['Woohoo!','Ooooh!','Aama!'][Math.floor(r.fastest*7)%3],1.6)}
      if(r.phase==='winch'&&phase!=='winch')say('Got you! Hands on the cord, we wind you up.',5)
      if(r.phase!=='done')return {}
      if(r.chicken)return {at:r.home,heading:r.heading+Math.PI,text:'The crew unclips you. No shame in that, the gorge will wait.'}
      const old=book().bungee,best=old===undefined||r.score>old;keep({bungee:best?r.score:old,jumps:(book().jumps??0)+1});sound('missionDone')
      return {at:r.home,heading:r.heading+Math.PI,text:`${{perfect:'Perfect leap',good:'Good leap',early:'Too early, but down is down',late:'Late, but you jumped'}[r.timing]} · ${Math.round(r.fastest*3.6)} km/h · ${(r.low-r.water-2.1).toFixed(1)} m above the water · ${r.score} points${best?' · your best':''}`,long:true}
    }
    if(r.kind==='whitewater'){
      const bumps=r.bumps,phase=r.phase
      paddle(r,dt,{pull:input.throttle,steer:input.steer},r.w,(x,z)=>rise(x,z))
      if(r.bumps>bumps){sound('bump',{gain:.8});buzz(60);if(r.phase!=='swim')say(['Off the rock! Paddle!','That one had my name on it.','The raft can take it. Can you?'][r.bumps%3],2)}
      if(r.phase==='swim'&&phase!=='swim'){sound('splash');say('Swimmers! Hold the line, feet downstream, we turn her over.',5)}
      if(r.phase==='moving'&&time>saidUntil){
        const q=r.w.rocks.find(q=>q.s>r.s+5&&q.s<r.s+30)
        if(q&&Math.abs(q.o-r.o)<q.r+2.4&&last!==q.i){last=q.i;say(q.o>r.o?'Rock ahead! Go left!':'Rock ahead! Go right!',2.2)}
        else if(r.white>.7&&last!=='w'){last='w';say('Forward, hard! Aghi badha!',2)}
      }
      if(r.phase!=='done')return {}
      const old=book().raft,best=!old||r.time<old;keep({raft:best?r.time:old});sound('missionDone')
      return {at:banks[1],text:`Take-out! ${clock(r.time)} · ${r.bumps} bumps · ${r.swims?r.swims+' swims':'everybody dry, more or less'} · ${'★'.repeat(r.stars)}${best?' · best time':''}`,long:true}
    }
    const told=r.told
    if(r.phase==='ready')guide=true
    fly(r,dt,{guide,steer:input.steer,climb:-input.throttle,fast:input.boost,slow:input.drift},ground)
    if(r.told!==told&&r.told>=0){const p=TOUR[r.told];say(p.name+'. '+p.text.replace(p.name+'. ',''),11)}
    if(r.phase==='flying'&&r.agl<14&&r.time>40&&!r.home&&time>saidUntil)say('Up! Pull up!',1.5)
    if(r.phase!=='landed'&&r.phase!=='wreck')return {}
    guide=true
    const wet=game.index?.wet?.(...r.pos),fine=r.phase==='landed'&&!wet&&!game.index?.inside?.(...r.pos,1.2)
    if(fine&&r.onStrip)sound('missionDone');else if(r.phase==='wreck'||wet)sound(wet?'splash':'bump')
    return {at:fine?r.pos:game.hangar,text:fine?r.onStrip?'Back on the runway. Dal bhat time.':'An outlanding. The farmer is amused, the pilot is not.':wet?'Splash! A boat brought you both back.':'The trike needs a mechanic. You two are fine.',long:true}
  }
  function build(stage){
    // The message and buttons stack with the other actions. Only the flash and
    // the bungee countdown need the full screen.
    effects=document.createElement('div');effects.id='hillEffects'
    effects.innerHTML='<i></i><div class="big" aria-live="assertive"></div>'
    stage.append(effects)
    ui=document.createElement('div');ui.id='hillsport'
    ui.innerHTML=`<style>
      #hillEffects{position:absolute;z-index:12;inset:0;pointer-events:none;color:#fff;text-align:center}
      #hillsport{max-width:100%;pointer-events:none;color:#fff;font:600 14px/1.5 system-ui;text-align:center}
      #hillEffects[hidden],.atlas #hillEffects,.welcoming #hillEffects,.sagaTalk #hillEffects,#hillsport[hidden],#hillsport [hidden],.atlas #hillsport,.welcoming #hillsport{display:none!important}
      #hillEffects .big{position:absolute;left:0;right:0;top:24%;font:800 clamp(64px,17vh,150px)/1.15 var(--sign,system-ui);font-weight:400;text-shadow:0 3px 18px #0009}
      #hillsport .low{width:max-content;max-width:min(620px,74vw)}
      #hillsport .low>div{padding:7px 16px;background:#09242ad9;border-radius:12px;box-shadow:0 2px 7px #10242d44}
      #hillsport b{display:block;color:#ffdf86;font-variant-numeric:tabular-nums}
      #hillsport button{pointer-events:auto;touch-action:manipulation;margin:7px 0 0;padding:11px 18px;color:#142d35;background:#ffda78;font:inherit;border:0;border-radius:20px}
      #hillEffects i{position:absolute;inset:0;background:#fff;opacity:0}
      @media(max-width:760px){#hillsport{font-size:12.5px}#hillsport .low{max-width:56vw}}
    </style><div class="low"><div><b></b><span aria-live="polite"></span></div><button></button></div>`
    document.getElementById('actions').before(ui);big=effects.querySelector('.big');title=ui.querySelector('b');line=ui.querySelector('span');button=ui.querySelector('button')
    button.onclick=()=>{const r=game.trip;if(r)press(r)}
  }
  const put=(el,text)=>{if(el.textContent!==text)el.textContent=text}
  // Every picture. True while the words at the bottom belong to a sport of the hills.
  function hud(r,s,touch,dt=0){
    game.trip=own(r)?r:null
    if(!own(r))time+=s.map?0:dt
    if(run){
      const {way,notify}=host(),n=run.next
      if(!s.map)ride(run,dt,{pos:s.pos,kind:cycles.has(s.ride?.kind)?'bicycle':null})
      if(run.next>n){
        sound(run.phase==='done'?'missionDone':'checkpoint')
        if(run.phase==='done'){
          if(run.record)keep({trail:run.time})
          say(`Phewa! ${clock(run.time)} · ${run.medal?{gold:'Gold',silver:'Silver',bronze:'Bronze'}[run.medal]:'no medal, but no bruises either'}${run.record?' · best time':' · best '+clock(run.best)}`,9);shown=2;way?.clear()
        }else way?.mark(run.checks[run.next],'Gate '+(run.next+1),true)
      }
      if(run.phase==='off'){notify(run.why+'. The race is over.',3500);way?.clear()}
      if(run.phase!=='riding')run=null
    }
    const speaking=said&&time<saidUntil,visible=own(r)||run||speaking&&shown===2||flash>0
    if(!visible){if(ui)ui.hidden=effects.hidden=true;shown=0;return false}
    if(!ui){if(!host().stage)return false;build(host().stage)}
    ui.hidden=effects.hidden=false;flash=Math.max(0,flash-dt*2.4);effects.querySelector('i').style.opacity=flash
    let top='',meter='',help='',press=''
    if(r?.kind==='bungee'){
      if(r.phase==='harness'){meter='56 m · cord for '+r.mass+' kg';press='Step back'}
      else if(r.phase==='walk'){meter='56 m of air';press='Step back'}
      else if(r.phase==='count'){top=r.count<3?['तीन 3','दुई 2','एक 1'][Math.floor(r.count)]:'बन्जी! BUNGEE!';meter='Jump on “Bungee!”';help=touch?'Tap Jump':'Space, W or E';press='Jump!'}
      else{meter=Math.round(Math.abs(r.vy)*3.6)+' km/h · '+Math.max(0,r.y-r.water).toFixed(0)+' m over the Seti';help=r.phase==='winch'?'On the way up':'A/D swing · V your own eyes'}
    }else if(r?.kind==='whitewater'){
      meter=clock(r.time)+' · '+Math.max(0,Math.round(r.w.length-r.s))+' m · '+(r.white>.7?'rapid!':r.white>.35?'choppy':'calm');help=touch?'Push to paddle · steer with the stick':'W/S paddle · A/D turn'
    }else if(r?.kind==='ultralight'){
      const next=r.tour[r.leg];meter=Math.round(r.v*3.6)+' km/h · '+Math.round(r.agl)+' m above ground · '+(next?'next: '+next.name:'homeward')
      help=guide?(touch?'The pilot flies · stick to help':'The pilot flies · A/D/W/S to help · Shift faster'):(touch?'Stick to fly':'A/D bank · S climb · W dive · Shift faster')
      press=guide?'I want to fly':'Pilot, please'
    }else if(run){meter=clock(run.time)+' · gate '+(run.next+1)+' of '+run.checks.length+(run.best?' · best '+clock(run.best):' · gold '+clock(RACE.gold));help='Down to the lake'}
    put(big,top);put(title,meter);title.hidden=!meter;put(line,speaking?said:help)
    button.hidden=!press;if(press)put(button,(touch?'':'E · ')+press)
    return !!(own(r)||run||speaking)
  }
  return {offer,press,tick,hud,own,active:()=>game.trip,get run(){return run},abort(){run=null;said=''},STATION,STRAPPED}
}
