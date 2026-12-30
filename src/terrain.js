/*city*/import {levelCourts} from './pokhara/terraces.js'
/*end*/import {DataTexture,RGBAFormat,FloatType} from 'three'
import {gunzipSync} from 'fflate'

// Coordinates and encoding match scripts/terrain.py. #flat for play, ?flat#qa
// for probes. Source-only tools that don't bundle the raster stay flat too.
/*city*/import {pokhara} from './city.js'
/*end*/const W=/*city*/globalThis.POKHARA?pokhara.terrain[0]:/*end*/568,D=/*city*/globalThis.POKHARA?pokhara.terrain[1]:/*end*/384,X=/*city*/globalThis.POKHARA?pokhara.terrain[2]:/*end*/-4352,Z=/*city*/globalThis.POKHARA?pokhara.terrain[3]:/*end*/-5504
export const STEP=32
export const terrainOn=(typeof TERRAIN!=='undefined'||Boolean(globalThis.galliHasTerrain))&&globalThis.location?.hash!=='#flat'&&!new URLSearchParams(globalThis.location?.search).has('flat')
const heights=new Float32Array(W*D)
function buildTerrain(raw){
  const rows=new DataView(raw.buffer,raw.byteOffset),steps=/*city*/globalThis.POKHARA?new Int16Array(raw.buffer,raw.byteOffset+2*D,(W-1)*D):/*end*/new Int8Array(raw.buffer,raw.byteOffset+2*D)
  for(let j=0,k=0;j<D;j++){
    let h=rows.getInt16(2*j,true)
    for(let i=0;i<W;i++)heights[j*W+i]=(i?h+=steps[k++]:h)/32
  }
/*city*/  if(globalThis.POKHARA)levelCourts(heights,pokhara.terrain,STEP,rise)
/*end*/  // One unfiltered float texel per cell. Store the two plane equations
  // together. Ordinary bilinear interpolation would curve across the
  // diagonal, putting the road and ground on different surfaces.
  const cells=new Float32Array(4*(W-1)*(D-1))
  for(let j=0,k=0;j<D-1;j++)for(let i=0;i<W-1;i++){
    const n=j*W+i,h=heights[n],a=heights[n+1]-h,b=heights[n+W]-h
    cells[k++]=h;cells[k++]=a;cells[k++]=b;cells[k++]=heights[n+W+1]-h-a-b
  }
  const map=new DataTexture(cells,W-1,D-1,RGBAFormat,FloatType)
  map.needsUpdate=true
  return map
}
function unpack(){
  return buildTerrain(gunzipSync(Uint8Array.from(atob(TERRAIN),c=>c.charCodeAt(0))))
}
export const terrainUniforms={terrainMap:{value:terrainOn&&typeof TERRAIN!=='undefined'?unpack():null},eyeRise:{value:0}}
export function initTerrain(raw){
  if(!terrainOn||terrainUniforms.terrainMap.value||!raw)return
  terrainUniforms.terrainMap.value=buildTerrain(raw)
}
export function rise(x,z){
  if(!terrainOn)return 0
  const u=Math.min(W-1,Math.max(0,(x-X)/STEP)),v=Math.min(D-1,Math.max(0,(z-Z)/STEP))
  const i=Math.min(W-2,u|0),j=Math.min(D-2,v|0),a=u-i,b=v-j,n=j*W+i
  return heights[n]*(1-Math.max(a,b))+heights[n+W+1]*Math.min(a,b)+
    (a>b?heights[n+1]*(a-b):heights[n+W]*(b-a))
}
// Water, lawns and paths lie one to five centimetres over the ground. Far away depth
// cannot part them, so what lies higher is moved a few depth steps nearer: nothing one
// could see up close, however large its triangles are (the airport's reach kilometres).
export const partLayers=`
float nearer(float height){
  // Not in the sun's view: three leaves isOrthographic unset for depth materials.
  return projectionMatrix[2][3]==0.?0.:clamp(height,0.,.05)*6e-5;
}
`
export const terrainVertex=partLayers+`
varying float groundRise;
${terrainOn?`
uniform highp sampler2D terrainMap;
float elevation(vec2 p){
  vec2 size=vec2(textureSize(terrainMap,0));
  vec2 uv=clamp((p-vec2(${X}.,${Z}.))/${STEP}.,vec2(0.),size);
  vec2 cell=min(floor(uv),size-1.),f=uv-cell;
  return dot(texelFetch(terrainMap,ivec2(cell),0),vec4(1.,f,min(f.x,f.y)));
}`:'float elevation(vec2 p){return 0.;}'}
vec3 drape(vec3 p){
  groundRise=elevation(p.xz);
  p.y+=groundRise;
  return p;
}
`
// Three's standard materials and the override depth material share this
// transform, after skinning and instance placement.
export function projectTerrain(shader){
  Object.assign(shader.uniforms,terrainUniforms)
  shader.vertexShader=terrainVertex+'varying vec3 actualWorld;\n'+shader.vertexShader
    .replace('#include <project_vertex>',`
      vec4 site=vec4(transformed,1.);
      #ifdef USE_BATCHING
        site=batchingMatrix*site;
      #endif
      #ifdef USE_INSTANCING
        site=instanceMatrix*site;
      #endif
      actualWorld=drape((modelMatrix*site).xyz);
      vec4 mvPosition=viewMatrix*vec4(actualWorld,1.);
      gl_Position=projectionMatrix*mvPosition;
      gl_Position.z-=nearer(.05)*gl_Position.w;`)
    .replace('vec4 mvPosition = modelViewMatrix[ 3 ];','vec4 mvPosition=viewMatrix*vec4(drape(modelMatrix[3].xyz),1.);')
}

// Clip a convex polygon to the same grid planes as rise(), interpolating
// extra attributes (height, UV) at cuts. Split whole road pieces before
// triangulation so the long fan edges need no extra vertices.
export function facets(poly,emit,axis=0){
  if(!terrainOn||axis===3){emit(poly);return}
  const coord=axis===2?p=>p[0]-p[1]:p=>p[axis]
  let lo=Infinity,hi=-Infinity
  for(const p of poly){const v=coord(p);lo=Math.min(lo,v);hi=Math.max(hi,v)}
  for(let cut=(Math.floor((lo+1e-7)/STEP)+1)*STEP;cut<hi-1e-7;cut+=STEP){
    const left=[],right=[]
    let p=poly[poly.length-1],a=coord(p)-cut
    for(const q of poly){
      const b=coord(q)-cut
      if(a*b<0){
        const t=a/(a-b),r=p.map((v,i)=>v+(q[i]-v)*t)
        left.push(r);right.push(r)
      }
      if(b<=0)left.push(q)
      if(b>=0)right.push(q)
      p=q;a=b
    }
    if(left.length>2)facets(left,emit,axis+1)
    poly=right
    if(poly.length<3)return
  }
  facets(poly,emit,axis+1)
}
