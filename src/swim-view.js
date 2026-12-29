// Loaded after Play. All targets use the same metre-space IK as the
// gestures. The mixer restores the underlying walking pose every frame.
const {sin,cos,PI}=Math,mix=(a,b,t)=>a+(b-a)*t
const BELOW=17
export function strokes(T,limbs,rig,bone,meshes,line){
  const {left,right,legs,turn}=limbs(bone,rig),arms=[left,right]
  const hip=bone('Pelvis'),head=bone('Head'),neck=bone('Neck'),spine=bone('Spine2')
  const rest=new T.Quaternion(.5,.5,.5,.5),q=new T.Quaternion(),root=new T.Quaternion()
  const point=new T.Vector3(),axis=new T.Vector3(),e=new T.Euler()
  const at=(x,y,z)=>point.set(x,y,z).applyMatrix4(rig.matrixWorld)
  const cloth=meshes.map(o=>[o.material,o.material.color.clone(),!/head|opacity/.test(o.material.name)])
  let weight=0,prone=0,crawl=0,phase=0,damp=false
  return (state,dt)=>{
    const water=state?.water,pull=state?.pull||0,w=state?.wet||0
    if(!w&&!pull&&!damp&&weight<.002)return false
    damp=w>0
    for(const [mat,colour,fabric] of cloth){
      mat.color.copy(colour).multiplyScalar(fabric?1-.44*w:1)
      if(water?.under){mat.color.r*=.38;mat.color.g*=.64;mat.color.b*=.53}
    }
    const k=1-Math.exp(-dt*10),a=water?.action
    weight+=((water?.swimming?1:0)-weight)*k
    if(weight<.002&&!pull)return false
    prone+=((a==='tread'||!water?0:1)-prone)*k
    crawl+=((a==='crawl'?1:0)-crawl)*k
    const dive=a==='dive',lift=sin(PI*pull/.46)
    phase=(phase+dt*(4.4+2.2*crawl))%(PI*2)
    const kick=cos(phase),sweep=sin(phase),bob=.037*kick
    const lean=.13+prone*((dive?1.36:1.02)+.12*crawl-.095*kick)
    const roll=.22*crawl*sweep
    const amount=Math.max(weight,lift)
    rig.getWorldQuaternion(root)
    const pitch=(n,r)=>turn(n,q.setFromAxisAngle(axis.set(1,0,0).applyQuaternion(root),r),amount)
    hip.quaternion.slerp(q.setFromEuler(e.set(mix(lean,.45,lift),0,roll,'XZY')).multiply(rest),amount)
    pitch(spine,-.12*prone)
    pitch(neck,-lean*(dive?.19:.38))
    pitch(head,-lean*(dive?.22:.45))
    // Measure the animated head on this rig. Hood and courier are different
    // heights. Keep the waterline below the mouth even on the recovery stroke.
    hip.position.z=mix(hip.position.z,-.31*prone,weight)
    const crown=rig.worldToLocal(head.getWorldPosition(point)).y
    hip.position.y+=(line+.057+bob-.17*Number(dive)-crown)*weight-.11*lift
    for(let i=0;i<2;i++){
      const arm=arms[i],leg=legs[i],s=arm.sign
      // Both palms reach forward, sweep out, tuck back under the chest.
      // Crawl recovers one elbow above water while the other arm pulls.
      const out=.5+.5*sweep,reach=.5+.5*kick
      let x=mix(.51+.13*s*sweep,mix(.115+.53*out*out,.31+.14*reach,crawl),prone)
      let y=mix(1.35+.058*s*kick,mix(1.36+.074*kick,1.42+.39*s*sweep,crawl),prone)
      let z=mix(.22+.16*s*kick,mix(.36+.73*reach,.26+.55*s*kick,crawl),prone)
      x=mix(x,.26,lift);y=mix(y,.86,lift);z=mix(z,.44,lift)
      arm.reach(at(s*x,y,z),amount,.8,-.48,mix(-.45,.95,crawl*Math.max(0,s*sweep)))
      arm.aim(at(s*(x-.055),y-.049,z+.23),amount)
      // Heels draw in together for the frog kick, feet flick out and
      // straighten. Alternate a shorter kick at twice the arm frequency.
      const bend=.5-.5*cos(phase-.69),flutter=s*sin(phase*2)
      const ax=mix(.22+.11*s*kick,mix(.105+.34*bend,.125,crawl),prone)
      const ay=mix(.24+.13*s*sweep,hip.position.y-.21+.18*mix(bend,flutter,crawl),prone)
      const az=mix(-.15+.18*s*kick,mix(-1.16+.43*bend,-1.14+.06*flutter,crawl),prone)
      leg.reach(at(s*ax,mix(ay,i?.12:.49,lift),mix(az,i?-.22:.23,lift)),amount,.16+.55*bend,1,-.78)
    }
    return true
  }
}

// Under water the opaque city floor would hide the whole channel. Draw
// only submerged actors, spray and a short view through suspended silt.
// The bed and surface are sampled in world space so the current moves
// independently of the camera. Visibility ends much sooner in a river.
const fragmentShader=`
varying vec3 ray;
uniform float clock,depth,below,night,river;
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
  vec3 d=normalize(ray);
  float top=step(0.,d.y),len=mix(max(.15,depth-below),below,top)/max(.01,abs(d.y));
  vec2 p=cameraPosition.xz+d.xz*min(len,25.);
  float n=noise(p*2.1+clock*.32)+noise(p*4.3-clock*.28)*.36;
  vec3 murk=mix(vec3(.033,.108,.082),vec3(.12,.098,.044),river);
  float shaft=noise(d.xz*4.+d.y*1.9+clock*.12);
  vec3 haze=murk*(.54+.76*d.y+.48*shaft);
  vec3 sand=vec3(.125,.135,.074)*(.31+.57*noise(p*7.)+.3*noise(p*81.));
  sand+=murk*.26*pow(1.-abs(sin(n*5.)),3.);
  vec3 light=murk*(2.1+n*n*2.6);
  vec3 c=mix(haze,mix(sand,light,top),exp(-len*mix(.41,1.14,river)));
  for(int j=1;j<=3;j++){
    vec2 uv=(d.xy+d.zz*.52)*(21.+float(j)*13.)+vec2(clock*.21,clock*-.43)*float(j);
    float h=hash(floor(uv));
    c+=murk*step(.94,h)*(1.-smoothstep(.0,.067,length(fract(uv)-vec2(h*.8,.36))))*.65;
  }
  gl_FragColor=vec4(c*(1.-.78*night),1.);
}`
export function immersion(T,scene,lights,night,rise){
  const g=new T.Group(),uniforms={clock:{value:0},below:{value:1},depth:{value:2},river:{value:0},night}
  const bed=new T.Mesh(new T.SphereGeometry(18,24,16),new T.ShaderMaterial({
    uniforms,fragmentShader,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);}`
  }))
  bed.layers.set(BELOW);bed.frustumCulled=false;bed.renderOrder=-500
  for(const l of lights)l.layers.enable(BELOW)
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,5,4),new T.MeshBasicMaterial({color:0xc9e4d9,transparent:true,opacity:.64}),96)
  drops.frustumCulled=false;drops.layers.enable(BELOW)
  g.add(bed,drops);scene.add(g);g.visible=false
  const m=new T.Matrix4(),pool=[]
  let last=0,until=0
  function update(s,time,dt,camera,water){
    const {water:w,speed,heading,pos:[x,z],splash,wet}=s
    if(!w&&!pool.length&&wet<.76){g.visible=false;return}
    const base=rise(x,z),y=base+(w?.surface??s.y),under=w?.under&&camera.position.y<y
    if(under){
      uniforms.clock.value=time;uniforms.below.value=y-camera.position.y
      uniforms.depth.value=w.depth;uniforms.river.value=w.kind==='river'?1:0
    }
    const impact=splash>last+.04
    if(w&&!under)water.stir(x,z,{radius:.46+splash,power:.11+.22*splash+speed*.028,vx:sin(heading)*speed,vz:-cos(heading)*speed,spray:splash})
    if((until-=dt)<=0||impact){
      const n=impact?Math.ceil(72*splash):under?2:w?Math.ceil(speed*1.65):wet>.76?1:0
      until=under?.11:w?.06:.24
      for(let i=0;i<n&&pool.length<96;i++){
        const a=Math.random()*PI*2,h=Math.random(),r=impact?.23+h*.33:w?.24+h*.18:.24
        const v=impact?1.6:.65
        pool.push({x:x+sin(a)*r,z:z+cos(a)*r,y:under?y-w.down+.04:w?y+.035:y+.6+h*.71,
          vx:v*sin(a),vz:v*cos(a),vy:under?.48+h*.43:w?(1+h)*(impact?1.4+splash:1):0,
          floor:under?y:y-.02,bubble:under,size:(.005+h*.012)*(impact?1.36:w?.86:.58)})
      }
    }
    last=splash
    let n=0
    for(let i=pool.length-1;i>=0;i--){
      const d=pool[i],r=d.size
      d.x+=dt*d.vx;d.z+=dt*d.vz;d.y+=d.vy*dt
      if(!d.bubble)d.vy-=dt*12
      if(d.bubble?d.y>=d.floor:d.y<d.floor){pool.splice(i,1);continue}
      drops.setMatrixAt(n++,m.makeScale(r,r*(d.bubble?1:1.45),r).setPosition(d.x,d.y,d.z))
    }
    drops.count=n;drops.visible=n>0;drops.instanceMatrix.needsUpdate=true
    g.visible=!!under||n>0
    return under
  }
  return {group:g,update}
}
