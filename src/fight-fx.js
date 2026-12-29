import * as T from 'three'
import {rise} from './terrain.js'

// One small transient batch. Positions include the terrain offset because
// these unlit particles don't use the drape shader on character materials.
export function impactEffects(scene,reduced){
  let shake=0,life=0
  const bits=[],limit=72,pose=new T.Object3D(),colour=new T.Color(0)
  const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({transparent:true,opacity:.64,depthWrite:false}),limit)
  // Dust and smoke are soft round cards that face the lens.
  const c=document.createElement('canvas');c.width=c.height=64
  const g=c.getContext('2d'),fade=g.createRadialGradient(32,32,2,32,32,32)
  for(const [t,a] of [[0,.62],[.35,.4],[.7,.12],[1,0]])fade.addColorStop(t,`rgba(255,255,255,${a})`)
  g.fillStyle=fade;g.fillRect(0,0,64,64)
  const haze=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:.7,depthWrite:false}),limit)
  // Complete from the start, tints included: the title screen compiles the
  // programs that would otherwise hold up the first crash.
  for(const m of [mesh,haze]){m.setColorAt(0,colour);m.frustumCulled=m.visible=false;scene.add(m)}
  function burst(x,y,z,power,kind){
    const smoke=kind==='smoke',hit=kind==='hit',glass=kind==='glass',rnd=Math.random
    const count=smoke?1:hit?8:Math.round(12+26*power)
    y+=rise(x,z)
    for(let i=0;i<count;i++){
      const dust=smoke||hit||i%4===0,shard=glass&&!dust&&i%2
      const v=(dust?.64:4)*(.4+rnd())*power,a=6.28*rnd()
      if(bits.length===limit)bits.shift()
      bits.push({x,y,z,vx:v*Math.cos(a),vz:v*Math.sin(a),vy:smoke?1.25:dust?.75*rnd():v*.78,
        age:0,end:(smoke?1.35:hit?.22:dust?.6:.47)*(.72+rnd()*.54),dust,shard,
        size:(smoke?.42:hit?.13:dust?.3:shard?.046:.021)*(.5+rnd()*.8),
        colour:smoke?0x4a4746:hit?0xc9b79c:dust?0xa98f72:shard?0xaff3ff:0xffae36})
    }
    if(!smoke&&!reduced){shake=Math.max(shake,power*(hit?.009:.034));life=.4}
  }
  function puff(bit){
    if(bits.length<limit){bit.y+=rise(bit.x,bit.z);bits.push(bit)}
  }
  function draw(dt,camera,calm){
    if(life>0){
      life-=dt
      if(camera&&!calm){
        camera.rotateX(shake*Math.sin(life*46));camera.rotateZ(shake*.55*Math.sin(life*33))
      }
      shake*=Math.exp(-dt*8)
    }
    if(!bits.length)return
    let n=0,k=0
    for(let i=bits.length-1;i>=0;i--){
      const b=bits[i]
      b.age+=dt
      const t=b.age/b.end
      if(t>1){bits.splice(i,1);continue}
      if(!b.dust)b.vy-=dt*11
      b.x+=dt*b.vx;b.y+=dt*b.vy;b.z+=dt*b.vz
      pose.position.set(b.x,b.y,b.z)
      if(b.dust){
        // Opens fast, thins out slowly.
        pose.scale.setScalar(b.size*(.45+.75*Math.sqrt(t))*Math.min(1,(1-t)*2.2))
        if(camera)pose.quaternion.copy(camera.quaternion)
        pose.rotateZ(i*1.7+t*.6);pose.updateMatrix()
        haze.setMatrixAt(k,pose.matrix);haze.setColorAt(k++,colour.setHex(b.colour));continue
      }
      const size=b.size*(1-t*t)
      pose.scale.set(size,size*(b.shard?.27:1),size*(b.shard?1.75:6))
      pose.rotation.set(-Math.atan2(b.vy,Math.hypot(b.vx,b.vz)),Math.atan2(b.vx,b.vz),i+t*6,'YXZ')
      pose.updateMatrix()
      mesh.setMatrixAt(n,pose.matrix)
      mesh.setColorAt(n++,colour.setHex(b.colour).multiplyScalar(3))
    }
    mesh.count=n;mesh.visible=!!n
    if(n)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
    haze.count=k;haze.visible=!!k
    if(k)haze.instanceMatrix.needsUpdate=haze.instanceColor.needsUpdate=true
  }
  return {burst,draw,puff,get active(){return bits.length||life>0}}
}
