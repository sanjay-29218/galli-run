// The mountains when their helper thread dies: at any job, the page must finish the work itself.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {studio} from '../src/range/bake.js'
import {kathmandu as site} from '../src/range/kathmandu.js'
let dies=0,asked=0
globalThis.RANGE_WORKER='//'
globalThis.Worker=class{
  own=studio();dead=false
  async postMessage({id,job}){
    await null
    if(this.dead||++asked===dies){this.dead=true;this.onerror({});return}
    for(const piece of this.own(job))this.onmessage({data:{id,piece}})
    this.onmessage({data:{id,done:true}})
  }
}
const {mountains}=await import('../src/range/range.js')
const raw=n=>new Uint8Array(readFileSync(`assets/range/kathmandu-${n}.bin.gz`))
const v=value=>({value}),sun=(x,y,z)=>new T.Vector3(x,y,z).normalize()
let whole
for(dies of [0,1,2,3,4,5,6]){
  asked=0
  const uniforms={sunDir:v(sun(.6,.5,.2)),solarDir:v(sun(.6,.5,.2)),direct:v(new T.Color()),cloud:v(0),wet:v(0),mist:v(0),flash:v(0)}
  const range=mountains({uniforms,horizon:'',site,early:raw('early')}),camera=new T.PerspectiveCamera()
  await range.ready
  const plain=range.group.children.reduce((n,g)=>n+(g.children?.length??0),0)
  uniforms.sunDir.value.copy(sun(.9,.1,.2));range.update(camera)
  await range.refine(raw('fine'),{stop:1,share:.6});range.choose(true)
  uniforms.sunDir.value.copy(sun(.9,-.02,.2));range.update(camera)
  await new Promise(r=>setTimeout(r,50))
  const got=[plain,range.whole.children.length,range.inspect().fine,range.inspect().triangles>1e5]
  whole??=got
  assert.deepEqual(got,whole,'helper died at job '+dies)
}
console.log('Mountains survive their helper',whole)
