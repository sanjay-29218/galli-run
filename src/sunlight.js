import {OrthographicCamera, Matrix4, WebGLRenderTarget, DepthTexture, UnsignedIntType, MeshDepthMaterial, DoubleSide, Vector2, Vector3} from 'three'

export const sunDirection=new Vector3(.80,1.28,-.48).normalize()
function layer(size,range){
  const target=new WebGLRenderTarget(size,size,{depthTexture:new DepthTexture(size,size,UnsignedIntType)})
  const light=new OrthographicCamera(-range,range,range,-range,1,190)
  const material=new MeshDepthMaterial({side:DoubleSide})
  material.colorWrite=false
  const matrix=new Matrix4()
  function render(renderer,group,p){
    // Stabilise the orthographic projection to avoid crawling shadows on camera moves.
    const grid=(range*2)/size
    const x=Math.round(p[0]/grid)*grid,z=Math.round(p[1]/grid)*grid
    light.position.copy(sunDirection).multiplyScalar(90).add(new Vector3(x,0,z))
    light.lookAt(x,0,z);light.updateMatrixWorld()
    matrix.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
    const saved=renderer.getRenderTarget()
    group.overrideMaterial=material
    renderer.setRenderTarget(target);renderer.render(group,light)
    renderer.setRenderTarget(saved);group.overrideMaterial=null
  }
  return {render,matrix,depth:target.depthTexture}
}
// Reuse the stationary scene shadow between blocks. Only the small contact patch
// has to follow the animated people.
export function sunlight(renderer,small) {
  const buildings=layer(small?1024:2048,48),actors=layer(small?384:768,12)
  const origin=new Vector2(9999,9999)
  const uniforms={
    sunDepth:{value:buildings.depth},shadowMatrix:{value:buildings.matrix},
    actorsDepth:{value:actors.depth},actorsMatrix:{value:actors.matrix},
    sunDir:{value:sunDirection},stepSize:{value:1/(small?1024:2048)}
  }
  let waiting=0
  function refresh(city,people,p,fresh,animate){
    if(fresh)waiting=1
    if(origin.distanceToSquared({x:p[0],y:p[1]})>100||waiting){
      origin.set(p[0],p[1])
      buildings.render(renderer,city,p)
      waiting=0
    }
    if(animate)actors.render(renderer,people,p)
  }
  return {uniforms,refresh}
}

export const shadows=`
uniform sampler2D sunDepth;
uniform mat4 shadowMatrix;
uniform sampler2D actorsDepth;
uniform mat4 actorsMatrix;
uniform vec3 sunDir;
uniform float stepSize;
uniform float sunPower;
float readDepth(sampler2D map,vec3 uvw,float s,float slope){
  vec2 margin=abs(uvw.xy-.5);
  float rim=max(margin.x,margin.y);
  if(rim>=.5||uvw.z<=0.||uvw.z>=1.)return 0.;
  float cut=uvw.z-slope;
  vec2 off=vec2(s*.62,s*.31), ortho=vec2(-off.y,off.x);
  vec4 dep=vec4(texture(map,uvw.xy+off).r,texture(map,uvw.xy-off).r,
    texture(map,uvw.xy+ortho).r,texture(map,uvw.xy-ortho).r);
  return dot(step(dep,vec4(cut)),vec4(.25))*(1.-smoothstep(.36,.50,rim));
}
float cityShade(vec3 p,vec3 n){
  vec3 uv=(shadowMatrix*vec4(p+n*.045,1.)).xyz*.5+.5;
  float slope=clamp(1.-abs(dot(n,sunDir)),0.,1.);
  return readDepth(sunDepth,uv,stepSize,stepSize*(1.05+2.6*slope*slope));
}
float peopleShade(vec3 p){
  return readDepth(actorsDepth,(actorsMatrix*vec4(p,1.)).xyz*.5+.5,stepSize*2.55,.00038);
}`
// Reuse the same occlusion patch on skinned people and static glTF props.
export function receiveCityShadows(mat,uniforms){
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader='varying vec3 actualWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 site=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        site=instanceMatrix*site;
      #endif
      actualWorld=(modelMatrix*site).xyz;`)
    shader.fragmentShader='varying vec3 actualWorld;uniform vec3 cityFog;uniform float sight;\n'+shadows+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 wn=normalize(cross(dFdx(actualWorld),dFdy(actualWorld)));
      float block=cityShade(actualWorld,wn);
      outgoingLight*=mix(vec3(1.),vec3(.42,.51,.66),block*sunPower);
      #include <opaque_fragment>`).replace('#include <dithering_fragment>',`
      float haze=length(actualWorld-cameraPosition)/sight;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,cityFog,clamp(.4*haze+smoothstep(.29,1.,haze)*.8,0.,1.));`)
  }
  mat.customProgramCacheKey=()=>'city-light-1'
  return mat
}
