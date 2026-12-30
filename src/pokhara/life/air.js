// What hangs in the air and lies on the ground: morning mist over Phewa, fireflies under the trees,
// steam, lamplight and the soft dark under everyone's feet. Four small instanced draws.
import * as T from 'three'
import {terrainUniforms,terrainVertex} from '../../terrain.js'
const plane=()=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);return g}
const mesh=(g,m,name)=>{const o=new T.Mesh(g,m);o.name=name;o.frustumCulled=false;o.matrixAutoUpdate=false;o.visible=false;return o}
// Banks of mist: wide flat puffs [x, z, size, seed] that drift, thin out near the eye and rise as they go.
export function mist(group,uniforms,banks){
  const g=plane();g.setAttribute('bank',new T.InstancedBufferAttribute(new Float32Array(banks.flat()),4));g.instanceCount=banks.length
  const own={lie:{value:0},lift:{value:0}}
  const m=mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{...terrainUniforms,time:uniforms.time,fogColor:uniforms.fogColor,night:uniforms.night,solarDir:uniforms.solarDir,direct:uniforms.direct,...own},
    vertexShader:`attribute vec4 bank;uniform float time,lie,lift;varying vec2 at;varying float veil,seed;
    void main(){
      seed=bank.w;at=position.xy;
      float t=time*.011+seed*9.;
      vec3 c=vec3(bank.x+34.*sin(t*.7+seed*40.),0.,bank.y+26.*cos(t+seed*23.));
      float flatness=.085+.04*fract(seed*7.),size=bank.z*(1.+.12*sin(t*2.));
      c.y=.6+size*flatness*.8+lift*(.4+.9*fract(seed*3.7));
      vec4 eye=viewMatrix*vec4(c,1.);
      float d=length(eye.xyz);
      // Lies level however the camera looks: wide along the view's right, low along the real up.
      vec3 right=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])+1e-5);
      vec3 p=c+right*position.x*size+vec3(0.,1.,0.)*position.y*size*flatness;
      veil=lie*(.16+.2*fract(seed*5.3))*smoothstep(size*.35,size*1.25,d)*(1.-smoothstep(1500.,2600.,d))*(1.-smoothstep(.35,.8,abs(cameraPosition.y-c.y)/d));
      gl_Position=veil<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`uniform vec3 fogColor,solarDir,direct;uniform float night,time;varying vec2 at;varying float veil,seed;
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(0.,1.,57.,58.)+dot(i,vec2(1.,57.))+seed*77.)*4373.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
    void main(){
      vec2 q=at*vec2(3.4,1.5)+vec2(time*.013,seed*8.);
      float a=smoothstep(1.,.1,length(at*vec2(1.,1.05)))*smoothstep(.16,.86,n(q)*.62+n(q*2.3)*.38)*veil;
      if(a<.004)discard;
      vec3 warm=direct*.16*smoothstep(-.05,.3,solarDir.y);
      gl_FragColor=vec4(mix(fogColor,vec3(dot(fogColor,vec3(.33))),.35)*mix(1.1,.75,night)+warm*(.4+.6*at.y),a);
    }`}),'pokhara-mist')
  m.renderOrder=4;group.add(m)
  return {mesh:m,set(lie,lift){m.visible=lie>.01;own.lie.value=lie;own.lift.value=lift}}
}
// Fireflies keep to a slow walk of their own round the place they were given and blink out of step.
export function sparks(group,uniforms,n){
  const g=plane(),data=new T.InstancedBufferAttribute(new Float32Array(n*4),4);g.setAttribute('fly',data);g.instanceCount=0
  const glow={value:0}
  const m=mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...terrainUniforms,time:uniforms.time,glow},
    vertexShader:`attribute vec4 fly;uniform float time,glow;varying vec2 at;varying float lit;${terrainVertex}
    void main(){
      float s=fly.w,t=time*(.24+.16*fract(s*3.1));at=position.xy;
      vec3 p=drape(fly.xyz+vec3(1.3*sin(t+s*50.),.45*sin(t*1.7+s*31.),1.3*cos(t*.8+s*17.)));
      float blink=fract(time*(.21+.13*fract(s*7.7))+s*13.);
      lit=glow*smoothstep(0.,.09,blink)*(1.-smoothstep(.13,.42,blink));
      vec4 eye=viewMatrix*vec4(p,1.);float d=length(eye.xyz);
      lit*=1.-smoothstep(34.,52.,d);
      eye.xy+=position.xy*max(.034,d*.0021);
      gl_Position=lit<.01?vec4(2.,2.,2.,1.):projectionMatrix*eye;
    }`,
    fragmentShader:'varying vec2 at;varying float lit;void main(){float r=length(at),a=lit*(.35*smoothstep(1.,0.,r)+2.2*smoothstep(.38,.0,r));if(a<.01)discard;gl_FragColor=vec4(vec3(.74,1.,.22)*a,1.);}'}),'pokhara-fireflies')
  m.renderOrder=5;group.add(m)
  return {mesh:m,places(list){const k=Math.min(n,list.length);for(let i=0;i<k;i++)data.setXYZW(i,...list[i]);data.needsUpdate=true;g.instanceCount=k},set(v){glow.value=v;m.visible=v>.02&&g.instanceCount>0}}
}
// Contact shade: [x, height over the city's datum, z, radius], drawn on the ground under feet and stalls.
export function shade(group,n){
  const g=plane(),data=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);g.setAttribute('spot',data);g.instanceCount=0
  const m=mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,
    vertexShader:'attribute vec4 spot;varying vec2 at;void main(){at=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(spot.x+position.x*spot.w,spot.y+.025,spot.z-position.y*spot.w,1.);}',
    fragmentShader:'varying vec2 at;void main(){float a=.42*pow(max(0.,1.-length(at)),1.4);if(a<.01)discard;gl_FragColor=vec4(.02,.022,.03,a);}'}),'pokhara-shade')
  m.renderOrder=1;group.add(m)
  let k=0
  return {begin(){k=0},put(x,y,z,r){if(k<n)data.setXYZW(k++,x,y,z,r)},end(){g.instanceCount=k;m.visible=k>0;if(k)data.needsUpdate=true}}
}

// A little steam backlit by the hatches and a diffuse glow round the tall
// lamps. Both use the actual emitter positions. One transparent draw at dusk.
export function cafeAir(group,uniforms,places,small){
  const points=[],count=small?6:12,sources=places.flatMap(p=>p.kitchens??[])
  const lights=places.flatMap(p=>p.pathLights??[]).filter(s=>s.street)
  if(!sources.length||!lights.length)return ()=>{}
  for(const [x,z,y] of sources)for(let i=0;i<count;i++)points.push(x,y,z,(i+.5)/count)
  if(!small)for(const {x,y,z} of lights)points.push(x,y,z,-1)
  const g=plane(),busy={value:0}
  g.setAttribute('source',new T.InstancedBufferAttribute(new Float32Array(points),4))
  g.instanceCount=points.length/4
  const m=mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{...terrainUniforms,time:uniforms.time,night:uniforms.night,busy},
    vertexShader:`attribute vec4 source;uniform float busy,night,time;varying vec2 at;varying vec4 light;
    ${terrainVertex}
    void main(){
      vec3 p=drape(source.xyz);
      float d=length(cameraPosition-p),s=source.w;
      at=position.xy;
      vec2 size;
      if(s<0.){
        size=vec2(2.9,2.55);
        light=vec4(.91,.91,.78,.19*night);
        p+=normalize(cameraPosition-p)*.39;
      }else{
        float t=fract(s+time*.24+p.z*.37);
        float bend=sin(time*1.7+p.z+t*7.);
        p.xz+=t*vec2(-1.04+.31*bend,.23*cos(time*1.2+5.*t)+.17*sin(s*51.));
        p.y+=t*2.68;
        size=vec2(.14,.27)+t*vec2(.78,.83);
        light=vec4(.93,.86,.79,.19*busy*smoothstep(.0,.12,t)*(1.-t));
      }
      light.a*=smoothstep(.65,2.1,d)*(1.-smoothstep(38.,55.,d));
      vec4 eye=viewMatrix*vec4(p,1.);
      eye.xy+=at*size;
      gl_Position=light.a<.002?vec4(2.,2.,2.,1.):projectionMatrix*eye;
    }`,
    fragmentShader:`varying vec2 at;varying vec4 light;
    void main(){
      float r=dot(at,at),fade=max(0.,1.-r);
      gl_FragColor=vec4(light.rgb,light.a*fade*fade/(1.+3.*r));
    }`}), 'pokhara-supper')
  m.renderOrder=4;group.add(m)
  return (eye,diners)=>{
    busy.value=diners
    m.visible=eye.x>-1360&&eye.x< -1190&&eye.z>-262&&eye.z<255&&(diners>.01&&eye.z<50||!small&&uniforms.night.value>.01)
  }
}
