import {terrainVertex,terrainUniforms} from './terrain.js'
import * as T from 'three'

// Hand-drawn enamel waymarks. Bake once into a tiny atlas. No font, web
// requests, text sprites or separate materials for individual starts.
const icons={
  story:'M-23 17 V-17 L0 -22 L23 -17 V17 L0 12 Z M0 -22 V12',
  momo:'M-25 5 Q-22 -12 -6 -16 L0 -22 L6 -16 Q22 -12 25 5 Q0 22 -25 5 M-13 6 Q-14 -5 -4 -16 M0 9 V-15 M13 6 Q14 -5 4 -16 M-25 17 Q0 28 25 17',
  ring:'M-19 22 V-23 M-18 -21 Q-6 -27 4 -20 Q14 -14 23 -21 V5 Q14 12 4 6 Q-6 -1 -18 5 M-6 -22 V0 M9 -16 V6 M-18 -8 Q-6 -14 4 -7 Q14 -1 23 -8',
  gully:'M-4 10 A11 11 0 1 0 -26 10 A11 11 0 1 0 -4 10 M26 10 A11 11 0 1 0 4 10 A11 11 0 1 0 26 10 M-15 10 L-7 -9 H10 L0 10 H-15 M0 10 L-10 -16 H-16 M15 10 L8 -18 H16',
  walk:'M-24 16 H24 M-16 15 V4 H16 V15 M-23 2 Q-8 -1 0 -12 Q8 -1 23 2 Z M-14 -11 Q-6 -12 0 -21 Q6 -12 14 -11 Z M0 9 V15',
  wonders:'M0 -25 L7 -8 L25 0 L7 8 L0 25 L-7 8 L-25 0 L-7 -8 Z M0 -7 L5 0 L0 7 L-5 0 Z',
  flight:'M0 -26 Q5 -25 5 -7 L24 6 V11 L5 5 L4 16 L11 21 V24 L0 21 L-11 24 V21 L-4 16 L-5 5 L-24 11 V6 L-5 -7 Q-5 -25 0 -26',
  photo:'M-25 -11 H-12 L-8 -18 H8 L12 -11 H25 V18 H-25 Z M10 3 A10 10 0 1 0 -10 3 A10 10 0 1 0 10 3',
  taxi:'M-23 14 V-3 L-16 -14 H16 L23 -3 V14 Z M-22 -3 H22 M-16 5 H-11 M11 5 H16 M-17 16 V21 M17 16 V21 M-5 -20 H5',
  flags:'M-26 -16 Q0 0 26 -16 M-21 -13 V8 L-11 13 V-9 M-5 -7 V15 H5 V-7 M11 -9 V13 L21 8 V-13'
}
const kinds=Object.keys(icons)
function enamel(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')
  kinds.forEach((k,i)=>{
    c.save();c.translate((i%4)*128+64,(i>>2)*128+58)
    c.lineJoin=c.lineCap='round'
    c.fillStyle='#241714';c.strokeStyle='#2a1810';c.lineWidth=8
    const p=new Path2D('M-43 0 A43 43 0 1 1 43 0 Q43 32 0 61 Q-43 32 -43 0 Z')
    c.stroke(p);c.fill(p);c.lineWidth=4;c.strokeStyle='#ffb637';c.stroke(p)
    c.strokeStyle='#fff1c8';c.lineWidth=4.5;c.stroke(new Path2D(icons[k]))
    c.restore()
  })
  const t=new T.CanvasTexture(canvas)
  t.flipY=false;t.colorSpace=T.SRGBColorSpace
  return t
}

const vertexShader=`
${terrainVertex}
attribute vec3 style;
varying vec2 st;
varying vec3 code;
varying float haze;
uniform float sight;
void main(){
  st=uv;code=style;
  vec4 p=viewMatrix*vec4(drape(position),1.);
  float f=length(p.xyz)/sight;
  haze=clamp(.4*f+smoothstep(.29,1.,f)*.8,0.,1.);
  gl_Position=projectionMatrix*p;
}`
const fragmentShader=`
uniform sampler2D enamel;
uniform vec3 fogColor;
uniform float night,clock;
varying vec2 st;
varying vec3 code;
varying float haze;
void main(){
  vec2 q=2.*st-1.;
  float mode=code.x,a=code.y,k=code.z;
  vec3 marigold=vec3(1.45,.47,.035),c=marigold;
  if(mode<.5){
    vec4 badge=texture2D(enamel,(vec2(mod(k,4.),floor(k/4.))+vec2(st.x,1.-st.y))*.25);
    c=badge.rgb;a*=badge.a;
  }else if(mode<1.5){
    // A pool of warm light and a narrow painted edge.
    float r=length(q);
    a*=.29*(1.-smoothstep(.0,.89,r))+.8*(1.-smoothstep(.018,.054,abs(r-.81)));
  }else if(mode<2.5){
    float w=1.-smoothstep(.0,1.,abs(q.x));
    a*=w*w*smoothstep(0.,.055,st.y)*pow(1.-st.y,2.)*(.46+.055*sin(clock*2.));
  }else if(mode<3.5){
    // A string of densely pleated orange, saffron and cream flowers.
    float r=length(q),theta=atan(q.y,q.x)/6.2831853+.5;
    float aa=min(.09,fwidth(r)),x=theta*k;
    vec2 petal=vec2((fract(x)-.5)*5.55/k,r-.88);
    float fold=sin(atan(petal.y,petal.x)*9.+clock*.2);
    float d=length(petal)-.044-.004*fold;
    float body=1.-smoothstep(-aa,aa+.001,d);
    float cord=1.-smoothstep(.019,.034+aa,abs(r-.88));
    c=mix(vec3(.46,.074,.005),marigold,step(.5,fract(floor(x)/6.)));
    if(mod(floor(x),12.)<1.)c=vec3(1.5,1.24,.69);
    c*=.93+.14*fold+clamp(petal.y*6.,-.24,.24);
    c=mix(marigold,c,max(body,cord));
    a*=min(1.,max(body,cord)+.22*(1.-smoothstep(.04,.114,abs(r-.88))));
  }else{
    c=k<.5?vec3(.055,.18,.76):k<1.5?vec3(1.,.91,.73):k<2.5?vec3(.83,.055,.018):
      k<3.5?vec3(.01,.48,.18):k<4.5?vec3(1.,.56,.013):vec3(.88,.68,.34);
    c*=.84+.16*sin(13.*st.x+clock*4.+k*2.)+.15*st.y;
    if(k<4.5){
      float edge=min(st.x,1.-st.x);
      c*=.78+.22*smoothstep(.02,.07,edge);
      c+=.18*step(.12,edge)*step(.1,st.y)*step(st.y,.88)*step(.73,fract(st.y*10.));
    }
  }
  if(a<.005)discard;
  gl_FragColor=vec4(mix(c*(1.-.26*night),fogColor,haze),a*(1.-haze*haze));
}`

export function createMissionView(scene,{uniforms,small}){
  // One translucent, depth-tested batch for the entire view. Even if every
  // marker is in range there is space for all the strings and all starts.
  const count=920,g=new T.BufferGeometry(),indices=[]
  const pos=new T.BufferAttribute(new Float32Array(count*12),3).setUsage(T.DynamicDrawUsage)
  const style=new T.BufferAttribute(new Float32Array(count*12),3).setUsage(T.DynamicDrawUsage)
  const uv=new T.BufferAttribute(new Float32Array(count*8),2)
  for(let i=0;i<count;i++){
    const a=i*4
    indices.push(a,a+1,a+2,a,a+2,a+3)
    uv.array.set([0,0,1,0,1,1,0,1],i*8)
  }
  g.setIndex(indices);g.setAttribute('position',pos);g.setAttribute('style',style);g.setAttribute('uv',uv)
  const clock={value:0},atlas=enamel()
  const mat=new T.ShaderMaterial({uniforms:{...terrainUniforms,enamel:{value:atlas},clock,fogColor:uniforms.fogColor,sight:uniforms.sight,night:uniforms.night},
    vertexShader,fragmentShader,side:T.DoubleSide,transparent:true,depthWrite:false})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(g,mat)
  mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.renderOrder=4;mesh.visible=false;scene.add(mesh)
  const posRange={start:0,count:0},styleRange={start:0,count:0}
  let n=0,rx=1,rz=0
  function quad(type,alpha,k,ax,ay,az,bx,by,bz,cx,cy,cz,dx,dy,dz){
    pos.setXYZ(n,ax,ay,az);pos.setXYZ(n+1,bx,by,bz);pos.setXYZ(n+2,cx,cy,cz);pos.setXYZ(n+3,dx,dy,dz)
    for(let j=0;j<4;j++)style.setXYZ(n++,type,alpha,k)
  }
  function face(type,alpha,k,x,y,z,r,h,u=rx,v=rz){
    const a=x-u*r,b=z-v*r,c=x+u*r,d=z+v*r
    quad(type,alpha,k,a,y,b,c,y,d,c,y+h,d,a,y+h,b)
  }
  function glow(x,y,z,r,alpha){
    quad(1,alpha,0,x-r,y,z-r,x+r,y,z-r,x+r,y,z+r,x-r,y,z+r)
    face(2,alpha,0,x,y,z,r*1.45,4*r)
  }
  function flags(x,y,z,alpha){
    const time=clock.value*4+x*.7
    for(let j=0;j<5;j++){
      const t=(j-2)*.265,u=t-.12,v=t+.12,a=y+.26*u*u,b=y+.26*v*v
      const l=.09*Math.sin(time+j*1.2),r=.09*Math.sin(time+(j+1)*1.2)
      const x0=x+rx*u,z0=z+rz*u,x1=x+rx*v,z1=z+rz*v
      quad(4,alpha,5,x0-.015*rx,a,z0-.015*rz,x1+.015*rx,b,z1+.015*rz,x1+.015*rx,b+.02,z1+.015*rz,x0-.015*rx,a+.02,z0-.015*rz)
      quad(4,alpha,j,x0+.033+rz*l,a-.36+l*.28,z0-rx*l,x1+.033+rz*r,b-.36+r*.28,z1-rx*r,x1,b,z1,x0,a,z0)
    }
  }
  function update(state,list,camera,dt,groundAt){
    n=0;clock.value+=dt
    const eye=camera.position,m=camera.matrixWorld.elements
    const norm=Math.hypot(m[0],m[2])||1
    rx=m[0]/norm;rz=m[2]/norm
    const reach=small?64:110
    for(const start of list){
      if(start.tokens)for(const token of start.tokens){
        if(token.done)continue
        const [x,z]=token.at,d=Math.hypot(x-eye.x,z-eye.z)
        if(d<reach*.6)flags(x,groundAt(x,z)+1.58+.045*Math.sin(clock.value*2+x),z,Math.min(1,4-d/(reach*.15)))
      }
      if(state||!start.unlocked||start.tokens&&start.done)continue
      const [x,z]=start.at,d=Math.hypot(x-eye.x,z-eye.z)
      if(d>reach)continue
      const a=Math.min(1,(reach-d)*.08)*(start.done?.62:1),r=Math.min(.59,.26+d*.035)+d*.009,y=groundAt(x,z)+.05
      glow(x,y,z,.97,a*.63)
      face(0,a,kinds.indexOf(start.intro===3?'taxi':start.intro?'gully':start.kind),x,y+1.96+.08*Math.sin(clock.value*2+z),z,r,r*2)
    }
    if(state&&!state.fight){
      for(let i=1;i>=0;i--){
        const p=i?state.next:state
        if(!p)continue
        const [x,z,alt]=i?p.at:p.target
        if(Math.hypot(x-eye.x,z-eye.z)>uniforms.sight.value)continue
        const y=alt??groundAt(x,z)+.066,air=alt>0,a=i?.36:1
        if(p.gate){
          const r=air?p.radius*1.1:state.kind==='ring'?4.8:2.48
          face(3,a,air?108:84,x,air?y-r:y-r*.88,z,r,2*r,Math.cos(p.heading),Math.sin(p.heading))
        }else if(air){
          face(3,.94,96,x,y-19,z,19,38)
        }else glow(x,y,z,Math.min(12,p.radius*.66),1)
      }
    }
    mesh.visible=!!n;g.setDrawRange(0,n/4*6)
    if(n){
      posRange.count=styleRange.count=n*3
      pos.updateRanges[0]=posRange;pos.updateRanges.length=1
      style.updateRanges[0]=styleRange;style.updateRanges.length=1
      pos.needsUpdate=style.needsUpdate=true
    }
  }
  return {update,dispose(){mesh.removeFromParent();g.dispose();mat.dispose();atlas.dispose()}}
}
