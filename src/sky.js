import * as T from 'three'
import {sunDirection} from './sunlight.js'

const rgb=s=>new T.Color().set(s).convertLinearToSRGB()
// Column of the photo that holds the sun, turned to match the shadow direction.
const SUN_COLUMN=.638

// Photo sky with the sampled Valley ridgeline in front of it. The ridge is built
// from elevation data in three distance bands, slightly raised for small screens.
export function skyline(scene,profiles,photo){
  const group=new T.Group()
  const sunColumn=Math.atan2(sunDirection.z,sunDirection.x)/(2*Math.PI)
  const uniforms={
    photo:{value:photo},turn:{value:SUN_COLUMN-sunColumn},
    haze:{value:new T.Color()},night:{value:0},wet:{value:0},sunDir:{value:sunDirection}
  }
  const mat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vDir;uniform sampler2D photo;uniform float turn,night,wet;uniform vec3 haze,sunDir;
    void main(){
      vec3 d=normalize(vDir);
      float up=asin(clamp(d.y,0.,1.))/1.5707963;
      vec2 st=vec2(fract(atan(d.z,d.x)/6.2831853+turn),.495*(1.-pow(up,.86)));
      vec3 c=textureLod(photo,st,0.).rgb;
      // The source is exposed for the clouds. Lift it to match the street.
      c=mix(c,vec3(dot(c,vec3(.25,.55,.2))),.08);
      c=1.-pow(1.-c,vec3(1.42));
      c=mix(c,vec3(.45,.65,.86),.18);
      float sun=max(0.,dot(d,sunDir));
      c+=vec3(1.,.86,.62)*(.30*pow(sun,24.)+.9*smoothstep(.9992,.9996,sun))*(1.-wet)*(1.-night);
      c=mix(c,vec3(.60,.65,.69)*(.8+.35*c.b),wet*.88);
      c=mix(c,vec3(.035,.055,.12)+c*vec3(.05,.07,.13),night);
      c=mix(haze,c,smoothstep(-.02,.23,d.y));
      gl_FragColor=vec4(c,1.);
    }`
  })
  const dome=new T.Mesh(new T.SphereGeometry(600,48,24),mat)
  dome.renderOrder=-5;dome.frustumCulled=false;group.add(dome)
  const mats=[]
  for(let j=2;j>=0;j--){
    const profile=profiles[j],positions=[],r=305+j*72
    const p=i=>{
      const a=i/profile.length*2*Math.PI,elevation=profile[i%profile.length]*.0001
      return [r*Math.sin(a),r*(elevation*1.34-.013),-r*Math.cos(a)]
    }
    for(let i=0;i<profile.length;i++){
      const a=p(i),b=p(i+1),ab=[a[0],-76,a[2]],bb=[b[0],-76,b[2]]
      positions.push(...a,...b,...bb,...bb,...ab,...a)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    // Haze thickens toward the valley floor, so the ridge has no visible foot.
    const ridge=new T.ShaderMaterial({side:T.DoubleSide,depthWrite:false,
      uniforms:{color:{value:new T.Color()},haze:uniforms.haze,rise:{value:r*.055}},
      vertexShader:'varying float h;void main(){h=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying float h;uniform vec3 color,haze;uniform float rise;void main(){gl_FragColor=vec4(mix(haze,color,.94*smoothstep(-.25*rise,rise,h)),1.);}'})
    const mesh=new T.Mesh(g,ridge);mesh.renderOrder=-4+(2-j);mesh.frustumCulled=false
    mats[j]=ridge;group.add(mesh)
  }
  scene.add(group)
  return {group,light(night,wet,haze){
    uniforms.haze.value.copy(haze);uniforms.night.value=night;uniforms.wet.value=wet
    for(let i=0;i<3;i++){
      mats[i].uniforms.color.value.copy(rgb(['#5c7672','#728a95','#93a7b3'][i])).lerp(haze,.16+i*.17+wet*.26)
        .lerp(rgb('#141d30'),night*.92)
    }
  }}
}
