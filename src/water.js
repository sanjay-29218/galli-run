import * as T from 'three'
import {Q} from './quality.js'
import {cityMaterial} from './quality-shaders.js'
import {waterFragment,waveFragment,mirrorFragment,FAST,SLOW} from './water-shader.js'
import {shoreMap} from './water-shore.js'
import {BODIES,body,code,wetVertex} from './water-body.js'
/*city*/import {depthOf} from './range/depth.js'
import {partLayers} from './terrain.js'
/*end*/
export {KINDS,BODIES,body} from './water-body.js'
// How a body of water is described, and how to add one: src/water-body.js.
const TAU=Math.PI*2
// Two sets of waves that repeat over one tile. Lengths and directions are drawn once.
function spectrum(n,low,high,metres,spread,seed){
  const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const list=[],value=Array.from({length:n},()=>new T.Vector4())
  let power=0
  for(let i=0;i<n;i++){
    const k=low*(high/low)**((i+.7*rnd())/n),a=(rnd()+rnd()+rnd()-1.5)*spread
    let x=Math.round(k*Math.cos(a)),z=Math.round(k*Math.sin(a))
    if(!x&&!z)x=1
    const real=Math.hypot(x,z)*TAU/metres,amp=.75+.5*rnd()
    // Gravity, and surface tension for the smallest.
    list.push({phase:rnd()*TAU,speed:Math.sqrt(9.81*real+7.3e-5*real**3)})
    value[i].set(x,z,amp,0);power+=amp*amp/2
  }
  for(const v of value)v.z/=Math.sqrt(power)
  return {value,tick(t){for(let i=0;i<n;i++)value[i].w=(list[i].phase-list[i].speed*t)%TAU}}
}

/*city*/// Far land has a depth scale of its own that is only right at corners: a wide surface needs some
// every CELL metres. Its triangles are cut along the lines of a grid.
const CELL=128
function grid(ring){
  const outline=[];for(let i=0;i<ring.length;i+=2)outline.push(new T.Vector2(ring[i],ring[i+1]))
  const points=[],index=[],known=new Map()
  const corner=([x,z])=>{
    const key=Math.round(x*100)+','+Math.round(z*100)
    let k=known.get(key)
    if(k===undefined){known.set(key,k=points.length);points.push(new T.Vector2(x,z))}
    return k
  }
  const cut=(poly,axis)=>{
    if(axis>1){const c=poly.map(corner);for(let k=2;k<c.length;k++)index.push(c[0],c[k-1],c[k]);return}
    const all=poly.map(p=>p[axis]),lo=Math.floor(Math.min(...all)/CELL),hi=Math.ceil(Math.max(...all)/CELL)
    for(let k=lo;k<hi;k++){
      let part=poly
      for(const [at,side] of [[k*CELL,1],[(k+1)*CELL,-1]]){
        const out=[]
        for(let i=0;i<part.length;i++){
          const p=part[i],q=part[(i+1)%part.length],a=(p[axis]-at)*side,b=(q[axis]-at)*side
          if(a>=0)out.push(p)
          if(a*b<0){const t=a/(a-b),r=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];r[axis]=at;out.push(r)}
        }
        part=out
      }
      if(part.length>2)cut(part,axis+1)
    }
  }
  for(const f of T.ShapeUtils.triangulateShape(outline,[]))cut(f.map(i=>[outline[i].x,outline[i].y]),0)
  return {points,index}
}

/*end*/export function createWater({renderer,uniforms,data,small,vertex,sky,index}){
  const float=!!renderer.getContext().getExtension('EXT_color_buffer_float'),type=float?T.HalfFloatType:T.UnsignedByteType
  const size=small?128:256
  const waves=new T.WebGLRenderTarget(size,size,{type,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,anisotropy:small?2:6})
  const heavens=new T.WebGLCubeRenderTarget(small?128:256,{type,depthBuffer:true,generateMipmaps:false,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
  const mirror=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
  const fast=spectrum(FAST,2,26,5.2,1.35,71),slow=spectrum(SLOW,1,11,60,.95,5)
  const shore=shoreMap(data,small),nothing=[0,1,2,3,4,5]
  const u={...uniforms,waves:{value:waves.texture},heavens:{value:heavens.texture},mirror:{value:mirror.texture},
    shoreMap:{value:shore.tex},shoreAt:{value:shore.at},wind:{value:.6},mirrorOn:{value:0},stirred:{value:0},
    mirrorView:{value:new T.Matrix4()},mirrorShift:{value:new T.Vector3()},mirrorSize:{value:new T.Vector2(1,1)},
    stir:{value:nothing.map(()=>new T.Vector4())},stirWay:{value:nothing.map(()=>new T.Vector4())}}
  const make=(defines,vertexShader=vertex)=>{
    const m=cityMaterial(new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader:waterFragment,side:T.DoubleSide,defines:{LEVEL:globalThis.galliLevel??2,...defines}}))
    m.name='water';return m
  }
  const street=make({STREET:1}),plain=make({})
  // At one level above the sea, however far: beyond the last drawn hill it lies on the far land.
  const wide=make({LAKE:1},`
/*city*/${globalThis.POKHARA?depthOf+partLayers:''}/*end*/    varying float groundRise;varying vec3 vN,vTint,vRelative;varying vec2 vUV;varying float vTile;
    attribute vec3 shade;
    void main(){
      vUV=uv;vTint=shade;vTile=44.;vN=vec3(0.);
      groundRise=position.y;vRelative=position-cameraPosition;
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      gl_Position.z=min(gl_Position.z,/*city*/${globalThis.POKHARA?'gl_Position.w*(rangeDepth(gl_Position.w)-2.4e-7)':`/*end*/gl_Position.w-.06/*city*/`}/*end*/);
/*city*/${globalThis.POKHARA?'gl_Position.z-=nearer(position.y)*gl_Position.w;\n':''}/*end*/    }`)

  // Which picture last had water in it.
  // Drawn is not yet seen: a pond behind houses must cost nothing. The chip is asked whether any
  // point of it came through, and answers a picture or two later. A still cannot wait for that.
  let picture=0,seen=-9,kept=-9,shown=false,camera=null,clock=0,still=false,open=null
  const gl=renderer.getContext(),asked=[],spare=[]
  const notice=(_r,_s,cam,_g,material)=>{
    if(cam!==camera||material.name!=='water'||seen===picture)return
    if(still||asked.length>40)seen=picture
    else{open={q:spare.pop()??gl.createQuery(),picture};gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE,open.q)}
  }
  const answer=()=>{
    if(open){gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);asked.push(open);open=null}
  }
  function answers(){
    while(asked.length){
      const a=asked[0],old=picture-a.picture>60 // the chip was lost, or is far behind
      if(!old&&!gl.getQueryParameter(a.q,gl.QUERY_RESULT_AVAILABLE))return
      if(old||gl.getQueryParameter(a.q,gl.QUERY_RESULT))seen=Math.max(seen,a.picture)
      asked.shift()
      if(old)gl.deleteQuery(a.q);else spare.push(a.q)
    }
  }
  const dress=mesh=>{mesh.renderOrder=92;mesh.onBeforeRender=notice;mesh.onAfterRender=answer;mesh.userData.water=true;return mesh}

  const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)),flat=new T.Camera()
  const screen='varying vec2 st;void main(){st=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
  const pass=(fragmentShader,uniforms)=>{
    const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms,vertexShader:screen,fragmentShader,depthTest:false,depthWrite:false}))
    m.frustumCulled=false;return m
  }
  const ripple=pass(waveFragment,{fast,slow}),frames={frame:{value:null},zbuffer:{value:null},nearZ:{value:.15},farZ:{value:2600}},keep=pass(mirrorFragment,frames)
  const into=(target,face,draw)=>{
    const saved=renderer.getRenderTarget(),clear=renderer.autoClear
    try{renderer.setRenderTarget(target,face);draw()}finally{renderer.setRenderTarget(saved);renderer.autoClear=clear}
  }

  // The sky with its mountains on the faces of a cube, one face now and then.
  const cube=new T.CubeCamera(.1,2600,heavens),dome=new T.Scene(),light=new T.Vector4(9,9,9,9),now=new T.Vector4()
  cube.coordinateSystem=renderer.coordinateSystem;cube.updateCoordinateSystem()
  dome.matrixWorldAutoUpdate=false
  let face=0
  const upper=[0,1,2,4,5] // all but the one that looks down
  function paintSky(k,last){
    heavens.texture.generateMipmaps=last
    dome.children=sky.children
    try{into(heavens,upper[k],()=>renderer.render(dome,cube.children[upper[k]]))}finally{dome.children=[];heavens.texture.generateMipmaps=false}
  }
  function heavensNow(cam){
    const d=uniforms.solarDir.value
    now.set(d.x,d.y,d.z,uniforms.cloud.value+uniforms.wet.value+uniforms.mist.value)
    const moved=Math.hypot(now.x-light.x,now.y-light.y,now.z-light.z,now.w-light.w)
    // Not by lightning: it is gone before the five faces are, and would stay in one of them.
    if(moved<.03&&(picture%14||uniforms.flash.value>.01))return
    cube.position.copy(cam.position);cube.updateMatrixWorld(true)
    sky.group.updateMatrixWorld()
    if(moved>=.03){light.copy(now);for(let k=0;k<5;k++)paintSky(k,k===4)}
    else{paintSky(face,true);face=(face+1)%5}
  }

  const list=[]
  const water={
    uniforms:u,materials:[street,plain,wide],street,plain,wetVertex,dress,shore,BODIES,body,
    stir(x,z,{radius=.4,power=.1,vx=0,vz=0,spray=0}={}){list.push([x,z,radius,power,vx,vz,spray])},
    surface(ring,b/*city*/,mapped=false/*end*/){
      const points=[];for(let i=0;i<ring.length;i+=2)points.push(new T.Vector2(ring[i],ring[i+1]))
/*city*/      const fine=globalThis.POKHARA?grid(ring):null
      if(fine)points.splice(0,points.length,...fine.points)
/*end*/      const c=code(b),g=new T.BufferGeometry(),n=points.length,p=new Float32Array(n*3),s=new Float32Array(n*3),uv=new Float32Array(n*2)
      points.forEach((q,i)=>{p.set([q.x,b.level??0,q.y],3*i);s.set(c.slice(2),3*i);uv.set(c.slice(0,2),2*i)})
      g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('shade',new T.BufferAttribute(s,3));g.setAttribute('uv',new T.BufferAttribute(uv,2))
      g.setIndex(/*city*/fine?fine.index:/*end*/T.ShapeUtils.triangulateShape(points,[]).flat())
      const mesh=dress(new T.Mesh(g,wide)),away=shore.add(ring,Math.hypot(...b.flow)?b.flow:null)
      mesh.matrixAutoUpdate=false
      const remove=/*city*/!mapped&&/*end*/index?.addSurface(ring,b)
      g.addEventListener('dispose',()=>{away();remove?.()})
      return mesh
    },
    // Before the picture. `whole`: a still is taken, nothing may be missing.
    before(cam,dt,focus,hour,whole){
      camera=cam;still=whole;picture++;clock+=dt;answers()
      const wet=uniforms.wet.value
      // Still at dawn, a breeze from the south-west from noon on, calm again after sunset.
      const day=Math.max(0,1-Math.abs(hour-14.5)/6.5),goal=Math.min(1,.10+.9*Math.min(1,day*1.5)+.6*wet)
      u.wind.value+=(goal-u.wind.value)*(whole?1:Math.min(1,dt*.4))
      if(list.length>1)list.sort((a,b)=>Math.hypot(a[0]-focus[0],a[1]-focus[1])-Math.hypot(b[0]-focus[0],b[1]-focus[1]))
      for(let i=0;i<nothing.length;i++){
        const e=list[i]
        if(!e){u.stir.value[i].w=0;continue}
        const v=Math.hypot(e[4],e[5])
        u.stir.value[i].set(e[0],e[1],e[2],e[3]);u.stirWay.value[i].set(v?e[4]/v:0,v?e[5]/v:0,v,e[6])
      }
      u.stirred.value=list.length?1:0;list.length=0
      shore.update(focus,whole,.6)
      const here=picture-seen<8
      if(here||whole||picture<4){
        fast.tick(clock);slow.tick(clock)
        into(waves,0,()=>renderer.render(ripple,flat))
        if(Q.shader>0)heavensNow(cam)
      }
      // The kept picture is only good for the very next one.
      u.mirrorOn.value=shown&&kept===picture-1&&Q.shader===2?1:0
      u.mirrorShift.value.add(cam.position)
    },
    // After it: keep a small copy for the reflections of the next.
    after(frame,cam){
      shown=false
      if(picture-seen>7||Q.shader!==2||!frame.depthTexture||!float)return
      const w=Math.ceil(frame.width/2),h=Math.ceil(frame.height/2)
      if(mirror.width!==w||mirror.height!==h)mirror.setSize(w,h)
      frames.frame.value=frame.texture;frames.zbuffer.value=frame.depthTexture;frames.nearZ.value=cam.near;frames.farZ.value=cam.far
      into(mirror,0,()=>{renderer.autoClear=false;renderer.render(keep,flat)})
      u.mirrorSize.value.set(w,h)
      const m=u.mirrorView.value.copy(cam.matrixWorldInverse)
      m.elements[12]=m.elements[13]=m.elements[14]=0
      m.premultiply(cam.projectionMatrix)
      u.mirrorShift.value.copy(cam.position).negate()
      kept=picture;shown=true
    },
    warm(){
      const saved=renderer.getRenderTarget(),work=[]
      for(const [m,t] of [[ripple,waves],[keep,mirror]]){renderer.setRenderTarget(t);work.push(renderer.compileAsync(m,flat))}
      renderer.setRenderTarget(saved);return Promise.all(work)
    },
    get seen(){return picture-seen<8}
  }
  globalThis.galliWater=water
  return water
}
