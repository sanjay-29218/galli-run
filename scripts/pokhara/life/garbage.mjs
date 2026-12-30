// Who leaves garbage in the main loop: a sampled count of bytes by function, standing at the ghat.
//   sh scripts/pokhara/run scripts/pokhara/life/garbage.mjs
import {Session} from 'node:inspector/promises'
import {index,data,rise} from './world.mjs'
import {cast} from './cast.mjs'
Date.now=()=>41234567
const T=await import('three'),{pokharaLife}=await import('../../../src/pokhara/life/index.js')
const clock={hour:9.5,day:140,rain:0,cloud:.13,fog:0},lighting={clock:()=>clock,setWeather(){}},u=()=>({value:new T.Color()}),camera=new T.PerspectiveCamera()
const skin={uniforms:{time:{value:0},fogColor:u(),night:{value:0},solarDir:{value:new T.Vector3()},direct:u()},side:2,defines:{},vertexShader:'attribute vec3 shade;\nvoid main(){vP=drape(vP);}',fragmentShader:'void main(){vP=cameraPosition+vRelative;}'}
const lit=new Proxy({},{get:(o,k)=>typeof k==='string'?o[k]??={value:0}:undefined})
const life=await pokharaLife({scene:new T.Scene(),models:await cast(),lit,skin,index,data,small:false,camera,pace:async()=>{},warm:async()=>{}})
const p=[-1290,184];camera.position.set(p[0]+8,rise(...p)+3,p[1]+4);camera.lookAt(-1450,2,220);camera.updateMatrixWorld()
const run=n=>{for(let i=0;i<n;i++)life.update(p,.016,lighting,true)}
run(3000)
const s=new Session();s.connect();await s.post('HeapProfiler.startSampling',{samplingInterval:512,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true})
run(2000);const {profile}=await s.post('HeapProfiler.stopSampling'),by=new Map()
const go=n=>{const k=n.callFrame.functionName+' '+n.callFrame.url.split('/').pop()+':'+(n.callFrame.lineNumber+1);by.set(k,(by.get(k)??0)+n.selfSize);n.children.forEach(go)};go(profile.head)
console.log('bytes a picture',Math.round([...by.values()].reduce((a,b)=>a+b,0)/2000));for(const [k,v] of [...by].sort((a,b)=>b[1]-a[1]).slice(0,14))console.log(String(Math.round(v/2000)).padStart(7),k)
