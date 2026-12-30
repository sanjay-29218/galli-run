// Talking to people in the street: who can be spoken to, what they say and what the player may answer.
// Nothing here ever holds the player: walking on ends the talk.
import {pick,fill,LINES} from './lines.js'
import {identity,hash,selling} from './who.js'
import {path,steps,tell,round,digits} from './ways.js'
import {where,when,deeds} from './setting.js'
import {memory} from './memory.js'
import {errand,wage} from './errand.js'

const REACH=2.5,LEAVE=3.8
const css=`
.scold.talking{white-space:normal;width:max-content;max-width:min(370px,calc(100vw - 24px));text-wrap:balance;color:var(--lac);font-size:clamp(17px,1.7vw,21px)}
.scold.talking b{display:block;margin-bottom:2px;font:700 12px/1.3 DM,sans-serif;color:var(--sindoor-deep)}
#talk{min-height:52px;max-width:330px;padding:7px 20px 6px 10px;gap:12px;text-align:left;border-radius:4px;font:400 21px/1.15 var(--sign);color:var(--chuna);background:var(--plate-2);border:2px solid var(--brass)}
#talk kbd,#answers kbd{font:800 14px/1 DM,sans-serif;color:var(--lac);background:var(--chuna);border-radius:4px;border-bottom:3px solid #b9a983;padding:7px 10px 6px}
#talk small{display:block;font:600 13px/1.2 DM,sans-serif}
#answers{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;pointer-events:auto}
#answers button{display:flex;align-items:center;gap:10px;min-height:46px;padding:5px 14px 5px 8px;text-align:left;border-radius:4px;color:var(--chuna);background:#17110ee0;border:2px solid var(--brass);font:400 17px/1.15 var(--sign)}
#answers small{display:block;font:600 12.5px/1.2 DM,sans-serif;color:var(--lokta)}
#answers[hidden],#talk[hidden]{display:none}
.touch :is(#talk,#answers) kbd{display:none}.touch #talk{padding-left:18px}.touch #answers button{padding-left:14px}
@media(hover:hover){#talk:hover,#answers button:hover{border-color:var(--haldi)}}
@media(max-height:510px),(max-width:600px){#talk{min-height:46px;font-size:17px}#answers button{font-size:15px;min-height:44px}.scold.talking{font-size:16px;max-width:min(300px,calc(100vw - 24px))}}
.atlas :is(#answers,#talk),.shooting :is(#answers,#talk),.unconscious :is(#answers,#talk){display:none}`

// Snacks: {act, price, heals}. What a seller has goes by trade.
const food={tea:[['tea',25],['sel',40]],veg:[['fruit',50],['corn',40]],shop:[['nuts',30],['samosa',40],['chatpate',50]]}
const say={
  way:['बाटो सोध्नु थियो','Which way to …?'],chat:['अनि के छ खबर?','What’s new?'],snack:['केही खाने कुरा छ?','Anything to eat?'],
  tip:['कतै काम छ?','Any work about?'],favour:['केही सघाऊँ?','Need a hand?'],joke:['एउटा ठट्टा सुनाउनुस् न','Tell me a joke'],rumour:['टोलको हल्ला के छ?','Heard any rumours?'],
  yes:['हुन्छ, म गर्छु','All right, I’ll do it'],no:['अहिले सक्दिनँ','Not just now'],buy:['दिनुस् न','Yes, please'],nobuy:['पर्दैन, धन्यवाद','No, thank you'],
  pin:['नक्सामा राखिदिनुस्','Put it on my map'],back:['भयो, धन्यवाद','That’s all, thanks'],bye:['जान्छु है, नमस्ते','I’ll be off, namaste']
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

export function talker({world,session,index,graph,places,jobs,way,audio,notify,speak,fight,busy=()=>false,small=false}){
  const $=id=>document.getElementById(id),stage=$('stage'),past=memory(),did=deeds()
  document.head.append(Object.assign(document.createElement('style'),{textContent:css}))
  const bubble=document.createElement('div'),head=document.createElement('b'),ne=document.createElement('span'),en=document.createElement('small')
  bubble.className='scold talking';bubble.hidden=true;ne.lang='ne';bubble.append(head,ne,en);bubble.setAttribute('role','status');stage.append(bubble)
  const answers=document.createElement('div');answers.id='answers';answers.hidden=true;$('actions').before(answers)
  const button=document.createElement('button');button.id='talk';button.hidden=true
  button.innerHTML='<kbd>4</kbd><span><i style="font-style:normal"></i><small></small></span>';$('actions').append(button)
  button.onclick=()=>beside&&begin(beside)

  let now=0,look=0,watch=0,beside=null,talk=null,task=null,wasOn=false,cash=jobs.money,ride=null,geared=false,quick=0,pin=null,width=0,height=0
  const heard=[],turning=[],thanked=new Set(),last=[Infinity,Infinity]
  const open=l=>Number.isFinite(session.state().field.cost[l.from])&&graph.edges[l.from].has(l.to)
  const stops=new Map()
  const lane=p=>{if(!stops.has(p))stops.set(p,index.closest(...(p.stop??p.at),open));return stops.get(p)}
  const spot=({lane:l,t})=>[l.a[0]+t*l.dx,l.a[1]+t*l.dz]

  // What the street has seen of the player.
  const scene=world.combat,bump=scene.bump
  if(bump)scene.bump=(w,b,p)=>{did.did('bumped',now);if(w.talker)past.keep(w.talker.me.seed,w.kind,w.at,'wronged');bump(w,b,p)}
  function notice(dt,s){
    const r=s.ride
    if(r&&r.type!=='air'){
      if(quick-s.speed>5.5)did.did('crashed',now)
      if(s.speed>13&&(watch-=dt)<0){watch=.4;if((index.nearest(...s.pos)?.lane.k??3)<2)did.did('reckless',now)}
      quick=s.speed
    }else quick=0
    if(ride==='air'&&!r)did.did('flew',now)
    if(ride==='bike'&&!r&&geared)did.did('rider',now)
    ride=r?.type??null
    if(r)geared=(r.family??r.kind)!=='cycle'&&r.kind!=='rickshaw'
    const on=!!jobs.state()
    if(wasOn&&!on&&jobs.money>cash)did.did('jobdone',now)
    if(!on||!wasOn)cash=jobs.money
    wasOn=on
  }

  // The same person for as long as they are in the street, and again where one has met them.
  function who(w){
    const seat=w.job&&!w.job.route?w.job:null,key=(w.outfit??0)+'/'+(seat?Math.round(seat.x)+','+Math.round(seat.z):'')
    if(w.talker?.key===key)return w.talker.me
    const {here,tags}=where(w.at,places)
    const sells=seat?seat.type==='tea'&&!seat.kind&&seat.bench===undefined?'tea':/^(call|sort)$/.test(seat.type)?'goods':null:null
    let seed=seat?hash('seat',seat.x,seat.z,w.kind):hash('walk',w.id,w.outfit??0,w.kind)
    if(!seat)for(const m of past.all())if(m.kind===w.kind&&far([m.x,m.z],w.at)<420&&hash(m.seed,w.outfit??0)%2===0&&!world.people().some(o=>o!==w&&o.live&&o.talker?.me.seed===m.seed)){seed=m.seed;break}
    const officer=!small&&w.kind==='M08'&&world.people().find(o=>o.kind==='M08')===w
    const me=identity(w.kind,w.gender,seed,{sells,officer,temple:tags.has('temple')})
    w.talker={key,me,here};return me
  }
  function tagsFor(w,me){
    const lane=index.nearest(...w.at)?.lane,corner=lane?.k>=2&&[lane.from,lane.to].some(n=>graph.edges[n].size>2&&far(graph.nodes[n],w.at)<28)
    const {here,tags}=where(w.at,places,lane,corner)
    const {hour,rain,cloud,fog}=world.clock(),tihar=!!world.around(w.at).tihar
    for(const t of when({hour,rain,cloud,fog,tihar}))tags.add(t)
    tags.add(me.trade).add(me.mood).add(me.trade==='child'?'child':'adult')
    // Who is at home here, and who keeps the Hindu feasts and temples.
    if(!/child|tourist|monk/.test(me.trade)){tags.add('local');if(me.community!=='muslim')tags.add('puja')}
    return {here,tags}
  }
  const canTalk=(w,s,reach=REACH)=>w.live&&!w.role&&!w.job?.fixed&&w.at&&w.root.visible&&!w.dead&&!w.fight&&!w.entry&&!w.sleep&&!w.hidden&&!w.cross&&!w.reaction&&
    far(w.at,s.pos)<reach&&Math.abs(w.root.position.y-s.y)<.8&&!index.inside((w.at[0]+s.pos[0])/2,(w.at[1]+s.pos[1])/2,.03)
  const free=s=>!s.water&&!s.interior&&!busy()&&!s.ride&&!s.airborne&&!s.auto&&!s.onRoof&&!s.map&&!scene.hero&&!scene.entry&&!fight?.incapacitated()
  function closest(s,reach){
    let best=null,least=Infinity
    for(const w of world.people()){
      if(!canTalk(w,s,reach))continue
      const d=far(w.at,s.pos),ahead=Math.cos(Math.atan2(w.at[0]-s.pos[0],s.pos[1]-w.at[1])-s.heading),cost=d*(1.5-.5*ahead)
      if(ahead>-.3&&cost<least){least=cost;best=w}
    }
    return best
  }
  function gesture(w,name){
    w.social={name,reply:true,t:0,turn:0,start:world.crowd.now?.()??0,rate:1}
  }
  function put(line,words){
    const said=words?fill(line,words):line,w=talk.w
    ne.textContent=said.ne;en.textContent=said.en
    if(line.id!=null){heard.push(line.id);if(heard.length>90)heard.shift()}
    talk.until=now+2.6+said.ne.length*.055+said.en.length*.02;talk.quiet=now+17
    bubble.hidden=true;width=0
    if(!w.child)w.task=null
  }
  const line=(act,extra=[])=>pick(act,new Set([...talk.tags,...extra]),heard)
  function speakLine(act,words,extra){const l=line(act,extra);if(l)put(l,words);return !!l}

  function begin(w){
    const s=session.state()
    if(talk||!free(s)||!canTalk(w,s,LEAVE))return false
    const me=who(w),{here,tags}=tagsFor(w,me),old=past.of(me.seed)
    const seen=did.tags(now,+$('vital').getAttribute('aria-valuenow')<55)
    if(world.people().some(o=>o.dead&&far(o.at,s.pos)<35))seen.add('blood')
    if(seen.has('rider')||wears())seen.add('helmet')
    if(w.bumps>0&&seen.has('bumped')){seen.delete('bumped');seen.add('ownbump')}
    talk={w,me,here,tags,seen:[...seen],yaw:w.yaw,next:now+2.5,turn:0,told:new Set()}
    w.inTalk=true
    if(w.job?.route)w.player.crossFade('idle',.18)
    head.textContent=me.name[0]+' · '+me.name[1]+', '+me.work[1]
    put(old?pick('hello',new Set(['again',old.did,me.trade==='child'?'child':'adult']),heard):line('hello'))
    gesture(w,me.trade==='child'?'wave':'namaste')
    past.keep(me.seed,w.kind,w.at)
    audio.play('tap',{gain:.2})
    root();button.hidden=true;beside=null
    return true
  }
  function wears(){try{return !!JSON.parse(localStorage.getItem('galli-run-1')??'{}').wardrobe?.wear?.hat}catch{return false}}
  function end(bye){
    if(!talk)return
    if(bye){speakLine('bye');talk.over=true;show([]);return}
    const {w,yaw}=talk
    w.inTalk=false
    if(w.job?.route&&w.live&&!w.reaction)w.player.crossFade('walk',.2,.89/w.natural)
    // Someone who stands goes back to how they stood. Walkers find their own way.
    if(w.still&&!w.job)turning.push({w,yaw,until:now+2.5})
    talk=null;bubble.hidden=true;answers.hidden=true
  }

  // Answers.
  function show(list){
    talk.list=list;answers.replaceChildren(...list.map(([label],i)=>{
      const b=document.createElement('button'),text=document.createElement('span'),k=document.createElement('kbd'),low=document.createElement('small'),top=document.createElement('span')
      k.textContent=i+1;top.lang='ne';top.textContent=label[0];low.textContent=label[1];text.append(top,low);b.append(k,text)
      b.onclick=()=>choose(i);return b
    }))
    answers.hidden=!list.length
  }
  function choose(i){
    const item=talk?.list?.[i]
    if(!item)return false
    audio.play('tap',{gain:.2});talk.next=Infinity;item[1]()
    return true
  }
  // One thing apart from the way and a chat, by who it is; the next time something else.
  function special(){
    const {me,w,told}=talk,busy=!!jobs.state()||!!task||w.job?.route,helped=thanked.has(me.seed)
    const options=me.trade==='child'?['joke','favour','rumour']:me.trade==='tourist'?['favour','joke','rumour']:selling.has(me.trade)?['snack','tip','rumour','favour']:
      me.trade==='monk'?['joke','rumour']:['favour','tip','joke','rumour']
    const from=selling.has(me.trade)?0:hash(me.seed,Math.floor(now/600))%options.length
    for(let k=0;k<options.length;k++){
      const o=options[(from+k)%options.length]
      if(told.has(o)||busy&&/tip|favour/.test(o)||helped&&o==='favour')continue
      if(o==='favour'&&!(talk.favour===undefined?talk.favour=plan(me):talk.favour))continue
      return o
    }
    return null
  }
  function root(){
    const o=special()
    show([[say.way,ask],...(o?[[say[o],()=>{talk.told.add(o);({snack,tip,favour}[o]??(()=>{speakLine(o);gesture(talk.w,o==='joke'?'laugh':'shrug');root()}))()}]]:[]),[say.chat,()=>{chat();root()}]])
  }
  function chat(){
    const n=talk.count=(talk.count??0)+1
    if(n===1)return put(pick('plan',talk.tags,[],()=>talk.me.plan))
    speakLine(n===2?'mood':n%5===0?'rumour':'chat')||speakLine('chat')
  }
  // Places to ask for: near ones in different directions.
  function around(least,most,count){
    const {pos}=session.state(),out=[]
    const list=places.map(p=>({p,d:far(p.at,pos)})).filter(({d})=>d>least&&d<most).sort((a,b)=>a.d-b.d)
    for(const {p} of list){
      const turn=Math.atan2(p.at[0]-pos[0],pos[1]-p.at[1])
      if(out.some(q=>far(q.at,p.at)<45||q.name===p.name||out.length&&Math.abs(wrap(q.turn-turn))<.55))continue
      out.push({...p,turn,p})
      if(out.length===count)break
    }
    return out
  }
  function route(p,most=4200){
    const {pos}=session.state(),a=index.closest(...pos,open),b=lane(p)
    return a&&b?path(graph,a,b,most):null
  }
  function ask(){
    speakLine('where')
    const list=around(70,1e5,3).map(p=>[[p.ne,p.name],()=>direct(p)])
    if(list.length<3)list.push([say.back,root])
    show(list)
  }
  function direct(q){
    const found=route(q.p),s=session.state(),dest=lane(q.p)
    if(!dest){speakLine('far');root();return}
    const stop=spot(dest)
    way.mark(stop,q.name)
    if(!found)speakLine('far')
    else{
      const list=steps(graph,found)
      const corner=at=>{
        let best=null,least=Infinity
        for(const p of places){const d=far(p.at,at);if(p.radius&&p.radius<70&&d<p.radius+7&&d<least){least=d;best=p}}
        return best&&best.name!==q.name?[best.ne,best.name]:null
      }
      put(tell(list,found.points,{facing:world.yaw??s.heading,mark:corner,goal:q.at}))
      talk.until+=3
      // They turn that way and point.
      const a=found.points[0],b=found.points.find(p=>far(p,a)>5)??found.points.at(-1)
      talk.point={yaw:Math.atan2(b[0]-a[0],a[1]-b[1]),until:now+2.2}
      gesture(talk.w,'point')
      past.keep(talk.me.seed,talk.w.kind,talk.w.at,'guided')
    }
    notify(q.name+' is on your map',2600)
    show([[say.way,ask],[say.bye,()=>end(true)]])
  }
  function snack(){
    const list=food[talk.me.trade]??food.shop,[act,price]=list[hash(talk.me.seed,3)%list.length]
    const l=LINES.filter(l=>l.act==='offer'&&l.tags[0]?.[0]===act)
    put(l[Math.floor(Math.random()*l.length)],{price:[digits(price),price]})
    show([[say.buy,()=>{
      if(jobs.pay(-price)){speakLine('eaten');audio.play('cash');fight?.heal?.(price*.6);past.keep(talk.me.seed,talk.w.kind,talk.w.at,'fed')}
      else speakLine('poor')
      root()
    }],[say.nobuy,()=>{speakLine('no');root()}]])
  }
  function tip(){
    const {pos}=session.state()
    const near=jobs.list().filter(m=>m.unlocked&&!m.done&&m.at&&m.kind!=='flags'&&m.kind!=='wonders').map(m=>({m,d:far(m.at,pos)})).filter(({d})=>d>15&&d<2500).sort((a,b)=>a.d-b.d)[0]
    if(!near){speakLine('notip');root();return}
    const by=places.reduce((a,p)=>far(p.at,near.m.at)<far(a.at,near.m.at)?p:a),m=round(near.d)
    speakLine('tip',{place:[by.ne,by.name],m:[digits(m)+' मिटर',m+' m from here']})
    show([[say.pin,()=>{way.mark(near.m.at.slice(0,2),near.m.title);notify(near.m.title+' is on your map',2600);end(true)}],[say.back,()=>{speakLine('no');root()}]])
  }
  // A favour somebody would ask for here, thought out before it is offered.
  function plan(me){
    const child=me.trade==='child',kind=child||me.trade==='tourist'?'photo':me.goat&&world.goat?'goat':hash(me.seed,12)%5<2?'photo':'bag'
    const [a,b]=kind==='goat'?[60,320]:kind==='photo'?[40,650]:[140,800]
    // A district has nothing to photograph.
    const list=around(a,b,5).filter(p=>kind!=='photo'||p.radius<130),goal=list[hash(me.seed,13)%list.length]
    if(!goal)return null
    const found=route(goal.p,1500)
    if(!found)return null
    return {kind,goal:{...goal,stop:spot(lane(goal.p))},pay:wage(kind,found.metres)}
  }
  function favour(){
    const {kind,goal,pay}=talk.favour,child=talk.me.trade==='child'
    const l=pick('ask',new Set([kind,child?'child':'adult']),heard)
    put(l,{place:[goal.ne,goal.name],pay:[digits(pay),pay]})
    show([[say.yes,()=>{
      let goat=null
      if(kind==='goat'){
        for(let k=0;k<40&&!goat;k++){const a=k*2.4,r=4+k*.7;goat=world.goat(goal.stop[0]+Math.sin(a)*r,goal.stop[1]+Math.cos(a)*r,a)}
        if(!goat){speakLine('no');talk.favour=null;root();return}
      }
      task=errand(kind,goal,child?0:pay,{me:talk.me,kind:talk.w.kind,at:talk.w.at.slice()},goat)
      way.mark(goal.stop,goal.name)
      const l=pick('go',new Set([kind]),heard);if(l)put(l)
      notify({bag:'Take the bag to ',goat:'Find the goat near ',photo:'Go and photograph '}[kind]+goal.name,5000)
      talk.next=Infinity;show([[say.bye,()=>end(true)]])
    }],[say.no,()=>{speakLine('no');talk.favour=null;root()}]])
  }
  function finish(){
    const {kind,goal,pay,by}=task
    if(kind==='photo'){audio.play('cameraShutter')}
    const l=pick('reach',new Set([kind,by.me.trade==='child'?'child':'adult']),heard)
    if(pay){jobs.pay(pay);audio.play('cash')}else audio.play('stamp')
    past.keep(by.me.seed,by.kind,by.at,'helped');thanked.add(by.me.seed)
    speak?.(by.me.first[1],l.ne+' '+l.en)
    if(pay)notify('Favour done · Rs '+pay,3200)
    if(pin===goal.name)way.clear()
    drop()
  }
  // The goat stays a while, and leaves once nobody looks.
  const gone=[]
  function drop(){if(task?.goat)gone.push({goat:task.goat,until:now+25});task=null}

  function tick(dt,s){
    now+=dt
    notice(dt,s)
    // Carried elsewhere: another street, which has seen nothing.
    if(far(last,s.pos)>30){end();did.clear()}
    last[0]=s.pos[0];last[1]=s.pos[1]
    pin=way.active?s.label??null:null
    if(gone.length&&now>gone[0].until&&far([gone[0].goat.x,gone[0].goat.z],s.pos)>45)world.goat(null,null,0,gone.shift().goat)
    if(task){
      if(jobs.state()){notify('Favour dropped for the job');drop()}
      else{
        const what=task.step(dt,s,world.yaw??s.heading,pin)
        if(what==='done')finish()
        else if(what==='lost'){notify('Favour dropped');drop()}
        else if(what==='near')notify(task.kind==='photo'?'Stand still facing '+task.goal.name:'The goat is somewhere here. Look around!',4200)
      }
    }
    for(let i=turning.length;i--;){
      const t=turning[i]
      if(now>t.until||!t.w.live||t.w.job||!t.w.still||talk?.w===t.w){turning.splice(i,1);continue}
      t.w.yaw+=wrap(t.yaw-t.w.yaw)*Math.min(1,dt*4)
    }
    if((look-=dt)<=0){
      look=.18
      const w=!talk&&free(s)&&s.speed<.5?closest(s,REACH):null
      if(w!==beside){
        beside=w;button.hidden=!w
        if(w){
          const me=who(w),old=past.of(me.seed),[top,low]=button.querySelectorAll('i,small')
          top.textContent=old?me.first[0]:'कुरा गर्नुस्';low.textContent=old?'Talk to '+me.first[1]:'Talk · '+me.work[1]
        }
      }
    }
    if(!talk)return
    const {w}=talk,d=w.at?far(w.at,s.pos):99
    if(!free(s)||!w.live||w.dead||w.fight||w.reaction||w.entry||d>LEAVE+(talk.over?3:0)||now>talk.quiet){end();return}
    if(!w.job&&!w.still){
      w.held=Math.max(w.held??0,.3)
      const mate=w.companion
      if(mate?.live&&mate.companion===w&&!mate.still&&!mate.job)mate.held=Math.max(mate.held??0,.3)
    }
    if(!w.job?.seat){
      if(talk.point&&now>talk.point.until)talk.point=null
      const to=talk.point?.yaw??Math.atan2(s.pos[0]-w.at[0],w.at[1]-s.pos[1])
      w.yaw+=wrap(to-w.yaw)*Math.min(1,dt*5)
    }
    // After the greeting they go on by themselves, first of all about what they have just seen.
    if(now>talk.next){
      talk.next=Infinity
      let told=false
      for(const deed of ['blood','hurt','ownbump','crashed','reckless','bumped','flew','jobdone','helmet','rider'])if(talk.seen.includes(deed)&&(told=speakLine('deed',null,[deed])))break
      if(!told)speakLine('chat')
    }
    if(now>talk.until&&talk.over)end()
  }
  function draw(){
    if(!talk||now>talk.until){if(!bubble.hidden)bubble.hidden=true;return}
    const {w}=talk,h=w.child?1.56:w.job?.seat?1.7:1.96
    const p=w.root.visible&&world.project(w.at,w.root.position.y+h,true)
    if(!p||p[0]<0||p[0]>innerWidth||p[1]<0||p[1]>innerHeight){bubble.hidden=true;return}
    bubble.hidden=false
    if(!width){width=bubble.offsetWidth;height=bubble.offsetHeight}
    const x=Math.round(Math.max(5,Math.min(innerWidth-width-5,p[0]-width/2))),y=Math.max(6,Math.round(p[1]-height-11))
    bubble.style.transform='translate('+x+'px,'+y+'px)'
    bubble.style.setProperty('--tip',Math.round(Math.max(14,Math.min(width-14,p[0]-x)))+'px')
  }
  function key(code){
    if(code==='Digit4'){
      if(talk){end(!talk.over);return true}
      const w=beside??closest(session.state(),LEAVE-.6)
      return !!w&&begin(w)
    }
    const n=/^(?:Digit|Numpad)([1-3])$/.exec(code)
    return !!n&&!!talk&&choose(n[1]-1)
  }
  // A finger on somebody close by.
  function tap(x,y){
    const s=session.state()
    if(talk||!free(s))return false
    let best=null,least=62
    for(const w of world.people())if(canTalk(w,s,LEAVE-.3)){
      const p=world.project(w.at,w.root.position.y+1),d=p&&Math.hypot(p[0]-x,(p[1]-y)*.45)
      if(p&&d<least){least=d;best=w}
    }
    return !!best&&begin(best)
  }
  return {tick,draw,key,tap,end,begin,inspect:()=>({talk:talk&&{name:talk.me.name[1],trade:talk.me.trade,tags:[...talk.tags],seen:talk.seen,ne:ne.textContent,en:en.textContent,answers:talk.list?.map(([l])=>l[1])},
    task:task&&{kind:task.kind,to:task.goal.name,pay:task.pay,at:task.target},beside:beside?.id??null,known:past.all().length})}
}
