// The drawing side without a page: builds every thing of the kit, bundles the pack, then runs the
// director through a day at several places and looks at what it would draw. A few seconds:
//   sh scripts/pokhara/run scripts/pokhara/life/day-check.mjs
import assert from 'node:assert/strict'
import {index,data,rise,water} from './world.mjs'
import {build} from 'esbuild'
import {cityModules} from '../register.mjs'
import {pack} from './pack.mjs'
import {cast} from './cast.mjs'
const T=await import('three')
const {ways}=await import('../../../data/pokhara/life-ways.js'),{spots:fixed}=await import('../../../data/pokhara/life-spots.js')
const {pokharaLife}=await import('../../../src/pokhara/life/index.js')
const {actorBounds}=await import('../../../src/pokhara/life/troupe.js')
Date.now=()=>41234567 // the same boats in every run
const began=performance.now()
await pack(o=>build({...o,plugins:[...o.plugins,cityModules],define:{'globalThis.POKHARA':'true'}}))
const clock={hour:12,day:140,rain:0,cloud:.13,fog:0},put=[]
const lighting={clock:()=>clock,setWeather(v){Object.assign(clock,v)}}
const u=()=>({value:new T.Color()}),uniforms={time:{value:0},fogColor:u(),night:{value:0},solarDir:{value:new T.Vector3()},direct:u()}
const skin={uniforms,side:T.DoubleSide,defines:{},vertexShader:'attribute vec3 shade;\nvoid main(){vP=drape(vP);}',fragmentShader:'void main(){vP=cameraPosition+vRelative;}'}
const camera=new T.PerspectiveCamera(),scene=new T.Scene()
const models=await cast(),lit=new Proxy({},{get:(o,k)=>typeof k==='string'?o[k]??={value:0}:undefined})
for(const small of [false,true]){
  const life=await pokharaLife({scene,models,lit,skin,index,data,small,camera,pace:async()=>{},warm:async()=>{}})
  let tris=0,most=0,slowest=0,sum=0,n=0;const kinds=new Set(),at={}
  const meshes=[];life.group.traverse(o=>{if(o.isInstancedMesh&&/^(pokhara|troupe)-/.test(o.name))meshes.push(o)})
  // The same texture serves all detail levels. Test every pose against
  // the culling sphere, including between the catch and finish of a stroke.
  const checked=new Set(),v=new T.Vector3()
  for(const m of meshes){
    const pose=m.userData.baked?.poses.image.data
    if(!pose||checked.has(pose))continue
    checked.add(pose)
    for(let j=0;j<pose.length;j+=4){
      if(!actorBounds.containsPoint(v.fromArray(pose,j)))assert.fail(m.name+' outside actor bounds at '+v.toArray())
    }
  }
  assert.ok(checked.size>0)
  // Every text the troupe puts into the crowd's shader finds its place, and nobody ends 155 m from the player.
  for(const m of meshes)if(m.userData.baked){const s={uniforms:{},...T.ShaderLib.lambert};s.uniforms={};m.material.onBeforeCompile(s);assert.ok(!s.fragmentShader.includes('tooClose(actualWorld')&&s.vertexShader.includes('poseB=')&&s.vertexShader.includes('mix(poseA.xyz')&&!s.vertexShader.includes('actualWorld=drape'),m.name+' lost a piece of its shader')}
  for(const m of meshes){const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++)assert.ok(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)),m.name+' has a broken corner');assert.ok(p.count>5,m.name+' is empty')}
  const spots={ghat:[-1290,184],island:[-1450,236],grass:[-1268,-120],launch:[-1668,-3760],meadow:[-1740,-1290],lake:[-1500,-300],falls:[-912,2166],hill:null,city:[2290,-1510]}
  for(const [name,p0] of Object.entries(spots))for(const [hour,rain] of [[6.3,0],[9.5,0],[12.5,0],[13,1],[17.4,0],[20.5,0]]){
    const p=p0??[-1668,-3000];Object.assign(clock,{hour,rain,cloud:rain?1:.13});life.jump()
    for(let k=0;k<40;k++){
      const a=k*.5;camera.position.set(p[0]-6*Math.sin(a),rise(...p)+3,p[1]+6*Math.cos(a));camera.lookAt(p[0],rise(...p)+2,p[1]);camera.updateMatrixWorld()
      const t=performance.now();life.update(p,.1,lighting,true);const ms=performance.now()-t
      if(k>2){sum+=ms;n++;slowest=Math.max(slowest,ms)}
      let draws=0,count=0
      for(const m of meshes)if(m.visible){
        draws++;count+=m.count*m.geometry.attributes.position.count/3;kinds.add(m.name)
        for(let i=0;i<m.count*16;i++)assert.ok(Number.isFinite(m.instanceMatrix.array[i]),m.name+' lost its place at '+name+' '+hour)
        if(/hull/.test(m.name))for(let i=0;i<m.count;i++)assert.ok(water(m.instanceMatrix.array[i*16+12],m.instanceMatrix.array[i*16+14]),'hull on land')
      }
      most=Math.max(most,draws);tris=Math.max(tris,count)
      at[name+' '+hour+(rain?' rain':'')]=draws+' draws '+Math.round(count/1000)+'k'
    }
    if(name==='city')assert.equal(meshes.filter(m=>m.visible).length,0,'something is drawn in the middle of the city')
    const hits=life.near(...p,[]);assert.ok(hits.every(h=>h.every(Number.isFinite)))
  }
  // The rest of the tour: every fixed spot, and along the hill paths until the mules have been met.
  const look=(p,hour,k=0)=>{Object.assign(clock,{hour,rain:0,cloud:.13});life.jump();camera.position.set(p[0],rise(...p)+3,p[1]+9);camera.lookAt(p[0],rise(...p)+1,p[1]);camera.updateMatrixWorld();life.update(p,.1,lighting,true);for(const m of meshes)if(m.visible)kinds.add(m.name)}
  for(const [kind,list] of Object.entries(fixed))for(const p of list)look(p,kind==='yoga'?6.3:kind==='fires'?20:12)
  for(const w of Object.values(ways)){let left=0;for(let i=1;i<w.length;i++){left-=Math.hypot(w[i][0]-w[i-1][0],w[i][1]-w[i-1][1]);if(left<=0){look(w[i],10.5);left=90}}}
  for(let k=0;k<24;k++){for(let j=0;j<20;j++)life.update([-1380,190],.25,lighting,true);look([-1340-9*(k%12),200],10)}
  for(let k=0;k<40;k++){for(let j=0;j<20;j++)life.update([-1668,-3760],.25,lighting,true);look([-1668,-3760],11.5);look([-1740,-1290],12)}
  // From the middle of the ferry lane, turn through a full circle at one
  // instant. A hull broadside to the camera still blocks a player even
  // when it no longer takes a place in the draw.
  const p=[-1375,235],hulls=meshes.filter(m=>m.name.startsWith('pokhara-hull'))
  Object.assign(clock,{hour:12,rain:0,cloud:.13});life.jump()
  camera.position.set(p[0],2,p[1])
  let crossing
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    camera.lookAt(p[0]+Math.sin(a),1.95,p[1]+Math.cos(a));camera.updateMatrixWorld()
    life.update(p,0,lighting,true)
    for(const m of hulls)if(m.visible){
      kinds.add(m.name)
      const [x,z]=[m.instanceMatrix.array[12],m.instanceMatrix.array[14]]
      if(Math.hypot(x-p[0],z-p[1])>12)crossing=[x,z]
    }
  }
  assert.ok(crossing,'look across the ferry lane')
  const [x,z]=crossing
  camera.lookAt(p[0]+z-p[1],2,p[1]-x+p[0]);camera.updateMatrixWorld()
  life.update(p,0,lighting,true)
  assert.ok(life.afloat(x,z),'off-screen boat still occupies the water')
  for(const m of hulls)for(let i=0;i<m.count;i++){
    const a=m.instanceMatrix.array
    assert.ok(Math.hypot(x-a[i*16+12],z-a[i*16+14])>1,'off-screen hull took a draw')
  }
  const never=meshes.map(m=>m.name).filter(m=>!kinds.has(m));assert.deepEqual(never.filter(n=>!/^troupe/.test(n)),[],'never seen in the whole tour')
  // From an empty morning straight to noon: the wings are up at once.
  clock.hour=5;life.update([-1668,-3000],.1,lighting,true);clock.hour=12;let up=0
  for(let k=0;k<8;k++){const a=k*Math.PI/4;camera.position.set(-1500,rise(-1500,-2400)+60,-2400);camera.lookAt(-1500+900*Math.sin(a),rise(-1500,-2400)+160,-2400+900*Math.cos(a));camera.updateMatrixWorld();life.update([-1500,-2400],.1,lighting,true);up+=meshes.filter(m=>/canopy/.test(m.name)&&m.visible).reduce((n,m)=>n+m.count,0)}
  assert.ok(up>=4,'only '+up+' wings after a leap to noon')
  // What a second of standing at the busiest place leaves for the garbage collector.
  if(globalThis.gc){clock.hour=9.5;const p=[-1290,184];camera.position.set(p[0]+8,rise(...p)+3,p[1]+4);camera.lookAt(-1450,2,220);camera.updateMatrixWorld();for(let i=0;i<600;i++)life.update(p,.016,lighting,true);gc();const before=process.memoryUsage().heapUsed;for(let i=0;i<120;i++)life.update(p,.016,lighting,true);console.log('garbage a picture',Math.round((process.memoryUsage().heapUsed-before)/120),'bytes; poses',(meshes.filter(m=>/0$|1$/.test(m.name)&&m.userData.baked).reduce((s,m)=>s.add(m.userData.baked.poses.image.data),new Set()).values().reduce((n,d)=>n+d.byteLength,0)/1e6).toFixed(1),'MB')}
  // A player's own rain, chosen before the pack was there, outlives the afternoon.
  Object.assign(clock,{hour:13,rain:.8,cloud:1,fog:.1});const early=await pokharaLife({scene,models:{},lit,skin,index,data,small:true,camera,pace:async()=>{},warm:async()=>{}})
  for(let h=13;h<18;h+=.05){clock.hour=h;early.update([-1290,184],.05,lighting,true)}
  assert.ok(clock.rain===.8&&clock.fog===.1,'the chosen rain is gone')
  early.fair({cloud:.4});scene.remove(early.group)
  // A thunderstorm comes, blows and leaves the chosen weather behind.
  Object.assign(clock,{hour:14.3,rain:0,cloud:.13,fog:0});life.fair({rain:0,cloud:.13,fog:0});let wet=0,gust=0,tries=0
  while(!wet&&tries++<40){clock.hour=14.3;for(let h=14.3;h<17.5;h+=.02){clock.hour=h;life.update([-1290,184],.05,lighting,true);wet=Math.max(wet,clock.rain);gust=Math.max(gust,life.inside.gust)}}
  assert.ok(wet>.9&&gust>.9&&clock.rain<.01&&Math.abs(clock.cloud-.13)<.01,'storm: rain '+wet+', gust '+gust+', left '+clock.rain)
  if(!small){console.log(Object.entries(at).map(([k,v])=>k+': '+v).join(' · '));}
  console.log(small?'phone':'desktop','most draws',most,'most triangles of things',Math.round(tris),'mean',(sum/n).toFixed(3),'ms, slowest',slowest.toFixed(2),'ms; storm after',tries,'days')
}
console.log('passed in',((performance.now()-began)/1000).toFixed(1),'s')
