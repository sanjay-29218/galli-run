// Real mountains round a city: relief data in, picture out. See src/range/CONTRACT.md.
import * as T from 'three'
import {Q} from '../quality.js'
import {vertexShader,fragmentShader} from './look.js'
import {hangings} from './clouds.js'
import {studio} from './bake.js'

// The same questions to a worker or, where there is none, to the page itself bit by bit.
function helper(){
  let worker=null,next=1
  const waiting=new Map(),own=studio()
  // What the worker was last given and keeps: the page needs it to carry on in its place.
  let relief=null,queue=Promise.resolve()
  if(typeof RANGE_WORKER!=='undefined'&&typeof Worker!=='undefined')try{
    const url=URL.createObjectURL(new Blob([RANGE_WORKER],{type:'text/javascript'}))
    worker=new Worker(url);setTimeout(()=>URL.revokeObjectURL(url),1000)
    worker.onmessage=({data})=>{
      const w=waiting.get(data.id);if(!w)return
      if(data.piece)w.take(data.piece)
      if(data.done){waiting.delete(data.id);data.fault?w.no(Error(data.fault)):w.yes()}
    }
    // A page that forbids workers: do again here what it had been asked.
    worker.onerror=e=>{e.preventDefault?.();worker=null;const list=[...waiting.values()];waiting.clear();for(const w of list)here(w.job,w.take).then(w.yes,w.no)}
  }catch{worker=null}
  // In the order asked: they share what the earlier ones left behind.
  function here(job,take){
    const run=async()=>{
      if(relief){for(const _ of own(relief)){}relief=null}
      for(const piece of own(job)){take(piece);await new Promise(r=>setTimeout(r,0))}
    }
    return queue=queue.then(run,run)
  }
  return {ask(job,take){
    if(!worker)return here(job,take)
    if(job.packs)relief={...relief,packs:job.packs,grids:job.grids}
    if(job.box)relief={...relief,box:job.box,cell:job.cell}
    return new Promise((yes,no)=>{const id=next++;waiting.set(id,{take,yes,no,job});worker.postMessage({id,job})})
  }}
}
function picture(data,w,h,smooth){
  const t=new T.DataTexture(data,w,h)
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=smooth
  t.needsUpdate=true
  return t
}
// Big pictures go to the chip in strips, so that no single frame waits for them.
async function upload(renderer,t,pause){
  const {data,width:w,height:h}=t.image,gl=renderer.getContext()
  t.source.dataReady=false;renderer.initTexture(t)
  const own=renderer.properties.get(t).__webglTexture
  for(let y=0;y<h;y+=128){
    await pause()
    const rows=Math.min(128,h-y)
    renderer.state.activeTexture(gl.TEXTURE0);renderer.state.bindTexture(gl.TEXTURE_2D,own)
    // Other loaders are half-way through theirs: take their settings away and put them back.
    const plain={UNPACK_FLIP_Y_WEBGL:false,UNPACK_PREMULTIPLY_ALPHA_WEBGL:false,UNPACK_ALIGNMENT:4,UNPACK_ROW_LENGTH:0,UNPACK_SKIP_ROWS:0,UNPACK_SKIP_PIXELS:0}
    const theirs=Object.keys(plain).map(k=>[gl[k],gl.getParameter(gl[k])])
    for(const k in plain)gl.pixelStorei(gl[k],plain[k])
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,w,rows,gl.RGBA,gl.UNSIGNED_BYTE,data,y*w*4)
    for(const [k,v] of theirs)gl.pixelStorei(k,v)
  }
  await pause()
  renderer.state.bindTexture(gl.TEXTURE_2D,own);gl.generateMipmap(gl.TEXTURE_2D)
  t.source.dataReady=true
  // The page's own copy is not needed again: Chrome restores a lost chip by loading the page anew.
  t.image={data:null,width:w,height:h}
}
const smooth=T.MathUtils.smoothstep,{exp,min,max}=Math
export function mountains({uniforms,horizon,site,early,maxAnisotropy=4}){
  const group=new T.Group();group.matrixAutoUpdate=false;group.name='mountains'
  const work=helper(),grids=site.grids
  const shadeMap=new T.DataTexture(new Uint16Array([0]),1,1,T.RedFormat,T.HalfFloatType)
  shadeMap.magFilter=shadeMap.minFilter=T.LinearFilter;shadeMap.needsUpdate=true
  const [x0,z0,x1,z1]=site.box,cell=site.shadeCell??256
  const own={peakSun:{value:new T.Color()},snowline:{value:site.snowline??4700},zero:{value:site.zero},wind:{value:.8},
    shade:{value:shadeMap},shadeBox:{value:new T.Vector4()}}
  const all={...uniforms,...own}
  const fragment=fragmentShader(horizon)
  const levels={plain:null,fine:null}
  let showing=null,drawnSun=new T.Vector3(9,9,9),busy=false,firstShade=true
  const flat=new T.DataTexture(new Uint8Array([128,128,128,128]),1,1);flat.needsUpdate=true
  function material(name,low){
    const m=new T.ShaderMaterial({uniforms:{...all,bake:{value:flat},box:{value:new T.Vector4()}},vertexShader,fragmentShader:fragment,
      defines:{...low?{LOW:1}:{},...name===site.floor?{FLOOR:1}:{},...site.wild?{WILD:1}:{},...uniforms.planAt/*city*/&&!globalThis.POKHARA/*end*/?{PLAN:1,...low?{FLATREAD:1}:{}}:{}/*city*/,...uniforms.coverMap?{SURVEY:1}:{}/*end*/}})
    // Of two ridges at the same depth step the nearer one, drawn first, stays.
    m.depthFunc=T.LessDepth;m.name='mountains'
    return m
  }
  const pack=raw=>raw.slice()
  async function build(packs,{stop=0,share=1,low=false},pause=async()=>{},renderer=null){
    const set={group:new T.Group(),chunks:[]},pictures=[]
    set.group.matrixAutoUpdate=false
    const mats=new Map(grids.map(n=>[n,material(n,low)]))
    const pieces=[]
    await work.ask({do:'build',packs,grids,stop,share,middle:site.middle},piece=>pieces.push(piece))
    for(const piece of pieces){
      const mat=mats.get(piece.name)
      if(piece.image){
        const w=piece.w+1,h=piece.h+1,t=picture(piece.image,w,h,maxAnisotropy)
        mat.uniforms.bake.value=t
        mat.uniforms.box.value.set(piece.x0-.5*piece.cell,piece.z0-.5*piece.cell,1/(w*piece.cell),1/(h*piece.cell))
        pictures.push(t)
      }else for(const m of piece.meshes){
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.BufferAttribute(m.vertex,4));g.setIndex(new T.BufferAttribute(m.index,1))
        // Bounds are of no use to three: its picture ends at the city's far plane.
        g.boundingSphere=new T.Sphere(new T.Vector3(),1e9)
        const mesh=new T.Mesh(g,mat)
        mesh.scale.set(piece.cell,.25,piece.cell);mesh.position.set(m.at[0],0,m.at[1]);mesh.updateMatrix();mesh.matrixAutoUpdate=false
        mesh.frustumCulled=false;mesh.renderOrder=90+grids.indexOf(piece.name)
        set.group.add(mesh)
        set.chunks.push({mesh,box:new T.Box3(new T.Vector3(m.at[0],m.low,m.at[1]),new T.Vector3(m.at[0]+m.size,m.high,m.at[1]+m.size))})
        await pause()
      }
    }
    if(renderer)for(const t of pictures)await upload(renderer,t,pause)
    set.group.updateMatrixWorld(true)
    set.mats=[...mats.values()]
    return set
  }
  function show(set){
    if(!set||showing===set)return
    if(showing)group.remove(showing.group)
    showing=set;group.add(set.group)
  }
  let cards=null
  // The rough relief once more, all round and never hidden: the sky that water mirrors.
  const whole=new T.Group();whole.matrixAutoUpdate=false
  function mirrored(mesh){
    const twin=new T.Mesh(mesh.geometry,mesh.material)
    twin.matrixAutoUpdate=twin.frustumCulled=false;twin.renderOrder=mesh.renderOrder
    twin.matrix.copy(mesh.matrix);twin.matrixWorld.copy(mesh.matrix);whole.add(twin)
  }
  const ready=(async()=>{
    const packs=[pack(early)]
    show(levels.plain=await build(packs,{low:true}))
    levels.plain.chunks.forEach(c=>mirrored(c.mesh))
    await work.ask({do:'places',middle:site.middle,clouds:site.clouds??[],peaks:site.plumes},({places})=>{
      cards=hangings({uniforms:all,horizon,...places})
      if(cards){group.add(cards);mirrored(cards)}
    })
    await shadows(true)
  })()
  async function shadows(fresh){
    if(busy)return
    const dir=uniforms.sunDir.value
    if(!fresh&&dir.distanceToSquared(drawnSun)<.0028**2)return
    busy=true;drawnSun.copy(dir)
    try{
      await work.ask({do:'shade',sun:dir.toArray(),...firstShade?{box:site.box,cell,grids}:{}},({shade})=>{
        const t=own.shade.value
        if(t.image.width===shade.w){t.image.data=shade.data;t.needsUpdate=true}
        else{
          const n=new T.DataTexture(shade.data,shade.w,shade.h,T.RedFormat,T.HalfFloatType)
          n.magFilter=n.minFilter=T.LinearFilter;n.needsUpdate=true;own.shade.value=n;t.dispose()
          own.shadeBox.value.set(x0-.5*cell,z0-.5*cell,1/(shade.w*cell),1/(shade.h*cell))
        }
        firstShade=false
      })
    }finally{busy=false}
  }
  const planes=Array.from({length:4},()=>new T.Vector4()),m=new T.Matrix4()
  // Once a picture, after the camera has been placed.
  function update(camera){
    const y=uniforms.solarDir.value.y,veil=max(uniforms.cloud.value,uniforms.wet.value,uniforms.mist.value*.86),grey=smooth(veil,.23,1)
    // Sunlight at five thousand metres: whiter by day, and still there, deep pink, when the
    // streets have lost it. Through more and more air as the sun sinks.
    const way=min(26,1/max(.022,y+.043)),power=1.42*smooth(y,-.052,.02)*(1-.96*grey)
    if(uniforms.sunDir.value.y===y||y>-.04)own.peakSun.value.setRGB(power*exp(-.017*way),power*exp(-.072*way),power*exp(-.155*way))
    else own.peakSun.value.copy(uniforms.direct.value)
    shadows(false).catch(()=>{})
    if(!showing)return
    m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const e=m.elements,cx=camera.position.x,cy=camera.position.y,cz=camera.position.z
    for(let i=0;i<4;i++){
      const a=i>>1,s=i&1?-1:1
      planes[i].set(e[3]+s*e[a],e[7]+s*e[4+a],e[11]+s*e[8+a],e[15]+s*e[12+a])
    }
    for(const {mesh,box:{min:p,max:q}} of showing.chunks){
      // Lowered by the curve of the earth and, underfoot, out of the way of the streets.
      const dx=max(cx-p.x,q.x-cx),dz=max(cz-p.z,q.z-cz),low=min(p.y,cy-15)-(dx*dx+dz*dz)*6.82e-8
      let seen=true
      for(let i=0;i<4&&seen;i++){
        const n=planes[i]
        const d=n.x*(n.x>0?q.x:p.x)+n.y*(n.y>0?q.y:low)+n.z*(n.z>0?q.z:p.z)+n.w
        // Some slack: the head may still nod after this.
        if(d<-.05*(Math.abs(n.x*(q.x+p.x)*.5+n.z*(q.z+p.z)*.5+n.w)+1))seen=false
      }
      mesh.visible=seen
    }
  }
  return {group,whole,ready,update,
    get fine(){return !!levels.fine},
    // The finer relief, packed or not. `pause` is waited for between small pieces of work,
    // `warm(group)` gets the new meshes before they are shown. `stop` 1 halves the pictures of
    // the surface, `share` below 1 takes larger triangles. Asked again with others: made anew.
    async refine(raw,{renderer,pause=async()=>{},warm=async()=>{},stop=0,share=1}={}){
      await ready
      const old=levels.fine
      if(old?.stop!==stop||old.share!==share){
        const set=await build([pack(early),raw.slice()],{stop,share},pause,renderer)
        set.stop=stop;set.share=share
        await warm(set.group)
        levels.fine=set
        if(showing===old&&old)show(set)
        if(old){for(const {mesh} of old.chunks)mesh.geometry.dispose();for(const m of old.mats){m.uniforms.bake.value.dispose();m.dispose()}}
      }
    },
    // Which of the two is drawn; the plain one until the finer has come.
    choose(fine){show(fine&&levels.fine||levels.plain)},
    inspect:()=>({fine:showing===levels.fine,meshes:showing?.chunks.filter(c=>c.mesh.visible).length,triangles:showing?.chunks.reduce((n,c)=>n+(c.mesh.visible?c.mesh.geometry.index.count/3:0),0)})}
}
