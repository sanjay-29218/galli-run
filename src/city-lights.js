import {depthOf} from './range/depth.js'
// The points of light over the whole valley, and the glow round lamps and headlights. Comes in
// the pack `cabin`, after Play; what it shares with the game is handed in (src/rider.js).
// MIRROR: a wet road draws every light out into a long streak towards the eye. The mirrored light
// would lie under the ground: set it where its ray meets the road, `high` metres below the light,
// with the depth of the road along its whole length. Ripples cut it into bars that shift.
const pointVertex=body=>`
${depthOf}uniform vec4 evening;
uniform vec2 focus;
uniform float time,wet,mist,sight,tall,damp;
varying vec4 ink;
#ifdef MIRROR
varying vec4 smear;
void show(vec3 p,vec3 c,float metres,float r,float near,float high){
  float ground=p.y-high,e=cameraPosition.y-ground;
  vec2 flat2=p.xz-cameraPosition.xz;float away=length(flat2);
  if(damp<.02||e<.3||e>30.||away>170.||away<2.){gl_Position=vec4(0.,0.,-9.,1.);gl_PointSize=1.;ink=vec4(0.);return;}
  float unit=tall*projectionMatrix[1][1]/away,size=clamp(unit*(high*1.35+.5),6.,tall*.62);
  vec2 a=cameraPosition.xz+flat2*e/(e+high*1.05),b=cameraPosition.xz+flat2*e/(e+high*1.75+.3);
  vec4 low=projectionMatrix*viewMatrix*vec4(b.x,ground+.1,b.y,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(a.x,ground+.1,a.y,1.);
  vec2 mid=gl_Position.zy/gl_Position.w,end=low.zy/low.w;
  gl_PointSize=size;
  smear=vec4(clamp(unit*metres*.17,1.6,size*.3)/size,size,mid.x*.5+.5,(end.x-mid.x)/min(-.0001,end.y-mid.y)*-.5*size/tall);
  ink=vec4(c*sqrt(damp)*.34*exp(-e*5./away)*(1.-smoothstep(110.,170.,away)),1.);
}
#else
void show(vec3 p,vec3 c,float metres,float r,float near,float high){
  // Fog and rain spread the light of a lamp and swallow the distant ones.
  float veil=mist*mist*.55+wet*.28,px=metres*(1.+1.3*veil)*tall*projectionMatrix[1][1]/r;
  float size=clamp(px,1.8,tall*.11);
  float gain=clamp(pow(px/1.8,1.25),.035,1.)*exp(-r*(.00016+.0011*veil))*(r>.93*sight?.62:1.)*mix(1.,.55,smoothstep(20.,4.,r));
  ink=vec4(c*gain,smoothstep(3.,9.,size));
  // Far off, light rises over the roofs that hide its source.
  p.y+=7.*smoothstep(260.,900.,r);
  vec3 q=p-(p-cameraPosition)*min(.4,(near+r*.012)/r);
  gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
  // Beyond the drawn city only the land itself can hide a light (range/depth.js).
  if(r>.93*sight)gl_Position.z=gl_Position.w*rangeDepth(gl_Position.w*.94);
  gl_PointSize=size;
}
#endif
void hide(){gl_Position=vec4(0.,0.,-9.,1.);gl_PointSize=1.;ink=vec4(0.);}
${body}`
const pointFragment=`
varying vec4 ink;
#ifdef MIRROR
varying vec4 smear;
uniform float time;
#endif
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  #ifdef MIRROR
    gl_FragDepth=smear.z+smear.w*q.y;
    float row=floor(q.y*smear.y*.22),h=fract(sin(row*12.99+floor(time*7.+row*.37)*3.1)*4375.85);
    float x=(q.x+(h-.5)*smear.x*1.1)/(smear.x*(1.+.7*q.y));
    float streak=exp(-x*x)*pow(max(0.,1.-q.y*q.y),1.4)*(.45+.75*h);
    gl_FragColor=vec4(ink.rgb*streak,0.);return;
  #endif
  float r=dot(q,q),a=max(0.,1.-r);
  float halo=a*a*(.035+.17*exp(-r*9.))+2.6*exp(-r*190.);
  gl_FragColor=vec4(ink.rgb*mix(min(1.,a*1.6),halo,ink.a),0.);
}`
const lampVertex=pointVertex(`
attribute vec4 tone,when;
void main(){
  float kind=floor(when.z*255.+.5),seed=when.y,r=length(position-cameraPosition);
  float away=length(position.xz-focus.xy),power=1.;
  if(kind<.5)power=step(when.x,evening.x)*smoothstep(120.,170.,away);
  else if(kind<1.5)power=step(when.x,evening.x)*smoothstep(120.,170.,away)*step(evening.w<4.5&&evening.w>1.?seed:0.,.6);
  // Within the drawn city the windows themselves are lit.
  else if(kind<2.5)power=step(1.-evening.y*1.7,seed)*step(when.x,evening.x)*smoothstep(170.,420.,r);
  else if(kind<3.5)power=evening.x*(.25+.75*smoothstep(-.2,.5,sin(time*2.6+seed*40.)));
  else power=step(when.x,evening.x)*(1.-(kind>4.5?smoothstep(230.,300.,away):smoothstep(120.,170.,away)));
  if(power<.004){hide();return;}
  show(position,tone.rgb*tone.rgb*power*(kind>1.5&&kind<2.5?1.5:3.4),tone.a*4.,r,kind>3.5?tone.a*1.2:kind<1.5?6.:.8,when.w*12.);
}`)
// Cars far off run along their road, each a fixed distance behind the next.
const carVertex=pointVertex(`
attribute vec3 end;
attribute vec4 way;
void main(){
  float gap=way.z,run=time*(8.+3.*way.w),first=ceil((way.x-run)/gap)+floor(way.y);
  float s=first*gap+run-way.x,len=length(end-position);
  float seed=fract(sin(mod(first,977.)*12.9898+way.w*61.)*43758.5453);
  if(s>len||seed>evening.z*.7||evening.x<.05){hide();return;}
  vec3 p=mix(position,end,s/len);
  vec3 d=cameraPosition-p;float r=length(d);
  float power=evening.x*smoothstep(190.,300.,length(p.xz-focus.xy));
  if(power<.01){hide();return;}
  float facing=dot(normalize(end.xz-position.xz),d.xz)/r;
  vec3 c=facing>0.?vec3(1.,.93,.78)*(.4+3.2*facing):vec3(1.,.05,.02)*(.7+.8*-facing);
  show(p,c*power,facing>0.?2.1:1.4,r,.5,.8);
}`)

export const cityLights=(T,{Q,rise,hash,spotHash,lampLook})=>(scene,data,u,pools,small)=>{
  const uniforms={evening:u.evening,time:u.time,wet:u.wet,damp:u.damp,mist:u.mist,sight:u.sight,focus:{value:new T.Vector2()},tall:{value:500}}
  const make=(vertexShader,defines={})=>new T.ShaderMaterial({uniforms,defines,vertexShader,fragmentShader:pointFragment,
    transparent:true,depthWrite:false,blending:5,blendEquation:100,blendSrc:201,blendDst:201})
  const lampMat=make(lampVertex),carMat=make(carVertex),wetMat=make(lampVertex,{MIRROR:1}),group=new T.Group()
  group.matrixAutoUpdate=group.matrixWorldAutoUpdate=false
  function points(n,mat){
    const g=new T.BufferGeometry(),pos=new Float32Array(n*3),tone=new Uint8Array(n*4),when=new Uint8Array(n*4)
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    g.setAttribute('tone',new T.BufferAttribute(tone,4,true));g.setAttribute('when',new T.BufferAttribute(when,4,true))
    g.setDrawRange(0,0)
    const mesh=new T.Points(g,mat);mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.renderOrder=110;group.add(mesh)
    let k=0
    return {mesh,g,get count(){return k},reset(){k=0},
      push(x,y,z,r,gr,b,metres,on,seed,kind,high=0){
        if(k>=n)return
        pos[k*3]=x;pos[k*3+1]=y;pos[k*3+2]=z
        tone[k*4]=r;tone[k*4+1]=gr;tone[k*4+2]=b;tone[k*4+3]=Math.min(255,metres*63.75)
        when[k*4]=on*255;when[k*4+1]=seed*255;when[k*4+2]=kind;when[k*4+3]=Math.min(255,high*21.25);k++
      },
      send(from=0,to=k){
        for(const a of [g.attributes.position,g.attributes.tone,g.attributes.when]){a.clearUpdateRanges();a.addUpdateRange(from*a.itemSize,(to-from)*a.itemSize);a.needsUpdate=true}
      }}
  }
  const TONES=[null,[255,178,92],[226,240,255]]
  const near=points(1700,lampMat),cars=points(small?80:320,lampMat)
  let far=null,streams=null,work=null,done=false,half=0
  function* build(){
    const lit=[],roads=data.roads,nodes=data.nodes,flow=[]
    for(let r=0;r<roads.length;r++){
      const [w,name,k,ids,open,way]=roads[r]
      if(!open){continue}
      const main=k>=2&&w>=4,step=main?name==='Ring Road'?34:32:44
      let station=0
      for(let j=1;j<ids.length;j++){
        const a=nodes[ids[j-1]],b=nodes[ids[j]],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)
        if(d<.05)continue
        const u=dx/d,v=dz/d
        for(let s=(step-(station+8)%step)%step;s<d;s+=step){
          const n=Math.floor((station+s)/step),side=main&&way?-way:n%2?1:-1
          const t=main?side*(w/2-1.95):side*(w/2+.7),x=a[0]+u*s-v*t,z=a[1]+v*s+u*t,seed=spotHash(x,z)
          if(main){
            const look=lampLook({l:{road:r,name},station},s)
            if(look)lit.push(x,z,k===3?10.1:8,look,seed,0)
          }else{
            let near=0
            for(const [p,q] of data.ranges(Math.floor(x/64),Math.floor(z/64)))near+=q-p
            if(near>3&&seed<Math.min(.8,near*.05))lit.push(x,z,3.2,seed%.1<.036?2:1,seed,1)
          }
        }
        station+=d
      }
      // Two streams of cars, on straightened stretches.
      if(k===3||k===2&&w>=6)for(const dir of way?[way]:[1,-1]){
        const line=dir>0?ids:[...ids].reverse()
        let from=nodes[line[0]],along=0,last=from
        const seed=hash(r*5+dir+2),gap=k===3?38:58
        const flush=to=>{
          const d=Math.hypot(to[0]-from[0],to[1]-from[1]);if(d<1)return
          const ox=-(to[1]-from[1])/d*-w*.22,oz=(to[0]-from[0])/d*-w*.22
          for(let slot=0;slot<=Math.floor(d/gap);slot++)flow.push(from[0]+(way?0:ox),from[1]+(way?0:oz),to[0]+(way?0:ox),to[1]+(way?0:oz),along,slot+.5,gap,seed)
          along+=d;from=to
        }
        for(let j=1;j<line.length;j++){
          const p=nodes[line[j]]
          if(last!==from){
            const dx=last[0]-from[0],dz=last[1]-from[1],ex=p[0]-from[0],ez=p[1]-from[1],l=Math.hypot(ex,ez)||1
            if(l>110||Math.abs(dx*ez-dz*ex)/l>2.2)flush(last)
          }
          last=p
        }
        flush(last)
      }
      if(r%40===0)yield
    }
    const total=data.count,homes=Math.ceil(total*.5),tall=[]
    far=points(lit.length/6+homes+200,lampMat)
    for(let i=0;i<lit.length;i+=6){
      const [x,z,y,look,seed,kind]=lit.slice(i,i+6),c=TONES[look]
      far.push(x,y+rise(x,z),z,...c,kind?1.3:3,seed*.8+.05,seed,kind)
      if(i%3000===0)yield
    }
    yield
    // One window for a house: warm, white, or the blue of a television. Odd numbers last,
    // so that a slower machine can leave them out.
    const {start,xy,tops}=data
    for(let odd=0;odd<2;odd++){
      for(let n=odd;n<total;n+=2){
        const seed=hash(n*3+11)
        if(tops[n]>330&&!data.hidden(n))tall.push(n)
        if(seed<.22||data.hidden(n)||n%512===odd&&(yield,false))continue
        const a=start[n],m=start[n+1]-a,i=Math.floor(hash(n)*m)%m,p=(a+i)*2,q=(a+(i+1)%m)*2
        let cx=0,cz=0
        for(let k=a;k<a+m;k++){cx+=xy[k*2]/m;cz+=xy[k*2+1]/m}
        const mx=(xy[p]+xy[q])*.05,mz=(xy[p+1]+xy[q+1])*.05,ox=mx-cx*.1,oz=mz-cz*.1,o=Math.hypot(ox,oz)||1
        const floors=Math.max(1,Math.floor(tops[n]*.1/3)),hue=hash(n+77),x=mx+ox/o*.4,z=mz+oz/o*.4
        const c=hue<.6?[255,166,78]:hue<.78?[255,202,136]:hue<.95?[218,230,240]:[120,160,255]
        far.push(x,1.7+3*Math.floor(Math.sqrt(hash(n*7))*floors)+rise(x,z),z,...c,1.5+hue,.1+.7*hash(n*13),(seed-.22)/.78,2)
      }
      if(!odd)half=far.count
    }
    for(const n of tall){
      const p=start[n]*2,x=xy[p]*.1,z=xy[p+1]*.1
      far.push(x,tops[n]*.1+2+rise(x,z),z,255,40,22,3.4,.1,hash(n),3)
    }
    far.send();yield
    const n=flow.length/8,g=new T.BufferGeometry(),pos=new Float32Array(n*3),end=new Float32Array(n*3),way=new Float32Array(n*4)
    for(let i=0;i<n;i++){
      const [ax,az,bx,bz,...rest]=flow.slice(i*8,i*8+8)
      pos.set([ax,.8+rise(ax,az),az],i*3);end.set([bx,.8+rise(bx,bz),bz],i*3);way.set(rest,i*4)
      if(i%1500===0)yield
    }
    g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('end',new T.BufferAttribute(end,3));g.setAttribute('way',new T.BufferAttribute(way,4))
    streams=new T.Points(g,carMat);streams.frustumCulled=false;streams.matrixAutoUpdate=false;streams.renderOrder=110;group.add(streams)
  }
  // A dot of each kind, so both shaders are linked before the first evening.
  near.push(0,-900,0,1,1,1,1,1,1,4);near.send()
  const probe=new T.BufferGeometry()
  for(const [k,n] of [['position',3],['end',3],['way',4]])probe.setAttribute(k,new T.BufferAttribute(new Float32Array(n),n))
  const first=new T.Points(probe,carMat);first.frustumCulled=false;group.add(first)
  scene.add(group)
  // The same lights once more, mirrored in the road: from High up.
  const wet=[near,cars].map(({g})=>{const m=new T.Points(g,wetMat);m.frustumCulled=false;m.matrixAutoUpdate=false;m.renderOrder=109;group.add(m);return m})
  let turn=-1
  function update(focus,list,tall,hurry){
    const e=u.evening.value
    // Laid out in the afternoon, a little in every picture.
    if(!done&&(e.x>0||e.w>16.4||e.w<6)){
      work??=build()
      const until=performance.now()+(hurry?400:1)
      do{if(work.next().done){done=true;work=null;break}}while(performance.now()<until)
    }
    group.visible=e.x>.01
    if(!group.visible)return
    first.visible=false
    for(const m of wet)m.visible=!small&&Q.shader===2&&u.damp.value>.02
    uniforms.focus.value.set(focus[0],focus[1]);uniforms.tall.value=tall*.5
    if(turn!==pools.near.turn){
      turn=pools.near.turn;near.reset()
      for(const s of pools.near.list)if(!s.hidden)near.push(s.x,s.y+rise(s.x,s.z),s.z,...TONES[s.look],s.street?3.6:s.lane?1.5:.5+s.size*2.2,(s.seed??.1)*.8+.05,s.seed??.5,4,s.y)
      near.send();near.g.setDrawRange(0,near.count)
    }
    if(far)far.g.setDrawRange(0,done?small||Q.shader===0?half:far.count:0)
    cars.reset()
    if(!small||Q.shader)for(const c of list){
      if(c.parked||!Number.isFinite(c.y))continue
      const dx=c.x-focus[0],dz=c.z-focus[1]
      if(dx*dx+dz*dz>9e4||cars.count>316)continue
      const y=c.y+rise(c.x,c.z),side=c.bike?0:(c.w??.8)*.72
      for(const s of side?[-1,1]:[0]){
        const x=-c.fz*s*side,z=c.fx*s*side
        cars.push(c.x+c.fx*(c.l+.08)+x,y+.78,c.z+c.fz*(c.l+.08)+z,255,238,205,1.25,.1,.5,5,.78)
        cars.push(c.x-c.fx*(c.l+.08)+x,y+.86,c.z-c.fz*(c.l+.08)+z,255,26,10,.6,.1,.5,5,.86)
      }
    }
    cars.g.setDrawRange(0,cars.count);if(cars.count)cars.send()
  }
  return {update,get ready(){return done}}
}
