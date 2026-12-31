import {three} from './three-kit.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {expressivePose} from './life-pose.js'
import {dress,wardrobe} from './skin.js'
import {rider} from './rider.js'
/*city*/import {pokhara} from './city.js'
import {loadHills} from './pokhara/hills/load.js'
import eastern from '../data/pokhara/lakes.js'
/*end*//*city*/import {tripView} from './pokhara/trip-view.js'
import {wheelsWarm} from './pokhara/wheels-warm.js'
import {loadLife} from './pokhara/life/load.js'
/*end*/import {mapUniforms,paintMap} from './far-map.js'
import {airfield} from './land-verge.js'
import {Q,recipe,choose,room,furnished,gpuName} from './quality.js'
import {depthFirst,paysOff} from './depth-first.js'
import {cityMaterial,citySurface} from './quality-shaders.js'
import {shopSigns,namedShops} from './shop-signs.js'
import {upgradeSurfaces} from './hd.js'
import {streetSurface} from './fight-ground.js'
import {bloodEffects} from './blood.js'
import {impactEffects} from './fight-fx.js'
import {overRoof} from './lens.js'
import {sprung} from './crash.js'
import {handling} from './handling.js'
import {cricket} from './cricket.js'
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
import {sunlight,receiveCityShadows} from './sunlight.js'
import {crowdDepthAsync} from './shadow-crowd.js'
import {createCity} from './blocks.js'
import {loadSwimming} from './swim-pack.js'
import {createWater} from './water.js'
import {streetLights,occlusion,vertex,fragment} from './surfaces.js'
import {skyline} from './sky.js'
import {crowd as makeCrowd,buildCrowdList,warmCourier,figure} from './people.js'
import {warmWeaves} from './skin.js'
import {cast} from './atlas-cast.js'
import {propsAsync as makePropsAsync} from './props.js'
import {createTrees} from './trees.js'
import {craftRoom} from './craft-room.js'
import {airspace} from './flight-space.js'
import {airView} from './flight.js'
import {loadGreenery} from './greenery.js'
import {createTrafficAsync,shape as vehicle} from './traffic.js'
import {loadCabin} from './rider.js'
import {typeOf,spec} from './vehicles.js'
import {createAnimals} from './animals.js'
import {streetObstacles} from './streets.js'
import {loadLanes} from './lanes.js'
import {loadEvents} from './events/load.js'
import {createMissionView} from './mission-view.js'
import {createPlaces} from './places.js'
import {loadCivic} from './places/civic.js'
import {loadCourts} from './places/ktm.js'
import {X as towerX,Z as towerZ,radial,BASE,DECK} from './insides/dharahara.js'
import {loadInsides} from './insides/load.js' // INSIDES
import {inParts} from './parts.js'
import {length} from './navigation.js'
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
export const deltaAngle=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))
// Camera distance, eye height, look-ahead, aim height, vertical field of view.
const VIEWS=[
  {dist:4.7,up:2.45,ahead:5,aim:1.12,fov:57},
  {dist:2.35,up:1.72,ahead:6,aim:1.5,fov:66},
  {dist:15,up:52,ahead:5,aim:0,fov:50},
  {fov:76}
]
// The same for cars and aircraft, by their length.
const CHASE={car:l=>({dist:l*.72+3.5,up:l*.17+1.75+(l>6?1.6:0),ahead:7,aim:l>6?2:1.05}),air:l=>({dist:l+5,up:4.1,ahead:12,aim:1.7})}
const HELIPADS=/*city*/globalThis.POKHARA?[[202,620,0],[749,1367,0],[2985,-317,0]]:/*end*/[[-180,256,0],[680,650,0],[4955,505,.115]],HANGAR=/*city*/globalThis.POKHARA?[4520,2520,0,2]:/*end*/[4935,555,.115,1.956],SPARE=/*city*/globalThis.POKHARA?[4565,2545,0,2]:/*end*/[4928.6,570.8,.115,1.956]
// `data` and `index` include the buildings the game adds to the map.
const WORKSHOPS=/^(?!.*(mobile|obile |phone|watch|electr|comput|laptop|office|shoe|bank|college|school|driving|iron|metal|grill|furniture|honda|yamaha|bajaj|suzuki|toyota|hyundai|mahindra|enfield|apollo)).*(\bmotor|\bauto|garage|workshop|repair|tyre|tire|puncture|servic(e|ing) cent|two.?wheeler|ग्यारेज|मोटर|वर्कशप|पञ्चर)/i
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
  const night={value:0},post=picture(renderer,camera,small,night),beams=headlights(),pools=streetLights(data,index)
  const shadow=sunlight(renderer,small),contact=occlusion(data,index,small)
  const uniforms={...terrainUniforms,...shadow.uniforms,...beams.uniforms,...pools.uniforms,
    living:{value:textures.living},shops:{value:textures.shops},lanes:{value:textures.lanes},
    heritage:{value:textures.heritage},materials:{value:textures.materials},scans:{value:textures.ground},relief:{value:textures.relief},time:{value:0},...mapUniforms(textures.ground.userData.spare),density:{value:contact.tex},patchAt:{value:contact.at},
    hero:{value:new T.Vector2()},lens:{value:new T.Vector4()},sunPower:{value:1},
    fogColor:{value:new T.Color()},wet:{value:0},night,sight:{value:230}}
  const ambient=new T.HemisphereLight(0xdfe9f7,0x9a8674,2.1)
  const sun=new T.DirectionalLight(0xfff0d8,2.6)
  scene.add(ambient,sun)
  const lighting=atmosphere(uniforms,ambient,sun)
  const solid=depthFirst(renderer,[buildings,distant]);solid.share(uniforms)
  Q.depth??=paysOff(gpuName(renderer.getContext()))
  const sky=skyline(scene,profiles,uniforms,undefined,Math.min(4,renderer.capabilities.getMaxAnisotropy()))
  const water=createWater({renderer,uniforms,data,small,vertex,sky,index})
/*city*/  if(globalThis.POKHARA){
    scene.add(water.surface(Array.from(data.shapes[pokhara.lakeShape][1],v=>v*.1),water.body('lake',{level:.03}),true))
    for(const [level,ring] of eastern)scene.add(water.surface(ring,water.body('lake',{level})))
  }
/*end*/  await breathe()
  // Lit models share the street's shadows and haze.
  const lit={...uniforms,cityFog:uniforms.fogColor}
  const surface=extra=>cityMaterial(new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,
    ...extra,defines:{LEVEL:globalThis.galliLevel??2,...extra.defines}}))
  const skylineSight={value:2600}
  const mat=surface({defines:{STREET:1}}),hazy=surface({uniforms:{...uniforms,sight:skylineSight}})
/*city*/  const excursions=globalThis.POKHARA&&tripView(scene,hazy)
  let life=null // boats, wings, mules and evenings of Pokhara (src/pokhara/life/)
/*end*/  const crops=surface({defines:{STREET:1,CROPS:1}})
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
  let planes=[],jobs=null,friends,swimming,games=null,troupe=null
  // Tier 2 actors arrive in small slices right after frame 1.
  const crowdList=[]
  let match
  let furnish=null,green=null,events=null,feast=null,forest=null,crowd=null,silhouettes=null,traffic=null,air=null,animals=null,signs=null,famous=null,markers=null,rain=null,glows=null,wares=null,flames=null
  // Aircraft and vehicles make room for each other (src/craft-room.js).
  let flown=null
  const craft=craftRoom(()=>air?.parked??[],()=>flown,index.level)
  index.airspace=airspace(()=>green?.source,()=>air?.parked??[],()=>planes,(x,z,y,r)=>y-index.level(x,z)<1.7&&!!traffic?.occupied(x,z,r))
  let furnishedAt=[1e9,1e9],dirtyBuildings=false,crowdFirst=true,initialDraw=true
  const crowdApi={all:()=>crowdList,now:()=>crowd?.now()??0,near:(x,z,out=[])=>crowd?crowd.near(x,z,out):out,busy:(x,z)=>crowd?crowd.busy(x,z):0,play:(...a)=>crowd?.play(...a),rejoin:w=>crowd?.rejoin(w)}
  // The hills belong to the first picture; their shapes were begun on the way here.
  await sky.ready
  const warmup=warmGraphics(renderer,scene,camera,[mat,hazy,crops,...water.materials],textures,compile=>Promise.all([post.warm(),water.warm(),Q.depth&&solid.warm(compile)]),()=>shadow.warm(buildings,people),art.preupload)
  await breathe()
  await Promise.all([warmup.initial(),prepareBlocks(city,camera,small,initial),contact.warm(initial.state.pos)])
  await warmup.finish([contact.tex])
  let hydrating=null,filled,people0=room(small?32:60,'people'),surfacesHD=null
  // The fine walls and paving; a level without them, or a page that let them go, keeps the first ones.
  const finer=nextFrame=>small||!Q.hd||globalThis.galliPacks?.has('materials-hd0.webp')===false?null:surfacesHD??=upgradeSurfaces(renderer,art,uniforms,nextFrame)
  // The mountains in full, on Medium and above (src/range/). Low and phones keep the first ones.
  // One at a time, and each asks for the level of now: it may have changed while it waited.
  let peaks=null,turn=Promise.resolve()
  const tall=()=>!small&&Q.rich&&globalThis.galliPacks?.has('mountains-fine')!==false
  function relief(pause){
    if(!tall()){sky.range.choose(false);load=true}
    const next=async()=>{
      if(tall()){
        const raw=await (peaks??=globalThis.galliPacks?.request('mountains-fine'))
        if(!raw)peaks=null
        else if(tall())await sky.range.refine(raw,{renderer,pause,...Q.hd?{}:{stop:1,share:.6},warm:g=>warmSubtree(renderer,scene,camera,g,null,warmup.known,pause)})
      }
      sky.range.choose(tall());load=true
    }
    return turn=turn.then(next,next)
  }
  // Resolves when everything that shapes the street stands, or what is missing is held up.
  const settled=new Promise(r=>filled=r)
  // The street fills up in parts (src/parts.js): each starts once its packs are here, so one that is
  // slow or fails holds back only itself.
  // `covered`: whether something hides the street, so that loading may take most of the time.
  function hydrate(fast=false,covered=()=>false){
    return hydrating??=(()=>{
      // Work until three quarters of the picture's time is gone, game included, and at least 3 ms.
      let until=performance.now()+3,beat=16.7,shown=0
      const calm=()=>new Promise(r=>requestAnimationFrame(t=>setTimeout(()=>{
        if(shown&&t-shown>4)beat=Math.min(beat,t-shown)
        // Where the game alone fills the picture's time, that picture is late anyway: use more of it.
        const now=performance.now()
        shown=t;until=Math.max(now+(covered()?14:now-t>beat*.6?7:3),t+beat*.75);r()
      },0)))
      const nextFrame=fast?breathe:()=>covered()&&performance.now()<until?breathe():calm()
      const pace=fast?breathe:async()=>{if(performance.now()>until)await nextFrame()}
      const warm=(g,sh)=>warmSubtree(renderer,scene,camera,g,sh,warmup.known,pace)
      const loadBatch=async(names,spare)=>{for(const n of names){await nextFrame();await (spare?art.loadModel(n).catch(()=>{}):art.loadModel(n))}}
      const focus=()=>lastP[0]<1e9?lastP:initial.state.pos
      furnished()
      const {part,here,names,run}=inParts(nextFrame),glb=names=>names.map(n=>n+'.glb')
      let cabin=null
      // 0. Finish full 640 m ambient-occlusion patch in tiny slices.
      // land: the city from above, for every flight (far-map.js), once the street has its people and cars.
      /*city*/if(!globalThis.POKHARA)/*end*/part('map',{after:['traffic','crowd'],later:true},()=>paintMap({renderer,texture:textures.ground,uniforms,data,small,pause:nextFrame,extra:airfield}))
      part('ground',{},()=>contact.finishWarm(initial.state.pos,pace))
      part('swimming',{needs:['swimming']},async()=>{
        swimming=await loadSwimming(scene,[ambient,sun],night)
        await warm(swimming.group)
      })
      if(runner.pose.kit)fineHero(runner.id)
      // 1. Props & bikes around Kasthamandap first.
      const rides=['moto','cycle','scooter','cargo'],goods=['cart','cloth','pottery','fruit','sack','pots','flowers']
      const lightBikes=small?[]:['classic','commuter','dirt','cruiser','electric','roadster','vendor','mountain']
      part('bikes',{needs:['cabin',...glb(rides)],
        extra:small?[]:['instruments',...glb(lightBikes),...names(/^(bikes|scooters)-/)]},async()=>{
      await loadBatch(rides)
      await nextFrame()
      await loadBatch(lightBikes.filter(n=>here(n+'.glb')),true)
      cabin=await loadCabin(small,{models,lit,sky:textures.sky,index,pace,warm,scene,people})
      cockpit=cabin.cockpit
      // Damage to vehicles, tyre marks, repairs (src/damage).
      const wounds=cabin.damage({lit,index,fx:combat.fx,cars:()=>traffic?.inspect()??[],small,people:()=>Q.people,workshops:rows=>namedShops(data,WORKSHOPS,rows)})
      await warm(wounds.group);scene.add(wounds.group);damage=wounds
      await cabin.bikes?.load(art,nextFrame)
      runner.warmBikes()
      await warm(runner.root,g=>shadow.warm(null,g))
      })
      part('props',{needs:glb(goods),after:['bikes']},async()=>{
      await loadBatch(goods)
      const propGroup=new T.Group();propGroup.matrixAutoUpdate=propGroup.matrixWorldAutoUpdate=false
      const madeFurnish=await makePropsAsync(propGroup,models,lit,data,index,small,pace,focus())
      await pace()
      madeFurnish.contacts=(x,z)=>{
        const out=[...streetObstacles(x,z)],player=initial.walkingPosition?.()
        if(player)out.push([...player,.4])
        crowd?.near(x,z,out);traffic?.near(x,z,out);green?.near(x,z,out);air?.near(x,z,out)
        return out
      }
      madeFurnish.update(focus(),0)
      await warm(propGroup,g=>shadow.warm(g,null))
      buildings.add(propGroup);furnish=madeFurnish;furnishedAt=[...focus()];dirtyBuildings=true
      })
      // 2. An empty street is the first thing one notices: people and traffic before trees.
      // Pedestrians & batched depth shadows.
      const avatars=['C01','C02','C03','C04','F02','F03','F05','F06','F08','F14','M02','M03','M05','M07','M08','M14','M15','M17']
      part('crowd',{needs:glb(['male','female',...avatars]),fetch:3.9,extra:small?[]:glb(avatars.map(n=>n+'HD'))},async()=>{
      await loadBatch(['male','female',...avatars])
      if(!small)await loadBatch(avatars.map(name=>name+'HD').filter(n=>here(n+'.glb')))
      await warmWeaves(pace)
      const crowdGroup=new T.Group();crowdGroup.matrixAutoUpdate=crowdGroup.matrixWorldAutoUpdate=false
      await buildCrowdList(crowdGroup,models,lit,people0,crowdList,pace)
      await nextFrame()
      const sigHits=[]
      const treeNear=(x,z,hits)=>{const g=green?green.near(x,z,hits):hits;return traffic?traffic.signals.near(x,z,g):g}
      treeNear.hit=(x,z,r)=>{
        if(green?.hit(x,z,r)||traffic?.occupied(x,z,r)||craft.hit(x,z,r))return true
        if(traffic){
          sigHits.length=0;traffic.signals.near(x,z,sigHits)
          for(let i=0;i<sigHits.length;i++){const h=sigHits[i];if((h[0]-x)**2+(h[1]-z)**2<(h[2]+r)**2)return true}
        }
        return false
      }
      const clutterNear=(x,z)=>furnish?furnish.near(x,z):[]
      clutterNear.hit=(x,z,r)=>(furnish?furnish.clutterHit(x,z,r):false)||(events?events.hit(x,z,r):false)
      const madeCrowd=makeCrowd(crowdGroup,models,lit,index,graph.edges,data.nodes,people0,
        treeNear,()=>traffic?.inspect()??[],(...a)=>traffic?traffic.signals.walk(...a):true,clutterNear,crowdList)
      const sport=/*city*/globalThis.POKHARA?null:/*end*/await cricket(crowdGroup,models,lit,hazy,pace,small)
      const madeSilhouettes=await crowdDepthAsync(renderer,crowdGroup,crowdList.concat(sport?.roster??[]),pace,lit,warmup.known)
      await warm(crowdGroup,g=>shadow.warm(null,g))
      people.add(crowdGroup);match=sport;crowd=madeCrowd;silhouettes=madeSilhouettes;crowdFirst=initial.menu?.()?true:'late'
      })
      // 3. Traffic (near _0 meshes cast shadows in people; _1/_2 & shade live in scene).
      const signsName=small?'car-signs':'car-signs-hd',fleets=small?['car-fleet']:['fleet-city','fleet-service','fleet-bus','fleet-truck','fleet-riders','fleet-bikes']
      const seated=['M08','F08','M02','F14']
      part('traffic',{needs:[signsName+'.webp',...glb([...fleets,...seated,'male','female'])],after:['bikes'],fetch:4.95,
        extra:small?[]:names(/^(cars|big)-/)},async()=>{
      await loadBatch([...seated,'male','female'])
      const signsTex=await art.loadTexture(signsName)
      await nextFrame()
      await upload2DTexture(renderer,signsTex,nextFrame);warmup.known.add(signsTex)
      await nextFrame()
      const fleet=[]
      for(const name of fleets){
        fleet.push(...(await art.loadModel(name)).scene.children)
        await nextFrame()
      }
      const pro=small?[]:await cabin.fleetView.loadBodies(art,here,nextFrame,async tex=>{
        await upload2DTexture(renderer,tex,nextFrame);warmup.known.add(tex)
      })
      await nextFrame()
      const trafficFar=new T.Group(),trafficGroup=new T.Group()
      trafficFar.matrixAutoUpdate=trafficFar.matrixWorldAutoUpdate=false
      trafficGroup.matrixAutoUpdate=trafficGroup.matrixWorldAutoUpdate=false
      trafficFar.add(trafficGroup)
      const madeTraffic=await createTrafficAsync(trafficGroup,{fleet,pro,bikes:cabin.bikes,fleetView:cabin.fleetView,textures,models,camera:simCamera,data},lit,index,graph,data.nodes,small,pace)
      if(green)green.posts=madeTraffic.signals.all
      madeTraffic.bodies=out=>{
        events?.bodies(out)
        for(const w of crowdList)if(w.live&&!w.dead&&w.at)out.push(w.at)
        if(animals)for(const a of animals.actors){
          out.push(...a.circles)
          // A stationary cow can swing its head and rump as it turns.
          if(a.kind==='cow')out.push([a.x,a.z,.43+.69*a.scale])
        }
      }
      madeTraffic.clutter=(x,z)=>{
        const hits=furnish?furnish.near(x,z,false,true):[]
        green?.near(x,z,hits);cockpit?.near(x,z,hits);madeTraffic.signals.near(x,z,hits);craft.near(x,z,hits)
        events?.near(x,z,hits,'things')
        return streetObstacles(x,z,hits)
      }
      await warm(trafficFar,g=>g===trafficGroup?shadow.warm(null,g):null)
      scene.add(trafficFar);people.add(trafficGroup);traffic=madeTraffic
      })
      // The goods of the old lanes stand between what is there already.
      if(!small)part('lanes',{needs:['bazaar'],after:['props']},async()=>{
      wares=await loadLanes({group:buildings,material:mat,data,index,city,clutter:(x,z,r)=>furnish.clutterHit(x,z,r)})
      })
      // 4. Trees & greenery.
      part('trees',{needs:['garden','trees','tree-leaves.webp','tree-bark.webp']},async()=>{
      const trees=await art.loadTrees()
      for(const tex of [trees.bark,trees.modelsTex,trees.leaves]){await nextFrame();await upload2DTexture(renderer,tex,nextFrame);warmup.known.add(tex)}
      await nextFrame()
      const treeGroup=new T.Group();treeGroup.matrixAutoUpdate=treeGroup.matrixWorldAutoUpdate=false
      const madeGreen=await loadGreenery(data,index,scene,lit,small),madeForest=createTrees(treeGroup,trees,lit,small)
      const [fx,fz]=focus(),gRange=(small?430:600)+3
      for(let i=Math.floor((fx-gRange)/64);i<=Math.floor((fx+gRange)/64);i++)for(let j=Math.floor((fz-gRange)/64);j<=Math.floor((fz+gRange)/64);j++){
        const dx=Math.max(0,Math.abs(i*64+32-fx)-32),dz=Math.max(0,Math.abs(j*64+32-fz)-32)
        if(dx*dx+dz*dz<=gRange*gRange){madeGreen.source(i,j);await pace()}
      }
      await pace()
      madeForest.update(focus(),camera,0,madeGreen.source)
      await warm(treeGroup,g=>shadow.warm(g,null))
      buildings.add(treeGroup);green=madeGreen;forest=madeForest;dirtyBuildings=true
      if(traffic)green.posts=traffic.signals.all
      })
      // 5. Animals, aircraft, shop signs, far places, mission markers, rain.
      part('animals',{needs:['animal-valley.glb']},async()=>{
      await art.loadModel('animal-valley')
      await nextFrame()
      const animalGroup=new T.Group();animalGroup.matrixAutoUpdate=animalGroup.matrixWorldAutoUpdate=false
      const madeAnimals=createAnimals(animalGroup,models,lit,index,small)
      await warm(animalGroup,g=>shadow.warm(null,g))
      people.add(animalGroup);animals=madeAnimals
      })
      // Festivals and small events (src/events): people, chariots, a wedding, a power cut.
      part('events',{needs:['events'],after:['crowd','traffic','animals'],later:true},async()=>{
      const madeEvents=await loadEvents({scene,people,index,nodes:data.nodes,edges:graph.edges,small,uniforms,models,lit,notify:initial.notify,warm:g=>warm(g,q=>shadow.warm(null,q)),
        traffic:()=>traffic,animals:()=>animals,blocked:(x,z,r)=>!!(furnish?.clutterHit(x,z,r)||green?.hit(x,z,r)||traffic?.occupied(x,z,r)),
        sky:{now:()=>{const {rain,cloud,fog}=lighting.clock();return {rain,cloud,fog}},set:w=>lighting.setWeather(w)}})
      await madeEvents.warm(nextFrame)
      madeEvents.choose(feast);events=madeEvents
      })
      part('aircraft',{after:['bikes']},async()=>{
      const airGroup=new T.Group()
      const madeAir=cabin.createAircraft(airGroup,lit,{ground:(x,z)=>index.raised(x,z)??0},small)
      await madeAir.placeAsync([...HELIPADS.map(([x,z,y],i)=>({kind:'heli',x,z,y:Math.max(y,index.level(x,z)),turn:i*1.9+.4})),{kind:'plane',x:HANGAR[0],z:HANGAR[1],y:HANGAR[2],turn:HANGAR[3]}],pace)
      await madeAir.warmTraffic(pace)
      await warm(airGroup)
      madeAir.warmed()
      scene.add(airGroup);air=madeAir
      })
      part('signs',{},async()=>{
      const signsGroup=new T.Group();signsGroup.matrixAutoUpdate=signsGroup.matrixWorldAutoUpdate=false
      const madeSigns=shopSigns(signsGroup,data,lit,small,index)
      await warm(signsGroup)
      scene.add(signsGroup);signs=madeSigns
      })
      // Started somewhere else than at the palace square, the famous places are what one sees first.
      const [ax,az]=initial.state.pos,away=Math.hypot(ax+330,az-262)>400
      part('places',{needs:['civic'/*city*/,...(globalThis.POKHARA?['hills']:[])/*end*/],after:['props'],extra:small?['insides','place-carvings']:['courtyards','insides','place-carvings'],first:away},async()=>{
      if(here('place-carvings'))await initial.detailCarvings?.()
      await loadCivic(small)
/*city*/      if(globalThis.POKHARA)await loadHills(index)
/*end*/      await pace()
      if(!small&&here('courtyards'))await loadCourts(index,furnish)
      await pace()
      if(here('insides'))await loadInsides(index) // INSIDES
      await pace()
      const placeNear=new T.Group(),placeFar=new T.Group()
      placeNear.userData.places=true
      placeNear.matrixAutoUpdate=placeNear.matrixWorldAutoUpdate=false
      placeFar.matrixAutoUpdate=placeFar.matrixWorldAutoUpdate=false
      const madeFamous=createPlaces(placeNear,placeFar,mat,hazy,small,index)
      while(madeFamous(focus(),false,true))await pace()
      await warm(placeNear,g=>shadow.warm(g,null))
      await warm(placeFar)
/*city*/      if(globalThis.POKHARA)await warm(wheelsWarm(mat))
/*end*/      buildings.add(placeNear);distant.add(placeFar);famous=madeFamous;dirtyBuildings=true
      flames=b=>{const m=b.finish(mat);if(m){placeNear.add(m);dirtyBuildings=true}} // INSIDES
      })
/*city*/      if(globalThis.POKHARA)part('lake-life',{needs:['lake-life',...glb(['M08','F08','M02','F14','male','female'])],after:['traffic']},async()=>{
      await loadBatch(['M08','F08','M02','F14','male','female'])
      life=globalThis.pokharaLife=await loadLife({scene,models,lit,skin:hazy,index,data,small,camera,pace,warm})
      })
/*end*/      part('markers',{},async()=>{
      const markerGroup=new T.Group();markerGroup.matrixAutoUpdate=markerGroup.matrixWorldAutoUpdate=false
      const madeMarkers=createMissionView(markerGroup,{uniforms,small})
      await warm(markerGroup)
      guides.add(markerGroup);markers=madeMarkers
      })
      part('lights',{after:['bikes']},async()=>{
      const glowGroup=new T.Group();glowGroup.matrixAutoUpdate=glowGroup.matrixWorldAutoUpdate=false
      const made=cabin.cityLights(glowGroup,data,uniforms,pools,small)
      await warm(glowGroup)
      scene.add(glowGroup);glows=made
      })
      part('rain',{},async()=>{
      const rainGroup=new T.Group();rainGroup.matrixAutoUpdate=rainGroup.matrixWorldAutoUpdate=false
      const madeRain=rainSystem(rainGroup,uniforms,small)
      await warm(rainGroup)
      scene.add(rainGroup);rain=madeRain
      })
      // Rooms behind some doors (src/interiors/).
      part('rooms',{needs:['interiors'],after:['crowd','props'],later:true},()=>initial.rooms?.({renderer,post,camera,models,uniforms,lit,small,pace,warm:(s,g)=>warmSubtree(renderer,s,camera,g,null,warmup.known,pace)}))
      if(!small)part('mountains',{extra:['mountains-fine'],later:true},()=>relief(nextFrame))
      // 6. The fine walls and paving.
      const fine=[0,1,2,3,4,5,6,7].map(i=>'materials-hd'+i+'.webp')
      if(!small)part('surfaces',{needs:fine,later:true},()=>finer(nextFrame))
      art.helpers?.(small?1:2)
      const all=run()
      all.catch(()=>{}).then(()=>art.helpers?.(0))
      filled(run.main)
      return all
    })()
  }
  // Characters: reuse a request when the panel opens during hydration.
  const portraits=new Map()
  async function fineHero(id){
    if(small||!Q.hd||globalThis.galliPacks?.has(id+'HD.glb')===false)return
    if(!portraits.has(id))portraits.set(id,warmCourier(art,renderer,breathe,id).catch(e=>{portraits.delete(id);console.warn(e)}))
    return portraits.get(id)
  }
  const HERO_ANIM={hero:'male',heroHood:'female'}
  const hasHero=id=>Boolean(models[id]&&models[HERO_ANIM[id]??'male'])
  async function ensureHero(id){
    const anim=HERO_ANIM[id]??'male'
    globalThis.galliPacks?.ahead([id,anim].filter(name=>!models[name]).map(name=>name+'.glb'),0)
    await Promise.all([art.loadModel(id),art.loadModel(anim)])
  }
  let cockpit=null,yaw=-1.07,orbit=0,pitch=0,mode=0,zoom=1,width=1,height=1,ratio=1,load=true,base=-1.07,reach=1,slide=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let calm=false
  try{
    mode=clamp(Number(localStorage.getItem('galli-view'))|0,0,3)
    calm=localStorage.getItem('galli-calm')==='1'
  }catch{}
  let lastP=[Infinity,Infinity],lastYaw=7,lastZoom=-1,first=true,elapsed=0,hold=null,clear=1,eye=0,looked=-9,rush=0,hurry=0,turns=0,smashed=0
  // How far the city is drawn and how far one can see. Both grow with height.
  let range=0,inner=Q.start,panorama=0
  let festival,damage=null
  const eventsNow={pos:null,look:[0,-1],ride:null,hour:12,month:new Date().getMonth()+1,job:null,at:{at:null},air:false}
  function view(){
    range=((small?330:640)+Math.min(small?250:900,Math.max(0,eye-4)*(small?4:11)))*Q.view
    // Grow gradually during the ascent, before the first open arch. The far
    // map continues right through the 3D city’s existing feathered edge.
    range+=panorama*(small?70:165)*Q.view
    uniforms.sight.value=range*1.04*clear
    skylineSight.value=(2600+4150*panorama)*clear
  }
  view()
  function resize(w,h,scale){
    width=w;height=h;ratio=scale
    renderer.setPixelRatio(scale);renderer.setSize(w,h,false);post.resize(inner)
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
  let foot=0,snug=0,viewing=null,power=3,spiral=null
  function lookout(action,p){
    power=3
    viewing=action&&{scope:action.kind==='glasses',angle:action.heading??Math.atan2(p[0]-towerX,towerZ-p[1])}
    if(viewing){yaw=base=viewing.angle;pitch=viewing.scope?.067:.67;orbit=0}
    else pitch=0
    load=true
  }
  // Share of the wanted distance that is free of walls behind the courier.
  function clearance(p,dx,dz,dist,wide=.24){
    const steps=Math.ceil(dist/.2)
    for(let i=2;i<=steps;i++){
      const d=dist*i/steps
      if(index.inside(p[0]-dx*d,p[1]-dz*d,wide,null,0,true))return Math.max(0,(d-.25)/dist)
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
  // The footprint ends at the wall. Valances and balconies can project
  // another metre over the pavement. Duck before the eye reaches them,
  // then ease back up across gaps rather than bobbing between shop bays.
/*city*/  let burrow=1
/*end*/  let shelter=0,sinking=0,perch=0,shoulder=0,sheltered=0,nearClip=.15
  const posts=[]
  function shopClearance(p,x,z,up,dt,ride){
    const vx=p[0]-x,vz=p[1]-z,d=Math.hypot(vx,vz)
    if(index.inside(x,z,2.1)||index.inside(x+vx*.32,z+vz*.32,1.65)||index.inside(x+vx*.62,z+vz*.62,1.5))sheltered=1
    else sheltered-=dt
    const close=sheltered>0
    const want=close?clamp(1.5-Math.abs(pitch)*3,0,1):0
    // Down before the lens gets there, in one glide. Up again only when the
    // fronts have stayed away for a second.
    const ease=1-Math.exp(-dt*(want>sinking?7+Math.abs(ride?.v??0)*.35:2))
    if(first)sinking=shelter=want
    sinking+=(want-sinking)*ease;shelter+=(sinking-shelter)*ease
    // A lamp or post can pass right through the lens even below a canopy.
    // Clip just past it, short of the player's back or rear wheel. This
    // works for both depth passes and doesn't turn the camera to dodge it.
    const room=d-(ride?.type==='car'?spec(ride.kind).length*.55:ride?1.25:.65)
    let cut=.15+shelter*1.05
    posts.length=0
    streetObstacles(x,z,posts)
    for(const [u,v,r] of posts){
      const along=((u-x)*vx+(v-z)*vz)/Math.max(.01,d)
      const side=Math.abs((u-x)*vz-(v-z)*vx)/Math.max(.01,d)
      if(side<r+.38&&along>0)cut=Math.max(cut,along+r+.18)
    }
    cut=Math.min(room,cut)
    // The clipping plane is as wide as the picture. Where its edge would
    // reach into a wall beside the lens, one would look into the house.
    const wide=Math.tan(camera.fov*Math.PI/360)*camera.aspect*1.08,fx=vx/Math.max(.01,d),fz=vz/Math.max(.01,d)
    const open=n=>{
      for(const o of [-1,-.6,.6,1])if(index.inside(x+(fx-fz*o*wide)*n,z+(fz+fx*o*wide)*n,.05))return false
      return true
    }
    while(cut>.15&&!open(cut))cut-=.12
    nearClip=Math.max(.15,cut)
    return up-Math.max(0,up-1.58)*shelter
  }
  function aim(p,dt,ride,state){
    // The faster the ride, the wider and further back the view.
    const still=calm||reduced.matches
    rush=still?0:rush+((ride?Math.min(1,Math.abs(ride.v)/24):0)-rush)*(1-Math.exp(-dt*3))
    const fov=VIEWS[mode].fov+(width/height<.85?9:0)+(mode<2?rush*8:0)
    if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix()}
    const type=ride?.type==='air'?'air':ride?.type==='car'?'car':null
    const own=type&&mode<2&&CHASE[type](type==='air'?7:spec(ride.kind).length),shape=own&&mode===1?{...own,dist:own.dist*.74,up:own.up*.8}:own
    let v=shape||VIEWS[mode]
    const entry=combat.entry
    if(mode<2&&entry?.length&&entry.frame){
      const car=CHASE.car(entry.length)
      if(mode===1){car.dist*=.74;car.up*=.8}
      for(const key in car)car[key]=v[key]+(car[key]-v[key])*entry.frame
      v=car
    }
    // INSIDES: under a low ceiling the camera comes closer, in a glide.
    const low=mode<2&&!ride?index.room(...p):null
    snug+=((low===null?0:clamp(1-(low-foot-2.4)/5,.25,.62))-snug)*(first?1:1-Math.exp(-dt*3))
    const high=type==='air'?clamp(ride.agl/40,0,1):0,dist=(v.dist*zoom+(mode<2?rush*1.55:0))*(1-snug)
    if(state.water?.swimming&&(mode<2||state.water.under)&&swimming){
      const {surface,under,down}=state.water,dx=Math.sin(yaw),dz=-Math.cos(yaw)
      const y=surface+rise(...p),back=under?3.08:Math.min(4,dist)*clearance(p,dx,dz,dist)
      const x=p[0]-dx*back,z=p[1]-dz*back
      const up=under?Math.min(-.12,.22-down):Math.max(.48,back*.28+pitch*2.2,(index.raised(x,z)??0)+rise(x,z)-y+.38)
      camera.position.set(x,y+up,z)
      camera.lookAt(p[0]+dx*.54,y+(under?-down-.24:.18)-pitch*.85,p[1]+dz*.54)
      return
    }
    if(mode<2&&(type==='air'||state.onRoof)){
      swing=wish=0
      const dx=Math.sin(yaw),dz=-Math.cos(yaw),base=ride?.ditched?0:state.y
      // A vertical phone has less than half the horizontal field of view.
      const fit=ride&&width<height?(ride.kind==='plane'?6.8:4.8)*height/(width*Math.tan(fov*Math.PI/360)):0
      const [x,y,z,h]=airView(index,ride,p,base,dx,dz,Math.max(dist,fit),v.up*zoom+high*1.6+pitch*(3+high*5))
      const ahead=Math.min(v.ahead*zoom,Math.hypot(x-p[0],z-p[1])*.27)+.01
      return look({eye:[x,y,z],at:[p[0]+dx*ahead,base+h,p[1]+dz*ahead]})
    }
    if(mode<2&&!high&&!still)whisker(p,dist,!!ride,dt)
    else swing=wish=0
    const dx=Math.sin(yaw+swing),dz=-Math.cos(yaw+swing)
    let up=v.up*zoom,back=dist,ahead=v.ahead*zoom,ceiling=Infinity
/*city*/    // Pokhara: below ground the lens stays between the rocks (src/pokhara/cave.js).
    const den=globalThis.POKHARA&&mode<2&&index.deep.find(d=>d.under?.(p[0],p[1],foot))
    if(globalThis.POKHARA&&den){
      const u=p[0]-dx*dist*.85,w=p[1]-dz*dist*.85,h=foot+1.5,o=foot+1.95+pitch*2.6,free=den.lens(p[0],h,p[1],u,o,w)
      burrow=first?free:Math.min(free,burrow+(free-burrow)*(1-Math.exp(-dt*3)))
      const x=p[0]+(u-p[0])*burrow,z=p[1]+(w-p[1])*burrow
      camera.position.set(x,h+(o-h)*burrow+rise(x,z),z)
      camera.lookAt(p[0]+dx*2,foot+1.45-pitch*2.4+rise(...p),p[1]+dz*2)
      reach=burrow;perch=foot+.7
      return
    }
/*end*/    if(mode<2){
      const free=high?1:clearance(p,dx,dz,dist)
      // Close in at once, ease back out.
      reach=Math.min(free,reach+(free-reach)*(1-Math.exp(-dt*2.6)))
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
    if(mode<2&&!high&&(Math.abs(slide)>.05||index.nearOpening(...p))){
      const vx=cx-p[0],vz=cz-p[1],n=Math.max(1,Math.ceil(Math.hypot(vx,vz)/.25))
      for(let i=0;i<=n;i++){
        const x=p[0]+vx*i/n,z=p[1]+vz*i/n
        const cap=index.ceiling(x,z)
        if(cap!==null)ceiling=Math.min(ceiling,cap-foot-.21)
        if(i&&index.inside(x,z,.17)){
          cx=p[0]+vx*(i-1)/n;cz=p[1]+vz*(i-1)/n
          break
        }
      }
    }
    up=Math.min(up,ceiling)
    if(mode<2&&type!=='air')up=shopClearance(p,cx,cz,up,dt,ride)
    if(mode<2&&type==='car'){
      up=overRoof(spec(ride.kind),Math.hypot(cx-p[0],cz-p[1]),up,ceiling)
      ahead=Math.max(ahead,4)
    }
    // A house right behind someone on foot leaves no room for the lens but in the back of
    // the neck: look over the shoulder on the open side instead.
    if(mode<2&&!ride){
      const brink=clamp((1.5-Math.hypot(cx-p[0],cz-p[1]))/.7,0,1)
      if(brink>shoulder)shoulder=brink;else shoulder+=(brink-shoulder)*(1-Math.exp(-dt*3))
      if(shoulder>.01){
        const cap=index.nearOpening(...p)?index.ceiling(cx,cz):null
        up=Math.max(up,Math.min(up+(2.12-up)*shoulder,cap===null?9:cap-foot-.21))
        const side=index.inside(cx-dz*.75,cz+dx*.75,.2)?-1:1,o=.5*shoulder*side
        if(!index.inside(cx-dz*o,cz+dx*o,.2)){cx-=dz*o;cz+=dx*o}
      }
    }else shoulder=0
    // Raised ground behind the player lifts the camera with it.
    // A plinth it backs over takes it up in a glide, never in a hop.
    const base=mode<2?index.raised(cx,cz)??0:0
    perch=first||base+.7<perch-3?base+.7:perch+(base+.7-perch)*(1-Math.exp(-dt*9))
    const y=Math.max(foot+up,perch,base+.12,type==='air'?(index.roof(cx,cz)??0)+1.2:0)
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
    // A probe advancing the simulation can leave the next paint behind
    // its previous timestamp. Never amplify spring or impact motion.
    dt=Math.max(0,dt)
    nearClip=.15
    // A frozen photograph needs no GPU work once the city has streamed in.
    if(photo&&!dt&&!load&&!photo.changed)return
    renderer.info.reset()
    const {pos:p,dir,heading,speed,moving,auto,ride}=state
    foot+=(state.y-foot)*(first||Math.abs(state.y-foot)>2?1:1-Math.exp(-dt*(ride?6:12)));elapsed+=dt;uniforms.time.value=elapsed
    const blend=1-Math.exp(-dt*3.4)
    const tower=state.interior==='Dharahara'
    const inside=(mode===3||tower)&&!photo&&!hold?.eye
    // Turn with the stair. A forward stride then follows the curve on
    // touch and with a mouse, while looking around stays independent.
    const bearing=tower&&!state.lift&&state.y>BASE+.03&&state.y<DECK-.04?Math.atan2(p[0]-towerX,towerZ-p[1]):null
    if(bearing!==null&&spiral!==null&&!photo)base+=deltaAngle(bearing,spiral)
    spiral=bearing
    cockpit?.update(inside&&!runner.pose.close?.(ride),ride,dt,hold?.eye??photo?.eye??null,p)
    if(photo){
      if(photo.changed){load=true;photo.changed=false}
    }else if(/*city*/state.excursion?.craft||/*end*/inside&&ride){
      base=heading
      if(elapsed-looked>1.3&&!steady){
        orbit=deltaAngle(orbit,0)*Math.exp(-dt*3);pitch*=Math.exp(-dt*2)
      }
    }else if(ride){
      // Chase: swing in behind the bike, but let the player look around.
      base+=orbit;orbit=0
      if(elapsed-looked>1.3){
        const k=1-Math.exp(-dt*(2.8+Math.min(speed,12)*.22))
        const lead=calm||reduced.matches?0:clamp((ride.turn||0)*.22-(ride.type==='air'?0:deltaAngle(heading,ride.course)*.45),-.34,.34) // into the bend, and where a slide is going
        base+=deltaAngle(heading+lead,base)*k;pitch*=Math.exp(-dt*2.3)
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
    if(viewing)base=viewing.angle+clamp(deltaAngle(base,viewing.angle),-1.26,1.26)
    // A map jump has no intervening street to pan across. Face the new
    // direction on the very frame that seeds the junction's traffic.
    const cut=!hold?.eye&&length(lastP,p)>60
    if(!photo)yaw+=deltaAngle(base+orbit,yaw)*(first||inside||cut?1:1-Math.exp(-dt*8))
    if(photo){
      look(photo)
      if(camera.fov!==photo.fov){camera.fov=photo.fov;camera.updateProjectionMatrix()}
    }else if(hold&&hold.eye){
      look(hold)
    }else if(inside){
      const fov=viewing?.scope?68/power:(ride?76:68)+(width/height<.85?9:0)
      if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
      if(ride&&cockpit)cockpit.aim(camera,ride,spec(ride.kind),yaw,pitch,ride.type==='air'?state.y:foot,dt,calm||reduced.matches)
      else{
        const entry=combat.entry,at=entry?.pos??p
        const height=entry?entry.hip+.79-.14*entry.lean:1.66
        if(viewing){
          const a=viewing.angle
          camera.position.set(towerX+7.47*Math.sin(a),rise(...at)+DECK+(viewing.scope?1.62:1.47),towerZ-7.47*Math.cos(a))
        }else camera.position.set(at[0],rise(...at)+(tower?foot+height:Math.min(state.water?.swimming?state.water.surface+.16-state.water.down:foot+height,(index.ceiling(...at)??Infinity)-.22)),at[1])
        const turn=entry?deltaAngle(entry.yaw,yaw)*entry.sit:0
        camera.rotation.set(clamp(-pitch-(entry?.lean??0)*.45,-1.45,1.45),-yaw-turn,0,'YXZ')
      }
    }else aim(combat.entry?.focus??p,first?1:dt,ride,state)
/*city*/    if(excursions){
      excursions.update(state.excursion,photo?.hide||inside&&!state.excursion?.craft,hold?.eye??photo?.eye??p,dt);excursions.rival(jobs?.state()?.rival,dt)
      if(state.excursion&&!photo&&!hold?.eye)excursions.chase(camera,state.excursion,yaw,pitch,inside)
    }
/*end*/    const batting=!photo&&!hold?.eye&&!combat.hero&&match?.batting(state)
    if(batting)look(batting)
    if(!photo&&!hold&&!inside&&mode<2&&ride&&ride.type!=='air'&&!calm&&!reduced.matches)handling.sway?.(camera,ride,elapsed,dt)
    if(!photo&&ride&&ride.type!=='air')handling.trail?.(ride,spec(ride.kind),dt,state.y,combat.fx,Q.people,uniforms.night.value)
    if(combat.fx.active&&!photo)combat.fx.draw(dt,hold||inside?null:camera,calm||reduced.matches)
    if(hold?.eye){focusBuf[0]=hold.eye[0];focusBuf[1]=hold.eye[2];focusBuf[2]=index.raised(hold.eye[0],hold.eye[2])??0}
    else{focusBuf[0]=p[0];focusBuf[1]=p[1];focusBuf[2]=state.y}
    const focus=focusBuf
    uniforms.eyeRise.value=rise(camera.position.x,camera.position.z)
    const altitude=camera.position.y-uniforms.eyeRise.value
    panorama=/*city*/!globalThis.POKHARA&&/*end*/radial(focus[0],focus[1])<12?T.MathUtils.smoothstep(altitude,10,56):0
    const far=2600+5000*panorama
    if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix()}
    simCamera.position.copy(camera.position).y=altitude
    if(Math.abs(altitude-eye)>2){eye=altitude;view();load=true}
    clear=lighting.tick(dt,elapsed);view()
    events?.dim(uniforms.evening.value)
    // A jump across the map: the first moments there go to the streets around the player.
    const hadLoad=load,jumped=hold?.eye?length(lastP,focus)>60:cut,whole=Boolean(photo||hold?.eye)
    if(jumped&&!initialDraw){hurry=elapsed+2.5;turns=0}
    const soon=!whole&&elapsed<hurry
    // Stalls, famous places and trees take turns in the first second and stay out of the first picture.
    const mine=k=>!soon||elapsed>hurry-1.3||turns%4===(k+2)%4
    turns++
    contact.update(focus,whole,soon?3:.8)
    sky.group.position.copy(camera.position)
    uniforms.hero.value.set(p[0],p[1])
    // Trees and people between the lens and the player dissolve.
    uniforms.lens.value.set(p[0],foot+1.15+rise(...p),p[1],photo||hold?.eye||inside||mode>=2?0:ride?.type==='car'?spec(ride.kind).length*.5+spec(ride.kind).height*.6:ride?.type==='air'?4:.8)
    camera.updateMatrixWorld()
    sky.range.update(camera)
    if(load||length(lastP,focus)>2.6||Math.abs(deltaAngle(yaw+swing,lastYaw))>.038||lastZoom!==zoom){
      // Avoid feeding a slow frame back into the next streaming budget.
      load=city.update(camera,focus,first&&!initialDraw&&(Boolean(hold?.eye)||jumped),range,jumped&&!initialDraw&&whole?120:soon?turns%4===1?16:8:2.2,panorama)
      lastYaw=yaw+swing;lastP=[focus[0],focus[1]];lastZoom=zoom
    }
    if(!photo&&ride&&ride.type!=='air'&&furnish)smashed+=furnish.shove(ride,ride.type==='car'?spec(ride.kind):null)
    if(!photo&&ride&&ride.type!=='air'&&speed>2.6&&furnish){
      const vx=Math.sin(ride.course)*ride.v,vz=-Math.cos(ride.course)*ride.v
      smashed+=furnish.smash(p[0]+Math.sin(heading)*.6,p[1]-Math.cos(heading)*.6,vx,vz)
    }
    const m0=mine(0)&&furnish?.update(focus,dt),m1=mine(1)&&famous?.(focus,first||jumped&&whole,false,soon?10:3),m2=mine(2)&&forest?.update(focus,camera,dt,green.source)
    if(m0)furnishedAt=[focus[0],focus[1]]
    green?.verge(camera.position,altitude)
    const m3=mine(3)&&wares?.(focus,hold?.eye?6:1.6,first&&!initialDraw&&Boolean(hold?.eye))
    const moved=Boolean(m0||m1||m2||m3||dirtyBuildings)
    dirtyBuildings=false
    const hero=runner.pose,aboard=/*city*/state.excursion&&!state.excursion.mount&&state.excursion.kind!=='swing'||/*end*/batting||!!viewing&&!photo||!!state.lift||photo?.hide||ride&&ride.type!=='bike'&&ride.kind!=='taxi'
    const own=hero.show?.(!aboard&&!inside,aboard?null:ride,Math.hypot(camera.position.x-p[0],camera.position.y-uniforms.lens.value.y,camera.position.z-p[1])/*city*/,!aboard&&inside&&state.excursion?.mount/*end*/)
    if(tower&&aboard)runner.root.visible=false
    // From his own eyes the collar and shoulders are left out, arms and hands are not.
    const nearest=panorama>0?Math.max(.34,nearClip):own&&inside?.3:nearClip
    if(camera.near!==nearest){camera.near=nearest;camera.updateProjectionMatrix()}
    if(!aboard){
      const entry=ride?null:combat.entry,at=entry?.pos??p
      runner.root.userData.tyreLevel=index.tyreLevel
      const ground=tower?(x,z)=>index.level(x,z,state.y):index.level
      hero(at,/*city*/state.excursion?.mount||/*end*/state.water||state.pull?state.y:Math.max(state.y,ground(...at)),entry?.yaw??heading,speed,dt,sprung(ride),yaw,ground,state.airborne,ride?null:entry??combat.hero,combat.shoulder,undefined,state)
      friends?.gesture(runner.root)
      games?.hero?.(runner.root) // games: a racket, a kick
      runner.root.updateMatrixWorld()
      if(own&&inside&&!tower)camera.rotation.x=Math.max(-1.45,camera.rotation.x-hero.eye(ride,camera.position,calm||reduced.matches))
    }
    jobs?.work?.draw(jobs.state(),state,inside||photo?.hide)
    traffic?.player(!inside&&!photo?.hide&&(ride?.type==='car'||ride?.fleet)?{...sprung(ride),...ride.fleet}:null)
    let who=null
    if(!(/*city*/state.excursion||/*end*/ride?.type==='air'||hold?.eye&&!troupe?.scene||tower)){
      trafficPlayer.kind=ride?ride.kind:'walk';trafficPlayer.pos=p;trafficPlayer.heading=heading;trafficPlayer.speed=speed;trafficPlayer.back=!!ride&&ride.v<-.02
      who=trafficPlayer
    }
    friends?.draw(focus)
    const clock=lighting.clock(),{hour}=clock
    match?.update(focus,state,dt,clock)
    flown=ride?.type==='air'?ride:null
    const otherCars=games?.cars?games.cars.concat(friends?.cars??[]):friends?.cars
    traffic?.update(focus,yaw,dt,who,troupe?.cars.length?troupe.with(otherCars):otherCars,hour,jumped,jobs?.state()?.id,camera)
    air?.fly(!inside&&!photo?.hide&&ride?.type==='air'?ride:null,dt)
    planes=air?.traffic(dt,focus,elapsed,camera,panorama*clear)??[]
    signs?.(focus,hour)
    if(crowd){
      let cr=null
      if(ride){
        const k=spec(ride.kind),sign=ride.v<0?-1:1,way=flown?ride.heading:ride.course
        crowdRider.length=flown?5:k.length??2;crowdRider.width=flown?1.9:k.width??.78
        crowdRider.ground=!flown||ride.y-index.level(...ride.pos)<1.6;crowdRider.speed=crowdRider.ground?speed:0
        crowdRider.dir[0]=sign*Math.sin(way);crowdRider.dir[1]=-sign*Math.cos(way);cr=crowdRider
      }
      crowd.update(focus,yaw,dt,crowdFirst||first,hold?.eye||mode===2?null:camera.position,cr,hour,furnish?.vendors,state,photo?null:combat)
      crowdFirst=false
    }
    if(animals){
      animalCond.panorama=panorama
      animalCond.hour=hour;animalCond.rain=uniforms.wet.value;animalCond.night=uniforms.night.value
      animalCond.occupied=traffic?.occupied;animalCond.ride=ride;animalCond.speed=speed;animalCond.noise=traffic?.sounds(p)??[]
      animals.update(focus,simCamera,dt,animalCond)
    }
/*city*/    if(jumped)life?.jump();life?.update(focus,dt,lighting,!friends?.cars?.length)
/*end*/    if(events&&!photo){
      const c=eventsNow;c.pos=focus;c.look[0]=Math.sin(yaw);c.look[1]=-Math.cos(yaw);c.ride=ride;c.hour=hour;c.air=ride?.type==='air'
      const job=jobs?.state();c.job=job?c.at:null;c.at.at=job?.target??null
      events.update(dt,c)
    }
    const refreshLights=moved||hadLoad&&!load
    pools.update(buildings,focus,refreshLights,uniforms.evening.value)
    const lamps=games?.cars?games.cars.concat(traffic?.inspect()??[]):traffic?.inspect()??[]
    beams.follow(friends?.lights.length?lamps.concat(friends.lights):lamps,focus,photo?.hide||ride?.kind==='rickshaw'?null:ride,state.y,ride?.type==='car'?spec(ride.kind).length*.5:.82,uniforms.night.value)
    glows?.update(focus,lamps,renderer.domElement.height*inner,first||jumped)
    post.mark()
    shadow.refresh(buildings,people,focus,refreshLights,true,silhouettes)
    post.mark('shadows')
    guides.visible=!photo
    if(!photo)route(state)
    if(jobs&&!photo&&markers)markers.update(jobs.state(),jobs.list(),camera,dt,index.level)
    if(festival&&!festival.update(camera,dt))festival=null
    if(ride?.type==='air'&&ride.kind==='heli'&&ride.agl<26)water.stir(p[0],p[1],{radius:5+ride.agl*.35,power:.55*(1-ride.agl/26),spray:1})
    const below=swimming?.update(state,elapsed,dt,camera,water)
    if(below){
      const mask=camera.layers.mask
      camera.layers.set(17)
      try{post.render(scene,null)}finally{camera.layers.mask=mask}
      first=false;initialDraw=false
      return
    }
    water.before(camera,dt,focus,hour,whole)
/*city*/    // No rain falls in the caves of Pokhara.
/*end*/    rain?.(/*city*/globalThis.POKHARA&&index.deep.some(d=>d.under?.(camera.position.x,camera.position.z,altitude))/*end*/);city.cull(camera,crowdList);silhouettes?.beginColor?.(camera)
    try{post.render(scene,Q.depth&&solid,water.after)}finally{silhouettes?.endColor?.();city.restore()}
    first=false;initialDraw=false
  }
  return {
    flames:b=>flames?.(b), // INSIDES
    scene,draw,resize,project,unproject,combat,crowd:crowdApi,cars:()=>traffic?.inspect()??[],hydrate,settled,hasHero,ensureHero,
    get cricket(){return match?.game},
    get courier(){return runner.pose.kit},
    gear:{warm:mesh=>warmSubtree(renderer,scene,camera,mesh,null,warmup.known),T:three,AnimationMixer:T.AnimationMixer,clone,dress,wardrobe,expressivePose,rider,models,lit,people,Mesh:T.Mesh,Sphere:T.SphereGeometry,Plane:T.PlaneGeometry,material:options=>receiveCityShadows(new T.MeshStandardMaterial(options),lit),Texture:T.CanvasTexture,Vector:T.Vector3},
    setFriends(view){
      friends=view
      view?.attach({people,models,lit,camera,/*city*/boat:excursions?.boat,/*end*/level:index.level,project,plane:kind=>air?.model(kind),
        warm:root=>warmSubtree(renderer,scene,camera,root,g=>shadow.warm(null,g),new Set(warmup.known))})
    },
    // games: what src/games shows and asks for. `view` has cars, near and hero, each only while needed.
    setGames(view){
      games=view
      return {people,scene,models,camera,project,level:index.level,light:m=>receiveCityShadows(m,lit),figure:(kind,variant)=>figure(models,lit,kind,variant),ready:()=>!!(crowd&&models.M07)}
    },
    // Everything but the shader reads its level while drawing. The shader for the new one is
    // made first, behind the picture, and all change together (src/quality.js).
    async setLevel(name){
      const next=recipe(name)
      if(next.post&&!Q.post)await post.warm(false)
      if(next.shader!==mat.defines.LEVEL)await citySurface(renderer,scene,camera,next.shader,next)
/*city*/      if(globalThis.POKHARA)await famous?.ready(next.shader)
/*end*/      choose(name);globalThis.galliLevel=Q.shader
      shadow.resize();post.resize(inner);contact.renew();view();load=true
      const calmly=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)))
      finer(calmly)
      if(runner.pose.kit)fineHero(runner.id)
      if(sky.range.fine||hydrating)relief(calmly).catch(error=>console.error(error))
    },
    inner(scale){const was=inner;inner=scale;post.resize(inner);return was},
    setTihar(on){
      if(on)festival??=tihar(scene,data,index,uniforms,small)
      if(festival)festival.on=on
    },
    get stepPhase(){return runner.pose.stepPhase},
    setHero(id){
      if(id===runner.id&&runner.pose.kit)return
      runner.setHero(id)
      fineHero(id)
      // Link the new rig against the street's linear target during selection.
      const previous=renderer.getRenderTarget(),target=new T.WebGLRenderTarget(1,1)
      renderer.setRenderTarget(target)
      try{renderer.compile(runner.root,camera,scene)}finally{renderer.setRenderTarget(previous);target.dispose()}
    },
    portrait:runner.portrait,mirror:runner.mirror,fineHero,get character(){return runner.id},
    // A festival by its name (src/events/calendar.js), or null.
    setFestival(id){feast=id;events?.choose(id)},get events(){return events},
    setTime:lighting.setTime,setWeather(...a){events?.weather();/*city*/life?.fair(a[0]);/*end*/return lighting.setWeather(...a)},clock:lighting.clock,
    restoreSky(snapshot,preset){
      events?.weather()
      lighting.setTime(snapshot.hour,snapshot.mode,true)
      lighting.setWeather(snapshot,true);lighting.setWeather(preset)
      // Rain may have stopped while the pavement is still drying.
      if(uniforms.damp)uniforms.damp.value=snapshot.damp
    },
    setHeadlights:beams.setHeadlights,inspectLight:post.inspect,
    // The mouse turns the view at once; a finger or a drag lets it glide after.
    orbit(dx,dy=0,direct=false){const k=viewing?.scope?1/power:1;orbit+=dx*k;if(direct)yaw+=dx*k;looked=elapsed;pitch=clamp(pitch+dy*k,-2,1.38);load=true},
    // With the mouse in hand the view never swings behind the walker by itself.
    set steady(on){steady=on},
    lookout,get viewing(){return !!viewing},get magnification(){return power},
    adjustZoom(delta){if(viewing?.scope)power=clamp(power/delta,1.5,10);else zoom=clamp(zoom*delta,.6,2.2);load=true},
    get panel(){return cockpit?.panel},
    get wet(){return uniforms.wet.value},
    water,
    get calm(){return calm||reduced.matches},
    toggleCalm(){calm=!calm;try{localStorage.setItem('galli-calm',calm?'1':'0')}catch{}return calm||reduced.matches},
    view(i){mode=i;orbit=0;pitch=0;zoom=1;reach=1;resize(width,height,ratio);try{localStorage.setItem('galli-view',i)}catch{}},
    // Whether the parked vehicles and stalls of a place stand by now.
    arrived:p=>!!furnish&&!!traffic&&Math.hypot(p[0]-furnishedAt[0],p[1]-furnishedAt[1])<8,
    contact(ride,pos,h,result){traffic?.contact(ride,pos,h,result);damage?.contact(ride,pos,h,result)},
    get damage(){return damage},
    obstacles(x,z,riding){
      const hits=furnish?furnish.near(x,z,riding):[]
      if(!riding&&crowd)crowd.near(x,z,hits)
      if(green)green.near(x,z,hits)
      if(traffic)traffic.near(x,z,hits,riding)
      cockpit?.near(x,z,hits)
      air?.near(x,z,hits)
      events?.near(x,z,hits)
      troupe?.near(x,z,hits)
      hits.push(...streetObstacles(x,z))
/*city*/      life?.near(x,z,hits)
/*end*/      games?.near?.(x,z,hits)
      return animals?animals.near(x,z,hits):hits
    },
    set jobs(q){jobs=q},
    // People and vehicles of the long story (src/story/stage.js).
    set troupe(t){troupe=t},vehicle,
/*city*/    // What stands in the street: posts, trees, stalls.
    posts(x,z){const hits=furnish?furnish.near(x,z,false,true):[];green?.near(x,z,hits);traffic?.signals.near(x,z,hits);return streetObstacles(x,z,hits)},
/*end*/    busy:(x,z)=>crowdApi.busy(x,z),people:()=>crowdList,clutter:(x,z)=>furnish?furnish.near(x,z).some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]):false,shoo:(x,z,heading)=>animals?.shoo?.(x,z,heading),goat:(...a)=>animals?.goat(...a)??null,honk:()=>crowd?.honk(),
    // The closest thing one can get into: {name, x, z, turn, y, colour}.
    bike(x,z,roofY){
      const a=air?.near(x,z,null,roofY??index.raised(x,z)??0)
      if(a)return {name:a.kind,x:a.x,z:a.z,y:a.y,turn:Math.PI-a.turn,item:a}
      if(roofY!=null)return null
      const b=cockpit?.ride(x,z)??furnish?.ride(x,z)
      const c=traffic?.board(x,z,yaw,b)??b;if(c)return c
      return null
    },
    take(b){
      if(b.k)return traffic?.take(b)
      if(b.name==='rickshaw')return cockpit?.take(b)
      if(typeOf(b.name)==='bike')furnish?.take(b);else air?.take(b.item)
    },
    park(kind,x,z,turn,y=0,fallen=0,body,exit){
      if(body||typeOf(kind)==='car')return traffic?.park(kind,x,z,Math.PI-turn,body?.colour,body,exit)
      if(kind==='rickshaw')return cockpit?.park(x,z,turn)
      if(typeOf(kind)==='bike')furnish?.park(kind,x,z,turn,fallen);else air?.park(kind,x,z,y,Math.PI-turn)
    },
    // The closest empty pad for an aircraft: [x, z, y, heading]. Null when all are taken.
    home(kind,[x,z]){
      const pads=kind==='plane'?[HANGAR,SPARE]:HELIPADS.map(([u,v,y])=>[u,v,Math.max(y,index.level(u,v)),.4])
      const far=([u,v])=>Math.hypot(u-x,v-z)+(v===SPARE[1]?1e5:0)
      return pads.filter(([u,v])=>!air?.near(u,v)).sort((a,b)=>far(a)-far(b))[0]??null
    },
    // For the sound: vehicles and aircraft around, and what happened since the last call.
    around:p=>({traffic:traffic?.sounds(p)??[],aircraft:planes,signals:traffic?.signals.all??[],tihar:!!festival?.on,events:events?.sounds()??[],flash:uniforms.flash.value,rain:uniforms.wet.value}),happened:()=> (traffic?.events()??[]).concat(animals?.events()??[],wheelSounds(),/*city*/life?.events()??[],/*end*/match?.events()??[]),
    // Things knocked over since the last call.
    smashes(){const n=smashed;smashed=0;return n},
    recenter(dir){base=dir;orbit=0},
    // Turn the camera toward a place, for arrivals.
    face(p,[x,z]){base=Math.atan2(x-p[0],p[1]-z);orbit=0;pitch=0},
    reset(){first=true;yaw=base=-1.07;orbit=pitch=0;zoom=1;load=true;resize(width,height,ratio)},
    // Free camera for checks: fixed eye and target in metres.
    inspect(eye,at){hold=eye?{eye,at}:null;first=true;load=true},
    // The same camera in motion. Only taking off and landing start the view afresh.
    fly(eye,at,turned){
      if(!eye||!hold?.eye){hold=eye?{eye,at}:null;first=load=true;return}
      hold.eye=eye;hold.at=at;if(turned)load=true
    },
    get yaw(){return yaw},get mode(){return mode},
    get pending(){return true},
    mountains:()=>sky.range.inspect(),
    stats:()=>({...city.stats(),calls:renderer.info.render.calls,tris:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs.length,scale:ratio})
  }
}
