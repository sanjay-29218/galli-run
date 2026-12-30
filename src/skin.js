import {personalise} from './characters/finish.js'
import * as T from 'three'
import {Q} from './quality.js'
import {receiveCityShadows} from './sunlight.js'

// A repeating strip of fibre bundles. Red is the albedo variation, green
// is cross-strand slope, blue breaks up the sheen and alpha separates tips.
// Mips take over when a lock spans less than one pixel in the chase view.
let fibres
function strandMap(){
  if(fibres)return fibres
  const width=512,height=128,pixels=new Uint8Array(width*height*4)
  let seed=97
  const noise=Array.from({length:width},()=>((seed=seed*16807%2147483647)/2147483647))
  const sample=t=>{
    const i=Math.floor(t),u=t-i
    return T.MathUtils.lerp(noise[i&511],noise[(i+1)&511],u*u*(3-2*u))
  }
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const a=i*2*Math.PI/width,t=j*2*Math.PI/height
    const u=i+4*Math.sin(t+.7*Math.sin(9*a))+.8*Math.sin(t*2+19*a)
    const fine=sample(u),mid=sample(u*.25+81),wide=sample(u*.0625+29)
    const n=4*(i+width*j)
    pixels[n]=255*(.51*fine+.29*mid+.2*wide)
    pixels[n+1]=127+119*(sample(u+.7)-sample(u-.7))
    pixels[n+2]=255*(.45*wide+.25*mid+.3*sample(u+32))
    pixels[n+3]=255*(.72*fine+.28*mid)
  }
  fibres=new T.DataTexture(pixels,width,height)
  fibres.wrapS=fibres.wrapT=T.RepeatWrapping
  fibres.generateMipmaps=true;fibres.minFilter=T.LinearMipmapLinearFilter;fibres.magFilter=T.LinearFilter
  fibres.anisotropy=4;fibres.needsUpdate=true
  return fibres
}

// Project locks in head space, independent of atlas seams and animation.
// The short cuts spiral outwards from a shifted crown. Hair gathered at
// the tie flows backwards across the sides, then down along the ponytail.
// The tail hangs behind the scalp, starting at the elastic.
// Switch projections there, outside the visible length of the tail.
// A free camera can sit inside the scalp. The near plane then
// clips the head but leaves the very tips in front of the lens.
const locks=String.raw`
  #if defined(FACE) || defined(CARDS)
    vec3 hp=rest;
    float flow=atan(hp.x+.014,hp.z+.029)*.159155;
    float along=hp.y+hp.z*.21;
    #ifdef PONY
      float front=atan(hp.x,hp.z-.068)*.159155;
      float back=atan(hp.x,hp.y-.86)*.159155;
      flow=mix(back,front,smoothstep(.04,.1,hp.z));
      if(hp.z<-.098||hp.z<-.06&&hp.y<.81)
        flow=hp.x*(1.5+2.7*smoothstep(.79,.879,hp.y))+.005*sin(44.*hp.y);
      along=hp.z+hp.y*.45;
    #else
      flow+=.16*smoothstep(.839,1.,hp.y)+.009*sin(hp.y*41.+hp.x*35.);
    #endif
    float turns=flow*5.+.03*sin(flow*31.416+hp.y*29.)+.012*sin(flow*113.097+along*51.);
    vec4 fibre=texture2D(fibreTex,vec2(turns,along*5.));
    float groom=hair*(1.-smoothstep(4.62,6.1,length(vViewPosition)));
    float root=smoothstep(.76,.98,hp.y);
    float variation=clamp(2.12*fibre.r+.48*fibre.b-.19,.24,2.3);
    vec3 base=mix(clamp(diffuseColor.rgb,vec3(.006),vec3(.041)),vec3(.012,.008,.006),.36);
    #ifdef WISPS
      base=vec3(.022,.016,.013);
    #endif
    diffuseColor.rgb=mix(diffuseColor.rgb,base,.72*(hair-groom));
    diffuseColor.rgb=mix(diffuseColor.rgb,base*variation*(.68+.54*root),groom);
    #ifdef CARDS
      diffuseColor.a*=.51+.83*fibre.a;
    #endif
    #ifdef WISPS
      float taper=smoothstep(0.,.21,ribbon.x)*smoothstep(0.,.21,1.-ribbon.x);
      float wisps=texture2D(fibreTex,vec2(.065*ribbon.x+ribbon.z,.22*ribbon.y)).a;
      diffuseColor.a=hair*taper*wisps*(1.39-.88*ribbon.y)*smoothstep(.24,.36,vViewPosition.z);
    #endif
  #endif
`
const strandNormal=String.raw`
  #if defined(FACE) || defined(CARDS)
    #ifdef FACE
      normal=normalize(normal+vec3(grain,0.)*.22*micro);
    #endif
    vec2 slopeUV=vec2(dFdx(turns),dFdy(turns));
    vec3 dp=dFdx(vViewPosition)*slopeUV.y-dFdy(vViewPosition)*slopeUV.x;
    vec3 tangentHair=dp*inversesqrt(max(dot(dp,dp),1.e-16));
    vec3 across=cross(normal,tangentHair);
    normal=normalize(normal+across*(fibre.g-.5)*.88*groom);
  #endif
`

// Rocketbox shares a single texture sheet between scalp, face and eyes.
// The eye island sits below the chin, apart from the teeth and tongue.
// Linear reflectance multipliers for individual Rocketbox texture sets.
// Match skin on the head (including neck) and limb islands on the body.
const complexion={
  m003:[.56,.49,.38],m004:[.63,.635,.50],m009:[.49,.505,.40],
  m012:[.59,.62,.49],m013:[.681,.697,.65],m014:[.55,.482,.39],
  f017:[.56,.52,.44],f002:[.71,.695,.58],f003:[.82,.76,.67],f005:[.79,.76,.69],f008:[.83,.79,.71],f202:[.74,.67,.56],
  m022:[.84,.77,.68],m204:[.73,.68,.54],cm00:[.64,.57,.48],cm01:[2.1,1.85,1.7],cf00:[.62,.55,.46],cf01:[.88,.81,.72]
}
// The bearded man's iris shares space with the cap. The high child
// atlases use the adult layout, unlike the smaller school textures.
function eyeIsland(m){
  if(m.name.startsWith('m022'))return [.189,.717]
  if(/^c[fm]\d/.test(m.name)&&m.map?.image?.width===512)return [.255,.905]
  return [.263,.933]
}
// The interior shell occupies its own island at bottom left. Without
// this separation the dark gums receive the blue scalp reflection.
// The hands are on the outer edges in bind pose. Keep their skin
// colour when dyeing the jacket, and the original soles and shoes.
// Isolate the hand UV islands from the similarly coloured cuffs.
// Bare legs in the uniform share the same pigment as the hands.
// Preserve the diffuse texture's finer hairs, darken the pigment
// of the brow arc without painting over the surrounding skin.
// Iris and limbal ring are a shared UV island across the heads.
// Preserve the dark limbal ring, the pupil and the warm reflected
// light in the lower iris. Flush the cheek without tinting the sclera.
// Broken stubble from the jaw to the upper lip. Preserve the
// vermilion border, nostrils and softer central chin.
const surface=String.raw`
  #ifdef COURIER
    diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(portraitMap,vMapUv).rgb,portraitMix);
  #endif
  vec3 albedo=diffuseColor.rgb;
  float skin=0.,eye=0.,hair=0.,leather=0.;
  #ifdef FACE
    eye=1.-step(.047,length(vMapUv-eyeUv));
    float mouth=step(.59,vMapUv.y)*(1.-step(.199,vMapUv.x))*(1.-eye)*step(albedo.g,albedo.r*.94);
    vec3 seen=albedo*(pigment.r>1.1?3.4:1.);
    hair=(1.-eye-mouth)*(1.-smoothstep(.024,.14,seen.r-seen.b));
    hair*=1.-smoothstep(.13,.33,seen.r);
    skin=(1.-hair)*(1.-eye-mouth);
  #elif defined(CARDS)
    hair=1.;
  #else
    skin=smoothstep(.39,.54,abs(rest.x))*smoothstep(.05,.19,albedo.r-albedo.b);
    float side=abs(vMapUv.x-.5),choli=0.;
    if(style>4.5&&style<5.5){
      skin=step(.835,vMapUv.y)*step(.248,side)*smoothstep(.04,.11,albedo.r-albedo.b);
    }else if(style>2.5&&style<3.5){
      // The painted body has bare arms. A blouse with elbow sleeves goes over them, cut round at the neck.
      float dress=step(albedo.g*1.5,albedo.b);choli=step(.255,vMapUv.y)*(1.-dress)*step(vMapUv.y,.535)*(1.-step(.345,side))*smoothstep(.98,1.02,length((vMapUv-vec2(.5,.418))/vec2(.052,.066)));
      skin=smoothstep(.05,.19,albedo.r-albedo.b)*step(albedo.b,albedo.g)*(1.-choli);
    }else if(style>6.5&&style<7.5){
      choli=step(.27,vMapUv.y)*step(vMapUv.y,.525)*step(.16,side)*(1.-step(.455,side));
      skin*=1.-choli;
    }else if(style>7.5&&style<8.5||style>1.5&&style<2.5){
      skin=step(vMapUv.y,.283)*step(.25,side)*smoothstep(.04,.12,albedo.r-albedo.b);
    }else if(style>3.5&&style<4.5){
      skin=step(vMapUv.y,.283)*step(.25,side)*smoothstep(.04,.12,albedo.r-albedo.b);
      skin=max(skin,(1.-smoothstep(-.31,-.28,rest.y))*smoothstep(.05,.19,albedo.r-albedo.b));
    }
    leather=1.-smoothstep(style>.5&&style<1.5?-.93:-.88,style>.5&&style<1.5?-.89:-.74,rest.y);
    float dye=(1.-skin)*(1.-leather);
    #ifdef PLAYER_BODY
    if(clothDye.r<0.){
      // Bought clothes (src/economy/clothes.js): a colour of their own from the hem to the wrist, written
      // as a negative dye. The red jacket has the hue of a hand, so the place decides and not the colour.
      skin*=smoothstep(WRIST-.02,WRIST+.02,abs(rest.x)-rest.y);
      float bare=smoothstep(.04,.12,albedo.r-albedo.b)*smoothstep(.3,.42,albedo.g/max(albedo.r,.01))*step(abs(rest.x),.3);
      diffuseColor.rgb=mix(diffuseColor.rgb,-clothDye*(.6+2.*min(dot(albedo,vec3(.3,.55,.15)),.2)),smoothstep(HEM-.01,HEM+.01,rest.y)*(1.-skin)*(1.-bare));
    }else diffuseColor.rgb*=mix(vec3(1.),clothDye,dye);
    #else
    vec3 dyed=mix(albedo,clothDye*(.14+1.75*dot(albedo,vec3(.3,.55,.15))),.58);
    diffuseColor.rgb=mix(albedo,dyed,step(0.,style)*dye*max(step(abs(vMapUv.x-.5),.19),smoothstep(.01,.09,rest.y)));
    float lum=dot(albedo,vec3(.3,.55,.15));
    if(style>5.5&&style<8.5||style>9.5){
      // Not everybody owns the same blue jeans.
      float legs=dye*step(.2,side)*(style<6.5||style>9.5?step(vMapUv.y,.424):step(.545,vMapUv.y)),pick=fract(dot(clothDye,vec3(37.1,53.7,91.3)));
      vec3 trousers=pick<.3?albedo:pick<.52?vec3(.028,.028,.032)+.32*lum:pick<.7?vec3(.62,.47,.3)*(.12+3.1*lum):pick<.86?vec3(.3,.31,.33)*(.16+3.*lum):albedo*vec3(.45,.42,.5);
      albedo=mix(albedo,trousers,legs);diffuseColor.rgb=mix(diffuseColor.rgb,trousers,legs);dye*=1.-legs;
    }
    if(style>9.5){
    }else if(style<-2.5){
      diffuseColor.rgb=mix(vec3(.012,.024,.065)*(.5+lum),diffuseColor.rgb,max(skin,max(leather,smoothstep(.155,.165,rest.y))));
    }else if(style>8.5||style<-1.5){
      // Black slip-ons where the texture shows a bare instep.
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.018,.018)+.05*lum,1.-smoothstep(-.905,-.885,rest.y));
    }else if(style>7.5){
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(clothDye,vec3(.3,.17,.12),.45)*(.16+1.05*lum),dye*smoothstep(.0,.05,albedo.r-albedo.b)*step(-.02,rest.y));
    }else if(style>6.5){
      vec2 print=(vMapUv-vec2(.497,.547))/vec2(.085,.075);
      diffuseColor.rgb=mix(diffuseColor.rgb,clothDye*(.15+.74*mix(lum,.24,1.-smoothstep(.8,1.05,length(print)))),dye*step(side,.19)*step(.0,rest.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,clothDye*(.12+.62*lum),choli);
    }else if(style>5.5){
      diffuseColor.rgb=mix(diffuseColor.rgb,clothDye*(.2+3.6*lum),dye*smoothstep(.02,.1,albedo.b-albedo.r));
    }else if(style>4.5){
      // Undyed cotton from the collar to the ankle: the texture has pinstripes above and dark trousers below.
      float up=smoothstep(-.02,-.004,rest.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.78,.65)*mix(min(1.05,.4+3.4*albedo.r),.2+1.25*lum,up),(1.-skin)*smoothstep(-.915,-.9,rest.y));
    }else if(style>3.5&&style<4.5){
      // Knitted cardigan over a light blouse.
      float knit=dye*step(-.16,rest.y)*smoothstep(.985,1.01,length((vMapUv-vec2(.5,.47))/vec2(.066,.092)));
      diffuseColor.rgb=mix(mix(diffuseColor.rgb,albedo,.8*dye),pow(clothDye,vec3(1.55))*(.12+1.3*lum)*(1.-.45*(1.-smoothstep(1.02,1.07,length((vMapUv-vec2(.5,.47))/vec2(.066,.092))))),knit);
    }else if(style>.5&&style<1.5){
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.011,.02)*(.4+2.*albedo.r),(1.-skin)*(1.-leather));
    }else if(style>1.5&&style<2.5){
      diffuseColor.rgb=mix(diffuseColor.rgb,clothDye*(.32+1.3*albedo.r),dye*smoothstep(-.37,-.29,rest.y));
    }else if(style>2.5&&style<3.5){
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(clothDye,vec3(.85,.76,.64),.32)*(.28+1.5*albedo.r),step(albedo.g*1.5,albedo.b)*dye);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(pow(clothDye,vec3(1.7))*1.2*(.2+1.3*lum),vec3(.62,.36,.09),step(.333,side)*choli),max(choli,(1.-skin)*step(-.02,rest.y)));
    }
    // Plain match kit. Preserve the folds of the cloth and skin at the wrists.
    if(style==11.)diffuseColor.rgb=mix(clothDye*(.47+min(.73,lum*1.6)),albedo,max(skin,leather));
    #endif
    #ifdef TRACK
      float denim=(1.-smoothstep(-.09,-.045,rest.y))*(1.-leather)*(1.-skin);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.62,1.18,1.89),denim);
    #endif
  #endif
  diffuseColor.rgb*=mix(vec3(1.),vec3(.765,.719,.73)*pigment,skin);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.56,.14))),.112*skin);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.47,.40,.38),hair);
  #ifdef FACE
    vec2 arc=vec2(abs(vMapUv.x-.5)-.068,vMapUv.y-.236);
    float brow=1.-smoothstep(.66,1.,length(arc/vec2(.06,.031)));
    float ink=1.-smoothstep(.15,.43,albedo.r);
    diffuseColor.rgb*=1.-brow*ink*(1.-pigment.b)*.95;
    vec2 cornea=vMapUv-eyeUv;
    float iris=1.-smoothstep(.014,.017,length(cornea));
    diffuseColor.rgb=mix(diffuseColor.rgb,dot(albedo,vec3(.38,.42,.2))*vec3(.225,.099,.048),iris*.79);
    float cheek=1.-smoothstep(.02,.082,length(vec2(abs(vMapUv.x-.5)-.093,vMapUv.y-.34)));
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.055,.89,.88),skin*cheek);
    // The lids shade the ball from above and at the corners, and its white is never paper white.
    float lid=1.-.52*smoothstep(-.001,.013,-cornea.y)-.3*smoothstep(.012,.033,abs(cornea.x));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.8,.74,.71)*lid,eye);
    diffuseColor.rgb*=1.-.21*eye-.55*iris*(1.-smoothstep(.004,.006,length(cornea)));
    float oil=skin*(1.-smoothstep(.63,1.,min(length((vMapUv-vec2(.5,.196))/vec2(.104,.059)),
      length((vMapUv-vec2(.5,.306))/vec2(.042,.072)))));
    vec2 faceUV=vec2(abs(vMapUv.x-.5),vMapUv.y);
    float lips=1.-smoothstep(.58,1.,length((faceUV-vec2(0.,.405))/vec2(.06,.022)));
    float nose=1.-smoothstep(.4,1.,length((faceUV-vec2(0.,.346))/vec2(.045,.035)));
    float ear=1.-smoothstep(.44,1.,length((faceUV-vec2(.247,.371))/vec2(.048,.076)));
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.118,.68,.745),skin*(mix(.74,.16,man)*lips+.22*nose+.32*ear));
    vec2 pores=vMapUv*1030.;
    float micro=skin*(1.-smoothstep(1.6,4.6,length(fwidth(pores))));
    vec2 grain=fract(52.982*fract(vec2(dot(floor(pores),vec2(.06711,.005837)),dot(floor(pores),vec2(.043,.019)))))-.5;
    diffuseColor.rgb*=1.+micro*.19*grain.x;
    float hairs=texture2D(fibreTex,vec2(arc.x*3.-arc.y*1.9,arc.y*4.)).r;
    diffuseColor.rgb*=1.-brow*ink*(.12+.42*hairs);
    #if defined(CROWD)
      // Two days without a razor: more on some men than on others.
      float shaved=max(smoothstep(.425,.462,faceUV.y+.3*faceUV.x),1.-smoothstep(.56,1.,length((faceUV-vec2(.012,.391))/vec2(.068,.02))))
        *(1.-lips)*skin*(1.-smoothstep(.12,.19,faceUV.x))*(1.-smoothstep(.475,.52,faceUV.y));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.58,.61,.66),shaved*stubble*(.72+.9*micro*grain.y));
    #endif
    #ifdef COURIER
      float jawLine=smoothstep(.43,.46,faceUV.y+.32*faceUV.x);
      float moustache=1.-smoothstep(.56,1.,length((faceUV-vec2(.012,.391))/vec2(.068,.02)));
      float beard=max(jawLine,moustache)*(1.-lips)*skin*(1.-smoothstep(.135,.191,faceUV.x))
        *(1.-smoothstep(.47,.52,faceUV.y));
      diffuseColor.rgb*=1.-beard*(.115+.64*micro*smoothstep(.18,.49,grain.y));
    #endif
    diffuseColor.rgb+=eye*vec3(.48,.54,.62)*(1.-smoothstep(.0006,.0022,length(cornea-vec2(-.005,-.005))));
  #endif
  #if !defined(FACE) && !defined(CARDS) && !defined(BATCHED_BODY)
    float denimCloth=1.-smoothstep(-.115,-.045,rest.y);
    float fabricRough=mix(.77,.87,denimCloth);
    #ifdef TRACK
      fabricRough=mix(.53,.86,denimCloth);
    #endif
  #endif
`
// Broad red transmittance lobe across the terminator. The geometric
// shadow and aerial perspective are still applied by receiveCityShadows.
// Hair has its own reflection. Suppress the isotropic dielectric lobe
// to avoid a glossy cap and to match the separate cutout strips.
// An elongated highlight perpendicular to the projected strand.
// Two shifted lobes for the sky and a narrower reflection of the sun.
// Broader, warmer penumbra at the cheeks. The oilier T-zone reflects
// a small portion of sky even in the Lambert crowd batch.
// Small catchlight against the wet cornea, including in open shade.
// Keep the source's dental arc and tooth spacing. The inner shell
// receives bounced light from the lips, never direct sky specular.
export const finish=String.raw`
  vec3 worldNormal=transformNormalByInverseViewMatrix(normal,viewMatrix);
  vec3 V=normalize(vViewPosition);
  float incidence=dot(worldNormal,sunDir);
  float daylight=min(1.,sunPower)*(1.-block);
  float fres=pow(1.-saturate(dot(normal,V)),3.);
  #if defined(FACE) || defined(CARDS)
    #ifdef STANDARD
      outgoingLight-=.92*hair*(reflectedLight.directSpecular*(1.-block)+reflectedLight.indirectSpecular);
    #endif
    outgoingLight+=vec3(.007,.007,.008)*groom*(.41+.59*worldNormal.y)*(1.-night);
    vec3 key=normalize(mat3(viewMatrix)*sunDir+V);
    vec3 sky=normalize(mat3(viewMatrix)*vec3(-.33,.91,.16)+V);
    float bend=.64*(fibre.g-.5)+.34*(fibre.b-.5);
    float h1=dot(tangentHair,key)+bend,h2=dot(tangentHair,sky)+bend+.1;
    float sheen=pow(saturate(1.-h1*h1),39.)*daylight*max(0.,incidence+.1);
    outgoingLight*=1.-.35*damp*hair;
    float soft=pow(saturate(1.-h2*h2),19.)*smoothstep(-.2,.85,worldNormal.y);
    outgoingLight+=groom*(.12+2.35*fibre.r*fibre.b)*(
      vec3(.073,.055,.045)*sheen+vec3(.024,.026,.031)*soft*(1.-night)*(1.+2.6*damp));
  #endif
  float wrap=max(0.,(incidence+.38)/1.38)-max(0.,incidence);
  outgoingLight+=diffuseColor.rgb*vec3(.71,.34,.23)*skin*wrap*daylight;
  outgoingLight+=vec3(.038,.051,.067)*fres*(.4+.6*daylight)*smoothstep(-.4,.7,worldNormal.y+.2)*(.58-.31*hair);
  #ifdef FACE
    vec3 skinHalf=normalize(V+mat3(viewMatrix)*vec3(-.21,.67,.71));
    outgoingLight+=vec3(.041,.033,.028)*(oil+damp*skin*1.3)*pow(saturate(dot(normal,skinHalf)),39.)*(1.-night);
    outgoingLight+=vec3(.044,.012,.006)*skin*daylight*fres;
    vec3 halfSky=normalize(V+vec3(-.34,.55,.7));
    outgoingLight+=eye*vec3(.54,.61,.74)*pow(saturate(dot(normal,halfSky)),240.)*(.28+.72*daylight);
    float enamel=smoothstep(.045,.205,albedo.g)*smoothstep(.31,.66,albedo.g/max(.001,albedo.r));
    float bounce=.17+.5*daylight+.13*(1.-night);
    vec3 tissue=vec3(.018,.002,.003)+vec3(.59,.17,.17)*albedo.r;
    vec3 teeth=vec3(1.,.875,.71)*(.21+.61*albedo.g);
    outgoingLight=mix(outgoingLight,bounce*mix(tissue,teeth,enamel),mouth);
  #endif
`
// The blue channel is the spill from the monument lights. Sample a little
// beyond each shoulder for broad reflected light as a person turns. Keep the
// sky on a fixed world bearing so orbiting the camera doesn't move the key.
export function characterLight(shader,face='0.'){
  shader.fragmentShader=shader.fragmentShader.replace('outgoingLight=aerial(',`
    if(night>.001){
      vec3 N=surfaceNormal;
      vec2 fieldUV=(actualWorld.xz-fieldAt)/384.+.5;
      vec3 pool=textureLod(lightField,fieldUV+N.xz*(1.85/384.),0.).rgb;
      pool*=1.-smoothstep(.44,.49,max(abs(fieldUV.x-.5),abs(fieldUV.y-.5)));
      vec3 reflected=vec3(.52,.28,.115)*pool.b+vec3(.27,.16,.09)*pool.r+vec3(.11,.16,.21)*pool.g;
      float openSky=.76+.24*dot(N,vec3(-.45,.57,.68));
      vec3 fill=vec3(.137,.156,.216)*openSky+reflected*(.93-.24*N.y);
      float rim=pow(1.-saturate(dot(N,normalize(cameraPosition-actualWorld))),3.);
      outgoingLight+=night*(diffuseColor.rgb*fill*(.69+.59*(${face}))+vec3(.022,.03,.048)*rim*openSky);
    }
    outgoingLight=aerial(`)
}

// Yarn follows rest-space UVs. Filter the twill before it can shimmer.
// Brocade has a tight silk reflection and wool a diffuse grazing lobe.
export const clothLight=String.raw`
  float fabricNear=1.-smoothstep(2.,8.,length(vViewPosition));
  if(fabricNear>.001){
    vec2 thread=fabricUV;
    float yarn=sin(6.283*thread.x)*sin(6.283*thread.y)+.6*sin(3.142*(thread.x+thread.y));
    float filterYarn=1.-smoothstep(.39,1.15,length(fwidth(thread)));
    float rimCloth=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
    float hCloth=saturate(dot(normal,normalize(normalize(vViewPosition)+mat3(viewMatrix)*sunDir)));
    vec3 nap=vec3(.027,.025,.023)*rimCloth*fabricRough;
    float shine=pow(hCloth,mix(84.,9.,fabricRough))*(1.-fabricRough)*.15;
    outgoingLight+=fabricNear*clothMask*(outgoingLight*(.075*yarn*filterYarn)+nap*(1.-night)+shine*(1.-block)*min(1.,sunPower));
  }
`
// Folds. The painted ones become relief: their lightness is read as height, so the sun and the lamps
// pick them out from the side they really come from. Sewn garments get soft creases of their own.
const slope=mask=>`
    vec3 r1=cross(dFdy(-vViewPosition),normal),r2=cross(normal,dFdx(-vViewPosition));
    float area=dot(dFdx(-vViewPosition),r1);
    vec2 cloth0=dFdx(vBatchUv),cloth1=dFdy(vBatchUv);
    float foldNear=fine*(1.-smoothstep(3.,8.,length(vViewPosition)))*(${mask});`
const bent=`if(abs(area)>1.e-10)normal=normalize(abs(area)*normal-sign(area)*foldNear*(dh.x*r1+dh.y*r2));`
const painted=`
  {
    ${slope('1.-skin')}
    if(foldNear>.01){
      vec3 at=vec3(vBatchUv,vMeta0.x),k=vec3(.3,.55,.15);float w=.0052;
      float h0=dot(textureLod(crowdTex,at-vec3(w,0.,0.),2.3).rgb,k),h1=dot(textureLod(crowdTex,at+vec3(w,0.,0.),2.3).rgb,k);
      float v0=dot(textureLod(crowdTex,at-vec3(0.,w,0.),2.3).rgb,k),v1=dot(textureLod(crowdTex,at+vec3(0.,w,0.),2.3).rgb,k);
      vec2 g=clamp(vec2(log2((h1+.03)/(h0+.03)),log2((v1+.03)/(v0+.03))),-.8,.8)*(.0092/(2.*w));
      vec2 dh=vec2(dot(g,cloth0),dot(g,cloth1));
      ${bent}
    }
  }
`
const sewn=`
  {
    ${slope('step(rest.y,1.5)*(vMeta0.x<.5||vMeta0.x>2.5?1.:0.)')}
    if(fine>.5){
    float hf=.0015*sin(rest.y*47.+4.*sin(rest.x*13.+2.)+3.*sin(rest.z*17.))+.001*sin(rest.y*29.-rest.x*71.+2.*sin(rest.z*31.));
    vec2 dh=clamp(vec2(dFdx(hf),dFdy(hf)),-.003,.003);
    ${bent}
    }
  }
`
// Street dust climbs from the soles, rain darkens cloth and weighs on the shoulders.
const weather=(low,cloth)=>`
  {
    float dusty=${low};
    dusty*=.75+.25*sin(rest.x*61.+rest.z*47.)*sin(rest.y*83.);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.158,.112)*(.35+1.1*sqrt(max(0.,dot(diffuseColor.rgb,vec3(.33))))),.3*dusty*(1.-.7*damp));
    diffuseColor.rgb*=1.-.24*damp*(${cloth});
  }
`
export function packCloth(mat){
  const patch=mat.onBeforeCompile
  mat.onBeforeCompile=s=>{
    patch(s)
    s.fragmentShader=s.fragmentShader.replace('outgoingLight=aerial(',`
      float clothMask=.52*smoothstep(.2,.82,abs(dot(normal,normalize(vViewPosition))))*(1.-smoothstep(.64,1.7,length(vViewPosition))),fabricRough=.86;
      vec2 fabricUV=vMapUv*427.;
      ${clothLight}
      outgoingLight=aerial(`)
  }
  mat.customProgramCacheKey=()=>'pack-cloth'
}
const sharedFabrics=new WeakMap()
const bodyStyle=name=>/^cm012/.test(name)?-3:/^cf011/.test(name)?-2:/^c[fm]/.test(name)?-1:({m012_body:1,f017_body:2,f003_body:3,f002_body:4,m003_body:5,m022_body:6,m013_body:10,f008_body:7,f005_body:8,f202_body:9})[name]??0
export function fabric(m,uniforms,near,dye,fly=false,share=false,kit=false){
  const style=kit?11:bodyStyle(m.name)
  const part=/head/.test(m.name)?'FACE':/opacity/.test(m.name)?'CARDS':m.name==='m024_body'?'TRACK':'JACKET'
  const usesDye=!fly&&part!=='FACE'&&part!=='CARDS'
  let cache,key
  if(share&&!near){
    cache=sharedFabrics.get(uniforms)
    if(!cache)sharedFabrics.set(uniforms,cache=new Map())
    key=(m.map?.uuid??'')+'|'+m.name+'|'+part+'|'+(fly?1:0)+'|'+style+'|'+(usesDye?dye.getHex():0)
    const hit=cache.get(key)
    if(hit)return hit
  }
  const mat=near?m.clone():new T.MeshLambertMaterial({map:m.map,color:m.color,name:m.name,side:m.side})
  if(m.transparent||m.alphaTest){
    mat.transparent=false;mat.depthWrite=true;mat.alphaTest=fly?.33:.31;mat.side=T.DoubleSide
  }
  if(m.map)m.map.anisotropy=near?8:4
  receiveCityShadows(mat,uniforms)
  const patch=mat.onBeforeCompile
  const portrait=near&&!fly&&m.name==='m024_head'
  if(portrait)mat.userData.portrait={map:{value:m.map},mix:{value:0}}
  mat.onBeforeCompile=shader=>{
    patch(shader)
    if(part==='FACE'||part==='CARDS')shader.uniforms.fibreTex={value:strandMap()}
    if(portrait){
      shader.uniforms.portraitMap=mat.userData.portrait.map
      shader.uniforms.portraitMix=mat.userData.portrait.mix
      shader.fragmentShader='#define COURIER\nuniform sampler2D portraitMap;uniform float portraitMix;\n'+shader.fragmentShader
    }
    if(fly){
      shader.vertexShader='attribute vec3 lock;varying vec3 ribbon;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nribbon=lock;')
      shader.fragmentShader='#define WISPS\nvarying vec3 ribbon;\n'+shader.fragmentShader
    }
    if(m.name.startsWith('f012'))shader.fragmentShader='#define PONY\n'+shader.fragmentShader
    shader.uniforms.clothDye={value:dye}
    shader.uniforms.pigment={value:new T.Vector3(...(!near&&complexion[m.name.slice(0,4)]||[1,1,1]))}
    shader.uniforms.eyeUv={value:new T.Vector2(...eyeIsland(m))}
    shader.vertexShader='varying vec3 rest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrest=position;')
    shader.fragmentShader=(near?'#define PLAYER_BODY\n':'')+'#define '+part+'\nvarying vec3 rest;uniform vec3 clothDye,pigment;uniform vec2 eyeUv;uniform sampler2D fibreTex;\n'+shader.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\n'+(near?m.name.startsWith('f012')?'const float WRIST=.25,HEM=.12;\n':'const float WRIST=.46,HEM=-.05;\n':'')+'float style='+ (near?-1:style) +'.,man='+(/^m\d/.test(m.name)?near?'.45':'1.':'0.')+';\n'+surface+locks+(usesDye?weather('(1.-smoothstep(-.99,-.78,rest.y))*(1.-skin)*.7','1.-skin'):''))
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+strandNormal)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        #ifdef FACE
          roughnessFactor=.68-.18*oil-.54*eye+.24*hair;
        #elif defined(CARDS)
          roughnessFactor=.93;
        #else
          roughnessFactor=mix(mix(fabricRough,.43,leather),.63,skin);
        #endif`)
    if(near||part==='FACE'||part==='CARDS')shader.fragmentShader=shader.fragmentShader.replace('outgoingLight=aerial(',finish+'\noutgoingLight=aerial(')
    if(usesDye)shader.fragmentShader=shader.fragmentShader.replace('outgoingLight=aerial(',`
      float clothMask=1.-skin;
      vec2 fabricUV=vMapUv*831.;
      ${clothLight}
      outgoingLight=aerial(`)
    if(dye.avatar)personalise(shader,dye.avatar)
    characterLight(shader,'skin+eye')
  }
  mat.customProgramCacheKey=()=>'people-'+part+style+near+fly+portrait+m.name.startsWith('f012')+!!dye.avatar
  if(cache)cache.set(key,mat)
  return mat
}

// Root each tapered strip in an existing scalp vertex. UVs at the root
// sample the head's pigment so bare skin never grows a fringe. The strip
// reuses the head's skin influences, including on the moving ponytail.
const wisps=new WeakMap()
function fringe(head,uniforms,dye,near){
  const src=head.geometry,m=head.material,pony=m.name.startsWith('f012')
  let geo=wisps.get(src)
  if(!geo){
    const {position,normal,uv,skinIndex,skinWeight}=src.attributes
    const roots=[],pos=[],norm=[],coords=[],locks=[],bones=[],weights=[],indices=[]
    const p=new T.Vector3(),n=new T.Vector3(),s=new T.Vector3(),f=new T.Vector3(),v=new T.Vector3()
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i)
      if(p.y>.92||p.y>.78&&(p.z<-.045||Math.abs(p.x)>.078))roots.push(i)
    }
    let seed=29
    const random=()=>((seed=seed*48271%2147483647)/2147483647)
    const count=Math.min(roots.length,near?(pony?216:392):188)
    for(let k=0;k<count;k++){
      const at=Math.floor(random()*roots.length),id=roots[at]
      roots[at]=roots[roots.length-1];roots.pop()
      p.fromBufferAttribute(position,id);n.fromBufferAttribute(normal,id).normalize()
      const crown=T.MathUtils.smoothstep(p.y,.896,.98),wave=random()-.5
      const span=(.011+random()*.018)*(pony?.77:1),width=.0018+random()*.0027
      const loft=.003+random()*.0045,offset=random()
      if(pony&&p.z<.052)f.set(-p.x,.852-p.y,-.074-p.z)
      else f.set((pony?-.08:.68)*crown+wave*.34,-1+crown,pony?.6:-.43)
      f.projectOnPlane(n).normalize();s.crossVectors(f,n).normalize()
      for(let j=0;j<=3;j++)for(const side of [-1,1]){
        const t=j/3,b=pos.length/3
        v.copy(p).addScaledVector(f,span*t)
          .addScaledVector(s,side*width*(1-.71*t)+wave*t*t*.007)
          .addScaledVector(n,loft*Math.sin(t*2.8)-.0012-t*t*.0005)
        pos.push(v.x,v.y,v.z);norm.push(n.x,n.y,n.z)
        coords.push(uv.getX(id),uv.getY(id));locks.push((side+1)/2,t,offset)
        for(let c=0;c<4;c++){
          bones.push(skinIndex.getComponent(id,c));weights.push(skinWeight.getComponent(id,c))
        }
        if(j&&side===1)indices.push(b-3,b-2,b,b,b-1,b-3)
      }
    }
    geo=new T.BufferGeometry().setIndex(indices)
    for(const [name,data,size] of [['position',pos,3],['normal',norm,3],['uv',coords,2],['lock',locks,3],['skinWeight',weights,4]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4))
    wisps.set(src,geo)
  }
  const base=new T.MeshLambertMaterial({name:m.name,map:m.map,alphaTest:.37})
  const layer=new T.SkinnedMesh(geo,fabric(base,uniforms,true,dye,true))
  layer.bind(head.skeleton,head.bindMatrix);layer.frustumCulled=false
  head.parent.add(layer)
  layer.userData.fringe=true
  return layer
}

const noop=()=>{}
const RIGID_FACE=/Caninus|Cheek|Eye|Eyebrow|Masseter|Mouth|lip|Lip|Jaw|Tongue|Nose/
// Inline affine 3x4 update of a detached bone hierarchy + bone palette
// computation, bypassing Three's recursive Object3D.updateMatrixWorld and
// Matrix4.compose/multiplyMatrices overhead. The clips contain no facial
// keys, so distant, unexpressive faces can reuse the head transform.
function bindFastRig(rig,palettes){
  const flat=[],parents=[]
  const idx=new Map(),rigidFace=new Set()
  const head=rig.getObjectByName('Bip01_Head')
  let unitScale=true
  rig.traverse(o=>{
    if(o===rig||o.isBone){
      if(head&&o!==head&&RIGID_FACE.test(o.name)){
        let p=o.parent
        while(p&&p!==head)p=p.parent
        if(p===head){rigidFace.add(o);return}
      }
      idx.set(o,flat.length)
      flat.push(o)
      parents.push(o===rig?-1:(idx.get(o.parent)??-1))
      const s=o.scale
      if(Math.abs(s.x-1)>1e-5||Math.abs(s.y-1)>1e-5||Math.abs(s.z-1)>1e-5)unitScale=false
    }
  })
  const count=flat.length
  const commit=rig.updateMatrixWorld
  let revision=0
  rig.userData.rev=0
  rig.userData.headBone=head
  rig.userData.rigidFace=rigidFace
  rig.updateMatrixWorld=function(force){
    if(this.parent){commit.call(this,force);this.userData.rev=++revision;return}
    for(let i=0;i<count;i++){
      const b=flat[i],q=b.quaternion,p=b.position,me=b.matrixWorld.elements
      const x=q._x,y=q._y,z=q._z,w=q._w
      const x2=x+x,y2=y+y,z2=z+z
      const xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2
      let l0=1-(yy+zz),l1=xy+wz,l2=xz-wy
      let l4=xy-wz,l5=1-(xx+zz),l6=yz+wx
      let l8=xz+wy,l9=yz-wx,l10=1-(xx+yy)
      if(!unitScale){
        const sx=b.scale.x,sy=b.scale.y,sz=b.scale.z
        l0*=sx;l1*=sx;l2*=sx;l4*=sy;l5*=sy;l6*=sy;l8*=sz;l9*=sz;l10*=sz
      }
      const l12=p.x,l13=p.y,l14=p.z
      const pi=parents[i]
      if(pi<0){
        me[0]=l0;me[1]=l1;me[2]=l2;me[3]=0
        me[4]=l4;me[5]=l5;me[6]=l6;me[7]=0
        me[8]=l8;me[9]=l9;me[10]=l10;me[11]=0
        me[12]=l12;me[13]=l13;me[14]=l14;me[15]=1
      }else{
        const pe=flat[pi].matrixWorld.elements
        const p0=pe[0],p1=pe[1],p2=pe[2],p4=pe[4],p5=pe[5],p6=pe[6],p8=pe[8],p9=pe[9],p10=pe[10]
        me[0]=p0*l0+p4*l1+p8*l2;me[1]=p1*l0+p5*l1+p9*l2;me[2]=p2*l0+p6*l1+p10*l2;me[3]=0
        me[4]=p0*l4+p4*l5+p8*l6;me[5]=p1*l4+p5*l5+p9*l6;me[6]=p2*l4+p6*l5+p10*l6;me[7]=0
        me[8]=p0*l8+p4*l9+p8*l10;me[9]=p1*l8+p5*l9+p9*l10;me[10]=p2*l8+p6*l9+p10*l10;me[11]=0
        me[12]=p0*l12+p4*l13+p8*l14+pe[12];me[13]=p1*l12+p5*l13+p9*l14+pe[13];me[14]=p2*l12+p6*l13+p10*l14+pe[14];me[15]=1
      }
    }
    if(rig.userData.expressive)for(const child of head.children)child.updateMatrixWorld(true)
    this.userData.rev=++revision
  }
  for(const skeleton of palettes)attachFastSkeleton(skeleton,rig,()=>revision)
}
function attachFastSkeleton(skeleton,rig,getRev){
  let uploaded=-1
  const origUpdate=skeleton.update
  skeleton.rig=rig
  const head=rig.userData.headBone,rigidFace=rig.userData.rigidFace
  const headIdx=head?skeleton.bones.indexOf(head):-1
  const copyFrom=new Int16Array(skeleton.bones.length).fill(-1)
  if(headIdx>=0&&rigidFace?.size){
    for(let i=0;i<skeleton.bones.length;i++){
      if(i>headIdx&&rigidFace.has(skeleton.bones[i]))copyFrom[i]=headIdx*16
    }
  }
  skeleton.update=function(){
    const rev=getRev()
    if(!rig.parent&&uploaded===rev)return
    if(!this.boneMatrices||this.boneMatrices.length<this.bones.length*16){
      origUpdate.call(this);uploaded=rev;return
    }
    const bones=this.bones,inverses=this.boneInverses,out=this.boneMatrices
    for(let i=0,il=bones.length;i<il;i++){
      const o=i*16,src=copyFrom[i]
      if(src>=0&&!rig.userData.expressive){
        for(let k=0;k<16;k++)out[o+k]=out[src+k]
        continue
      }
      const ae=bones[i].matrixWorld.elements,be=inverses[i].elements
      const a0=ae[0],a1=ae[1],a2=ae[2],a4=ae[4],a5=ae[5],a6=ae[6],a8=ae[8],a9=ae[9],a10=ae[10],a12=ae[12],a13=ae[13],a14=ae[14]
      const b0=be[0],b1=be[1],b2=be[2],b4=be[4],b5=be[5],b6=be[6],b8=be[8],b9=be[9],b10=be[10],b12=be[12],b13=be[13],b14=be[14]
      out[o]=a0*b0+a4*b1+a8*b2;out[o+1]=a1*b0+a5*b1+a9*b2;out[o+2]=a2*b0+a6*b1+a10*b2;out[o+3]=0
      out[o+4]=a0*b4+a4*b5+a8*b6;out[o+5]=a1*b4+a5*b5+a9*b6;out[o+6]=a2*b4+a6*b5+a10*b6;out[o+7]=0
      out[o+8]=a0*b8+a4*b9+a8*b10;out[o+9]=a1*b8+a5*b9+a9*b10;out[o+10]=a2*b8+a6*b9+a10*b10;out[o+11]=0
      out[o+12]=a0*b12+a4*b13+a8*b14+a12;out[o+13]=a1*b12+a5*b13+a9*b14+a13;out[o+14]=a2*b12+a6*b13+a10*b14+a14;out[o+15]=1
    }
    if(this.boneTexture&&(!this.skipTexture||this.needTex))this.boneTexture.needsUpdate=true
    uploaded=rev
  }
}

export function crowdColorMaterial(part,texArray,poses,uniforms){
  const isCards=part==='CARDS',isWardrobe=part==='WARDROBE',isFace=part==='FACE'
  const mat=new T.MeshLambertMaterial({
    side:isCards||isWardrobe?T.DoubleSide:T.FrontSide,
    vertexColors:isWardrobe,
    alphaTest:isCards?.31:0
  })
  receiveCityShadows(mat,uniforms)
  const patch=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>'crowd-batch-'+part
  mat.onBeforeCompile=shader=>{
    patch(shader)
    shader.uniforms.poses={value:poses};shader.uniforms.fine={get value(){return Q.rich?1:0}}
    shader.uniforms.crowdTex={value:texArray}
    if(isFace||isCards)shader.uniforms.fibreTex={value:strandMap()}
    const vertDecl=`
      attribute vec4 skinIndex,skinWeight;
      uniform highp sampler2D poses;
      varying vec3 rest;
      varying vec2 vBatchUv;
      flat varying vec4 vMeta0,vMeta1,vMeta2;
      mat4 bone(int i){
        ivec2 p=ivec2((i&63)*4,i>>6);
        return mat4(texelFetch(poses,p,0),texelFetch(poses,p+ivec2(1,0),0),
          texelFetch(poses,p+ivec2(2,0),0),texelFetch(poses,p+ivec2(3,0),0));
      }
    `
    const vertBatch=`
      #include <batching_vertex>
      int cBase=int(batchingMatrix[0].w),cBind=int(batchingMatrix[1].w),cMeta=int(batchingMatrix[2].w);
      batchingMatrix[0].w=0.;batchingMatrix[1].w=0.;batchingMatrix[2].w=0.;batchingMatrix[3].w=1.;
      ivec2 mp=ivec2((cMeta&63)*4,cMeta>>6);
      vMeta0=texelFetch(poses,mp,0);
      vMeta1=texelFetch(poses,mp+ivec2(1,0),0);
      vMeta2=texelFetch(poses,mp+ivec2(2,0),0);
      vBatchUv=uv;
      rest=position;
      mat4 cSkin=bone(cBind+1)*(
        bone(cBase+int(skinIndex.x))*skinWeight.x+
        bone(cBase+int(skinIndex.y))*skinWeight.y+
        bone(cBase+int(skinIndex.z))*skinWeight.z+
        bone(cBase+int(skinIndex.w))*skinWeight.w)*bone(cBind);
    `
    shader.vertexShader=vertDecl+shader.vertexShader
      .replace('#include <batching_vertex>',vertBatch)
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=mat3(cSkin)*objectNormal;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=(cSkin*vec4(transformed,1.)).xyz;if(vMeta2.w>1.5&&vMeta2.w<3.5)transformed.y=max(.003,transformed.y);')
    let fragDecl='uniform float fine;uniform highp sampler2DArray crowdTex;varying vec3 rest;varying vec2 vBatchUv;flat varying vec4 vMeta0,vMeta1,vMeta2;\n'
    if(isFace||isCards)fragDecl='#define CROWD\n#define '+part+'\nuniform sampler2D fibreTex;\n'+fragDecl
    let mapChunk
    if(part==='BODY')fragDecl='#define BATCHED_BODY\n'+fragDecl
    if(isWardrobe){
      mapChunk=`
        vec4 weave=texture(crowdTex,vec3(vBatchUv,vMeta0.x));
        diffuseColor*=weave;
        diffuseColor.rgb*=vColor.rgb;
        if(vMeta0.y>.5){
          float field=1.-smoothstep(.12,.39,vColor.r-vColor.b)*step(.19,vColor.g);
          field*=step(-.5,vBatchUv.x);
          diffuseColor.rgb=mix(diffuseColor.rgb,vMeta1.rgb*sqrt(max(0.,max(max(vColor.r,vColor.g),vColor.b)))*weave.rgb*1.75,field);
        }else diffuseColor.rgb*=vMeta1.rgb;
        if(!gl_FrontFacing&&rest.y<.72&&vMeta0.x!=2.)diffuseColor.rgb*=.3;
        ${weather('.5-.5*smoothstep(.04,.34,rest.y)','step(rest.y,1.6)')}
      `
    }else if(isFace||isCards){
      mapChunk=`
        vec2 vMapUv=vBatchUv;
        vec3 clothDye=vMeta1.rgb,pigment=vMeta2.rgb;
        vec2 eyeUv=vMeta0.zw;
        float man=step(vMeta1.w,.5),stubble=man*vMeta1.w*2.;
        diffuseColor*=texture(crowdTex,vec3(vMapUv,vMeta0.x));
        ${surface}
        ${locks}
        diffuseColor.rgb+=hair*vMeta0.y*(.05+.24*fibre.r);
      `
    }else{
      mapChunk=`
        vec2 vMapUv=vBatchUv;
        vec3 clothDye=vMeta1.rgb,pigment=vMeta2.rgb;
        float style=vMeta0.y;
        diffuseColor*=texture(crowdTex,vec3(vMapUv,vMeta0.x));
        ${surface}
        ${weather('(1.-smoothstep(-.99,-.74,rest.y))*(1.-skin)','1.-skin')}
      `
    }
    if(!isCards)mapChunk+=`
      if(vMeta2.w==1.||vMeta2.w==3.||vMeta2.w==5.){
        vec2 patchAt=rest.xy-${isWardrobe?'vec2(.087,1.31)':isFace?'vec2(-.044,.61)':'vec2(.087,.39)'};
        float fleck=fract(sin(dot(floor(patchAt*145.),vec2(7.3,23.7)))*4375.);
        patchAt.x+=.014*sin(68.*patchAt.y)+.009*sin(116.*patchAt.y);
        float r=length(patchAt*vec2(1.58,.73));
        float stain=1.-smoothstep(.032,.106,r+.041*fleck);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.054,.001,.003),.91*stain);
      }`
    shader.fragmentShader=fragDecl+shader.fragmentShader
      .replace('#include <map_fragment>',mapChunk)
    if(isWardrobe)shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','')
    if(isFace||isCards){
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+strandNormal)
        .replace('outgoingLight=aerial(',finish+'\noutgoingLight=aerial(')
    }
    if(isWardrobe||part==='BODY')shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(isWardrobe?sewn:painted))
    if(isWardrobe||part==='BODY')shader.fragmentShader=shader.fragmentShader.replace('outgoingLight=aerial(',`
      float clothMask=${isWardrobe?'1.':'1.-skin'};
      vec2 fabricUV=vBatchUv*${isWardrobe?'210.':'831.'};
      float fabricRough=${isWardrobe?'vMeta0.x==3.?.52:.93':'mix(mix(.86,.72,smoothstep(-.17,-.03,rest.y)),.41,leather)'};
      ${clothLight}
      outgoingLight=aerial(`)
    characterLight(shader,isWardrobe?'0.':'skin+eye')
  }
  return mat
}
export function weaveData(key){return weave(key)}

// The packer appends middle and distant primitives after the full set,
// with identical attributes and shared textures. Keep only the index variants.
export function dress(body,uniforms,near=true,dye=new T.Color(),share=false,detail,kit=false){
  const meshes=[]
  // Nothing reads Euler .rotation on Rocketbox bones; disabling the quaternion
  // change callback avoids Euler.setFromRotationMatrix on every animated bone.
  body.traverse(o=>{
    if(o.isBone)o.quaternion._onChange(noop)
    else if(o.isSkinnedMesh)meshes.push(o)
  })
  // SkeletonUtils clones one palette per mesh, even when face and
  // clothing reference the same bones and inverse bind transforms.
  const palettes=[]
  for(const mesh of meshes){
    const s=mesh.skeleton
    const same=palettes.find(p=>p.bones.length===s.bones.length&&s.bones.every((b,i)=>
      b===p.bones[i]&&s.boneInverses[i].equals(p.boneInverses[i])))
    if(same)mesh.skeleton=same
    else palettes.push(s)
  }
  // Detached pedestrians commit their rig once per pose. Shadow and
  // colour passes (and skipped pose frames) can reuse that bone texture.
  const rig=!near&&body.getObjectByName('Bip01')
  if(rig)bindFastRig(rig,palettes)
  const objects=[],materials=meshes.map(o=>o.material)
  for(const o of meshes){
    const m=o.material
    if(!near){
      const same=meshes.filter((t,i)=>materials[i]===m)
      if(o!==same[0]){o.removeFromParent();continue}
      o.userData.levels=same.map(t=>t.geometry)
      // Retain one drawable and one skeleton. A fourth index/vertex set
      // enters both shadow and colour batches before their buffers freeze.
      const close=detail?.get(m.name)
      if(close){
        o.userData.levels.push(close.geometry)
        if(close.material.map)m.map=close.material.map
      }
      o.boundingSphere=new T.Sphere(new T.Vector3(0,.93,0),1.14)
    }else o.frustumCulled=false
    if(/head/.test(m.name)){
      // Child heads carry their painted hair in the face map rather than
      // alpha cards, so a cutout fringe would sample opaque hair colour.
      if(!/^c[fm]\d/.test(m.name)){
        const layer=fringe(o,uniforms,dye,near)
        if(!near)objects.push(layer)
      }
    }
    if(!near){
      const part=/head/.test(m.name)?'FACE':/opacity/.test(m.name)?'CARDS':'BODY'
      const style=part==='BODY'?kit?11:bodyStyle(m.name):0
      o.userData.batchInfo={part,style,dye,pigment:complexion[m.name.slice(0,4)]||[1,1,1],
        eyeUv:eyeIsland(m),map:m.map,man:/^m\d/.test(m.name)}
    }
    o.material=fabric(m,uniforms,near,dye,false,share,kit&&/body/.test(m.name))
    objects.push(o)
  }
  return objects
}

// Small seamless textile tiles, authored as warp/weft repeats. Thread-scale
// detail disappears into mipmaps rather than aliasing at street distance.
const textiles=new Map()
export function weave(key){
  if(textiles.has(key))return textiles.get(key)
  const n=256,data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const p=4*(y*n+x)
    let rgb=0xffffff,light=1
    if(key==='dhaka'){
      const u=x>>2,v=y>>2
      const d=Math.abs(u%16-8)+Math.abs(v%16-8)
      const alt=((u>>4)+(v>>4))%2
      rgb=d<2?(alt?0x652c39:0xd3b294):d<5?(alt?0xc4556c:0xf5e8dd):d===5?0x231821:
        d<=8?0xd27688:d<=10?0x362129:d<=13?((u>>4)%2?0x332732:0xdf8734):0xeee1cb
    }else if(key==='cane'){
      const u=(x+Math.round(1.6*Math.sin(y*.3927)))%16,v=y%8
      const upright=u<6&&(y>>3)%2===(x>>4)%2
      light=upright?.73+.27*Math.sin(u*.52):.51+.48*Math.sin(v*.393)
      if(!upright&&u<2)light*=.7
    }else if(key==='brocade'){
      const d=Math.abs(x%32-16)+Math.abs(y%32-16)
      if(d<3||d===6)rgb=0xffbc5b
      else if(d<8)light=.64
    }else if(key==='check'){
      // Woven checks of a lungi: a light field, dark bars both ways, a thin bright line beside them.
      const bar=k=>k%64<14?.52:k%64>=30&&k%64<34?1.3:k%32<3?.8:1
      light=.74*bar(x)*bar(y)
    }
    if(key==='dhaka'&&(x<2||x>253)&&(y<2||y>253))rgb=0xffffff
    light*=.934+.043*Math.sin((x+y)*Math.PI/2)+.023*Math.sin(x*92+y*7)
    for(let c=0;c<3;c++)data[p+c]=((rgb>>(16-c*8))&255)*light
    data[p+3]=255
  }
  const tex=new T.DataTexture(data,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.anisotropy=4;tex.needsUpdate=true;textiles.set(key,tex)
  return tex
}
export async function warmWeaves(pace){
  for(const key of ['linen','dhaka','cane','brocade','check']){
    weave(key)
    await pace()
  }
}

const tau=2*Math.PI,clamp=T.MathUtils.clamp
const wardrobes=new Map(),trimmed=new WeakMap()
export function tailor(kind,lod){
  const key=kind+lod
  if(wardrobes.has(key))return wardrobes.get(key)
  const pos=[],color=[],uv=[],weights=[],joints=[],indices=[],bones=[]
  const joint=name=>{
    if(!bones.includes(name))bones.push(name)
    return bones.indexOf(name)
  }
  const tint=new T.Color()
  const density=(near,mid=near/2,far=near/4)=>[near,mid,far][lod]
  function patch(cols,rows,point){
    const start=pos.length/3
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      let [x,y,z,c,bind,u=i/cols,v=j/rows,shade=1]=point(i/cols,j/rows,i,j)
      if(kind==='maleMask'){x*=1.12;y+=.081;z+=.08}
      pos.push(x,y,z);uv.push(u,v)
      tint.set(c).multiplyScalar(shade);color.push(tint.r,tint.g,tint.b)
      for(let k=0;k<4;k++){
        joints.push(bind[k]?joint(bind[k][0]):0)
        weights.push(bind[k]?bind[k][1]:0)
      }
      if(i&&j){const b=start+j*(cols+1)+i,a=b-cols-1;indices.push(a-1,a,b,b,b-1,a-1)}
    }
    // Closed tubes face outwards, so the shader knows the inside of a skirt or trouser leg.
    let cx=0,cz=0,out=0;const n=(cols+1)*(rows+1)
    for(let k=start;k<start+n;k++){cx+=pos[3*k]/n;cz+=pos[3*k+2]/n}
    // An open panel (pleats, a wrap) has no inside of its own: it faces away from the body.
    if(Math.hypot(pos[3*start]-pos[3*(start+cols)],pos[3*start+2]-pos[3*(start+cols)+2])>.004)cx=cz=0
    const first=indices.length-cols*rows*6,p=k=>pos.slice(3*k,3*k+3)
    for(let k=first;k<indices.length;k+=3){
      const [a,b,c]=[p(indices[k]),p(indices[k+1]),p(indices[k+2])],ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2]
      out+=(uy*vz-uz*vy)*(a[0]-cx)+(ux*vy-uy*vx)*(a[2]-cz)
    }
    if(out<0)for(let k=first;k<indices.length;k+=3){const a=indices[k];indices[k]=indices[k+1];indices[k+1]=a}
  }
  const fixed=b=>[[b,1]],chest=fixed('Spine2'),cap=fixed('Head')
  // The profile is sampled through cloth folds. The last two rings can
  // turn back inside the garment, giving the edge a visible thickness.
  function rings(profile,shape,cols=density(48,24,12)){
    patch(cols,profile.length-1,(u,v,i,j)=>shape(profile[j],u*tau,u,v,j))
  }
  function band(path,shade,bind,direction=[1,0,0]){
    patch(density(6,4,2),path.length-1,(u,v,i,j)=>{
      const [x,y,z,w,override]=path[j],offset=(u-.5)*w
      const [dx,dy,dz]=direction
      return [x+dx*offset,y+dy*offset,z+dz*offset,shade,override||bind,u,v,.61+.39*Math.sin(u*Math.PI)]
    })
  }
  // Ease the shoulder into the clavicle. The outer armhole rolls with
  // the sleeve while most of the weight stays on the rib cage.
  function shoulder(x,y,female=false){
    const w=T.MathUtils.smoothstep(Math.abs(x),.068,female?.17:.205)*
      T.MathUtils.smoothstep(y,female?1.26:1.31,female?1.41:1.47)
    const side=x>0?'L_':'R_'
    return [['Spine2',1-.74*w],[side+'Clavicle',.56*w],[side+'UpperArm',.18*w]]
  }
  let pattern='linen'
  if(kind.startsWith('C')){
    const hasBag=kind==='C01'||kind==='C03',hasSkirt=kind==='C03'||kind==='C04',hasTrousers=kind==='C02'
    if(hasBag){
      const bag=kind==='C01'?0x2b4468:0x7b2638,pocket=kind==='C01'?0x203350:0x5c1b28,leather=kind==='C01'?0x1b2534:0x2a1d22
      const profile=[[.874,.001],[.882,.5],[.893,.8],[.918,.95],[.955,1],[1.055,1],[1.095,.96],[1.124,.84],[1.15,.58],[1.162,.22],[1.163,.001]]
      rings(profile,([y,r],a,u,v,j)=>{
        const s=Math.sin(a),c=Math.cos(a)
        const sx=Math.sign(s)*Math.abs(s)**.58,cz=Math.sign(c)*Math.abs(c)**.58
        return [sx*.127*r,y+.002*c,-.146+cz*.056*r,j<2||j>7?pocket:bag,chest,u*2,v*1.5,.82+.18*Math.max(0,c)]
      },density(Q.rich?32:20,12,8))
      const front=[[.936,.01],[.939,.25],[.942,.64],[.956,.93],[.984,1],[1.026,1],[1.044,.98],[1.048,.96],[1.052,.94],[1.058,.58],[1.062,.25],[1.063,.01]]
      rings(front,([y,r],a,u,v,j)=>{
        const s=Math.sin(a),c=Math.cos(a)
        const sx=Math.sign(s)*Math.abs(s)**.62,cz=Math.sign(c)*Math.abs(c)**.62
        return [sx*.084*r,y,-.208+cz*.021*r,j===6?0x5b6471:j===7?leather:pocket,chest,u*1.2,v*.7,.88+.12*Math.max(0,c)]
      },density(Q.rich?28:16,10,6))
      const handle=[[-.036,1.158,-.13],[-.036,1.19,-.138],[-.028,1.205,-.146],[.028,1.205,-.146],[.036,1.19,-.138],[.036,1.158,-.13]]
      patch(density(1,1,1),handle.length-1,(u,v,i,j)=>{
        const p=handle[j]
        return [p[0],p[1],p[2]+(u-.5)*.022,leather,chest,u,v,j?0.75:1]
      })
      for(const side of [-1,1]){
        // Over the shoulder, down the chest and back under the arm to the foot of the bag.
        const d=kind==='C01'?0:-.03,path=[[.071,1.113,-.144],[.082,1.192,-.107],[.088,1.212,-.04],[.09,1.184,.045+d*.4],[.086,1.105,.099+d],[.084,1.03,.116+d],[.089,.98,.12+d],[.098,.947,.116+d],[.115,.923,.1+d*.8],[.143+d*.5,.905,.055],[.156+d*.6,.9,-.02],[.14+d*.5,.9,-.1]]
        patch(density(3,2,1),path.length-1,(u,v,i,j)=>{
          const p=path[j],w=(u-.5)*(.034-.004*Math.min(4,Math.max(0,j-4))),t=clamp((j-5)/3.5,0,1)
          return [side*(p[0]+w*(1-t)),p[1]+side*w*t,p[2],leather,j>8?drape(p[1],side*1.57):chest,u,v,(j===0?.85:1)*(i===0||Math.abs(u-1)<.01?.72:1)]
        })
      }
    }
    if(kind!=='C04'){
      // A turned-down collar with open points, and for the two with a bag the school tie.
      const girl=kind==='C03',white=kind==='C02'?0xb9dcef:0xf3f1ea,z0=girl?-.034:-.022
      rings([[1.2,.049,.049],[1.218,.053,.051],[1.221,.058,.056],[1.2,.081,.074],[1.176,.1,.09],...(kind==='C02'?[[1.158,.112,.1]]:[])],([y,rx,rz],a,u,v,j)=>{
        const c=Math.cos(a),w=Math.abs(Math.atan2(Math.sin(a),c)),t=Math.min(1,j/4),open=Math.exp(-((w/.24)**2)),point=Math.exp(-(((w-.5)/.17)**2))
        return [rx*Math.sin(a)*(girl?.93:1),y-.02*Math.max(0,c)+t*(.034*open-.02*point),z0+rz*c-(j>1?.016*open:0),white,chest,u,v,j===4?.8:j===0?.6:1]
      },density(40,20,12))
      if(hasBag){
        const tie=kind==='C01'?0x7c1f2c:0x1f3a6e,f=girl?-.026:0
        const line=[[1.196,.011,.05],[1.181,.017,.067],[1.17,.011,.075],[1.1,.017,.099],[1.03,.022,.113],[.965,.026,.121],[.948,.021,.122],[.93,.001,.122]]
        patch(4,line.length-1,(u,v,i,j)=>{
          const [y,w,z]=line[j]
          return [(2*u-1)*w,y,z+f+.006*(1-(2*u-1)**2),tie,y>1?chest:drape(y,0),u,v,.7+.3*Math.sin(u*Math.PI)]
        })
      }
    }
    if(hasTrousers){
      // Overlap the shirt and cover the trimmed cargo hems.
      const cloth=0x1d2b48
      const leg=[[.72,.07,.08],[.703,.079,.094],[.643,.083,.1],[.56,.084,.096],[.50,.079,.088],[.45,.079,.082],[.40,.077,.078],[.36,.073,.073],[.29,.067,.068],[.21,.062,.064],[.14,.059,.064],[.098,.061,.068]]
      for(const side of [-1,1]){
        const tag=side>0?'L':'R'
        rings(leg,([y,rx,rz],a,u,v,j)=>{
          const c=.08+.012*clamp((.50-y)/.40,0,1),cz=y>.42?.006+(y-.42)/.10*.016:.004
          const t=clamp((.46-y)/.16,0,1),k=clamp((.14-y)/.06,0,1)
          const sit=clamp((y-.56)/.1,0,1),bind=y>=.46?[['Pelvis',.8*sit],[tag+'_Thigh',1-.8*sit]]:y>=.14?[[tag+'_Thigh',1-t],[tag+'_Calf',t]]:[[tag+'_Calf',1-k],[tag+'_Foot',k]]
          const shade=.84+.16*(.5+.5*Math.cos(a))
          return [side*c+rx*Math.sin(a),y,cz+rz*Math.cos(a),cloth,bind,u*1.5,v*2,shade]
        },density(16,10,6))
      }
    }
    if(hasSkirt){
      const cloth=kind==='C03'?0x233a63:0x263a5e
      function bind(y,a){
        const l=.5+.5*Math.sin(a)
        if(y>=.77)return [['Pelvis',1]]
        if(y>=.65){const t=clamp((.77-y)/.13,0,1);return [['Pelvis',1-t],['L_Thigh',l*t],['R_Thigh',(1-l)*t]]}
        const s=clamp((.65-y)/.16,0,1)
        return [['L_Thigh',l*(1-s)],['R_Thigh',(1-l)*(1-s)],['L_Calf',l*s],['R_Calf',(1-l)*s]]
      }
      const long=kind==='C04'?1.36:1,profile=[[.808,.132,.108],[.795,.143,.117],[.76,.166,.138],[.70,.19,.158],[.63,.21,.176],[.545,.226,.19],[.47,.24,.201],[.455,.242,.203],[.451,.236,.196],[.468,.228,.188]].map(([y,x,z])=>[y<.7?.7-(.7-y)*long:y,x,z])
      rings(profile,([y,rx,rz],a,u,v,j)=>{
        const t=clamp((.808-y)/.35/long,0,1)
        const pleat=1+t*(.07*Math.sin(12*a)+.016*Math.sin(6*a+1.3))
        const shade=(.84+.16*(.5+.5*Math.sin(12*a)))*(j>=profile.length-2?.6:1)
        return [rx*pleat*Math.sin(a),y,rz*pleat*Math.cos(a)-.008,cloth,bind(y,a),u*3,v*2,shade]
      },density(30,18,10))
    }
  }else if(kind.startsWith('hero')){
    // Padded shoulder straps curve over the trapezius and around the rib
    // cage. Both the webbing and the pack are weighted to the upper spine.
    const female=kind==='heroHood'
    for(const side of [-1,1]){
      const path=[
        [.105,1.43,-.21],[.122,1.48,-.154],[.137,1.519,-.08],[.14,1.529,-.012],
        [.14,1.51,.053],[.139,1.466,.106],[.138,1.39,.133],[.148,1.325,.137],
        [.162,1.257,.117],[.182,1.193,.074],[.192,1.155,.012],[.179,1.134,-.079],[.132,1.119,-.178]
      ]
      patch(Q.rich?16:10,path.length-1,(u,v,i,j)=>{
        const [x,y,z]=path[j],a=tau*u,successor=path[Math.min(path.length-1,j+1)],prior=path[Math.max(0,j-1)]
        const pitch=Math.atan2(successor[2]-prior[2],successor[1]-prior[1])
        const w=j>7?.016:.026,f=Math.sin(a)*.012
        return [side*(x*(female?.83:.93)+w*Math.cos(a)),y-(female?.076:.014)+f*Math.sin(pitch),
          z-(female?.055:.009)-f*Math.cos(pitch),i%8===1||i%8===7?0x5c6a68:i%8===2||i%8===6?0x162025:0x334349,
          j>=2&&j<=5?shoulder(side*x,y,female):chest,u,v*4]
      })
      // Webbing passes through a three-bar ladder lock below the pad.
      if(Q.rich){
        const bar=(x,y,w,h)=>band([-h,h].map(t=>[side*(.149*(female?.83:.93)+x-.18*(y+t)),1.325+y+t-(female?.076:.014),.151-(female?.055:.009)+.11*(y+t),w]),0x292d31,chest)
        for(const x of [-.027,.027])bar(x,0,.007,.021)
        for(const y of [-.017,0,.017])bar(0,y,.057,.004)
      }
    }
  }else if(kind==='M02'||kind==='M03'||kind==='daura'){
    pattern='dhaka'
    // Low folded Dhaka crown with a slight forward peak. The two heads
    // differ most at the temples. Allow for their hair under the rear rim.
    const wide=kind!=='M03'
    rings([[.003,.093,.109],[0,.099,.117],[.004,.1,.118],[.068,.096,.107],
      [.092,.084,.1],[.099,.073,.094],[.098,.04,.065],[.098,.001,.001]],([h,rx,rz],a,u,v,j)=>{
      const t=h/.1,s=Math.sin(a),c=Math.cos(a),crease=t*t
      const x=rx*s*(wide?1.045:1.)*(1-.16*crease*Math.cos(2*a))-(wide?.012:.021)*t
      const y=1.71+h*(wide?1.13:1.05)+.006*c-.008*s+(wide?[0,0,0,.004,.008,.012,.016,.018][j]:0)+crease*(.011*c-(wide?.002:.008)*s+.006*Math.cos(5*a))
      return [x,y,.012+rz*c*(wide?1.065:1.045),wide?0xf5ece7:0xedc6c6,cap,6*u,h*9.2,j<2?.59:1-.36*crease*Math.abs(c)]
    },density(36,18,12))
    if(kind==='daura'){
      // A white folded tunic with a crossed tie, visible through the V.
      const white=0xe9dfc8,coal=0x353745
      rings([[.735,.208,.17],[.741,.212,.175],[.875,.203,.164],[.919,.19,.148],[.982,.176,.125],[1.053,.17,.117]],([h,rx,rz],a,u,v,j)=>{
        const x=Math.sin(a),z=Math.cos(a),p=1+.022*Math.sin(a*12+h*3)
        return [rx*x*p,h+.011*Math.sin(3*a),rz*z*p+.004,white,drape(h,a),0,0,.86+.1*Math.sin(12*a)+.017*j]
      },density(36,18,12))
      // Gathered suruwal. Separate leg panels allow each knee to lift
      // independently underneath the crossed tunic.
      const legs=[[.085,.059,.067],[.095,.061,.068],[.114,.067,.075],[.142,.06,.07],[.17,.057,.067],[.222,.063,.072],
        [.35,.071,.082],[.423,.077,.083],[.477,.084,.092],[.526,.081,.09],[.59,.094,.108],
        [.669,.099,.115],[.749,.096,.103],[.807,.09,.092],[.82,.088,.09]]
      for(const side of ['L','R'])rings(legs,([y,rx,rz],a,u,v,j)=>{
        const l=side==='L'?1:-1,k=T.MathUtils.smoothstep(y,.373,.571)
        const gather=Math.sin(a*9+y*6)*.003+Math.cos(3*a+48*y)*.003
        const x=l*(.118-.019*k)+(rx+gather)*Math.sin(a),z=-.018+.026*k+(rz+gather)*Math.cos(a)
        return [x,y+.006*Math.sin(a*3+v*6),z,white,[[side+'_Calf',1-k],[side+'_Thigh',k]],0,0,j===1?.57:.83+18*gather]
      },density(22,12,8))
      // The original sports shoes have black cuffs. Cut the entire
      // leg in one piece down to a leather shoe with a stitched welt.
      for(const sign of [-1,1]){
        const foot=fixed((sign>0?'L':'R')+'_Foot')
        const shoe=[[.002,.054,.126,.057],[.017,.057,.131,.057],[.021,.058,.132,.057],
          [.024,.057,.131,.057],[.044,.056,.127,.057],[.06,.052,.111,.045],
          [.081,.049,.086,.023],[.104,.05,.067,.003],[.112,.043,.054,0]]
        rings(shoe,([y,rx,rz,cz],a,u,v,j)=>{
          const x=rx*Math.sin(a),z=cz+rz*Math.cos(a)
          return [sign*(.117+.97*x+.244*z),y,-.015-.244*x+.97*z,j<2?0x372c29:j===2?0xa47b57:0x683e2e,foot,0,0]
        },density(22,12,8))
      }
      const suit=[[.964,.204,.179,.157],[.976,.205,.18,.157],[1.07,.202,.176,.151],[1.16,.198,.169,.145],[1.24,.196,.156,.142],[1.32,.209,.15,.148],[1.395,.208,.147,.15],[1.47,.2,.116,.141],[1.524,.165,.092,.108],[1.525,.076,.078,.091]]
      rings(suit,([y,rx,front,back],a,u,v,j)=>{
        const s=Math.sin(a),c=Math.cos(a),x=rx*s
        const V=c>.55?Math.max(0,1-Math.abs(s)*2.1):0
        const h=y-V*(j>4?(y-1.24)*.91:j<3?(1.09-y)*.32:0)-.03*Math.abs(s)**5*clamp((y-1.3)/.17,0,1)
        const z=(c>0?front:back)*Math.sign(c)*Math.abs(c)**.79+.029*V*clamp((y-1.26)*6,0,1)
        return [x,h,z,coal,j>4?shoulder(x,h):drape(h,a),0,0,j===0||j===8?.66:.93+.051*Math.sin(9*a)]
      },density(44,24,12))
      for(let j=0;j<4;j++){
        const h=.996+j*.064
        rings([[-.006,.002],[0,.007],[.006,.002]],([dy,r],a)=>[r*Math.sin(a),h+dy,.183-.016*j/3+r*Math.cos(a),0xba995f,drape(h,0),0,0],density(10,6,4))
      }
      const seam=path=>patch(2,path.length-1,(u,v,i,j)=>{
        const [x,y,z]=path[j];return [x+.005*(u-.5),y,z,0xb6a78c,chest,0,0,i===0?.6:1]
      })
      seam([[-.064,1.475,.102],[0,1.414,.131],[.057,1.36,.136],[.096,1.316,.13]])
      seam([[.07,1.479,.102],[0,1.414,.131],[-.048,1.36,.136]])
      seam([[.043,1.37,.14],[.054,1.338,.143],[.043,1.307,.142]])
    }
  }else if(kind==='down'){
    // Cross sections sampled on the underlying shirt. Each successive
    // baffle narrows towards the armhole and folds over the shoulder.
    const rows=lod?2:4
    const shape=[[.899,.191,.16,.137],[.985,.19,.159,.137],[1.065,.186,.161,.148],[1.15,.182,.156,.148],
      [1.234,.182,.154,.146],[1.31,.199,.153,.151],[1.39,.199,.149,.144],[1.465,.196,.126,.143],[1.513,.142,.098,.137]]
    const line=[]
    patch(density(40,20,12),8*rows,(u,v,i,j)=>{
      const a=u*tau,s=Math.sin(a),c=Math.cos(a),r=Math.min(7,Math.floor(v*8)),t=v*8-r
      const [h,rx,f,b]=shape[r].map((q,k)=>q+t*(shape[r+1][k]-q))
      const puff=Math.sin(Math.PI*t)**.62,fill=.0085*puff+.0022*Math.sin(23*a+r*2.3)*puff
      const x=(rx+fill)*s,y=h+.006*Math.sin(3*a+2*v)-.062*Math.abs(s)**4*T.MathUtils.smoothstep(h,1.3,1.51)
      const z=((c>0?f:b)+fill)*Math.sign(c)*Math.abs(c)**.84
      const bind=h>1.31?shoulder(x,y):drape(h,a)
      if(i===0)line.push([0,y,z+.004,.013,bind])
      return [x,y,z,0x294159,bind,u*4,v*2.4,.7+.3*puff+.052*Math.sin(29*a+v*5)]
    })
    rings([[1.496,.144,.117],[1.514,.123,.116],[1.523,.097,.104],[1.54,.089,.097]],([h,x,z],a,u,v)=>[x*Math.sin(a),h-.025*Math.abs(Math.sin(a)),z*Math.cos(a)-.018,0x293947,chest,u,v])
    band(line,0x55565a,chest)
  }else if(kind==='traffic'){
    // White traffic cap with a black peak, reflective bands and epaulettes.
    rings([[1.733,.1,.119],[1.737,.102,.12],[1.754,.103,.122],[1.756,.104,.123],
      [1.775,.13,.142],[1.781,.135,.144],[1.786,.134,.143],[1.797,.119,.129],
      [1.806,.088,.093],[1.81,.042,.047],[1.811,.001,.001]],([y,x,z],a,u,v,j)=>
      [x*Math.sin(a),y+.006*Math.cos(a),z*Math.cos(a)+.009,j<3?0x17202d:0xf1efe7,cap,u,v],density(48,28,16))
    patch(density(28,16,8),4,(u,v)=>{
      const a=(u-.5)*2.67,c=Math.cos(a)
      return [(.099+.008*v)*Math.sin(a),1.743-.014*(1-c)-.029*v*c,.01+(.11+.087*v*c)*c,0x161d27,cap,u,v,.64+.62*v]
    })
    patch(8,6,(u,v,i,j)=>{
      const w=[.001,.01,.014,.015,.015,.01,.001][j],gold=i<2||i>6||j<2||j>4||i===4
      return [(2*u-1)*w,1.755+.034*v,.137+.02*Math.sin(v*1.99),gold?0xf0ba4f:0x273750,cap]
    })
    for(const side of [-1,1]){
      const path=[[.106,1.013,.154],[.111,1.24,.165],[.117,1.376,.152],[.124,1.497,.099],[.127,1.51,.028],[.127,1.5,-.104],[.102,1.33,-.154],[.103,1.012,-.158]]
      patch(density(8,4,4),path.length-1,(u,v,i,j)=>{
        const [x,h,z]=path[j],stripe=Math.abs(u-.5)<.18
        return [side*x+(u-.5)*.081,h,z,stripe?0xd3ddd8:0xcada46,h>1.31?shoulder(side*x,h):drape(h,0),u,v]
      })
    }
    rings([[1.022,.194,.165],[1.057,.194,.165],[1.086,.194,.165],[1.113,.194,.165]],([y,x,z],a,u,v,j)=>[x*Math.sin(a),y,z*Math.cos(a),j===1||j===2?0xdbe2cf:0xcada46,drape(y,a),u,v],density(30,16,10))
  }else if(kind==='mask'||kind==='maleMask'){
    const row=[[1.49,.036,.046],[1.505,.048,.065],[1.521,.056,.071],[1.542,.06,.078],[1.56,.061,.08],[1.58,.059,.086]]
    patch(density(20,10,6),row.length-1,(u,v,i,j)=>{
      const [y,x,z]=row[j],s=u*2-1
      return [x*s,y+.018*(1-v)*s*s+.007*v*(1-Math.abs(s)),z-.053*Math.abs(s)**1.7,0xb3d6de,cap,u,v,j%2?.99:.71]
    })
    for(const s of [-1,1])band([[s*.057,1.578,.033,.003],[s*.075,1.587,-.021,.003],[s*.078,1.577,-.049,.003],[s*.078,1.545,-.055,.003],[s*.066,1.533,-.012,.003],[s*.049,1.52,.014,.003]],0xdddede,cap,[0,1,0])
  }else if(kind==='M05'){
    pattern='cane'
    const cane=0xcf934f,rim=0x976034
    // Doko with a turned double wicker lip, recessed interior and foot.
    rings([[.89,.001],[.894,.122],[.91,.125],[1.44,.242],[1.463,.249],[1.48,.246],[1.485,.224],[1.46,.219],[.93,.101],[.935,.001]],([y,r],a,u,v,j)=>{
      const x=r*Math.sin(a),z=r*.86*Math.cos(a)-.269-(y-.89)*.148
      return [x,y,z,[1,4,5,6].includes(j)?rim:cane,chest,u*3,(y-.89)*2,j>=7?.42:1]
    },density(36,20,12))
    // Naamlo. Radii in millimetres measured on the M05 forehead from
    // the low and high edges of the webbing, at 7.5 degree intervals.
    const profile=[
      [111,111,111,110,106,98,90,85,81,79,79,80,83],
      [109,109,109,106,101,93,88,82,79,78,79,80,83],
      [103,103,102,100,97,91,86,81,78,78,79,80,83],
      [98,99,99,98,95,89,84,79,77,78,79,80,83],
      [94,94,93,92,90,86,81,76,74,75,77,80,82],
      [89,88,87,86,85,82,77,74,72,72,75,80,80]
    ]
    const flax=0xdab07a
    patch(density(24,12,8),5,(u,v,i,j)=>{
      const a=(u-.5)*Math.PI,k=Math.round(Math.abs(u-.5)*24)
      // The low edge bridges the two brow ridges under animation.
      const brow=j<3&&k<=6?(3-j)*.0015:0
      const r=.001*profile[j][k]+(lod===2?.006:.0035)+brow
      return [r*Math.sin(a),1.701+v*.054,.015+r*Math.cos(a),flax,cap,4*u,v*.66,j===0||j===5?.79:1]
    })
    for(const side of [-1,1]){
      // Keep the loaded line outside the basket lip, then follow the taper
      // to its bottom. The top edge joins the temple on the head bone.
      const path=[[.086,1.728,.016,.054,cap],[.107,1.675,-.066,.034,cap],
        [.179,1.564,-.191,.027,[['Head',.46],['Spine2',.54]]],
        [.251,1.467,-.319,.028],[.253,1.433,-.335,.028],
        [.193,1.18,-.313,.028],[.129,.912,-.269,.026],[.112,.885,-.269,.025]]
      patch(density(4,2,2),path.length-1,(u,v,i,j)=>{
        const [x,y,z,w,bind]=path[j],t=(u-.5)*w,a=j===0?0:j<=2?.87:Math.PI/2
        return [side*x,y+Math.cos(a)*t,z-Math.sin(a)*t,flax,bind||chest,.5*u,12*v,.78+.22*Math.sin(u*Math.PI)]
      })
    }
  }else if(kind==='F02'){
    // Cardigan over a checked lungi to the ankle, wrapped to the left, with a cotton patuka round the waist.
    pattern='check'
    rings([[.112,.196,.152],[.1,.2,.158],[.118,.2,.158],[.3,.194,.158],[.5,.196,.166],[.68,.2,.168],[.84,.204,.172],[.93,.196,.166],[.99,.176,.15]],([y,x,z],a,u,v,j)=>{
      const t=clamp((.99-y)/.7,0,1),wrap=Math.exp(-(((Math.atan2(Math.sin(a-.55),Math.cos(a-.55)))/.12)**2))
      const f=1+t*(.022*Math.sin(5*a+.7)+.014*Math.sin(11*a+3*y))+.028*wrap
      return [x*Math.sin(a)*f,y+(y<.2?.02*Math.sin(a+.6):0),z*Math.cos(a)*f-.018,0x24385b,drape(y,a),u*3.4,y*2.7,(j===0?.55:.9+t*.12*Math.sin(5*a+1.6))*(1-.2*wrap)]
    })
    rings([[.955,.186,.158],[.968,.192,.164],[1.,.187,.158],[1.032,.181,.151],[1.043,.17,.141]],([y,x,z],a,u,v,j)=>
      [x*Math.sin(a),y+.008*Math.sin(2*a+1),z*Math.cos(a)-.016,0xe9dcc0,drape(y,a),u*3,v,j===0||j===4?.6:.86+.14*Math.sin(j*2.6+3*a)])
  }else if(['F03','F14','M14','F05'].includes(kind)){
    const monk=kind==='M14',kurta=kind==='F14',shawl=kind==='F05'
    const main=monk?0x5f1420:kurta?0x156861:shawl?0x69304d:0xbd132d
    const edge=monk?0xa8561f:kurta?0xf0c377:shawl?0xe49086:0xffbb54
    const hem=kurta?.505:monk?.152:.105
    pattern=monk?'linen':'brocade'
    if(!shawl){
      const p=[[hem+.01,.229,.18],[hem,.245,.191],[hem+.023,.244,.19],[hem+.036,.243,.189],[hem+.052,.241,.185],
        [.69,.218,.174],[.81,.212,.172],[.9,.209,.171],[.97,.201,.165],[1.042,.195,.158],[1.079,.181,.146]]
      if(!kurta)p.splice(5,0,[.368,.236,.179],[.431,.235,.182],[.488,.233,.183],[.57,.227,.18])
      if(kurta)p.push([1.15,.169,.143],[1.24,.171,.143],[1.32,.178,.148],[1.369,.187,.131],[1.407,.181,.107],
        [1.437,.149,.087],[1.451,.088,.081],[1.46,.078,.074])
      if(monk)p.push([1.14,.179,.145],[1.235,.185,.143],[1.326,.195,.143],[1.39,.202,.14],[1.462,.19,.119],
        [1.486,.144,.11],[1.506,.083,.09])
      rings(p,([y,rx,rz],a,u,v,j)=>{
        const s=Math.sin(a),c=Math.cos(a),t=clamp((1.06-y)/.63,0,1)
        const wave=.01*Math.sin(15*a+1.8*y)+.008*Math.cos(9*a-3*y)
        const waist=.005*Math.sin(y*87+s*4)*Math.exp(-(((y-1.044)*12)**2))
        const fold=(.22+t)*wave+waist
        const top=T.MathUtils.smoothstep(y,1.29,kurta?1.45:1.5)
        const h=y+.014*t*Math.sin(4*a)-top*(.031*s*s+.027*Math.max(c,0))
        const x=(rx+fold)*s,z=(rz+fold)*c-(kurta?.021+.036*top-.017*t:monk?-.006:.015)
        const shade=.94+fold*9-.06*Math.cos(a*3-y*4)
        return [x,h,z,[1,3].includes(j)||kurta&&j===p.length-2?edge:main,y>1.26?shoulder(x,h,kurta):drape(y,a),u*3,y*2,shade]
      })
    }
    if(kurta){
      // Loose cotton salwar, gathered at each ankle. Sandals follow the
      // foot bones' outward angle, including during the heel strike.
      const pants=[[.128,.054,.058],[.138,.055,.06],[.159,.061,.066],[.207,.075,.076],
        [.28,.081,.077],[.38,.088,.083],[.453,.091,.086],[.499,.094,.089],
        [.565,.088,.084],[.61,.086,.077],[.665,.081,.067]]
      for(const sign of [-1,1]){
        const side=sign>0?'L_':'R_',foot=fixed(side+'Foot')
        rings(pants,([y,rx,rz],a,u,v,j)=>{
          const q=T.MathUtils.smoothstep(y,.395,.585),fold=.006*Math.cos(7*a-5*y)+.003*Math.sin(13*a+21*y)
          const x=sign*(.121-.032*y)+(rx+fold)*Math.sin(a),z=-.071+.081*y+(rz+fold)*Math.cos(a)
          return [x,y+.005*Math.sin(a*3+v*5),z,0xefe0bd,[[side+'Calf',1-q],[side+'Thigh',q]],-1,0,j===1?.58:.9+19*fold]
        },density(22,14,8))
        const shoe=(x,y,z,c,shade=1)=>[sign*(.118+.97*x+.244*z),y,-.063-.244*x+.97*z,c,foot,-1,0,shade]
        rings([[.002,.05,.115],[.014,.052,.12],[.023,.05,.116],[.023,.001,.001]],
          ([y,x,z],a)=>shoe(x*Math.sin(a),y,.051+z*Math.cos(a),0x46291e),density(20,12,8))
        rings([[.022,.045,.109,.051],[.037,.046,.108,.052],[.054,.041,.089,.033],
          [.078,.039,.055,.007],[.108,.035,.043,0],[.155,.033,.04,0]],
          ([y,x,z,cz],a)=>shoe(x*Math.sin(a),y,cz+z*Math.cos(a),0x996045),density(20,12,8))
        for(const z of [.044,.115])patch(density(14,8,6),3,(u,v)=>{
          const angle=Math.PI*u
          return shoe(.05*Math.cos(angle),.018+(z>.1?.04:.063)*Math.sin(angle),z+.041*(v-.5),v===0?0x97643a:0x583322)
        })
      }
    }
    // A concertina of narrow overlapping front pleats tucked into the waist.
    if(kind==='F03')patch(density(42,24,12),11,(u,v,i,j)=>{
      const y=[.113,.126,.143,.159,.182,.368,.431,.488,.57,.703,.918,1.053][j]
      const x=(u-.5)*(.222-.111*v)+.014*v
      const a=Math.asin(x/.24),ridge=Math.sin(6*tau*u+v*.65)
      // The outer folds turn back onto the skirt, so nobody looks behind the pleats from the side.
      const z=(.227-.043*y)*Math.cos(a)+.014*ridge*(1-.43*v)-.062*T.MathUtils.smoothstep(Math.abs(u-.5),.38,.5)
      return [x,y+.005*ridge,z,j===1||j===3?edge:main,drape(y,a),u*.46,y*2,.76+.32*ridge]
    })
    if(!shawl){
      // From the right hip across the breast to the left shoulder. The
      // outer border sags more than the tucked edge. Continue across the
      // shoulder seam to the back rather than starting another floating flap.
      const route=monk?[
        [-.178,1.05,.071,.145],[-.123,1.123,.129,.245],[-.067,1.191,.153,.28],
        [.02,1.247,.165,.303],[.082,1.349,.155,.244],[.126,1.427,.115,.146],
        [.128,1.49,.062,.125],[.13,1.508,-.02,.127],[.129,1.474,-.103,.134],
        [.111,1.335,-.151,.176],[.041,1.207,-.16,.246],[-.112,1.081,-.145,.189],[-.178,1.05,-.064,.14]
      ]:[
        [-.188,1.012,.057,.113],[-.151,1.048,.114,.159],[-.081,1.112,.144,.207],
        [.013,1.191,.149,.225],[.078,1.279,.146,.195],[.114,1.37,.099,.143],
        [.118,1.42,.043,.119],[.12,1.448,-.03,.116],[.119,1.444,-.087,.115],
        [.109,1.393,-.15,.136],[.094,1.273,-.17,.176],[.086,1.071,-.186,.179],
        [.095,.82,-.204,.196],[.102,.79,-.205,.199],[.108,.765,-.205,.2]
      ]
      patch(density(24,12,6),route.length-1,(u,v,i,j)=>{
        const [sx,sy,sz,width]=route[j],k=u-.5,w=k*width*(kurta?.75:1)
        const diagonal=clamp((1.44-sy)/.24,0,1)*(j<7||monk?1:0)
        const x=sx+w*(1-.38*diagonal),h=sy-.77*w*diagonal-.015*Math.sin(Math.PI*u)
        const ripple=.008*Math.sin(u*23+v*6)+.005*Math.sin(u*13-v*9)
        const z=sz+Math.sign(sz)*(ripple+.01-.034*k*k)-(j===7?.011:0)
        const border=u<.065||u>.935||!monk&&j===13
        return [x,h,z,border?edge:main,h>1.24?shoulder(x,h,!monk):drape(h,0),u*.96,3*v,.85+11*ripple]
      })
    }else{
      // Fold the hem above the upper arm, narrow the sides under the armpit.
      const profile=[[1.039,.203,.163],[1.045,.213,.172],[1.065,.215,.172],[1.08,.214,.175],[1.14,.212,.178],[1.25,.222,.19],[1.308,.217,.177],[1.34,.214,.168],[1.354,.21,.162]]
      rings(profile,([y,rx,rz],a,u,v,j)=>{
        const s=Math.sin(a),c=Math.cos(a),under=Math.abs(s)**4*(1-v)
        const h=y+s*.03+.021*Math.cos(2*a)+.103+.148*under+.027*Math.sin(a*3+v*1.25)
        const ripple=.009*Math.sin(7*a-v*3)+.005*Math.sin(23*v+2*s)
        const r=1+ripple-Math.max(0,h-1.39)*1.8
        return [(rx-.058*under)*s*r,h,(rz+ripple)*c*r-.014,[1,7].includes(j)?edge:main,drape(h,a),u*3,v,.86+7*ripple]
      })
    }
  }
  function drape(y,a){
    if(y>=1.22)return chest
    if(y>.9){
      const t=clamp((y-.9)/.32,0,1)
      return [['Spine2',t],['Pelvis',1-t]]
    }
    const l=clamp(.5+1.65*Math.sin(a),0,1),t=clamp((.59-y)/.22,0,1)
    if(y>.71){
      const seat=T.MathUtils.smoothstep(y,.71,.9)
      return [['L_Thigh',l*(1-seat)],['R_Thigh',(1-l)*(1-seat)],['Pelvis',seat]]
    }
    return [['L_Thigh',l*(1-t)],['R_Thigh',(1-l)*(1-t)],['L_Calf',l*t],['R_Calf',(1-l)*t]]
  }
  if(!indices.length)return null
  const geometry=new T.BufferGeometry()
  for(const [name,arr,size] of [['position',pos,3],['color',color,3],['uv',uv,2],['skinWeight',weights,4]])geometry.setAttribute(name,new T.Float32BufferAttribute(arr,size))
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  const cut={geometry,bones,pattern}
  wardrobes.set(key,cut)
  return cut
}
export function wardrobe(body,meshes,kind,uniforms,variant){
  const extra=meshes.some(o=>o.userData.levels?.[3])
  const cut=extra&&({M02:'daura',M08:variant?variant%2?'maleMask':'':'traffic',M17:'down',F08:'mask'})[kind]||kind
  const close=tailor(cut,0)
  if(!close)return
  body.updateMatrixWorld(true)
  const mat=new T.MeshLambertMaterial({map:weave(close.pattern),side:T.DoubleSide,vertexColors:true})
  if(kind==='C02'||cut==='daura'||cut==='down'||kind==='F02'||kind==='M14'||kind==='F03'||kind==='F14'){
    // Trim the fabric underneath a wrap in rest space. Sleeves, hands,
    // shoes and exposed lower legs remain intact when the gait changes.
    const shirt=meshes.find(o=>/body/.test(o.material.name))
    if(!trimmed.has(shirt.geometry)){
      const low={C02:.131,M17:.942,M02:-1,F02:.13,M14:.172,F03:.153,F14:-1}[kind]
      const high={C02:.7,M17:1.345,M02:1.222,F02:1.018,M14:1.365,F03:1.037,F14:1.6}[kind]
      const point=new T.Vector3()
      const cover=g=>Array.from({length:g.attributes.position.count},(_,i)=>{
        shirt.getVertexPosition(i,point)
        return point.y>low&&point.y<high&&Math.abs(point.x)<(point.y<.3?.5:.235)
      })
      const original=shirt.geometry,light=cover(original)
      trimmed.set(original,shirt.userData.levels.map((g,i)=>{
        shirt.geometry=g
        const covered=i===3?cover(g):light
        shirt.geometry=original
        const geo=new T.BufferGeometry(),index=[]
        for(const [name,a] of Object.entries(g.attributes))geo.setAttribute(name,a)
        const idx=g.index.array
        for(let i=0;i<idx.length;i+=3){
          const a=idx[i],b=idx[i+1],c=idx[i+2]
          if(!covered[a]||!covered[b]||!covered[c])index.push(a,b,c)
        }
        return geo.setIndex(index)
      }))
    }
    shirt.userData.levels=trimmed.get(shirt.geometry)
  }
  // Dye only the woven field. Preserve gold borders and contrasting trim.
  const dyed=['down','F14','F05','F03','F02'].includes(cut)
  if(dyed&&variant!=null)mat.color.set([0xa3243e,0x236e6a,0x445580,0xb86837,0x622f59,0x666c45][(variant*2+Number(kind.slice(1)))%6])
  if(kind.startsWith('C'))mat.color.set([0xffffff,0xabb9dd,0xffb18e,0x80d1c3][variant%4])
  const clothing=new T.SkinnedMesh(close.geometry,receiveCityShadows(mat,uniforms))
  const patch=mat.onBeforeCompile
  mat.onBeforeCompile=s=>{patch(s);characterLight(s)}
  mat.customProgramCacheKey=()=>'night-textile'
  clothing.userData.levels=[close.geometry,tailor(cut,1).geometry,tailor(cut,2).geometry]
  clothing.userData.batchInfo={part:'WARDROBE',style:dyed?1:0,pattern:close.pattern,matColor:mat.color}
  clothing.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.16)
  const skel=new T.Skeleton(close.bones.map(b=>body.getObjectByName('Bip01_'+b)))
  const rig=body.getObjectByName('Bip01')
  if(rig&&rig.userData.rev!==undefined)attachFastSkeleton(skel,rig,()=>rig.userData.rev)
  clothing.bind(skel)
  body.add(clothing);meshes.push(clothing)
}
