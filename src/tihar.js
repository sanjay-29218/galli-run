import * as T from 'three'
import {terrainUniforms,terrainVertex} from './terrain.js'
import {quarter,skyline} from './tihar-layout.js'
import {vertex,fragment,matVertex,matFragment,powder} from './tihar-art.js'
import {mix} from './houses-plan.js'

// Two local streams, a sparse skyline and a tiny moving spark buffer. No city
// material variants or traversal of the shadow scene when the festival is off.
export function tihar(scene,data,index,u,small){
  const art=new T.CanvasTexture(powder())
  art.colorSpace=T.SRGBColorSpace
  const uniforms={...terrainUniforms,time:u.time,night:u.night,sight:u.sight,
    fade:{value:0},reach:{value:small?48:78},pixels:{value:900},art:{value:art}}
  const group=new T.Group()
  scene.add(group)
  function stream(limit,paint=false,wire=false){
    const array=new Float32Array(limit*6),buffer=new T.InterleavedBuffer(array,6).setUsage(T.DynamicDrawUsage)
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0))
    geometry.setAttribute(paint?'mark':'lamp',new T.InterleavedBufferAttribute(buffer,3,3))
    const material=new T.ShaderMaterial({uniforms,vertexShader:terrainVertex+(paint?matVertex:vertex),
      fragmentShader:wire?`
        varying float strength;
        void main(){gl_FragColor=vec4(.024,.014,.009,strength*.44);}`:paint?matFragment:fragment,transparent:true,depthWrite:false,side:T.DoubleSide})
    material.forceSinglePass=true
    const obj=wire?new T.LineSegments(geometry,material):paint?new T.Mesh(geometry,material):new T.Points(geometry,material)
    obj.frustumCulled=false;obj.renderOrder=paint?2:3
    obj.onBeforeRender=renderer=>{uniforms.pixels.value=renderer.domElement.height}
    group.add(obj)
    let end=0
    geometry.setDrawRange(0,0)
    return {
      reset(){end=0;buffer.clearUpdateRanges()},
      append(values){
        const n=Math.min(values.length,array.length-end)
        if(!n)return
        array.set(n===values.length?values:values.slice(0,n),end)
        buffer.addUpdateRange(end,n);end+=n
      },
      flush(){geometry.setDrawRange(0,end/6);if(end)buffer.needsUpdate=true;obj.visible=end>0}
    }
  }
  const near=stream(small?18000:60000),marks=stream(small?18000:60000,true)
  const wires=small?null:stream(52000,true,true)
  const far=stream(small?12000:48000),sparks=stream(300)
  let cx=Infinity,cz=Infinity,fx=Infinity,fz=Infinity,cache=new Map(),todo=[],ring=0,limit=0
  function load(x,z){
    const start=performance.now()
    if(Math.hypot(cx-x,cz-z)>19){
      cx=x;cz=z
      const next=new Map()
      todo=[]
      for(let i=Math.floor(x/64)-2;i<=Math.floor(x/64)+2;i++)
        for(let j=Math.floor(z/64)-2;j<=Math.floor(z/64)+2;j++){
          const d=Math.hypot((i+.5)*64-x,(j+.5)*64-z)
          if(d>uniforms.reach.value+78)continue
          const key=i*8192+j
          todo.push({i,j,d,key})
          if(cache.has(key))next.set(key,cache.get(key))
        }
      cache=next
      todo.sort((a,b)=>b.d-a.d)
      near.reset();marks.reset();wires?.reset()
    }
    const dirty=todo.length
    while(todo.length&&performance.now()-start<1.45){
      const {i,j,key}=todo.pop()
      if(!cache.has(key))cache.set(key,quarter(data,index,i,j,small))
      const [l,m,w]=cache.get(key)
      near.append(l);marks.append(m);wires?.append(w)
    }
    if(dirty){near.flush();marks.flush();wires?.flush()}
    // A growing square perimeter avoids a valley-wide search on a camera jump.
    if(Math.hypot(fx-x,fz-z)>160){
      fx=x;fz=z;ring=0;far.reset()
    }
    limit=Math.ceil((u.sight.value+200)/64)
    const rows=[]
    while(ring<=limit&&performance.now()-start<1.85){
      const a=Math.floor(fx/64),b=Math.floor(fz/64)
      for(let k=-ring;k<=ring;k++){
        skyline(data,a+k,b-ring,rows,small)
        if(ring)skyline(data,a+k,b+ring,rows,small)
        if(Math.abs(k)<ring){
          skyline(data,a-ring,b+k,rows,small)
          skyline(data,a+ring,b+k,rows,small)
        }
      }
      ring++
    }
    if(rows.length||!ring){far.append(rows);far.flush()}
  }
  let burst=-1,bx,bz,by
  function fireworks(camera){
    const t=u.time.value,id=Math.floor(t/9),age=t-id*9-2
    if(age<0||age>2.2||u.night.value<.12){sparks.reset();sparks.flush();return}
    if(burst!==id){
      burst=id
      const dir=camera.getWorldDirection(new T.Vector3()),a=Math.atan2(dir.z,dir.x)+mix(id+91)%120*.01-.6
      const range=small?195:265+mix(id+46)%110
      bx=camera.position.x+Math.cos(a)*range;bz=camera.position.z+Math.sin(a)*range
      by=69+mix(id+27)%75
    }
    const list=[bx,by,bz,5,id%5,Math.exp(-age*3.7)],count=small?27:55
    for(let k=0;k<count;k++){
      const a=k*2.4,v=13+mix(k+id)%23,dy=2*k/count-1,d=v*Math.sqrt(1-dy*dy)
      for(let j=0;j<5;j++){
        const h=age-.036*j
        if(h<0)break
        const l=(1-Math.exp(-1.7*h))*.86
        list.push(bx+Math.cos(a)*d*l,by+dy*v*l-5*h*h,bz+Math.sin(a)*d*l,4,j?0:id%5,(1-j*.18)*Math.max(0,1-age/(1.5+k%8*.1)))
      }
    }
    sparks.reset();sparks.append(list);sparks.flush()
  }
  return {on:true,update(camera,dt){
    const fade=uniforms.fade
    fade.value=Math.min(1,Math.max(0,fade.value+(this.on?1:-1)*dt*.78))
    if(!this.on&&!fade.value){
      scene.remove(group);art.dispose()
      for(const obj of group.children){obj.geometry.dispose();obj.material.dispose()}
      return false
    }
    load(camera.position.x,camera.position.z)
    fireworks(camera)
    return true
  }}
}
