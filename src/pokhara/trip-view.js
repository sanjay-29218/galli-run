import {Group,Mesh,ShaderMaterial,BufferGeometry,InterleavedBuffer,InterleavedBufferAttribute} from 'three'
import {cityMaterial} from '../quality-shaders.js'
import {Batch} from '../batch.js'
import {seats,swingFrame} from './swings.js'
import {rise} from '../terrain.js'
import {kit as hills} from './hills/index.js' // HILLS
import {zipline,raftHeading,boardRaft} from './activities.js'
import {canopy,rider,trolley,hull,oars,wire,raft,crew,trestles,plank} from './activity-models.js'

// Use the game’s surface shader with a model matrix. Local suspension lines and
// seats are rigid even over a steep slope. The cable already has absolute y.
export function tripView(scene,skin){
  const vertexShader=skin.vertexShader.replace('vP=drape(vP);',
    'vP=(modelMatrix*vec4(vP,1.)).xyz; groundRise=elevation(vP.xz); vN=mat3(modelMatrix)*vN;')
  const material=cityMaterial(new ShaderMaterial({uniforms:skin.uniforms,side:skin.side,defines:{...skin.defines},
    vertexShader,fragmentShader:skin.fragmentShader}))
  function part(parent,make){
    const batch=new Batch(),geometry=new BufferGeometry(),mesh=new Mesh(geometry,material)
    parent.add(mesh)
    let data
    function update(r){
      batch.data.length=0
      make(batch,r)
      const {length,buffer}=batch.data
      // The bungee cord shortens and the streaks appear only in free fall.
      if(!data||length>data.array.length){
        if(data)geometry.dispose()
        data=new InterleavedBuffer(new Float32Array(length),10)
        for(const [name,n,i] of [['position',3,0],['shade',3,3],['tile',1,6],['uv',2,7],['bend',1,9]])
          geometry.setAttribute(name,new InterleavedBufferAttribute(data,n,i))
      }
      geometry.setDrawRange(0,length/10)
      data.array.set(buffer.subarray(0,length));data.needsUpdate=true
    }
    return {mesh,update}
  }
  const line=part(scene,b=>wire(b,zipline({ground:rise})))
  line.update()
  const root=new Group()
  root.visible=false;scene.add(root)
  const rigs=new Map()
  function assemble(kind){
    const group=new Group(),wing=kind==='tandem'
    root.add(group)
    const fixed=part(group,b=>wing?canopy(b):kind==='zip'?trolley(b):kind==='raft'?raft(b):hull(b))
    fixed.update()
    const moving=part(group,(b,r)=>{
      if(kind==='raft'){crew(b,r);return}
      if(wing)rider(b,r,false)
      if(kind==='doonga')oars(b,r)
      rider(b,r)
    })
    moving.mesh.frustumCulled=false
    const rig={group,moving,fixed:fixed.mesh}
    rigs.set(kind,rig)
    return rig
  }
  // The lodge raft waits where it was left.
  const idle=new Group(),waiting=part(idle,b=>raft(b));waiting.update();scene.add(idle)
  const moor=pos=>{idle.position.set(pos[0],0,pos[1]);idle.rotation.y=Math.PI-raftHeading;idle.updateMatrixWorld(true)}
  moor(boardRaft(0).pos)
  // Bow wave, and a ring where each blade goes in (src/water.js).
  function wash(x,z,heading,v,stroke,pull){
    const water=globalThis.galliWater,s=Math.sin(heading),c=Math.cos(heading)
    if(!water)return
    water.stir(x+s*1.2,z-c*1.2,{radius:.95,power:Math.min(.3,.05+.13*Math.abs(v)),vx:s*v,vz:-c*v})
    const dip=Math.sin(stroke)*Math.min(1,Math.abs(pull))
    if(dip>.15)for(const side of [-1,1])water.stir(x+side*c*1.9-s*.5,z+side*s*1.9+c*.5,{radius:.3,power:.24*dip})
  }
  let current=null
  // Old Bishnu in the boat race, in a boat of the same kind.
  let bishnu=null,strokes=0
  function rival(at,dt){
    if(!at){if(bishnu)bishnu.group.visible=false;return}
    if(!bishnu){
      const group=new Group();scene.add(group)
      part(group,b=>hull(b)).update()
      bishnu={group,moving:part(group,(b,r)=>{oars(b,r);rider(b,r,false)})}
      bishnu.moving.mesh.frustumCulled=false
    }
    const {group}=bishnu
    strokes+=dt*(at[3]===0?0:3.4);group.visible=true
    bishnu.moving.update({kind:'doonga',phase:'rowing',stroke:strokes%(2*Math.PI),pull:1,roll:0})
    group.position.set(at[0],.09+.02*Math.sin(strokes),at[1]);group.rotation.set(0,Math.PI-at[2],.02*Math.sin(strokes*.5),'YXZ')
    group.updateMatrixWorld(true)
    wash(at[0],at[1],at[2],at[3]===0?0:1.5,strokes,at[3]===0?0:1)
  }
  // Load the frame with the ropes so they are never seen hanging in air
  // while the other places are streaming in after a map jump.
  const boat=()=>hills.ready?.boats.view({part,scene,Group,hull,rider,oars,rise,host:hills.host})
  let own=null,clock=0,hire
  const swings=new Group(),[sx,sz]=swingFrame.at
  scene.add(swings)
  swings.position.set(sx,rise(sx,sz),sz)
  swings.rotation.y=Math.PI-swingFrame.heading
  part(swings,trestles).update()
  const planks=seats.map(({u,high})=>{
    const {mesh,update}=part(swings,plank)
    update()
    mesh.position.set(-u,high,0)
    return mesh
  })
  function update(r,hide,focus,dt){
    clock+=dt
    const seated=r?.kind==='swing'
    swings.visible=Math.abs(sx-focus[0])<115&&Math.abs(sz-focus.at(-1))<115
    if(swings.visible){
      for(const [i,m] of planks.entries())
        m.rotation.x=seated&&r.seat.id===i?-r.a:.026*Math.sin(clock*2.13+i*2.4)
      swings.updateMatrixWorld(true)
    }
    own??=hills.ready?.rigs({part,scene,Group})
    if(r?.craft){
      root.visible=false
      hire??=boat()
      hire.update(r,hide,dt)
      return
    }
    hire?.hide()
    if(own?.update(r,hide)||own?.mine(r)){root.visible=false;return}
    root.visible=!!r&&!hide&&!seated
    if(r?.kind==='raft')moor(r.pos)
    idle.visible=r?.kind!=='raft'||hide
    if(!root.visible)return
    if(current)current.group.visible=false
    current=rigs.get(r.kind)??assemble(r.kind)
    current.group.visible=true
    current.moving.update(r)
    if(r.kind==='tandem'){
      const k=Math.max(.02,r.wing)
      current.fixed.scale.set(.55+.45*k,k,1)
      current.fixed.position.z=-3*(1-k)
    }
    // A rope raft never turns round: only the people face the other way.
    if(r.kind==='raft')current.moving.mesh.rotation.y=r.back?Math.PI:0
    root.position.set(r.pos[0],r.y,r.pos[1])
    root.rotation.set(-(r.pitch??0),Math.PI-(r.kind==='raft'?raftHeading:r.heading),r.roll??0,'YXZ')
    root.updateMatrixWorld(true)
    if(r.kind==='doonga')wash(...r.pos,r.heading,r.v,r.stroke,r.pull)
    if(r.kind==='raft')wash(...r.pos,r.heading,r.v,0,0)
  }
  function chase(camera,r,yaw,pitch,inside){
    if(r.craft)return hills.ready.boats.chase(camera,r,yaw,pitch,inside)
    if(own?.mine(r))return own.chase(camera,r,yaw,pitch,inside)
    const [x,z]=r.pos,fly=r.kind==='tandem',boat=r.kind==='doonga'||r.kind==='raft'
    if(r.kind==='swing'){
      const back=inside?-.08:4.15,up=inside?1.18:1.89,lead=inside?8:.48
      camera.position.set(x-back*Math.sin(yaw),r.y+up+back*pitch,z+back*Math.cos(yaw))
      camera.lookAt(x+lead*Math.sin(yaw),r.y+(inside?up-lead*pitch:.84),z-lead*Math.cos(yaw))
      return
    }
    const back=inside?-.48:fly?Math.min(28,15+Math.max(0,r.agl)*.21):boat?8.4:11
    const up=inside?r.kind==='raft'?1.95:1.51:fly?Math.min(16,5.5+r.agl*.15):boat?3.5:4
    const cx=x-back*Math.sin(yaw),cz=z+back*Math.cos(yaw)
    camera.position.set(cx,Math.max(r.y+up+back*pitch,rise(cx,cz)+1.6),cz)
    const lead=inside?8:fly?6:3
    camera.lookAt(x+lead*Math.sin(yaw),r.y+(inside?1.5-pitch*8:fly?3.15:1),z-lead*Math.cos(yaw))
  }
  return {update,chase,rival,boat}
}
