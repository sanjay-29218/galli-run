// Monsoon valley. Keep the density mask's tracks and paving. Between
// them the grass changes over tens of metres, independent of tile edges.
export const meadow=`
      if(id==65.||id==113.||id==45.||id==62.||id==63.){
        vec2 landUV=(vP.xz-patchAt)/640.;
        float mask=1.-smoothstep(.36,.49,max(abs(landUV.x-.5),abs(landUV.y-.5)));
        vec2 wear=textureLod(density,landUV,1.8).rg*mask;
        float path=max(smoothstep(.06,.48,wear.r),smoothstep(.04,.32,wear.g));
        float lush=.68*noise(vP.xz*.033)+.32*noise(vP.xz*.37);
        float plot=fract(vTint.r+floor(vUV.y)*.617);
        float planted=id==65.?(1.-smoothstep(.08,.6,vTint.b)):0.;
        float terrace=groundRise/3.+.13*lush;
        float lip=smoothstep(.65,.94,fract(terrace))*(1.-smoothstep(.10,.55,fwidth(terrace)));
        vec3 grass=mix(vec3(.128,.172,.082),vec3(.212,.242,.115),lush);
        vec3 paddy=mix(vec3(.118,.176,.068),vec3(.24,.258,.108),plot);
        vec3 sward=mix(grass,paddy,planted*.76);
        float bed=0.;
        if(id==62.){
          // Under the trees lie leaves and low green; from afar the same ground is the crowns.
          float crown=.62*noise(vP.xz*.15)+.38*noise(vP.xz*.43);
          float away=smoothstep(90.,270.,dist);
          vec3 litter=mix(vec3(.092,.128,.052),vec3(.165,.138,.08),smoothstep(.34,.7,.6*noise(vP.xz*.51)+.4*noise(vP.xz*2.3)));
          vec3 crowns=mix(vec3(.024,.055,.024),vec3(.092,.15,.056),smoothstep(.27,.74,crown));
          sward=mix(litter,crowns,away);
          n=normalize(n+away*1.1*vec3(crown-noise(vP.xz*.15+vec2(.5,0.)),0.,crown-noise(vP.xz*.15+vec2(0.,.5))));
        }else{
          // Yards between houses are trodden: the ground of land-shader.js shows through.
          float built=smoothstep(.07,.24,textureLod(density,landUV,5.).r*mask);
          bed=built*smoothstep(.34,.62,.6*noise(vP.xz*.27)+.4*noise(vP.xz*1.7));
        }
        float value=clamp(.52+dot(tex,vec3(1.1,1.5,.65)),.55,1.45);
        float blade=noise(vP.xz*12.);
        float fringe=noise(vP.xz*.83);
        value*=1.+(.45*(blade-.5)+.28*(fringe-.5))*(1.-smoothstep(12.,60.,dist));
        path=max(.8*bed,smoothstep(.16,.9,path+.23*(fringe-.5)+.16*(blade-.5)));
        tex=mix(sward*value*(1.-.25*lip*planted),tex,.13+.85*path);
      }
`
// Smooth the canopy at distance and keep a broad tonal contrast between
// developed terraces and the forested escarpment. No summit data here.
export const valleyCover=`
  float villages=smoothstep(.04,.64,census.x);
  float slopeMask=smoothstep(.012,.12,1.-normal.y);
  float canopy=smoothstep(.19,.78,.56*slopeMask+.32*smoothstep(55.,390.,p.y)+.43*cover.x+.12*parcel.x);
  canopy*=1.-.89*villages;
  canopy=mix(canopy,.94,smoothstep(.2,.75,wooded));
  vec3 trees=mix(vec3(.017,.056,.035),vec3(.060,.122,.052),.67*cover.x+.33*parcel.x);
  // Clumps of crowns, ten to forty metres wide, keep a wooded hill from looking mown.
  float clump=textureLod(vapour,p.xz*.00037,max(0.,log2(max(1.,dist/2400.)))).a;
  trees=mix(trees,mix(vec3(.018,.044,.020),vec3(.088,.128,.046),.6*clump+.4*parcel.x),.75*wooded);
  trees*=mix(.91+.18*crowns,.60+.50*clump+.34*crowns,wooded);
  float contour=p.y/7.5+.38*cover.x+.22*parcel.x;
  float bund=smoothstep(.72,.94,fract(contour))*(1.-smoothstep(1200.,5000.,dist));
  vec3 rice=mix(vec3(.072,.145,.044),vec3(.166,.219,.068),.44*cover.x+.37*parcel.x+.19*seed);
  // Retain the parcel colours and terrace edges on the open ground.
  rice=mix(rice,field,.74*(1.-smoothstep(.07,.21,1.-normal.y)));
  rice*=1.-.20*bund*slopeMask;
  #ifdef SURVEY
  vec2 cell=(p.xz+vec2(6016.,8192.))/vec2(14336.,17408.);
  vec4 survey=texture2D(coverMap,cell)*(1.-border);
  // Filtered forest edges also pass through the farmland code. Change
  // cover continuously to avoid a bright outline around every wood.
  canopy=mix(canopy,.94,smoothstep(.38,.94,survey.a));
  #else
  // A map tile knows what it draws here. Loose things only know the neighbourhood.
  vec4 survey=seen.x<0.?vec4(.34,.10,0.,0.)*villages:seen;
  canopy=mix(canopy,.94,survey.a);
  #endif
  // One rule for tiles and relief: roofs, streets, and between them yards, trodden and planted.
  vec3 base=mix(rice,trees,canopy);
  vec3 yard=mix(base*.74,mix(vec3(.128,.122,.088),vec3(.205,.188,.148),.6*roof.x+.4*parcel.y),.62*villages);
  // Concrete in the sun, here and there red or blue tin.
  vec3 roofTone=mix(vec3(.150,.146,.132),vec3(.315,.300,.272),roof.y);
  roofTone=mix(roofTone,mix(vec3(.225,.105,.070),vec3(.105,.170,.225),step(.5,roof.y)),.7*smoothstep(.70,.80,parcel.y));
  #ifndef SURVEY
  if(ownTone.x>=0.)roofTone=mix(roofTone,ownTone,.8);
  #endif
  vec3 roofs=mix(mix(yard,roofTone,smoothstep(.04,.90,survey.r)),vec3(.085,.094,.101),.85*survey.g);
  villages=max(villages,max(survey.r,survey.g));
  urban=villages;
  land=mix(base,roofs,.91*villages);
`
// The far land of Pokhara, for tiles and relief: in the place of country() and valley() of src/far-land.js.
export const pokharaLand=`
#ifdef SURVEY
uniform sampler2D coverMap;
#else
// What this pixel of a map tile shows: roof, street, -, wood. Below zero: not known.
vec4 seen=vec4(-1.);
vec3 ownTone=vec3(-1.);
#endif
// How the ground leans, from its height in this and the next pixels: the hills keep their shape where
// the tiles hand over to the relief. Walls and trees stand upright and tell nothing: take a mild slope.
vec3 groundLean(vec3 p){
  vec3 a=dFdx(p),b=dFdy(p);
  float turn=a.x*b.z-b.x*a.z,size=length(a.xz)*length(b.xz);
  if(abs(turn)<=.15*size||size<1e-9)return vec3(0.,1.-.08*smoothstep(20.,150.,p.y),0.);
  vec2 g=clamp(vec2(a.y*b.z-b.y*a.z,a.x*b.y-b.x*a.y)/turn,-1.4,1.4);
  // The plain is drawn in large facets that lean a few degrees: keep it one piece.
  return normalize(vec3(-g.x,0.,-g.y)*smoothstep(.08,.44,length(g))+vec3(0.,1.,0.));
}
// Fields, woods, farms and towns without light. lamps: what burns there after dark.
// trace: how open, how wet the ground is, for the mist.
vec3 country(vec3 p,vec3 normal,float dist,out vec3 lamps,out vec2 trace){
  vec2 uv=(p.xz-vec2(4800.,512.))/vec2(20480.,16384.)+.5;
  uv=clamp(uv,.5/256.,1.-.5/256.);
  vec2 census=textureLod(vapour,uv,0.).gb;
  #ifdef WILD
  float border=1.;census=vec2(0.);
  #else
  float border=1.-smoothstep(-560.,330.,surveyMargin(p.xz));
  #endif
  // The map repeats: beyond the survey it would show the villages of the other side.
  float wooded=max(0.,1.-2.*census.x)*(1.-border);
  census.x=max(0.,2.*census.x-1.)*(1.-border);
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
${valleyCover}  land*=.68+.49*cover.x+.20*.32*(roof.y-.5);
  census.y=min(1.,2.*census.y)*step(census.y,.5);
  lamps=vec3(1.,.56,.25)*(smoothstep(.857,.989,roof.y)*smoothstep(.47,.71,cover.y)*urban*1.45*border);
  // Streets too far to draw still glow between the roofs.
  lamps+=vec3(.15,.092,.044)*(urban*(.35+1.5*parcel.y*roof.y)*mix(1.,.5,smoothstep(900.,5500.,dist)));
  trace=vec2(green,census.y*(1.-border));
  return land;
}
vec3 valley(vec3 p,vec3 normal,vec3 haze,float dist){
  vec3 lamps;vec2 trace;
  // The same tones as on the relief (src/range/look.js).
  vec3 land=country(p,normal,min(dist,14000.),lamps,trace);
  float upland=smoothstep(60.,260.,p.y);
  #ifndef LOW
  land=mix(land,vec3(dot(land,vec3(.3,.5,.2)))*vec3(1.06,1.,.74),.38*upland);
  land*=1.+upland*.95*(textureLod(vapour,p.xz/4300.+.61,max(0.,log2(max(1.,dist/1500.)))).a-.5);
  #endif
  land*=(1.+1.5*(textureLod(vapour,p.xz/5200.,0.).r-.5))*mix(1.,.78,smoothstep(150.,600.,p.y));
  land=land*(bounce*(.62+.30*normal.y)+direct*max(0.,dot(normal,solarDir)))+lamps*afterDark;
  vec4 way=airBetween(p.y,dist,(p-cameraPosition)/max(.01,dist),haze,.4+.7*trace.x+.8*trace.y);
  return land*way.a+way.rgb;
}
`
