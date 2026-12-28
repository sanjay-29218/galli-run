import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {dress} from './skin.js'
import {receiveCityShadows} from './sunlight.js'

// Bake small parts together. Four colour passes in all, including the two
// skinned meshes. There is never more than one post within street detail.
function parts(lit){
  const pos=[],normal=[],colour=[],indices=[]
  function add(geometry,tint,x,y,z){
    const k=pos.length/3,c=new T.Color(tint)
    const g=geometry.translate(x,y,z)
    pos.push(...g.attributes.position.array);normal.push(...g.attributes.normal.array)
    for(let i=0;i<g.attributes.position.count;i++)colour.push(c.r,c.g,c.b)
    for(const i of g.index.array)indices.push(k+i)
  }
  function mesh(){
    const g=new T.BufferGeometry()
    for(const [name,list] of [['position',pos],['normal',normal],['color',colour]])
      g.setAttribute(name,new T.Float32BufferAttribute(list,3))
    g.setIndex(indices)
    return new T.Mesh(g,receiveCityShadows(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),lit))
  }
  return {add,mesh}
}
const blue=0x145295,white=0xfaf9ec,rim=0x24384f,metal=0xbcc6cb,gold=0xe6be5d
const drum=(rt,rb,h,start=0,angle=2*Math.PI)=>new T.CylinderGeometry(rt,rb,h,angle>6?32:4,1,angle<6,start,angle)
function podium(lit){
  const {add,mesh}=parts(lit)
  add(drum(.91,.96,.13),rim,0,.053,0)
  add(drum(.85,.88,.45),white,0,.335,0)
  add(drum(.866,.875,.16),blue,0,.335,0)
  add(drum(.89,.89,.055),blue,0,.55,0)
  add(drum(.86,.86,.018),0x63717b,0,.581,0)
  add(drum(.031,.047,2.34),metal,0,1.735,-.735)
  for(let i=0;i<5;i++)add(drum(.048,.048,.16),blue,0,.73+i*.42,-.735)
  add(new T.BoxGeometry(.059,.059,.84),metal,0,2.91,-.35)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,paint=i%2?white:blue,sector=Math.PI/6
    add(drum(.084,.84,.249,a,sector),paint,0,3.166,0)
    add(drum(.84,1.31,.19,a,sector),paint,0,2.947,0)
    add(drum(1.31,1.316,.118,a,sector),paint,0,2.794,0)
    add(drum(1.317,1.319,.02,a,sector),gold,0,2.738,0)
    const rib=new T.CylinderGeometry(.011,.011,1.35,5).rotateX(1.889).translate(0,0,.65).rotateY(a)
    add(rib,metal,0,3.034,0)
  }
  add(drum(.055,.099,.11),rim,0,3.325,0)
  return mesh()
}
function uniform(mat){
  const city=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>'traffic-officer'
  mat.onBeforeCompile=s=>{
    city(s)
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
      float f=.57+.54*sqrt(max(0.,albedo.r+albedo.g));
      float x=abs(rest.x),y=rest.y;
      vec3 navy=vec3(.014,.033,.075),shirt=vec3(.25,.563,.89);
      vec3 suit=y<.025?navy:shirt;
      if(y<-.77||abs(y-.035)<.023)suit=vec3(.013,.016,.021);
      if(y>.578&&x>.112&&x<.231){
        suit=navy;
        if(abs(x-.17)<.005||abs(x-.188)<.005)suit=vec3(.94);
      }
      if(rest.z>.061){
        if(y>.104+x&&y<.625&&x<.029-.013*y)suit=navy;
        if(abs(y-.036)<.017&&x<.029)suit=vec3(.64,.5,.18);
        if(abs(y-.36)<.056&&abs(x-.102)<.047)suit=shirt*.82;
        if(abs(y-.398)<.015&&abs(x-.102)<.05)suit=shirt*1.17;
        if(length(vec2(x-.102,y-.394))<.006)suit=vec3(.95);
        if(abs(y-.439)<.014&&abs(rest.x-.102)<.043)suit=navy;
        if(abs(y-.44)<.004&&abs(rest.x-.102)<.031)suit=vec3(.87);
        if(abs(y-.44)<.009&&abs(rest.x+.103)<.039)suit=x<.102?navy:vec3(.82,.04,.03);
      }
      if(x>.592||skin>.45)suit=vec3(.97);
      diffuseColor.rgb=suit*f;
      #include <normal_fragment_begin>`)
  }
}
export function trafficPost(scene,models,lit,index,signals){
  if(!models.M08)return
  const root=new T.Group(),body=clone(models.M08.scene),base=podium(lit)
  const layer=scene.parent??scene
  layer.add(root)
  root.add(base,body);body.position.y=.59
  const noop=()=>{}
  body.traverse(o=>{if(o.isBone)o.quaternion._onChange(noop)})
  const meshes=dress(body,lit,false)
  for(const o of meshes){
    if(o.userData.fringe||/opacity/.test(o.material.name))o.visible=false
    if(/body/.test(o.material.name))uniform(o.material)
  }
  const {add,mesh}=parts(lit)
  add(drum(.113,.105,.052).scale(1,1,1.14),rim,0,1.768,.015)
  add(drum(.135,.111,.052).scale(1,1,1.095),white,0,1.819,.014)
  add(drum(.066,.135,.025).scale(1,1,1.095),white,0,1.857,.014)
  add(drum(.112,.112,.013).scale(1,1,.64).rotateX(.13),rim,0,1.742,.117)
  add(drum(.021,.021,.01).rotateX(Math.PI/2),gold,0,1.786,.149)
  add(drum(.115,.115,.007).scale(1,1,1.14),gold,0,1.757,.015)
  body.add(mesh())
  // Terrain displacement happens on the GPU. The CPU bounding spheres
  // can be several metres below the road, especially at Koteshwor.
  root.traverse(o=>{if(o.isMesh)o.frustumCulled=false})
  const bone=n=>body.getObjectByName('Bip01_'+n)
  const arm=s=>['UpperArm','Forearm','Hand'].map(n=>{
    const b=bone(s+'_'+n)
    return {b,q:b.quaternion.clone()}
  })
  const [left,right]=[arm('L'),arm('R')]
  // Upper arms are attached to fixed clavicles. Cache the bind transforms
  // and derive the lower limb orientation without revisiting the skeleton.
  for(const chain of [left,right])chain[0].parent=chain[0].b.parent.getWorldQuaternion(new T.Quaternion())
  const a=new T.Vector3(),d=new T.Vector3(),q=new T.Quaternion(),parent=new T.Quaternion()
  function point({b,q:rest,parent:shoulder},x,y,z){
    if(shoulder)parent.copy(shoulder)
    d.set(x,y,z).normalize().applyQuaternion(parent.invert())
    a.set(1,0,0).applyQuaternion(rest)
    b.quaternion.copy(rest).premultiply(q.setFromUnitVectors(a,d))
    parent.invert().multiply(b.quaternion)
  }
  let shown
  return p=>{
    let h,d2=140**2
    for(const j of signals.all){
      const d=(p[0]-j.post[0])**2+(p[1]-j.post[1])**2
      if(d<d2){h=j;d2=d}
    }
    root.visible=!!h
    if(!h)return
    const [x,z]=h.post
    if(h!==shown){shown=h;root.position.set(x,index.level(x,z),z)}
    base.rotation.y=Math.atan2(h.dx,h.dz)+Math.PI/4
    const t=h.t??h.offset,phase=t%11,axis=t<11?1:-1
    // Face the closed road. During clearance both arms go up, then
    // pivot a quarter turn to wave the next stream through.
    const turn=T.MathUtils.smoothstep(phase,8.84,10.93)
    body.rotation.y=Math.atan2(h.dx,h.dz)+(axis===1?1-turn:turn)*Math.PI/2
    const stop=T.MathUtils.smoothstep(phase,8.05,8.6)*(1-T.MathUtils.smoothstep(phase,10.72,11))
    const wave=.5+.5*Math.sin(t*4.95)
    point(right[0],-.57,.04,.81);point(right[1],.01,.93,.35);point(right[2],0,1,.06)
    point(left[0],1,-.28+.23*wave,.15+.45*stop)
    point(left[1],.95-.72*wave-.22*stop,.05+.83*wave+stop,.45)
    point(left[2],.95-1.36*wave,.21+.68*wave+stop,.27)
    root.updateMatrixWorld()
  }
}
