// The pack `events` (after Play): festivals and the small events of the street. planner.js says
// what happens where, this file plays it: people from people.js, things from things.js.
// Coordinates and headings as everywhere: x east, z south, 0 = north, forward [sin h, -cos h].
import {troupes,POSES} from './people.js'
import {costumes} from './costumes.js'
import {workshop} from './things.js'
import {planner,mapGround,KINDS,WIND} from './planner.js'
import {festivals,festivalOf} from './calendar.js'
import {scenes} from './festivals.js'
import {roles} from './roles.js'
import {small as street} from './street.js'
import {pair} from './triple.js'

const TAU=Math.PI*2,yawTo=(x,z)=>Math.atan2(x,-z)
export function events(kit){
  const {T,scene,people,index,nodes,edges,small,uniforms,notify,traffic,animals,blocked,sky}=kit
  const cast=troupes({...kit,costumes,lod:n=>small?2:n>26?2:(globalThis.galliLevel??2)<2||n>9?1:0}),shop=workshop(kit)
  const ground=mapGround({index,nodes,edges,blocked}),live=[],hits=[],sounds=[]
  // What a festival needs is modelled piece by piece while the player comes near.
  const NEEDS={indra:['yosin','kumari'],rato:['machhindra'],bisket:['bhairav'],holi:['chir'],dashain:['ping','throne'],losar:['lamps'],shivaratri:['fire'],buddha:['lamps']},ready=new Set()
  let rest=null,serial=1
  const none=[]
  let clock=0,p=[0,0],ride=null,view=[0,-1],festival=null,here=null,dark=0,wantDark=0,said=0,hour=12
  const plan=planner({ground,most:small?1:2})
  const near=(x,z,r)=>(x-p[0])**2+(z-p[1])**2<r*r
  // Behind the player's back counts as unseen, and so does what is far down the street.
  const seen=(x,z)=>{const dx=x-p[0],dz=z-p[1],d=Math.hypot(dx,dz);return d<7||d<150&&(dx*view[0]+dz*view[1])/d>.15}

  // Thin straight pieces between two points: ropes of a chariot, strings of kites and swings.
  const strands=(()=>{
    const max=small?70:170,mesh=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,5,1,true),shop.material,max),a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0),q=new T.Quaternion(),s=new T.Vector3(),m=new T.Matrix4(),c=new T.Color()
    const g=mesh.geometry,n=g.attributes.position.count;g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3).fill(1),3));g.setAttribute('stuff',new T.BufferAttribute(new Float32Array(n),1))
    mesh.setColorAt(0,c);mesh.frustumCulled=false;mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false;mesh.visible=false;scene.add(mesh)
    let k=0
    return {mesh,begin(){k=0},line(ax,ay,az,bx,by,bz,r,colour){
      if(k>=max)return
      a.set(ax,ay,az);b.set(bx,by,bz).sub(a);const l=b.length();if(l<.01)return
      q.setFromUnitVectors(up,b.divideScalar(l));m.compose(a.addScaledVector(b,l/2),q,s.set(r,l,r));mesh.setMatrixAt(k,m);mesh.setColorAt(k++,c.set(colour))
    },end(){mesh.count=k;mesh.visible=k>0;if(k){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}}}
  })()
  // Soft round lights and puffs of colour, one draw for all: flames, bulbs, gulal.
  const dots=(()=>{
    const max=small?160:420,at=new Float32Array(max*4),tint=new Float32Array(max*4),g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(max*3),3));g.setAttribute('at',new T.BufferAttribute(at,4).setUsage(T.DynamicDrawUsage));g.setAttribute('tint',new T.BufferAttribute(tint,4).setUsage(T.DynamicDrawUsage))
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{terrainMap:kit.terrainUniforms.terrainMap,high:{value:900}},
      vertexShader:kit.terrainVertex+`attribute vec4 at,tint;uniform float high;varying vec4 hue;
        void main(){hue=tint;vec4 q=viewMatrix*vec4(drape(at.xyz),1.);gl_Position=projectionMatrix*q;gl_PointSize=min(220.,at.w*high*projectionMatrix[1][1]/max(.3,-q.z));}`,
      fragmentShader:`varying vec4 hue;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float f=(1.-r)*(1.-r);float glow=step(1.,hue.a);gl_FragColor=vec4(hue.rgb*mix(1.,.5+2.5*f,glow),f*mix(hue.a,.62,glow));}`})
    const mesh=new T.Points(g,m);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=4;mesh.matrixAutoUpdate=false;scene.add(mesh)
    mesh.onBeforeRender=r=>{m.uniforms.high.value=r.domElement.height*.5}
    let k=0
    return {mesh,begin(){k=0},put(x,y,z,size,r,gr,b,a){if(k>=max)return;at.set([x,y,z,size],k*4);tint.set([r,gr,b,a],k*4);k++},
      end(){g.setDrawRange(0,k);mesh.visible=k>0;if(k)g.attributes.at.needsUpdate=g.attributes.tint.needsUpdate=true}}
  })()

  // One festival or one event: everything it has made goes when it ends.
  function troupe(at){
    const t={at,actors:[],things:[],tickers:[],sounds:[],leaving:false,dead:false,age:0}
    t.person=(role,x,z,yaw,pose='stand',more={})=>{
      const spec=roles[role]??role
      const a={role:{poses:[...new Set([pose,'stand','walk',...more.poses??[]])],...spec},x,z,y:0,hx:x,hz:z,yaw,look:yaw,pose,phase:Math.random(),scale:(spec.tall??1)*(.95+.1*Math.random()),seed:.05+.9*Math.random(),speed:1,sx:0,sz:0,side:0,lx:1e9,lz:0,gone:false,...more}
      a.role.poses=[...new Set([pose,'stand','walk',...more.poses??[]])];cast.add(a);t.actors.push(a);return a
    }
    t.thing=(name,x,z,yaw,more={})=>{
      const spec=shop.get(name),o={name,spec,x,z,yaw,turn:0,y:0,lx:1e9,lz:0,swing:0,...more}
      o.mesh=shop.mesh(spec.geometry,people);o.wheels=(spec.wheels??[]).map(()=>shop.mesh(spec.wheel,people));t.things.push(o);place(o);return o
    }
    t.every=fn=>{t.tickers.push(fn);return t}
    // A sound that goes on while it lasts: name in the sound bank, loudness, place.
    t.sound=(key,gain,of,pitch=1)=>{t.sounds.push({key,gain,of,pitch});return t}
    t.end=()=>{t.leaving=true;t.age=0;for(const a of t.actors){const h=Math.atan2(a.x-t.at[0],-(a.z-t.at[1]))+(Math.random()-.5);a.exit=Number.isFinite(h)?h:0}}
    t.kill=()=>{
      if(t.dead)return;t.dead=true
      for(const a of t.actors)cast.remove(a)
      for(const o of t.things){o.mesh.removeFromParent();for(const w of o.wheels)w.removeFromParent()}
      t.actors.length=t.things.length=0;t.onKill?.();const i=live.indexOf(t);if(i>=0)live.splice(i,1)
    }
    live.push(t);return t
  }
  const M=new T.Matrix4(),N=new T.Matrix4(),E=new T.Euler()
  function place(o){
    if(o.lx!==o.x||o.lz!==o.z){o.y=o.fixed??index.level(o.x,o.z);o.lx=o.x;o.lz=o.z}
    // Slopes: the ground of the map lifts every point by itself, so a chariot stays on its wheels.
    M.makeRotationFromEuler(E.set(o.tilt??0,Math.PI-o.yaw,o.lean??0,'YXZ')).setPosition(o.x,o.y+(o.up??0),o.z)
    o.mesh.matrix.copy(M);o.mesh.matrixWorld.copy(M)
    o.wheels.forEach((w,i)=>{
      const [x,y,z]=o.spec.wheels[i];N.makeRotationFromEuler(E.set(o.spec.swing?o.swing:o.turn,0,0)).setPosition(x,y,z).premultiply(M)
      w.matrix.copy(N);w.matrixWorld.copy(N)
    })
  }
  // From a thing's own metres (x to its left when it faces you, z to its front) to the map.
  const world=(o,x,z)=>{const h=Math.PI-o.yaw,s=Math.sin(h),c=Math.cos(h);return pair(o.x+x*c+z*s,o.z-x*s+z*c)}
  // People give room: away from the player on foot, further from anything on wheels.
  function aside(a,dt){
    let px=0,pz=0
    const step=(x,z,clear,rate)=>{
      const dx=a.hx+a.sx-x,dz=a.hz+a.sz-z,d=Math.hypot(dx,dz);if(d>=clear)return
      const k=(clear-d)*rate/(d||1);px+=d?dx*k:Math.sin(a.seed*9);pz+=d?dz*k:Math.cos(a.seed*9)
    }
    if(!a.fixed){step(p[0],p[1],ride?2.3:1.05,1);for(const c of cars)if(Math.abs(c.x-a.hx)<9&&Math.abs(c.z-a.hz)<9){
      const t=Math.max(-c.l,Math.min(c.l+1.6,(a.hx+a.sx-c.x)*c.fx+(a.hz+a.sz-c.z)*c.fz));step(c.x+c.fx*t,c.z+c.fz*t,c.w+.75,1)}}
    const back=Math.exp(-dt*.9);let x=a.sx*(px||pz?1:back)+px*Math.min(1,dt*7),z=a.sz*(px||pz?1:back)+pz*Math.min(1,dt*7)
    const l=Math.hypot(x,z);if(l>3.2){x*=3.2/l;z*=3.2/l}
    if((px||pz)&&index.inside(a.hx+x,a.hz+z,.24)){
      // A wall behind: along it instead.
      const u=-pz,w=px,s=(a.side||=a.seed>.5?1:-1)*Math.min(1,dt*7);x=a.sx+u*s;z=a.sz+w*s
      if(index.inside(a.hx+x,a.hz+z,.24)){a.side=-a.side;return}
    }
    a.sx=x;a.sz=z
  }
  let cars=[]
  function move(t,dt){
    for(const a of t.actors){
      if(a.gone)continue
      if(t.leaving&&!a.stays){
        const v=1.25*dt,x=a.hx+Math.sin(a.exit)*v,z=a.hz-Math.cos(a.exit)*v
        if(a.pose!=='walk'){a.pose='walk';a.speed=1.25}
        if(index.inside(x,z,.3)||index.wet(x,z))a.exit+=1.7*(a.seed>.5?1:-1);else{a.hx=x;a.hz=z;a.look=a.exit}
        if(t.age>3&&(!seen(a.x,a.z)||!near(a.x,a.z,46)))a.gone=true
      }
      aside(a,dt)
      const x=a.hx+a.sx,z=a.hz+a.sz
      if(Math.abs(x-a.lx)+Math.abs(z-a.lz)>.12){a.y=index.level(x,z)+(a.up??0);a.lx=x;a.lz=z}
      a.x=x;a.z=z
      let d=a.look-a.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));a.yaw+=d*(1-Math.exp(-dt*6))
    }
  }
  const api={
    T,index,ground,small,kit,troupe,strands,dots,world,yawTo,near,seen,shop,roles,TAU,plan,sky,traffic,animals,uniforms,
    get player(){return p},get ride(){return ride},get clock(){return clock},get hour(){return hour},get cars(){return cars},
    n:(many,few=Math.ceil(many*.4))=>small?few:(globalThis.galliLevel??2)<1?Math.ceil(many*.6):many,
    dark(on){wantDark=on?1:0}
  }
  const acts=street(api),shows=scenes(api)
  function begin(e){
    const t=troupe([e.x,e.z]);e.troupe=t;t.event=e
    try{acts[e.kind](t,e)}catch(error){console.error('Event',e.kind,error);t.kill();e.over=true;e.gone=WIND;return}
    if(e.say&&near(e.x,e.z,60))tell(e.say)
  }
  function tell(text){if(clock-said<8)return;said=clock;notify?.(text,5200)}
  const bodyOf=a=>{const b=a.body??=Object.assign([0,0,.21],{person:true});b[0]=a.x;b[1]=a.z;return b}
  function leave(){if(here){here.end();here=null}}
  const context={pos:p,hour:12,rain:0,month:1,job:null,zones:[],seen,busy:false}
  return {
    // Models the small things ahead, one a picture.
    async warm(next){
      for(const n of ['tanker','jars','wicket','ball','bricks','offering','candle']){shop.get(n);await next()}
      const group=new T.Group();group.matrixAutoUpdate=group.matrixWorldAutoUpdate=false
      await cast.rehearse(group,[roles.trumpet,roles.sari],next);shop.mesh(shop.get('candle').geometry,group)
      for(const o of [strands.mesh,dots.mesh]){group.add(o);o.visible=true}
      await kit.warm?.(group)
      for(const o of [strands.mesh,dots.mesh]){scene.add(o);o.visible=false}
      rest=group
    },
    festivals,plan,live,
    get festival(){return festival?.id??null},
    // Choose a festival by its name, or null for none.
    choose(id){
      const f=festivalOf(id);if(f===festival)return
      leave();shows.ambient(null);festival=f
    },
    // For the owner and the checks: one small event now, near the player.
    now(kind){const e=plan.force(kind,{...context,job:null});if(e)begin(e);return e&&{kind:e.kind,at:[e.x,e.z],name:e.name}},
    kinds:Object.keys(KINDS),
    update(dt,c){
      if(!dt)return
      dt=Math.min(dt,.1)
      clock+=dt;p[0]=c.pos[0];p[1]=c.pos[1];ride=c.ride;view[0]=c.look[0];view[1]=c.look[1];hour=c.hour
      const all=traffic()?.inspect?.()??[];cars.length=0
      for(const o of all)if(o.speed>.4&&!o.parked&&near(o.x,o.z,60))cars.push(o)
      context.hour=c.hour;context.rain=uniforms.wet.value;context.month=c.month;context.job=c.job;context.busy=!!c.air
      context.zones=here?.zones??none
      const {begun,ended}=plan.step(dt,context)
      for(const e of begun)begin(e)
      for(const e of ended)e.troupe?.kill()
      for(const e of plan.active)if(e.over&&e.troupe&&!e.troupe.leaving)e.troupe.end()
      // The festival stands while the player is in its part of town.
      if(festival){
        const at=shows.centre(festival.id,p),d=at?Math.hypot(at[0]-p[0],at[1]-p[1]):1e9
        const next=d<420&&NEEDS[festival.id].find(n=>!ready.has(n))
        if(next){shop.get(next);ready.add(next)}
        else if(!here&&d<190&&!c.air){here=troupe(at);here.festival=festival.id;here.zones=shows.zones(festival.id);shows.open(festival.id,here,at);tell(festival.say)}
        else if(here&&d>260){here.kill();here=null}
        shows.ambient(festival.id,dt)
      }
      sounds.length=0;strands.begin();dots.begin()
      for(let i=live.length-1;i>=0;i--){
        const t=live[i];t.age+=dt
        for(const fn of t.tickers)fn(dt,t)
        move(t,dt)
        for(const o of t.things)place(o)
        if(t.leaving&&(t.actors.every(a=>a.gone||a.stays)&&!near(t.at[0],t.at[1],40)||t.age>60)){t.kill();continue}
        for(const s of t.sounds){const o=s.of??t.at,x=o.x??o[0],z=o.z??o[1],d=Math.hypot(x-p[0],z-p[1]),g=(typeof s.gain==='function'?s.gain():s.gain)*(t.leaving?Math.max(0,1-t.age/4):1);if(d<95&&g>0){const q=s.out??={key:s.key,pitch:s.pitch,id:serial++};q.gain=g*(1-d/95)**1.6;q.x=x;q.z=z;sounds.push(q)}}
        const night=uniforms.night.value
        for(const o of t.things)for(const [x,y,z,size,always] of o.spec.lamps??[])if((night>.15||always)&&near(o.x,o.z,70)){
          const [u,w]=world(o,x,z),f=.8+.2*Math.sin(clock*9+x*7+z*5)*Math.sin(clock*5.3+x);dots.put(u,o.y+y,w,size*f*(1+night),1,.55,.2,1)}
      }
      shows.sky(dt,festival?.id);strands.end();dots.end()
      dark+=Math.sign(wantDark-dark)*Math.min(Math.abs(wantDark-dark),dt*(wantDark?9:2.2))
      cast.update(dt,(x,z)=>(x-p[0])**2+(z-p[1])**2<(small?70:120)**2)
    },
    // A cut leaves the street without lamps and only the houses with an inverter lit.
    dim(evening){if(dark>0){evening.x*=1-.93*dark;evening.y*=1-.86*dark}},
    // Walls for walkers and riders: [x,z,r] of what is within reach, people marked as such.
    near(x,z,out=hits,only){
      if(out===hits)hits.length=0
      for(const t of live)if(Math.abs(x-t.at[0])<260&&Math.abs(z-t.at[1])<260){
        for(const o of t.things)for(const s of o.spec.solid){
          const [u,w]=world(o,s[0],s[1]);if((u-x)**2+(w-z)**2<(s[2]+1.3)**2)out.push([u,w,s[2]])
        }
        if(only!=='things')for(const a of t.actors)if(!a.gone&&Math.abs(a.x-x)<1&&Math.abs(a.z-z)<1)out.push(bodyOf(a))
      }
      return out
    },
    hit(x,z,r){if(!live.length)return false;for(const [u,w,s] of this.near(x,z))if((u-x)**2+(w-z)**2<(s+r)**2)return true;return false},
    // For the traffic: who stands in the street.
    bodies(out){for(const t of live)if(near(t.at[0],t.at[1],150))for(const a of t.actors)if(!a.gone)out.push(bodyOf(a))},
    sounds:()=>sounds,
    // The player has set the weather himself: a shower does not change it back.
    weather(){for(const t of live)t.weather=null},
    inspect:()=>({festival:festival?.id??null,here:!!here,dark,active:plan.active.map(({kind,x,z,t,over})=>({kind,x,z,t,over:!!over})),people:live.reduce((n,t)=>n+t.actors.filter(a=>!a.gone).length,0),things:live.reduce((n,t)=>n+t.things.length,0),
      casts:[...cast.casts.values()].map(c=>c.key+(c.ready?'':' …')+' '+c.actors.length)}),
    casts:()=>cast.casts.values(),
    dispose(){while(live.length)live[0].kill();cast.dispose();shop.dispose();for(const o of [strands.mesh,dots.mesh]){o.removeFromParent();o.geometry.dispose()}dots.mesh.material.dispose();rest?.traverse(o=>{o.material?.dispose();o.dispose?.()})},
    POSES
  }
}
