// How a chapter runs, without a page: scenes, goals, choices, what is kept. The street, the
// camera and the words on the screen are stage.js; scripts/story-check.mjs plays through this alone.
//   const story=createStory({chapters,saved,save,pay,grant}); story.start(id); each picture
//   story.update(dt,player); then empty story.events:
//     ['scene',beat,choices]   show it, then call story.next(answer); beat.where: cut to that place first
//     ['give',kind,at,heading] put the player on this   ['walk'] on foot from here
//     ['say',who,line]  ['goal']  ['lost',why]  ['done',chapter,again]
import {paths} from './paths.js'
import {typeOf} from '../vehicles.js'

const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
// A baked way: where one is after so many metres.
const tracks={}
export function track(name){
  if(tracks[name])return tracks[name]
  const raw=paths[name],points=[],at=[0]
  for(let i=0;i<raw.length;i+=2)points.push([raw[i]/10,raw[i+1]/10])
  for(let i=1;i<points.length;i++)at.push(at[i-1]+far(points[i],points[i-1]))
  const length=at.at(-1)
  function point(m,out=[0,0,0]){
    m=clamp(m,0,length)
    let i=1;while(i<at.length-1&&at[i]<m)i++
    const a=points[i-1],b=points[i],u=(m-at[i-1])/(at[i]-at[i-1]||1)
    out[0]=a[0]+(b[0]-a[0])*u;out[1]=a[1]+(b[1]-a[1])*u;out[2]=Math.atan2(b[0]-a[0],a[1]-b[1])
    return out
  }
  // How far along the way somebody is, looked for near the last answer.
  function along(p,last=0){
    let best=last,d=Infinity
    for(let i=1;i<points.length;i++){
      if(at[i]<last-60||at[i-1]>last+140)continue
      const a=points[i-1],dx=points[i][0]-a[0],dz=points[i][1]-a[1]
      const t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1),0,1),e=Math.hypot(a[0]+dx*t-p[0],a[1]+dz*t-p[1])
      if(e<d){d=e;best=at[i-1]+t*(at[i]-at[i-1])}
    }
    return [best,d]
  }
  return tracks[name]={length,point,along}
}
const speeds={van:7.2,scooter:9.5}
const doing=b=>b.scene?'scene':b.follow?'follow':b.race?'race':b.chase?'chase':b.fight?'fight':'go'

export function createStory({chapters,saved={},save=()=>{},pay=()=>{},grant=()=>{}}){
  const done=saved.done&&typeof saved.done==='object'?{...saved.done}:{},picks=saved.picks&&typeof saved.picks==='object'?{...saved.picks}:{}
  let run=chapters.some(c=>c.id===saved.run?.id)&&Number.isInteger(saved.run.beat)?saved.run:null
  let active=null,s=null,beat=null,here=picks,again=false,lost=0,waiting=false
  const events=[],spare=[0,0,0]
  const persist=()=>save({done,picks,run})
  const open=c=>{const i=chapters.indexOf(c);return i===0||!!done[chapters[i-1].id]}
  const upcoming=()=>chapters.find(c=>!done[c.id])??null
  const text=(v)=>typeof v==='function'?v(here):v
  function start(id,from){
    const c=chapters.find(c=>c.id===id)
    if(!c||active||!open(c))return false
    active=c;again=!!done[id]
    // Told once more, a chapter changes nothing that came after it.
    here=again?{...picks}:picks
    const resume=from??(run?.id===id&&!again?run.beat:0)
    s={id:'story:'+id,story:true,kind:'story',title:c.title,replay:again,time:0,progress:0,hold:0,stepCount:1,step:1,instruction:'',target:c.at.slice(),radius:5,vehicle:null}
    enter(clamp(resume,0,c.beats.length-1))
    return true
  }
  function enter(i){
    const list=active.beats
    while(i<list.length&&list[i].if&&!list[i].if(here))i++
    if(i>=list.length){finish();return}
    beat=list[i];s.beat=i;s.kindOf=doing(beat)
    const goals=list.filter((b,j)=>!b.scene&&(!b.if||b.if(here)||j===i))
    s.stepCount=s.total=Math.max(1,goals.length);s.step=s.checkpoint=Math.max(1,goals.indexOf(beat)+1)
    Object.assign(s,{since:s.time,talk:0,hold:0,held:0,seen:0,away:0,hidden:false,fight:0,defeated:0,yield:false,roof:null,leader:null,timeLeft:null,gate:false,next:null,care:beat.care?100:null,u:0,mine:0,v:0,jam:0,progress:0,bump:0,off:0})
    // A scene is not worth keeping one's place for; the goal after it is, together with the scene.
    if(!again){
      const first=i>0&&list[i-1].scene&&!list[i-1].pick?i-1:i
      run={id:active.id,beat:beat.scene?i:first};persist()
    }
    if(beat.scene){waiting=true;s.scene=beat;s.instruction='';events.push(['scene',beat,here]);return}
    s.scene=null;waiting=false
    s.vehicle=beat.on??null;s.needs=beat.on
    if(beat.on)events.push(['give',beat.on,beat.from??null,beat.heading??null,!!beat.only])
    else if(beat.on===null)events.push(['walk'])
    aim()
    events.push(['goal'])
  }
  function aim(){
    const kind=s.kindOf
    if(kind==='go'){
      s.target=beat.go;s.radius=beat.r??6;s.hidden=!!beat.clue
    }else if(kind==='fight'){
      Object.assign(s,{fight:text(beat.fight),yield:true,target:beat.at,radius:19})
    }else{
      const t=track(beat[kind]);s.u=beat.lead??0;s.leader=t.point(s.u).slice()
      s.roof=[s.leader[0],s.leader[1]]
      leg(t)
    }
    s.instruction=text(beat.say)
  }
  // The arrows lead to a point some way ahead on the same way, not to the end of it.
  function leg(t){
    const step=s.kindOf==='race'?170:210,from=s.kindOf==='race'?s.mine:s.u
    let m=Math.min(t.length,(Math.floor((from+(s.kindOf==='race'?12:45))/step)+1)*step)
    // A last stretch shorter than a street is no goal of its own.
    if(t.length-m<60)m=t.length
    if(m===s.leg)return
    s.leg=m;const p=t.point(m);s.target=[p[0],p[1]];s.heading=p[2]
    s.radius=m>=t.length?14:11
  }
  function answer(value){
    if(!waiting)return
    const p=beat.pick
    if(p)here[p.key]=value??p.options[0][0]
    waiting=false
    settle()
  }
  function settle(){
    if(!again)persist()
    s.leg=0;enter(s.beat+1)
  }
  function finish(){
    const c=active,first=!again
    if(first){done[c.id]=Math.round(s.time)||1;run=null;if(c.pays)pay(c.pays);if(c.grants)grant(c.grants);persist()}
    events.push(['done',c,again,{time:s.time}])
    active=s=beat=null;waiting=false
  }
  function fail(why){
    events.push(['lost',why])
    const at=s.beat
    // Back to the start of this goal, with the same people.
    s.leg=0;lost++;waiting=true;s.scene={again:why};s.retry=at
  }
  function retry(){
    if(!s||s.retry==null)return
    const at=s.retry;s.retry=null;s.scene=null
    const b=active.beats[at]
    events.push(['back',b.from??back(at),b.heading??0])
    enter(at)
  }
  // Where a goal began: its own start or the last place before it.
  function back(i){
    for(;i>=0;i--){const b=active.beats[i];if(b.from)return b.from;if(i<s.beat&&(b.go||b.at))return b.go??b.at}
    return active.at
  }
  function quit(){if(!s)return false;active=s=beat=null;waiting=false;events.length=0;return true}
  function talk(share){
    const lines=beat.talk
    while(lines&&s.talk<lines.length&&share>=(s.talk+.4)/lines.length){const l=lines[s.talk++];if(!l.if||l.if(here)){const [who,line]=text(l);events.push(['say',who,line])}}
  }
  function update(dt,p){
    if(!s||waiting)return
    s.time+=dt
    const kind=s.kindOf,air=beat.on==='heli'
    // On the right wheels, or on foot. Another vehicle of one's own does as well, unless somebody sits in this one.
    if(beat.on){
      const ok=p.vehicle===beat.on||!beat.only&&!!p.vehicle&&typeOf(p.vehicle)!=='air'&&!air
      if(!ok){
        s.off+=dt
        s.instruction=s.off<25?'Get back on':'Help is on the way'
        if(s.off>30&&!p.vehicle&&!p.airborne){s.off=0;events.push(['give',beat.on,p.pos.slice(),p.heading,true])}
        return
      }
      s.off=0
    }else if(beat.on===null&&p.vehicle){s.instruction='Get off · go on foot';return}
    s.instruction=text(beat.say)
    if(s.care!=null&&p.crash)s.care=Math.max(0,s.care-(4+p.crash*2.4))
    if(s.care!=null){
      if(s.care<=0)return fail(beat.broken??'It broke.')
    }
    if(beat.limit){
      s.timeLeft=Math.max(0,beat.limit-(s.time-s.since));s.deadline=beat.limit
      if(!s.timeLeft)return fail(beat.late??'Too late.')
    }
    const mine=beat
    play(kind,dt,p)
    // Said last, for every kind of goal, as long as it is still the same one.
    if(s&&beat===mine&&!waiting&&s.care!=null)s.instruction+=' · '+beat.care+' '+Math.round(s.care)+' %'
  }
  function play(kind,dt,p){
    if(kind==='go')return goTo(dt,p)
    if(kind==='fight'){
      if(far(p.pos,beat.at)>32)return fail('You walked away.')
      s.progress=s.defeated/s.fight;s.instruction=text(beat.say)+' · '+s.defeated+' / '+s.fight
      if(s.defeated>=s.fight)reach()
      return
    }
    const t=track(beat[kind])
    if(kind==='follow')follow(t,dt,p)
    else if(kind==='race')race(t,dt,p)
    else chase(t,dt,p)
  }
  // Whoever drives ahead stops behind what stands in the way (`p.jam`, a speed), but not for ever.
  function held(dt,p,want){
    if(!(p.jam<want)){s.jam=Math.max(0,(s.jam??0)-dt*2);return want}
    s.jam=(s.jam??0)+dt
    return s.jam>5?Math.min(want,3):p.jam
  }
  const place=t=>{const q=t.point(s.u,spare);s.leader[0]=q[0];s.leader[1]=q[1];s.leader[2]=q[2];s.roof[0]=q[0];s.roof[1]=q[1]}
  function reach(){if(beat.care)here[beat.care]=Math.round(s.care);events.push(['reached']);settle()}
  function goTo(dt,p){
    const d=Math.hypot(p.pos[0]-s.target[0],p.pos[1]-s.target[1])
    if(s.of!==beat){s.of=beat;s.first=Math.max(1,d)}
    if(s.hidden&&s.time-s.since>45){s.hidden=false;events.push(['say','You','Which way? Ah, there. The arrows help now.'])}
    if(s.hidden)s.instruction=text(beat.clue)
    talk(1-d/s.first);s.progress=clamp(1-d/s.first,0,1)
    let ok=d<=s.radius
    if(beat.land){if(p.airborne||p.y>1.2)ok=false}
    else if(s.target[2]>0){if(!p.airborne||Math.abs(p.y-s.target[2])>(beat.alt??32))ok=false}
    else if(p.airborne)ok=false
    const slow=beat.slow??(beat.on?1.6:null)
    if(ok&&slow!=null&&Math.abs(p.speed)>slow){s.instruction=beat.on==='heli'?'Hold still':'Brake';ok=false}
    if(!ok){s.held=s.hold=0;return}
    if(beat.hold){s.held+=dt;s.hold=Math.min(1,s.held/beat.hold);if(s.held<beat.hold)return}
    if(beat.line)events.push(['say',...text(beat.line)])
    reach()
  }
  // Behind somebody, near enough to see and far enough not to be seen.
  function follow(t,dt,p){
    const gap=far(p.pos,s.leader),top=beat.speed??speeds.van
    // He waits at a corner for whoever is behind by a whole street.
    const want=held(dt,p,s.time-s.since<2.5?0:gap>85?top*.35:gap>60?top*.7:top)
    s.v=(s.v??0)+clamp(want-(s.v??0),-4*dt,2.2*dt)
    s.u=Math.min(t.length,s.u+s.v*dt);place(t);leg(t)
    talk(s.u/t.length);s.progress=s.u/t.length
    if(s.u>=t.length){if(gap<70)reach();else if((s.away+=dt)>40)fail('You lost him.');else s.instruction='He has stopped · go there';return}
    const near=beat.near??14
    s.seen=clamp(s.seen+(gap<near?dt/3.2:-dt/7),0,1)
    s.away=gap>130?s.away+dt:0
    s.hold=s.seen
    if(gap<near)s.instruction='Too close · drop back'
    else if(gap>75)s.instruction='Closer, or you lose him · '+Math.round(gap)+' m'
    else s.instruction=text(beat.say)+' · '+Math.round(gap)+' m'
    if(s.seen>=1)return fail('He has seen you in the mirror.')
    if(s.away>14)return fail('He is gone.')
  }
  // Neither side runs away with it: the one behind tries harder.
  function race(t,dt,p){
    const [m]=t.along(p.pos,s.mine);s.mine=m
    const ahead=s.u-m,base=beat.speed??speeds.scooter
    const want=held(dt,p,(s.time-s.since<1.2?0:base)*(ahead>70?.62:ahead>35?.85:ahead<-140?1.3:ahead<-50?1.16:1))
    s.v=(s.v??0)+clamp(want-(s.v??0),-6*dt,4*dt)
    if(s.u<t.length){s.u=Math.min(t.length,s.u+s.v*dt);place(t);if(s.u>=t.length)s.beaten=beat}
    leg(t);s.progress=m/t.length;talk(m/t.length)
    s.instruction=text(beat.say)+' · '+(ahead>0?Math.round(ahead)+' m behind':'ahead by '+Math.round(-ahead)+' m')
    if(m>t.length-14&&far(p.pos,s.target)<16){if(beat.key)here[beat.key]=s.beaten!==beat;reach()}
  }
  // On foot. Whoever runs away gets tired, looks back and stops for breath.
  function chase(t,dt,p){
    const gap=far(p.pos,s.leader),top=beat.speed??5.4
    const run=s.time-s.since,puff=run>13&&run%9>Math.max(3,7.4-run/12)
    const want=run<1||gap>42?0:gap>30?top*.75:puff?top*.6:run<13?Math.max(top,Math.min(8.4,(p.speed??0)+.2)):top
    s.v=(s.v??0)+clamp(want-(s.v??0),-9*dt,7*dt)
    s.u=Math.min(t.length,s.u+s.v*dt);place(t);leg(t)
    talk(s.u/t.length);s.progress=s.u/t.length
    s.instruction=text(beat.say)+' · '+Math.round(gap)+' m'
    if(gap<2.4)reach()
  }
  return {start,update,next:answer,retry,quit,events,chapters,open,upcoming,picks,
    state:()=>s,get beat(){return beat},get active(){return active},get waiting(){return waiting},
    isDone:id=>!!done[id],get run(){return run},get finished(){return chapters.every(c=>done[c.id])},
    reset(){for(const k in done)delete done[k];for(const k in picks)delete picks[k];run=null;persist()}}
}
