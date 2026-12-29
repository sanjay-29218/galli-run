import * as T from 'three'
import {terrainUniforms,terrainVertex,rise} from '../terrain.js'

// Smoke, flames and incense for the river and the stupa. One small transparent
// draw per place, hung on that place's own mesh, so it streams with it.
// source: [x, z, height, kind, size]; kind 0 pyre smoke, 1 fire, 2 incense, 3 lamp flame.
const amount=[26,16,9,1]
const vertex=`
attribute vec4 puff;
attribute vec2 corner;
uniform float time,sight,night;
varying vec2 uv2;
varying vec4 tint;
varying float kind;
varying float seed;
${terrainVertex}
void main(){
  kind=puff.x;seed=puff.z;
  float big=puff.y,speed=kind<.5?.075:kind<1.5?.82:kind<2.5?.16:1.,t=fract(seed*7.31+time*speed);
  vec3 p=drape(position);
  float w,h,a;
  vec2 sway=vec2(sin(time*.31+t*4.+seed*3.),cos(time*.23+t*3.1+seed*5.));
  if(kind<.5){
    p.y+=t*13.*big;p.xz+=(sway*(.25+1.7*t)+vec2(1.9,-1.1)*t*t*2.6)*big;
    w=h=(.42+3.5*t)*big;
    a=.4*smoothstep(0.,.12,t)*pow(1.-t,1.35);
    tint=vec4(mix(vec3(.30,.285,.27),vec3(.58,.60,.63),t)*mix(1.,.12,night),a);
    tint.rgb+=night*vec3(.5,.17,.04)*exp(-t*9.);
  }else if(kind<1.5){
    float s=fract(seed*13.7)-.5;
    p.xz+=vec2(s,fract(seed*5.3)-.5)*big*.8*(1.-.65*t);
    p.y+=(.1+t*1.02)*big;
    w=.34*big*(1.-.72*t);h=.62*big*(1.-.35*t);
    tint=vec4(mix(vec3(2.6,1.25,.26),vec3(1.7,.23,.03),t)*mix(.62,1.,night),.72*smoothstep(0.,.14,t)*(1.-t*t));
  }else if(kind<2.5){
    p.y+=t*1.75*big;p.xz+=sway*.17*t*big;
    w=(.035+.19*t)*big;h=(.14+.22*t)*big;
    tint=vec4(vec3(.68,.70,.74)*mix(1.,.16,night),.21*smoothstep(0.,.1,t)*(1.-t));
  }else{
    w=.021*big;h=.062*big*(1.+.17*sin(time*11.+seed*90.)+.1*sin(time*17.3+seed*40.));
    p.x+=.005*sin(time*5.+seed*31.);p.y+=h;
    tint=vec4(vec3(2.7,1.45,.38)*mix(.55,1.,night),.94);
  }
  vec4 eye=viewMatrix*vec4(p,1.);
  float d=length(eye.xyz),reach=kind<1.5?210.:kind<2.5?38.:46.;
  tint.a*=1.-smoothstep(reach*.6,reach,d);
  tint.a*=1.-smoothstep(sight*.5,sight*.9,d);
  // Never fill the whole screen when the player walks through it.
  tint.a*=smoothstep(.5,kind<.5?5.:1.1,d+(kind>2.5?1.:0.));
  float turn=kind<.5?seed*6.28+time*.05:0.;
  vec2 c=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*corner;
  eye.xy+=c*vec2(w,h);
  uv2=corner;
  gl_Position=tint.a<.004?vec4(2.,2.,2.,1.):projectionMatrix*eye;
}`
const fragment=`
varying vec2 uv2;
varying vec4 tint;
varying float kind;
varying float seed;
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec4 h=fract(sin(vec4(0.,1.,57.,58.)+dot(i,vec2(1.,57.))+seed*77.)*4373.5);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
void main(){
  float r=length(uv2),a;
  if(kind>.5&&kind<1.5||kind>2.5){
    // A teardrop: broad low down, drawn to a point.
    float y=uv2.y*.5+.5,half_=.86*sqrt(max(0.,y))*(1.-y)*2.1+.02;
    a=(1.-smoothstep(half_*.25,half_,abs(uv2.x)))*smoothstep(0.,.1,y)*(1.-smoothstep(.72,1.,y));
  }else a=(1.-smoothstep(.12,1.,r))*(.45+.75*grain(uv2*1.9+seed*9.));
  a*=tint.a;
  if(a<.003)discard;
  gl_FragColor=vec4(tint.rgb,a);
}`
const mats=new WeakMap()
function material(u){
  if(mats.has(u.time))return mats.get(u.time)
  const m=new T.ShaderMaterial({uniforms:{...terrainUniforms,time:u.time,sight:u.sight,night:u.night},
    vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,side:T.DoubleSide})
  m.forceSinglePass=true
  mats.set(u.time,m)
  return m
}
function build(sources){
  const n=sources.reduce((s,p)=>s+amount[p[3]],0)
  const pos=new Float32Array(n*12),puff=new Float32Array(n*16),corner=new Float32Array(n*8),index=new Uint16Array(n*6)
  let k=0
  const centre=[0,0,0]
  for(const [x,z,y,kind,size] of sources){
    centre[0]+=x/sources.length;centre[1]+=(y+rise(x,z))/sources.length;centre[2]+=z/sources.length
    for(let i=0;i<amount[kind];i++,k++){
      const seed=(i/amount[kind]+Math.abs(Math.sin(x*3.1+z*7.7)))/7.31+(kind===3?Math.abs(Math.sin(x*91+z*57)):0)
      for(let j=0;j<4;j++){
        pos.set([x,y,z],(k*4+j)*3);puff.set([kind,size,seed,0],(k*4+j)*4)
        corner.set([j===0||j===3?-1:1,j<2?-1:1],(k*4+j)*2)
      }
      index.set([k*4,k*4+1,k*4+2,k*4,k*4+2,k*4+3],k*6)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('puff',new T.BufferAttribute(puff,4))
  g.setAttribute('corner',new T.BufferAttribute(corner,2));g.setIndex(new T.BufferAttribute(index,1))
  let r=0
  for(const [x,z,y] of sources)r=Math.max(r,Math.hypot(x-centre[0],z-centre[2],y+rise(x,z)-centre[1]))
  g.boundingSphere=new T.Sphere(new T.Vector3(...centre),r+18)
  return g
}
const kept=new Map()
// Call once per draw, before the batch is finished. `key` keeps one geometry per place.
export function wisps(batch,key,sources){
  if(!sources.length||!batch.finish)return
  const finish=batch.finish
  batch.finish=function(mat){
    const mesh=finish.call(this,mat),u=mat?.uniforms
    if(!mesh||!u?.time)return mesh
    if(!kept.has(key))kept.set(key,build(sources))
    const smoke=new T.Mesh(kept.get(key),material(u))
    smoke.matrixAutoUpdate=false;smoke.renderOrder=3
    smoke.intersectsFrustum=f=>!mesh.parent?.overrideMaterial&&f.intersectsSphere(smoke.geometry.boundingSphere)
    mesh.add(smoke)
    return mesh
  }
}
