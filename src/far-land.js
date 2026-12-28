import * as T from 'three'
import {gunzipSync} from 'fflate'
import packed from './far-heights.js'

// Clouds, the distribution of buildings, floodplain mask and roof variation
// share a sampler. The full street material has no spare texture units.
export function valleyGrid(noise){
  const n=256,count=n*n
  let raw
  if(packed){
    const compressed=atob(packed),bytes=new Uint8Array(compressed.length)
    for(let i=0;i<bytes.length;i++)bytes[i]=compressed.charCodeAt(i)
    raw=gunzipSync(bytes)
  }else raw=globalThis.galliPack?.farHeights
  const map=new Uint8Array(count*4),heights=new Int16Array(raw.buffer,raw.byteOffset,count)
  let rng=146
  for(let k=0;k<count;k++){
    if(k%n)heights[k]+=heights[k-1]
    map[k*4]=Math.max(0,Math.min(255,128+noise[k]*299))
    map[k*4+1]=raw[count*2+k]
    map[k*4+2]=raw[count*3+k]
    map[k*4+3]=(rng=Math.imul(1664525,rng)+1013904223)>>>24
  }
  const tex=new T.DataTexture(map,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.needsUpdate=true
  const step=matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)<560?2:1
  const size=Math.min(255,n/step),vertices=new Float32Array(size*size*3),indices=new Uint16Array((size-1)**2*6)
  const axis=i=>128*i+Math.sign(i)*5*Math.max(0,Math.abs(i)-80)**2
  for(let j=0,k=0;j<size;j++)for(let i=0;i<size;i++){
    const a=j*size+i
    vertices[a*3]=axis(i*step-128)
    vertices[a*3+1]=heights[(j*n+i)*step]
    vertices[a*3+2]=axis(j*step-128)
    if(i&&j){
      indices[k++]=a-size-1;indices[k++]=a-1;indices[k++]=a
      indices[k++]=a;indices[k++]=a-size;indices[k++]=a-size-1
    }
  }
  // Central differences work across the change in spacing, without a
  // second traversal of all the triangles on startup.
  const normals=new Float32Array(vertices.length)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=3*(j*size+i)
    const a=i>0?k-3:k,b=i<size-1?k+3:k
    const c=j>0?k-size*3:k,d=j<size-1?k+size*3:k
    normals[k]=(vertices[a+1]-vertices[b+1])/(vertices[b]-vertices[a])
    normals[k+1]=1
    normals[k+2]=(vertices[c+1]-vertices[d+1])/(vertices[d+2]-vertices[c+2])
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(vertices,3))
  geometry.setAttribute('normal',new T.BufferAttribute(normals,3))
  geometry.setIndex(new T.BufferAttribute(indices,1))
  return {geometry,tex}
}

// Only the land term survives at the stream boundary. Use identical world
// coordinates, haze and lighting on the last city tile and on the DEM.
export const landColour=`
float surveyMargin(vec2 p){
  vec2 edge=min(p-vec2(-3649.,-4876.),vec2(13216.,6206.)-p);
  return min(min(edge.x,edge.y),max(6805.-p.x,min(p.y-1219.,5430.-p.y)));
}
uniform sampler2D vapour;
uniform float rainfall,afterDark;
vec3 valley(vec3 p,vec3 normal,vec3 haze,float dist){
  vec3 view=(p-cameraPosition)/max(.01,dist);
  float toward=max(0.,dot(view,solarDir));
  vec2 uv=(p.xz-vec2(4800.,512.))/vec2(20480.,16384.)+.5;
  vec2 census=textureLod(vapour,uv,0.).gb;
  float border=1.-smoothstep(-560.,330.,surveyMargin(p.xz));
  float detail=max(0.,log2(max(1.,dist/3250.)));
  vec2 cover=textureLod(vapour,p.xz*.00014,0.).ra;
  vec2 block=mat2(.91,-.42,.42,.91)*p.xz;
  vec2 roof=textureLod(vapour,block*.00040,detail).ra;
  vec2 parcel=textureLod(vapour,p.xz*.00024,detail).ra;
  float green=cover.x+.44*(roof.x-.5);
  float woods=smoothstep(95.,370.,p.y+315.*(green-.48)+720.*(1.-normal.y));
  float urban=mix(census.x,.55*smoothstep(.30,.68,.98-green),border)*(1.-woods);
  vec3 forest=mix(vec3(.017,.034,.038),vec3(.059,.094,.056),smoothstep(.31,.71,roof.x));
  // Long strips of paddy follow different bearings on each hillside.
  // Offset adjacent strips by half a plot and soften their banks before
  // the strips become too narrow for the projected pixel footprint.
  vec2 strip=mix(block,vec2(-block.y,block.x),step(.5,cover.x)) / vec2(23.,47.);
  strip+=vec2(1.7*cover.x,2.4*parcel.x);
  strip.y+=.5*mod(floor(strip.x),2.);
  float bank=max(.035,min(.48,dist*.000052));
  vec2 plot=floor(strip)+.5+smoothstep(vec2(1.-bank),vec2(1.+bank),fract(strip))
    -smoothstep(vec2(1.-bank),vec2(1.+bank),1.-fract(strip));
  float seed=textureLod(vapour,plot/256.,detail).a;
  float crop=.70*seed+.20*cover.y+.10*parcel.x;
  vec3 field=mix(vec3(.054,.093,.025),vec3(.224,.178,.041),smoothstep(.28,.67,crop));
  field=mix(field,vec3(.153,.085,.046),smoothstep(.68,.80,crop));
  vec3 town=mix(vec3(.079,.064,.06),vec3(.285,.231,.191),.53*roof.y+.47*parcel.y);
  vec3 land=mix(mix(field,forest,woods),town,min(1.,1.55*urban));
  float light=max(0.,dot(normal,solarDir));
  land*=(bounce+direct*light)*(.68+.49*cover.x+.32*(roof.y-.5));
  float lamps=smoothstep(.857,.989,roof.y)*smoothstep(.47,.71,cover.y)*urban;
  land+=vec3(1.,.52,.19)*afterDark*lamps*1.45;
  float clean=max(0.,damp-rainfall);
  float extinction=(1.-.33*clean)*(.000185+.00063*rainfall+.0025*mist*mist);
  float high=smoothstep(100.,1050.,p.y);
  float amount=1.-exp(-dist*extinction*(1.-.54*high));
  vec3 air=horizonTint(haze,view)*mix(vec3(.20,.275,.394),vec3(.37,.46,.58),high);
  float low=(1.-smoothstep(.04,.42,solarDir.y))*smoothstep(-.16,.04,solarDir.y);
  air*=mix(vec3(1.),vec3(1.23,.87,.66),low*(.41+.59*toward));
  air*=1.+.4*toward*toward;
  air*=1.-.64*afterDark;
  air=mix(air,haze*vec3(.58,.64,.69),rainfall*(1.-.85*afterDark));
  air=mix(air,haze,smoothstep(.18,.94,mist));
  // Morning inversion over the mapped riverbeds, below the hilltops.
  // Project onto the equatorial plane for a 05:30–08:00 window even as
  // the live clock changes solar declination with the seasons.
  float hour=normalize(vec2(solarDir.x,dot(solarDir.yz,vec2(.465,.885)))).y;
  float dawn=smoothstep(-.15,.025,hour)*(1.-smoothstep(.21,.47,hour))*step(0.,solarDir.x);
  float veil=dawn*census.y*(1.-border)*(1.-rainfall)*(.33+.56*green);
  return mix(mix(land,air,amount),haze,.236*veil);
}`

export function farLand(scene,geometry,u,horizon){
  const material=new T.ShaderMaterial({
    uniforms:u,
    vertexShader:`
      varying vec3 site,slope;
      void main(){
        site=position;slope=normal;
        vec3 p=position;
        float r=length(p.xz-cameraPosition.xz);
        // Keep the coarse surface beneath the close, fully draped ground.
        p.y-=max(0.,p.y-cameraPosition.y+15.)*(1.-smoothstep(100.,420.,r));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        // Depth is reserved behind the city, preserving order among hills
        // without extending the main camera or sacrificing street precision.
        gl_Position.z=gl_Position.w-.05;
      }`,
    fragmentShader:`
      ${horizon}
      varying vec3 site,slope;
      uniform vec3 fogColor,direct,bounce;
      uniform float damp,mist;
      ${landColour}
      void main(){
        gl_FragColor=vec4(valley(site,normalize(slope),fogColor,length(site-cameraPosition)),1.);
      }`})
  const mesh=new T.Mesh(geometry,material)
  // Keep one draw, but don't feed the GPU the half of the valley behind
  // us. The shader replaces clip z, so only the four side planes apply.
  // Index runs retain the DEM's original order and change at tile edges.
  const index=geometry.index,source=index.array.slice(),pos=geometry.attributes.position
  const size=Math.sqrt(pos.count),chunks=[],step=16,point=new T.Vector3()
  for(let z=0;z<size-1;z+=step){
    const row=[]
    for(let x=0;x<size-1;x+=step){
      const end=Math.min(x+step,size-1),bounds=new T.Box3()
      for(let j=z;j<=Math.min(z+step,size-1);j++)for(let i=x;i<=end;i++)
        bounds.expandByPoint(point.fromBufferAttribute(pos,j*size+i))
      row.push({x,end,bounds,low:bounds.min.y,visible:true})
    }
    chunks.push(row)
  }
  const frustum=new T.Frustum(),matrix=new T.Matrix4()
  index.setUsage(T.DynamicDrawUsage)
  mesh.onBeforeRender=(_r,_scene,camera)=>{
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    let changed=false
    for(const row of chunks)for(const c of row){
      const {min,max}=c.bounds
      min.y=Math.min(c.low,camera.position.y-15)
      let visible=true
      for(let i=0;i<4;i++){
        const plane=frustum.planes[i],n=plane.normal
        point.set(n.x<0?min.x:max.x,n.y<0?min.y:max.y,n.z<0?min.z:max.z)
        if(plane.distanceToPoint(point)<-1){visible=false;break}
      }
      if(visible!==c.visible){c.visible=visible;changed=true}
    }
    if(!changed)return
    let count=0
    for(let z=0;z<size-1;z++){
      const start=z*(size-1)
      for(const c of chunks[Math.floor(z/step)])if(c.visible){
        index.array.set(source.subarray((start+c.x)*6,(start+c.end)*6),count)
        count+=(c.end-c.x)*6
      }
    }
    geometry.setDrawRange(0,count)
    index.clearUpdateRanges();index.addUpdateRange(0,count);index.needsUpdate=true
  }
  mesh.frustumCulled=false;mesh.renderOrder=93
  scene.add(mesh)
}
