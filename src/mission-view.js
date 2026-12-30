import {terrainVertex,terrainUniforms} from './terrain.js'
import * as T from 'three'
import {drawSymbol} from './symbols.js'

// The start of a job is its own flat symbol from the maps (symbols.js), printed once into a small
// atlas. No font, web requests, text sprites or separate materials for individual starts.
const icons={roof:'bus',story:'story',momo:'momo',ring:'race',gully:'bicycle',walk:'walk',wonders:'wonders',flight:'flight',photo:'photo',taxi:'fare',flags:'flags'/*two*/,travel:'bus'/*one*/}
const kinds=Object.keys(icons)
function signs(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')
  kinds.forEach((k,i)=>drawSymbol(c,icons[k],(i%4)*128+64,(i>>2)*128+64,96,'#f7b71d',7))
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
    // A thin painted ring and nothing inside it: the paving keeps its own colour.
    float r=length(q),aa=fwidth(r);
    a*=1.-smoothstep(k,k+aa*1.5,abs(r-.9));
  }else if(mode<2.5){
    // A narrow thread of light, only there to be found from far away.
    float w=1.-smoothstep(.0,1.,abs(q.x));
    a*=w*w*smoothstep(0.,.04,st.y)*(1.-st.y)*(1.-st.y);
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
  const clock={value:0},atlas=signs()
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
  // `d` is how far the eye is. The beam has faded out by the time people stand around it,
  // so it never colours a face, a coat or a shop front.
  function mark(x,y,z,r,alpha,d,high=9){
    const near=Math.min(1,Math.max(0,(d-9)/22)),line=Math.min(.12,.022+d*.0011)/r
    quad(1,alpha*(.62+.38*near),line,x-r,y,z-r,x+r,y,z-r,x+r,y,z+r,x-r,y,z+r)
    if(near>.01)face(2,alpha*near*.62,0,x,y,z,Math.min(1.5,.22+d*.006),high)
  }
  function flags(x,y,z,alpha){
    // Fixed bamboo uprights. Only the cloth moves with the wind.
    const ux=Math.cos(x+z),uz=Math.sin(x+z)
    for(const side of [-.66,.66]){
      const px=x+ux*side,pz=z+uz*side
      face(4,alpha,5,px,y-1.68,pz,.021,1.87)
      face(4,alpha,2,px,y+.13,pz,.031,.04)
    }
    const time=clock.value*4+x*.7
    for(let j=0;j<5;j++){
      const t=(j-2)*.265,u=t-.12,v=t+.12,a=y+.26*u*u,b=y+.26*v*v
      const l=.09*Math.sin(time+j*1.2),r=.09*Math.sin(time+(j+1)*1.2)
      const x0=x+ux*u,z0=z+uz*u,x1=x+ux*v,z1=z+uz*v
      quad(4,alpha,5,x0-.015*ux,a,z0-.015*uz,x1+.015*ux,b,z1+.015*uz,x1+.015*ux,b+.02,z1+.015*uz,x0-.015*ux,a+.02,z0-.015*uz)
      quad(4,alpha,j,x0+uz*l,a-.36+l*.28,z0-ux*l,x1+uz*r,b-.36+r*.28,z1-ux*r,x1,b,z1,x0,a,z0)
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
        const range=state?.kind==='flags'?reach*.6:13
        if(d<range)flags(x,groundAt(x,z)+1.58,z,Math.min(1,(range-d)*.33))
      }
      if(state||!start.unlocked||start.tokens&&start.done)continue
      const [x,z]=start.at,d=Math.hypot(x-eye.x,z-eye.z)
      if(d>reach)continue
      const a=Math.min(1,(reach-d)*.08)*(start.done?.62:1),r=.24+d*.019,y=groundAt(x,z)+.05
      mark(x,y,z,.8,a,d)
      // Close up the symbol is gone; the button on the screen says the rest.
      face(0,a*Math.min(1,Math.max(0,d-5)*.25),kinds.indexOf(start.intro===3?'taxi':start.intro?'gully':start.kind),x,y+2.15+.05*Math.sin(clock.value*2+z),z,r,r*2)
    }
    if(state?.id==='steam'&&state.step===state.total){
      const [x,z]=state.target
      if(Math.hypot(x-eye.x,z-eye.z)<30)face(0,1,kinds.indexOf('momo'),x,groundAt(x,z)+2,z,.8,1.6)
    }
    if(state&&!state.fight&&!state.hidden){
      if(state.roof){
        const [x,z]=state.roof,r=Math.min(1.45,.23+Math.hypot(x-eye.x,z-eye.z)*.026)
        face(0,1,0,x,groundAt(x,z)+2.45,z,r,r*2)
      }
      for(let i=1;i>=0;i--){
        const p=i?state.next:state
        if(!p)continue
        const [x,z,alt]=i?p.at:p.target
        if(Math.hypot(x-eye.x,z-eye.z)>uniforms.sight.value)continue
        const y=alt??groundAt(x,z)+.066,air=alt>0,a=i?.36:1
        if(p.gate){
          const r=air?p.radius*1.1:state.kind==='ring'/*city*/||p.wet||state.wet&&p===state/*end*/?4.8:2.48
          face(3,a,air?108:84,x,air?y-r:y-r*.88,z,r,2*r,Math.cos(p.heading),Math.sin(p.heading))
        }else if(air){
          face(3,.94,96,x,y-19,z,19,38)
        }else mark(x,y,z,Math.min(12,p.radius*.66),a,Math.hypot(x-eye.x,z-eye.z),14)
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
