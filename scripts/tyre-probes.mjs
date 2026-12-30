// Imported first by overlap-check so the street builders split at the
// actual terrain facets just as they do in the browser.
import {existsSync,readFileSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {city} from './city.mjs'
globalThis.galliHasTerrain=true

export async function wheelChecks(index,data){
  const {rise,initTerrain}=await import('../src/terrain.js')
  initTerrain(readFileSync(city.packs+'/terrain.bin'))
  const {tyreSurface}=await import('../src/tyre-surface.js')
  const {fitStruts,settleWheels}=await import('../src/struts.js')
  const {footing}=await import('../src/cars-pro.js')
  const {meshContext,pave}=await import('../src/streets-mesh.js')
  const {edge,bridge,deck}=await import('../src/streets-edge.js')
  const {Batch}=await import('../src/batch.js')
  const {CARS}=await import('../src/car.js')
  const ctx=meshContext(index,data),loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const rigs={},kinds=Object.keys(CARS),matrix=new T.Matrix4(),euler=new T.Euler()
  const log={segments:0,parked:0,moving:0,player:0,above:0,below:0,worst:0,withoutStruts:0}
  const pro={maya:'taxi',chital:'hatch',mayur:'sedan',sagar:'suv',pahad:'jeep',gurans:'pickup',yatri:'micro',pipal:'bus',neel:'private',bijuli:'tempo',makar:'tipper',sindhu:'tipper'}
  for(const name of ['car-fleet','fleet-bus','fleet-truck','fleet-service','fleet-city',...Object.keys(pro)]){
    const file=pro[name]?(Object.keys(pro).indexOf(name)<7?'cars-':'big-')+name:name
    const raw=readFileSync(new URL('../assets/runtime/'+file+'.glb',import.meta.url))
    const {scene}=await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'')
    scene.traverse(o=>{
      const model=o.name.split('_')[0],kind=pro[name]??({cab:'taxi',ev:'hatch',coach:'bus',school:'private',ambulance:'van',tanker:'tipper',freight:'tipper'}[model]??model)
      if(!o.isMesh||!CARS[kind])return
      const g=o.geometry,r=g.attributes._rig,points=new Map()
      for(let i=0;i<r.count;i++){
        if(r.getZ(i)<=.001||r.getX(i)===12)continue
        const x=r.getY(i),z=r.getW(i)
        points.set(x+'/'+z,[x,z])
      }
      if(!points.size)return
      if(![4,6].includes(points.size)&&!(kind==='tempo'&&points.size===3))throw Error(o.name+' missing wheel '+points.size)
      fitStruts(T,g,1,true)
      const rig={points,g,name:o.name}
      ;(rigs[kind]??=[]).push(rig)
      if(name==='yatri')(rigs.van??=[]).push({...rig,short:true})
      if(kind==='hatch'&&!pro[name])for(const k of ['sedan','suv'])(rigs[k]??=[]).push(rig)
    })
  }
  for(const kind of kinds)if(!rigs[kind]?.length)throw Error('No wheels for '+kind)
  function surface(){
    const actual=tyreSurface(index),tiles=new Map()
    index.tyreLevel=actual.level
    // Independent vertical ray against the unindexed triangles emitted
    // by the street builder. The game reads indexed BufferGeometry.
    function add(batch){
      const {buffer:b,length}=batch.data
      for(let i=0;i<length;i+=30){
        const tag=b[i+6]
        if(![36,60,90,91,92,93,94,95,96,98,99].includes(tag)&&!(tag===48&&Math.abs(b[i+1]-.16)<.001||tag===62&&Math.abs(b[i+1]-.092)<.001))continue
        const x=b[i],z=b[i+2],ax=b[i+10]-x,az=b[i+12]-z,bx=b[i+20]-x,bz=b[i+22]-z
        const det=ax*bz-az*bx
        if(Math.abs(det)<1e-8)continue
        const y=b[i+1]+rise(x,z)
        const tri={x,z,ax,az,bx,bz,det,y,a:b[i+11]+rise(x+ax,z+az)-y,b:b[i+21]+rise(x+bx,z+bz)-y}
        for(let u=Math.floor((x+Math.min(0,ax,bx))/5);u<=Math.floor((x+Math.max(0,ax,bx))/5);u++)
          for(let v=Math.floor((z+Math.min(0,az,bz))/5);v<=Math.floor((z+Math.max(0,az,bz))/5);v++){
            const id=u*65536+v
            if(!tiles.has(id))tiles.set(id,[])
            tiles.get(id).push(tri)
          }
      }
      actual.add(batch.finish())
    }
    function level(x,z){
      let y=index.raised(x,z)??.002
      for(const t of tiles.get(Math.floor(x/5)*65536+Math.floor(z/5))??[]){
        const a=((x-t.x)*t.bz-(z-t.z)*t.bx)/t.det,b=((z-t.z)*t.ax-(x-t.x)*t.az)/t.det
        if(a>=-1e-7&&b>=-1e-7&&a+b<=1.0000001)y=Math.max(y,t.y+a*t.a+b*t.b-rise(x,z))
      }
      return y
    }
    return {add,level}
  }
  function check(ground,c,mode,n,hit){
    const list=rigs[c.kind],rig=list[n%list.length],k=CARS[c.kind]
    const [y,pitch,roll]=footing(index,c)
    matrix.makeRotationFromEuler(euler.set(pitch+(c.pitch??c.dip??0),Math.PI-c.heading,roll+(c.roll??0),'YXZ')).setPosition(c.x,y,c.z)
    if(rig.short)matrix.scale(new T.Vector3(.936,.929,.885))
    settleWheels(index,rig.g,0,matrix)
    const m=matrix.elements
    for(const [x,z] of rig.points.values()){
      const inner=z<0&&Math.abs(x)<rig.g.attributes.twins.getZ(0)
      const slot=(z>0?0:2)+(x<0?1:0)+(inner?2:0)
      const u=m[12]+m[0]*x+m[8]*z,v=m[14]+m[2]*x+m[10]*z
      const raw=y+m[1]*x+m[9]*z-ground.level(u,v),gap=raw+(inner?rig.g.attributes.twins.getComponent(0,slot-4):rig.g.attributes.struts.getComponent(0,slot))
      log[mode]++
      if(Math.abs(raw)>.02)log.withoutStruts++
      if(!Number.isFinite(gap))throw Error('Invalid wheel height '+rig.name)
      log.worst=Math.max(log.worst,Math.abs(gap))
      if(Math.abs(gap)>.02){
        const side=gap>0?'above':'below'
        log[side]++;process.exitCode=1
        if(hit)hit('wheel',c,side,Math.abs(gap),slot)
        else if(log.above+log.below<20)console.log(JSON.stringify({type:'wheel',mode,model:rig.name,u,v,gap}))
      }
    }
  }
  // Sweep every driveable segment, both along the carriageway and
  // straddling its edge. Keep memory bounded by releasing each district.
  function valley(){
    const regions=new Map()
    for(let i=0;i<index.laneCount;i++){
      const l=index.lane(i)
      if(l.k<1||!l.d2)continue
      const id=Math.floor((l.a[0]+l.b[0])/256)*65536+Math.floor((l.a[1]+l.b[1])/256)
      if(!regions.has(id))regions.set(id,[])
      regions.get(id).push(l)
    }
    for(const lanes of regions.values()){
      const ground=surface(),b=new Batch(true)
      for(const l of lanes){
        const f=ctx.get(l)
        pave(b,f,ctx,false)
        if((l.k>=2||f.d>=7)&&bridge(f,index))deck(b,f,index)
        else if(l.k>=2)edge(b,f,index,false)
      }
      ground.add(b)
      for(const l of lanes){
        const f=ctx.get(l),kind=kinds[log.segments++%kinds.length],k=CARS[kind]
        for(const mode of ['moving','parked','player']){
          const [x,z]=f.at(f.d*.5,mode==='moving'?0:mode==='parked'?f.r-.4:-f.r+.2)
          check(ground,{x,z,kind,k,fx:f.u,fz:f.v,heading:Math.atan2(f.u,-f.v),w:k.width/2,l:k.length/2,
            pitch:mode==='player'?.017:0,roll:mode==='player'?-.025:0},mode,Math.floor(log.segments/kinds.length))
        }
      }
    }
    console.error('Wheel contacts',log)
  }
  return {check,surface,valley,log}
}

// Load the same vertex data as parked-check, dropping only texture data.
export async function streetModels(){
  const {BIKES}=await import('../src/ride.js')
  const loads=[...Object.keys(BIKES).filter(k=>k!=='rickshaw'),'cart','cloth','pottery','fruit','sack','pots','flowers']
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),art={}
  for(const name of loads){
    const file=['','bikes-','scooters-'].map(f=>'assets/runtime/'+f+name+'.glb').find(existsSync)
    const raw=readFileSync(file),end=20+raw.readUInt32LE(12),meta=JSON.parse(raw.subarray(20,end))
    if(meta.materials)meta.materials=meta.materials.map(()=>({}))
    raw.fill(32,20,end);raw.write(JSON.stringify(meta),20)
    const {scene}=await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'')
    scene.updateMatrixWorld(true)
    const xyz=[],v=new T.Vector3(),hd=/\/(bikes|scooters)-/.test(file)
    scene.traverse(o=>{
      if(!o.isMesh||hd&&!/_0$/.test(o.name))return
      const a=o.geometry.attributes.position
      for(let i=0;i<a.count;i++){
        v.fromBufferAttribute(a,i)
        if(hd){if(!(a.array instanceof Float32Array))v.multiplyScalar(.0001)}
        else v.applyMatrix4(o.matrixWorld)
        xyz.push(v.x,v.y,v.z)
      }
    })
    if(!xyz.length)throw Error("Missing geometry "+name)
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    art[name]={scene,parked:()=>[{geometry,material:new T.MeshBasicMaterial()}]}
  }
  return art
}
