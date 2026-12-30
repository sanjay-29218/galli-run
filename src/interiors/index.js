// The rooms behind some doors (pack `interiors`, after Play): signs in the street, the way in and
// out, the room with its people, what one can do there. The rules are in doors.js, plans.js,
// talk.js and light.js. A room stands far off the map in a scene of its own; while one is inside
// the street is not drawn at all.
import {KINDS,chooseDoors,isOpen} from './doors.js'
import {plan,present,settle,free} from './plans.js'
import {draw,shrine,dish} from './draw.js'
import {lights,irradiance,glsl,PORTALS,LAMPS,BOXES} from './light.js'
import {goods,names,hello,chat,poor,gift,spend} from './talk.js'
import {sheet} from './paint.js'
import {sit,sip} from './body.js'
import {css,signs} from './street.js'

const O=[-8000,-8000],EYE=1.62,NIGHT=500,KEY='galli-lodge'
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),TAU=Math.PI*2
const near=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))

export async function rooms(k){
  const {three:T,renderer,post,camera,models,uniforms,lit,world,session,index,audio,notify,speak,fight,jobs,stage,pace,small}=k
  const base=k.rise(...O),doors=[],past={},had=new Set()
  {const work=chooseDoors(k.finder);for(;;){const r=work.next();if(r.done){doors.push(...r.value);break}await pace()}}
  const street=signs(k,doors)
  await street.ready
  const style=document.createElement('style');style.textContent=css;document.head.append(style)
  const el=(tag,id,parent,text='')=>{const e=document.createElement(tag);e.id=id;e.textContent=text;parent.append(e);return e}
  const lower=document.getElementById('lower'),prompt=el('button','doorBtn',document.getElementById('actions'))
  prompt.hidden=true
  const pad=el('div','roomPad',stage),top=el('div','roomTop',stage),frame=el('div','roomFrame',stage),thumb=el('div','roomStick',stage),bar=el('div','roomBtns',lower)
  thumb.append(document.createElement('i'));pad.hidden=top.hidden=frame.hidden=thumb.hidden=bar.hidden=true

  const scene=new T.Scene();scene.add(new T.HemisphereLight(0xffffff,0x999999,1),new T.DirectionalLight(0xffffff,1))
  const still=new T.Group();still.position.set(O[0],base,O[1]);scene.add(still)
  const black=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);black.needsUpdate=true
  const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true
  const four=n=>Array.from({length:n},()=>new T.Vector4()),col=n=>Array.from({length:n},()=>new T.Vector3())
  // No sun, no rain, no street lamps, no mist: whatever is drawn in here ignores the weather outside.
  const calm={night:{value:0},wet:{value:0},damp:{value:0},mist:{value:0},dusk:{value:0},flash:{value:0},sunPower:{value:0},beamCount:{value:0},playerCar:{value:false},
    evening:{value:new T.Vector4(0,0,1,12)},hero:{value:new T.Vector2(1e6,1e6)},lens:{value:new T.Vector4()},sight:{value:2300},patchAt:{value:new T.Vector2(1e6,1e6)},density:{value:black},
    fogColor:{value:new T.Color(.2,.18,.16)},skyTop:{value:new T.Color(.25,.24,.22)}}
  calm.cityFog=calm.fogColor
  const own={roomAt:{value:new T.Vector3(O[0],base,O[1])},roomSize:{value:new T.Vector3(4,2.7,4)},roomAir:{value:new T.Vector3()},
    portalAt:{value:four(PORTALS)},portalCol:{value:col(PORTALS)},lampAt:{value:four(LAMPS)},lampCol:{value:col(LAMPS)},boxAt:{value:four(BOXES)},boxUp:{value:four(BOXES)}}
  let skin=null
  function surface(){
    const level=globalThis.galliLevel??2
    if(skin?.defines.LEVEL===level)return skin
    skin?.dispose()
    const head='vec3 cityIrradiance(vec3 p,vec3 n,float sh,float ao,float night){'
    if(!k.fragment.includes(head))throw Error('rooms: the city light has changed its name')
    skin=new T.ShaderMaterial({uniforms:{...uniforms,...calm,direct:{value:new T.Color(0,0,0)},bounce:{value:new T.Color(.3,.28,.26)},...own},
      vertexShader:k.vertex,fragmentShader:k.fragment.replace(head,glsl+head+'return roomLight(p,n)*ao;'),side:T.DoubleSide,defines:{LEVEL:level}})
    return skin
  }
  // Pictures on the walls, lamps and the view outside carry their light in their colours.
  const flat=map=>new T.ShaderMaterial({uniforms:{map:{value:map},gain:{value:1}},side:T.DoubleSide,
    vertexShader:'attribute vec3 tone;varying vec3 c;varying vec2 q;void main(){c=tone;q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D map;uniform float gain;varying vec3 c;varying vec2 q;void main(){gl_FragColor=vec4(texture2D(map,q).rgb*c*gain,1.);}'})
  // Steam over the pots, incense at the shrine, the flame under the clay hearth.
  const clock={value:0}
  const vapour=new T.ShaderMaterial({uniforms:{time:clock},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`attribute vec4 puff;varying vec2 q;varying float kind,seed;void main(){q=uv;kind=puff.z;seed=puff.w;
      vec4 v=modelViewMatrix*vec4(position,1.);v.x+=(uv.x-.5)*puff.x;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`uniform float time;varying vec2 q;varying float kind,seed;
      float w(float y){return sin(y*7.-time*1.9+seed)*.5+sin(y*13.-time*2.7+seed*3.)*.3;}
      void main(){float y=q.y,x=q.x-.5;
        if(kind>.5){float f=(1.-y)*(.7+.3*sin(time*17.+seed*5.+x*9.)),d=1.-smoothstep(.0,.30*f+.02,abs(x+.05*w(y*2.)));
          gl_FragColor=vec4(mix(vec3(2.6,.55,.08),vec3(3.2,1.9,.6),d*(1.-y)),d*smoothstep(0.,.08,y)*(1.-y));return;}
        float wide=.05+.20*y,d=1.-smoothstep(0.,wide,abs(x+w(y)*.16*y));
        float a=d*smoothstep(0.,.1,y)*(1.-y)*(1.-y)*(.55+.25*sin(y*19.-time*3.1+seed));
        gl_FragColor=vec4(vec3(.62,.61,.59),a*(kind<-.5?.22:.34));}`})
  const view=document.createElement('canvas');view.width=512;view.height=320
  const window2d=view.getContext('2d',{willReadFrequently:true}),tiny=document.createElement('canvas');tiny.width=8;tiny.height=6
  const tiny2d=tiny.getContext('2d',{willReadFrequently:true})
  const outside=new T.CanvasTexture(view);outside.colorSpace=T.SRGBColorSpace
  const viewSkin=flat(outside),lampSkin=flat(white);viewSkin.uniforms.gain.value=1.35
  let cardSkin=null

  let active=false,phase='',wait=0,door=null,p=null,L=null,solid=null,food=null,quads=[],cast=[],bodies=[],me=null,actors=null,time=0
  let at=[0,0],heading=0,yaw=0,pitch=0,speed=0,reach=1.7,first=false,seat=null,meal=null,ordered=null,outlook=null,drink=0,list=[],listKey='',talks=0,hour=12,shownMoney,shownHealth
  const keys=new Set()
  let stick=null,look=null,wantEye=false

  // ---- building the room ----
  function quad(out,a,b,c,d,uv,tone){
    const n=out.position.length/3;for(const q of [a,b,c,d])out.position.push(...q)
    out.uv.push(...uv);for(let i=0;i<4;i++)out.tone.push(...tone);out.index.push(n,n+1,n+2,n,n+2,n+3)
  }
  function mesh(out,mat){
    if(!out.index.length)return
    const g=new T.BufferGeometry();g.setIndex(out.index)
    g.setAttribute('position',new T.Float32BufferAttribute(out.position,3));g.setAttribute('uv',new T.Float32BufferAttribute(out.uv,2))
    if(out.tone)g.setAttribute('tone',new T.Float32BufferAttribute(out.tone,3))
    if(out.puff)g.setAttribute('puff',new T.Float32BufferAttribute(out.puff,4))
    const m=new T.Mesh(g,mat);m.frustumCulled=false;still.add(m);quads.push(m);return m
  }
  const rect=()=>({position:[],uv:[],tone:[],index:[]}),whole=[0,0,1,0,1,1,0,1]
  function sideLight(x,y,z,n){
    const l=irradiance(L,[x+n[0]*.05,y,z+n[1]*.05]),f=Math.max(.2,l.dir[0]*n[0]+l.dir[2]*n[1])
    return [0,1,2].map(i=>l.direct[i]*f*.85+l.air[i])
  }
  function walls(){
    const cards=rect(),lamps=rect(),back=rect(),{canvas,places,size}=sheet(p.kind,p.cards,p.seed)
    cardSkin?.uniforms.map.value.dispose();cardSkin?.dispose()
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;cardSkin=flat(map)
    p.cards.forEach(([,x,y,z,r,w,h],i)=>{
      const n=[[0,1],[1,0],[0,-1],[-1,0]][r],s=[n[1],-n[0]],[u,v,a,b]=places[i],W=size[0],H=size[1]
      const c=(k,j)=>[x+n[0]*.012+s[0]*k*w/2,y+j*h/2,z+n[1]*.012+s[1]*k*w/2]
      quad(cards,c(-1,-1),c(1,-1),c(1,1),c(-1,1),[u/W,1-(v+b)/H,(u+a)/W,1-(v+b)/H,(u+a)/W,1-v/H,u/W,1-v/H],sideLight(x,y,z,n))
    })
    const tube=(x,y,z,len,rad,along,tone)=>{for(let i=0;i<8;i++){
      const a=i*TAU/8,b=(i+1)*TAU/8,e=(q,t)=>along?[x+rad*Math.cos(q),y+rad*Math.sin(q),z+t*len/2]:[x+t*len/2,y+rad*Math.sin(q),z+rad*Math.cos(q)]
      quad(lamps,e(a,-1),e(b,-1),e(b,1),e(a,1),whole,tone)}}
    for(const [type,x,y,z,r] of p.lamps)if(type==='tube')tube(x,y-.03,z,1.14,.016,r&1,[2.3,2.55,2.65])
      else for(let i=0;i<3;i++)tube(x,y-.05+.022*i,z,.045+.02*(i===1),.024+.008*(i===1),0,[4.2,2.7,1.35])
    // The gas under the pots: rings of small blue flames.
    for(const [type,x,z,r=0,o={}] of p.items)if(type==='stove')for(const a of o.cook==='momo'?[-.48,0,.46]:[-.28,.26])for(let i=0;i<10;i++){
      const q=i*TAU/10,c=[x+a+.066*Math.cos(q),z+.02+.066*Math.sin(q)],t=[-Math.sin(q)*.009,Math.cos(q)*.009],y=.835
      quad(lamps,[c[0]-t[0],y,c[1]-t[1]],[c[0]+t[0],y,c[1]+t[1]],[c[0]+t[0]*.3,y+.026,c[1]+t[1]*.3],[c[0]-t[0]*.3,y+.026,c[1]-t[1]*.3],whole,[.12,.4,1.7])
    }
    // The street as seen through the opening, a step outside.
    const hole=p.window??(p.door.inner?null:{at:p.door.x,w:p.door.w,y:0,h:p.door.h})
    if(hole){const z=p.D+1.25,w=hole.w/2+1.5,y0=hole.y-.75,y1=y0+w*2*.625;quad(back,[hole.at+w,y0,z],[hole.at-w,y0,z],[hole.at-w,y1,z],[hole.at+w,y1,z],whole,[1,1,1])}
    mesh(cards,cardSkin);mesh(lamps,lampSkin);mesh(back,viewSkin);puffs()
  }
  function puffs(){
    const out={position:[],uv:[],puff:[],index:[]}
    const add=(x,y,z,w,h,kind)=>{const n=out.position.length/3,s=out.index.length*1.7;for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){out.position.push(x,y+v*h,z);out.uv.push(u,v);out.puff.push(w,h,kind,s)}out.index.push(n,n+1,n+2,n,n+2,n+3)}
    for(const [type,x,z,,o={}] of p.items){
      if(type==='stove'){if(o.cook==='tea'){add(x+.26,1.0,z,.42,.7,0);add(x-.08,1.05,z,.22,.4,0)}else{add(x,1.46,z,.6,.8,0);add(x-.46,1.0,z,.4,.6,0)}}
      if(type==='chulo'){for(const s of [-.23,.23])add(x+s,.07,z+.1,.24,.25,1);add(x-.2,.72,z,.35,.6,0)}
    }
    if(p.puja){const [x,y,z,r]=p.puja;add(x+(r&1?0:-.12),y+.09,z+(r&1?-.12:0),.12,.5,-1)}
    if(seat&&meal&&(meal.item.cup||meal.item.dish==='momo'||meal.item.dish==='thali')){const [x,z,y]=seat.plate;add(x,y+.06,z,.2,.34,0)}
    const old=quads.findIndex(m=>m.material===vapour);if(old>=0){still.remove(quads[old]);quads[old].geometry.dispose();quads.splice(old,1)}
    mesh(out,vapour)
  }
  // The real street from the threshold, as it is at this hour and in this weather.
  function peek(){
    const up=lift(),[x,z,nx,nz]=[door.x+door.nx*.5,door.z+door.nz*.5,door.nx,door.nz]
    world.draw(session.state(),0,{eye:[x,up,z],at:[x+nx*10,up-(p.upstairs?1.8:.1),z+nz*10],fov:64,hide:true,changed:true})
    const source=renderer.domElement,w=Math.min(source.width,source.height*1.6),h=w/1.6
    window2d.drawImage(source,(source.width-w)/2,(source.height-h)/2,w,h,0,0,512,320)
    tiny2d.drawImage(view,0,0,8,6)
    const dots=tiny2d.getImageData(0,0,8,6).data,sum=[0,0,0]
    for(let i=0;i<dots.length;i+=4)for(let c=0;c<3;c++)sum[c]+=(dots[i+c]/255)**2.2/48
    outside.needsUpdate=true
    return sum
  }
  const lift=()=>(index.level(...door.at)??0)+(p.upstairs?p.upstairs*2.65+1.45:1.55)
  function shine(){
    L=lights(p,peek())
    const fill=(list,ats,cols,extra)=>ats.forEach((v,i)=>{const q=list[i];v.set(...q?[...q.at,extra(q)]:[0,0,0,1]);cols[i].set(...q?q.colour:[0,0,0])})
    fill(L.portals,own.portalAt.value,own.portalCol.value,q=>q.area);fill(L.lamps,own.lampAt.value,own.lampCol.value,q=>q.soft)
    own.roomAir.value.set(...L.air);own.roomSize.value.set(p.W,p.H,p.D)
    const stand=[...p.boxes.filter(b=>b.y1-b.y0>.12&&b.y0<1),...cast.map(({q})=>({x:q.at[0],z:q.at[1],hx:.13,hz:.13,y0:0,y1:q.floor?.7:1.2}))]
    own.boxAt.value.forEach((v,i)=>{const b=stand[i];v.set(...b?[b.x,b.z,b.hx,b.hz]:[-50,-50,.1,.1]);own.boxUp.value[i].set(b?.y0??0,b?.y1??0,0,0)})
    // Whoever is in the room is lit from where the light comes to them.
    for(const c of cast)wear(c.light,...c.q.at)
  }
  const lamp=()=>({direct:{value:new T.Color()},bounce:{value:new T.Color()},sunDir:{value:new T.Vector3(0,1,0)}})
  function wear(u,x,z){
    const l=irradiance(L,[clamp(x,.2,p.W-.2),1.25,clamp(z,.2,p.D-.2)])
    u.direct.value.setRGB(...l.direct);u.bounce.value.setRGB(...l.air);u.sunDir.value.set(...l.dir)
  }
  function people(){
    for(const [i,q] of present(p,hour).entries()){
      const kind=models[q.kind]?q.kind:q.kinds.find(n=>models[n])
      if(!kind)continue
      const light=lamp(),ped=k.pedestrian(models,{...lit,...calm,...light},kind,(p.seed>>>i*3)%5,null)
      ped.mixer.clipAction(models[kind[0]==='F'?'female':'male'].animations.find(c=>c.name==='idle')).play().time=i*1.3
      ped.root.position.set(O[0]+q.at[0],0,O[1]+q.at[1]);ped.root.rotation.y=q.yaw;ped.root.updateMatrix();ped.root.userData.wRev=1
      ped.detail(true);scene.add(ped.root)
      cast.push({q,ped,light,w:{id:i+1,root:ped.root,items:[],still:true,glance:0,kind,job:q.seat?{seat:q.seat,stool:false,bench:false}:null}})
    }
    bodies=cast.filter(c=>c.q.role==='owner'||!c.q.seat).map(c=>c.q.at)
  }
  function player(){
    const id=world.character??'hero'
    if(me?.id!==id){
      if(me){me.pose.kit.undress();drop(me.root)}
      const root=new T.Group(),light=lamp(),h=k.heroes.find(h=>h.id===id)??k.heroes[0]
      me={id,root,light,pose:k.hero(root,models,{...lit,...calm,...light},h.animation,h.id),w:{id:0,root,items:[]}}
      me.sit=sit(T,k.limbs,root)
      scene.add(root)
    }
    if(world.courier){
      const kit=me.pose.kit
      kit.customise(world.courier.style)
      kit.wear(world.courier.tailored??0,true)
      kit.jacketDye.copy(world.courier.jacketDye)
    }
  }
  function drop(root){
    root.removeFromParent()
    const seen=new Set();root.traverse(o=>{if(o.isMesh){seen.add(o.material);if(o.userData.personal)seen.add(o.geometry);if(o.isSkinnedMesh)seen.add(o.skeleton)}})
    for(const o of seen)o.dispose?.()
  }
  function serve(what){
    if(food){scene.remove(food);food.geometry.dispose();food=null}
    if(what){const b=new k.Batch();dish(b,what,seat.plate,O);food=b.finish(surface());if(food){food.frustumCulled=false;scene.add(food)}}
  }
  function clear(){
    serve()
    if(solid){scene.remove(solid);solid.geometry.dispose();solid=null}
    for(const m of quads){still.remove(m);m.geometry.dispose()}quads=[]
    for(const c of cast)drop(c.ped.root)
    cast=[];bodies=[];seat=meal=ordered=outlook=null;drink=0
  }
  async function build(){
    clear();had.clear();p=plan(door);hour=world.clock().hour
    globalThis.galliRoomHour=hour
    const b=new k.Batch();draw(b,p,O);shrine(b,p,O)
    solid=b.finish(surface());solid.frustumCulled=false;scene.add(solid)
    people();player();actors??=k.accessories(scene,{...lit,...calm,...lamp(),direct:{value:new T.Color(.5,.48,.44)},bounce:{value:new T.Color(.42,.4,.37)}},small)
    shine();walls()
    at=p.start.slice();heading=yaw=0;pitch=-.08;speed=0;reach=1.2;first=false;talks=past[door.id]?.talks??0
    uniforms.eyeRise.value=base;aim(0)
    await k.warm(scene,scene)
  }

  // ---- in and out ----
  function able(s){return !active&&!s.water&&!s.interior&&!s.ride&&!s.airborne&&!s.auto&&!s.onRoof&&!fight?.incapacitated()&&!world.combat.hero&&!world.combat.entry}
  let beside=null,openNow=false
  function enter(){
    const s=session.state()
    if(!beside||!able(s)||Math.hypot(s.pos[0]-beside.at[0],s.pos[1]-beside.at[1])>1.55)return false
    if(fight?.inspect().foes.length){notify('Not now. Someone is after you.',1800);return true}
    if(!openNow){notify(closed(beside),2400);audio.play('tap');return true}
    go(beside);return true
  }
  function go(d){
    door=d;active=true;phase='shut';wait=.2;k.release();k.mouse()?.free();keys.clear();prompt.hidden=true;shown=''
    stage.classList.add('travelling');audio.play('doorOpen')
  }
  async function arrive(){
    phase='build'
    try{await build()}catch(error){console.error(error);phase='';finish();notify('The door is stuck. Try another one.',2400);return}
    stage.classList.add('indoors');pad.hidden=top.hidden=bar.hidden=false;thumb.hidden=!k.touch()
    listKey='';phase='in'
    stage.classList.remove('travelling');audio.play('doorClose',{gain:.6})
    if(!k.touch()&&k.mouseLook())lock()
    const name=names[p.kind],line=hello[p.kind]
    if(p.kind!=='lodge')speak(name,line);else notify(line,3600)
  }
  function lock(){try{pad.requestPointerLock()?.catch?.(()=>{})}catch{}}
  function leave(){
    if(phase!=='in')return
    phase='leave';wait=.2
    // Let go of the mouse while this still counts as inside, or the street takes it for the pause key.
    if(document.pointerLockElement===pad)document.exitPointerLock()
    stage.classList.add('travelling');audio.play('doorOpen')
  }
  function away(){
    active=false;phase='';stage.classList.remove('indoors','travelling','atWindow')
    pad.hidden=top.hidden=bar.hidden=frame.hidden=thumb.hidden=true;keys.clear();stick=look=null
  }
  function finish(){
    clear();speak('','')
    const out=Math.atan2(door.nx,-door.nz)
    session.visit(door.at,out);world.recenter(out)
    away();k.resume();audio.play('doorClose',{gain:.6})
  }

  // ---- things to do ----
  const money=()=>jobs.money??0
  function buy(item){
    if(meal||ordered)return
    const mine=past[door.id]??={talks:0},how=spend(item,cost=>jobs.spend(cost),mine)
    if(how==='short'){speak(names[p.kind],poor);audio.play('tap');return}
    // The family feeds a guest once a visit, not for ever.
    if(!item.price)had.add(item.name)
    if(item.price&&how==='paid')audio.play('cash',{gain:.6})
    speak(p.kind==='lodge'?'Downstairs':names[p.kind],how==='gift'?gift:item.say)
    listKey=''
    if(item.sip){drink=2.6;fight?.heal(item.heal);return}
    ordered=item
    if(seat)start();else notify('Sit down, it comes to the table.',2600)
  }
  function start(){
    meal={item:ordered,t:0,given:0};ordered=null;serve(meal.item.dish);puffs();audio.play('tea',{gain:.5})
  }
  function talk(){
    const m=past[door.id]??={talks:0}
    speak(names[p.kind],chat(p.kind,p.seed%4+m.talks++));listKey=''
  }
  function takeSeat(s){
    seat=s;at=s.at.slice();heading=Math.PI-s.yaw;speed=0;listKey=''
    // Look at the table and the face, from the side with the most room.
    let best=-1
    for(let i=0;i<16;i++){const a=i*TAU/16,front=.5-.5*Math.cos(near(a,heading)),r=boom(a,-.16,2.1)+front*.8;if(r>best){best=r;yaw=a}}
    pitch=-.16;audio.play('tap',{gain:.3})
    if(ordered)start()
  }
  function rise(){
    const s=seat;seat=null;serve();if(meal){meal=null;puffs()}
    // Off the bench to where there is room to stand.
    let best=null
    for(let r=.35;r<1.1&&!best;r+=.15)for(let i=0;i<12;i++){const a=i*TAU/12,q=[s.at[0]+Math.sin(a)*r,s.at[1]+Math.cos(a)*r];if(free(p,q,bodies)){best=q;break}}
    at=settle(p,best??s.at,bodies);listKey=''
  }
  async function sleep(){
    phase='sleep';stage.classList.add('travelling')
    await new Promise(r=>setTimeout(r,k.still?0:450))
    const paid=jobs.spend(NIGHT),clock=world.clock(),with_=k.friends()?.online
    if(!with_)world.setTime(6.25,clock.mode==='paused'?'paused':'cycle',true)
    fight?.heal(100)
    try{localStorage.setItem(KEY,JSON.stringify({at:door.at,heading:Math.atan2(door.nx,-door.nz),name:door.name}))}catch{}
    try{hour=globalThis.galliRoomHour=world.clock().hour;for(const m of quads){still.remove(m);m.geometry.dispose()}quads=[];shine();walls()}catch(error){console.error(error)}
    await new Promise(r=>setTimeout(r,k.still?0:700))
    phase='in';stage.classList.remove('travelling');audio.play('temple',{gain:.35})
    notify((with_?'Rested. ':'A quarter past six. ')+(paid?'Rs '+NIGHT+' for the night. ':'The manager writes your debt on the calendar and forgets the calendar. ')+'You will find your bed here again next time.',6500)
  }
  function gaze(on){
    outlook=on?{turn:0,dip:0,photo:{eye:[0,0,0],at:[0,0,0],fov:60,hide:true,changed:true}}:null
    stage.classList.toggle('atWindow',on);frame.hidden=!on;listKey=''
    if(!on){uniforms.eyeRise.value=base;camera.fov=0}
  }
  const act=(key,label,run,note='')=>({key,label,run,note})
  function options(){
    if(phase!=='in')return []
    if(outlook)return [act('E','Back to the room',()=>gaze(false))]
    const shop=goods[p.kind]??[],order=()=>meal||ordered?[]:shop.filter(i=>(seat||p.kind!=='lodge')&&!had.has(i.name)).map(i=>act('',i.name,()=>buy(i),i.price?'Rs '+i.price:'free'))
    if(seat)return [act('E','Stand up',rise),...order(),...p.owner&&p.people.length?[act('',talks?'Talk more':'Talk',talk)]:[]]
    const out=[],d=q=>Math.hypot(at[0]-q[0],at[1]-q[1])
    if(Math.abs(at[0]-p.door.x)<p.door.w/2+.2&&p.D-at[1]<.85)out.push(act('E',p.door.inner&&p.kind==='home'?'Down the stairs':'Go out',leave))
    for(const s of p.seats)if(d(s.at)<.95&&!cast.some(c=>Math.hypot(c.q.at[0]-s.at[0],c.q.at[1]-s.at[1])<.3)){out.push(act('E','Sit down',()=>takeSeat(s)));break}
    if(p.bed&&d(p.bed)<.95)out.push(act('E','Sleep until morning',sleep,'Rs '+NIGHT))
    if(p.bowl&&d(p.bowl)<.8)out.push(act('E','Strike the bowl',()=>{audio.play('bowl',{gain:1.2});drink=0}))
    if(p.window&&Math.hypot(at[0]-p.window.at,p.D-at[1])<.95)out.push(act('E','Look out of the window',()=>gaze(true)))
    if(p.owner&&d(p.owner)<1.05){out.push(act('E','Talk',talk));if(p.kind!=='lodge')out.push(...order())}
    return out
  }
  function show(){
    const next=options(),key=next.map(o=>o.label+o.note).join('|')+k.touch()
    if(key===listKey)return
    listKey=key;list=next
    let n=0,e=false
    bar.replaceChildren(...list.map(o=>{
      o.key=o.key==='E'&&!e?(e=true,'E'):String(++n)
      const b=document.createElement('button'),label=document.createElement('span'),cap=document.createElement('kbd');b.type='button'
      cap.textContent=o.key;label.textContent=o.label;b.append(cap,label)
      if(o.note){const small=document.createElement('small');small.textContent=o.note;b.append(small)}
      b.onclick=()=>o.run();return b
    }))
  }
  function plates(){
    const m=money(),h=fight?.hp??100
    if(m===shownMoney&&h===shownHealth)return
    shownMoney=m;shownHealth=h;top.textContent='Rs '+m.toLocaleString('en')+'  ·  Health '+h
  }

  // ---- input ----
  const busy=()=>!!document.querySelector('dialog[open]')||!!k.friends()?.open
  const dirs={KeyW:[0,1],ArrowUp:[0,1],KeyS:[0,-1],ArrowDown:[0,-1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]}
  addEventListener('keydown',e=>{
    if(offer&&!active&&e.code==='Digit7'&&!e.repeat&&!busy()){e.preventDefault();offer.run();return}
    if(!active||busy()||e.ctrlKey||e.metaKey||e.altKey)return
    if(['KeyN','KeyP','Enter','Tab'].includes(e.code)&&!(e.code==='Enter'&&e.target.closest?.('#roomBtns')))return
    if(['Enter','Space'].includes(e.code)&&e.target.closest?.('#roomBtns')){e.stopImmediatePropagation();return}
    e.stopImmediatePropagation();e.preventDefault()
    if(dirs[e.code]){keys.add(e.code);return}
    if(e.key==='Shift'){keys.add('run');return}
    if(e.repeat||phase!=='in')return
    if(e.code==='Escape'){outlook?gaze(false):k.pause();return}
    if(e.code==='KeyC'){wantEye=!wantEye;return}
    const key=e.code==='KeyE'?'E':/^(Digit|Numpad)\d$/.test(e.code)?e.code.at(-1):e.code==='Space'?'E':''
    list.find(o=>key&&o.key===key)?.run()
  },true)
  addEventListener('keyup',e=>{keys.delete(e.code);if(e.key==='Shift')keys.delete('run')},true)
  addEventListener('blur',()=>{keys.clear();stick=look=null;thumb.classList.remove('on')})
  function turn(dx,dy,gain){
    if(outlook){outlook.turn=clamp(outlook.turn+dx*gain*.6,-1.05,1.05);outlook.dip=clamp(outlook.dip-dy*gain*.6,-.75,.35);outlook.photo.changed=true;return}
    yaw+=dx*gain;pitch=clamp(pitch-dy*gain,-1.05,.7)
  }
  pad.addEventListener('contextmenu',e=>e.preventDefault())
  pad.addEventListener('pointerdown',e=>{
    if(phase!=='in')return
    document.getElementById('overlay').focus({preventScroll:true})
    if(e.pointerType==='mouse'){if(document.pointerLockElement!==pad&&k.mouseLook())lock()}
    else{k.useTouch();thumb.hidden=false}
    try{pad.setPointerCapture(e.pointerId)}catch{}
    if(e.pointerType==='touch'&&!stick&&!seat&&!outlook&&e.clientX<innerWidth*.45){
      stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};thumb.style.cssText=`left:${e.clientX}px;top:${e.clientY}px;bottom:auto`;thumb.classList.add('on')
    }else look={id:e.pointerId,x:e.clientX,y:e.clientY}
  })
  pad.addEventListener('pointermove',e=>{
    if(document.pointerLockElement===pad){turn(e.movementX,e.movementY,.0023*k.mouseSpeed());return}
    if(stick?.id===e.pointerId){
      stick.dx=e.clientX-stick.x;stick.dy=e.clientY-stick.y
      const q=Math.min(1,46/(Math.hypot(stick.dx,stick.dy)||1));thumb.firstElementChild.style.transform=`translate(${stick.dx*q}px,${stick.dy*q}px)`;return
    }
    if(look?.id!==e.pointerId)return
    // As in the street: sideways one drags the picture, down is down.
    turn(look.x-e.clientX,e.clientY-look.y,.0052);look.x=e.clientX;look.y=e.clientY
  })
  const up=e=>{if(stick?.id===e.pointerId){stick=null;thumb.classList.remove('on');thumb.style.cssText='';thumb.firstElementChild.style.transform=''}if(look?.id===e.pointerId)look=null}
  pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up)
  prompt.onclick=()=>enter()

  // ---- each picture ----
  // How far back the lens can go from the head before it meets a wall or something tall.
  function boom(a,b,most){
    const c=Math.cos(b),dx=-Math.sin(a)*c,dy=-Math.sin(b),dz=Math.cos(a)*c,y0=seat?seat.h+.72:1.5
    for(let d=.15;d<=most;d+=.07){
      const x=at[0]+dx*d,y=y0+dy*d,z=at[1]+dz*d
      if(x<.17||z<.17||x>p.W-.17||z>p.D-.17||y>p.H-(p.beams?.3:.16)||y<.15)return d-.07
      for(const o of p.boxes)if(y<o.y1+.12&&y>o.y0-.12&&Math.abs(x-o.x)<o.hx+.14&&Math.abs(z-o.z)<o.hz+.14&&o.y1>.3)return Math.max(0,d-.07)
      for(const {q} of cast)if(d>.4&&y<(q.seat?1.4:1.85)&&Math.hypot(x-q.at[0],z-q.at[1])<.34)return Math.max(0,d-.07)
    }
    return most
  }
  function aim(dt){
    const room=boom(yaw,pitch,seat?1.8:1.95),near_=wantEye||room<.72
    reach=room<reach?room:reach+(room-reach)*(1-Math.exp(-dt*4))
    first=near_||reach<.72
    const c=Math.cos(pitch),y0=seat?seat.h+.72:1.5
    if(first)camera.position.set(O[0]+at[0]+Math.sin(yaw)*.09,base+(seat?seat.h+.8:EYE),O[1]+at[1]-Math.cos(yaw)*.09)
    else camera.position.set(O[0]+at[0]-Math.sin(yaw)*c*reach,base+y0-Math.sin(pitch)*reach,O[1]+at[1]+Math.cos(yaw)*c*reach)
    camera.rotation.set(pitch,-yaw,0,'YXZ')
    const fov=(first?70:62)+(camera.aspect<.85?10:0)
    if(camera.fov!==fov||camera.near!==.05){camera.fov=fov;camera.near=.05;camera.updateProjectionMatrix()}
    camera.updateMatrixWorld()
  }
  const flatGround=()=>0
  function tick(dt){
    if(phase==='shut'){
      wait-=dt;world.draw(session.state(),dt)
      if(wait<=0)arrive()
      return
    }
    if(phase==='build')return
    time+=dt;clock.value=time
    if(phase==='leave'){wait-=dt;if(wait<=0){finish();return}}
    if(outlook)out(dt)
    else inside(dt)
    show();plates()
    const c=world.clock()
    audio.update({...k.surround(door.at),dt,pos:door.at,y:0,yaw,speed,stepPhase:me.pose.stepPhase,night:c.night,hour:c.hour,indoors:outlook?.15:.8,crowd:Math.min(1,cast.length*.12),rain:world.wet,wet:0})
  }
  function out(dt){
    const o=outlook,h=Math.atan2(door.nx,-door.nz)+o.turn,y=lift(),v=o.photo,x=door.x+door.nx*.55,z=door.z+door.nz*.55
    v.eye[0]=x;v.eye[1]=y;v.eye[2]=z;v.at[0]=x+Math.sin(h)*10;v.at[1]=y+Math.tan(o.dip-(p.upstairs?.22:.03))*10;v.at[2]=z-Math.cos(h)*10
    for(const code of keys)if(dirs[code]){o.turn=clamp(o.turn+dirs[code][0]*dt*.9,-1.05,1.05);o.dip=clamp(o.dip+dirs[code][1]*dt*.6,-.75,.35);v.changed=true}
    world.draw(session.state(),dt,v)
  }
  function inside(dt){
    let x=0,y=0
    for(const code of keys)if(dirs[code]){x+=dirs[code][0];y+=dirs[code][1]}
    let pull=keys.has('run')?2.5:1.45
    if(stick){const n=Math.hypot(stick.dx,stick.dy);if(n>9){x=stick.dx/n;y=-stick.dy/n;pull=n>70?2.4:.6+Math.min(1,n/46)*.95}}
    const n=Math.hypot(x,y)
    if(n&&seat&&phase==='in'&&!meal)rise()
    const want=n&&!seat&&phase==='in'&&!drink?pull:0
    speed+=(want-speed)*(1-Math.exp(-dt*11));if(speed<.03)speed=0
    if(want){const a=yaw+Math.atan2(x,y);heading+=near(a,heading)*(1-Math.exp(-dt*13))}
    if(speed){
      const step=speed*dt,parts=Math.ceil(step/.08)||1,ox=at[0],oz=at[1]
      for(let i=0;i<parts;i++)at=settle(p,[at[0]+Math.sin(heading)*step/parts,at[1]-Math.cos(heading)*step/parts],bodies)
      const gone=Math.hypot(at[0]-ox,at[1]-oz);if(dt>0)speed=Math.min(speed,gone/dt+.25)
      // Straight out through the opening.
      if(phase==='in'&&want&&p.D-at[1]<.27&&Math.cos(heading)<-.6&&Math.abs(at[0]-p.door.x)<p.door.w/2-.05)leave()
    }
    if(drink){drink=Math.max(0,drink-dt)}
    if(meal){
      meal.t+=dt
      const all=meal.item.takes,due=Math.floor(4*Math.min(1,meal.t/all))
      if(due>meal.given){fight?.heal(meal.item.heal/4*(due-meal.given));meal.given=due}
      if(meal.t>=all){
        const was=meal.item;meal=null;serve();puffs();listKey='';audio.play('heal',{gain:.6})
        notify(was.cup?'Warm again.':'Full. That was good.',2000)
      }
    }
    // The player.
    const h=seat?Math.PI-seat.yaw:heading
    wear(me.light,...at);me.w.items.length=0
    aim(dt)
    me.pose.show(!first,null)
    me.pose([O[0]+at[0],O[1]+at[1]],0,h,speed,dt,null,yaw,flatGround,false,null,null,seat?.floor?{name:'sit',t:time,weight:1}:null)
    if(!first){
      const beat=meal?sip(meal.t,meal.item):drink?sip(2.6-drink,{sip:true}):0
      if(seat&&!seat.floor)me.sit.chair(seat.h)
      if(meal||drink)me.sit.hand(seat,meal?.item??{sip:true},beat,me.w.items)
    }
    me.root.updateMatrixWorld()
    for(const c of cast){
      const dx=at[0]-c.q.at[0],dz=at[1]-c.q.at[1],d=Math.hypot(dx,dz),toward=near(Math.atan2(dx,dz),c.q.yaw)
      c.w.glance=(c.q.look||d<1.5)&&Math.abs(toward)<1.9?clamp(toward,-1.1,1.1):0
      c.ped.pose(dt,0,2,c.w,c.q.look&&d<2.2&&c.q.task!=='sort'?'talk':c.q.task,time+c.w.id*2.3)
    }
    actors([...cast.map(c=>c.w),me.w])
    paint()
  }
  function paint(){
    uniforms.eyeRise.value=base
    renderer.info.reset()
    post.render(scene,null,null)
  }

  // ---- in the street ----
  const closed=d=>{const [a]=KINDS[d.kind].open,h=Math.floor(a),m=Math.round(a%1*60);return 'Closed. Opens at '+(h%12||12)+(m?':'+String(m).padStart(2,'0'):'')+(h<12?' am':' pm')}
  let offer=null,check=0,shown=''
  try{
    const bed=JSON.parse(localStorage.getItem(KEY)??'null')
    if(bed?.at?.length===2&&bed.at.every(Number.isFinite)&&Number.isFinite(bed.heading)&&Math.hypot(bed.at[0]-session.state().pos[0],bed.at[1]-session.state().pos[1])>60&&!index.inside(...bed.at,.3)){
      const b=el('button','bedBtn',document.getElementById('actions'));b.hidden=true;b.innerHTML='<kbd>7</kbd><span></span>'
      b.lastChild.textContent='Your room · '+String(bed.name).slice(0,40)
      const stop=()=>{b.remove();offer=null}
      offer={until:25,stop,show(){b.hidden=false},run(){stop();if(able(session.state())&&!jobs.state())k.travel(bed.at,bed.heading,String(bed.name).slice(0,60))}}
      b.onclick=offer.run
    }
  }catch{}
  // Called for every picture of the street; looks around four times a second.
  let seen=performance.now()
  function near_(s){
    const now=performance.now(),dt=Math.min(.2,(now-seen)/1000);seen=now
    if(offer){offer.show();if((offer.until-=dt)<0||s.ride)offer.stop()}
    if((check-=dt)>0)return beside
    check=.22
    hour=world.clock().hour
    street.update(s.pos,hour)
    let best=1.55;beside=null
    if(able(s))for(const d of doors){const r=Math.hypot(d.at[0]-s.pos[0],d.at[1]-s.pos[1]);if(r<best){best=r;beside=d}}
    openNow=!!beside&&isOpen(beside.kind,hour)
    const text=beside?(openNow?'Go in · ':'')+(beside.name||KINDS[beside.kind].name)+(openNow?'':' · '+closed(beside)):''
    if(text!==shown){
      shown=text;prompt.hidden=!text
      if(text){prompt.innerHTML='<kbd>E</kbd><span></span>';prompt.lastChild.textContent=text;prompt.classList.toggle('shut',!openNow)}
    }
    return beside
  }
  return {near:near_,enter,tick,leave,
    // The room as it stands, behind an open menu.
    draw(){if(outlook){outlook.photo.changed=true;world.draw(session.state(),0,outlook.photo)}else if(phase==='in'){aim(0);paint()}},
    // The 3D picture is gone: out, without a word.
    drop:away,
    get active(){return active},doors,
    // For checks: straight into a room of this kind, and what is in it.
    visit(kind){const d=doors.find(d=>d.kind===kind)??doors[+kind];if(d&&!active){session.visit(d.at,Math.atan2(-d.nx,d.nz));go(d)}return d},
    inspect:()=>({active,phase,kind:p?.kind,at:[...at],heading,yaw,pitch,first,reach,seat:!!seat,meal:meal?.item.name??null,people:cast.length,options:list.map(o=>o.key+' '+o.label),light:L&&{air:L.air}}),
    set(o){if(o.at)at=settle(p,o.at,bodies);if(o.yaw!==undefined)yaw=o.yaw;if(o.pitch!==undefined)pitch=o.pitch;if(o.seat!==undefined)takeSeat(p.seats[o.seat])},
    act:key=>list.find(o=>o.key===key||o.label===key)?.run()}
}
