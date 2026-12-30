// A restless player for the whole game (whole-game.mjs) and the rules that must hold at every
// moment. `plan(seed)` writes down what they are going to do; `play(plan)` does it with keys and
// the mouse and returns every broken rule. The same plan always plays the same way, so a fault
// replays from its plan, and shrink() takes out all that does not matter.
import * as game from './whole-game.mjs'
// After it, not with it: it puts its stand-ins in place first.
const {seeded}=await import('./street.mjs')
const {spec,typeOf}=await import('../src/vehicles.js')
const {BOUNDS}=await import('../src/vehicle-bounds.js')
const {streetObstacles}=await import('../src/streets.js')
const {areas}=await import('../src/atlas-places.js')
const {vulnerable}=await import('../src/fight.js')
const {margin}=await import('../src/survey.js')
const {hypot,sin,cos,atan2,abs,max,min,floor,PI,sign}=Math
const turnTo=(to,from)=>atan2(sin(to-from),cos(to-from)),dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]),toward=(a,b)=>atan2(b[0]-a[0],a[1]-b[1])
export const RATES=[15,30,60,120]

// ---- what they are going to do ----
const HABITS=[
  // name, how often, parameters
  ['walk',6,r=>({t:3+r()*7,turn:r()*2-1,pace:r()<.45?'Shift':r()<.2?'KeyZ':'',jump:r()<.5})],
  ['street',6,r=>({t:6+r()*12,pick:r(),pace:r()<.7?'Shift':'',jump:r()<.3})],
  ['climb',2,r=>({t:6,pick:r()})],
  ['tap',2,r=>({x:r(),y:.45+r()*.5})],
  ['parked',7,r=>({pick:r()})],
  ['hijack',7,r=>({pick:r()})],
  ['drive',9,r=>({t:8+r()*22,pick:r(),boost:r()<.6,back:r()<.15})],
  ['wild',4,r=>({t:4+r()*8,wave:.3+r()*2,boost:r()<.7,slide:r()<.4})],
  ['ram',7,r=>({at:['person','vehicle','wall','animal','pole'][floor(r()*5)],pick:r(),boost:r()<.7})],
  ['bail',5,r=>({speed:r()<.5})],
  ['squeeze',3,r=>({pick:r()})],
  ['off',3,()=>({})],
  ['fight',4,r=>({n:1+floor(r()*3),t:8+r()*14,style:r()})],
  ['suffer',1.4,r=>({t:20})],
  ['job',5,r=>({pick:r(),auto:r()<.75,t:4+r()*20,travel:r()<.8})],
  ['auto',3,r=>({t:5+r()*20})],
  ['drop',1.2,()=>({})],
  ['garage',1.5,r=>({item:floor(r()*6),again:r()<.4})],
  ['go',3,r=>({kind:['place','job','ride','home'][floor(r()*4)],pick:r()})],
  ['heli',2.2,r=>({pick:r(),far:60+r()*220,back:r()<.6,edge:r()<.4,high:r()<.3,drop:r()<.15,road:r()<.4})],
  ['plane',.9,r=>({t:8+r()*20,crash:r()<.5})],
  ['bridge',1.5,r=>({pick:r(),jump:r()<.5})],
  ['bank',1.5,r=>({pick:r()})],
  ['reload',2,()=>({})],
  ['pause',2,r=>({ms:r()<.6?2000:200+r()*900})],
  ['fps',2.5,r=>({fps:[15,15,30,30,60,120][floor(r()*6)]})],
  ['sky',2,r=>({hour:r()*24,weather:floor(r()*6),clock:floor(r()*3)})],
  ['fiddle',4,r=>({keys:Array.from({length:1+floor(r()*4)},()=>['KeyC','KeyM','KeyM','KeyH','KeyG','KeyP','KeyO','Escape','KeyV','KeyT','KeyF','KeyE','Space','KeyQ','KeyJ','KeyY'][floor(r()*16)])})],
  ['restart',.4,()=>({})],
  ['wait',1.5,r=>({t:2+r()*8})]
]
export function plan(seed,count=16){
  const r=seeded(seed*7919+11);for(let i=0;i<9;i++)r()
  const all=HABITS.reduce((a,h)=>a+h[1],0)
  const P={seed,where:+r().toFixed(4),far:r()<.5,fps:[15,30,60,15,30,120][seed%6],hour:+(r()*24).toFixed(2),weather:floor(r()*6),money:r()<.4?floor(r()*2500):0,view:r()<.75?0:floor(r()*4)},steps=[]
  while(steps.length<count){
    let k=r()*all,h=HABITS[0];for(const x of HABITS){h=x;if((k-=x[1])<0)break}
    const own=seeded(floor(r()*1e9));own();own()
    const more=h[2](own);for(const key in more)if(typeof more[key]==='number')more[key]=+more[key].toFixed(3)
    steps.push({do:h[0],...more})
  }
  return {...P,steps}
}
// Walk a local street first, then act on a particular impulse. The rest of the day is unscripted.
// All district positions come from the map. Store the chosen road node in the trace as well.
export function districtPlan(seed){
  const P=plan(seed,13),district=areas[seed%areas.length],r=seeded(65437*seed+177)
  let best=Infinity,at
  for(const node of game.map.nodes){
    const d=(node[0]-district.at[0])**2+(node[1]-district.at[1])**2
    if(d<best&&margin(game.map,...node)>40){best=d;at=node}
  }
  const pick=+r().toFixed(3)%1,fps=seed%5===1?30:15
  const job=(id,t=1,auto=false)=>({do:'job',id,auto,t,travel:true})
  const drive={do:'drive',pick,t:16,boost:true},fast={do:'bail',speed:true},reload={do:'reload'}
  const ram=at=>({do:'ram',at,pick,boost:true}),pause={do:'pause',ms:2000}
  const day=[
    [job('thieves'),{do:'suffer',t:36,defenceless:true},reload],
    [job('tihar'),drive,ram('person'),ram('vehicle'),fast,{do:'drop'}],
    [{do:'garage',item:7,again:true},drive,ram('animal'),ram('wall'),{do:'squeeze',pick}],
    [job('night'),{do:'off'},{do:'swap',pick},{do:'wait',t:17},{do:'drop'}],
    [{do:'heli',pick,far:145,back:true,high:false,edge:true},reload],
    [{do:'bridge',pick,jump:true},{do:'bank',pick,exit:true}],
    [job('firstWalk',24,true),{do:'garage',item:0,again:true},reload],
    [{do:'plane',t:13,crash:seed%3===0},reload],
    [{do:'fight',n:3,t:22,style:pick,group:true},{do:'suffer',t:25}],
    [{do:'hijack',pick},drive,ram('pole'),ram('wall'),fast],
    [job('bus',4,true),{do:'drop'},drive,ram('vehicle'),{do:'wait',t:115}],
    [{do:'parked',pick},drive,ram('person'),ram('animal'),{do:'squeeze',pick}],
    [job('tihar',4,true),pause,reload,{do:'garage',item:5,again:true},fast],
    [{do:'heli',pick,far:90,back:true,road:true},{do:'off'}]
  ][(seed+Math.floor(seed/areas.length)*5)%14]
  const start=[...at,+(r()*2*PI).toFixed(3)]
  const local=[{do:'street',t:7,pick,pace:'Shift',jump:true},{do:'fps',fps:seed%2?60:120},
    {do:'walk',t:2,turn:pick-.5,pace:'',jump:true},pause,{do:'fps',fps}]
  // Short spells at high refresh rates leave time to visit more streets.
  const rest=P.steps.map(a=>a.do==='fps'?{...a,fps:a.fps>30?30:a.fps}:a)
  return {...P,start,district:district.name,money:1050+P.money,fps,steps:[...local,...day,...rest]}
}


// ---- playing it ----
const box=(kind,x,z,h,pad=0)=>{const b=BOUNDS[kind]??{l:1,w:.35,offset:0},s=sin(h),c=-cos(h);return {x:x+s*b.offset,z:z+c*b.offset,fx:s,fz:c,l:b.l+pad,w:b.w+pad}}
const carBox=c=>({x:c.x,z:c.z,fx:c.fx,fz:c.fz,l:c.l,w:c.w})
// How deep two boxes are in each other, negative when apart.
function depth(a,b){
  const dx=b.x-a.x,dz=b.z-a.z;if(dx*dx+dz*dz>(a.l+a.w+b.l+b.w)**2)return -9
  let d=9
  for(const [u,v] of [[a.fx,a.fz],[-a.fz,a.fx],[b.fx,b.fz],[-b.fz,b.fx]]){
    const reach=(m)=>m.l*abs(m.fx*u+m.fz*v)+m.w*abs(-m.fz*u+m.fx*v)
    d=min(d,reach(a)+reach(b)-abs(dx*u+dz*v))
  }
  return d
}
// How deep a point is inside a box.
const within=(b,x,z)=>{const u=x-b.x,v=z-b.z;return min(b.l-abs(u*b.fx+v*b.fz),b.w-abs(-u*b.fz+v*b.fx))}

export const totals={pictures:0,seconds:0,sessions:0,habits:{},events:{},max:{},rates:{},districts:{},places:new Set()}
const count=(k,n=1)=>totals.events[k]=(totals.events[k]??0)+n
export async function play(P,{until=null,trace=null}={}){
  if(!Number.isSafeInteger(P.seed)||!RATES.includes(P.fps)||!Array.isArray(P.steps))throw Error('Bad play plan')
  let frame=0
  const finished=()=>frame>=P.frames||until&&faults.some(f=>f.rule===until)
  let g=null,world,step=-1,fps=P.fps,rule,now=0
  const faults=[],lastly=new Map()
  const say=(name,text,more={})=>{
    if(now<(lastly.get(name)??-99)+12)return
    lastly.set(name,now)
    const s=g.session.state()
    faults.push({rule:name,text,step,frame,habit:P.steps[step]?.do,at:+now.toFixed(2),pos:s.pos.map(v=>+v.toFixed(2)),y:+s.y.toFixed(2),ride:s.ride?.kind??null,fps,...more})
  }
  const start=P.start??where(P)
  async function open(keep,reason){
    const at=reason?null:start
    down.clear()
    if(!keep){
      g=await game.boot({seed:P.seed,start:at,keep:false,before(root){
        if(P.money)root.local.setItem('galli-run-1',JSON.stringify({money:P.money}))
        if(P.view)root.local.setItem('galli-view',P.view)
      }})
    }else g=await game.boot({seed:P.steps[step].seed??P.seed*31+step*7+1,keep:true})
    world=g.world
    rule=rules(g,say,()=>now)
  }
  const down=new Set(),el=()=>document.activeElement
  const key=(type,code)=>game.root.send(el(),type,{code,key:code==='ShiftLeft'?'Shift':code==='Escape'?'Escape':code.replace(/^Key/,'').toLowerCase(),repeat:false})
  const hold=(...codes)=>{
    const want=new Set(codes.filter(Boolean).map(c=>c==='Shift'?'ShiftLeft':c))
    for(const c of [...down])if(!want.has(c)){down.delete(c);key('keyup',c)}
    for(const c of want)if(!down.has(c)){down.add(c);key('keydown',c)}
  }
  const tap=code=>{key('keydown',code);key('keyup',code)}
  // The mouse brings the view round, as fast as a hand would.
  let grabbed=-9
  const look=(h,most=.5)=>{
    // Whoever cannot turn the view clicks into the street: after a reload, a menu, a finger.
    if(document.pointerLockElement?.id!=='overlay'&&!document.querySelector('dialog[open]')&&!g.topView&&now>grabbed+1){grabbed=now;click()}
    const d=max(-most,min(most,turnTo(h,world.yaw)))
    if(abs(d)>.004)game.root.send(document,'mousemove',{movementX:d/.0023,movementY:0,buttons:0,clientX:640,clientY:360})
  }
  const S=()=>g.session.state()
  const live=()=>!g.fight.down&&!g.fight.incapacitated()
  // Everything a habit does is one of these: it yields once per picture.
  function* wait(t){for(let e=now+t;now<e;)yield}
  function* face(h){for(let n=0;n<40&&abs(turnTo(h,world.yaw))>.05;n++){look(h);yield}}
  // Walk to a point. Says whether one got there.
  function* walkTo(p,near=1,t=9,pace='Shift',jump=false){
    let best=dist(S().pos,p),since=now
    for(const end=now+t;now<end&&live()&&!S().ride;){
      const s=S(),d=dist(s.pos,p);if(d<near){hold();return true}
      if(d<best-.2){best=d;since=now}
      // Round the corner, as anybody does whose way is blocked.
      const side=now-since>1.2?(floor((now-since)/1.2)%2?1:-1)*(.8+.5*floor((now-since)/2.4)):0
      if(now-since>7)break
      look(toward(s.pos,p)+side);hold('KeyW',pace)
      if(jump&&floor(now*2)%3===0||side&&floor(now*3)%5===0)tap('Space')
      yield
    }
    hold();return dist(S().pos,p)<near
  }
  const nodes=()=>g.data.nodes
  const link=(from,h,pick,riding)=>{
    let best=null,score=-9
    let i=0;for(const [n,e] of g.graph.edges[from]){
      if(margin(g.data,...nodes()[n])<45)continue
      const a=cos(turnTo(toward(nodes()[from],nodes()[n]),h))+((pick*97+i++*37+from%13)%1+((pick*1000+from+i)%7)/7)*.9+(riding&&e.width<3?-.8:0)
      if(a>score){score=a;best=n}
    }
    return best
  }
  // Follow the streets, on foot or at the wheel.
  function* follow(t,a,riding){
    let s=S(),node=g.session.nearest(s.pos,60)??g.graph.edges.findIndex((e,i)=>dist(nodes()[i],s.pos)<200)
    if(node==null||node<0)return
    let from=node,since=now,best=1e9,h=s.heading
    if(dist(nodes()[node],s.pos)<6||cos(toward(s.pos,nodes()[node])-h)<0){const n=link(node,h,a.pick,riding);if(n!=null)node=n}
    for(const end=now+t;now<end&&live()&&!!S().ride===riding;){
      s=S();const p=nodes()[node],d=dist(s.pos,p)
      if(d<(riding?5+abs(s.speed)*.35:2.5)){const n=link(node,toward(nodes()[from]??s.pos,p),a.pick+now*.01,riding);from=node;if(n==null)return;node=n;best=1e9;since=now}
      else if(d<best-.5){best=d;since=now}
      if(now-since>(riding?7:6)){const n=link(node,h+PI,a.pick,riding);if(n!=null)node=n;best=1e9;since=now}
      h=toward(s.pos,nodes()[node])
      if(riding)steer(h,a.boost?'ShiftLeft':'',now-since>2.5&&floor((now-since)*.7)%2===1)
      else{look(h);hold('KeyW',a.pace);if(a.jump&&floor(now)%4===0)tap('Space')}
      yield
    }
    hold()
  }
  function steer(h,boost,back,slide){
    const r=S().ride,d=turnTo(h,S().heading)
    if(r.type==='air')return
    const fast=abs(r.v)>7&&abs(d)>.7
    const turn=back?-d:d
    hold(back||fast?'KeyS':'KeyW',turn>.06?'KeyD':turn<-.06?'KeyA':'',fast||back?'':boost,slide?'Space':'')
  }
  function* getOff(patience=5){
    hold();const r=S().ride;if(!r)return true
    const end=now+patience+(r.type==='air'?40:4)
    let tries=0
    while(S().ride&&now<end&&live()){
      const s=S()
      if(s.ride.type==='air'){
        if(s.ride.ditched){yield;continue}
        if(s.ride.kind==='heli'||s.ride.landed)hold('ShiftLeft',s.ride.v>1?'KeyS':'');else{hold('ShiftLeft','KeyS')}
        if(s.ride.landed&&abs(s.ride.v)<1&&floor(now*2)!==floor((now-1/fps)*2)){hold();tap('KeyE');tries++}
        yield;continue
      }
      if(abs(s.speed)>1.5)hold(s.ride.v>0?'KeyS':'KeyW')
      else{hold();if(floor(now*2)!==floor((now-1/fps)*2)){tap('KeyE');tries++}}
      yield
    }
    hold()
    if(S().ride&&live()&&S().ride.type!=='air')say('cannot-get-off','stands still and E does not open the door, '+tries+' tries',{kind:S().ride?.kind})
    return !S().ride
  }
  const carsNear=(far=60)=>{const p=S().pos;return world.cars().filter(c=>dist([c.x,c.z],p)<far).sort((a,b)=>dist([a.x,a.z],p)-dist([b.x,b.z],p))}
  function* board(find,t=14){
    for(const end=now+t;now<end&&live()&&!S().ride;){
      const at=find();if(!at)return false
      const s=S()
      if(!g.takeover.active&&!document.getElementById('ride').hidden&&dist(s.pos,at)<5.5){hold();tap('KeyE');yield;continue}
      if(g.takeover.active){hold();yield;continue}
      look(toward(s.pos,at));hold(dist(s.pos,at)>1?'KeyW':'','Shift');yield
    }
    hold();for(const e=now+3;now<e&&g.takeover.active;)yield
    return !!S().ride
  }
  const goThere=p=>{if(globalThis.galliGuide&&!g.travelling){document.getElementById('mapBtn').click();globalThis.galliGuide.go(p);count('travel')}}
  function* arrive(){for(const e=now+4;now<e&&g.travelling;)yield;yield* wait(.3)}
  const H={
    *walk(a){const h=world.yaw+a.turn*PI;yield* getOff();for(const e=now+a.t;now<e&&live();){look(h,.25);hold('KeyW',a.pace);if(a.jump&&floor(now*1.3)!==floor((now-1/fps)*1.3))tap('Space');yield}hold()},
    *street(a){yield* getOff();yield* follow(a.t,a,false)},
    // Up on what stands about: stalls, carts, plinths, parked cars.
    *climb(a){yield* getOff();const p=S().pos,o=world.obstacles(...p).concat(...[0,1,2,3].map(i=>world.obstacles(p[0]+4*sin(i*1.57),p[1]+4*cos(i*1.57))));if(o.length)yield* walkTo(o[floor(a.pick*o.length)],.3,a.t,'Shift',true)},
    *tap(a){if(S().ride)return;const x=a.x*1280,y=a.y*720;game.root.send(document.getElementById('overlay'),'pointerdown',{pointerId:9,pointerType:'touch',clientX:640+x*.3,clientY:y*.55,button:0,buttons:1});game.root.send(document.getElementById('overlay'),'pointerup',{pointerId:9,pointerType:'touch',clientX:640+x*.3,clientY:y*.55,button:0,buttons:0});yield* wait(5)},
    *parked(a){
      yield* getOff()
      const p=S().pos,cars=carsNear(45).filter(c=>c.parked).map(c=>[c.x,c.z]),bikes=(world.furnish.parkedAt?.(p)??[])
      const all=cars.concat(bikes);let at=all[floor(a.pick*min(4,all.length))]
      if(!at){const seen=new Set();for(let i=0;i<60&&!at;i++){const q=[p[0]+(i%8-4)*4,p[1]+(floor(i/8)-4)*4],b=world.bike(...q);if(b)at=[b.x,b.z]}}
      if(at&&(yield* board(()=>at)))count('got into a parked one')
    },
    *hijack(a){
      yield* getOff();for(const e=now+6;now<e&&!carsNear(35).some(c=>!c.parked);)yield
      const list=carsNear(35).filter(c=>!c.parked),id=list[floor(a.pick*min(5,list.length))]?.id
      if(id!=null&&(yield* board(()=>{const c=world.cars().find(c=>c.id===id);return c&&[c.x+c.fz*(c.w+.5),c.z-c.fx*(c.w+.5)]},16)))count('took one from the traffic')
    },
    *drive(a){if(!S().ride)yield* H.hijack({pick:a.pick});if(!S().ride)yield* H.parked({pick:a.pick});if(S().ride&&S().ride.type!=='air')yield* follow(a.t,a,true)},
    *wild(a){if(!S().ride||S().ride.type==='air')return;const h=S().heading;for(const e=now+a.t;now<e&&live()&&S().ride;){steer(h+sin(now*a.wave)*1.4,a.boost?'ShiftLeft':'',false,a.slide&&floor(now)%3===0);yield}hold()},
    *ram(a){
      if(S().ride?.type==='air')return
      const p=S().pos,pickOf=l=>l.sort((x,y)=>dist(x,p)-dist(y,p))[floor(a.pick*min(3,l.length))]
      const target=a.at==='person'?pickOf(world.list.filter(w=>w.live&&!w.dead&&w.at).map(w=>w.at)):a.at==='vehicle'?pickOf(world.cars().map(c=>[c.x,c.z])):a.at==='animal'?pickOf(world.animals.actors.map(b=>[b.x,b.z])):a.at==='pole'?pickOf(streetObstacles(...p,[]).map(o=>[o[0],o[1]])):[p[0]+30*sin(a.pick*6.28),p[1]+30*cos(a.pick*6.28)]
      if(!target||dist(target,p)>70)return
      const on=!!S().ride
      for(const e=now+6;now<e&&live()&&!!S().ride===on;){
        if(on)steer(toward(S().pos,target),a.boost?'ShiftLeft':'');else{look(toward(S().pos,target));hold('KeyW','Shift')}
        if(dist(S().pos,target)<1&&now>e-4)break
        yield
      }
      hold();yield* wait(.4)
    },
    // Out of the door at speed; the game says no until it is slow enough.
    *bail(a){const r=S().ride;if(!r||r.type==='air')return;if(a.speed){for(const e=now+3;now<e&&live()&&S().ride&&S().speed<9;){steer(S().heading,'ShiftLeft');yield}}
      for(const e=now+6;now<e&&live()&&S().ride;){hold(now>e-5?'KeyS':'KeyW');if(floor(now*4)!==floor((now-1/fps)*4))tap('KeyE');if(abs(S().speed)<.5){hold();tap('KeyE')}yield}
      hold();if(!S().ride)count('jumped out')},
    // Hard against a wall, then out.
    *squeeze(a){
      const r=S().ride;if(!r||r.type==='air')return
      const p=S().pos;let h=null,b=1e9;for(let i=0;i<24;i++){const t=i*PI/12;for(let d=1;d<18;d++)if(g.index.inside(p[0]+d*sin(t),p[1]-d*cos(t),.1)){const c=d+abs(turnTo(t,S().heading))*2+a.pick*(i%3);if(c<b){b=c;h=t}break}}
      if(h==null)return
      for(const e=now+7;now<e&&live()&&S().ride;){steer(h+(now>e-3?1.2*(a.pick<.5?-1:1):0),'');yield}
      if(yield* getOff())count('got out against a wall')
    },
    *off(){yield* getOff()},
    *fight(a){
      yield* getOff();let hits=0
      for(const e=now+a.t;now<e&&live();){
        const p=S().pos,l=world.list.filter(w=>w.live&&!w.dead&&w.at&&(w.fight||(w.gender==='male'||w.fight)&&!w.child)&&dist(w.at,p)<30).sort((x,y)=>(y.fight?9:0)-(x.fight?9:0)+dist(x.at,p)-dist(y.at,p))
        const w=l[a.n>1&&hits%(a.n*9)>8?min(l.length-1,1):0];if(!w){yield;yield* follow(3,{pick:a.style,pace:'Shift'},false);continue}
        const d=dist(w.at,p);look(toward(p,w.at))
        if(d>1.25)hold('KeyW','Shift');else{hold(a.style<.3&&floor(now)%3===0?'KeyL':'');if(floor(now*3.3)!==floor((now-1/fps)*3.3)){tap(['KeyJ','KeyJ','KeyJ','KeyK','KeyQ'][hits++%(a.style>.6?5:4)]);count('blow')}}
        yield
      }
      hold()
    },
    // Provoke and take it, until the hospital.
    *suffer(a){
      if(!a.defenceless)yield* H.fight({n:2,t:7,style:.9})
      const alive=()=>!g.fight.down
      for(const e=now+a.t;now<e&&alive();){if(!a.defenceless&&!world.list.some(w=>w.fight)){yield;yield* H.fight({n:3,t:2,style:.9})}yield}
      for(const e=now+9;now<e&&g.fight.down;)yield
    },
    *job(a){
      if(g.jobs.state()){yield* H.auto(a);return}
      const l=g.jobs.list().filter(m=>m.unlocked),m=a.id?l.find(m=>m.id===a.id):l[floor(a.pick*l.length)]
      if(!m){if(a.id)say('job-start','unavailable job '+a.id);return}
      yield* getOff();if(S().ride)return
      if(a.travel){goThere({at:m.at.slice(0,2),name:m.title,stop:m.at.slice(0,2)});yield* arrive()}
      for(const e=now+1.2;now<e&&g.jobs.offer?.id!==m.id;)yield
      if(g.jobs.offer?.id===m.id){tap('KeyF');yield}
      if(!g.jobs.state())g.jobs.begin(m.id)
      if(g.jobs.state())count('job started')
      else if(a.id)say('job-start','could not begin '+m.id)
      yield* H.auto(a)
    },
    *auto(a){
      const m=g.jobs.state();if(!m)return
      if(a.auto!==false&&!m.auto)tap('KeyT')
      const was=g.jobs.money
      for(const e=now+a.t*2;now<e&&g.jobs.state()&&live();)yield
      if(!g.jobs.state()&&g.jobs.money>was)count('job done')
    },
    *drop(){if(g.jobs.state()){document.getElementById('dropJob').click();if(!g.jobs.state())count('job dropped')}yield* wait(.5)},
    *swap(a){
      const m=g.jobs.state()
      if(!m||S().ride)return
      const other=carsNear(32).filter(c=>c.kind!==m.vehicle).sort((a,b)=>Number(b.parked)-Number(a.parked))
      const c=other[floor(a.pick*min(2,other.length))]
      if(c)yield* board(()=>{const o=world.cars().find(o=>o.id===c.id);return o&&[o.x,o.z]},12)
    },
    *garage(a){
      if(!live())return
      tap('Escape');yield;const open=document.getElementById('jobsOpen')
      if(!open||!document.getElementById('guide').open){document.getElementById('guide').close();return}
      open.click();yield
      for(let i=0;i<(a.again?2:1);i++){const b=document.querySelectorAll('#jobBook .goods button')[a.item]??document.querySelectorAll('#jobBook [data-item]')[a.item];const had=g.jobs.money;b?.click();if(g.jobs.money<had)count('bought');yield}
      for(const d of ['jobBook','guide'])document.getElementById(d).close?.()
      yield* wait(.3)
    },
    *go(a){
      if(!live())return
      yield* getOff();if(S().ride)return
      const G=globalThis.galliGuide;if(!G)return
      const l=a.kind==='ride'?G.rides:a.kind==='job'?g.jobs.list().filter(m=>m.unlocked).map(m=>({at:m.at.slice(0,2),name:m.title})):a.kind==='place'?globalThis.galliMap.pictured:[{at:start.slice(0,2),name:'home'}]
      const p=l[floor(a.pick*l.length)];if(p){goThere(p);yield* arrive()}
    },
    *heli(a){
      if(!live()||g.jobs.state())return
      yield* getOff();if(S().ride)return
      const G=globalThis.galliGuide;if(!G)return
      const l=G.rides.filter(r=>/Heli/.test(r.name)),p=l[floor(a.pick*l.length)];if(!p)return
      goThere(p);yield* arrive();if(!(yield* board(()=>p.at)))return
      count('helicopter')
      // Somewhere within reach stands a house with room on top.
      const from=S().pos.slice();let goal=null
      // Or a street, where it stands in everybody's way.
      if(a.road)for(let i=0;i<400&&!goal;i++){const n=nodes()[floor((a.pick*7919+i*.6180339)%1*nodes().length)],near=nodes().filter((q,k)=>k%7===i%7&&dist(q,from)>30&&dist(q,from)<a.far+60)[floor(a.pick*20)];if(near)goal=[near[0],near[1],0];if(n&&i>8)break}
      for(let i=0;i<90&&!goal;i++){const t=a.pick*50+i*2.4,d=a.far*(.4+i/90),q=[from[0]+d*sin(t),from[1]+d*cos(t)],y=g.index.roof(...q);if(y&&y<30&&margin(g.data,...q)>50&&[0,1,2,3].every(k=>abs((g.index.roof(q[0]+2*sin(k*1.57),q[1]+2*cos(k*1.57))??-9)-y)<.3))goal=[...q,y]}
      goal??=[from[0]+a.far*sin(a.pick*6),from[1]+a.far*cos(a.pick*6),0]
      const h=a.high?70:goal[2]+22
      for(const e=now+75;now<e&&live()&&S().ride&&!S().ride.ditched;){
        const s=S(),d=dist(s.pos,goal),t=turnTo(toward(s.pos,goal),s.heading)
        const over=d<1.6,climb=over?-1:s.y<h-1?1:s.y>h+4?-1:0
        hold(climb>0?'Space':climb<0?'ShiftLeft':'',t>.08&&!over?'KeyD':t<-.08&&!over?'KeyA':'',abs(t)<.6&&!over&&(s.ride.v<max(2,d*.45))?'KeyW':s.ride.v>max(.5,d*.6)?'KeyS':'')
        if(over&&s.ride.landed&&abs(s.ride.v)<.6)break
        if(a.drop&&d<12&&s.y>8){hold('KeyW');for(const q=now+2;now<q;)yield}
        yield
      }
      hold();if(!S().ride||!live())return
      if(yield* getOff(6)){
        const roof=S().onRoof;count(roof?'landed on a roof':a.road&&dist(S().pos,goal)<9?'landed on a street':'landed on the ground')
        if(a.road&&!roof)yield* wait(9)
        const at=S().pos.slice()
        yield* H.walk({t:1.6,turn:a.pick*2-1,pace:'',jump:true})
        if(a.edge){yield* H.walk({t:7,turn:a.pick*2-1,pace:'Shift',jump:true});count('walked at the edge of a roof')}
        if(a.back&&live()){
          const again=G.rides.find(r=>dist(r.at,at)<8)
          if(roof&&again&&!S().onRoof){goThere(again);yield* arrive()}
          if(again&&(yield* board(()=>again.at,12))){count('came back to the helicopter');for(const e=now+3;now<e&&S().ride;){hold('Space');yield}hold()}
        }
      }
    },
    *plane(a){
      if(!live()||g.jobs.state())return
      yield* getOff();if(S().ride)return
      const p=globalThis.galliGuide?.rides.find(r=>/Plane/.test(r.name));if(!p)return
      goThere(p);yield* arrive();if(!(yield* board(()=>p.at)))return
      count('plane')
      for(const e=now+14+a.t;now<e&&live()&&S().ride&&!S().ride.ditched;){hold('KeyW',S().y<60?'Space':a.crash?'ShiftLeft':'',now>e-a.t?'KeyA':'');yield}
      hold();yield* getOff(8)
    },
    *bridge(a){
      if(!live())return;const l=wet(g);if(!l.bridges.length)return
      yield* getOff();if(S().ride)return
      const p=l.bridges[floor(a.pick*l.bridges.length)];goThere({at:p,stop:p,name:'bridge'});yield* arrive()
      yield* H.hijack({pick:a.pick});if(S().ride)yield* follow(4,{pick:a.pick,boost:true},true)
      if(S().ride)yield* H.bail({speed:true});else yield* H.walk({t:4,turn:a.pick*2-1,pace:'Shift',jump:a.jump})
      count('bridge')
    },
    *bank(a){
      if(!live())return;const l=wet(g);if(!l.banks.length)return
      yield* getOff();if(S().ride)return
      const p=l.banks[floor(a.pick*l.banks.length)];goThere({at:p,name:'bank'});yield* arrive()
      if(a.exit){yield* H.garage({item:5,again:true});if(S().ride){yield* getOff();if(!S().ride&&dist(S().pos,p)<12)count('got out at a river bank')}}
      yield* walkTo(p,1.5,8);if(dist(S().pos,p)<12)count('river bank')
    },
    *reload(){yield {reload:true}},
    *pause(a){yield {ms:a.ms}},
    *fps(a){fps=a.fps;yield},
    *sky(a){document.querySelectorAll('[data-weather]')[a.weather]?.click();const d=document.getElementById('skyDial');d.value=floor(a.hour*60);game.root.send(d,'input');document.querySelectorAll('[data-clock]')[a.clock]?.click();yield},
    *fiddle(a){for(const k of a.keys){tap(k);yield* wait(.25)}yield* wait(.2)
      // Whatever is open now is closed again the way a player would.
      for(let i=0;i<6&&(document.querySelector('dialog[open]')||g.topView);i++){if(document.getElementById('photo').open)document.getElementById('exitPhoto').click();else if(document.querySelector('dialog[open]'))for(const d of document.querySelectorAll('dialog[open]'))d.close();else tap('KeyM');yield* wait(.1)}
      if(document.querySelector('dialog[open]')||g.topView)say('menu-stays','a menu or the map cannot be closed')},
    *restart(){tap('KeyR');yield* wait(.5)},
    *wait(a){hold();yield* wait(a.t)}
  }
  await open(false)
  click()
  yielded(H.sky({hour:P.hour,weather:P.weather,clock:P.seed%2?1:0}))
  // A click takes hold of the view: at the start, and after a finger.
  function click(){const e=document.getElementById('overlay'),at={pointerId:1,pointerType:'mouse',button:0,clientX:640,clientY:360};game.root.send(e,'pointerdown',{...at,buttons:1});game.root.send(e,'pointerup',{...at,buttons:0})}
  function yielded(it){while(!it.next().done);}
  async function picture(ms){
    const n=g.errors.length
    frame++
    const rate=Math.round(1000/ms)
    totals.rates[rate]=(totals.rates[rate]??0)+1
    if(ms===2000)count('two-second pause')
    try{await game.root.pass(ms)}catch(error){g.errors.push(error)}
    now+=min(ms/1000,.18);totals.pictures++;totals.seconds+=min(ms/1000,.18)
    if(g.errors.length>n){const e=g.errors.at(-1);say('exception '+String(e.message).slice(0,60),(e.stack??String(e)).split('\n').slice(0,6).join(' | '))}
    rule.look(min(ms/1000,.18),down)
    trace?.(g,now,step)
    if(process.env.TRACE&&process.env.TRACE.split(',').includes(String(step))&&floor(now*2)!==floor((now-min(ms/1000,.18))*2)){const s=S(),r=s.ride;console.log('  ',now.toFixed(1),r?.kind??(s.onRoof?'roof':'foot'),s.pos.map(v=>v.toFixed(2)).join(),'y',s.y.toFixed(2),'h',s.heading.toFixed(2),'v',s.speed.toFixed(1),[...down].join('+'),g.takeover.active?'boarding':'',g.fight.down?'down':'',g.jobs.state()?.id??'',r?.type==='air'?'agl '+r.agl?.toFixed(1)+(r.landed?' landed':''):'',document.getElementById('ride').hidden?'':'['+document.getElementById('ride').textContent+']',document.getElementById('toast').hidden?'':'"'+document.getElementById('toast').textContent+'"')}
  }
  // No way out? Then really none: every direction, with jumps.
  function* escape(why){
    if(why==='wheel'){
      const kind=S().ride?.kind,p=S().pos.slice()
      for(let i=0;i<8&&S().ride&&live()&&dist(S().pos,p)<1.8;i++)for(const e=now+1.6;now<e&&S().ride;){hold(i%2?'KeyW':'KeyS',i%4<2?'KeyA':'KeyD');yield}
      hold()
      if(!S().ride||dist(S().pos,p)>=1.8)return
      count('vehicle wedged '+kind)
      yield* getOff();if(live()&&!S().ride)count('left a wedged vehicle')
      return
    }
    const p=S().pos.slice();hold();yield* wait(1.5)
    for(let i=0;i<16&&live()&&!S().ride;i++){for(const e=now+1.1;now<e;){look(i*2.45+world.yaw*0);hold('KeyW',i%2?'Shift':'');if(i>7&&floor(now*3)!==floor((now-1/fps)*3))tap('Space');yield}if(dist(S().pos,p)>1.6){hold();return}}
    hold();if(live()&&!S().ride&&dist(S().pos,p)<=1.6)say('stuck','on foot and no direction leads out, with or without a jump ('+why+')')
  }
  async function run(it){
    let ran=0
    for(;;){
      const {value,done}=it.next();if(done)return
      if(value?.reload){const was=rule.saved();await open(true,'reload');count('reload');await settle();rule.compare(was);continue}
      await picture(value?.ms??1000/fps)
      if(finished())return
      if(++ran>fps*360){say('habit-timeout','one habit ran for over six minutes');return}
      if(!escaping&&rule.stuck){escaping=true;await run(escape(rule.stuck));escaping=false;rule.stuck=null}
    }
  }
  let escaping=false
  async function settle(){for(let i=0;i<100&&!finished();i++)await picture(1000/60)}
  await settle()
  totals.sessions++
  if(P.district){
    const d=dist(S().pos,areas.find(a=>a.name===P.district).at)
    if(d>250)say('district',P.district+' is '+Math.round(d)+' m away')
    else totals.districts[P.district]=(totals.districts[P.district]??0)+1
  }
  if(process.env.LOUD)console.log(JSON.stringify({...P,steps:P.steps.length}))
  for(step=0;step<P.steps.length;step++){
    const a=P.steps[step];totals.habits[a.do]=(totals.habits[a.do]??0)+1
    if(finished())break
    if(!live()){for(const e=now+12;now<e&&!live();)await picture(1000/fps);if(!live()){say('never-wakes','still down after 12 seconds')}}
    const began=performance_(),then=now
    totals.places.add(S().pos.map(v=>floor(v/500)).join())
    await run(H[a.do](a))
    if(process.env.LOUD)console.log(step,JSON.stringify(a),(now-then).toFixed(1)+' s of play,',(performance_()-began).toFixed(0)+' ms,',S().ride?.kind??'on foot',S().pos.map(v=>v.toFixed(0)).join())
  }
  hold();rule.end()
  return faults
}
let water=null
// Where streets cross the water, and where one can stand beside it.
function wet(g){
  if(water)return water
  water={bridges:[],banks:[]}
  const n=g.data.nodes
  for(let i=0;i<g.graph.edges.length;i+=3){const [a,b]=n[i];for(let k=0;k<8;k++){const q=[a+11*sin(k*.785),b+11*cos(k*.785)];if(g.index.wet(...q)){(g.index.wet(a+4*sin(k*.785),b+4*cos(k*.785))?water.bridges:water.banks).push([a,b]);break}}}
  return water
}
function where(P){
  const n=game.map.nodes,r=seeded(floor(P.where*1e6)+3);r()
  for(let i=0;i<400;i++){
    const p=n[floor(r()*n.length)]
    if(margin(game.map,...p)<120)continue
    // Half of them start in the old town and the inner districts, where most is going on.
    if(!P.far&&hypot(p[0],p[1])>1900)continue
    return [p[0],p[1],+(r()*6.28).toFixed(2)]
  }
}

// ---- what must hold ----
export const LIMITS={timers:60,cars:170,parked:60,aircraft:14,nodes:2600,foes:3}
function rules(g,say,now){
  const {session,world,index,jobs,fight}=g,since=new Map()
  // True for a rule that has been broken without a break for `t` seconds.
  let held=null,push=0,dt=0,tick=0,calm=0,last=null,wants=0,spot=null,people=new Map(),cars=new Map(),stepSince=null,offRide=0,money=jobs.money,heard={...Object.fromEntries(g.audio.heard)},flags=0,owned=0,jam=new Map(),frozen=new Map(),pocket=0,air=0,aside=new Map(),rode=-9,span=0,lastCheck=0
  const lasting=(name,bad,t)=>{const v=bad?(since.get(name)??0)+dt:0;since.set(name,v);return v>=t&&bad}
  const read=()=>JSON.parse(localStorage.getItem('galli-run-1')??'{}')
  flags=(read().flags??[]).filter(Boolean).length;owned=jobs.list&&read().wardrobe?.owned?.length||0
  const cam=world.camera.position
  // In the picture, near enough to notice, and no house in between.
  const seen=(x,z,far)=>{
    if(world.mode===2||!world.inView([x,z],.9,.2))return false
    const dx=x-cam.x,dz=z-cam.z,d=hypot(dx,dz);if(d>far)return false
    for(let i=1,n=Math.ceil(d/.7);i<n;i++)if(index.inside(cam.x+dx*i/n,cam.z+dz*i/n,.02))return false
    return true
  }
  let fleet=new Set()
  const self={stuck:null,
    look(step,down){
      dt=step;tick++;calm+=dt
      const s=session.state(),{pos:p,ride}=s,m=jobs.state(),f=fight.inspect(),dead=!!fight.down,busy=!!g.takeover.active||dead||fight.incapacitated()
      const numbers=[...p,s.y,s.speed,s.heading,f.hp,world.yaw,...(ride?[ride.v,ride.y??0,ride.lean??0,ride.pitch??0,ride.roll??0]:[]),...(m?.target??[])]
      if(!numbers.every(Number.isFinite))say('not-a-number',JSON.stringify(numbers))
      if(!(f.hp>=0&&f.hp<=100)||dead!==(f.hp===0))say('health','hp '+f.hp+', down '+dead)
      if(last&&dist(last.pos,p)>(ride||last.ride?25:6)){calm=0;people.clear();cars.clear();fleet.clear();spot=null}
      if(last)count('metres',dist(last.pos,p)<20?dist(last.pos,p):0)
      const menu=g.topView||!!document.querySelector('dialog[open]')||g.travelling
      // --- where the player is ---
      const lane=index.nearest(...p)?.d
      if(ride?.type==='air'){if(lasting('air-in-house',index.hit(...p,s.y,.01)!=null,.05))say('inside-solid','aircraft inside a building at '+s.y.toFixed(1)+' m')}
      else if(!s.onRoof&&!s.airborne&&lasting('in-house',index.inside(...p,.01)&&!(lane<.45),.05))say('inside-solid',(ride?.kind??'on foot')+' inside a wall')
      const level=index.level(...p)
      if(!ride&&!s.onRoof&&!s.airborne&&!dead&&lasting('height',abs(s.y-level)>.35,.5))say('height','feet '+(s.y-level).toFixed(2)+' m off the ground')
      if(ride&&ride.type!=='air'&&lasting('wheels',s.y-level>.4,2.5))say('wheels-in-air',ride.kind+' '+(s.y-level).toFixed(2)+' m over the ground')
      if(s.y<min(0,level)-.35)say('under-ground','height '+s.y.toFixed(2))
      if(ride?.type==='air'&&ride.kind==='heli'&&ride.ditched>6)say('ditched','in the water and nobody comes')
      // --- through things ---
      const all=world.cars(),me=ride&&ride.type!=='air'?box(ride.kind,...p,s.heading):null
      if(calm>1.2&&!busy){
        let worst=-9,who=null
        for(const c of all){if(abs(c.x-p[0])>9||abs(c.z-p[1])>9)continue;const d=me?depth(me,carBox(c)):s.onRoof||s.airborne?-9:within(carBox(c),...p);if(d>worst){worst=d;who=c}}
        if(me?lasting('car-car',worst>.3,.4)||worst>1:lasting('foot-car',worst>.12,.6))say(me?'through-vehicle':'inside-vehicle',(ride?.kind??'on foot')+' '+worst.toFixed(2)+' m into '+who.kind+(who.parked?' (parked)':'')+', speed '+s.speed.toFixed(1))
        if(me){
          let hit=-9,w0=null;for(const w of world.list)if(w.live&&!w.dead&&w.at&&!w.reaction&&!w.fight&&!w.entry&&!w.job?.seat&&abs(w.at[0]-p[0])<8&&abs(w.at[1]-p[1])<8){const d=within(me,...w.at);if(d>hit){hit=d;w0=w}}
          if(lasting('car-person',hit>.22,.8))say('through-person',ride.kind+' stands '+hit.toFixed(2)+' m in '+w0.kind+', speed '+s.speed.toFixed(1))
          let pole=-9;for(const o of streetObstacles(...p,world.green.near(...p,[])))pole=max(pole,within(me,o[0],o[1]))
          if(lasting('car-pole',pole>.2,.4))say('through-pole',ride.kind+' '+pole.toFixed(2)+' m over a post or trunk, speed '+s.speed.toFixed(1))
        }
      }
      // --- aircraft on the ground: nobody drives or walks through them ---
      if(tick%4===0&&calm>1.2&&!busy)for(const a of world.air.parked.concat(ride?.type==='air'&&!ride.ditched&&ride.landed?[{kind:ride.kind,x:p[0],z:p[1],y:s.y,turn:s.heading}]:[])){
        if(hypot(a.x-p[0],a.z-p[1])>60||a.y-index.level(a.x,a.z)>1.5)continue
        const k=a.kind==='heli'?[.31,1.65,.92]:[-.12,2.08,.59],u=sin(a.turn),v=-cos(a.turn),b={x:a.x+u*k[0],z:a.z+v*k[0],fx:u,fz:v,l:k[1],w:k[2]}
        const c=all.find(c=>depth(b,carBox(c))>.3),w=world.list.find(w=>w.live&&!w.dead&&w.at&&!w.reaction&&!w.fight&&!w.entry&&within(b,...w.at)>.25)
        const key='craft'+floor(a.x)+','+floor(a.z);aside.set(key,c||w?(aside.get(key)??0)+dt*4:0)
        if(aside.get(key)>1)say('through-aircraft',(c?c.kind+(c.parked?' (parked)':''):w.kind)+' in a '+a.kind+(ride?.type==='air'?' with the player in it':' that was left'))
      }
      // --- appearing and vanishing ---
      // Fifteen times a second is enough for the eye, and these looks cost the most.
      span+=dt;if(ride)rode=now()
      const free=calm>3&&!menu&&!dead&&dt<.12&&ride?.type!=='air'
      // Check a spawn in the very frame it happens. At 120 Hz the camera
      // can turn all the way round between two motion samples.
      const nextFleet=new Set()
      for(const c of all){
        nextFleet.add(c.id)
        if(free&&fleet.size&&!fleet.has(c.id)&&seen(c.x,c.z,45)&&!(now()-rode<.5&&dist(p,[c.x,c.z])<8))say('vehicle-appears',c.kind+(c.parked?' (parked)':'')+' '+hypot(c.x-p[0],c.z-p[1]).toFixed(0)+' m away')
      }
      fleet=nextFleet
      if(span>.06){
      const crowdNow=new Map(),carsNow=new Map()
      for(const w of world.list){
        const on=!!(w.live&&w.at),before=people.get(w.id),v=on&&(before||free)?seen(...w.at,32):false
        crowdNow.set(w.id,{on,seen:v,at:on?[w.at[0],w.at[1]]:before?.at,dead:!!w.dead})
        if(!free||!before)continue
        if(before.seen&&!before.dead&&!on&&!w.entry&&!w.sleep&&seen(...before.at,28))say('person-vanishes',w.kind+' '+dist(before.at,p).toFixed(0)+' m away, job '+(w.job?.type??'none'))
        if(v&&!before.on&&!w.entry&&!w.job&&before.at&&dist(before.at,w.at)>4&&dist(w.at,p)<26)say('person-appears',w.kind+' '+dist(w.at,p).toFixed(0)+' m away')
        if(v&&before.on&&before.seen&&dist(before.at,w.at)>1.2+span*9&&!w.dead)say('person-jumps',w.kind+' by '+dist(before.at,w.at).toFixed(1)+' m'+(w.fight?' in a fight':w.reaction?' hit':''))
      }
      for(const c of all){
        const before=cars.get(c.id),v=free?seen(c.x,c.z,45):false
        carsNow.set(c.id,{x:c.x,z:c.z,seen:v,kind:c.kind,parked:c.parked})
        if(before&&before.seen&&v&&hypot(before.x-c.x,before.z-c.z)>1.5+span*32)say('vehicle-jumps',c.kind+' by '+hypot(before.x-c.x,before.z-c.z).toFixed(1)+' m')
      }
      if(free)for(const [id,b] of cars)if(b.seen&&!carsNow.has(id)&&seen(b.x,b.z,42)&&!(ride&&hypot(b.x-p[0],b.z-p[1])<9)&&!g.takeover.active)say('vehicle-vanishes',b.kind+(b.parked?' (parked)':'')+' '+hypot(b.x-p[0],b.z-p[1]).toFixed(0)+' m away')
      people=crowdNow;cars=carsNow;span=0
      }
      // --- stuck ---
      const pushes=!ride&&!busy&&!menu&&!s.auto&&!s.onRoof&&['KeyW','KeyS','KeyA','KeyD'].some(k=>down.has(k))
      if(!pushes||!spot||dist(spot,p)>.7){spot=p.slice();wants=0}else wants+=dt
      if(wants>4.5&&!self.stuck){self.stuck='pushes for '+wants.toFixed(0)+' s without moving';wants=0}
      // At the wheel: gas or reverse, and nothing moves.
      const gas=ride&&ride.type!=='air'&&!busy&&!menu&&(down.has('KeyW')||down.has('KeyS'))
      if(!gas||!held||dist(held,p)>1){held=gas?p.slice():null;push=0}else push+=dt
      if(push>9&&!self.stuck){self.stuck='wheel';push=0}
      if(tick%40===0&&!ride&&!busy&&!menu&&!s.onRoof&&!s.airborne&&calm>1.5){
        pocket=shut(p)?pocket+1:0
        if(pocket===4&&!self.stuck){self.stuck='closed in on all sides';pocket=0}
      }
      // --- people and traffic that stop living ---
      if(tick%30===0&&!menu){
        for(const w of world.list){
          const idle=w.live&&w.at&&!w.dead&&!w.still&&!w.job&&!w.sleep&&!w.entry&&!w.fight&&dist(w.at,p)<45,b=frozen.get(w.id)
          if(!idle||!b||dist(b.at,w.at)>.4)frozen.set(w.id,{at:idle?[w.at[0],w.at[1]]:[1e9,0],t:now()})
          else if(now()-b.t>25)say('person-frozen',w.kind+' stands for 25 s, reaction '+(w.reaction?JSON.stringify({down:w.reaction.down,shock:!!w.reaction.shock,t:+(w.reaction.t??0).toFixed(1)}):'none')+' held '+(w.held??0).toFixed?.(1)+' cross '+!!w.cross+' aside '+!!w.aside+' contact '+!!w.contact+' jump '+w.jump+' speed '+w.speed?.toFixed(2)+' turns '+w.turns+' life '+(w.role??'')+' '+(w.social?.name??'')+' at '+w.at.map(v=>v.toFixed(2)))
          const odd=w.live&&w.reaction&&!w.dead;if(odd){const k='r'+w.id,t=frozen.get(k)??now();frozen.set(k,t);if(now()-t>25)say('person-frozen',w.kind+' does not get over a shock')}else frozen.delete('r'+w.id)
          if(w.live&&w.at&&!w.dead&&!w.entry&&!w.job&&dist(w.at,p)<45&&index.inside(...w.at,.01)&&!(index.nearest(...w.at)?.d<.45))say('person-in-wall',w.kind+(w.fight?' in a fight':w.reaction?' after a shock':'')+' '+w.at.map(v=>v.toFixed(2)))
          if(w.live&&w.at&&!w.at.every(Number.isFinite))say('not-a-number',w.kind+' '+w.at)
        }
        let still=0
        for(const c of all){
          if(!Number.isFinite(c.x+c.z+c.fx+c.fz+c.speed))say('not-a-number',c.kind)
          const b=jam.get(c.id)
          if(c.parked||hypot(c.x-p[0],c.z-p[1])>90||!b||hypot(b.x-c.x,b.z-c.z)>1){jam.set(c.id,{x:c.x,z:c.z,t:now()});continue}
          if(now()-b.t>90&&!(hypot(c.x-p[0],c.z-p[1])<9))still++
        }
        if(still>2)say('jam',still+' vehicles have not moved for 90 s')
        self.grow(all)
      }
      // --- jobs, money, saves ---
      if(m){
        if(!stepSince||stepSince.id!==m.id+m.step)stepSince={id:m.id+m.step,t:0}
        else if(!menu&&!dead)stepSince.t+=dt
        if(!m.target||!m.instruction)say('job-step',m.id+' step '+m.step+' says nothing')
        else if(tick%30===0&&stepSince.t>1&&m.target.length<3&&!reachable(m))say('job-step',m.id+' step '+m.step+' lies where nobody can stand')
        if(stepSince.t>8&&!m.hidden&&ride?.type!=='air'&&!m.fight&&!g.map.way.active&&lasting('way',true,3))say('job-way',m.id+' step '+m.step+' shows no way'+(ride?' in '+ride.kind:''))
        else if(g.map.way.active)since.set('way',0)
        offRide=m.vehicle&&!ride&&!g.takeover.active&&!menu?offRide+dt:0
        if(offRide>17)say('job-vehicle',m.id+' goes on '+offRide.toFixed(0)+' s without its '+m.vehicle)
      }else stepSince=null,offRide=0
      if(jobs.money!==money){
        const cash=(g.audio.heard.get('cash')??0)-(heard.cash??0),fell=(g.audio.heard.get('knockout')??0)-(heard.knockout??0),saved=read(),fl=(saved.flags??[]).filter(Boolean).length,ow=saved.wardrobe?.owned?.length??0,d=jobs.money-money
        if(!(d>0&&(cash>0||d===25*(fl-flags)&&fl>flags)||d<0&&(fell>0&&d>=-25||ow>owned)))say('money','changed by '+d+' for no reason')
        if(!Number.isSafeInteger(jobs.money)||jobs.money<0)say('money','is '+jobs.money)
        if(saved.money!==jobs.money)say('save','stored money '+saved.money+' is not '+jobs.money)
        count(d>0?'money earned':'money paid',abs(d));money=jobs.money;flags=fl;owned=ow
      }
      if(tick%20===0)heard=Object.fromEntries(g.audio.heard)
      if(last&&!dead&&last.dead)count('woke up again')
      if(dead&&last&&!last.dead){count('died');if(last.job)count('died on a job')}
      if(m?.vehicle&&ride&&!last?.ride&&ride.kind!==m.vehicle)count('changed vehicle on a job')
      if(f.foes.length===3&&last?.foes!==3)count('three opponents')
      last={pos:p.slice(),ride,dead,job:m?.id,foes:f.foes.length}
    },
    grow(all){
      const a={timers:game.root.timers,cars:all.length,parked:all.filter(c=>c.owned).length,aircraft:world.air.parked.length,foes:fight.inspect().foes.length}
      if(tick%300===0)a.nodes=game.root.html.all().length
      for(const k in a){totals.max[k]=max(totals.max[k]??0,a[k]);if(a[k]>LIMITS[k])say('grows-'+k,k+' '+a[k])}
    },
    saved:()=>({live:{money:jobs.money,done:done(jobs)},stored:localStorage.getItem('galli-run-1'),seen:localStorage.getItem('galli-visited'),view:world.mode}),
    compare(was){
      const a=was.live,b={money:jobs.money,done:done(jobs)}
      if(JSON.stringify(a)!==JSON.stringify(b)){const k=a.done.filter(x=>!b.done.includes(x)).concat(b.done.filter(x=>!a.done.includes(x)));say('save','after a reload money '+a.money+' → '+b.money+', jobs '+k.join())}
      if(world.mode!==was.view)say('save','view '+was.view+' → '+world.mode)
      const seenNow=JSON.parse(localStorage.getItem('galli-visited')??'[]');for(const n of JSON.parse(was.seen??'[]'))if(!seenNow.includes(n))say('save','place forgotten: '+n)
    },
    end(){totals.max.heap=max(totals.max.heap??0,Math.round(process.memoryUsage().heapUsed/1e6))}
  }
  const done=j=>j.list().filter(m=>m.done).map(m=>m.id+':'+m.medal+':'+m.best)
  function reachable(m){
    const r=max(.5,m.radius-.3),pad=m.vehicle?.4:.3
    for(let d=0;d<=r;d+=max(.5,r/5))for(let i=0,n=d?10:1;i<n;i++){const x=m.target[0]+d*sin(i*6.283/n),z=m.target[1]+d*cos(i*6.283/n);if(index.onRoad?.(x,z)||!index.inside(x,z,pad)&&!index.wet(x,z))return true}
    return false
  }
  // Is there a way out over free ground? Three metres are enough to turn round in.
  function shut(p){
    const step=.35,seen=new Set(['0,0']),open=[[0,0]]
    while(open.length){
      const [i,j]=open.shift()
      if(hypot(i,j)*step>5)return false
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(i+a)+','+(j+b);if(seen.has(k))continue;seen.add(k);if(session.free(p[0]+(i+a)*step,p[1]+(j+b)*step,.3))open.push([i+a,j+b])}
    }
    return true
  }
  return self
}
// Keep the first bad frame and drop chunks of habits. After every successful deletion restart
// the pass, so even a habit that became redundant late in the search gets a second try.
export async function shrink(P,rule){
  const again=async Q=>(await play(Q,{until:rule})).find(f=>f.rule===rule)
  let fault=await again(P)
  if(!fault)return {plan:P,fault:null}
  // A change in the order of unrelated habits must not change the street after a reload.
  let best={...P,steps:P.steps.slice(0,fault.step+1).map((a,i)=>a.do==='reload'?{...a,seed:a.seed??P.seed*31+i*7+1}:a)}
  for(let size=Math.ceil(best.steps.length/2);size>=1;size=floor(size/2)){
    for(let i=0;i<best.steps.length;){
      const Q={...best,steps:best.steps.toSpliced(i,size)},f=await again(Q)
      if(!f){i+=size;continue}
      best={...Q,steps:Q.steps.slice(0,f.step+1)}
      fault=f;i=0
    }
  }
  return {plan:{...best,frames:fault.frame},fault}
}
const performance_=()=>game.root.real.now()
