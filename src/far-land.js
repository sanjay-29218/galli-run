import * as T from 'three'
import {gunzipSync} from 'fflate'
import {air} from './range/air.js'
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
  const map=new Uint8Array(count*4)
  let rng=146
  for(let k=0;k<count;k++){
    map[k*4]=Math.max(0,Math.min(255,128+noise[k]*299))
    map[k*4+1]=raw[k]
    map[k*4+2]=raw[count+k]
    map[k*4+3]=(rng=Math.imul(1664525,rng)+1013904223)>>>24
  }
  const tex=new T.DataTexture(map,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.needsUpdate=true
  return tex
}

// Only the land term survives at the stream boundary. Use identical world
// coordinates, haze and lighting on the last city tile and on the relief (src/range/look.js).
export const landColour=`
float surveyMargin(vec2 p){
  vec2 edge=min(p-vec2(-3649.,-4876.),vec2(13216.,6206.)-p);
  return min(min(edge.x,edge.y),max(6805.-p.x,min(p.y-1219.,5430.-p.y)));
}
uniform sampler2D vapour;
uniform float rainfall,afterDark;
${air}
// Fields, woods, farms and towns without light. lamps: what burns there after dark.
// trace: how open, how wet the ground is, for the mist.
vec3 country(vec3 p,vec3 normal,float dist,out vec3 lamps,out vec2 trace){
  vec2 uv=(p.xz-vec2(4800.,512.))/vec2(20480.,16384.)+.5;
  vec2 census=textureLod(vapour,uv,0.).gb;
  #ifdef WILD
  float border=1.;census=vec2(0.);
  #else
  float border=1.-smoothstep(-560.,330.,surveyMargin(p.xz));
  #endif
  float detail=max(0.,log2(max(1.,dist/3250.)));
  vec2 cover=textureLod(vapour,p.xz*.00014,0.).ra;
  vec2 block=mat2(.91,-.42,.42,.91)*p.xz;
  vec2 roof=textureLod(vapour,block*.00040,detail).ra;
  vec2 parcel=textureLod(vapour,p.xz*.00024,detail).ra;
  float green=cover.x+.44*(roof.x-.5);
  float woods=smoothstep(20.,400.,p.y+300.*(green-.48)+260.*(parcel.x-.5)+190.*(parcel.y-.5)+640.*(1.-normal.y));
  woods=smoothstep(.12+.26*roof.y,.62+.26*roof.y,woods);
  float urban=mix(census.x,.20*smoothstep(.42,.74,.98-green),border)*(1.-woods);
  #ifdef LOW
  float crowns=.5;
  #else
  float crowns=textureLod(vapour,p.xz*.0011,max(0.,log2(max(1.,dist/1100.)))).a;
  #endif
  vec3 forest=mix(vec3(.020,.036,.026),vec3(.066,.092,.043),smoothstep(.25,.75,.6*roof.x+.4*parcel.x));
  forest*=.62+.76*crowns;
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
  field=mix(field,vec3(.128,.128,.050),.25+.45*smoothstep(1200.,7500.,dist));
  float bench=fract(p.y/11.+.5*parcel.x);
  float slopes=smoothstep(.004,.03,1.-normal.y)*(1.-smoothstep(2500.,6500.,dist));
  field*=1.-.34*slopes*smoothstep(.62,.78,bench)*(1.-smoothstep(.86,1.,bench));
  #ifndef LOW
  if(dist<6000.){
  vec2 farm=p.xz/24.;
  float home=step(.955,textureLod(vapour,(floor(farm)+.5)/256.,0.).a)*(1.-smoothstep(2600.,6000.,dist));
  vec2 yard=abs(fract(farm)-.5);
  field=mix(field,mix(vec3(.36,.30,.25),vec3(.30,.13,.08),step(.5,roof.y)),home*(1.-smoothstep(.12,.17,max(yard.x,yard.y))));
  }
  #endif
  vec3 town=mix(vec3(.079,.064,.06),vec3(.285,.231,.191),.53*roof.y+.47*parcel.y);
  vec3 land=mix(mix(field,forest,woods),town,min(1.,1.55*urban));
  land*=.68+.49*cover.x+.32*(roof.y-.5);
  lamps=vec3(1.,.56,.25)*(smoothstep(.857,.989,roof.y)*smoothstep(.47,.71,cover.y)*urban*1.45*border);
  // Streets too far to draw still glow between the roofs.
  lamps+=vec3(.15,.092,.044)*(urban*(.35+1.5*parcel.y*roof.y)*mix(1.,.5,smoothstep(900.,5500.,dist)));
  trace=vec2(green,census.y*(1.-border));
  return land;
}
vec3 valley(vec3 p,vec3 normal,vec3 haze,float dist){
  vec3 lamps;vec2 trace;
  vec3 land=country(p,normal,dist,lamps,trace)*(bounce+direct*max(0.,dot(normal,solarDir)))+lamps*afterDark;
  vec4 way=airBetween(p.y,dist,(p-cameraPosition)/max(.01,dist),haze,.4+.7*trace.x+.8*trace.y);
  return land*way.a+way.rgb;
}`
