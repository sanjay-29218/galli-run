// The living street without a page: map, session, traffic, people, animals and the real props,
// wired to each other as src/world.js does it. For checks that need cars and crowds in Node.
import {readFileSync,existsSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {network} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {places} from '../src/places/index.js'
import {newSession} from '../src/session.js'
import {crowd,kinds} from '../src/people.js'
import {createHabitat} from '../src/animals.js'
import {createTraffic} from '../src/traffic.js'
import {greenery} from '../src/greenery.js'
import {props} from '../src/props.js'
import {localWires,streetObstacles} from '../src/streets.js'
import {Batch} from '../src/batch.js'
import {BIKES} from '../src/ride.js'

export const noop=()=>{}
export function seeded(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
// The bodies of everything that stands beside a street, from the same models the page draws.
export async function shapes(){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),out={}
  const names=['cart','cloth','pottery','fruit','sack','pots','flowers',...Object.keys(BIKES).filter(k=>k!=='rickshaw')]
  for(const name of names){
    const file=['','bikes-','scooters-'].map(f=>'assets/runtime/'+f+name+'.glb').find(existsSync)
    const raw=readFileSync(file),end=20+raw.readUInt32LE(12),meta=JSON.parse(raw.subarray(20,end))
    // Pictures need a page; the shape does not.
    if(meta.materials)meta.materials=meta.materials.map(()=>({}))
    raw.fill(32,20,end);raw.write(JSON.stringify(meta),20)
    const {scene}=await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'')
    scene.updateMatrixWorld(true)
    const xyz=[],v=new T.Vector3(),fine=/\/(bikes|scooters)-/.test(file)
    scene.traverse(o=>{
      if(!o.isMesh||fine&&!/_0$/.test(o.name))return
      const a=o.geometry.attributes.position
      for(let i=0;i<a.count;i++){
        v.fromBufferAttribute(a,i)
        if(fine){if(!(a.array instanceof Float32Array))v.multiplyScalar(.0001)}
        else v.applyMatrix4(o.matrixWorld)
        xyz.push(v.x,v.y,v.z)
      }
    })
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    out[name]=[{geometry,material:null}]
  }
  return out
}
export function walkers(count=32){
  return Array.from({length:count},(_,id)=>{
    const kind=kinds[id%kinds.length],gender=kind[0]==='M'?'male':'female'
    return {id,kind,gender,stride:1,root:new T.Group(),pose:noop,natural:gender==='male'?1.012:1.214,
      player:{clip:'idle',play(n){this.clip=n},crossFade(n){this.clip=n},stride(n){this.clip=n}},
      live:false,hidden:false,off:0,yaw:0,pos:[0,0],beat:id,skip:0,space:.11*Math.sin(4*id+1),beside:0}
  })
}
export async function street({people:count=32,furniture=true,wild=true}={}){
  const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data))
  const session=newSession(data,index,graph),green=greenery(data,index)
  const flat=furniture?await shapes():{}
  const goods=props(new T.Group(),flat,null,data,index,false,flat)
  const list=walkers(count),built=new Set()
  let traffic,crowds,animals,first=true,parkedFor=null
  // Poles, lamps and kiosks belong to the blocks: build those round the player.
  function blocks([x,z]){
    const i0=Math.floor(x/64),j0=Math.floor(z/64)
    for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++){
      if(built.has(i+','+j))continue
      built.add(i+','+j);localWires(new Batch(),index.lanesIn(i,j),index,data,1,false)
    }
  }
  const s={data,index,graph,session,green,goods,places,list,
    combat:{fx:{burst:noop},inView:null},
    get traffic(){return traffic},get crowd(){return crowds},get animals(){return animals},
    // A fresh fleet and crowd; the map and its walls stay.
    populate(seed=1){
      Math.random=seeded(seed)
      for(const w of list)Object.assign(w,{live:false,hidden:false,still:false,stuck:false,job:null,sleep:false,dead:null,fight:null,entry:null,reaction:null,shove:null,base:null,at:null,aside:null,off2:null,cross:null})
      traffic=createTraffic(null,{data,trafficSeed:seed},null,index,graph,data.nodes,false)
      animals=createHabitat(index,false)
      const trees=Object.assign((x,z,out)=>traffic.signals.near(x,z,green.near(x,z,out)),{
        hit:(x,z,r)=>green.hit(x,z,r)||traffic.occupied(x,z,r)||traffic.signals.near(x,z,[]).some(([a,b,s])=>(x-a)**2+(z-b)**2<(r+s)**2)
      })
      const clutter=Object.assign((x,z)=>goods.near(x,z),{hit:goods.clutterHit})
      crowds=crowd(new T.Group(),{},{},index,graph.edges,data.nodes,count,trees,traffic.inspect,traffic.signals.walk,clutter,list)
      green.posts=traffic.signals.all
      traffic.bodies=out=>{
        for(const w of list)if(w.live&&!w.dead&&w.at)out.push(w.at)
        if(wild)for(const a of animals.actors){
          out.push(...a.circles)
          if(a.kind==='cow')out.push([a.x,a.z,.43+.69*a.scale])
        }
      }
      traffic.clutter=(x,z)=>traffic.signals.near(x,z,streetObstacles(x,z,green.near(x,z,goods.near(x,z,false,true))))
      session.obstacles=s.near=(x,z,riding)=>{
        const hits=goods.near(x,z,riding)
        if(!riding)crowds.near(x,z,hits)
        green.near(x,z,hits);traffic.near(x,z,hits,riding);streetObstacles(x,z,hits)
        return wild?animals.near(x,z,hits):hits
      }
      session.contact=traffic.contact
      goods.contacts=(x,z)=>{
        const out=streetObstacles(x,z,[]),player=session.walkingPosition
        if(player)out.push([...player,.4])
        return green.near(x,z,traffic.near(x,z,crowds.near(x,z,out)))
      }
      first=true;parkedFor=null
      return s
    },
    // One picture of everybody else, after the session has taken its step.
    tick(dt,{hour=12,yaw,combat=s.combat,jumped=false}={}){
      const state=session.state(),{pos:p,ride,heading,speed}=state,k=ride&&outlineOf(ride)
      if(!parkedFor||Math.hypot(parkedFor[0]-p[0],parkedFor[1]-p[1])>20){blocks(p);parkedFor=p.slice()}
      goods.update(p,first?0:dt)
      traffic.update(p,yaw??heading,dt,ride?.type==='air'?null:{kind:ride?.kind??'walk',pos:p,heading,speed,back:ride?.v<0},null,hour,jumped)
      crowds.update(p,yaw??heading,dt,first,null,ride?{speed,dir:[Math.sin(heading),-Math.cos(heading)],length:k[0],width:k[1]}:null,hour,goods.vendors,state,combat)
      if(wild)animals.update(p,null,dt,{hour,ride,speed,occupied:traffic.occupied,noise:traffic.sounds(p),rain:0})
      first=false
    }}
  return s
}
export const outlineOf=r=>r.type==='car'?[4.2,1.8]:[2,.78]
