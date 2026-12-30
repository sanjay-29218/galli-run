// Bought clothes on a player: the hero here, and friends in a room. They are cut from the same
// cloth as the crowd's (tailor() in src/skin.js) and follow the same bones. What somebody wears
// travels to friends as one small number (look.js).
import * as T from 'three'
import {tailor,weave,characterLight} from '../skin.js'
import {receiveCityShadows} from '../sunlight.js'
import {unpack} from './look.js'

const HOODIE=0x62656b,KURTA=[0x2b7a72,0x8c2338,0x39497f,0xb0772c],DOWN=[0x8fb6d8,0xff6a55,0x86cf94,0xffb060]
// Sleeves are the hero's own. A negative dye gives them, from hem to wrist, the colour of what is
// worn over them (skin.js); Mina's two jackets, 5 and 6, stay the plain dye they always were.
const own=(c,light=1)=>new T.Color(c).multiplyScalar(-light).toArray()
const SLEEVES={1:(i,female)=>own(female?0x156861:0x353745),2:i=>own(KURTA[i],.85),3:()=>own(HOODIE),
  4:i=>new T.Color(0x294159).multiply(new T.Color(DOWN[i])).multiplyScalar(-1).toArray(),5:()=>[.12,2.6,2.8],6:()=>[1.5,2.7,.35]}
const LEATHER=[0,0x5a5a60,0xffffff]
const cuts=new Map(),covers=new WeakMap()
// One part of a cut: the cap, the shoes, or the clothes between them. A kurta is the daura
// without its coat: the same shape in one cloth.
function part(kind,which,female,replaceShoes=false){
  const key=kind+which+female+replaceShoes
  if(cuts.has(key))return cuts.get(key)
  const {geometry:g,bones,pattern}=tailor(kind,0),index=[],from=g.index.array
  const main=i=>bones[g.attributes.skinIndex.getX(i)]
  const kindOf=i=>/Head/.test(main(i))?'hat':/Foot/.test(main(i))?'shoes':'body'
  for(let i=0;i<from.length;i+=3){
    const slot=kindOf(from[i])
    // The kurta includes sandals. A purchased shoe replaces both sandals.
    if(replaceShoes&&slot==='shoes')continue
    if(which==='all'||which==='dyed'||slot===which)index.push(from[i],from[i+1],from[i+2])
  }
  const out=new T.BufferGeometry()
  for(const [name,a] of Object.entries(g.attributes))out.setAttribute(name,a)
  if(which==='kurta'||female||kind==='down'){
    out.setAttribute('color',g.attributes.color.clone());out.setAttribute('position',g.attributes.position.clone())
  }
  if(which==='kurta'){
    index.length=0
    for(let i=0;i<from.length;i+=3)if(kindOf(from[i])==='body')index.push(from[i],from[i+1],from[i+2])
    const c=out.attributes.color
    for(let i=0;i<c.count;i++){
      const light=.3*c.getX(i)+.55*c.getY(i)+.15*c.getZ(i)
      // The coat is dark, the tunic nearly white: bring both to the light of one cotton.
      const k=light<.09?Math.min(1,light/.045)*.8:Math.min(1,light/.75)*.8
      if(light<.09||light>.45)c.setXYZ(i,k,k,k)
    }
  }
  if(which==='dyed'){
    // The street's kurta is woven teal. Bleached, it takes any colour and keeps its golden edge.
    const c=out.attributes.color
    for(let i=0;i<c.count;i++)if(c.getY(i)>2*c.getX(i)){const k=Math.min(1,c.getY(i)/.138)*.9;c.setXYZ(i,k,k,k)}
  }
  if(female&&kind!=='F14'){
    // The black hoodie's wearer is a head's height shorter in the shoulders and narrower.
    const p=out.attributes.position
    for(let i=0;i<p.count;i++)/Head/.test(main(i))?p.setXYZ(i,p.getX(i),p.getY(i)-.068,p.getZ(i)-.054):p.setXYZ(i,p.getX(i)*.93,p.getY(i)*.955,p.getZ(i)*.95-.02)
    // Room for the hips below the waist.
    if(kind==='down')for(let i=0;i<p.count;i++){const k=1-T.MathUtils.smoothstep(p.getY(i),.9,1.08);p.setXYZ(i,p.getX(i)*(1+.07*k),p.getY(i),(p.getZ(i)+.03)*(1+.1*k)-.03)}
  }
  if(!female&&kind==='down'){
    // His own waistband is cut away under a coat, so this one covers it.
    const p=out.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)-.055*(1-T.MathUtils.smoothstep(p.getY(i),.9,1.15)))
  }
  out.setIndex(index)
  const cut={geometry:out,bones,pattern}
  cuts.set(key,cut);return cut
}
// The hood lies on the shoulders behind the neck.
function hood(){
  if(cuts.has('hood'))return cuts.get('hood')
  const g=new T.TorusGeometry(.105,.047,10,24,Math.PI*1.5),p=g.attributes.position
  g.rotateZ(-Math.PI*.25);g.rotateX(-Math.PI/2)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),back=Math.max(0,-z/.15)
    p.setXYZ(i,x*1.02,1.5+y*(1+.5*back)-.05*back,z*1.15-.035-.03*back)
  }
  g.computeVertexNormals()
  const n=p.count,color=new Float32Array(n*3).fill(1),weight=new Float32Array(n*4)
  for(let i=0;i<n;i++)weight[i*4]=1
  g.setAttribute('color',new T.BufferAttribute(color,3));g.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
  g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(n*4),4))
  const cut={geometry:g,bones:['Spine2'],pattern:'linen'}
  cuts.set('hood',cut);return cut
}
// What the player's own clothes show through: [from, to, half width] of the body that is left out.
const COVER={1:[-1,1.43,.2],2:[-1,1.43,.2],4:[1.02,1.44,.19]},WOMAN={1:[-1,1.37,.19],2:[-1,1.37,.19],4:[.99,1.37,.17]}
export function closet(model,meshes,dye,uniforms,female){
  // Everything is fitted in the pose the model was made in, so its measures are taken at once.
  const rest=new Map(),shirt=meshes.find(o=>/body/.test(o.material.name)),fit=new T.Matrix4()
  model.traverse(o=>{if(o.isBone)rest.set(o.name.replace('Bip01_',''),[o,o.matrixWorld.clone().invert()])})
  if(shirt){
    const s=shirt.skeleton
    fit.multiplyMatrices(s.bones[0].matrixWorld,s.boneInverses[0]).multiply(shirt.bindMatrix)
  }
  const worn={},point=new T.Vector3()
  let now=0,plain=null,cover=null,shell=null
  function mesh(cut,colour){
    const mat=new T.MeshLambertMaterial({map:weave(cut.pattern),side:T.DoubleSide,vertexColors:true,color:colour})
    receiveCityShadows(mat,uniforms)
    const patch=mat.onBeforeCompile
    mat.onBeforeCompile=s=>{patch(s);characterLight(s)}
    mat.customProgramCacheKey=()=>'night-textile'
    const o=new T.SkinnedMesh(cut.geometry,mat),bones=cut.bones.map(b=>rest.get(b))
    o.bind(new T.Skeleton(bones.map(b=>b[0]),bones.map(b=>b[1])),new T.Matrix4())
    o.frustumCulled=false;o.castShadow=true;model.add(o);return o
  }
  function put(slot,cut,colour){
    const old=worn[slot]
    if(old){old.removeFromParent();old.material.dispose();old.skeleton.dispose();delete worn[slot]}
    if(cut)worn[slot]=mesh(cut,colour)
  }
  // The same body without what lies under the new cloth.
  function trim(g){
    if(!cover)return g
    const key=cover.join()
    if(!covers.has(g))covers.set(g,new Map())
    const kept=covers.get(g)
    if(kept.has(key))return kept.get(key)
    // A jacket or shirt of the player's own goes entirely, down to its hem; the trousers stay.
    const own=g.attributes._leg
    const [low,high,wide]=cover,p=g.attributes.position,under=new Uint8Array(p.count),index=[]
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i).applyMatrix4(fit)
      under[i]=point.y>(own&&own.getX(i)<.75?.6:low)&&point.y<high&&Math.abs(point.x)<(point.y<.95?.235:wide)
    }
    const idx=g.index.array,out=new T.BufferGeometry()
    for(let i=0;i<idx.length;i+=3)if(!under[idx[i]]||!under[idx[i+1]]||!under[idx[i+2]])index.push(idx[i],idx[i+1],idx[i+2])
    for(const [name,a] of Object.entries(g.attributes))out.setAttribute(name,a)
    if(g.morphAttributes)Object.assign(out.morphAttributes,g.morphAttributes)
    out.setIndex(index);kept.set(key,out);return out
  }
  return {
    trim,get now(){return now},
    // `friend`: somebody else's figure, whose helmet src/jobs-gear.js does not make.
    wear(n,friend){
      if(n===now||!rest.has('Head'))return
      now=n
      const {top,dye:colour,hat,shoes}=unpack(n),formal=top===1||top===2
      // Women wear the kurta suruwal of the street's women; the daura suruwal is a man's dress.
      put('top',!top||top===3||top>4?null:top===4?part('down','all',female):female?part('F14',top===2?'dyed':'all',true,!!shoes):part('daura',top===2?'kurta':'body',false),
        top===2?KURTA[colour]:top===4?DOWN[colour]:0xffffff)
      put('hood',top===3&&!female?hood():null,HOODIE)
      put('hat',hat===1?part(female?'M03':'M02','hat',female):null,0xffffff)
      if(friend&&hat===2&&!shell){
        shell=new T.Mesh(new T.SphereGeometry(1,20,12,0,Math.PI*2,0,1.86),receiveCityShadows(new T.MeshStandardMaterial({color:0x143954,roughness:.32}),uniforms))
        const [head,inverse]=rest.get('Head')
        shell.applyMatrix4(new T.Matrix4().compose(new T.Vector3(0,female?1.622:1.69,female?-.039:.015),new T.Quaternion(),new T.Vector3(.133,.128,.155)).premultiply(inverse))
        shell.frustumCulled=false;head.add(shell)
      }
      if(shell)shell.visible=hat===2
      put('shoes',shoes||formal&&!female?part('daura','shoes',female):null,LEATHER[shoes||2])
      const s=SLEEVES[top]
      s?dye.setRGB(...s(colour,female)):dye.setRGB(1,1,1)
      cover=(female?WOMAN:COVER)[top]??null
      if(shirt){plain??=shirt.geometry;shirt.geometry=trim(plain)}
    },
    dispose(){for(const slot of Object.keys(worn))put(slot,null);if(shell){shell.removeFromParent();shell.geometry.dispose();shell.material.dispose();shell=null}}
  }
}
