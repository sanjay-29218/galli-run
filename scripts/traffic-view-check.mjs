// Real chase views, in metres and CSS pixels at 1440 x 900. Run one
// junction per browser invocation to keep each measurement short.
import assert from 'node:assert/strict'
import {sites} from './traffic-kerbs.mjs'
import {readFileSync,mkdirSync} from 'node:fs'
import {Matrix4,Vector3} from 'three'
import {openBrowser} from './headless.mjs'
import {page,builds} from './gpu-views.mjs'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'

globalThis.galliHasTerrain=true
const {rise,initTerrain}=await import('../src/terrain.js?traffic-view')
initTerrain(readFileSync('data/terrain.bin'))
const {places}=await import('../src/places/index.js')
const index=cityIndex(valley(),places)
const site=process.argv[2],dir=process.argv[3],hour=Number(process.argv[4]??9.25)
assert(sites[site],'Give a junction name: '+Object.keys(sites).join(', '))
if(dir)mkdirSync(dir,{recursive:true})
// Use the actual camera and live body batches. Shadows, luggage and the
// separate rider rig must not be counted as a vehicle.
function snapshot(){
  const q=window.__probe,cam=window.trafficCamera,[x,z]=q.pose().pos
  const cars=q.traffic().filter(c=>Math.hypot(c.x-x,c.z-z)<100).map(c=>({
    kind:c.kind,x:c.x,z:c.z,y:c.y,fx:c.fx,fz:c.fz,l:c.l,w:c.w,h:c.bike?1.7:c.k.height,
    d:Math.hypot(c.x-x,c.z-z),parked:c.parked,drawn:false
  }))
  q.scene().traverseVisible(o=>{
    if(!o.isInstancedMesh||!o.name||/^(seated-|pro-rider)/.test(o.name))return
    const a=o.instanceMatrix.array
    for(let i=0;i<o.count;i++){
      const u=a[i*16+12],v=a[i*16+14]
      if(Math.abs(u-x)>100||Math.abs(v-z)>100)continue
      for(const c of cars)if(Math.abs(c.x-u)<.12&&Math.abs(c.z-v)<.12)c.drawn=true
    }
  })
  return {level:galliWhere().level,active:q.cars().filter(c=>!c.parked).length,cars,eye:cam.position.toArray(),matrix:cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).toArray()}
}
function count({cars,eye,matrix}){
  const m=new Matrix4().fromArray(matrix),rects=[],shown=[]
  for(const c of cars.sort((a,b)=>a.d-b.d)){
    if(!c.drawn)continue
    const points=[]
    for(const l of [-c.l,c.l])for(const w of [-c.w,c.w])for(const h of [0,c.h]){
      const v=new Vector3(c.x+c.fx*l-c.fz*w,rise(c.x,c.z)+c.y+h,c.z+c.fz*l+c.fx*w).applyMatrix4(m)
      if(v.z>=-1&&v.z<=1)points.push([(v.x+1)*720,(1-v.y)*450])
    }
    if(!points.length)continue
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
    const x=Math.min(...xs),y=Math.min(...ys),u=Math.max(...xs),v=Math.max(...ys)
    if(u-x<12||v-y<12||u<0||x>1440||v<0||y>900)continue
    const d=Math.hypot(c.x-eye[0],c.z-eye[2])
    let blocked=false
    for(let j=1;j<d;j++)if(index.inside(eye[0]+(c.x-eye[0])*j/d,eye[2]+(c.z-eye[2])*j/d,0)){blocked=true;break}
    if(blocked)continue
    // Approximate the uncovered fraction with a 10 by 10 grid on the
    // projected envelope. Include parked cars as occluders.
    let clear=0
    for(let i=.5;i<10;i++)for(let j=.5;j<10;j++){
      const a=x+(u-x)*i/10,b=y+(v-y)*j/10
      if(a>=0&&a<1440&&b>=0&&b<900&&!rects.some(r=>a>=r.x&&a<r.u&&b>=r.y&&b<r.v))clear++
    }
    rects.push({x,y,u,v})
    if(clear>=40&&!c.parked)shown.push(c)
  }
  return [shown.length,shown.filter(c=>c.d<=45).length]
}
const browser=await openBrowser(),results=[]
try{
  const p=await page(browser,builds.at(-1)[1])
  await p.evaluate(async hour=>{
    const q=window.__probe,scene=q.scene(),before=scene.onBeforeRender
    scene.onBeforeRender=function(...args){
      if(args[2].isPerspectiveCamera)window.trafficCamera=args[2]
      return before.apply(this,args)
    }
    q.setTime(hour,'paused',true)
    for(let i=0;i<100&&!q.cars().length;i++){q.bench(1);await new Promise(r=>setTimeout(r,5))}
  },hour)
  for(const [i,at] of sites[site].entries()){
    await p.evaluate(([at,i])=>{
      __probe.goto([-250,240],0);__probe.combatStep(4)
      __probe.goto(at,i*Math.PI/2)
    },[at,i])
    for(const [seconds,frames] of [[3,45],[15,180]]){
      await p.evaluate(async n=>{
        for(let j=0;j<n;j++){
          __probe.combatStep(4)
          if(!j&&n===45){
            const {yaw,heading}=__probe.pose()
            if(Math.cos(yaw-heading)<.9999)throw Error('Old camera bearing after map jump')
          }
          if(j%8===0)await new Promise(r=>setTimeout(r,0))
        }
      },frames)
      const frame=await p.evaluate(snapshot),sample=count(frame)
      results.push(sample)
      console.log(site,'NESW'[i],seconds,...sample,frame.level,frame.active,'active',frame.cars.length,'nearby')
      if(dir)await p.screenshot({path:dir+'/'+site+'-'+'NESW'[i]+seconds+'.jpg',quality:88})
    }
  }
}finally{await browser.close()}
const means=[0,1].map(i=>results.reduce((n,r)=>n+r[i],0)/results.length)
console.log('Visible, within 45 m',means)
assert(means[0]>0,'No traffic in the rendered frames')
if(hour===9.25)assert(means[0]>=12&&means[1]>=5,'Sparse junction')
