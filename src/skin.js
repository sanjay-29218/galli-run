import * as T from 'three'
import {receiveCityShadows} from './sunlight.js'

// A repeating strip of fibre bundles. Red is the albedo variation, green
// is cross-strand slope, blue breaks up the sheen and alpha separates tips.
// Mips take over when a lock spans less than one pixel in the chase view.
let fibres
function strandMap(){
  if(fibres)return fibres
  const width=512,height=128,pixels=new Uint8Array(width*height*4)
  let seed=97
  const noise=Array.from({length:width},()=>((seed=seed*16807%2147483647)/2147483647))
  const sample=t=>{
    const i=Math.floor(t),u=t-i
    return T.MathUtils.lerp(noise[i&511],noise[(i+1)&511],u*u*(3-2*u))
  }
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const a=i*2*Math.PI/width,t=j*2*Math.PI/height
    const u=i+4*Math.sin(t+.7*Math.sin(9*a))+.8*Math.sin(t*2+19*a)
    const fine=sample(u),mid=sample(u*.25+81),wide=sample(u*.0625+29)
    const n=4*(i+width*j)
    pixels[n]=255*(.51*fine+.29*mid+.2*wide)
    pixels[n+1]=127+119*(sample(u+.7)-sample(u-.7))
    pixels[n+2]=255*(.45*wide+.25*mid+.3*sample(u+32))
    pixels[n+3]=255*(.72*fine+.28*mid)
  }
  fibres=new T.DataTexture(pixels,width,height)
  fibres.wrapS=fibres.wrapT=T.RepeatWrapping
  fibres.generateMipmaps=true;fibres.minFilter=T.LinearMipmapLinearFilter;fibres.magFilter=T.LinearFilter
  fibres.anisotropy=4;fibres.needsUpdate=true
  return fibres
}

// Project locks in head space, independent of atlas seams and animation.
// The short cuts spiral outwards from a shifted crown. Hair gathered at
// the tie flows backwards across the sides, then down along the ponytail.
const locks=String.raw`
  #if defined(FACE) || defined(CARDS)
    vec3 hp=rest;
    float flow=atan(hp.x+.014,hp.z+.029)*.159155;
    float along=hp.y+hp.z*.21;
    #ifdef PONY
      float front=atan(hp.x,hp.z-.068)*.159155;
      float back=atan(hp.x,hp.y-.86)*.159155;
      flow=mix(back,front,smoothstep(.04,.1,hp.z));
      // The tail hangs behind the scalp, starting at the elastic.
      // Switch projections there, outside the visible length of the tail.
      if(hp.z<-.098||hp.z<-.06&&hp.y<.81)
        flow=hp.x*(1.5+2.7*smoothstep(.79,.879,hp.y))+.005*sin(44.*hp.y);
      along=hp.z+hp.y*.45;
    #else
      flow+=.16*smoothstep(.839,1.,hp.y)+.009*sin(hp.y*41.+hp.x*35.);
    #endif
    float turns=flow*5.+.03*sin(flow*31.416+hp.y*29.)+.012*sin(flow*113.097+along*51.);
    vec4 fibre=texture2D(fibreTex,vec2(turns,along*5.));
    float groom=hair*(1.-smoothstep(4.62,6.1,length(vViewPosition)));
    float root=smoothstep(.76,.98,hp.y);
    float variation=clamp(.21+1.38*fibre.r+.26*fibre.b,.3,1.9);
    vec3 base=mix(clamp(diffuseColor.rgb,vec3(.008),vec3(.052)),vec3(.020,.014,.011),.784);
    #ifdef WISPS
      base=vec3(.022,.016,.013);
    #endif
    diffuseColor.rgb=mix(diffuseColor.rgb,base*variation*(.68+.54*root),groom);
    #ifdef CARDS
      diffuseColor.a*=.64+.65*fibre.a;
    #endif
    #ifdef WISPS
      float taper=smoothstep(0.,.21,ribbon.x)*smoothstep(0.,.21,1.-ribbon.x);
      float wisps=texture2D(fibreTex,vec2(.065*ribbon.x+ribbon.z,.22*ribbon.y)).a;
      diffuseColor.a=hair*taper*wisps*(1.28-.89*ribbon.y);
    #endif
  #endif
`
const strandNormal=String.raw`
  #if defined(FACE) || defined(CARDS)
    vec2 slopeUV=vec2(dFdx(turns),dFdy(turns));
    vec3 dp=dFdx(vViewPosition)*slopeUV.y-dFdy(vViewPosition)*slopeUV.x;
    vec3 tangentHair=dp*inversesqrt(max(dot(dp,dp),1.e-16));
    vec3 across=cross(normal,tangentHair);
    normal=normalize(normal+across*(fibre.g-.5)*.88*groom);
  #endif
`

// Rocketbox shares a single texture sheet between scalp, face and eyes.
// The eye island sits below the chin, apart from the teeth and tongue.
// Linear reflectance multipliers for individual Rocketbox texture sets.
// Match skin on the head (including neck) and limb islands on the body.
const complexion={
  m003:[.56,.49,.38],m004:[.63,.635,.50],m009:[.49,.505,.40],
  m012:[.59,.62,.49],m013:[.74,.70,.60],m014:[.75,.73,.62],
  f017:[.56,.52,.44],f002:[.71,.695,.58],f005:[.81,.81,.73],f008:[.89,.86,.78],
  cm00:[.64,.57,.48],cm01:[1,1,1],cf00:[.62,.55,.46],cf01:[.88,.81,.72]
}
const surface=String.raw`
  vec3 albedo=diffuseColor.rgb;
  float skin=0.,eye=0.,hair=0.,leather=0.;
  #ifdef FACE
    eye=1.-step(.047,length(vMapUv-eyeUv));
    hair=(1.-eye)*(1.-smoothstep(.024,.14,albedo.r-albedo.b));
    hair*=1.-smoothstep(.13,.33,albedo.r);
    skin=(1.-hair)*(1.-eye);
  #elif defined(CARDS)
    hair=1.;
  #else
    // The hands are on the outer edges in bind pose. Keep their skin
    // colour when dyeing the jacket, and the original soles and shoes.
    skin=smoothstep(.51,.61,abs(rest.x))*smoothstep(.05,.19,albedo.r-albedo.b);
    #ifdef SWEATER
      // Isolate the hand UV islands from the similarly coloured cuffs.
      skin=step(.835,vMapUv.y)*step(.248,abs(vMapUv.x-.5))*smoothstep(.04,.11,albedo.r-albedo.b);
    #endif
    // Bare legs in the uniform share the same pigment as the hands.
    #ifdef UNIFORM
      skin=max(skin,(1.-smoothstep(-.31,-.28,rest.y))*smoothstep(.05,.19,albedo.r-albedo.b));
    #endif
    leather=1.-smoothstep(-.88,-.74,rest.y);
    float dye=(1.-skin)*(1.-leather);
    diffuseColor.rgb*=mix(vec3(1.),clothDye,dye);
    #ifdef MONK
      float robe=1.-skin;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.012,.028)*(.34+2.*albedo.r),robe*(1.-leather));
    #endif
    #ifdef KURTA
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.013,.18,.15)*(.32+1.3*albedo.r),dye*smoothstep(-.37,-.29,rest.y));
    #endif
    #ifdef SARI
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.022,.044)*(.28+1.5*albedo.r),step(albedo.g*1.5,albedo.b)*dye);
    #endif
    #ifdef TRACK
      float denim=(1.-smoothstep(-.09,-.045,rest.y))*(1.-leather)*(1.-skin);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.62,1.18,1.89),denim);
    #endif
  #endif
  diffuseColor.rgb*=mix(vec3(1.),vec3(.85,.718,.68)*pigment,skin);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.47,.40,.38),hair);
  #ifdef FACE
    // Preserve the diffuse texture's finer hairs, darken the pigment
    // of the brow arc without painting over the surrounding skin.
    vec2 arc=vec2(abs(vMapUv.x-.5)-.068,vMapUv.y-.236);
    float brow=1.-smoothstep(.66,1.,length(arc/vec2(.06,.031)));
    float ink=1.-smoothstep(.15,.43,albedo.r);
    diffuseColor.rgb*=1.-brow*ink*(1.-pigment.b)*.95;
    // Iris and limbal ring are a shared UV island across the heads.
    float iris=1.-smoothstep(.0165,.019,length(vMapUv-eyeUv));
    diffuseColor.rgb=mix(diffuseColor.rgb,dot(albedo,vec3(.38,.42,.2))*vec3(.225,.099,.048),iris*.976);
  #endif
`
const finish=String.raw`
  vec3 worldNormal=transformNormalByInverseViewMatrix(normal,viewMatrix);
  vec3 V=normalize(vViewPosition);
  float incidence=dot(worldNormal,sunDir);
  float daylight=min(1.,sunPower)*(1.-block);
  float fres=pow(1.-saturate(dot(normal,V)),3.);
  // Broad red transmittance lobe across the terminator. The geometric
  // shadow and aerial perspective are still applied by receiveCityShadows.
  #if defined(FACE) || defined(CARDS)
    // Hair has its own reflection. Suppress the isotropic dielectric lobe
    // to avoid a glossy cap and to match the separate cutout strips.
    #ifdef STANDARD
      outgoingLight-=.92*hair*(reflectedLight.directSpecular*(1.-block)+reflectedLight.indirectSpecular);
    #endif
    outgoingLight+=vec3(.011,.012,.015)*groom*(.41+.59*worldNormal.y)*(1.-night);
    // An elongated highlight perpendicular to the projected strand.
    // Two shifted lobes for the sky and a narrower reflection of the sun.
    vec3 key=normalize(mat3(viewMatrix)*sunDir+V);
    vec3 sky=normalize(mat3(viewMatrix)*vec3(-.33,.91,.16)+V);
    float bend=.47*(fibre.g-.5)+.25*(fibre.b-.5);
    float h1=dot(tangentHair,key)+bend,h2=dot(tangentHair,sky)+bend+.1;
    float sheen=pow(saturate(1.-h1*h1),39.)*daylight*max(0.,incidence+.1);
    float soft=pow(saturate(1.-h2*h2),19.)*smoothstep(-.2,.85,worldNormal.y);
    outgoingLight+=groom*(.15+1.7*fibre.r*fibre.b)*(
      vec3(.073,.055,.045)*sheen+vec3(.024,.026,.031)*soft*(1.-night));
  #endif
  float wrap=max(0.,(incidence+.38)/1.38)-max(0.,incidence);
  outgoingLight+=diffuseColor.rgb*vec3(.71,.34,.23)*skin*wrap*daylight;
  outgoingLight+=vec3(.052,.069,.093)*fres*(.4+.6*daylight)*smoothstep(-.4,.7,worldNormal.y+.2)*(.58-.31*hair);
  #ifdef FACE
    // Small catchlight against the wet cornea, including in open shade.
    vec3 halfSky=normalize(V+vec3(-.34,.55,.7));
    outgoingLight+=eye*vec3(.54,.61,.74)*pow(saturate(dot(normal,halfSky)),240.)*(.28+.72*daylight);
  #endif
`
// The blue channel is the spill from the monument lights. Sample a little
// beyond each shoulder for broad reflected light as a person turns. Keep the
// sky on a fixed world bearing so orbiting the camera doesn't move the key.
export function characterLight(shader,face='0.'){
  shader.fragmentShader=shader.fragmentShader.replace('outgoingLight=aerial(',`
    if(night>.001){
      vec3 N=surfaceNormal;
      vec2 fieldUV=(actualWorld.xz-fieldAt)/384.+.5;
      vec3 pool=textureLod(lightField,fieldUV+N.xz*(1.85/384.),0.).rgb;
      pool*=1.-smoothstep(.44,.49,max(abs(fieldUV.x-.5),abs(fieldUV.y-.5)));
      vec3 reflected=vec3(.52,.28,.115)*pool.b+vec3(.27,.16,.09)*pool.r+vec3(.11,.16,.21)*pool.g;
      float openSky=.76+.24*dot(N,vec3(-.45,.57,.68));
      vec3 fill=vec3(.137,.156,.216)*openSky+reflected*(.93-.24*N.y);
      float rim=pow(1.-saturate(dot(N,normalize(cameraPosition-actualWorld))),3.);
      outgoingLight+=night*(diffuseColor.rgb*fill*(.69+.59*(${face}))+vec3(.022,.03,.048)*rim*openSky);
    }
    outgoingLight=aerial(`)
}

const sharedFabrics=new WeakMap()
function fabric(m,uniforms,near,dye,fly=false,share=false){
  const part=/head/.test(m.name)?'FACE':/opacity/.test(m.name)?'CARDS':({m024_body:'TRACK',m012_body:'MONK',f017_body:'KURTA',f003_body:'SARI',f002_body:'UNIFORM',m003_body:'SWEATER'})[m.name]||'JACKET'
  const usesDye=!fly&&part!=='FACE'&&part!=='CARDS'
  let cache,key
  if(share&&!near){
    cache=sharedFabrics.get(uniforms)
    if(!cache)sharedFabrics.set(uniforms,cache=new Map())
    key=(m.map?.uuid??'')+'|'+m.name+'|'+part+'|'+(fly?1:0)+'|'+(usesDye?dye.getHex():0)
    const hit=cache.get(key)
    if(hit)return hit
  }
  const mat=near?m.clone():new T.MeshLambertMaterial({map:m.map,color:m.color,name:m.name,side:m.side})
  if(m.transparent||m.alphaTest){
    mat.transparent=false;mat.depthWrite=true;mat.alphaTest=.39;mat.side=T.DoubleSide
  }
  if(m.map)m.map.anisotropy=near?8:4
  receiveCityShadows(mat,uniforms)
  const patch=mat.onBeforeCompile
  mat.onBeforeCompile=shader=>{
    patch(shader)
    if(part==='FACE'||part==='CARDS')shader.uniforms.fibreTex={value:strandMap()}
    if(fly){
      shader.vertexShader='attribute vec3 lock;varying vec3 ribbon;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nribbon=lock;')
      shader.fragmentShader='#define WISPS\nvarying vec3 ribbon;\n'+shader.fragmentShader
    }
    if(m.name.startsWith('f012'))shader.fragmentShader='#define PONY\n'+shader.fragmentShader
    shader.uniforms.clothDye={value:dye}
    shader.uniforms.pigment={value:new T.Vector3(...(!near&&complexion[m.name.slice(0,4)]||[1,1,1]))}
    shader.uniforms.eyeUv={value:new T.Vector2(...(/^c[fm]\d/.test(m.name)?[.255,.905]:[.263,.933]))}
    shader.vertexShader='varying vec3 rest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrest=position;')
    shader.fragmentShader='#define '+part+'\nvarying vec3 rest;uniform vec3 clothDye,pigment;uniform vec2 eyeUv;uniform sampler2D fibreTex;\n'+shader.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\n'+surface+locks)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+strandNormal)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=.86-.31*skin+.105*hair-.41*leather-.63*eye;`)
    if(near||part==='FACE'||part==='CARDS')shader.fragmentShader=shader.fragmentShader.replace('outgoingLight=aerial(',finish+'\noutgoingLight=aerial(')
    characterLight(shader,'skin+eye')
  }
  mat.customProgramCacheKey=()=>'people-'+part+near+fly+m.name.startsWith('f012')
  if(cache)cache.set(key,mat)
  return mat
}

// Root each tapered strip in an existing scalp vertex. UVs at the root
// sample the head's pigment so bare skin never grows a fringe. The strip
// reuses the head's skin influences, including on the moving ponytail.
const wisps=new WeakMap()
function fringe(head,uniforms,dye,near){
  const src=head.geometry,m=head.material,pony=m.name.startsWith('f012')
  let geo=wisps.get(src)
  if(!geo){
    const {position,normal,uv,skinIndex,skinWeight}=src.attributes
    const roots=[],pos=[],norm=[],coords=[],locks=[],bones=[],weights=[],indices=[]
    const p=new T.Vector3(),n=new T.Vector3(),s=new T.Vector3(),f=new T.Vector3(),v=new T.Vector3()
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i)
      if(p.y>.92||p.y>.78&&(p.z<-.045||Math.abs(p.x)>.078))roots.push(i)
    }
    let seed=29
    const random=()=>((seed=seed*48271%2147483647)/2147483647)
    const count=Math.min(roots.length,near?(pony?216:392):94)
    for(let k=0;k<count;k++){
      const at=Math.floor(random()*roots.length),id=roots[at]
      roots[at]=roots[roots.length-1];roots.pop()
      p.fromBufferAttribute(position,id);n.fromBufferAttribute(normal,id).normalize()
      const crown=T.MathUtils.smoothstep(p.y,.896,.98),wave=random()-.5
      const span=(.011+random()*.018)*(pony?.77:1),width=.0018+random()*.0027
      const loft=.002+random()*.0025,offset=random()
      if(pony&&p.z<.052)f.set(-p.x,.852-p.y,-.074-p.z)
      else f.set((pony?-.08:.68)*crown+wave*.34,-1+crown,pony?.6:-.43)
      f.projectOnPlane(n).normalize();s.crossVectors(f,n).normalize()
      for(let j=0;j<=3;j++)for(const side of [-1,1]){
        const t=j/3,b=pos.length/3
        v.copy(p).addScaledVector(f,span*t)
          .addScaledVector(s,side*width*(1-.71*t)+wave*t*t*.007)
          .addScaledVector(n,loft*Math.sin(t*2.8)-.0016-t*t*.002)
        pos.push(v.x,v.y,v.z);norm.push(n.x,n.y,n.z)
        coords.push(uv.getX(id),uv.getY(id));locks.push((side+1)/2,t,offset)
        for(let c=0;c<4;c++){
          bones.push(skinIndex.getComponent(id,c));weights.push(skinWeight.getComponent(id,c))
        }
        if(j&&side===1)indices.push(b-3,b-2,b,b,b-1,b-3)
      }
    }
    geo=new T.BufferGeometry().setIndex(indices)
    for(const [name,data,size] of [['position',pos,3],['normal',norm,3],['uv',coords,2],['lock',locks,3],['skinWeight',weights,4]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4))
    wisps.set(src,geo)
  }
  const base=new T.MeshLambertMaterial({name:m.name,map:m.map,alphaTest:.37})
  const layer=new T.SkinnedMesh(geo,fabric(base,uniforms,true,dye,true))
  layer.bind(head.skeleton,head.bindMatrix);layer.frustumCulled=false
  head.parent.add(layer)
  layer.userData.fringe=true
  return layer
}

const noop=()=>{}
const RIGID_FACE=/Caninus|Cheek|Eye|Eyebrow|Masseter|Mouth|lip|Lip|Jaw|Tongue|Nose/
// Inline affine 3x4 update of a detached bone hierarchy + bone palette
// computation, bypassing Three's recursive Object3D.updateMatrixWorld and
// Matrix4.compose/multiplyMatrices overhead. Rigid facial bones are never
// animated in clips and follow Bip01_Head identically.
function bindFastRig(rig,palettes){
  const flat=[],parents=[]
  const idx=new Map(),rigidFace=new Set()
  const head=rig.getObjectByName('Bip01_Head')
  let unitScale=true
  rig.traverse(o=>{
    if(o===rig||o.isBone){
      if(head&&o!==head&&RIGID_FACE.test(o.name)){
        let p=o.parent
        while(p&&p!==head)p=p.parent
        if(p===head){rigidFace.add(o);return}
      }
      idx.set(o,flat.length)
      flat.push(o)
      parents.push(o===rig?-1:(idx.get(o.parent)??-1))
      const s=o.scale
      if(Math.abs(s.x-1)>1e-5||Math.abs(s.y-1)>1e-5||Math.abs(s.z-1)>1e-5)unitScale=false
    }
  })
  const count=flat.length
  const commit=rig.updateMatrixWorld
  let revision=0
  rig.userData.rev=0
  rig.userData.headBone=head
  rig.userData.rigidFace=rigidFace
  rig.updateMatrixWorld=function(force){
    if(this.parent){commit.call(this,force);this.userData.rev=++revision;return}
    for(let i=0;i<count;i++){
      const b=flat[i],q=b.quaternion,p=b.position,me=b.matrixWorld.elements
      const x=q._x,y=q._y,z=q._z,w=q._w
      const x2=x+x,y2=y+y,z2=z+z
      const xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2
      let l0=1-(yy+zz),l1=xy+wz,l2=xz-wy
      let l4=xy-wz,l5=1-(xx+zz),l6=yz+wx
      let l8=xz+wy,l9=yz-wx,l10=1-(xx+yy)
      if(!unitScale){
        const sx=b.scale.x,sy=b.scale.y,sz=b.scale.z
        l0*=sx;l1*=sx;l2*=sx;l4*=sy;l5*=sy;l6*=sy;l8*=sz;l9*=sz;l10*=sz
      }
      const l12=p.x,l13=p.y,l14=p.z
      const pi=parents[i]
      if(pi<0){
        me[0]=l0;me[1]=l1;me[2]=l2;me[3]=0
        me[4]=l4;me[5]=l5;me[6]=l6;me[7]=0
        me[8]=l8;me[9]=l9;me[10]=l10;me[11]=0
        me[12]=l12;me[13]=l13;me[14]=l14;me[15]=1
      }else{
        const pe=flat[pi].matrixWorld.elements
        const p0=pe[0],p1=pe[1],p2=pe[2],p4=pe[4],p5=pe[5],p6=pe[6],p8=pe[8],p9=pe[9],p10=pe[10]
        me[0]=p0*l0+p4*l1+p8*l2;me[1]=p1*l0+p5*l1+p9*l2;me[2]=p2*l0+p6*l1+p10*l2;me[3]=0
        me[4]=p0*l4+p4*l5+p8*l6;me[5]=p1*l4+p5*l5+p9*l6;me[6]=p2*l4+p6*l5+p10*l6;me[7]=0
        me[8]=p0*l8+p4*l9+p8*l10;me[9]=p1*l8+p5*l9+p9*l10;me[10]=p2*l8+p6*l9+p10*l10;me[11]=0
        me[12]=p0*l12+p4*l13+p8*l14+pe[12];me[13]=p1*l12+p5*l13+p9*l14+pe[13];me[14]=p2*l12+p6*l13+p10*l14+pe[14];me[15]=1
      }
    }
    this.userData.rev=++revision
  }
  for(const skeleton of palettes)attachFastSkeleton(skeleton,rig,()=>revision)
}
function attachFastSkeleton(skeleton,rig,getRev){
  let uploaded=-1
  const origUpdate=skeleton.update
  skeleton.rig=rig
  const head=rig.userData.headBone,rigidFace=rig.userData.rigidFace
  const headIdx=head?skeleton.bones.indexOf(head):-1
  const copyFrom=new Int16Array(skeleton.bones.length).fill(-1)
  if(headIdx>=0&&rigidFace?.size){
    for(let i=0;i<skeleton.bones.length;i++){
      if(i>headIdx&&rigidFace.has(skeleton.bones[i]))copyFrom[i]=headIdx*16
    }
  }
  skeleton.update=function(){
    const rev=getRev()
    if(!rig.parent&&uploaded===rev)return
    if(!this.boneMatrices||this.boneMatrices.length<this.bones.length*16){
      origUpdate.call(this);uploaded=rev;return
    }
    const bones=this.bones,inverses=this.boneInverses,out=this.boneMatrices
    for(let i=0,il=bones.length;i<il;i++){
      const o=i*16,src=copyFrom[i]
      if(src>=0){
        for(let k=0;k<16;k++)out[o+k]=out[src+k]
        continue
      }
      const ae=bones[i].matrixWorld.elements,be=inverses[i].elements
      const a0=ae[0],a1=ae[1],a2=ae[2],a4=ae[4],a5=ae[5],a6=ae[6],a8=ae[8],a9=ae[9],a10=ae[10],a12=ae[12],a13=ae[13],a14=ae[14]
      const b0=be[0],b1=be[1],b2=be[2],b4=be[4],b5=be[5],b6=be[6],b8=be[8],b9=be[9],b10=be[10],b12=be[12],b13=be[13],b14=be[14]
      out[o]=a0*b0+a4*b1+a8*b2;out[o+1]=a1*b0+a5*b1+a9*b2;out[o+2]=a2*b0+a6*b1+a10*b2;out[o+3]=0
      out[o+4]=a0*b4+a4*b5+a8*b6;out[o+5]=a1*b4+a5*b5+a9*b6;out[o+6]=a2*b4+a6*b5+a10*b6;out[o+7]=0
      out[o+8]=a0*b8+a4*b9+a8*b10;out[o+9]=a1*b8+a5*b9+a9*b10;out[o+10]=a2*b8+a6*b9+a10*b10;out[o+11]=0
      out[o+12]=a0*b12+a4*b13+a8*b14+a12;out[o+13]=a1*b12+a5*b13+a9*b14+a13;out[o+14]=a2*b12+a6*b13+a10*b14+a14;out[o+15]=1
    }
    if(this.boneTexture&&(!this.skipTexture||this.needTex))this.boneTexture.needsUpdate=true
    uploaded=rev
  }
}

export function crowdColorMaterial(part,texArray,poses,uniforms){
  const isCards=part==='CARDS',isWardrobe=part==='WARDROBE',isFace=part==='FACE'
  const mat=new T.MeshLambertMaterial({
    side:isCards||isWardrobe?T.DoubleSide:T.FrontSide,
    vertexColors:isWardrobe,
    alphaTest:isCards?.39:0
  })
  receiveCityShadows(mat,uniforms)
  const patch=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>'crowd-batch-'+part
  mat.onBeforeCompile=shader=>{
    patch(shader)
    shader.uniforms.poses={value:poses}
    shader.uniforms.crowdTex={value:texArray}
    if(isFace||isCards)shader.uniforms.fibreTex={value:strandMap()}
    const vertDecl=`
      attribute vec4 skinIndex,skinWeight;
      uniform highp sampler2D poses;
      varying vec3 rest;
      varying vec2 vBatchUv;
      flat varying vec4 vMeta0,vMeta1,vMeta2;
      mat4 bone(int i){
        ivec2 p=ivec2((i&63)*4,i>>6);
        return mat4(texelFetch(poses,p,0),texelFetch(poses,p+ivec2(1,0),0),
          texelFetch(poses,p+ivec2(2,0),0),texelFetch(poses,p+ivec2(3,0),0));
      }
    `
    const vertBatch=`
      #include <batching_vertex>
      int cBase=int(batchingMatrix[0].w),cBind=int(batchingMatrix[1].w),cMeta=int(batchingMatrix[2].w);
      batchingMatrix[0].w=0.;batchingMatrix[1].w=0.;batchingMatrix[2].w=0.;batchingMatrix[3].w=1.;
      ivec2 mp=ivec2((cMeta&63)*4,cMeta>>6);
      vMeta0=texelFetch(poses,mp,0);
      vMeta1=texelFetch(poses,mp+ivec2(1,0),0);
      vMeta2=texelFetch(poses,mp+ivec2(2,0),0);
      vBatchUv=uv;
      rest=position;
      mat4 cSkin=bone(cBind+1)*(
        bone(cBase+int(skinIndex.x))*skinWeight.x+
        bone(cBase+int(skinIndex.y))*skinWeight.y+
        bone(cBase+int(skinIndex.z))*skinWeight.z+
        bone(cBase+int(skinIndex.w))*skinWeight.w)*bone(cBind);
    `
    shader.vertexShader=vertDecl+shader.vertexShader
      .replace('#include <batching_vertex>',vertBatch)
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=mat3(cSkin)*objectNormal;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=(cSkin*vec4(transformed,1.)).xyz;if(vMeta2.w>1.5&&vMeta2.w<3.5)transformed.y=max(.003,transformed.y);')
    let fragDecl='uniform highp sampler2DArray crowdTex;varying vec3 rest;varying vec2 vBatchUv;flat varying vec4 vMeta0,vMeta1,vMeta2;\n'
    if(isFace||isCards)fragDecl='#define '+part+'\nuniform sampler2D fibreTex;\n'+fragDecl
    let mapChunk
    if(isWardrobe){
      mapChunk=`
        diffuseColor*=texture(crowdTex,vec3(vBatchUv,vMeta0.x));
        diffuseColor.rgb*=vMeta1.rgb;
      `
    }else if(isFace||isCards){
      mapChunk=`
        vec2 vMapUv=vBatchUv;
        vec3 clothDye=vMeta1.rgb,pigment=vMeta2.rgb;
        vec2 eyeUv=vMeta0.zw;
        diffuseColor*=texture(crowdTex,vec3(vMapUv,vMeta0.x));
        ${surface}
        ${locks}
      `
    }else{
      mapChunk=`
        vec2 vMapUv=vBatchUv;
        vec3 clothDye=vMeta1.rgb,pigment=vMeta2.rgb;
        float style=vMeta0.y;
        diffuseColor*=texture(crowdTex,vec3(vMapUv,vMeta0.x));
        vec3 albedo=diffuseColor.rgb;
        float skin=smoothstep(.51,.61,abs(rest.x))*smoothstep(.05,.19,albedo.r-albedo.b);
        float eye=0.,hair=0.;
        if(style>4.5){
          skin=step(.835,vMapUv.y)*step(.248,abs(vMapUv.x-.5))*smoothstep(.04,.11,albedo.r-albedo.b);
        }else if(style>3.5){
          skin=max(skin,(1.-smoothstep(-.31,-.28,rest.y))*smoothstep(.05,.19,albedo.r-albedo.b));
        }
        float leather=1.-smoothstep(-.88,-.74,rest.y);
        float dye=(1.-skin)*(1.-leather);
        diffuseColor.rgb*=mix(vec3(1.),clothDye,dye);
        if(style>.5&&style<1.5){
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.012,.028)*(.34+2.*albedo.r),(1.-skin)*(1.-leather));
        }else if(style>1.5&&style<2.5){
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.013,.18,.15)*(.32+1.3*albedo.r),dye*smoothstep(-.37,-.29,rest.y));
        }else if(style>2.5&&style<3.5){
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.022,.044)*(.28+1.5*albedo.r),step(albedo.g*1.5,albedo.b)*dye);
        }
        diffuseColor.rgb*=mix(vec3(1.),vec3(.85,.718,.68)*pigment,skin);
      `
    }
    if(!isCards)mapChunk+=`
      if(vMeta2.w==1.||vMeta2.w==3.||vMeta2.w==5.){
        vec2 patchAt=rest.xy-${isWardrobe?'vec2(.087,1.31)':isFace?'vec2(-.044,.61)':'vec2(.087,.39)'};
        float fleck=fract(sin(dot(floor(patchAt*145.),vec2(7.3,23.7)))*4375.);
        patchAt.x+=.014*sin(68.*patchAt.y)+.009*sin(116.*patchAt.y);
        float r=length(patchAt*vec2(1.58,.73));
        float stain=1.-smoothstep(.032,.106,r+.041*fleck);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.054,.001,.003),.91*stain);
      }`
    shader.fragmentShader=fragDecl+shader.fragmentShader
      .replace('#include <map_fragment>',mapChunk)
    if(isFace||isCards){
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+strandNormal)
        .replace('outgoingLight=aerial(',finish+'\noutgoingLight=aerial(')
    }
    characterLight(shader,isWardrobe?'0.':'skin+eye')
  }
  return mat
}
export function weaveData(key){return weave(key)}

// The packer appends middle and distant primitives after the full set,
// with identical attributes and shared textures. Keep only the index variants.
export function dress(body,uniforms,near=true,dye=new T.Color(),share=false){
  const meshes=[]
  // Nothing reads Euler .rotation on Rocketbox bones; disabling the quaternion
  // change callback avoids Euler.setFromRotationMatrix on every animated bone.
  body.traverse(o=>{
    if(o.isBone)o.quaternion._onChange(noop)
    else if(o.isSkinnedMesh)meshes.push(o)
  })
  // SkeletonUtils clones one palette per mesh, even when face and
  // clothing reference the same bones and inverse bind transforms.
  const palettes=[]
  for(const mesh of meshes){
    const s=mesh.skeleton
    const same=palettes.find(p=>p.bones.length===s.bones.length&&s.bones.every((b,i)=>
      b===p.bones[i]&&s.boneInverses[i].equals(p.boneInverses[i])))
    if(same)mesh.skeleton=same
    else palettes.push(s)
  }
  // Detached pedestrians commit their rig once per pose. Shadow and
  // colour passes (and skipped pose frames) can reuse that bone texture.
  const rig=!near&&body.getObjectByName('Bip01')
  if(rig)bindFastRig(rig,palettes)
  const objects=[],materials=meshes.map(o=>o.material)
  for(const o of meshes){
    const m=o.material
    if(!near){
      const same=meshes.filter((t,i)=>materials[i]===m)
      if(o!==same[0]){o.removeFromParent();continue}
      o.userData.levels=same.map(t=>t.geometry)
      o.boundingSphere=new T.Sphere(new T.Vector3(0,.93,0),1.14)
    }else o.frustumCulled=false
    if(/head/.test(m.name)){
      // Child heads carry their painted hair in the face map rather than
      // alpha cards, so a cutout fringe would sample opaque hair colour.
      if(!/^c[fm]\d/.test(m.name)){
        const layer=fringe(o,uniforms,dye,near)
        if(!near)objects.push(layer)
      }
    }
    if(!near){
      const part=/head/.test(m.name)?'FACE':/opacity/.test(m.name)?'CARDS':'BODY'
      const style=({m012_body:1,f017_body:2,f003_body:3,f002_body:4,m003_body:5})[m.name]??0
      o.userData.batchInfo={part,style,dye,pigment:complexion[m.name.slice(0,4)]||[1,1,1],
        eyeUv:/^c[fm]\d/.test(m.name)?[.255,.905]:[.263,.933],map:m.map}
    }
    o.material=fabric(m,uniforms,near,dye,false,share)
    objects.push(o)
  }
  return objects
}

// Small seamless textile tiles, authored as warp/weft repeats. Thread-scale
// detail disappears into mipmaps rather than aliasing at street distance.
const textiles=new Map()
function weave(key){
  if(textiles.has(key))return textiles.get(key)
  const n=256,data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const p=4*(y*n+x)
    let rgb=0xffffff,light=1
    if(key==='dhaka'){
      const u=x>>2,v=y>>2
      const d=Math.abs(u%16-8)+Math.abs(v%16-8)
      const alt=((u>>4)+(v>>4))%2
      rgb=d<2?(alt?0x91263a:0xfcd5ad):d<5?(alt?0xce3040:0xffefd6):d===5?0x5e1831:
        d<=8?0xc5475a:d<=10?0x842636:d<=13?((u>>4)%2?0x4c9693:0xe28e41):0xeee1cb
    }else if(key==='cane'){
      const u=(x+Math.round(1.6*Math.sin(y*.3927)))%16,v=y%8
      const upright=u<6&&(y>>3)%2===(x>>4)%2
      light=upright?.73+.27*Math.sin(u*.52):.51+.48*Math.sin(v*.393)
      if(!upright&&u<2)light*=.7
    }else if(key==='brocade'){
      const d=Math.abs(x%32-16)+Math.abs(y%32-16)
      if(d<3||d===6)rgb=0xffbc5b
      else if(d<8)light=.64
    }
    light*=.934+.043*Math.sin((x+y)*Math.PI/2)+.023*Math.sin(x*92+y*7)
    for(let c=0;c<3;c++)data[p+c]=((rgb>>(16-c*8))&255)*light
    data[p+3]=255
  }
  const tex=new T.DataTexture(data,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.anisotropy=4;tex.needsUpdate=true;textiles.set(key,tex)
  return tex
}
export async function warmWeaves(pace){
  for(const key of ['linen','dhaka','cane','brocade']){
    weave(key)
    await pace()
  }
}

const tau=2*Math.PI,clamp=T.MathUtils.clamp
const wardrobes=new Map(),trimmed=new WeakMap()
function tailor(kind,lod){
  const key=kind+lod
  if(wardrobes.has(key))return wardrobes.get(key)
  const pos=[],color=[],uv=[],weights=[],joints=[],indices=[],bones=[]
  const joint=name=>{
    if(!bones.includes(name))bones.push(name)
    return bones.indexOf(name)
  }
  const tint=new T.Color()
  const density=(near,mid=near/2,far=near/4)=>[near,mid,far][lod]
  function patch(cols,rows,point){
    const start=pos.length/3
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const [x,y,z,c,bind,u=i/cols,v=j/rows,shade=1]=point(i/cols,j/rows,i,j)
      pos.push(x,y,z);uv.push(u,v)
      tint.set(c).multiplyScalar(shade);color.push(tint.r,tint.g,tint.b)
      for(let k=0;k<4;k++){
        joints.push(bind[k]?joint(bind[k][0]):0)
        weights.push(bind[k]?bind[k][1]:0)
      }
      if(i&&j){const b=start+j*(cols+1)+i,a=b-cols-1;indices.push(a-1,a,b,b,b-1,a-1)}
    }
  }
  const fixed=b=>[[b,1]],chest=fixed('Spine2'),cap=fixed('Head')
  // The profile is sampled through cloth folds. The last two rings can
  // turn back inside the garment, giving the edge a visible thickness.
  function rings(profile,shape,cols=density(48,24,12)){
    patch(cols,profile.length-1,(u,v,i,j)=>shape(profile[j],u*tau,u,v,j))
  }
  function band(path,shade,bind,direction=[1,0,0]){
    patch(density(6,4,2),path.length-1,(u,v,i,j)=>{
      const [x,y,z,w,override]=path[j],offset=(u-.5)*w
      const [dx,dy,dz]=direction
      return [x+dx*offset,y+dy*offset,z+dz*offset,shade,override||bind,u,v,.61+.39*Math.sin(u*Math.PI)]
    })
  }
  let pattern='linen'
  if(kind.startsWith('hero')){
    // Padded shoulder straps curve over the trapezius and around the rib
    // cage. Both the webbing and the pack are weighted to the upper spine.
    const female=kind==='heroHood'
    for(const side of [-1,1]){
      const path=[
        [.105,1.43,-.21],[.122,1.48,-.154],[.137,1.519,-.08],[.14,1.529,-.012],
        [.14,1.51,.053],[.139,1.466,.106],[.138,1.39,.133],[.148,1.325,.137],
        [.162,1.257,.117],[.182,1.193,.074],[.192,1.155,.012],[.179,1.134,-.079],[.132,1.119,-.178]
      ]
      patch(10,path.length-1,(u,v,i,j)=>{
        const [x,y,z]=path[j],a=tau*u,successor=path[Math.min(path.length-1,j+1)],prior=path[Math.max(0,j-1)]
        const pitch=Math.atan2(successor[2]-prior[2],successor[1]-prior[1])
        const w=j>8?.016:.026,f=Math.sin(a)*.01
        return [side*(x*(female?.83:.93)+w*Math.cos(a)),y-(female?.076:.014)+f*Math.sin(pitch),
          z-(female?.055:.009)-f*Math.cos(pitch),i===1||i===6?0x414e52:0x263236,chest,u,v]
      })
    }
  }else if(kind==='M02'||kind==='M03'){
    pattern='dhaka'
    // Low folded Dhaka crown with a slight forward peak. The two heads
    // differ most at the temples. Allow for their hair under the rear rim.
    const wide=kind==='M02'
    rings([[.003,.093,.109],[0,.099,.117],[.004,.1,.118],[.068,.096,.107],
      [.092,.084,.1],[.099,.073,.094],[.098,.04,.065],[.098,.001,.001]],([h,rx,rz],a,u,v,j)=>{
      const t=h/.1,s=Math.sin(a),c=Math.cos(a),crease=t*t
      const x=rx*s*(wide?1.042:.941)*(1-.078*crease*Math.cos(2*a))-.007*t
      const y=1.715+h+.006*c-.004*s+crease*(.008*c*c-.004*s+.004)
      return [x,y,.015+rz*c,wide?0xffffff:0xffcfcd,cap,3.4*u,h*1.34*4,j<2?.62:1]
    },density(32,18,12))
  }else if(kind==='M05'){
    pattern='cane'
    const cane=0xcf934f,rim=0x976034
    // Doko with a turned double wicker lip, recessed interior and foot.
    rings([[.89,.001],[.894,.122],[.91,.125],[1.44,.242],[1.463,.249],[1.48,.246],[1.485,.224],[1.46,.219],[.93,.101],[.935,.001]],([y,r],a,u,v,j)=>{
      const x=r*Math.sin(a),z=r*.86*Math.cos(a)-.269-(y-.89)*.148
      return [x,y,z,[1,4,5,6].includes(j)?rim:cane,chest,u*3,(y-.89)*2,j>=7?.42:1]
    },density(36,20,12))
    // Naamlo. Radii in millimetres measured on the M05 forehead from
    // the low and high edges of the webbing, at 7.5 degree intervals.
    const profile=[
      [111,111,111,110,106,98,90,85,81,79,79,80,83],
      [109,109,109,106,101,93,88,82,79,78,79,80,83],
      [103,103,102,100,97,91,86,81,78,78,79,80,83],
      [98,99,99,98,95,89,84,79,77,78,79,80,83],
      [94,94,93,92,90,86,81,76,74,75,77,80,82],
      [89,88,87,86,85,82,77,74,72,72,75,80,80]
    ]
    const flax=0xdab07a
    patch(density(24,12,8),5,(u,v,i,j)=>{
      const a=(u-.5)*Math.PI,k=Math.round(Math.abs(u-.5)*24)
      // The low edge bridges the two brow ridges under animation.
      const brow=j<3&&k<=6?(3-j)*.0015:0
      const r=.001*profile[j][k]+(lod===2?.006:.0035)+brow
      return [r*Math.sin(a),1.701+v*.054,.015+r*Math.cos(a),flax,cap,4*u,v*.66,j===0||j===5?.79:1]
    })
    for(const side of [-1,1]){
      // Keep the loaded line outside the basket lip, then follow the taper
      // to its bottom. The top edge joins the temple on the head bone.
      const path=[[.086,1.728,.016,.054,cap],[.107,1.675,-.066,.034,cap],
        [.179,1.564,-.191,.027,[['Head',.46],['Spine2',.54]]],
        [.251,1.467,-.319,.028],[.253,1.433,-.335,.028],
        [.193,1.18,-.313,.028],[.129,.912,-.269,.026],[.112,.885,-.269,.025]]
      patch(density(4,2,2),path.length-1,(u,v,i,j)=>{
        const [x,y,z,w,bind]=path[j],t=(u-.5)*w,a=j===0?0:j<=2?.87:Math.PI/2
        return [side*x,y+Math.cos(a)*t,z-Math.sin(a)*t,flax,bind||chest,.5*u,12*v,.78+.22*Math.sin(u*Math.PI)]
      })
    }
  }else if(kind==='F02'){
    // Adult student. Navy pleats, white shirt, wine-red tie.
    rings([[.418,.232,.165],[.41,.24,.179],[.425,.24,.179],[.91,.218,.176],[1.02,.192,.155],[1.045,.191,.149],[1.05,.151,.115]],([y,x,z],a,u,v,j)=>{
      const pleat=1+.041*Math.sin(16*a)*(1-v)
      return [x*Math.sin(a)*pleat,y,z*Math.cos(a)*pleat-.012,0x24385b,drape(y,a),u,v,j===1||j===5?.56:1]
    })
    band([[0,1.106,.123,.008],[0,1.14,.13,.068],[0,1.24,.145,.052],[0,1.363,.158,.028],[0,1.396,.136,.048],[0,1.43,.101,.03]],0x812039,chest)
  }else if(['F03','F14','M14','F05'].includes(kind)){
    const monk=kind==='M14',kurta=kind==='F14',shawl=kind==='F05'
    const main=monk?0x81132b:kurta?0x156861:shawl?0x69304d:0xbd132d
    const edge=monk?0xcc6426:kurta?0xf0c377:shawl?0xe49086:0xffbb54
    const hem=kurta?.53:monk?.19:.105
    pattern=monk?'linen':'brocade'
    if(!shawl){
      const p=[[hem+.01,.24,.19],[hem,.26,.2],[hem+.023,.261,.2],[hem+.033,.26,.2],[hem+.05,.258,.198],[.72,.22,.18],[.89,.222,.17],[1.024,.216,.165],[1.08,.205,.167]]
      if(kurta||monk)p.push([1.25,.206,.168],[1.375,.235,.173],[1.426,.224,.151],[1.473,.175,.118],[1.491,.078,.077])
      rings(p,([y,rx,rz],a,u,v,j)=>{
        const t=clamp((1.06-y)/.62,0,1)
        const wave=Math.sin(16*a+.9*y)*.009+Math.cos(10*a-2*y)*.009
        const fold=(.25+t)*wave
        return [(rx+fold)*Math.sin(a),y+.009*t*Math.sin(4*a),(rz+fold)*Math.cos(a)-.01,[1,3].includes(j)?edge:main,drape(y,a),u*3,y*2,.95+fold*8]
      })
    }
    // Asymmetric pallu over the left shoulder, or a wrapped shawl.
    const slope=shawl?.03:monk?.147:.167
    const profile=[[1.039,.203,.163],[1.045,.213,.172],[1.065,.215,.172],[1.08,.214,.175],[1.14,.212,.178],[1.25,.222,.19],[1.308,.217,.177],[1.34,.214,.168],[1.354,.21,.162]]
    rings(profile,([y,rx,rz],a,u,v,j)=>{
      const s=Math.sin(a),c=Math.cos(a)
      // Fold the hem above the upper arm. Narrow the side panels under
      // the armpit so a relaxed sleeve can slide past the cloth.
      const under=Math.abs(s)**4*(1-v)
      const h=y+s*slope+.021*Math.cos(2*a)+(shawl?.103+.148*under:0)+.027*Math.sin(a*3+v*1.25)
      const ripple=.009*Math.sin(7*a-v*3)+.005*Math.sin(23*v+2*s)
      const r=1+ripple-Math.max(0,h-1.39)*1.8+(kurta||monk?.102:0)
      const tuck=shawl?.058:kurta?.033:monk?0:.022
      return [(rx-tuck*under)*s*r,h,(rz+ripple)*c*r-.014,[1,7].includes(j)?edge:main,drape(h,a),u*3,v,.86+7*ripple]
    })
    if(!shawl&&!monk){
      // Trailing end, folding over the shoulder and down the back.
      patch(density(12,8,4),7,(u,v,i,j)=>{
        const y=[1.315,1.435,1.468,1.432,1.28,.85,.81,.796][j]
        const z=[.133,.061,-.019,-.124,-.18,-.203,-.204,-.206][j]
        return [.136+(u-.5)*(j<4?.122:.204),y+.014*Math.cos(u*6),z+.016*Math.sin(14*u+v),u===0||u===1||j===6?edge:main,chest,u,2*v]
      })
    }
  }
  function drape(y,a){
    if(y>=1.22)return chest
    if(y>.9){
      const t=clamp((y-.9)/.32,0,1)
      return [['Spine2',t],['Pelvis',1-t]]
    }
    const l=.5+.5*Math.sin(a),t=clamp((.68-y)/.32,0,1)
    return [['L_Thigh',l*(1-t)],['R_Thigh',(1-l)*(1-t)],['L_Calf',l*t],['R_Calf',(1-l)*t]]
  }
  if(!indices.length)return null
  const geometry=new T.BufferGeometry()
  for(const [name,arr,size] of [['position',pos,3],['color',color,3],['uv',uv,2],['skinWeight',weights,4]])geometry.setAttribute(name,new T.Float32BufferAttribute(arr,size))
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  const cut={geometry,bones,pattern}
  wardrobes.set(key,cut)
  return cut
}
export function wardrobe(body,meshes,kind,uniforms,variant){
  const close=tailor(kind,0)
  if(!close)return
  body.updateMatrixWorld(true)
  const mat=new T.MeshLambertMaterial({map:weave(close.pattern),side:T.DoubleSide,vertexColors:true})
  if(kind==='F02'||kind==='M14'||kind==='F03'||kind==='F14'){
    // Trim the fabric underneath a wrap in rest space. Sleeves, hands,
    // shoes and exposed lower legs remain intact when the gait changes.
    const shirt=meshes.find(o=>/body/.test(o.material.name))
    if(!trimmed.has(shirt.geometry)){
      const low={F02:.46,M14:.235,F03:.153,F14:.571}[kind]
      const high={F02:1.018,M14:1.365,F03:1.037,F14:1.327}[kind]
      const point=new T.Vector3()
      const covered=Array.from({length:shirt.geometry.attributes.position.count},(_,i)=>{
        shirt.getVertexPosition(i,point)
        return point.y>low&&point.y<high&&Math.abs(point.x)<.235
      })
      trimmed.set(shirt.geometry,shirt.userData.levels.map(g=>{
        const geo=new T.BufferGeometry(),index=[]
        for(const [name,a] of Object.entries(g.attributes))geo.setAttribute(name,a)
        const idx=g.index.array
        for(let i=0;i<idx.length;i+=3){
          const a=idx[i],b=idx[i+1],c=idx[i+2]
          if(!covered[a]||!covered[b]||!covered[c])index.push(a,b,c)
        }
        return geo.setIndex(index)
      }))
    }
    shirt.userData.levels=trimmed.get(shirt.geometry)
  }
  if(variant&&kind==='F14')mat.color.set(0xffb7ec)
  if(variant&&kind==='F05')mat.color.set(variant%2?0xc0eeff:0xf5a978)
  if(variant&&kind==='F03')mat.color.set(variant%2?0xcff5ff:0xffc27e)
  const clothing=new T.SkinnedMesh(close.geometry,receiveCityShadows(mat,uniforms))
  const patch=mat.onBeforeCompile
  mat.onBeforeCompile=s=>{patch(s);characterLight(s)}
  mat.customProgramCacheKey=()=>'night-textile'
  clothing.userData.levels=[close.geometry,tailor(kind,1).geometry,tailor(kind,2).geometry]
  clothing.userData.batchInfo={part:'WARDROBE',pattern:close.pattern,matColor:mat.color}
  clothing.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.16)
  const skel=new T.Skeleton(close.bones.map(b=>body.getObjectByName('Bip01_'+b)))
  const rig=body.getObjectByName('Bip01')
  if(rig&&rig.userData.rev!==undefined)attachFastSkeleton(skel,rig,()=>rig.userData.rev)
  clothing.bind(skel)
  body.add(clothing);meshes.push(clothing)
}

// Children carry a school backpack, a navy pleated skirt and/or tailored
// trousers, built as one skinned garment on the child's own proportions.
// Cached by kind and distance like the adult wardrobe.
const schoolCuts=new Map()
function schoolCut(kind,lod){
  const key=kind+lod
  if(schoolCuts.has(key))return schoolCuts.get(key)
  const hasBag=kind==='C01'||kind==='C03',hasSkirt=kind==='C03'||kind==='C04',hasTrousers=kind==='C02'
  if(!hasBag&&!hasSkirt&&!hasTrousers)return null
  const pos=[],color=[],uv=[],weights=[],joints=[],indices=[],bones=[]
  const joint=name=>{
    if(!bones.includes(name))bones.push(name)
    return bones.indexOf(name)
  }
  const tint=new T.Color()
  const density=(near,mid=near/2,far=near/4)=>[near,mid,far][lod]
  function patch(cols,rows,point){
    const start=pos.length/3
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const [x,y,z,c,bind,u=i/cols,v=j/rows,shade=1]=point(i/cols,j/rows,i,j)
      pos.push(x,y,z);uv.push(u,v)
      tint.set(c).multiplyScalar(shade);color.push(tint.r,tint.g,tint.b)
      for(let k=0;k<4;k++){
        joints.push(bind[k]?joint(bind[k][0]):0)
        weights.push(bind[k]?bind[k][1]:0)
      }
      if(i&&j){const b=start+j*(cols+1)+i,a=b-cols-1;indices.push(a-1,a,b,b,b-1,a-1)}
    }
  }
  function rings(profile,shape,cols){
    patch(cols,profile.length-1,(u,v,i,j)=>shape(profile[j],u*tau,u,v,j))
  }
  const chest=[['Spine2',1]]
  if(hasBag){
    const bag=kind==='C01'?0x2b4468:0x7b2638,pocket=kind==='C01'?0x203350:0x5c1b28,leather=kind==='C01'?0x1b2534:0x2a1d22
    const profile=[[.874,.05],[.882,.5],[.893,.8],[.918,.95],[.955,1],[1.055,1],[1.095,.96],[1.124,.84],[1.15,.58],[1.162,.22]]
    rings(profile,([y,r],a,u,v,j)=>{
      const s=Math.sin(a),c=Math.cos(a)
      const sx=Math.sign(s)*Math.abs(s)**.58,cz=Math.sign(c)*Math.abs(c)**.58
      return [sx*.127*r,y+.002*c,-.146+cz*.056*r,j<2||j>7?pocket:bag,chest,u*2,v*1.5,.82+.18*Math.max(0,c)]
    },density(20,12,8))
    const front=[[.936,.25],[.942,.64],[.956,.93],[.984,1],[1.026,1],[1.05,.9],[1.058,.58],[1.062,.25]]
    rings(front,([y,r],a,u,v,j)=>{
      const s=Math.sin(a),c=Math.cos(a)
      const sx=Math.sign(s)*Math.abs(s)**.62,cz=Math.sign(c)*Math.abs(c)**.62
      return [sx*.084*r,y,-.208+cz*.021*r,pocket,chest,u*1.2,v*.7,.88+.12*Math.max(0,c)]
    },density(16,10,6))
    const handle=[[-.036,1.158,-.13],[-.036,1.19,-.138],[-.028,1.205,-.146],[.028,1.205,-.146],[.036,1.19,-.138],[.036,1.158,-.13]]
    patch(density(1,1,1),handle.length-1,(u,v,i,j)=>{
      const p=handle[j]
      return [p[0],p[1],p[2]+(u-.5)*.022,leather,chest,u,v,j?0.75:1]
    })
    for(const side of [-1,1]){
      const path=[[.071,1.16,-.092],[.082,1.182,-.05],[.088,1.186,.004],[.088,1.168,.046],[.082,1.105,.082],[.076,1.03,.092],[.072,.965,.086]]
      patch(density(3,2,1),path.length-1,(u,v,i,j)=>{
        const p=path[j]
        return [side*p[0]+(u-.5)*.028,p[1],p[2],leather,chest,u,v,j===0?.85:1]
      })
    }
  }
  if(hasTrousers){
    // C02's own cargo shorts become the upper trousers; extend them from
    // the knee to the ankle so he wears full uniform trousers.
    const cloth=0x1d2b48
    const leg=[[.53,.077,.086],[.50,.079,.088],[.45,.079,.082],[.40,.077,.078],[.36,.073,.073],[.29,.067,.068],[.21,.062,.064],[.14,.059,.064],[.098,.061,.068]]
    for(const side of [-1,1]){
      const tag=side>0?'L':'R'
      rings(leg,([y,rx,rz],a,u,v,j)=>{
        const c=.08+.012*clamp((.50-y)/.40,0,1),cz=y>.42?.006+(y-.42)/.10*.016:.004
        const t=clamp((.46-y)/.16,0,1),k=clamp((.14-y)/.06,0,1)
        const bind=y>=.46?[[tag+'_Thigh',1]]:y>=.14?[[tag+'_Thigh',1-t],[tag+'_Calf',t]]:[[tag+'_Calf',1-k],[tag+'_Foot',k]]
        const shade=.84+.16*(.5+.5*Math.cos(a))
        return [side*c+rx*Math.sin(a),y,cz+rz*Math.cos(a),cloth,bind,u*1.5,v*2,shade]
      },density(16,10,6))
    }
  }
  if(hasSkirt){
    const cloth=kind==='C03'?0x233a63:0x263a5e
    function bind(y,a){
      const l=.5+.5*Math.sin(a)
      if(y>=.77)return [['Pelvis',1]]
      if(y>=.65){const t=clamp((.77-y)/.13,0,1);return [['Pelvis',1-t],['L_Thigh',l*t],['R_Thigh',(1-l)*t]]}
      const s=clamp((.65-y)/.16,0,1)
      return [['L_Thigh',l*(1-s)],['R_Thigh',(1-l)*(1-s)],['L_Calf',l*s],['R_Calf',(1-l)*s]]
    }
    const profile=[[.808,.132,.108],[.795,.143,.117],[.76,.166,.138],[.70,.19,.158],[.63,.21,.176],[.545,.226,.19],[.47,.24,.201],[.455,.242,.203],[.451,.236,.196],[.468,.228,.188]]
    rings(profile,([y,rx,rz],a,u,v,j)=>{
      const t=clamp((.808-y)/.35,0,1)
      const pleat=1+t*(.07*Math.sin(12*a)+.016*Math.sin(6*a+1.3))
      const shade=(.84+.16*(.5+.5*Math.sin(12*a)))*(j>=profile.length-2?.6:1)
      return [rx*pleat*Math.sin(a),y,rz*pleat*Math.cos(a)-.008,cloth,bind(y,a),u*3,v*2,shade]
    },density(30,18,10))
  }
  if(!indices.length)return null
  const geometry=new T.BufferGeometry()
  for(const [name,arr,size] of [['position',pos,3],['color',color,3],['uv',uv,2],['skinWeight',weights,4]])geometry.setAttribute(name,new T.Float32BufferAttribute(arr,size))
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  const cut={geometry,bones,pattern:'linen'}
  schoolCuts.set(key,cut)
  return cut
}
export function school(body,meshes,kind,uniforms){
  const close=schoolCut(kind,0)
  if(!close)return
  body.updateMatrixWorld(true)
  const mat=new T.MeshLambertMaterial({map:weave(close.pattern),side:T.DoubleSide,vertexColors:true})
  const accessory=new T.SkinnedMesh(close.geometry,receiveCityShadows(mat,uniforms))
  const patch=mat.onBeforeCompile
  mat.onBeforeCompile=s=>{patch(s);characterLight(s)}
  mat.customProgramCacheKey=()=>'night-textile'
  accessory.userData.levels=[close.geometry,schoolCut(kind,1).geometry,schoolCut(kind,2).geometry]
  accessory.userData.batchInfo={part:'WARDROBE',pattern:close.pattern,matColor:mat.color}
  accessory.boundingSphere=new T.Sphere(new T.Vector3(0,.85,0),1.1)
  const skel=new T.Skeleton(close.bones.map(b=>body.getObjectByName('Bip01_'+b)))
  const rig=body.getObjectByName('Bip01')
  if(rig&&rig.userData.rev!==undefined)attachFastSkeleton(skel,rig,()=>rig.userData.rev)
  accessory.bind(skel)
  body.add(accessory);meshes.push(accessory)
}
