import * as T from 'three'
import {rise} from './terrain.js'

const vertexShader=`
attribute vec4 mark;
varying vec4 v;
varying vec3 eye;
void main(){
  v=mark;
  eye=cameraPosition-position;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`
const fragmentShader=`
uniform float clock,night,wet;
varying vec4 v;
varying vec3 eye;
float hash(vec2 p){
  vec3 a=fract(p.xyx*.1031);
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
void main(){
  float age=clock-v.z;
  if(age<0.||age>125.)discard;
  float progress=v.w<0.?1.:.12+.88*(1.-exp(-age*.48));
  vec2 p=v.xy;
  float r=length(p),k=abs(v.w);
  float ripple=noise(p*3.8+k)*.30+noise(p*14.-k)*.09+noise(p*43.+k)*.048;
  float edge=r-progress*(.53+ripple);
  float alpha=1.-smoothstep(-.024,.012,edge);
  if(alpha<.015)discard;
  float spec=pow(1.-max(0.,normalize(eye).y),4.);
  float sheen=(.009+.063*spec+.012*wet)*smoothstep(.34,.96,noise(p*9.+k)+ripple*.35);
  vec3 red=mix(vec3(.049,.0007,.001),vec3(.15,.003,.004),smoothstep(-.25,.0,edge)+ripple*.45);
  vec3 c=(red+vec3(.7,.79,.94)*sheen)*mix(1.,.26,night);
  gl_FragColor=vec4(c,alpha*(.88-.12*ripple)*(1.-smoothstep(96.,125.,age))*(1.-smoothstep(38.,62.,length(eye))));
}`

// One fixed batch for both the slow pool and the smaller satellite drops.
// Split around risers rather than stretching a stain between two treads.
export function bloodEffects(scene,index,surface,{wet,night}){
  const enabled=document.getElementById('blood'),clock={value:0},rand=Math.random
  const marks=[],geometry=new T.BufferGeometry()
  let vertices=0,indices=0,pools=0,drops=0
  for(let i=0;i<112;i++){
    const n=i<12?22:1
    marks.push({n,start:vertices,offset:indices,end:0})
    vertices+=(n+1)**2;indices+=6*n*n
  }
  const position=new T.BufferAttribute(new Float32Array(3*vertices),3)
  const mark=new T.BufferAttribute(new Float32Array(4*vertices),4)
  const order=new T.BufferAttribute(new Uint16Array(indices),1)
  geometry.setAttribute('position',position);geometry.setAttribute('mark',mark);geometry.setIndex(order)
  const batch=new T.Mesh(geometry,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{clock,wet,night},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
  const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0x900709}),96)
  const particles=Array.from({length:spray.count},()=>({})),pose=new T.Object3D()
  let count=0,total=0
  for(const m of [batch,spray]){m.visible=m.frustumCulled=false;scene.add(m)}
  function stain(x,z,r,delay,pool=false){
    if(index.inside(x,z,.035)||index.wet(x,z))return
    const slot=marks[pool?pools++%12:12+drops++%100],{n,start,offset}=slot
    const born=clock.value+delay,k=(2+rand()*37)*(pool?1:-1)
    const a=rand()*6.28,c=Math.cos(a),s=Math.sin(a),thin=pool?.78:.48+rand()*.48
    const top=surface.ground(x,z)
    let j=start,i=offset
    for(let row=0;row<=n;row++)for(let col=0;col<=n;col++,j++){
      const u=2*row/n-1,v=2*col/n-1,px=x+r*(c*u-s*v*thin),pz=z+r*(s*u+c*v*thin)
      const y=surface.ground(px,pz)
      const ok=Math.abs(y-top)<.04&&!index.inside(px,pz,.01)
      position.setXYZ(j,px,y+rise(px,pz)+.003,pz)
      mark.setXYZW(j,u,v,born,ok?k:0)
      if(!row||!col)continue
      const b=j-1,d=j-n-1,e=d-1
      if(ok&&mark.getW(b)&&mark.getW(d)&&mark.getW(e)){
        const a=order.array
        a[i]=e;a[i+1]=b;a[i+2]=d;a[i+3]=b;a[i+4]=j;a[i+5]=d
      }else order.array.fill(0,i,i+6)
      i+=6
    }
    if(!slot.end)total++
    slot.end=born+125;slot.x=x;slot.z=z
    position.needsUpdate=mark.needsUpdate=order.needsUpdate=batch.visible=true
  }
  function pool(d){
    if(!enabled.checked)return
    const x=d.x+d.dx*.44,z=d.z+d.dz*.44
    stain(x,z,.68+rand()*.13,d.fall-.08,true)
    for(let i=0;i<7;i++){
      const a=rand()*6.28,r=.35+rand()*.32
      stain(x+Math.cos(a)*r,z+Math.sin(a)*r,.018+rand()*.052,d.fall+rand()*1.4)
    }
  }
  function hit(p,h,height,power){
    if(!enabled.checked)return
    surface.prepare(p[0],p[1])
    const x=p[0]-.14*Math.sin(h),z=p[1]+.14*Math.cos(h),y=surface.ground(x,z)+height+rise(x,z)
    for(let i=0;i<5+power*7&&count<particles.length;i++){
      const a=h+(rand()-.5)*1.55,speed=(.62+.52*power)*(.33+rand())
      const b=particles[count++]
      b.x=x;b.z=z;b.y=y;b.vx=Math.sin(a)*speed;b.vz=-Math.cos(a)*speed;b.vy=(rand()-.35)*2.4
      b.age=0;b.life=.14+rand()*.24;b.size=(.004+rand()*.007)*(.83+power*.18)
      if(i<power*3){
        const t=.28+rand()*.25,px=x+b.vx*t,pz=z+b.vz*t
        if(!index.inside((x+px)*.5,(z+pz)*.5,.04))stain(px,pz,.019+rand()*.045,t)
      }
    }
  }
  function clear(){
    count=total=0;batch.visible=spray.visible=false
    for(const m of marks)m.end=0
    order.array.fill(0);order.needsUpdate=true
  }
  enabled.addEventListener('change',clear)
  function tick(dt,p){
    clock.value+=dt
    if(total)for(let i=0;i<marks.length;i++){
      const m=marks[i]
      if(m.end&&(m.end<clock.value||(m.x-p[0])**2+(m.z-p[1])**2>70**2)){
        order.array.fill(0,m.offset,m.offset+m.n*m.n*6);order.needsUpdate=true;m.end=0;total--
      }
    }
    batch.visible=!!total
    if(!count)return
    spray.material.color.setRGB(.34,.003,.004).multiplyScalar(1-night.value*.68)
    for(let i=count-1;i>=0;i--){
      const b=particles[i],t=b.age+=dt
      if(t>=b.life){particles[i]=particles[--count];particles[count]=b}
    }
    for(let i=0;i<count;i++){
      const b=particles[i],t=b.age,r=b.size*(1-t*t/(b.life*b.life))
      pose.position.set(b.x+b.vx*t,b.y+b.vy*t-4.9*t*t,b.z+b.vz*t)
      pose.scale.set(r,r,r*2.65)
      pose.rotation.set(-Math.atan2(b.vy-9.8*t,Math.hypot(b.vx,b.vz)),Math.atan2(b.vx,b.vz),0,'YXZ')
      pose.updateMatrix();spray.setMatrixAt(i,pose.matrix)
    }
    spray.visible=!!count;spray.count=count;spray.instanceMatrix.needsUpdate=true
  }
  return {hit,pool,clear,tick,get enabled(){return enabled.checked},get active(){return count||total},inspect:()=>({spray:count,marks:total,pools:marks.slice(0,12).filter(m=>m.end).length})}
}
