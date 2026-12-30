// The street races on the screen: arches of marigold, five rivals from the traffic's own fleet,
// the place you hold, and a hand back to the road.
import {routes} from './routes.js'
import {lines} from './routes-map.js'
import {track,place,newRace,step,standing,rescue,jostle,grid,levels,better} from './race-rules.js'
import {roomAt} from './ground.js'
import {clock} from './kit.js'

const ORDER=['1st','2nd','3rd','4th','5th','6th']
const BIKES={baagh:'Baagh 220',chari:'Chari 110',danfe:'Danfe 250',himal:'Himal 200',naag:'Naag 200',maiti:'Maiti 125',gorkha:'Gorkha 350',yak:'Yak'}
export function race(env){
  const {ui,session,world,way,actor,index,spec,shape,put,show,city,T}=env
  const tracks={},arches=new Map(),room=roomAt(index),tags=[]
  let game=null,route=null,t=null,shown=[],still=0,done=0,knock=-9,sky=null,last='',kind='',flag=null
  const items=[]
  const tracked=id=>tracks[id]??=track(lines[id])
  function arch(w){
    const half=Math.round((w/2+.35)*2)/2
    let a=arches.get(half)
    if(!a){
      const s=shape(),h=4.6
      for(const side of [-1,1]){s.rod(.055,h,side*half,h/2,0,0xb99a55,0,0,0,.045,8);for(let k=1;k<5;k++)s.rod(.062,.03,side*half,k,0,0x7c6330,0,0,0,.062,8)}
      s.box(half*2,.62,.03,0,h-.42,0,0xc9301c).box(half*2,.07,.036,0,h-.13,0,0xf7b71d).box(half*2,.07,.036,0,h-.71,0,0xf7b71d)
      // Marigolds on a string, in three loops under the banner.
      const n=Math.max(18,Math.round(half*9))
      for(let i=0;i<=n;i++){const f=i/n,g=f*3%1;s.ball(.085,(f*2-1)*half,h-.86-.55*4*g*(1-g),.03,i%2?0xf59a1b:0xf7c52b,6,5)}
      a=s.mesh({emissive:0x2a1204});arches.set(half,a)
    }
    return a
  }
  function gate(){
    env.hide(...shown);shown=[]
    // The arch to ride through and the one behind it. One mesh for each width: equal ones share.
    for(let k=1;k>=0;k--){
      const g=game.gates[game.me.gate+k];if(!g)continue
      const m=arch(g.w);if(!shown.includes(m)){shown.push(m);show(m)}
      put(m,g.at[0],0,g.at[1],g.heading)
    }
    const g=game.gates[game.me.gate];if(g)way.mark(g.at,'Next arch',true)
  }
  // The fleet seats a woman or a man by this number (src/runner-seats.js).
  const rider=(name,k)=>90000+((k.family==='scooter')===/^(Rojina|Prakriti|Sabina)$/.test(name)?1:0)
  function tag(i,text,x,y){
    const el=tags[i]??=Object.assign(document.createElement('div'),{className:'gameTag'});if(!el.isConnected)document.getElementById('games').append(el)
    el.hidden=text==null;if(text!=null){ui.text(el,text);el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-100%)'}
  }
  function mount(at,heading){
    if(session.state().ride)session.abandon()
    session.visit(at,heading);session.mount(kind,at,heading,0);world.recenter(heading)
  }
  const back=()=>{const r=rescue(game);game.me.s=game.me.gate?game.gates[game.me.gate-1].s:grid(5).s;mount(r.at,r.heading);ui.call('Back you go','',.8)}
  const view={
    look:true,levels,better,route:'thamel',text:'',
    uses:['KeyE'],pass:['Space'],
    keys:[['W S','go, brake'],['A D','steer'],['Shift','boost'],['Space','slide'],['E','back on the road'],['R','start again'],['X','leave']],
    touch:[['Stick','steer and go'],['Push far','boost'],['Road','back on the road']],
    buttons:[['road','Road']],
    routes:()=>routes.map(r=>({...r,length:tracked(r.id).length,bike:BIKES[r.ride]??r.ride})),
    get at(){return game?.me.s??0},
    ready:()=>world.cars().length>0,
    tell:r=>clock(r.time)+' · '+ORDER[r.place-1],
    start({level,seed}){
      route=routes.find(r=>r.id===view.route);t=tracked(route.id);kind=route.ride
      if(flag){env.hide(flag);flag=null}
      if(session.state().ride&&!game)env.leaveBehind()
      const k=spec(kind)
      game=newRace(t,{level,spec:k,seed,room});still=done=0;knock=-9;last=''
      const g=grid(5),p=place(t,g.s,Math.max(-t.w[0]/2+.6,-1.15));mount([p.x,p.z],p.heading)
      if(!env.online()){sky??=(({hour,mode})=>({hour,mode}))(world.clock());world.setTime(route.hour,'paused',true)}
      items.length=0
      for(const r of game.riders)items.push({id:rider(r.name,k),kind,bike:true,k,l:.82,w:.35,x:0,z:0,y:0,heading:0,speed:0,fx:0,fz:1,spin:0,steer:0,pitch:0,roll:0,colour:r.colour,shirt:r.shirt,helmet:r.helmet,braking:false,distance:0})
      actor.cars=items
      gate();draw(0)
      return env.touch()?'':'Through every arch. The gold arrows show the way.'
    },
    press(){back()},key(code){if(code==='KeyE'&&game.state!=='count')back()},
    tick(dt,s,dir,bars,ended){
      const p=s.pos,r=s.ride,v=r?.v??0
      if(!r&&!ended){still+=dt;if(still>1.2){still=0;back()}}
      step(game,dt,{x:p[0],z:p[1],fx:Math.sin(s.heading),fz:-Math.cos(s.heading),speed:Math.abs(v)},world.cars())
      if(r&&v>.5&&game.state==='go')r.v=jostle(game,p[0],p[1],Math.sin(s.heading),-Math.cos(s.heading),v)
      for(const [what,a,b] of game.events.splice(0)){
        if(what==='count'){ui.call(String(a),'',.9);ui.play('tap')}
        if(what==='go'){ui.call('जाऔँ!','Go!',.9);ui.play('missionStart',{gain:.7})}
        if(what==='gate'){gate();ui.play('checkpoint');ui.call(clock(game.clock),b===1?'Last one ahead':b+' arches to go',.8)}
        if(what==='touch'&&game.clock-knock>.35){knock=game.clock;ui.play('bump',{gain:.3})}
        if(what==='done'){ui.call(ORDER[a-1]+'!',clock(b),1.6);env.hide(...shown);shown=[];way.clear()}
      }
      if(bars&&game.state==='count'){bars.throttle=bars.steer=0;bars.boost=bars.drift=false;r.v=0}
      if(bars&&game.state==='done'){bars.steer*=.6;bars.boost=false;bars.throttle=v>.6?-1:0;done+=dt}
      if(!ended){
        const at=standing(game),me=game.me
        ui.bar([ORDER[at-1],'of 6',at===1?'gold':at<4?'':'hot'],[clock(game.clock),route.name],[Math.min(me.gate+1,game.gates.length)+'/'+game.gates.length,'arch'])
        if(me.wrong>1.6&&last!=='wrong'){last='wrong';ui.call('उल्टो बाटो!','Wrong way',1.2)}
        else if(me.off>28&&last!=='off'){last='off';ui.tip(env.touch()?'Off the route. Road puts you back.':'Off the route. E puts you back on the road.',5)}
        if(me.wrong===0&&me.off<12)last=''
      }
      draw(dt);return dir
    },
    over:()=>game.state==='done'&&done>1.3,
    result(){
      const me=game.me,won=me.place===1
      const list=[...game.order.map(r=>r===me?['You',clock(me.finish),true]:[r.name,clock(r.finish)]),...game.riders.filter(r=>r.finish==null).sort((a,b)=>b.s-a.s).map(r=>[r.name,'still riding'])]
      return {won,time:me.finish,place:me.place,title:won?'You own this road':me.place<4?'On the podium':'They know the bends',big:ORDER[me.place-1]+' · '+clock(me.finish),list}
    },
    stop(again){
      env.hide(...shown);shown=[];way.clear();for(let i=0;i<tags.length;i++)tag(i,null)
      if(again)return
      actor.cars=null;game=null
      if(sky){world.setTime(sky.hour,sky.mode,true);sky=null}
    },
    // The arch at the start stands there for whoever passes.
    idle(s,near){
      const spot=near&&env.spots.reduce((a,p)=>p.race&&(!a||Math.hypot(p.at[0]-s.pos[0],p.at[1]-s.pos[1])<Math.hypot(a.at[0]-s.pos[0],a.at[1]-s.pos[1]))?p:a,null)
      if(!spot){if(flag){env.hide(flag);flag=null}return}
      const q=tracked(spot.race),p=place(q,14),m=arch(p.w)
      if(flag!==m){if(flag)env.hide(flag);flag=m;show(m)}
      put(m,p.x,0,p.z,p.heading)
    }
  }
  const above=[]
  function draw(){
    for(const r of game.riders){
      const c=items[r.no]
      c.x=r.x;c.z=r.z;c.heading=r.heading;c.speed=r.v;c.fx=r.fx;c.fz=r.fz;c.spin=r.spin;c.roll=r.lean;c.steer=Math.max(-1,Math.min(1,r.lean*1.4));c.braking=!!r.braking
      c.y=index.raised(r.x,r.z)??0
      above[0]=r.x;above[1]=r.z
      const p=Math.hypot(r.x-session.state().pos[0],r.z-session.state().pos[1])<38?city.project(above,c.y+2,true):null
      tag(r.no,p?r.name:null,p?.[0],p?.[1])
    }
  }
  return view
}
