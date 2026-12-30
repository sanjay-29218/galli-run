// Spray over falling and running water, a few soft sprites hung on the mesh of a place, so they
// stream with it. source: [x, z, height, strength 0 to 1, size in metres]
import * as T from 'three'
import {terrainUniforms,terrainVertex,rise} from '../terrain.js'
const vertex=`
attribute vec4 puff;
attribute vec2 corner;
uniform float time,sight;
varying vec2 at;
varying float veil;
varying float seed;
${terrainVertex}
void main(){
  seed=puff.z;
  float t=fract(seed*5.17+time*(.05+.05*fract(seed*3.3))),size=puff.y*(.55+1.1*t);
  vec3 p=drape(position);
  p.y+=puff.y*(.1+.95*t);
  p.xz+=puff.y*(.35+.4*t)*vec2(sin(seed*61.+time*.23),cos(seed*37.+time*.19));
  vec4 eye=viewMatrix*vec4(p,1.);
  float d=length(eye.xyz);
  veil=puff.x*.30*smoothstep(0.,.22,t)*(1.-t)*smoothstep(.8,4.5,d)*(1.-smoothstep(70.,130.,d));
  // Seen from a bridge straight above, a puff is a thin haze and not a ball.
  veil*=1.-.8*smoothstep(.45,.9,(cameraPosition.y-p.y)/d);
  float a=seed*6.283+time*.04;
  eye.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*corner*size;
  at=corner;
  gl_Position=veil<.004?vec4(2.,2.,2.,1.):projectionMatrix*eye;
}`
const fragment=`
uniform vec3 fogColor;
uniform float night;
varying vec2 at;
varying float veil;
varying float seed;
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec4 h=fract(sin(vec4(0.,1.,57.,58.)+dot(i,vec2(1.,57.))+seed*77.)*4373.5);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
void main(){
  float a=(1.-smoothstep(.05,1.,length(at)))*(.4+.8*grain(at*2.1+seed*9.))*veil;
  if(a<.004)discard;
  gl_FragColor=vec4(mix(fogColor,vec3(dot(fogColor,vec3(.33))),.5)*mix(1.08,.8,night),a);
}`
let mat=null
function build(sources){
  const each=5,n=sources.length*each,pos=new Float32Array(n*12),puff=new Float32Array(n*16),corner=new Float32Array(n*8),index=new Uint16Array(n*6),c=new T.Vector3()
  let k=0
  for(const [x,z,y,power,size] of sources)for(let i=0;i<each;i++,k++){
    const seed=Math.abs(Math.sin(x*3.1+z*7.7+i*1.9))
    for(let j=0;j<4;j++){
      pos.set([x,y,z],(k*4+j)*3);puff.set([power,size,seed,0],(k*4+j)*4)
      corner.set([j===0||j===3?-1:1,j<2?-1:1],(k*4+j)*2)
    }
    index.set([0,1,2,0,2,3].map(v=>v+k*4),k*6)
    c.x+=x/n;c.y+=(y+rise(x,z))/n;c.z+=z/n
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('puff',new T.BufferAttribute(puff,4))
  g.setAttribute('corner',new T.BufferAttribute(corner,2));g.setIndex(new T.BufferAttribute(index,1))
  let r=0
  for(const [x,z,y,,size] of sources)r=Math.max(r,c.distanceTo(new T.Vector3(x,y+rise(x,z),z))+size*2)
  g.boundingSphere=new T.Sphere(c,r)
  return g
}
const kept=new Map()
// Lets `make(material)` hang a mesh of its own on the finished one.
export function hang(b,make){
  const finishing=b.finishing
  if(!finishing)return
  b.finishing=function*(mat){
    const mesh=yield* finishing.call(this,mat)
    if(mesh&&mat?.uniforms?.time){
      const m=make(mat.uniforms)
      m.matrixAutoUpdate=false
      m.intersectsFrustum=f=>!mesh.parent?.overrideMaterial&&f.intersectsSphere(m.geometry.boundingSphere)
      mesh.add(m)
    }
    return mesh
  }
}
export function mist(b,key,sources){
  if(!sources.length)return
  hang(b,u=>{
    if(!kept.has(key))kept.set(key,build(sources))
    mat??=new T.ShaderMaterial({uniforms:{...terrainUniforms,time:u.time,sight:u.sight,night:u.night,fogColor:u.fogColor},
      vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
    const m=new T.Mesh(kept.get(key),mat)
    m.renderOrder=3
    return m
  })
}
