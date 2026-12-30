import assert from 'node:assert/strict'
import {Group} from 'three'
import {walkers} from './street.mjs'
import {streetLife} from '../src/life.js'
import {createHabitat} from '../src/animals.js'
import {valley} from './load.mjs'
import {places} from '../src/places/index.js'
import {cityIndex} from '../src/spatial.js'
import {greenery} from '../src/greenery.js'
import {inYard} from '../src/compounds.js'
import {frame} from '../src/places/ktm-craft.js'
import {entrances,runs,grounds,inside,common,parade,trees,solids} from '../src/places/tundikhel-ground.js'
import {tundikhel as site} from '../src/places/tundikhel.js'
import {Batch} from '../src/batch.js'
const data=valley(),index=cityIndex(data,places),green=greenery(data,index)
const errors=[]
function test(x,z,r,what){
  // Keep the full carriageway and a walking lane along the mapped
  // sidewalk centre clear, including at bends around the southwest corner.
  const foot=index.nearest(x,z,l=>l.k===0)
  if(index.onRoad(x,z,r,true)||foot&&foot.d<r+.58){
    const {lane:l}=foot&&foot.d<r+.58?foot:index.nearest(x,z,l=>l.k>0)
    errors.push([what,x.toFixed(1),z.toFixed(1),l.name,l.w,l.a,l.b])
    return true
  }
}
for(const [x,z,k,s] of trees)test(x,z,s*(k==='pipal'?.62:.36),k)
for(const poly of solids){
  outer:for(let i=0;i<poly.length;i++){
    const [x,z]=poly[i],[a,d]=poly[(i+1)%poly.length],n=Math.ceil(Math.hypot(x-a,z-d)*5)
    for(let j=0;j<n;j++)if(test(x+(a-x)*j/n,z+(d-z)*j/n,.105,'solid '+poly[0].map(Math.round)))break outer
  }
}
assert.equal(entrances.length,7)
assert.equal(runs.filter(r=>r.closed).length,2)
for(const [x,z,a] of entrances){
  const f=frame(x,z,a)
  for(let d=-3;d<=3;d+=.2)for(const u of [-.57,0,.57]){
    const [p,q]=f(u,d)
    if(index.inside(p,q,.42)||green.hit(p,q,.42)||inYard(p,q,.42))errors.push(['blocked entrance',x,z,p,q])
  }
}
for(const r of runs)if(r.closed)assert(index.inside(r.x,r.z,.38))
for(let i=7;i<=11;i++)for(let j=-2;j<=11;j++)for(const [x,z,k] of green.source(i,j)){
  if(!grounds(x,z))continue
  if(!trees.some(t=>t[0]===x&&t[1]===z))errors.push(['unplanned tree',x,z,k])
  if((inside(common,x,z)||inside(parade,x,z))&&x>515&&x<680&&z>248&&z<660)errors.push(['tree on field',x,z,k])
}
for(const path of site.walks)for(let i=0;i<path.length;i++){
  const [x,z]=path[i],[a,d]=path[(i+1)%path.length],n=Math.ceil(Math.hypot(a-x,d-z)*4)
  for(let j=0;j<n;j++){
    const u=x+(a-x)*j/n,v=z+(d-z)*j/n
    assert(!index.inside(u,v,.33)&&!green.hit(u,v,.27),"walker blocked at "+[u,v])
  }
}
for(const [x,z] of site.stops)assert(!index.inside(x,z,.5)&&!green.hit(x,z,.5))
// Check the shared street simulation with a phone-sized pool of walkers.
const scene=new Group(),list=walkers(24),wet={value:0}
const life=streetLife(scene,{wet},index,list,(x,z)=>!index.inside(x,z,.24)&&!green.hit(x,z,.27),()=>{})
function visit(p,first=true){
  life.prepare(p,.25,first,12,[])
  life.draw(list)
  return list.filter(w=>w.job).map(w=>w.job)
}
const pitch=[562,523],ball=scene.children[0]
assert.equal(visit(pitch).filter(j=>j.pair).length,2)
assert(ball.visible&&ball.geometry.drawRange.count>0)
const x0=ball.geometry.attributes.position.getX(0)
visit(pitch,false)
assert(Math.abs(x0-ball.geometry.attributes.position.getX(0))>.5)
wet.value=1
assert(!visit(pitch).some(j=>j.pair))
wet.value=0
const garden=visit([643,15])
assert(garden.some(j=>j.seat)&&garden.some(j=>j.route))
assert(visit([464,565]).some(j=>j.type==='call'))
const habitat=createHabitat(index,true)
habitat.update(pitch,null,.016,{hour:12,speed:0,rain:0})
for(const kind of ['dog','crow'])assert(habitat.actors.some(a=>a.kind===kind),kind)
for(const u of [-6,0,6]){
  const f=frame(598,156.8,Math.PI+.08)
  let h=0
  for(let v=7.2;v>.51;v-=.1){
    const [x,z]=f(u,v),y=index.level(x,z)
    assert(Math.abs(y-h)<.4&&!index.inside(x,z,.38),'step '+[x,z,h,y])
    h=y
  }
  assert(h>1)
}
for(const q of [0,2]){
  globalThis.galliLevel=q
  for(const s of site.sections){
    const b=new Batch()
    s.draw(b,true)
    assert(b.data.every(Number.isFinite))
    console.log(q,s.at,b.data.length/30)
  }
}
if(errors.length)console.error(...new Set(errors.map(e=>e.slice(0,3).join(" "))))
assert.equal(errors.length,0)
console.log('Tundikhel OK',trees.length,'plants,',solids.length,'solids,',entrances.length,'walk-through gates')
