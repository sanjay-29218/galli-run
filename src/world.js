import {shopSigns} from './shop-signs.js'
import {streetSurface} from './fight-ground.js'
import {bloodEffects} from './blood.js'
import {impactEffects} from './fight-fx.js'
import {sprung} from './crash.js'
import {wheelSounds} from './life-wheels.js'
import * as T from 'three'
import {rise,terrainUniforms} from './terrain.js'
import {trail} from './trail.js'
import {tihar} from './tihar.js'
import {rainSystem} from './rain.js'
import {picture} from './post.js'
import {warmGraphics,warmSubtree,prepareBlocks} from './open-gpu.js'
import {breathe,upload2DTexture} from './assets.js'
import {atmosphere,headlights} from './light.js'
import {sunlight} from './sunlight.js'
import {crowdDepthAsync} from './shadow-crowd.js'
import {createCity} from './blocks.js'
import {streetLights,occlusion,vertex,fragment} from './surfaces.js'
import {skyline} from './sky.js'
import {crowd as makeCrowd,buildCrowdList} from './people.js'
import {warmWeaves} from './skin.js'
import {cast} from './atlas-cast.js'
import {propsAsync as makePropsAsync} from './props.js'
import {createTrees} from './trees.js'
import {greenery} from './greenery.js'
import {createTrafficAsync} from './traffic.js'
import {createAircraft} from './aircraft.js'
import {typeOf,spec} from './vehicles.js'
import {createAnimals} from './animals.js'
import {streetObstacles} from './streets.js'
import {createMissionView} from './mission-view.js'
import {createPlaces} from './places.js'
import {length} from './navigation.js'
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
export const deltaAngle=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))
// Camera distance, eye height, look-ahead, aim height, vertical field of view.
const VIEWS=[
  {dist:4.7,up:2.45,ahead:5,aim:1.12,fov:57},
  {dist:2.35,up:1.72,ahead:6,aim:1.5,fov:66},
  {dist:15,up:52,ahead:5,aim:0,fov:50}
]
// The same for cars and aircraft, by their length.
const CHASE={car:l=>({dist:l*.72+3.5,up:l*.17+1.75,ahead:7,aim:1.05}),air:l=>({dist:l+5,up:4.1,ahead:12,aim:1.7})}
const HELIPADS=[[-180,256,0],[680,650,0],[4955,505,.115]],HANGAR=[4935,555,.115,1.956],SPARE=[4928.6,570.8,.115,1.956]
// `data` and `index` include the buildings the game adds to the map.
export async function createWorld(canvas,data,index,graph,profiles,art,initial){
  const {textures,models}=art
  const small=matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)<560
  // Only the HDR geometry target needs MSAA. The canvas receives a full-screen triangle.
  const renderer=art.renderer??new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
  renderer.info.autoReset=false
  // Each log query waits for the driver. page-check.mjs tests that every program links.
  renderer.debug.checkShaderErrors=false
  const scene=new T.Scene(),buildings=new T.Scene(),people=new T.Scene()
  const camera=new T.PerspectiveCamera(58,1,.15,2600)
  const distant=new T.Group()
  buildings.matrixAutoUpdate=buildings.matrixWorldAutoUpdate=false
  people.matrixAutoUpdate=people.matrixWorldAutoUpdate=false
  distant.matrixAutoUpdate=distant.matrixWorldAutoUpdate=false
  scene.add(buildings,people,distant)
  const post=picture(renderer,camera,small),beams=headlights(),pools=streetLights()
  const shadow=sunlight(renderer,small),contact=occlusion(data,index,small)
  const uniforms={...terrainUniforms,...shadow.uniforms,...beams.uniforms,...pools.uniforms,
    living:{value:textures.living},shops:{value:textures.shops},lanes:{value:textures.lanes},
    heritage:{value:textures.heritage},materials:{value:textures.materials},scans:{value:textures.ground},relief:{value:textures.relief},time:{value:0},density:{value:contact.tex},patchAt:{value:contact.at},
    hero:{value:new T.Vector2()},lens:{value:new T.Vector4()},sunPower:{value:1},
    fogColor:{value:new T.Color()},wet:{value:0},night:{value:0},sight:{value:230}}
  const ambient=new T.HemisphereLight(0xdfe9f7,0x9a8674,2.1)
  const sun=new T.DirectionalLight(0xfff0d8,2.6)
  scene.add(ambient,sun)
  const lighting=atmosphere(uniforms,ambient,sun)
  const sky=skyline(scene,profiles,textures.sky,uniforms)
  await breathe()
  // Lit models share the street's shadows and haze.
  const lit={...uniforms,cityFog:uniforms.fogColor}
  const surface=extra=>new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,...extra})
  const skylineSight={value:2600}
  const mat=surface({defines:{STREET:1}}),hazy=surface({uniforms:{...uniforms,sight:skylineSight}})
  const crops=surface({defines:{STREET:1,CROPS:1}})
  // The city's dressing extends the street shaders: only then can they be compiled.
  const city=createCity(buildings,distant,mat,data,index,small,crops,art.startTiles)
  await breathe()
  const runner=cast(people,models,lit,renderer,initial.heroId)
  const combat={hero:null,lock:null,fx:impactEffects(scene,matchMedia('(prefers-reduced-motion: reduce)').matches)}
  combat.surface=streetSurface(buildings,distant,index)
  combat.blood=bloodEffects(scene,index,combat.surface,uniforms)
  const viewBox=new T.Frustum(),projection=new T.Matrix4(),body=new T.Sphere(new T.Vector3(),1.5)
  combat.inView=(p,h)=>{
    body.center.set(p[0],h+.22+rise(p[0],p[1]),p[1])
    return viewBox.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).intersectsSphere(body)
  }
  const simCamera={position:new T.Vector3()}
  const guides=new T.Group();guides.matrixAutoUpdate=guides.matrixWorldAutoUpdate=false;scene.add(guides)
  const route=trail(guides,data.nodes,index)
  let paint,planes=[],jobs=null,friends
  // Tier 2 actors arrive in small slices right after frame 1.
  const crowdList=[]
  let furnish=null,green=null,forest=null,crowd=null,silhouettes=null,traffic=null,air=null,animals=null,signs=null,famous=null,markers=null,rain=null
  let dirtyBuildings=false,crowdFirst=true,initialDraw=true
  const crowdApi={all:()=>crowdList,near:(x,z,out=[])=>crowd?crowd.near(x,z,out):out,busy:(x,z)=>crowd?crowd.busy(x,z):0,play:(...a)=>crowd?.play(...a)}
  await breathe()
  const warmup=warmGraphics(renderer,scene,camera,[mat,hazy,crops],textures,()=>post.warm(),()=>shadow.warm(buildings,people),art.preupload)
  await breathe()
  await Promise.all([warmup.initial(),prepareBlocks(city,camera,small,initial),contact.warm(initial.state.pos)])
  await warmup.finish([contact.tex])
  let hydrating=null
  function hydrate(fast=false){
    return hydrating??=(async()=>{
      // Work until three quarters of the picture's time is gone, game included, and at least 3 ms.
      let until=performance.now()+3,beat=16.7,shown=0
      const nextFrame=fast?breathe:()=>new Promise(r=>requestAnimationFrame(t=>setTimeout(()=>{
        if(shown&&t-shown>4)beat=Math.min(beat,t-shown)
        shown=t;until=Math.max(performance.now()+3,t+beat*.75);r()
      },0)))
      const pace=fast?breathe:async()=>{if(performance.now()>until)await nextFrame()}
      const warm=(g,sh)=>warmSubtree(renderer,scene,camera,g,sh,warmup.known,pace)
      const loadBatch=async names=>{for(const n of names){await nextFrame();await art.loadModel(n)}}
      const focus=()=>lastP[0]<1e9?lastP:initial.state.pos
      await nextFrame()
      // 0. Finish full 640 m ambient-occlusion patch in tiny slices.
      await contact.finishWarm(initial.state.pos,pace)
      // 1. Props & bikes around Kasthamandap first.
      await loadBatch(['moto','cycle','scooter','cargo','cart','cloth','pottery','fruit','sack','pots','flowers'])
      await nextFrame()
      runner.warmBikes()
      await warm(runner.root,g=>shadow.warm(null,g))
      await nextFrame()
      const propGroup=new T.Group();propGroup.matrixAutoUpdate=propGroup.matrixWorldAutoUpdate=false
      const madeFurnish=await makePropsAsync(propGroup,models,lit,data,index,small,pace,focus())
      await pace()
      madeFurnish.update(focus(),0)
      await warm(propGroup,g=>shadow.warm(g,null))
      buildings.add(propGroup);furnish=madeFurnish;dirtyBuildings=true
      // 2. Trees & greenery.
      await nextFrame()
      const trees=await art.loadTrees()
      for(const tex of [trees.bark,trees.modelsTex,trees.leaves]){await nextFrame();await upload2DTexture(renderer,tex,nextFrame);warmup.known.add(tex)}
      await nextFrame()
      const treeGroup=new T.Group();treeGroup.matrixAutoUpdate=treeGroup.matrixWorldAutoUpdate=false
      const madeGreen=greenery(data,index),madeForest=createTrees(treeGroup,trees,lit,small)
      const [fx,fz]=focus(),gRange=(small?430:600)+3
      for(let i=Math.floor((fx-gRange)/64);i<=Math.floor((fx+gRange)/64);i++)for(let j=Math.floor((fz-gRange)/64);j<=Math.floor((fz+gRange)/64);j++){
        const dx=Math.max(0,Math.abs(i*64+32-fx)-32),dz=Math.max(0,Math.abs(j*64+32-fz)-32)
        if(dx*dx+dz*dz<=gRange*gRange){madeGreen.source(i,j);await pace()}
      }
      await pace()
      madeForest.update(focus(),camera,0,madeGreen.source)
      await warm(treeGroup,g=>shadow.warm(g,null))
      buildings.add(treeGroup);green=madeGreen;forest=madeForest;dirtyBuildings=true
      // 3. Pedestrians & batched depth shadows.
      await loadBatch(['male','female','C01','C02','C03','C04','F02','F03','F05','F06','F08','F14','M02','M03','M05','M07','M08','M14','M15','M17'])
      await warmWeaves(pace)
      const crowdGroup=new T.Group();crowdGroup.matrixAutoUpdate=crowdGroup.matrixWorldAutoUpdate=false
      await buildCrowdList(crowdGroup,models,lit,small?32:60,crowdList,pace)
      await nextFrame()
      const sigHits=[]
      const treeNear=(x,z,hits)=>{const g=green?green.near(x,z,hits):hits;return traffic?traffic.signals.near(x,z,g):g}
      treeNear.hit=(x,z,r)=>{
        if(green?.hit(x,z,r))return true
        if(traffic){
          sigHits.length=0;traffic.signals.near(x,z,sigHits)
          for(let i=0;i<sigHits.length;i++){const h=sigHits[i];if((h[0]-x)**2+(h[1]-z)**2<(h[2]+r)**2)return true}
        }
        return false
      }
      const clutterNear=(x,z)=>furnish?furnish.near(x,z):[]
      clutterNear.hit=(x,z,r)=>furnish?furnish.clutterHit(x,z,r):false
      const madeCrowd=makeCrowd(crowdGroup,models,lit,index,graph.edges,data.nodes,small?32:60,
        treeNear,()=>traffic?.inspect()??[],(...a)=>traffic?traffic.signals.walk(...a):true,clutterNear,crowdList)
      const madeSilhouettes=await crowdDepthAsync(renderer,crowdGroup,crowdList,pace,lit,warmup.known)
      await warm(crowdGroup,g=>shadow.warm(null,g))
      people.add(crowdGroup);crowd=madeCrowd;silhouettes=madeSilhouettes;crowdFirst=initial.menu?.()?true:'late'
      // 4. Traffic (near _0 meshes cast shadows in people; _1/_2 & shade live in scene).
      await nextFrame()
      const signsTex=await art.loadTexture('car-signs')
      await nextFrame()
      await upload2DTexture(renderer,signsTex,nextFrame);warmup.known.add(signsTex)
      await nextFrame()
      await art.loadModel('car-fleet')
      await nextFrame()
      const trafficFar=new T.Group(),trafficGroup=new T.Group()
      trafficFar.matrixAutoUpdate=trafficFar.matrixWorldAutoUpdate=false
      trafficGroup.matrixAutoUpdate=trafficGroup.matrixWorldAutoUpdate=false
      trafficFar.add(trafficGroup)
      const madeTraffic=await createTrafficAsync(trafficGroup,{textures,models,camera:simCamera,data},lit,index,graph,data.nodes,small,pace)
      if(green)green.posts=madeTraffic.signals.all
      const bodies=[]
      madeTraffic.people=(x,z)=>{bodies.length=0;const list=crowd?crowd.near(x,z,bodies):bodies;return animals?animals.near(x,z,list):list}
      await warm(trafficFar,g=>g===trafficGroup?shadow.warm(null,g):null)
      scene.add(trafficFar);people.add(trafficGroup);traffic=madeTraffic
      // 5. Animals, aircraft, shop signs, far places, mission markers, rain.
      await nextFrame()
      await art.loadModel('animal-valley')
      await nextFrame()
      const animalGroup=new T.Group();animalGroup.matrixAutoUpdate=animalGroup.matrixWorldAutoUpdate=false
      const madeAnimals=createAnimals(animalGroup,models,lit,index,small)
      await warm(animalGroup,g=>shadow.warm(null,g))
      people.add(animalGroup);animals=madeAnimals
      await nextFrame()
      const airGroup=new T.Group()
      const madeAir=createAircraft(airGroup,lit,{ground:(x,z)=>index.raised(x,z)??0},small)
      await madeAir.placeAsync([...HELIPADS.map(([x,z,y],i)=>({kind:'heli',x,z,y:Math.max(y,index.level(x,z)),turn:i*1.9+.4})),{kind:'plane',x:HANGAR[0],z:HANGAR[1],y:HANGAR[2],turn:HANGAR[3]}],pace)
      await madeAir.warmTraffic(pace)
      await warm(airGroup)
      scene.add(airGroup);air=madeAir
      await nextFrame()
      const signsGroup=new T.Group();signsGroup.matrixAutoUpdate=signsGroup.matrixWorldAutoUpdate=false
      const madeSigns=shopSigns(signsGroup,data,lit,small)
      await warm(signsGroup)
      scene.add(signsGroup);signs=madeSigns
      await nextFrame()
      const placeNear=new T.Group(),placeFar=new T.Group()
      placeNear.userData.places=true
      placeNear.matrixAutoUpdate=placeNear.matrixWorldAutoUpdate=false
      placeFar.matrixAutoUpdate=placeFar.matrixWorldAutoUpdate=false
      const madeFamous=createPlaces(placeNear,placeFar,mat,hazy,small,index)
      while(madeFamous(focus(),false,true))await pace()
      await warm(placeNear,g=>shadow.warm(g,null))
      await warm(placeFar)
      buildings.add(placeNear);distant.add(placeFar);famous=madeFamous;dirtyBuildings=true
      await nextFrame()
      const markerGroup=new T.Group();markerGroup.matrixAutoUpdate=markerGroup.matrixWorldAutoUpdate=false
      const madeMarkers=createMissionView(markerGroup,{uniforms,small})
      await warm(markerGroup)
      guides.add(markerGroup);markers=madeMarkers
      await nextFrame()
      const rainGroup=new T.Group();rainGroup.matrixAutoUpdate=rainGroup.matrixWorldAutoUpdate=false
      const madeRain=rainSystem(rainGroup,uniforms,small)
      await warm(rainGroup)
      scene.add(rainGroup);rain=madeRain
      // 6. Background preload of remaining hero outfits for Settings & portraits.
      await loadBatch(['hero','heroHood','heroDenim'])
    })()
  }
  const HERO_ANIM={hero:'male',heroHood:'female',heroDenim:'male'}
  const hasHero=id=>Boolean(models[id]&&models[HERO_ANIM[id]??'male'])
  async function ensureHero(id){
    const anim=HERO_ANIM[id]??'male'
    await Promise.all([art.loadModel(id),art.loadModel(anim)])
  }
  let yaw=-1.07,orbit=0,pitch=0,mode=0,zoom=1,width=1,height=1,ratio=1,load=true,base=-1.07,reach=1,slide=0
  let lastP=[Infinity,Infinity],lastYaw=7,lastZoom=-1,first=true,elapsed=0,hold=null,clear=1,eye=0,looked=-9,rush=0,smashed=0
  // How far the city is drawn and how far one can see. Both grow with height.
  let range=0,quality=0
  let festival
  function view(){
    range=(small?330:640)+Math.min(small?250:900,Math.max(0,eye-4)*(small?4:11))
    uniforms.sight.value=range*1.04*clear;skylineSight.value=2600*clear
  }
  view()
  function resize(w,h,scale){
    width=w;height=h;ratio=scale
    renderer.setPixelRatio(scale);renderer.setSize(w,h,false);post.resize(quality)
    camera.aspect=w/h;camera.fov=VIEWS[mode].fov+(w/h<.85?9:0);camera.updateProjectionMatrix()
    load=true
  }
  const proj=new T.Vector3(),ray=new T.Raycaster()
  function project(p,h=.116+foot,checkWalls=false){
    if(checkWalls){
      const dx=p[0]-camera.position.x,dz=p[1]-camera.position.z,d=Math.hypot(dx,dz)
      if(d>32||d>.2&&clearance(p,dx/d,dz/d,d,.045)<1)return null
    }
    proj.set(p[0],h+rise(...p),p[1]).project(camera)
    if(proj.z>1||proj.z< -1)return null
    return [(1+proj.x)*width*.5,(1-proj.y)*height*.5,proj.z]
  }
  function unproject(x,y){
    ray.setFromCamera({x:x/width*2-1,y:1-y/height*2},camera)
    // First visible intersection rather than a horizontal plane through
    // the courier. Include the separate temple stairs and raised platforms.
    function clearanceAt(t){
      ray.ray.at(t,proj)
      return proj.y-rise(proj.x,proj.z)-(index.raised(proj.x,proj.z)??0)
    }
    let a=0
    while(a<range){
      let b=a+Math.min(8,.35+a*.035)
      if(clearanceAt(b)<=0){
        for(let j=0;j<14;j++){
          const m=(a+b)*.5
          if(clearanceAt(m)>0)a=m
          else b=m
        }
        ray.ray.at(b,proj)
        return [proj.x,proj.z]
      }
      a=b
    }
    return null
  }
  let foot=0
  // Share of the wanted distance that is free of walls behind the courier.
  function clearance(p,dx,dz,dist,wide=.24){
    const steps=Math.ceil(dist/.2)
    for(let i=2;i<=steps;i++){
      const d=dist*i/steps
      if(index.inside(p[0]-dx*d,p[1]-dz*d,wide))return Math.max(.2,(d-.25)/dist)
    }
    return 1
  }
  // In a narrow lane the straight view back often ends at a house corner. Look for a
  // clearer line a little to either side and swing round to it.
  let swing=0,wish=0,looks=0,steady=false
  function whisker(p,dist,riding,dt){
    if(looks++%4===0){
      const last=wish,score=o=>clearance(p,Math.sin(yaw+o),-Math.cos(yaw+o),dist,Math.abs(o)<.01?.5:.62)-Math.abs(o)*.42-Math.abs(o-last)*.12
      const straight=score(0);wish=0
      if(straight<.97){
        let best=straight+.06
        for(const o of riding?[.22,-.22,.44,-.44,.7,-.7]:[.2,-.2,.4,-.4]){const s=score(o);if(s>best){best=s;wish=o}}
      }
    }
    swing+=(wish-swing)*(1-Math.exp(-dt*3.2))
    if(Math.abs(swing)<.001)swing=0
  }
  // Step sideways when a wall crowds one side of the lens.
  function ease(x,z,dx,dz){
    const near=s=>{for(let o=.35;o<1.5;o+=.23)if(index.inside(x-dz*s*o,z+dx*s*o,.05))return o;return 1.5}
    return clamp((near(1)-near(-1))*.42,-.5,.5)
  }
  function aim(p,dt,ride){
    // The faster the ride, the wider and further back the view.
    rush+=((ride?.18+Math.min(1,Math.abs(ride.v)/24):0)-rush)*(1-Math.exp(-dt*3))
    const fov=VIEWS[mode].fov+(width/height<.85?9:0)+(mode<2?rush*13:0)
    if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix()}
    const type=ride?.type==='air'?'air':ride?.type==='car'?'car':null
    const own=type&&mode<2&&CHASE[type](type==='air'?7:spec(ride.kind).length),shape=own&&mode===1?{...own,dist:own.dist*.74,up:own.up*.8}:own
    const v=shape||VIEWS[mode],high=type==='air'?clamp(ride.agl/40,0,1):0,dist=v.dist*zoom+(mode<2?rush*.7:0)
    if(mode<2&&!high)whisker(p,dist,!!ride,dt)
    else swing=wish=0
    const dx=Math.sin(yaw+swing),dz=-Math.cos(yaw+swing)
    let up=v.up*zoom,back=dist,ahead=v.ahead*zoom
    if(mode<2){
      const free=high?1:clearance(p,dx,dz,dist)
      // Close in at once, ease back out.
      reach=free<reach?free+(reach-free)*Math.exp(-dt*22):reach+(free-reach)*(1-Math.exp(-dt*2.6))
      back=dist*reach
      slide+=(ease(p[0]-dx*back,p[1]-dz*back,dx,dz)-slide)*(1-Math.exp(-dt*4))
      // With a wall right behind, stay under the eaves and look down, so the
      // player stays in view.
      const tight=clamp((.75-reach)/.5,0,1)
      up+=(1-reach)*.55+high*1.6;up=clamp(up+(2.05-up)*tight+pitch*(3+high*5)*(1-tight*.6),high?-6:.5,type?13:7)
      ahead*=1-tight*.84
    }
    if(mode===2)slide=0
    let cx=p[0]-dx*back-dz*slide,cz=p[1]-dz*back+dx*slide
    // Check the actual (slid) ray. In a gateway the camera must duck
    // before the lintel reaches the lens and close in at a bend.
    if(mode<2&&!high&&index.nearOpening(...p)){
      const vx=cx-p[0],vz=cz-p[1],n=Math.ceil(back/.35)
      for(let i=0;i<=n;i++){
        const x=p[0]+vx*i/n,z=p[1]+vz*i/n
        const cap=index.ceiling(x,z)
        if(cap!==null)up=Math.min(up,cap-foot-.21)
        if(i&&index.inside(x,z,.17)){
          cx=p[0]+vx*(i-1)/n;cz=p[1]+vz*(i-1)/n
          break
        }
      }
    }
    // Raised ground behind the player lifts the camera with it.
    const y=Math.max(foot+up,mode<2?(index.raised(cx,cz)??0)+.7:0,type==='air'?(index.roof(cx,cz)??0)+1.2:0)
    camera.position.set(cx,y+rise(cx,cz),cz)
    // Follow the grade with a longer baseline than the chase boom. Avoid
    // sudden changes of pitch as the player crosses a grid diagonal.
    const slope=(rise(p[0]+dx*24,p[1]+dz*24)-rise(p[0]-dx*24,p[1]-dz*24))/48
    camera.lookAt(p[0]+dx*ahead,foot+v.aim-pitch*2.4-high*2.2+rise(...p)+ahead*slope*(1-high),p[1]+dz*ahead)
  }
  function look({eye:[x,y,z],at:[u,h,v]}){
    camera.position.set(x,y+rise(x,z),z)
    camera.lookAt(u,h+rise(u,v),v)
  }
  const focusBuf=[0,0,0],trafficPlayer={kind:'',pos:null,heading:0,speed:0,radius:.4,back:false}
  const crowdRider={speed:0,dir:[0,0]},animalCond={hour:12,rain:0,night:0,ride:null,speed:0,noise:null}
  function draw(state,dt,photo){
    // A frozen photograph needs no GPU work once the city has streamed in.
    if(photo&&!dt&&!load&&!photo.changed)return
    renderer.info.reset()
    const {pos:p,dir,heading,speed,moving,auto,ride}=state
    foot+=(state.y-foot)*(first?1:1-Math.exp(-dt*12));elapsed+=dt;uniforms.time.value=elapsed
    const blend=1-Math.exp(-dt*3.4)
    if(photo){
      if(photo.changed){load=true;photo.changed=false}
    }else if(ride){
      // Chase: swing in behind the bike, but let the player look around.
      base+=orbit;orbit=0
      if(elapsed-looked>1.3){
        const k=1-Math.exp(-dt*(1.1+Math.min(speed,12)*.3))
        base+=deltaAngle(heading,base)*k;pitch*=Math.exp(-dt*1.5)
      }
    }else if(auto){
      if(dir!==null)base+=deltaAngle(dir,base)*blend
      if(moving&&!hold)orbit*=Math.exp(-dt*.55)
    }else{
      // The player steers. Swing gently behind a turn, never while they look
      // around, and not at all when they walk toward the camera.
      base+=orbit;orbit=0
      const turn=deltaAngle(dir,base)
      if(combat.lock!=null&&!steady&&elapsed-looked>1.1)base+=deltaAngle(combat.lock,base)*(1-Math.exp(-dt*2.2))
      else if(moving&&!steady&&elapsed-looked>1.1&&Math.abs(turn)<2.2)base+=Math.sin(turn)*Math.min(.85,speed*.2)*dt
    }
    if(!photo)yaw+=deltaAngle(base+orbit,yaw)*(first?1:1-Math.exp(-dt*8))
    if(photo){
      look(photo)
      if(camera.fov!==photo.fov){camera.fov=photo.fov;camera.updateProjectionMatrix()}
    }else if(hold&&hold.eye){
      look(hold)
    }else aim(p,first?1:dt,ride)
    if(combat.fx.active&&!photo)combat.fx.draw(dt,hold?null:camera)
    if(hold?.eye){focusBuf[0]=hold.eye[0];focusBuf[1]=hold.eye[2];focusBuf[2]=index.raised(hold.eye[0],hold.eye[2])??0}
    else{focusBuf[0]=p[0];focusBuf[1]=p[1];focusBuf[2]=state.y}
    const focus=focusBuf
    uniforms.eyeRise.value=rise(camera.position.x,camera.position.z)
    const altitude=camera.position.y-uniforms.eyeRise.value
    simCamera.position.copy(camera.position).y=altitude
    if(Math.abs(altitude-eye)>2){eye=altitude;view();load=true}
    clear=lighting.tick(dt,elapsed);view()
    contact.update(focus)
    sky.group.position.copy(camera.position)
    uniforms.hero.value.set(p[0],p[1])
    // Trees and people between the lens and the player dissolve.
    uniforms.lens.value.set(p[0],foot+1.15+rise(...p),p[1],photo||hold?.eye||mode===2?0:ride?.type==='car'?spec(ride.kind).length*.5+spec(ride.kind).height*.6:ride?.type==='air'?4:.8)
    camera.updateMatrixWorld()
    const hadLoad=load,jumped=length(lastP,focus)>60
    if(load||length(lastP,focus)>2.6||Math.abs(deltaAngle(yaw+swing,lastYaw))>.038||lastZoom!==zoom){
      // Avoid feeding a slow frame back into the next streaming budget.
      load=city.update(camera,focus,first&&!initialDraw&&(Boolean(hold?.eye)||jumped),range,jumped&&!initialDraw?120:2.2)
      lastYaw=yaw+swing;lastP=[focus[0],focus[1]];lastZoom=zoom
    }
    if(!photo&&ride&&ride.type!=='air'&&speed>2.6&&furnish){
      const vx=Math.sin(ride.course)*ride.v,vz=-Math.cos(ride.course)*ride.v
      smashed+=furnish.smash(p[0]+Math.sin(heading)*.6,p[1]-Math.cos(heading)*.6,vx,vz)
    }
    if(!photo&&ride?.type==='car'&&speed>.2&&furnish)smashed+=furnish.shove(ride,spec(ride.kind))
    const m0=furnish?.update(focus,dt),m1=famous?.(focus,first||jumped),m2=forest?.update(focus,camera,dt,green.source)
    const moved=Boolean(m0||m1||m2||dirtyBuildings)
    dirtyBuildings=false
    const hero=runner.pose,aboard=photo?.hide||ride&&ride.type!=='bike'&&ride.kind!=='taxi'
    hero.show?.(!aboard)
    if(!aboard){
      hero(p,Math.max(state.y,index.level(...p)),heading,speed,dt,sprung(ride),yaw,index.level,state.airborne,ride?null:combat.hero,combat.shoulder)
      friends?.gesture(runner.root)
      runner.root.updateMatrixWorld()
    }
    traffic?.player(!photo?.hide&&ride?.type==='car'?{...sprung(ride),colour:paint}:null)
    let who=null
    if(!(ride?.type==='air'||hold?.eye)){
      trafficPlayer.kind=ride?ride.kind:'walk';trafficPlayer.pos=p;trafficPlayer.heading=heading;trafficPlayer.speed=speed;trafficPlayer.back=!!ride&&ride.v<-.02
      who=trafficPlayer
    }
    friends?.draw(focus)
    traffic?.update(focus,yaw,dt,who,friends?.cars)
    air?.fly(!photo?.hide&&ride?.type==='air'?ride:null,dt)
    planes=air?.traffic(dt,focus,elapsed,camera)??[]
    const {hour}=lighting.clock()
    signs?.(focus,hour)
    if(crowd){
      let cr=null
      if(ride){crowdRider.speed=speed;crowdRider.dir[0]=Math.sin(ride.course);crowdRider.dir[1]=-Math.cos(ride.course);cr=crowdRider}
      crowd.update(focus,yaw,dt,crowdFirst||first,hold?.eye||mode===2?null:camera.position,cr,hour,furnish?.vendors,state,photo?null:combat)
      crowdFirst=false
    }
    if(animals){
      animalCond.hour=hour;animalCond.rain=uniforms.wet.value;animalCond.night=uniforms.night.value
      animalCond.ride=ride;animalCond.speed=speed;animalCond.noise=traffic?.sounds(p)??[]
      animals.update(focus,simCamera,dt,animalCond)
    }
    const refreshLights=moved||hadLoad&&!load
    pools.update(buildings,focus,refreshLights,uniforms.night.value)
    const lamps=traffic?.inspect()??[]
    beams.follow(friends?.lights.length?lamps.concat(friends.lights):lamps,focus,photo?.hide?null:ride,state.y,ride?.type==='car'?spec(ride.kind).length*.5:.82,uniforms.night.value)
    post.mark()
    shadow.refresh(buildings,people,focus,refreshLights,true,silhouettes,quality)
    post.mark('shadows')
    guides.visible=!photo
    if(!photo)route(state)
    if(jobs&&!photo&&markers)markers.update(jobs.state(),jobs.list(),camera,dt,index.level)
    if(festival&&!festival.update(camera,dt))festival=null
    rain?.();city.cull(camera,crowdList);silhouettes?.beginColor?.(camera)
    try{post.render(scene)}finally{silhouettes?.endColor?.();city.restore()}
    first=false;initialDraw=false
  }
  return {
    scene,draw,resize,project,unproject,combat,crowd:crowdApi,cars:()=>traffic?.inspect()??[],hydrate,hasHero,ensureHero,
    setFriends(view){
      friends=view
      view?.attach({people,models,lit,camera,level:index.level,project,plane:kind=>air?.model(kind),
        warm:root=>warmSubtree(renderer,scene,camera,root,g=>shadow.warm(null,g),new Set(warmup.known))})
    },
    quality(level){quality=level;post.resize(level)},
    setTihar(on){
      if(on)festival??=tihar(scene,data,index,uniforms,small)
      if(festival)festival.on=on
    },
    get stepPhase(){return runner.pose.stepPhase},
    setHero:runner.setHero,portrait:runner.portrait,get character(){return runner.id},
    setTime:lighting.setTime,setWeather:lighting.setWeather,clock:lighting.clock,
    restoreSky(snapshot,preset){
      lighting.setTime(snapshot.hour,snapshot.mode,true)
      lighting.setWeather(snapshot,true);lighting.setWeather(preset)
      // Rain may have stopped while the pavement is still drying.
      if(uniforms.damp)uniforms.damp.value=snapshot.damp
    },
    setHeadlights:beams.setHeadlights,sharpen:post.sharpen,inspectLight:post.inspect,
    // The mouse turns the view at once; a finger or a drag lets it glide after.
    orbit(dx,dy=0,direct=false){orbit+=dx;if(direct)yaw+=dx;looked=elapsed;pitch=clamp(pitch+dy,-2,1.1);load=true},
    // With the mouse in hand the view never swings behind the walker by itself.
    set steady(on){steady=on},
    adjustZoom(delta){zoom=clamp(zoom*delta,.6,2.2);load=true},
    view(i){mode=i;orbit=0;pitch=0;zoom=1;reach=1;resize(width,height,ratio)},
    obstacles(x,z,riding){
      const hits=furnish?furnish.near(x,z,riding):[]
      if(!riding&&crowd)crowd.near(x,z,hits)
      if(green)green.near(x,z,hits)
      if(traffic)traffic.near(x,z,hits)
      hits.push(...streetObstacles(x,z))
      return animals?animals.near(x,z,hits):hits
    },
    set jobs(q){jobs=q},
    busy:(x,z)=>crowdApi.busy(x,z),people:()=>crowdList,clutter:(x,z)=>furnish?furnish.near(x,z).some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]):false,shoo:(x,z,heading)=>animals?.shoo?.(x,z,heading),honk:()=>crowd?.honk(),
    // The closest thing one can get into: {name, x, z, turn, y, colour}.
    bike(x,z){
      const b=furnish?.ride(x,z);if(b)return b
      const c=traffic?.board(x,z);if(c)return c
      const a=air?.near(x,z);return a?{name:a.kind,x:a.x,z:a.z,y:a.y,turn:Math.PI-a.turn,item:a}:null
    },
    take(b){const type=typeOf(b.name);if(type==='bike')furnish?.take(b);else if(type==='car'){paint=b.colour;traffic?.take(b)}else air?.take(b.item)},
    park(kind,x,z,turn,y=0,fallen=0){const type=typeOf(kind);if(type==='bike')furnish?.park(kind,x,z,turn,fallen);else if(type==='car')traffic?.park(kind,x,z,Math.PI-turn,paint);else air?.park(kind,x,z,y,Math.PI-turn)},
    // The closest empty pad for an aircraft: [x, z, y, heading]. Null when all are taken.
    home(kind,[x,z]){
      const pads=kind==='plane'?[HANGAR,SPARE]:HELIPADS.map(([u,v,y])=>[u,v,Math.max(y,index.level(u,v)),.4])
      const far=([u,v])=>Math.hypot(u-x,v-z)+(v===SPARE[1]?1e5:0)
      return pads.filter(([u,v])=>!air?.near(u,v)).sort((a,b)=>far(a)-far(b))[0]??null
    },
    // For the sound: vehicles and aircraft around, and what happened since the last call.
    around:p=>({traffic:traffic?.sounds(p)??[],aircraft:planes,signals:traffic?.signals.all??[],tihar:!!festival?.on,flash:uniforms.flash.value,rain:uniforms.wet.value}),happened:()=> (traffic?.events()??[]).concat(animals?.events()??[],wheelSounds()),
    // Things knocked over since the last call.
    smashes(){const n=smashed;smashed=0;return n},
    recenter(dir){base=dir;orbit=0},
    // Turn the camera toward a place, for arrivals.
    face(p,[x,z]){base=Math.atan2(x-p[0],p[1]-z);orbit=0;pitch=0},
    reset(){first=true;yaw=base=-1.07;orbit=pitch=0;zoom=1;mode=0;load=true;resize(width,height,ratio)},
    // Free camera for checks: fixed eye and target in metres.
    inspect(eye,at){hold=eye?{eye,at}:null;first=true;load=true},
    // The same camera in motion. Only taking off and landing start the view afresh.
    fly(eye,at,turned){
      if(!eye||!hold?.eye){hold=eye?{eye,at}:null;first=load=true;return}
      hold.eye=eye;hold.at=at;if(turned)load=true
    },
    get yaw(){return yaw},get mode(){return mode},
    get pending(){return true},
    stats:()=>({...city.stats(),calls:renderer.info.render.calls,tris:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs.length,scale:ratio})
  }
}
