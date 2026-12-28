import {landColour} from './far-land.js'
import {cachePalette} from './shadow-crowd.js'
import {OrthographicCamera,Matrix4,WebGLRenderTarget,DepthTexture,UnsignedIntType,MeshDepthMaterial,DoubleSide,Vector3,LinearFilter,LessEqualCompare} from 'three'

import {projectTerrain,rise} from './terrain.js'

// Three keys the current program by material. A single override alternating
// between plain, instanced, skinned and morphing meshes rebuilds the key
// for each transition. Leave plain meshes on the scene override.
function depthVariants(){
  const variants=new Map(),animated=new WeakMap(),changed=[]
  function select(o){
    if(!o.isMesh||!o.material||Array.isArray(o.material))return
    if(o.isSkinnedMesh)cachePalette(o.skeleton)
    const original=o.material
    let depth
    if(!original.allowOverride){
      // Wildlife has its own palette deformation and cutout. Its shadow
      // scene has no lights, unlike the colour pass, so keep two programs.
      if(!original.isMeshLambertMaterial)return
      depth=animated.get(original)
      if(!depth){
        depth=original.clone()
        depth.onBeforeCompile=original.onBeforeCompile
        depth.customProgramCacheKey=original.customProgramCacheKey
        depth.allowOverride=depth.colorWrite=false
        animated.set(original,depth)
      }
    }else{
      const morph=o.geometry.morphAttributes
      const key=(o.isSkinnedMesh?1:0)+(o.isInstancedMesh?2:0)+(o.instanceColor?4:0)+
        (morph.normal?8:0)+(morph.position?.length??0)*16
      if(!key)return
      depth=variants.get(key)
      if(!depth){
        depth=new MeshDepthMaterial({side:DoubleSide})
        depth.allowOverride=depth.colorWrite=false;depth.onBeforeCompile=projectTerrain
        variants.set(key,depth)
      }
    }
    changed.push(o,original);o.material=depth
  }
  function restore(){
    for(let k=0;k<changed.length;k+=2)changed[k].material=changed[k+1]
    changed.length=0
  }
  // Everything a shadow pass would draw, with `plain` where the scene override applies.
  function dress(group,plain){
    group.traverse(o=>{
      if(!o.isMesh||!o.material||Array.isArray(o.material))return
      const n=changed.length
      select(o)
      if(changed.length===n){changed.push(o,o.material);if(o.material.allowOverride)o.material=plain}
    })
  }
  return {select,restore,dress}
}
function layer(size,range,variants){
  const depth=new DepthTexture(size,size,UnsignedIntType)
  depth.magFilter=depth.minFilter=LinearFilter;depth.compareFunction=LessEqualCompare
  const target=new WebGLRenderTarget(size,size,{depthTexture:depth})
  const light=new OrthographicCamera(-range,range,range,-range,1,601)
  const material=new MeshDepthMaterial({side:DoubleSide})
  material.colorWrite=false;material.onBeforeCompile=projectTerrain
  const matrix=new Matrix4(),origin=new Vector3(Infinity,0,0),axis=new Vector3()
  const grid=range*2/size,point=new Vector3()
  function render(renderer,group,p,dir,dirty,threshold,batch){
    point.set(p[0],(p[2]??0)+rise(p[0],p[1]),p[1])
    if(!dirty&&origin.distanceToSquared(point)<range*range*.035&&axis.distanceToSquared(dir)<threshold*threshold)return
    origin.copy(point);axis.copy(dir)
    light.position.copy(dir).multiplyScalar(300).add(point)
    light.lookAt(point);light.updateMatrixWorld()
    // Snap the world origin in light space, including the oblique vertical axis.
    const e=light.matrixWorldInverse.elements
    for(const i of [12,13])e[i]=Math.round(e[i]/grid)*grid
    matrix.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
    const saved=renderer.getRenderTarget(),previous=group.overrideMaterial
    group.overrideMaterial=material
    // Keep the snapped matrix when three updates the camera in render().
    light.matrixWorldAutoUpdate=false
    const auto=group.matrixWorldAutoUpdate
    try{
      if(batch){
        if(auto)group.updateMatrixWorld()
        group.matrixWorldAutoUpdate=false
        batch.begin(matrix)
      }
      group.traverseVisible(variants.select)
      renderer.setRenderTarget(target);renderer.render(group,light)
    }finally{
      variants.restore()
      batch?.end()
      group.matrixWorldAutoUpdate=auto
      light.matrixWorldAutoUpdate=true
      renderer.setRenderTarget(saved);group.overrideMaterial=previous
    }
  }
  // Link the programs before the first picture. No lights reach this pass, so
  // they are not the ones of the street view.
  function warm(renderer,group){
    const saved=renderer.getRenderTarget()
    try{
      variants.dress(group,material)
      renderer.setRenderTarget(target)
      return renderer.compileAsync(group,light)
    }finally{variants.restore();renderer.setRenderTarget(saved)}
  }
  return {render,warm,matrix,depth,grid}
}
export function sunlight(renderer,small){
  const variants=depthVariants()
  const near=layer(small?1024:2048,48,variants),wide=layer(small?768:1536,220,variants),actors=layer(small?384:768,18,variants)
  const dir=new Vector3(),uniforms={
    sunDepth:{value:near.depth},shadowMatrix:{value:near.matrix},
    wideDepth:{value:wide.depth},wideMatrix:{value:wide.matrix},
    actorsDepth:{value:actors.depth},actorsMatrix:{value:actors.matrix},
    sunDir:{value:dir},shadowGrid:{value:new Vector3(near.grid,wide.grid,actors.grid)}
  }
  function refresh(city,people,p,fresh,animate,batch,quality=0){
    // Cutout vegetation keeps its own material in the override pass. Never
    // sample an attached depth texture, even in a uniform branch.
    uniforms.wideDepth.value=null
    // Under load, tolerate a slightly larger sun angle between static
    // refreshes. Keep both texel grids and live actor shadows unchanged.
    near.render(renderer,city,p,dir,fresh,quality ? .001 : .00065)
    wide.render(renderer,city,p,dir,fresh,quality ? .004 : .0024)
    uniforms.wideDepth.value=wide.depth
    if(animate)actors.render(renderer,people,p,dir,true,0,batch)
  }
  const warm=(city,people)=>Promise.all([city&&near.warm(renderer,city),people&&actors.warm(renderer,people)])
  return {uniforms,refresh,warm}
}
export const shadows=`
uniform highp sampler2DShadow sunDepth,wideDepth,actorsDepth;
uniform mat4 shadowMatrix,wideMatrix,actorsMatrix;
uniform vec3 sunDir,shadowGrid;
uniform float sunPower;
// World positions several kilometres from the origin can quantize to the
// same float in neighbouring helper fragments on very small triangles.
vec3 faceNormal(vec3 p){
  vec3 q=cross(dFdx(p),dFdy(p));
  float l2=dot(q,q);
  return l2>1e-22?q*inversesqrt(l2):vec3(0.,1.,0.);
}
float rim(vec3 uv){
  vec3 edge=abs(uv-.5);
  return smoothstep(.38,.499,max(edge.x,max(edge.y,edge.z)));
}
vec3 projectShadow(mat4 matrix,vec3 p,vec3 n,float texel){
  float facing=abs(dot(n,sunDir));
  vec3 q=p+n*(texel*(1.24-.98*facing)*sign(dot(n,sunDir)));
  vec3 uv=(matrix*vec4(q,1.)).xyz*.5+.5;
  uv.z-=texel*(.31+.72*(1.-facing))/600.;
  return uv;
}
float pcf(highp sampler2DShadow map,vec3 uv,float stepUV){
  vec3 o=vec3(.55,.24,0.)*stepUV,t=vec3(-o.y,o.x,0.);
  return 1.-.25*(texture(map,uv+o)+texture(map,uv-o)+texture(map,uv+t)+texture(map,uv-t));
}
float cityShade(vec3 p,vec3 n){
  vec3 uv=projectShadow(shadowMatrix,p,n,shadowGrid.x);
  float edge=rim(uv),a=0.,b=0.;
  if(edge<1.)a=pcf(sunDepth,uv,shadowGrid.x/96.);
  if(edge>0.){
    uv=projectShadow(wideMatrix,p,n,shadowGrid.y);
    if(rim(uv)<1.)b=pcf(wideDepth,uv,shadowGrid.y/440.)*(1.-rim(uv));
  }
  return mix(a,b,edge);
}
float peopleShade(vec3 p){
  vec3 uv=projectShadow(actorsMatrix,p,vec3(0.,1.,0.),shadowGrid.z);
  return rim(uv)<1.?pcf(actorsDepth,uv,shadowGrid.z/36.)*(1.-rim(uv)):0.;
}`

// The far edge of the city and the sky behind it use the same horizon.
export const horizon=`
uniform vec3 solarDir;
uniform float dusk;
vec3 horizonTint(vec3 base,vec3 direction){
  float toward=smoothstep(-.32,.98,dot(direction,solarDir));
  vec3 twilight=mix(vec3(.275,.32,.59),vec3(1.32,.475,.145),toward);
  return mix(base,twilight,dusk*.93);
}`

export const lighting=`
varying float groundRise;
uniform float eyeRise;
${horizon}
#ifdef CITY_LIGHT
  // Multisampling can shade outside the centre of a thin leaf triangle.
  // Bound extrapolated vertex colours before the fractional power in the EOTF.
  vec4 foliageLinear(vec4 texel){return sRGBTransferEOTF(clamp(texel,0.,1.));}
  #define sRGBTransferEOTF foliageLinear
#endif
uniform vec3 bounce,direct,skyTop;
uniform float mist,damp;
${landColour}
uniform int beamCount;
uniform bool playerCar;
uniform vec4 beamPos[6],beamAxis[6];
uniform sampler2D lightField;
uniform vec2 fieldAt;
vec3 localLight(vec3 p,vec3 n,float night){
  // Lamp fields and headlight cones follow the road in simulation space.
  p.y-=groundRise;
  vec3 l=vec3(0.);
  if(night>.001){
    vec2 uv=(p.xz-fieldAt)/384.+.5;
    vec3 spill=textureLod(lightField,uv,0.).rgb*(1.-smoothstep(.44,.49,max(abs(uv.x-.5),abs(uv.y-.5))));
    l=night*(vec3(1.,.56,.22)*spill.x+vec3(.58,.82,1.)*spill.y)
      *(1.-smoothstep(3.,11.,p.y))*(.81+.34*n.y);
    l+=night*vec3(.51,.273,.105)*spill.b*(.63-.44*n.y);
  }
  if(playerCar&&beamCount>0){
    vec3 d=p-beamPos[0].xyz;
    // One symmetric cross section for the two low beams. Headlights
    // splay out a little and blend in the distance. The soft cutoff
    // reaches kerbs and people without floodlighting upper storeys.
    vec2 axis=beamAxis[0].xz;
    float z=dot(d.xz,axis);
    if(z>0.&&z<42.){
      float side=abs(dot(d.xz,vec2(-axis.y,axis.x)));
      float x=(side-(.63+.111*z))/(.305+.087*z);
      float core=1./(1.+x*x*x*x);
      float spill=1.-smoothstep(.5+.16*z,1.4+.43*z,side);
      float top=1.-smoothstep(.08+.022*z,.69+.057*z,d.y);
      float reach=smoothstep(.45,3.5,z)*(1.-smoothstep(31.,42.,z));
      float falloff=1.62/(1.+.0048*z*z);
      float ndl=clamp(dot(-d,n)*inversesqrt(max(.001,dot(d,d))),0.,1.);
      // Return a portion of the light scattered by wet aggregate.
      float ground=1.+.57*damp*max(n.y,0.);
      l+=vec3(1.,.89,.71)*beamPos[0].w*reach*top*falloff
        *(.32*spill+.93*core)*(.72*ground+.47*ndl);
    }
  }
  for(int i=playerCar?1:0;i<beamCount;i++){
    vec3 d=p-beamPos[i].xyz;
    float r2=max(.001,dot(d,d));
    vec3 ray=d*inversesqrt(r2);
    float beam=smoothstep(beamAxis[i].w,1.,dot(ray,beamAxis[i].xyz));
    l+=vec3(1.,.86,.66)*beam*beamPos[i].w*(.32+max(0.,dot(-ray,n)))*150./(13.+r2);
  }
  return l;
}
vec3 cityIrradiance(vec3 p,vec3 n,float sh,float ao,float night){
  vec3 sky=bounce*(.91+.14*n.y);
  vec3 sun=direct*(max(0.,dot(n,sunDir))*(1.-sh));
  return sky*ao+sun*(.42+.58*ao)+localLight(p,n,night);
}
vec3 aerial(vec3 c,vec3 p,float dist,float reach,vec3 haze){
  float f=dist/reach;
  float extinction=.40*f;
  if(mist>0.){
    float low=exp(-.045*max(0.,min(cameraPosition.y-eyeRise,p.y-groundRise)))/(1.+.023*abs(cameraPosition.y-p.y));
    extinction+=mist*mist*dist*(.004+.026*low);
  }
  vec3 air=horizonTint(haze,(p-cameraPosition)/max(.01,dist));
  float height=smoothstep(5.,75.,cameraPosition.y-eyeRise);
  air*=1.-.54*height*(1.-mist);
  vec3 nearCity=mix(air,c,exp(-extinction));
  // Fade the clipped map data inward from its survey extent when aloft.
  float rim=smoothstep(95.,270.,cameraPosition.y-eyeRise)*(1.-smoothstep(-60.,390.,surveyMargin(p.xz)));
  float blend=max(rim,smoothstep(.35,.94,f));
  if(blend<.001)return nearCity;
  vec3 land=valley(vec3(p.x,groundRise,p.z),vec3(0.,1.,0.),haze,dist);
  return mix(nearCity,land,blend);
}`

export function receiveCityShadows(mat,uniforms){
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    projectTerrain(shader)
    shader.fragmentShader='varying vec3 actualWorld;uniform vec3 cityFog;uniform float sight,night;\n'+shadows+lighting+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 surfaceNormal=transformNormalByInverseViewMatrix(normal,viewMatrix);
      vec3 geometricNormal=faceNormal(actualWorld);
      float block=cityShade(actualWorld,geometricNormal);
      outgoingLight=diffuseColor.rgb*cityIrradiance(actualWorld,surfaceNormal,block,1.,night)+totalEmissiveRadiance;
      #ifdef STANDARD
        outgoingLight+=reflectedLight.directSpecular*(1.-block)+reflectedLight.indirectSpecular;
      #endif
      outgoingLight=aerial(outgoingLight,actualWorld,length(actualWorld-cameraPosition),sight,cityFog);
      #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>'city-light-2'
  return mat
}
