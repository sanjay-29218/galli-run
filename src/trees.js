import {terrainVertex,terrainUniforms,rise,STEP} from './terrain.js'
import * as T from 'three'
import {shadows,lighting} from './sunlight.js'
import {LENS} from './lens.js'

const names=['pipal','jacaranda','bottlebrush','silkoak','pine','ashoka','camphor','palm','bamboo','shrub','hedge','marigold','rose']
const heights=[14,11,6,17,18,9,10,7,9,1.2,1,.5,.63]
const {sin,cos,PI}=Math
const v=(x,y,z)=>new T.Vector3(x,y,z)
const offset=(p,a,r,h)=>v(p.x+sin(a)*r,p.y+h,p.z+cos(a)*r)
const mix=(a,b,t)=>a.clone().lerp(b,t)
export const patch=t=>t<8?[t%4*512,(t>>2)*512,512]:[(t-8)*256,1024,256]

// Each quad occupies 4 vertices of 3 RGBA texels. The same models drive the
// offline orthographic bake and both instanced mesh levels.
function grow(kind,low){
  let seed=204+kind*19
  const rand=(a=0,b=1)=>a+(b-a)*(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const faces=[],H=heights[kind]
  const vert=(p,n,u,w,t,light,flex=0)=>[p.x,p.y,p.z,flex,n.x,n.y,n.z,light,u,w,t,0]
  function limb(points,radii,sides,light=.92){
    let last,basis,along=points[0].y*.5
    for(let i=0;i<points.length;i++){
      const p=points[i],r=radii[i],ring=[]
      if(i)along+=p.distanceTo(points[i-1])/1.8
      const axis=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(i-1,0)]).normalize()
      basis??=Math.abs(axis.x)<.9?v(1,0,0):v(0,0,1)
      basis.addScaledVector(axis,-basis.dot(axis)).normalize()
      const cross=axis.clone().cross(basis)
      for(let k=0;k<=sides;k++){
        const a=2*PI*k/sides,n=basis.clone().multiplyScalar(cos(a)).addScaledVector(cross,sin(a))
        const rough=1+.085*sin(5*a+i*.4)+.04*sin(3*a)
        ring.push(vert(p.clone().addScaledVector(n,r*rough),n,k/sides*Math.max(1,Math.round(radii[0]*3.2)),along,-1,light*(p.y<.15?.65:1)))
        if(last&&k)faces.push([last[k-1],last[k],ring[k],ring[k-1]])
      }
      last=ring
    }
  }
  // The card grows out of its stem. Bend normals around the local spray, with
  // a second, broader component for the convex envelope of the whole crown.
  function spray(p,a,angle,len,width,t,light,roll=0,center=v(0,H*.63,0)){
    const dir=offset(v(),a,cos(angle),sin(angle)),side=offset(v(),a+PI/2,1,0).applyAxisAngle(dir,roll)
    const face=[]
    for(const [s,f] of [[-1,0],[1,0],[1,1],[-1,1]]){
      const q=p.clone().addScaledVector(dir,len*f).addScaledVector(side,width*.5*s)
      const n=q.clone().sub(center).normalize().addScaledVector(side,.68*s).addScaledVector(dir,.5*f)
      n.y+=.36
      face.push(vert(q,n.normalize(),(s+1)*.5,1-f,t,light*(.54+f*.57),f*Math.min(.09,len*.038)))
    }
    faces.push(face)
  }
  const root=v(0,-.12,0)
  if(kind<8){
    const radius=[.61,.28,.127,.235,.31,.125,.34,.163][kind]
    const start=[.21,.26,.31,.27,.36,.11,.26,.75][kind]
    const axis=kind===7?.61:rand(0,6.28),lean=kind===7?.79:H*rand(.012,.039)
    const trunk=f=>offset(v(0,H*f,0),axis+f*3.7,lean*f+(kind===0?.34:kind===1?.25:.08)*sin(f*9),0)
    const first=trunk(start),tip=trunk(kind===7?start:.94)
    const roots=Array.from({length:kind===0?9:5},()=>rand(.23,.51))
    if(low)limb([root,first,...(kind===7?[]:[tip])],[radius*1.3,radius*.87,.015],5)
    else{
      const pts=[root,trunk(.027),trunk(start*.63),first],rs=[radius*1.54,radius*1.14,radius*.94,radius*.88]
      if(kind!==7)for(let i=1;i<=5;i++){
        pts.push(trunk(start+(.94-start)*i/5))
        rs.push(radius*(.88-.166*i))
      }
      limb(pts,rs,kind===0?12:8)
      for(let i=0;i<roots.length;i++){
        const a=i*2.4
        limb([trunk(start*roots[i]),offset(root,a,radius*1.1,radius*.44),offset(root,a,radius*(2.6+.85*cos(i*7)),-.025)],
          [radius*.34,radius*.42,.025],4)
      }
    }
    if(kind===7){
      for(let i=0;i<23;i++){
        const a=i*2.4,k=i/22,l=rand(2.1,2.85),angle=1.51-k*2.15
        const middle=offset(tip,a,l*.46*cos(angle),l*.46*sin(angle))
        if(!low)limb([tip,middle],[.043,.018],3,1.33)
        spray(tip,a,angle,l*.56,.77,5,.88,PI/2)
        spray(middle,a,angle-.91,l*.71,1.23,5,1.02,PI/2+rand(-.48,.48))
      }
    }else{
      const n=[11,10,10,19,20,31,12][kind],spreading=[0,1,2,6].includes(kind)
      const radiusMax=[6.1,4.55,1.85,2.14,3.05,.65,3.85][kind]
      const size=[2.54,2.26,1.41,1.95,2.44,1.46,1.92][kind]
      for(let i=0;i<n;i++){
        const f=i/n,a=i*2.4+rand(-.4,.4)
        const y=start+f*((spreading?.72:.92)-start)
        const origin=trunk(y),r=radiusMax*rand(.74,1.08)*Math.pow(1-f,kind===5?.44:.54)
        const rise=spreading?H*rand(.135,.235):kind===5?.64:rand(.29,1.24)
        const elbow=offset(origin,a+rand(-.56,.56),r*.47,rise*rand(.25,.72))
        const knee=offset(mix(origin,elbow,.47),a+PI/2,.089*sin(i*3.7),.115*cos(i*4))
        const wrist=offset(mix(elbow,offset(origin,a,r*.88,rise),.54),a-PI/2,.17*sin(i*1.8),.19*cos(i*2))
        const end=offset(origin,a,r*.88,rise)
        const rad=radius*(spreading?.52:.29)*(1-.66*f)
        if(!low&&spreading)limb([origin,knee,elbow,wrist,end],[rad,rad*.88,rad*.69,rad*.47,rad*.24],5,.76)
        else if(!low)limb([origin,elbow,end],[rad,rad*.66,rad*.23],3)
        else if(spreading){
          // Keep a second section in the most visible low forks.
          if(i<2)limb([origin,elbow,end],[rad,rad*.64,.015],3)
          else limb([origin,end],[rad,.015],3)
        }
        const forks=spreading?4:kind===5?1:3
        for(let j=0;j<forks;j++){
          const b=a+(j-(forks-1)/2)*rand(.52,1.17)
          const from=kind===5?end:j===0?elbow:j===2&&spreading?wrist:end
          const out=offset(from,b,size*rand(.12,kind===5?.22:.54),size*rand(kind===1?.14:-.12,kind===5?.24:.56))
          if(!low&&kind===5)for(let h=0;h<4;h++)spray(origin,a+h*1.57,-.87,1.13,.98,7,.82,h*.78)
          if(!low)limb([from,out],[rad*.36,.01],3)
          const count=spreading?(kind===1?8:9):kind===5?11:6
          for(let k=0;k<count;k++){
            const dir=b+rand(-1.96,1.96),roll=rand(-1.36,1.36)
            let pitch=rand(-.56,1.23)
            if(kind===2||kind===5)pitch=rand(-1.55,kind===5?-.84:-.32)
            if(kind===4)pitch=rand(-.35,.49)
            if(kind===1)pitch=rand(.15,1.43)
            const length=size*rand(.51,kind===1?.92:1.01),light=rand(.78,1.19)*(.87+f*.2)
            const tile=kind===6?(k%3===0?13:0):kind===5?7:kind===1&&k%5===0?3:kind===0&&k%3===0?12:kind
            if(!low&&spreading&&k%6===0){
              const twig=offset(out,dir,length*.45*cos(pitch),length*.45*sin(pitch))
              limb([out,twig],[rad*.17,.005],3,.72)
            }
            if(!low||k<(spreading?(j===0||j===2||i<2?2:3):kind===5?5:2)){
              const scale=low?1.24:1
              const sheet=low&&spreading&&kind!==2?(tile===1?15:14):tile
              const anchor=kind===5&&k%2?elbow:low&&spreading&&k===0?from:out
              spray(anchor,dir,pitch,length*scale,length*(kind===5?.77:1.03)*scale,sheet,light*(low?.87:1),roll)
            }
          }
        }
      }
    }
  }else if(kind===8){
    for(let i=0;i<9;i++){
      const a=i*2.4,p=offset(root,a,rand(.12,.5),0),q=offset(p,a,rand(.24,1.61),rand(6.8,9))
      limb([p,q],[.053,.019],low?3:5,1.38)
      for(let j=0;j<14;j++){
        const o=mix(p,q,.29+.69*j/14),b=a+j*2.4
        const t=offset(o,b,.51,.36)
        if(!low)limb([o,t],[.016,.004],3)
        for(let k=0;k<3;k++){
          const angle=rand(-.53,1.1),dir=b+rand(-1,1),roll=rand(-1.6,1.6)
          if(!low||(!k&&j%2))spray(low?o:t,dir,angle,low?2:1.18,low?1.5:.93,6,.99,roll)
        }
      }
    }
  }else if(kind===10){
    for(let k=0;k<(low?2:5);k++){
      const d=low?.88:1.04
      if(!low)for(let i=0;i<4;i++)spray(offset(v(0,-.04,0),i*PI/2,.16,0),i*PI/2+k*.35,1.38,.94,.78,9,.77,k*.67)
      for(let j=0;j<4;j++){
        const a=j*PI/2
        for(let i=0;i<4;i++)spray(offset(v(0,k*.15-.06,0),a,rand(.34,.4),0).add(offset(v(),a+PI/2,(i-1.5)*.24+rand(-.04,.04),0)),a,rand(1.4,1.62),low?1.06:rand(.44,.52),.61,k%2?9:13,d,rand(-.67,.67))
      }
      for(let i=0;i<4;i++)spray(offset(v(0,.91,0),k*1.26,.18,0),i*PI/2,rand(-.1,.15),.38,.58,8,1,1.57)
    }
  }else{
    const flower=kind>=11
    for(let i=0;i<(flower?22:42);i++){
      const a=i*2.4,r=Math.sqrt(rand()),p=offset(v(),a,r*(flower?.133:.31),0)
      const length=H*(1.12-r*.25)*rand(.72,1.15)
      const angle=1.57-r*(flower?.24:.48)
      if(!low||i%3===0){
        if(!flower&&!low)limb([p,offset(p,a,.12,.42)],[.016,.005],3)
        if(flower){
          const o=offset(p,a,length*.59*cos(angle),length*.59*sin(angle))
          if(!low)limb([p,o],[.004,.002],3)
          spray(p,a,angle,length*.79,length*.52,kind===11?8:9,.9)
          for(let k=0;k<(low?1:2);k++)spray(o,a+k*PI/2,angle-.24,length*.32,length*.32,kind-1,1,0)
        }else for(let j=0;j<(low?1:3);j++)spray(p,a+j,angle-j*.16,length*(j?.58:1),length*.63*(low?1.37:1),8,1,j*.6)
      }
    }
  }
  let max=0,width=0
  for(const quad of faces)for(const p of quad){
    max=Math.max(max,p[1]);width=Math.max(width,Math.hypot(p[0],p[2]))
  }
  for(const p of new Set(faces.flat()))p[1]*=H/max
  return {faces,width:width*2.12,height:H*1.05}
}
export function treeModels(){
  return names.map((name,i)=>({name,full:grow(i,false),light:grow(i,true)}))
}

export async function treeAssets(files){
  // Premultiply before generating mips so sky holes cannot darken the edges.
  async function load(name){
    const img=await files['tree-'+name+'.webp']
    const tex=new T.Texture(img)
    tex.flipY=false;tex.anisotropy=4;tex.needsUpdate=true
    if(name==='bark')tex.wrapS=tex.wrapT=T.RepeatWrapping
    return tex
  }
  const [leaves,bark,geometry]=await Promise.all([load('leaves'),load('bark'),files.trees])
  const {specs,array}=geometry??treeGeometry()
  const modelsTex=new T.DataTexture(array,1024,array.length/4096,T.RGBAFormat,T.FloatType)
  modelsTex.needsUpdate=true
  return {specs,leaves,bark,modelsTex}
}
export function treeGeometry(){
  const models=treeModels()
  const floats=models.reduce((n,m)=>n+(m.full.faces.length+m.light.faces.length)*48,0)
  const array=new Float32Array(Math.ceil(floats/4096)*4096)
  let cursor=0
  const specs=models.map(({full,light})=>{
    function pack(model){
      const start=cursor/4
      let radius=0,low=0,high=0
      for(const face of model.faces)for(const p of face){
        if(p[10]>=0){
          const [x,y,s]=patch(p[10])
          p[8]=(x+2+p[8]*(s-4))/2048
          p[9]=(y+2+p[9]*(s-4))/2304
        }
        // Include the shader's widest crown, lean and maximum gust.
        radius=Math.max(radius,1.06*Math.hypot(p[0],p[2])+.025*Math.abs(p[1])+1.7*Math.abs(p[3]))
        low=Math.min(low,p[1]-.31*Math.abs(p[3]));high=Math.max(high,p[1]+.31*Math.abs(p[3]))
        array.set(p,cursor);cursor+=p.length
      }
      return {start,count:model.faces.length*2,radius,low,high}
    }
    return {width:full.width,height:full.height,levels:[pack(full),pack(light)]}
  })
  return {specs,array}
}

const vertexShader=`
${terrainVertex}
uniform sampler2D shapes;
uniform vec2 focus,cutoffs;
uniform float clock,depthOnly,reach;
attribute vec4 site;
attribute vec4 style;
varying vec3 world,wn,uvt;
varying vec3 colour;
varying vec2 coverage;
vec4 readVertex(int i){return texelFetch(shapes,ivec2(i&1023,i>>10),0);}
void main(){
  float dist=length(site.xz-focus);
  float a=smoothstep(cutoffs.x-4.,cutoffs.x,dist);
  float b=smoothstep(cutoffs.y-10.,cutoffs.y,dist);
  float tint=fract(sin(dot(site.xz,vec2(.39,.71)))*918.2);
  colour=mix(vec3(.79,.82,.92),vec3(1.08,.96,.81),tint);
  #if LEVEL == 2
    coverage=vec2(1.-b,1.-smoothstep(reach-26.,reach,dist));
    vec2 eye=normalize(cameraPosition.xz-site.xz+vec2(0.0001));
    float angle=atan(eye.x,eye.y)-style.w;
    float azimuth=mod(angle*1.27323954,8.);
    float page=floor(azimuth);
    vec2 corner=position.xy;
    world=site.xyz+site.w*vec3(eye.y*(corner.x-.5)*style.x,(corner.y-.025)*style.y,-eye.x*(corner.x-.5)*style.x);
    uvt=vec3((vec2(style.z,page+10.)+mix(vec2(.012),vec2(.988),vec2(corner.x,1.-corner.y)))/vec2(16.,18.),2.);
    wn=vec3(page,fract(azimuth),1.);
    if(depthOnly>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
  #else
    #if LEVEL == 0
      coverage=vec2(0.,1.-a);
    #else
      coverage=vec2(1.-a,1.-b);
    #endif
    // Pad each bucket to its longest mesh with degenerate triangles.
    if(float(gl_VertexID)>=style.y){gl_Position=vec4(2.,2.,2.,1.);return;}
    int i=int(style.x)+gl_VertexID*3;
    vec4 p=readVertex(i),n=readVertex(i+1),st=readVertex(i+2);
    mat2 rot=mat2(style.z,-style.w,style.w,style.z);
    p.xz=rot*p.xz;n.xz=rot*n.xz;
    wn=n.xyz;
    // Vary the crown spread and lean without breaking branch junctions.
    p.xz*=.96+.10*tint;
    p.xz+=vec2(.032,-.023)*p.y*(tint-.5);
    world=site.xyz+site.w*p.xyz;
    float wave=sin(dot(world.xz,vec2(.87,.48))+clock*1.67);
    float gust=sin(site.x*.43+site.z*.16+clock*.93);
    world.xz+=vec2(.83,.48)*site.w*(p.w*(wave+.62*gust)+.0027*p.y*gust);
    world.y+=.31*site.w*p.w*sin(3.7*clock+world.x);
    uvt=vec3(st.xy,step(0.,st.z));
    colour*=n.w;
  #endif
  world=drape(world);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const fragmentShader=`
#include <common>
${shadows}
${LENS}
#ifdef CITY_LIGHT
  ${lighting}
  uniform float night;
#else
  #include <lights_pars_begin>
#endif
uniform sampler2D leaves,bark;
uniform float depthOnly,sight;
uniform vec3 cityFog;
varying vec3 world,wn,uvt,colour;
varying vec2 coverage;
void main(){
  float hash=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if(hash<coverage.x||hash>=coverage.y||depthOnly<.5&&inWay(world,hash))discard;
  vec3 base;
  if(uvt.z>.5){
    vec2 st=uvt.xy;
    #if LEVEL == 2
      // Cross the seam between neighbouring viewpoints with independent noise.
      float turn=smoothstep(.41,.59,wn.y);
      vec2 dx=dFdx(st),dy=dFdy(st);
      if(fract(hash*17.13)<turn)st.y+=(wn.x>6.5?-7.:1.)/18.;
      vec4 tex=textureGrad(leaves,st,dx*.81,dy*.81);
    #else
      vec4 tex=texture(leaves,st,-.44);
    #endif
    #if LEVEL == 1
      if(tex.a<(depthOnly>.5?.54:.31))discard;
    #else
      if(tex.a<(depthOnly>.5?.59:.39))discard;
    #endif
    base=tex.rgb/tex.a;
    base=mix(base,vec3(dot(base,vec3(.25,.65,.10))),.13);
  }else base=texture(bark,uvt.xy).rgb*.65;
  if(depthOnly>.5){gl_FragColor=vec4(1.);return;}
  vec3 n=normalize(wn),eye=normalize(cameraPosition-world);
  float ndl=dot(n,sunDir);
  float transmission=pow(max(dot(-eye,sunDir),0.),3.);
  float diffuse=max(ndl,0.);
  if(uvt.z>.5)diffuse=.14+.76*diffuse+(.20+.44*transmission)*max(-ndl,0.);
  float block=0.;
  #if LEVEL != 2
    block=cityShade(world,n);
  #else
    diffuse=.39;n=vec3(0.,.37,0.);
  #endif
  #ifdef CITY_LIGHT
    vec3 albedo=sRGBTransferEOTF(vec4(base*colour,1.)).rgb;
    vec3 fill=bounce*(.84+.21*n.y)*(1.-.12*block);
    vec3 c=albedo*(fill+direct*(1.-block)*diffuse+localLight(world,n,night));
    gl_FragColor=vec4(aerial(c,world,length(world-cameraPosition),sight,cityFog),1.);
  #else
  vec3 sky=vec3(.78,.82,.88),sun=vec3(1.,.84,.61)*sunPower;
  #if NUM_HEMI_LIGHTS > 0
    vec3 hemi=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,.62+.31*n.y);
    sky=.71*sqrt(hemi);
  #endif
  #if NUM_DIR_LIGHTS > 0
    sun=directionalLights[0].color*vec3(.26,.25,.235);
  #endif
  vec3 c=base*colour*(sky*(1.-.18*block*sunPower)+sun*(1.-block)*diffuse);
  c=c*(1.+c*.42)/(1.+c*.58);
  float h=length(world-cameraPosition)/sight;
  gl_FragColor=vec4(mix(c,cityFog,clamp(.4*h+smoothstep(.29,1.,h)*.8,0.,1.)),1.);
  #endif
}`

// Bound each model on the same grid as the terrain vertex shader. A
// triangulated height field has no extrema between its grid vertices.
function treeBox(t,model){
  const {x,z,s,y}=t,r=s*model.radius+.12
  let min=Infinity,max=-Infinity
  for(let i=Math.floor((x-r)/STEP);i<=Math.ceil((x+r)/STEP);i++)
    for(let j=Math.floor((z-r)/STEP);j<=Math.ceil((z+r)/STEP);j++){
      const h=rise(i*STEP,j*STEP)
      min=Math.min(min,h);max=Math.max(max,h)
    }
  const box=new T.Box3()
  box.min.set(x-r,y+min+s*model.low-.12,z-r)
  box.max.set(x+r,y+max+s*model.high+.12,z+r)
  return box
}
function treeCulling(b,scene){
  const {mesh,buffer,level}=b
  mesh.geometry.boundingSphere=new T.Sphere()
  // Distant silhouettes never cast. Keep them in a single static draw.
  if(level===2){mesh.intersectsFrustum=()=>!scene.overrideMaterial;return}
  const input=b.input=new Float32Array(buffer.array.length),boxes=b.boxes=[]
  const slots=b.slots=new Int32Array(input.length/8),range={start:0,count:0}
  mesh.intersectsFrustum=frustum=>{
    let count=0,changed=false
    for(let k=0;k<b.n;k++)if(frustum.intersectsBox(boxes[k])){
      if(slots[count]!==k){
        slots[count]=k;changed=true
        for(let j=0;j<8;j++)buffer.array[count*8+j]=input[k*8+j]
      }
      count++
    }
    mesh.geometry.instanceCount=count
    if(changed){
      range.count=count*8;buffer.updateRanges[0]=range;buffer.updateRanges.length=1;buffer.needsUpdate=true
    }
    return count>0
  }
}

// A few indexed instanced draws cover all species. A vertex texture lets each
// instance pick its own model, without requiring WEBGL_multi_draw on phones.
export function createTrees(scene,assets,uniforms,small){
  const {specs,leaves,bark,modelsTex}=assets
  const clock={value:0},focus=new T.Vector2(),cutoffs=new T.Vector2()
  const reach=small?430:600,budget=small?110000:220000
  const batches=[],byLevel=[[],[],[]]
  const limits=small?[[280,1650,2450],[102,260,340],[2]]:[[280,504,1650,2100,2450],[32,102,180,260,284,340],[2]]
  for(const [level,sizes] of limits.entries()){
    const cityLight=!!uniforms.direct
    const mat=new T.ShaderMaterial({lights:!cityLight,side:T.DoubleSide,defines:{LEVEL:level,CITY_LIGHT:cityLight},vertexShader,fragmentShader,
      uniforms:{...terrainUniforms,...(cityLight?{}:T.UniformsUtils.clone(T.UniformsLib.lights)),...uniforms,clock,focus:{value:focus},cutoffs:{value:cutoffs},
        shapes:{value:modelsTex},leaves:{value:leaves},bark:{value:bark},depthOnly:{value:0},lens:uniforms.lens??{value:new T.Vector4()},reach:{value:reach},sunDepth:{value:null},wideDepth:{value:null}}})
    // Keep the actual cutout shader in sunlight.js's override pass. Unbind
    // the sampled depth attachment while it is the active render target.
    mat.allowOverride=false
    mat.onBeforeRender=(_renderer,group)=>{
      const depth=!!group.overrideMaterial
      mat.uniforms.depthOnly.value=+depth
      mat.uniforms.sunDepth.value=depth?null:uniforms.sunDepth.value
      mat.uniforms.wideDepth.value=depth?null:uniforms.wideDepth?.value
    }
    for(const size of sizes){
      const geo=new T.InstancedBufferGeometry(),idx=[]
      const pos=new Float32Array(size*6)
      for(let i=0;i<size*2;i+=4)idx.push(i,i+1,i+2,i,i+2,i+3)
      pos.set([0,0,0,1,0,0,1,1,0,0,1,0])
      geo.setIndex(idx)
      geo.setAttribute('position',new T.BufferAttribute(pos,3))
      const buffer=new T.InstancedInterleavedBuffer(new Float32Array(Math.floor(budget/size)*8),8)
      buffer.setUsage(T.DynamicDrawUsage)
      geo.setAttribute('site',new T.InterleavedBufferAttribute(buffer,4,0))
      geo.setAttribute('style',new T.InterleavedBufferAttribute(buffer,4,4))
      const mesh=new T.Mesh(geo,mat)
      mesh.matrixAutoUpdate=false;mesh.visible=false;scene.add(mesh)
      const batch={mesh,buffer,size,level,n:0,range:{start:0,count:0}}
      treeCulling(batch,scene)
      byLevel[level].push(batch);batches.push(batch)
    }
  }
  const kinds=specs.map(({levels,width,height},i)=>({i,width,height,models:levels.map(({start,count,radius,low,high},level)=>{
    const batch=byLevel[level].find(b=>b.size>=count)
    if(!batch)throw Error('Tree exceeds draw bucket '+names[i])
    return {start,count,batch,radius,low,high}
  })}))
  const tiles=new Map(),last=new T.Vector2(Infinity,Infinity)
  const rings=Array.from({length:Math.ceil((reach+3)/2)+1},()=>[])
  const costs=new Int32Array(rings.length*2)
  let dirtyKey=0,summary={}
  function loadTile(i,j,source){
    const tile=[]
    for(const [x,z,name,s=1,a=0,y=0] of source(i,j)){
      const kind=kinds[names.indexOf(name)]
      if(kind)tile.push({x,z,s,a,y,kind,C:cos(a),S:sin(a)})
    }
    return {i,j,tile}
  }
  function emit(b,t,x,y,z,w){
    if(b.boxes){
      const boxes=t.boxes??=[]
      b.boxes[b.n]=boxes[b.level]??=treeBox(t,t.kind.models[b.level])
    }
    const arr=b.input??b.buffer.array,i=b.n++*8
    arr[i]=t.x;arr[i+1]=t.y;arr[i+2]=t.z;arr[i+3]=t.s
    arr[i+4]=x;arr[i+5]=y;arr[i+6]=z;arr[i+7]=w
  }
  function update(p,camera,dt,source){
    clock.value+=dt
    focus.set(p[0],p[1])
    if(last.distanceToSquared(focus)<4)return false
    last.copy(focus)
    const px=p[0],pz=p[1],range=reach+3
    costs.fill(0)
    for(const ring of rings)ring.length=0
    for(const [key,{i,j}] of tiles)if(Math.abs(i*64+32-px)>range+98||Math.abs(j*64+32-pz)>range+98)tiles.delete(key)
    for(let i=Math.floor((px-range)/64);i<=Math.floor((px+range)/64);i++){
      for(let j=Math.floor((pz-range)/64);j<=Math.floor((pz+range)/64);j++){
        const dx=Math.max(0,Math.abs(i*64+32-px)-32),dz=Math.max(0,Math.abs(j*64+32-pz)-32)
        if(dx*dx+dz*dz>range*range)continue
        const key=i+','+j
        let cell=tiles.get(key)
        if(!cell){cell=loadTile(i,j,source);tiles.set(key,cell)}
        for(const t of cell.tile){
          const x=px-t.x,z=pz-t.z,d=x*x+z*z
          if(d>=range*range)continue
          const k=Math.floor(Math.sqrt(d)*.5)
          rings[k].push(t)
          if(k<70){
            costs[k*2]+=t.kind.models[0].batch.size
            costs[k*2+1]+=t.kind.models[1].batch.size
          }
        }
      }
    }
    // In dense woods shorten the two fades first and keep a reserve for
    // distant silhouettes. Include a two-metre motion guard on both sides.
    function fit(level,start,end,room){
      for(let k=start;k<end;k++)if((room-=costs[k*2+level])<0)return k
      return end
    }
    const full=fit(0,0,small?18:25,budget*.46),midStart=Math.max(0,full-4)
    const mid=fit(1,midStart,small?52:69,budget*.36),farStart=Math.max(0,mid-7)
    cutoffs.set(full*2-2,mid*2-2)
    for(const b of batches)b.n=0
    let total=0,key=0
    for(let level=0;level<2;level++){
      const end=level===0?full:mid
      for(let k=level===0?0:midStart;k<end;k++)for(const t of rings[k]){
        const {start,batch,count}=t.kind.models[level]
        total+=batch.size
        emit(batch,t,start,count*2,t.C,t.S)
        if(k<32)key=(key+Math.imul(1+level,((t.x*9173+t.z*7919)|0)+1))|0
      }
    }
    const far=byLevel[2][0]
    outer:for(let k=farStart;k<rings.length;k++)for(const t of rings[k]){
      if(total+2>budget)break outer
      emit(far,t,t.kind.width,t.kind.height,t.kind.i,t.a);total+=2
    }
    const counts=[0,0,0]
    let calls=0
    for(const {mesh,level,n,buffer,slots,range} of batches){
      mesh.visible=n>0
      if(!n)continue
      if(slots)slots.fill(-1)
      else{
        mesh.geometry.instanceCount=n
        range.count=n*8;buffer.updateRanges[0]=range;buffer.updateRanges.length=1;buffer.needsUpdate=true
      }
      calls++;counts[level]+=n
    }
    summary={calls,triangles:total,counts,tiles:tiles.size,ranges:[cutoffs.x,cutoffs.y,reach]}
    const changed=key!==dirtyKey
    dirtyKey=key
    return changed
  }
  return {update,stats:()=>summary}
}
