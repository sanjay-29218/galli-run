/*city*/import {canopy} from './pokhara/canopy.js'
import {pokhara} from './range/pokhara.js'
/*end*/import * as T from 'three'
import {valleyGrid} from './far-land.js'
import {mountains} from './range/range.js'
import {kathmandu} from './range/kathmandu.js'
import {horizon} from './sunlight.js'

// Tileable density field shared by two cloud decks. Bake the octaves once,
// so moving the cloud layers only costs filtered lookups on a phone.
function cloudField(){
  const size=256,field=new Float32Array(size*size)
  let seed=958
  for(let n=4,weight=.42;n<=128;n*=2,weight*=.65){
    const a=Float32Array.from({length:n*n},()=>{
      seed=(Math.imul(1664525,seed)+1013904223)>>>0
      return seed/4294967296-.5
    })
    for(let y=0,i=0;y<size;y++){
      const v=y*n/size,j=v|0,r=v-j,t=r*r*(3-2*r),row=j*n,next=(j+1)%n*n
      for(let x=0;x<size;x++,i++){
        const u=x*n/size,k=u|0,f=u-k,s=f*f*(3-2*f),l=(k+1)%n
        field[i]+=weight*((1-t)*(a[row+k]*(1-s)+a[row+l]*s)+t*(a[next+k]*(1-s)+a[next+l]*s))
      }
    }
  }
  return valleyGrid(field)
}
export const cloudDeck=`
uniform float cloud;
vec2 cloudUV(vec3 d,float h,float t){
  return d.xz*(.115/sqrt(h*h+.008))+vec2(.0016,.00041)*t;
}`
const skyFragment=`
${horizon}
${cloudDeck}
uniform sampler2D vapour;
varying vec3 vDir;
uniform float time,night,wet,mist,flash;
uniform vec3 skyTop,fogColor;
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
void main(){
  vec3 d=normalize(vDir);

  float h=max(0.,d.y);
  vec2 uv=cloudUV(d,h,time);
  vec2 high=d.xz*vec2(.17,.28)/sqrt(h*h+.018)-vec2(.00044,.00027)*time;
  float deck=texture(vapour,uv).r;
  float highVeil=texture(vapour,high+.4).r;
  float fringe=texture(vapour,uv*6.3+vec2(.19,.81)).r-.5;
  fringe+=.55*(texture(vapour,uv*17.+vec2(.61,.23)).r-.5);
  float mass=deck+.19*(highVeil-.5)+cloud*.34+.15*fringe;
  float density=smoothstep(.571,.666,mass)*smoothstep(.04,.245,h);
  float sun=max(0.,dot(d,solarDir)),moon=max(0.,-dot(d,solarDir));
  float clear=(1.-.94*mist)*(1.-.92*wet)*(1.-cloud*.76);
  float noon=smoothstep(.035,.56,solarDir.y);
  vec3 beam=mix(vec3(1.,.34,.096),vec3(1.,.88,.70),noon);
  vec3 haze=horizonTint(fogColor,d);
  float dust=smoothstep(.05,-.55,solarDir.x)*smoothstep(-.02,.2,solarDir.y)*(1.-wet);
  haze*=mix(vec3(1.),vec3(1.09,.985,.86),dust*exp(-h*5.));
  // Winter air: blue right down to the ridges, so that snow stands out against it.
  haze*=mix(vec3(1.),vec3(.66,.79,.94),(1.-max(cloud,max(mist,wet)))*(1.-dusk)*(1.-night));
  vec3 sky=mix(haze,skyTop,1.-exp(-h*mix(mix(12.,4.75,max(cloud,max(mist,dusk*.6))),4.2,dust*.6)));
  sky+=beam*clear*dusk*pow(sun,5.)*1.15;
  sky=mix(sky,haze*1.25,.29*smoothstep(.51,.81,highVeil)*smoothstep(.07,.36,h));
  float rim=deck-texture(vapour,uv+.024*solarDir.xz).r;
  float lit=clamp(.66+rim*3.3-.85*(mass-.52)-cloud*.19+.24*fringe,0.,1.);
  vec3 clouds=haze*mix(.44,1.86,lit);
  clouds+=vec3(1.,.43,.155)*dusk*(.08+.92*sun)*lit*clear;
  clouds+=flash*vec3(.56,.73,1.)*pow(max(d.z*.5+.5,0.),3.);
  sky=mix(sky,clouds,density*.93);
  float transmittance=clear*(1.-density*.83);
  float up=smoothstep(-.045,.03,solarDir.y);
  sky+=beam*up*transmittance*(.37*pow(sun,18.)+1.35*pow(sun,490.)+15.*smoothstep(.99990,.999966,sun));
  if(night>.01&&h>.0){
    vec2 st=d.xz/(h+1.)*300.;
    vec2 id=floor(st),pt=fract(st)-.5;
    float seed=hash(id),rare=smoothstep(.972,1.,seed),tone=hash(id+7.);
    pt+=.55*(vec2(hash(id+3.),hash(id+5.))-.5);
    float star=rare*rare*(1.-smoothstep(.02,.10+.17*rare,length(pt)));
    float belt=dot(d,normalize(vec3(.62,.34,.70)));
    float cloudy=texture(vapour,d.xz*.8/(h+.6)).r;
    float milky=exp(-belt*belt*26.)*smoothstep(.34,.72,cloudy);
    vec3 disc=normalize(-solarDir);
    vec2 face=vec2(dot(d,normalize(cross(disc,vec3(0.,1.,0.)))),d.y-disc.y)*46.;
    float seas=smoothstep(.45,.64,texture(vapour,face*.13+.37).r);
    float dark=1.-smoothstep(-.02,.30,-solarDir.y)*.35*smoothstep(.2,1.,moon);
    sky+=night*transmittance*(mix(vec3(.62,.78,1.15),vec3(1.2,.93,.66),tone*tone)*(1.7*star*dark*smoothstep(.03,.3,h))
      +vec3(.021,.025,.036)*milky*smoothstep(.05,.4,h)+vec3(.69,.82,1.)*(.05*pow(moon,81.)+.16*pow(moon,900.))
      +vec3(2.1,2.4,2.8)*(1.-.42*seas)*smoothstep(.99980,.99988,moon));
  }
  if(wet>.01){
    float around=atan(d.x,d.z)*1.6+.5*h;
    float sheet=texture(vapour,vec2(around*.21+time*.0011,.17+h*.05)).r+.3*(texture(vapour,vec2(around*1.7+time*.004,.6+h*.12-time*.006)).r-.5);
    sky=mix(sky,fogColor*vec3(.62,.67,.73),wet*.62*smoothstep(.50,.66,sheet)*(1.-smoothstep(.10,.42,h)));
  }
  gl_FragColor=vec4(mix(sky,fogColor,mist*(1.-smoothstep(.01,.48,h))),1.);
}`

// The sky, and the measured country under it (src/range/). `early` is the relief that comes with
// the page; the finer one follows through `range.refine()`.
export function skyline(scene,early,u,site=/*city*/globalThis.POKHARA?pokhara:/*end*/kathmandu,maxAnisotropy=4){
  const group=new T.Group()
  u.vapour={value:cloudField()};u.afterDark=u.night;u.rainfall=u.wet
  const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,fragmentShader:skyFragment,
    vertexShader:`varying vec3 vDir;
      void main(){
        vDir=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position.z=gl_Position.w;
      }`})
  const dome=new T.Mesh(new T.SphereGeometry(600,48,24),material)
  // After opaque surfaces, before transparencies. Only uncovered pixels
  // need to run the cloud and scattering shader.
  dome.renderOrder=94;dome.frustumCulled=false
  group.add(dome);scene.add(group)
/*city*/  // Woods, roofs, roads and the lake as mapped, for the land beyond the drawn city.
  if(globalThis.POKHARA&&globalThis.galliPack?.cover){
    const map=new T.DataTexture(globalThis.galliPack.cover,1792,2176)
    map.generateMipmaps=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
    map.needsUpdate=true;u={...u,coverMap:{value:map}}
  }
/*end*/  const range=mountains({uniforms:u,horizon,site,early,maxAnisotropy})
  scene.add(range.group)
/*city*/  // The woods on Pokhara's hills, crown by crown.
  const woods=globalThis.POKHARA&&canopy(scene,u,horizon),{update}=range
  if(woods)range.update=camera=>{update(camera);woods.update(camera)}
/*end*/  // `children`: what water mirrors (src/water.js).
  return {group,range,ready:range.ready,children:[group,range.whole]}
}
