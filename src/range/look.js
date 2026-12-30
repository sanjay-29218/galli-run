// How mountains look: one material for hills, middle ranges and snow peaks, lit by the true sun.
// Expects the page's shared uniforms (see src/range/CONTRACT.md) and the pictures of the relief.
import {landColour} from '../far-land.js'
import {depthOf} from './depth.js'

export {depthOf} from './depth.js'
export const vertexShader=`
${depthOf}
uniform vec4 box;
/*city*/${globalThis.POKHARA?'uniform sampler2D coverMap;\n':''}/*end*/varying vec3 site;
varying vec2 st;
void main(){
  vec3 p=(modelMatrix*vec4(position,1.)).xyz;
  site=p;st=(p.xz-box.xy)*box.zw;
  vec2 d=p.xz-cameraPosition.xz;
  float r2=dot(d,d);
  // The earth falls away, less the bending of light.
  p.y-=r2*6.82e-8;
  #ifdef FLOOR
  // Under the eye the streets are drawn; keep this ground out of their way.
  p.y-=max(0.,p.y-cameraPosition.y+15.)*(1.-smoothstep(100.,420.,sqrt(r2)));
/*city*/${globalThis.POKHARA?`  // Phewa has a surface of its own (src/world.js): the relief dips below it.
  if(site.x>-4530.&&site.x<130.&&site.z>-2050.&&site.z<1590.)p.y-=9.*textureLod(coverMap,(site.xz+vec2(6016.,8192.))/vec2(14336.,17408.),0.).b;
`:''}/*end*/  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  gl_Position.z=gl_Position.w*rangeDepth(gl_Position.w);
}`
export const fragmentShader=horizon=>`
${horizon}
varying vec3 site;
varying vec2 st;
uniform vec3 fogColor,direct,bounce,skyTop,sunDir,peakSun;
uniform float damp,mist,cloud,time,night,snowline,zero,wind;
uniform sampler2D bake,shade;
uniform vec4 shadeBox;
${landColour}
void main(){
  vec4 b=texture(bake,st);
  vec2 g=(b.rg-.50196)*2.;
  vec3 n=normalize(vec3(g.x,sqrt(max(.03,1.-dot(g,g))),g.y));
  vec3 away=site-cameraPosition;
  float dist=length(away);
  vec3 view=away/max(.01,dist);
  float fold=(b.b-.502)*2.,open=(b.a-.502)*2.;
  float high=site.y+zero;

  // Finer than the survey: gullies drawn out along the fall line, seen from the side they face,
  // and the lumps of trees and boulders. Each lean the ground as well as colour it.
  float side=smoothstep(.3,.7,n.x*n.x/(n.x*n.x+n.z*n.z+1e-3));
  float across=mix(site.x,site.z,side);
  float grain=texture(vapour,site.xz/5200.).r-.5,flute=0.,crag=0.;
  #ifndef LOW
  vec2 run=vec2(across/7600.,high/43000.+side*.31);
  // The same read holds blocks thirty metres wide: the crags no survey from space resolves.
  vec2 face=texture(vapour,run).ra-.5;
  flute=face.x;crag=face.y;
  float flutter=texture(vapour,run+vec2(.0035,0.)).r-.5-flute;
  float lump=texture(vapour,site.xz/5200.+vec2(.0035,-.0035)).r-.5-grain;
  float rough=smoothstep(.05,.34,1.-n.y);
  n=normalize(n+rough*flutter*5.5*mix(vec3(1.,0.,0.),vec3(0.,0.,1.),side)+lump*2.2*vec3(-1.,0.,1.));
  fold+=flute*rough*.9;
  #endif

  // ---- What grows or lies here
  vec3 lamps=vec3(0.);
  vec2 trace=vec2(.5,0.);
  vec3 land=vec3(0.);
  // How far up the steep and the cold have pushed the fields: 0 farmland, 1 bare mountain.
  #ifdef LOW
  float alp=smoothstep(2900.,3900.,high+500.*grain);
  #else
  float alp=smoothstep(2900.,3900.,high+700.*(texture(vapour,site.xz/19000.).r-.5));
  #endif
  if(alp<1.){
    land=country(site,n,min(dist,14000.),lamps,trace);
    // Middle hills: terraces on the sunny shoulders, dark forest in the folds and on top.
    #ifdef LOW
    float broad=trace.x;
    #else
    float broad=texture(vapour,site.xz/9000.+.37).r;
    #endif
    float farm=smoothstep(.44,.60,broad+.42*n.z+.10*open+.25*(n.y-.86))*(1.-smoothstep(1750.,2350.,high))*smoothstep(700.,1100.,high)*smoothstep(400.,3000.,-surveyMargin(site.xz));
    vec3 field=mix(vec3(.142,.112,.058),vec3(.086,.092,.042),smoothstep(.4,.6,trace.x));
    land=mix(land,field*(.82+.5*fold),farm*.72);
    #ifndef LOW
    // Crowns and clearings: on wooded slopes a speckle that never repeats the gullies.
    float crown=texture(vapour,site.xz/4300.+.61).a-.5;
    float wood=smoothstep(60.,260.,site.y)*(1.-.7*farm);
    land=mix(land,vec3(dot(land,vec3(.3,.5,.2)))*vec3(1.06,1.,.74),.38*smoothstep(60.,260.,site.y));
    land*=1.+wood*.95*crown;
    #endif
    land*=(1.+.55*fold)*(1.+1.5*grain)*mix(1.,.78,smoothstep(150.,600.,site.y));
  }
  float ice=0.,bare=0.;
  if(alp>0.){
    // Cliffs are judged on the slope at large: single gullies do not make a wall.
    #ifdef LOW
    vec3 at=b.rgb-.50196;
    #else
    vec3 at=texture(bake,st,1.6).rgb-.50196;
    #endif
    float slope=1.-sqrt(max(0.,1.-4.*dot(at.rg,at.rg))),steep=1.-n.y;
    // Snow lies lower on shaded slopes and in gullies; wind and gravity bare the ribs.
    float line=snowline+330.*smoothstep(-.2,.6,n.z)-420.*grain+560.*fold;
    float snow=smoothstep(line-160.,line+240.,high);
    // Rock where snow cannot hold: the steepest, first on ribs, in beds that lie level. The
    // highest walls are plastered white by the wind.
    #ifdef LOW
    float bed=.5*grain;
    #else
    float bed=texture(vapour,vec2(site.x*.35+site.z*.22,high*2.6)/3900.).r-.5;
    #endif
    #ifndef LOW
    // Ribs and couloirs, a few tens of metres wide, where one can stand close enough.
    float rib=texture(vapour,run*vec2(3.3,2.1)+.27).r-.5;
    grain+=.35*rib;slope+=.30*rib*smoothstep(.12,.3,slope);
    n=normalize(n+rough*rib*1.1*mix(vec3(1.,0.,0.),vec3(0.,0.,1.),side));
    #endif
    float hold=slope+.42*at.b+.34*flute+.13*bed+.10*grain+.10*crag-.06*smoothstep(5600.,7200.,high);
    float cliff=smoothstep(.262,.325,hold);
    snow*=1.-.94*cliff;
    // Glaciers: gentle, sunk between their walls. Cracked where they bend and fall.
    ice=smoothstep(.0,-.16,open+.35*fold)*(1.-smoothstep(.10,.26,steep))*smoothstep(4500.,5200.,high+500.*grain);
    vec3 rock=mix(vec3(.070,.064,.064),vec3(.165,.145,.128),smoothstep(-.3,.35,bed+.6*grain));
    rock*=(.85+.9*fold)*(1.+.8*crag);
    // Dry alpine meadow, then scree, up to the snow.
    vec3 turf=mix(vec3(.034,.044,.026),vec3(.128,.100,.056),smoothstep(3300.,4100.,high+500.*grain));
    vec3 ground=mix(turf,rock,max(smoothstep(4200.,4800.,high),smoothstep(.3,.5,steep)));
    vec3 white=vec3(.84,.865,.90)*(1.+.45*fold);
    vec3 glacier=mix(vec3(.62,.74,.82),vec3(.36,.39,.40),smoothstep(5000.,4500.,high));
    #ifndef LOW
    float cracks=texture(vapour,vec2(across/2600.,high/300.)).a-.5;
    glacier*=1.+.38*cracks*smoothstep(.03,.12,steep);
    #endif
    white=mix(white,glacier,ice*.55);
    bare=snow;
    land=mix(land,mix(ground,white,snow),alp);
  }

  // ---- Light
  float facing=dot(n,sunDir);
  float over=(site.y-texture(shade,(site.xz-shadeBox.xy)*shadeBox.zw).r);
  float lit=smoothstep(-45.,55.,over);
  // Peaks stand in the sun while the streets already lie in the earth's shadow.
  float aloft=smoothstep(900.,3600.,site.y);
  vec3 sun=mix(direct,peakSun,aloft);
  // Drifting cloud shade over the country.
  #ifdef LOW
  float drift=.5;
  #else
  float drift=texture(vapour,site.xz/26000.+vec2(.0011,.0004)*time).r;
  #endif
  sun*=1.-(.10+.6*cloud)*smoothstep(.52,.70,drift+.2*cloud)*smoothstep(.02,.2,sunDir.y);
  float shine=max(0.,facing);
  // Snow scatters light inside itself: the edge between light and shade is soft.
  shine=mix(shine,max(0.,facing*.94+.06),bare*alp);
  vec3 fill=bounce*(.62+.30*n.y+.35*open)*(1.+.5*fold);
  // Blue sky fills the shaded snow, the lit fields and faces opposite warm it.
  fill=mix(fill,fill*vec3(.50,.70,1.06)+sun*.03,bare*alp);
  // Low sun: the glowing quarter of the sky lights whole faces, snow most of all.
  float ember=smoothstep(-.085,-.01,solarDir.y)*(1.-smoothstep(.05,.24,solarDir.y))*(1.-cloud);
  float turned=max(0.,.45+.55*dot(n,normalize(vec3(solarDir.x,.25,solarDir.z+.35))));
  fill+=vec3(1.36,.40,.16)*ember*turned*mix(.05,1.12,bare*alp)*smoothstep(500.,3800.,site.y);
  vec3 c=land*(fill+sun*shine*lit);
  c+=lamps*night;
  // The moon on snow, a little stronger than it is, as the eye finds it.
  c+=land*bare*alp*night*vec3(.030,.040,.062)*(.35+shine*lit)*(1.-cloud);

  // ---- Air
  vec4 way=airBetween(site.y,dist,view,fogColor,.4+.7*trace.x+.8*trace.y);
  c=c*way.a+way.rgb;
  // Morning mist in the side valleys, by their own depth.
  float hour=sunDir.x*step(0.,solarDir.y);
  float cold=smoothstep(.25,.8,hour)*(1.-smoothstep(.34,.62,solarDir.y))*(1.-rainfall);
  float sea=cold*smoothstep(-.10,-.62,open+.25*(drift-.5))*(1.-smoothstep(900.,1700.,site.y))*smoothstep(3000.,9000.,dist);
  // Mist the sun has not reached yet is grey-blue, not the colour of the sky behind it.
  vec3 glow=horizonTint(fogColor,view),still=dot(glow,vec3(.3,.5,.2))*vec3(.50,.56,.68);
  c=mix(c,mix(still,glow*vec3(.95,.97,1.),lit*smoothstep(.02,.22,solarDir.y)),.66*sea);
  // Under a closed sky the summits stand in the cloud itself.
  float lid=smoothstep(.45,.95,max(cloud,rainfall));
  if(lid>0.){
  float base=mix(2600.,820.,rainfall)+420.*(texture(vapour,site.xz/15000.+vec2(.0013,.0005)*time).r-.5);
  float within=lid*smoothstep(base-160.,base+330.,site.y);
  // The colour of the sky right behind, so that nothing is left of them but the loss.
  vec3 behind=mix(horizonTint(fogColor,view),skyTop,1.-exp(-max(0.,view.y)*4.75));
  c=mix(c,behind*mix(1.,.93,rainfall),within);
  }
  gl_FragColor=vec4(c,1.);
}`
