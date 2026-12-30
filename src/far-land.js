import * as T from 'three'
import {gunzipSync} from 'fflate'
/*city*/import {pokharaLand} from './pokhara/green.js'
/*end*/import {air} from './range/air.js'
import packed from './far-heights.js'
import {LAND,vec,num} from './land-tone.js'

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
/*city*/  // Pokhara: 128 and more are roofs, less than 128 are the mapped woods, for every material.
  if(globalThis.POKHARA){
    const cover=globalThis.galliPack?.cover
    for(let k=0;k<count;k++){
      let wood=0
      if(cover)for(let b=0;b<4;b++)for(let a=0;a<4;a++){
        const i=((k%n)*80+a*20+10-5440+6016)>>3,j=((k/n|0)*64+b*16+8-7680+8192)>>3
        if(i>=0&&j>=0&&i<1792&&j<2176&&cover[4*(i+j*1792)+3]>200)wood++
      }
      const roofs=map[k*4+1]
      map[k*4+1]=roofs>25?128+(roofs>>1):Math.max(0,128+(roofs>>1)-wood*8)
    }
  }
/*end*/  const tex=new T.DataTexture(map,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.needsUpdate=true
  return tex
}

// Only the land term survives at the stream boundary. Use identical world
// coordinates, haze and lighting on the last city tile and on the relief (src/range/look.js).
export const landColour=`
float surveyMargin(vec2 p){
  /*city*/${globalThis.POKHARA?'vec2 rim=min(p-vec2(-5743.,-7802.),vec2(8001.,8821.)-p);return min(rim.x,rim.y);':''}/*end*/vec2 edge=min(p-vec2(-3649.,-4876.),vec2(13216.,6206.)-p);
  return min(min(edge.x,edge.y),max(6805.-p.x,min(p.y-1219.,5430.-p.y)));
}
uniform sampler2D vapour;
uniform float rainfall,afterDark;
${air}
#ifdef PLAN
// The map of src/far-map.js.
uniform highp sampler2DArray scans;
uniform vec4 planAt;
uniform vec3 planOf;
vec3 planned(vec2 g,vec2 over,vec2 deep,bool flat1){
  vec2 q=(g-planAt.xy)*planAt.z,s=floor(q);
  if(s.x<0.||s.y<0.||s.x>=planAt.w||s.y>=planOf.y)return vec3(0.);
  // Sheets lie side by side: stay half a dot inside one, at the size read.
  float rim=min(.25,.5*max(1./512.,max(length(over),length(deep))*planAt.z));
  vec3 at=vec3(clamp(q-s,rim,1.-rim),planOf.x+s.x+planAt.w*s.y);
  #ifndef FLATREAD
  if(!flat1)return textureGrad(scans,at,over*planAt.z,deep*planAt.z).rgb;
  #endif
  float size=max(0.,.5*log2(length(over)*length(deep)*planAt.z*planAt.z*262144.));
  #ifdef FLATREAD
  size=floor(size+.5); // one level of the map instead of two
  #endif
  return textureLod(scans,at,size).rgb;
}
#endif
/*city*/${globalThis.POKHARA?pokharaLand:`/*end*/// Fields, woods, farms and towns without light. lamps: what burns there after dark.
// trace: how open, how wet the ground is, for the mist.
vec3 country(vec3 p,vec3 normal,float dist,out vec3 lamps,out vec2 trace){
  vec2 uv=(p.xz-vec2(4800.,512.))/vec2(20480.,16384.)+.5;
  vec2 census=textureLod(vapour,uv,0.).gb;
  #ifdef WILD
  float border=1.;census=vec2(0.);
  #else
  float border=1.-smoothstep(-560.,330.,surveyMargin(p.xz));
  #endif
  // One dot covers this many metres of ground, and far more along the view than
  // across it. Whatever is smaller melts into its mean instead of glittering.
  vec3 look=p-cameraPosition;
  float across=dist*.0011,along=across/max(.03,min(1.,abs(dot(look,normal))/max(1.,dist)));
  float detail=max(0.,log2(max(dist/3250.,along/70.)));
  float plots=1.-smoothstep(16.,80.,along),fine=1.-smoothstep(3.,14.,along);
  vec2 cover=textureLod(vapour,p.xz*.00014,0.).ra;
  vec2 block=mat2(.91,-.42,.42,.91)*p.xz;
  #ifdef PLAN
  // One dot of noise for each house-sized square: its random byte picks the roof below.
  vec2 roof=textureLod(vapour,(floor(block/10.)+.5)/256.,detail).ra;
  #else
  vec2 roof=textureLod(vapour,block*.00040,detail).ra;
  #endif
  #ifdef FLATREAD
  vec2 parcel=vec2(cover.y,.5+.8*(cover.x-.5));
  #else
  vec2 parcel=textureLod(vapour,p.xz*.00024,detail).ra;
  #endif
  float green=cover.x+.44*(roof.x-.5);
  float woods=smoothstep(20.,400.,p.y+300.*(green-.48)+260.*(parcel.x-.5)+190.*(parcel.y-.5)+640.*(1.-normal.y));
  woods=smoothstep(.12+.26*roof.y,.62+.26*roof.y,woods);
  float urban=mix(census.x,.20*smoothstep(.42,.74,.98-green),border)*(1.-woods);
  float cover2=min(1.,1.55*urban),road=0.,lane=0.,water=0.,lawn=0.,shade=0.,known=0.;
  #ifdef PLAN
  known=planOf.z*(1.-border);
  if(known>0.){
    vec2 ahead=look.xz/max(1.,length(look.xz)),over=vec2(-ahead.y,ahead.x)*across,deep=ahead*min(along,5.*across);
    vec3 plan=planned(p.xz,over,deep,false);
    float crisp=1.-smoothstep(5.,22.,along);
    // Halfway between two dots of the map an edge is still an edge.
    cover2=mix(cover2,mix(plan.r,smoothstep(.22,.62,plan.r),crisp),known);
    road=known*mix(plan.g,smoothstep(.50,.80,plan.g),crisp);
    lane=known*smoothstep(.10,.42,plan.g)*(1.-road);
    water=known*smoothstep(.60,.80,plan.b);
    lawn=known*smoothstep(.06,.16,plan.b)*(1.-smoothstep(.24,.36,plan.b));
    woods=mix(woods,smoothstep(.28,.42,plan.b)*(1.-smoothstep(.55,.70,plan.b)),known);
    #ifndef FLATREAD
    // Houses keep the sun off the street behind them.
    if(crisp>.1&&cover2<.7&&solarDir.y>.02)shade=known*crisp*max(0.,planned(p.xz+solarDir.xz*min(14.,6./max(.25,solarDir.y)),over,deep,true).r-plan.r)*smoothstep(.02,.15,solarDir.y);
    #endif
  }
  #endif
  // Only what shows is worked out: most dots here are all roof or all field.
  float season=.55*roof.x+.45*parcel.x;
  vec3 forest=vec3(0.),field=vec3(0.);
  if(max(cover2,max(road,water))<.97){
  #if defined(LOW)||defined(FLATREAD)
  float crowns=.5;
  #else
  float crowns=textureLod(vapour,p.xz*.0011,max(0.,log2(max(1.,max(dist/1100.,along/9.))))).a;
  #endif
  forest=mix(vec3(.020,.036,.026),vec3(.066,.092,.043),smoothstep(.25,.75,.6*roof.x+.4*parcel.x));
  forest*=.62+.76*crowns;
  // Long narrow plots in blocks that turn with the lie of the land.
  vec2 strip=mix(block,vec2(-block.y,block.x),step(.5,cover.x))/vec2(15.,31.);
  strip+=vec2(1.7*cover.x,2.4*parcel.x);
  strip.y+=.5*mod(floor(strip.x),2.);
  float bank=max(.045,min(.48,dist*.000075));
  vec2 cell=fract(strip),plot=floor(strip)+.5+smoothstep(vec2(1.-bank),vec2(1.+bank),cell)
    -smoothstep(vec2(1.-bank),vec2(1.+bank),1.-cell);
  float seed=.5;
  if(plots>0.)seed=mix(.5,textureLod(vapour,plot/256.,detail).a,plots);
  // Wet and dry ground change over whole fields, crops from plot to plot.
  float crop=.62*(seed-.5)+.9*(season-.5)+.48;
  field=mix(${vec(LAND.farGreen)},${vec(LAND.farGold)},smoothstep(.25,.68,crop));
  field=mix(field,${vec(LAND.farEarth)},smoothstep(.64,.82,crop));
  field*=1.+.30*(fract(seed*7.)-.5)*plots;
  vec2 edge=min(cell,1.-cell)*vec2(15.,31.);
  field*=1.-.24*fine*(1.-smoothstep(.4,1.6,min(edge.x,edge.y)));
  #ifndef FLATREAD
  float bench=fract(p.y/11.+.5*parcel.x);
  float slopes=smoothstep(.004,.03,1.-normal.y)*(1.-smoothstep(2500.,6500.,dist));
  field*=1.-.34*slopes*smoothstep(.62,.78,bench)*(1.-smoothstep(.86,1.,bench));
  #endif
  // Groves on the banks and round the hamlets, in clumps of tens of metres.
  float grove=smoothstep(.0,.12,.55*season+.22*crowns+.23*parcel.y-${num(.665-.18*LAND.grove)})*(1.-min(1.,1.3*census.x));
  field=mix(field,mix(${vec(LAND.farGrove)},${vec(LAND.farGroveLight)},.35*crowns+.65*parcel.y),.88*grove);
  field=mix(field,mix(vec3(.118,.120,.056),vec3(.205,.176,.098),smoothstep(.3,.7,season)),lawn);
  // Between houses: trodden yards, dust and lanes, the more the closer they stand.
  vec3 dust=vec3(.128,.110,.088)*(.85+.3*parcel.y);
  field=mix(field,dust,min(.92,1.5*census.x)*(1.-lawn)*known);
  field=mix(field,vec3(.190,.166,.136),.75*lane);
  field*=1.-.55*min(1.,shade*1.6);
  }
  // Darker than a roof by itself: with every house one also sees its shaded walls and windows.
  // Roofs, one after the other: concrete, weathered, tiled, tin, whitewashed.
  vec3 town=mix(vec3(.079,.064,.06),vec3(.285,.231,.191),.53*roof.y+.47*parcel.y);
  #ifdef PLAN
  float each=known*(1.-smoothstep(5.,26.,along));
  town=mix(town,vec3(.156,.136,.119)*(.86+.28*parcel.y),known);
  if(each>0.&&cover2>.03){
  float one=roof.y;
  vec3 tops=mix(vec3(.080,.071,.064),vec3(.225,.207,.184),fract(one*3.7));
  tops=one<.15?vec3(.175,.078,.050):one>.93?vec3(.36,.345,.32):one>.89?vec3(.070,.115,.170):tops;
  town=mix(town,tops,each);
  }
  #endif
  vec3 land=mix(mix(field,forest,woods),town,cover2);
  land*=.76+.34*cover.x+.22*(roof.y-.5);
  // Asphalt runs through everything as one calm line.
  land=mix(land,vec3(.078,.077,.078),.93*road);
  land=mix(land,vec3(.050,.066,.058),water);
  lamps=vec3(1.,.56,.25)*(smoothstep(.857,.989,roof.y)*smoothstep(.47,.71,cover.y)*urban*1.45*border);
  // Streets too far to draw still glow between the roofs, the main roads as strings of lamps.
  lamps+=vec3(.15,.092,.044)*(urban*(.35+1.5*parcel.y*roof.y)*mix(1.,.5,smoothstep(900.,5500.,dist)));
  lamps+=vec3(.27,.150,.060)*road*urban;
  trace=vec2(green,census.y*(1.-border));
  return land;
}
vec3 valley(vec3 p,vec3 normal,vec3 haze,float dist){
  vec3 lamps;vec2 trace;
  vec3 land=country(p,normal,dist,lamps,trace)*(bounce+direct*max(0.,dot(normal,solarDir)))+lamps*afterDark;
  vec4 way=airBetween(p.y,dist,(p-cameraPosition)/max(.01,dist),haze,.4+.7*trace.x+.8*trace.y);
  return land*way.a+way.rgb;
}/*city*/`}/*end*/`
