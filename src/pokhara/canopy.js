// The woods beyond the last single tree. Raniban, the ridge of the Peace Pagoda and the slopes of
// Sarangkot are closed forest; past the reach of src/trees.js they were flat green ground. Here
// each 13 m of wood gets one crown, a dome of a few triangles, out to three kilometres.
//
// The forest is the one of the map (the wood channel of the land-cover pack) and the steep slopes
// of `forest()` in districts.js, which the near trees also follow. Crowns grow out of the ground
// where the near trees end, so nothing pops. They stand in front of the whole range (range/depth.js),
// so every crown asks the height map whether a hill stands before it.
import * as T from 'three'
import {terrainUniforms,terrainVertex,rise} from '../terrain.js'
import {Q} from '../quality.js'
import {forest} from './districts.js'
import {air} from '../range/air.js'
const SIZE=512,CELL=13,W=1792,H=2176,X0=-6016,Z0=-8192
const hash=(a,b)=>{let n=Math.imul(a|0,374761393)^Math.imul(b|0,668265263);n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
// A lumpy dome with a skirt that reaches down between its neighbours: eight sides, or six for far.
function dome(n,rows,from=0){
  const pos=[],index=[]
  for(const [j,[r,y]] of rows.entries())for(let i=0;i<n;i++){
    const a=(i+(j&1)*.5)*2*Math.PI/n,k=1+.16*Math.sin(i*2.7+j*4.1)
    pos.push(Math.cos(a)*r*k,y+.07*Math.sin(i*5.1+j),Math.sin(a)*r*k)
  }
  pos.push(.06,1.02,-.05)
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){
    const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n,q=(j&1)?[a,d,b,a,c,d]:[a,c,b,b,c,d]
    index.push(...q)
  }
  for(let i=0;i<n;i++)index.push((rows.length-1)*n+i,pos.length/3-1,(rows.length-1)*n+(i+1)%n)
  return {pos,index:index.map(i=>i+from)}
}
export function canopy(scene,u,horizon){
  const cover=globalThis.galliPack?.cover
  if(!cover)return
  const small=globalThis.matchMedia?.('(pointer:coarse)').matches,full=dome(8,[[1.02,-.62],[1.06,.10],[.86,.56],[.46,.88]]),plain=dome(6,[[1.07,-.5],[1.09,.18],[.66,.80]],full.pos.length/3)
  const position=new T.BufferAttribute(new Float32Array([...full.pos,...plain.pos]),3),index=new T.BufferAttribute(new Uint16Array(full.index),1),coarse=new T.BufferAttribute(new Uint16Array(plain.index),1)
  const start={value:560},reach={value:3000}
  const mat=new T.ShaderMaterial({
    defines:u.coverMap?{SURVEY:1}:{},uniforms:{...u,...terrainUniforms,start,reach},
    vertexShader:`
      attribute vec4 crown;
      uniform float start,reach;
      varying vec3 site,up;
      varying vec2 kind;
      ${terrainVertex}
      void main(){
        kind=vec2(fract(crown.w*7.13),position.y);
        float ground=elevation(crown.xy),d=distance(vec3(crown.x,ground,crown.y),cameraPosition);
        // Far away every second crown is left out and the others are wider.
        float grown=smoothstep(start-90.,start-8.,d)*(1.-smoothstep(reach*.86,reach,d));
        float wide=crown.z*(1.+.42*smoothstep(700.,1500.,d)),tall=crown.z*(.86+.5*fract(crown.w*3.7));
        gl_Position=vec4(2.,2.,2.,1.);
        if(grown<=.01)return;
        // Does a hill stand between? Only the hill counts, not its own slope.
        vec3 tip=vec3(crown.x,ground+tall*1.4,crown.y),way=tip-cameraPosition;
        // Outside the picture nobody asks.
        vec4 there=projectionMatrix*viewMatrix*vec4(tip,1.);
        if(there.w<1.||max(abs(there.x),abs(there.y))>there.w+30.)return;
        for(int i=1;i<8;i++){
          vec3 q=cameraPosition+way*(float(i)/8.5);
          if(elevation(q.xz)>q.y+5.)return;
        }
        float turn=crown.w*6.283,c=cos(turn),s=sin(turn);
        vec3 o=vec3(position.x*c-position.z*s,position.y,position.x*s+position.z*c);
        o*=1.+.24*sin(crown.w*91.+position.x*4.+position.y*3.)+.14*sin(crown.w*57.+position.z*7.);
        up=normalize(vec3(o.x,.42+1.1*max(0.,position.y),o.z));
        site=vec3(crown.x+o.x*wide,ground+(tall*(.42+.9*o.y))*grown-(1.-grown)*2.,crown.y+o.z*wide);
        gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
        // In front of the far relief, which is drawn at the very back.
        gl_Position.z=min(gl_Position.z,gl_Position.w-.10);
      }`,
    fragmentShader:`
      ${horizon}
      varying vec3 site,up;
      varying vec2 kind;
      uniform vec3 fogColor,direct,bounce,skyTop;
      uniform float damp,mist,rainfall,afterDark;
      uniform sampler2D vapour;
      ${air}
      void main(){
        float dist=length(site-cameraPosition),fine=1.-smoothstep(500.,1500.,dist);
        // Boughs: clumps of leaves a metre or two wide, lit and shaded as such.
        vec2 g=site.xz+site.y*vec2(.7,-.55);
        float a=textureLod(vapour,g*.0051,0.).a,b=textureLod(vapour,g*.0019+.31,0.).a;
        float leaf=mix(.5,.62*a+.38*b,.35+.65*fine);
        vec3 n=normalize(up+(vec3(a,.5,b)-.5)*1.5*(.4+.6*fine));
        vec3 dark=mix(vec3(.014,.030,.012),vec3(.028,.042,.014),kind.x),pale=mix(vec3(.050,.088,.026),vec3(.105,.112,.036),kind.x*kind.x*kind.x);
        vec3 col=mix(dark,pale,smoothstep(.22,.80,leaf));
        float low=smoothstep(-.35,.75,kind.y);
        float sun=max(0.,dot(n,solarDir));
        col*=bounce*(.45+.55*low)*(.72+.28*n.y)+direct*sun*(.30+.70*low);
        vec4 way=airBetween(site.y,dist,(site-cameraPosition)/dist,fogColor,.75);
        gl_FragColor=vec4(col*way.a+way.rgb,1.);
      }`})
  const chunks=new Map(),list=[],group=new T.Group();group.matrixAutoUpdate=group.matrixWorldAutoUpdate=false;scene.add(group)
  // One crown nobody sees, so the shader is ready before the first hill is.
  const seed=new T.InstancedBufferGeometry();seed.setAttribute('position',position);seed.setIndex(index);seed.setAttribute('crown',new T.InstancedBufferAttribute(new Float32Array([0,0,0,0]),4));seed.instanceCount=1
  const first=new T.Mesh(seed,mat);first.frustumCulled=false;first.renderOrder=92;group.add(first)
  const sphere=new T.Sphere(),frustum=new T.Frustum(),matrix=new T.Matrix4()
  const wood=(x,z)=>{
    const i=Math.floor((x-X0)/8),j=Math.floor((z-Z0)/8)
    if(i<1||j<1||i>=W-1||j>=H-1)return false
    const k=4*(i+j*W)
    if(cover[k]>40||cover[k+1]>70||cover[k+2]>10)return false
    return cover[k+3]>200||cover[k+3]<60&&forest(x,z)
  }
  // Rows of a chunk, a few at a time.
  function* plant(i,j){
    const out=[],n=Math.ceil(SIZE/CELL)
    let low=1e9,high=-1e9
    for(let v=0;v<n;v++){
      for(let w=0;w<n;w++){
        const a=i*n+w,b=j*n+v,x=i*SIZE+(w+.12+.76*hash(a,b))*CELL,z=j*SIZE+(v+.12+.76*hash(b+77,a))*CELL
        if(!wood(x,z))continue
        const h=rise(x,z);low=Math.min(low,h);high=Math.max(high,h)
        out.push([x,z,5.2+5.2*hash(a+5,b+9)**1.6,hash(a*3+1,b*5+2)])
      }
      if(v%3===2)yield
    }
    if(!out.length)return null
    // In random order, so any first part of the list is an even thinning of the whole.
    out.sort((a,b)=>a[3]-b[3])
    const g=new T.InstancedBufferGeometry()
    g.setAttribute('position',position);g.setIndex(index)
    g.setAttribute('crown',new T.InstancedBufferAttribute(Float32Array.from(out.flat()),4))
    g.instanceCount=out.length
    g.boundingSphere=new T.Sphere(new T.Vector3((i+.5)*SIZE,(low+high)/2,(j+.5)*SIZE),Math.hypot(SIZE*.71,(high-low)/2)+14)
    const m=new T.Mesh(g,mat);m.matrixAutoUpdate=false;m.renderOrder=92;m.frustumCulled=false;m.visible=false
    m.userData.all=out.length
    return m
  }
  let work=null,at=[1e9,1e9],shown=-1
  // One step per picture; called by the marker below before anything is drawn.
  function update(camera){
    const p=camera.position,far=(small?1100:[1300,2200,3000][Q.shader]??3000)*Math.min(1.2,Q.view/(Q.shader===2?1:Q.shader?.82:.62))
    reach.value=far;start.value=Math.max(120,(small?430:600)*Q.trees-30)
    if(Math.hypot(p.x-at[0],p.z-at[1])>120||shown!==far){
      at=[p.x,p.z];shown=far;list.length=0
      const R=Math.ceil(far/SIZE)+1,a=Math.floor(p.x/SIZE),b=Math.floor(p.z/SIZE)
      for(let i=a-R;i<=a+R;i++)for(let j=b-R;j<=b+R;j++){
        const d=Math.hypot((i+.5)*SIZE-p.x,(j+.5)*SIZE-p.z)
        if(d<far+SIZE*.7&&!chunks.has(i+','+j))list.push([d,i,j])
      }
      list.sort((x,y)=>y[0]-x[0])
      for(const [k,m] of chunks){const [i,j]=k.split(',');if(Math.hypot((+i+.5)*SIZE-p.x,(+j+.5)*SIZE-p.z)>far+SIZE*2.5){if(m){group.remove(m);m.geometry.dispose()}chunks.delete(k)}}
    }
    if(!work&&list.length){const [,i,j]=list.pop();if(!chunks.has(i+','+j))work={k:i+','+j,run:plant(i,j)}}
    if(work){
      for(const until=performance.now()+.6;;){
        const s=work.run.next()
        if(s.done){chunks.set(work.k,s.value);if(s.value)group.add(s.value);work=null;break}
        if(performance.now()>until)break
      }
    }
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const m of chunks.values())if(m){
      sphere.copy(m.geometry.boundingSphere)
      const d=sphere.center.distanceTo(p),near=Math.max(0,d-sphere.radius)
      m.visible=near<far&&d+sphere.radius>start.value-90&&near0(sphere)
      if(m.visible)m.geometry.setIndex(near<720&&Q.shader?index:coarse)
      if(m.visible)m.geometry.instanceCount=Math.ceil(m.userData.all*(near<600?1:near<1400?1-.55*(near-600)/800:.45)*(Q.shader?1:.5))
    }
  }
  // The far plane of the camera is nearer than the last hill, so only the four sides count.
  function near0(s){for(let i=0;i<4;i++)if(frustum.planes[i].distanceToPoint(s.center)<-s.radius)return false;return true}
  return {update,group,mat}
}
