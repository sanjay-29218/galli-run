import * as T from 'three'
import {hash,meshContext} from './streets-mesh.js'
import {bridge} from './streets-edge.js'
import {lamps,lampHead,lampLook} from './streets-furniture.js'
import {floodPools} from './floodlights.js'
import {crossings} from './junctions-map.js'

// Every light after dark that is not a surface of its own: the map of light on the streets
// near the player, the glow round lamps and headlights, and the valley full of points.
// `evening` (src/light.js) is [lamps on 0..1, share of lit windows, traffic, hour].
const R=192,SIZE=512
// A counter shuts by its trade. The same rule stands in the city's shader.
const shut=(id,h)=>h>20.9+id*1.7%2.3||h<5.8
export const spotHash=(x,z)=>hash(Math.round(x*3)*7919+Math.round(z*3))

// Lanes have no lamp posts: a bulb over a gate or a door, on the first wall beside the way.
function bulbs(l,index){
  const d=Math.sqrt(l.d2),out=[]
  if(d<5)return out
  const n=Math.max(1,Math.round(d/34))
  if(n===1&&spotHash(...l.a)>d/26)return out
  const u=l.dx/d,v=l.dz/d
  for(let i=0;i<n;i++){
    const s=d*(i+.5)/n,seed=spotHash(l.a[0]+s,l.a[1])
    for(const k of seed<.5?[1,-1]:[-1,1]){
      let hit=null
      for(let o=l.w*.5;o<l.w*.5+5;o+=.35){
        const x=l.a[0]+u*s-v*k*o,z=l.a[1]+v*s+u*k*o
        if(index.inside(x,z)){hit=[x+v*k*.42,z-u*k*.42];break}
      }
      if(!hit||index.inside(...hit))continue
      out.push({x:hit[0],z:hit[1],y:2.7+seed*.6,look:seed%.1<.036?2:1,size:.5,lane:true,seed});break
    }
  }
  return out
}

export function streetLights(data,index){
  const canvas=()=>{const c=document.createElement('canvas');c.width=c.height=SIZE;return c}
  const at=new T.Vector2(1e9,1e9),c=canvas(),spots=canvas(),cache=new WeakMap(),lanes=new Map()
  const ctx=c.getContext('2d',{alpha:false}),dots=spots.getContext('2d',{alpha:false})
  const tex=new T.CanvasTexture(c),emitters=new T.CanvasTexture(spots)
  tex.flipY=emitters.flipY=false
  const stamp=(color,stops)=>{
    const s=document.createElement('canvas');s.width=s.height=64
    const a=s.getContext('2d'),g=a.createRadialGradient(32,32,0,32,32,32)
    for(const [k,o] of stops)g.addColorStop(k,`rgba(${color},${o})`)
    a.fillStyle=g;a.fillRect(0,0,64,64)
    return s
  }
  // Light of a lamp on flat ground, its reflector spreading it, out to 34 m: h^3/(h^2+d^2)^1.5.
  const pool=Array.from({length:9},(_,i)=>{const d=i/8*34;return [i/8,(Math.pow(130/(130+d*d),1.5)*(1-i/8)).toFixed(3)]})
  const soft=[[0,1],[.4,.47],[1,0]]
  const warm=stamp('255,0,0',pool),cool=stamp('0,255,0',pool),shop=stamp('190,120,0',soft),bulb=stamp('255,20,0',soft),court=stamp('0,0,255',soft)
  const ink=[null,stamp('255,150,50',soft),stamp('190,215,255',soft)]
  // Counters, lit boards and small lamps of the blocks and places as they were built.
  function collect(g){
    const {tile,position,shade,uv}=g.attributes,points=[],used=new Set(),order=g.index?.array
    for(let k=0;k<(order?.length??tile.count)-2;k+=3){
      const i=order?order[k]:k,id=tile.getX(i),lamp=id===89
      if(!lamp&&id!==79&&id!==114&&(id<9||id>=24||id===10||id===12||id===15||id===17||position.getY(i)>4))continue
      // Street lamps are known from the map, whether their block stands or not.
      if(lamp&&shade.getY(i)>.97&&shade.getZ(i)>.999&&shade.getX(i)<.96||lamp&&shade.getX(i)<.6)continue
      const j=order?order[k+2]:k+2,x=(position.getX(i)+position.getX(j))*.5,z=(position.getZ(i)+position.getZ(j))*.5
      const key=Math.round(x)*32768+Math.round(z)
      if(used.has(key))continue
      used.add(key)
      const y=(position.getY(i)+position.getY(j))*.5
      if(lamp&&y>7&&Math.abs(shade.getZ(i)-.706)<.004)continue
      const span=Math.hypot(position.getX(i)-position.getX(j),position.getZ(i)-position.getZ(j),position.getY(i)-position.getY(j))
      points.push({x,y,z,lamp,trade:id===114?Math.floor(uv.getX(i)):id===79?0:id,look:lamp&&shade.getZ(i)>.95?2:1,size:Math.min(.8,.16+span*.5)})
    }
    cache.set(g,points)
    return points
  }
  const context=()=>meshContext(index,data)
  function along(l){
    let list=lanes.get(l.id)
    if(list)return list
    if(l.k>=2&&l.w>=4){
      const f=context().get(l),stand=lamps(f,index,context()),step=l.name==='Ring Road'?34:32
      list=bridge(f,index)?[]:stand.flatMap(s=>{
        const look=lampLook(f,s.a),h=lampHead(f,s.a,s.k)
        return look?[{x:h.p[0],z:h.p[1],y:h.h-.2,look,size:1.5,street:true,seed:spotHash(...s.p)}]:[]
      })
      // Where a sign or the next carriageway leaves no room for the post, the road is lit all the
      // same: by its neighbours across the way and the masts of the junctions.
      for(let a=step-(f.station+8)%step;a<f.d;a+=step)if(!stand.some(s=>Math.abs(s.a-a)<3)){
        const n=Math.floor((f.station+a)/step),h=lampHead(f,a,l.way?-l.way:n%2?1:-1)
        list.push({x:h.p[0],z:h.p[1],y:0,look:lampLook(f,a)||1,hidden:true,seed:spotHash(...h.p)})
      }
    }else list=bulbs(l,index)
    if(lanes.size>9000)lanes.clear()
    lanes.set(l.id,list);return list
  }
  function* gather(x,z){
    const out=[],i0=Math.floor((x-R)/64),j0=Math.floor((z-R)/64)
    for(let i=i0;i<=i0+6;i++)for(let j=j0;j<=j0+6;j++){
      for(const l of index.lanesIn(i,j))for(const s of along(l))out.push(s)
      yield
    }
/*city*/    if(globalThis.POKHARA)for(const place of index.places??[])for(const s of place.pathLights??[])
      if(Math.abs(s.x-x)<R+24&&Math.abs(s.z-z)<R+24)out.push(s)
/*end*/    for(const [a,b,range] of crossings)if(Math.abs(a-x)<R+40&&Math.abs(b-z)<R+40)out.push({x:a,z:b,y:0,look:2,hidden:true,wide:Math.min(62,34+range),seed:.1})
    return out
  }
  let dirty=true,work=null,aim=null,shown=-1,hours=-1
  const near={list:[],turn:0}
  function paint(scene,[x0,z0],on,hour){
    at.set(x0,z0)
    ctx.clearRect(0,0,SIZE,SIZE);ctx.globalCompositeOperation='lighter'
    dots.clearRect(0,0,SIZE,SIZE);dots.globalCompositeOperation='lighter'
    floodPools(ctx,court,at)
    const list=near.list
    const put=(s,a,r,w)=>{ctx.globalAlpha=a;ctx.drawImage(w,256+(s.x-x0)*4/3-r,256+(s.z-z0)*4/3-r,r*2,r*2)}
    const dot=(s,a,r)=>{dots.globalAlpha=a;dots.drawImage(ink[s.look],256+(s.x-x0)*2-r,256+(s.z-z0)*2-r,r*2,r*2)}
    for(const s of list){
      if(s.seed*.8+.05>on||s.lane&&hour>1&&hour<4.5&&s.seed>.6)continue
      put(s,s.lane?.55:s.hidden?.8:.95,s.wide??(s.lane?9:46),s.lane?bulb:s.look===2?cool:warm)
/*city*/      if(globalThis.POKHARA&&s.spill)put(s,s.spill,13,court)
/*end*/      if(!s.hidden)dot(s,s.lane?.8:1,s.lane?3:6)
    }
    // One pool for each 4 m of shop front, or rows of counters would add up to daylight.
    const taken=new Set(),free=s=>{const k=Math.round(s.x/4)*8192+Math.round(s.z/4);return !taken.has(k)&&taken.add(k)}
    // Blocks behind the player count as well: they come into view without being built again.
    scene.traverse(o=>{
      const g=o.geometry
      if(!g?.attributes.tile||!g.attributes.shade)return
      for(const s of cache.get(g)??collect(g)){
        if(Math.abs(s.x-x0)>R+6||Math.abs(s.z-z0)>R+6)continue
        if(s.lamp){if(free(s))put(s,.6,9,s.look===2?shop:bulb);dot(s,.9,3);list.push(s)}
        else if(!shut(s.trade,hour)){if(free(s))put(s,.62,8,shop);dot(s,.6,3)}
      }
    })
    tex.needsUpdate=true;emitters.needsUpdate=true;near.turn++
  }
  function update(scene,p,fresh,evening){
    const {x:on,w:hour}=evening
    dirty||=fresh
    if(on<.001)return
    const far=Math.max(Math.abs(p[0]-at.x),Math.abs(p[1]-at.y))
    // Dusk brings the lamps one after another, closing time takes the counters away.
    if(Math.abs(on-shown)>.05||Math.abs(hour-hours)>.12)dirty=true
    if(work&&far>120)work=null
    if(!work){
      if(!dirty&&far<34)return
      aim=[Math.round(p[0]),Math.round(p[1])];work=gather(...aim);dirty=false;shown=on;hours=hour
    }
    const until=far>120?Infinity:performance.now()+1
    for(let step;;){
      step=work.next()
      if(step.done){near.list=step.value;work=null;paint(scene,aim,on,hour);return}
      if(performance.now()>until)return
    }
  }
  return {uniforms:{monument:{value:[0,0,0,0]},emitters:{value:emitters},lightField:{value:tex},fieldAt:{value:at}},update,near}
}
