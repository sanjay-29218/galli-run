// Dents, scratches, cracked glass and dead lamps on the instanced vehicles, without new
// geometry. An instance says which of eight wounds it carries in controls.z (32 for each);
// everything else skips all of it at one comparison.
export const SLOTS=8,HITS=4
const floats=n=>({value:new Float32Array(n*4)})
// at: x y z depth · way: x y z width · body: scratches front rear left right · pane: the same
// for glass · tyre: flat by corner · size: half length, half width, height, seed
// more: lamps as bits, mud, bumpers as bits, how far the body sinks on a flat
export const wounds={hurtAt:floats(SLOTS*HITS),hurtWay:floats(SLOTS*HITS),hurtBody:floats(SLOTS),hurtPane:floats(SLOTS),
  hurtTyre:floats(SLOTS),hurtSize:floats(SLOTS),hurtMore:floats(SLOTS)}
const vary=`varying vec4 hurt;varying vec3 hurtGlass,hurtSite;varying vec2 hurtDirt;
`
// `pro`: the close-up bodies (src/cars-pro.js), whose surface numbers differ from the light fleet's.
export function wearShader(shader,{pro=false,glass=false}={}){
  Object.assign(shader.uniforms,wounds)
  const paint='tag==1.'+(pro?'':'||tag==2.'),lamps=pro?'tag==3.||tag==4.||tag==8.||tag==9.||tag==13.||tag==14.':'tag==3.||tag==4.||tag==10.||tag==17.'
  const pane=glass?'true':pro?'false':'tag==6.'
  const own=pro?'':'&&_rig.x>=0.&&_rig.x<11.'
  shader.vertexShader=vary+`uniform vec4 hurtAt[${SLOTS*HITS}],hurtWay[${SLOTS*HITS}],hurtBody[${SLOTS}],hurtPane[${SLOTS}],hurtTyre[${SLOTS}],hurtSize[${SLOTS}],hurtMore[${SLOTS}];
  // Nearest the blow the metal goes in furthest; folds run across it.
  float hurtFold(vec3 p,vec3 q,float wide){
    float d=length((p-q)*vec3(1.,.82,1.))/wide,f=max(0.,1.-d*d);
    return f*f*(.80+.20*sin(p.x*17.+p.y*29.+p.z*13.));
  }
  `+shader.vertexShader.replaceAll('controls.z','mod(controls.z,32.)')
    .replace('#include <defaultnormal_vertex>',`
    float hurtSlot=floor(controls.z/32.+.01);
    hurt=vec4(0.);hurtGlass=vec3(0.);hurtSite=position;hurtDirt=vec2(0.);
    bool hurtWheel=_rig.z>.001${pro?'&&tag!=12.':''};
    vec3 hurtMove=vec3(0.);
    if(hurtSlot>.5${own}){
      int n=int(hurtSlot)-1;
      vec4 size=hurtSize[n],more=hurtMore[n],scratch=hurtBody[n],flat4=hurtTyre[n];
      vec3 p=position,slope=vec3(0.);
      if(!hurtWheel){
        for(int i=0;i<${HITS};i++){
          vec4 at=hurtAt[n*${HITS}+i],way=hurtWay[n*${HITS}+i];
          if(at.w>.001){
            float f=hurtFold(p,at.xyz,way.w);
            hurtMove+=way.xyz*at.w*f;hurt.x=max(hurt.x,f*min(1.,at.w*4.5));
            slope+=(p-at.xyz)/way.w*f*at.w*1.9;
          }
        }
        objectNormal=normalize(objectNormal-slope*(1.-abs(dot(normalize(objectNormal),vec3(0.,1.,0.)))*.4)+vec3(1e-5));
        // The body settles on the corner whose tyre is flat.
        float ahead=clamp(.5+.62*p.z/size.x,0.,1.),left=clamp(.5+.5*p.x/size.y,0.,1.);
        hurtMove.y-=more.w*mix(mix(flat4.w,flat4.z,left),mix(flat4.y,flat4.x,left),ahead);
      }
      float front=smoothstep(.72,.95,p.z/size.x),rear=smoothstep(.72,.95,-p.z/size.x),flank=1.-max(front,rear);
      float worn=front*scratch.x+rear*scratch.y+flank*smoothstep(.45,.8,abs(p.x)/size.y)*(p.x>0.?scratch.z:scratch.w);
      hurt.w=hurtSlot+.9*clamp(worn,0.,1.);
      float side=abs(normal.x)>.66?1.:0.;
      float state=side>.5?(p.x>0.?hurtPane[n].z:hurtPane[n].w):(p.z>0.?hurtPane[n].x:hurtPane[n].y);
      hurt.y=state;
      vec2 centre=vec2(fract(size.w*7.31)-.5,fract(size.w*3.77)-.5)*vec2(side>.5?1.3:.8*size.y,.16);
      hurtGlass=vec3((side>.5?p.zy:p.xy)-centre-vec2(0.,size.z*.79),fract(size.w));
      float bit=(p.z>0.?0.:2.)+(p.x>0.?0.:1.);
      hurt.z=mod(floor(more.x/exp2(bit)+.001),2.);
      // The bar in front of the crash beam has come off: what is behind it is black.
      float bar=mod(floor(more.z/(p.z>0.?1.:2.)+.001),2.);
      hurtDirt=vec2(more.y*(1.-smoothstep(.25,1.15+size.z*.15,p.y))*(.7+.3*rear),
        bar*step(size.x-.2,abs(p.z))*step(p.y,size.z*.30)*step(.2,p.y));
    }
    #include <defaultnormal_vertex>`)
    .replace('vec4 site=vec4(transformed,1.);',`
    if(hurtSlot>.5){
      if(hurtWheel){
        int n=int(hurtSlot)-1;
        float flat1=_rig.w>0.?(_rig.y>0.?hurtTyre[n].x:hurtTyre[n].y):(_rig.y>0.?hurtTyre[n].z:hurtTyre[n].w);
        if(flat1>.99){
          // The rim comes down, the rubber stays on the road and bulges.
          float floor1=_rig.w>0.?(_rig.y<0.?struts.y:struts.x):(_rig.y<0.?struts.w:struts.z);
          float low=transformed.y-hurtMore[n].w,under=max(0.,floor1+.006-low);
          transformed.y=low+under;transformed.x+=sign(transformed.x-_rig.y)*under*.42;
        }
      }else if(dot(transformed,transformed)>1e-5)transformed+=hurtMove;
    }
    vec4 site=vec4(transformed,1.);`)
  shader.fragmentShader=vary+`
  float hurtRnd(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  float hurtSoft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hurtRnd(i),hurtRnd(i+vec2(1.,0.)),f.x),mix(hurtRnd(i+vec2(0.,1.)),hurtRnd(i+vec2(1.,1.)),f.x),f.y);}
  // Eleven rays from the blow and three rings between them, each with its own bend.
  vec2 hurtCrack(vec2 q,float seed,float spread,float thin){
    float r=length(q),a=atan(q.y,q.x)/6.283185*11.+.21*sin(r*17.+seed*40.),k=floor(a),u=fract(a);
    float own=hurtRnd(vec2(k,seed*31.)),off=abs(u-.25-.5*own)*r*.571;
    float line=(1.-smoothstep(thin*.4,thin,off))*step(r,spread*(.35+.9*fract(own*7.3)));
    float rr=r*(.96+.1*own);
    for(int i=0;i<3;i++){float R=spread*(.10+.13*float(i));
      line=max(line,(1.-smoothstep(thin*.4,thin,abs(rr-R)))*step(.34,hurtRnd(vec2(k+float(i)*13.,seed*57.))));}
    return vec2(line,(1.-smoothstep(.0,.06+spread*.05,r)));
  }
  `+shader.fragmentShader.replace('#include <alphatest_fragment>',`
    float hurtLine=0.;
    if(hurt.w>.5){
      float worn=fract(hurt.w)/.9;
      if(${paint}){
        // Long thin strokes through the paint, primer under them, bare steel where it folded.
        vec2 along=vec2((hurtSite.z+hurtSite.x)*1.6,hurtSite.y*88.);
        float stroke=hurtSoft(along+vec2(hurtSoft(hurtSite.zy*3.)*2.,0.)),patch1=hurtSoft(hurtSite.zy*vec2(2.1,5.3)+hurtSite.x*1.7);
        float bare=smoothstep(1.02-.5*worn,1.1-.42*worn,stroke*.72+patch1*.5);
        float crease=smoothstep(.52,.86,hurt.x*(.55+.75*hurtSoft(hurtSite.zy*21.+hurtSite.x*13.)));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.31,.30,.285),vec3(.17,.105,.07),step(.62,patch1)),max(bare*.86,crease*.8));
        diffuseColor.rgb*=1.-.36*hurt.x;
      }
      if(hurtDirt.y>.5&&!(${lamps}))diffuseColor.rgb=vec3(.021,.02,.019)*(1.+hurtSoft(hurtSite.xy*vec2(9.,40.)));
      if(${pane}&&hurt.y>.5){
        float thin=max(.0035,length(fwidth(hurtGlass.xy))*.75);
        vec2 crack=hurtCrack(hurtGlass.xy,hurtGlass.z,hurt.y>1.5?1.5:.62,thin);
        if(hurt.y>1.5){
          // Only the teeth round the frame are left.
          float tooth=hurtSoft(hurtGlass.xy*vec2(9.,11.)+hurtGlass.z*17.)+.25*hurtSoft(hurtGlass.xy*31.);
          if(length(hurtGlass.xy*vec2(1.,1.9))<.36+.5*tooth)discard;
        }
        hurtLine=clamp(crack.x+crack.y*.7*hurtSoft(hurtGlass.xy*160.),0.,1.);
      }
      float mud=hurtDirt.x*(.55+.75*hurtSoft(hurtSite.zy*vec2(5.,7.)+hurtSite.x*3.)+.35*hurtSoft(hurtSite.zy*37.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.215,.150,.092),clamp(mud,0.,${glass?'.0':'.86'}));
    }
    #include <alphatest_fragment>`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    if(hurt.x>.03){
      vec2 fold=vec2(hurtSoft(hurtSite.zy*vec2(8.,11.)+hurtSite.x*5.),hurtSoft(hurtSite.zy*vec2(17.,9.)+7.3))-.5;
      normal=normalize(normal+vec3(fold*hurt.x*1.15,0.));
    }`)
    // The last word before the haze: lamps without a bulb, cracks that catch the light.
    .replace('outgoingLight=aerial(',`
    if(hurt.w>.5){
      if(hurt.z>.5&&(${lamps})){
        float shard=hurtSoft(hurtSite.xy*70.);
        outgoingLight=mix(vec3(.012,.011,.01),diffuseColor.rgb*cityIrradiance(actualWorld,surfaceNormal,block,1.,night)*.9,step(.7,shard));
      }
      if(hurtLine>0.)diffuseColor.a=max(diffuseColor.a,hurtLine*.86);
      outgoingLight+=hurtLine*(.12+.55*cityIrradiance(actualWorld,surfaceNormal,block,1.,night));
    }
    outgoingLight=aerial(`)
}
// The bike under the player has a rig of its own (src/bikes-pro.js): scuffs, mud, a dead headlamp.
export const saddle={hurtBike:{value:new Float32Array(4)}}
export function bikeWear(shader,{paint,lamp}){
  Object.assign(shader.uniforms,saddle)
  shader.fragmentShader='uniform vec4 hurtBike;\n'+shader.fragmentShader.replace('diffuseColor.rgb=base;',`
    if(hurtBike.x+hurtBike.y>.01){
      float mark=grain3(site*vec3(9.,140.,14.))*.7+grain3(site*vec3(7.,11.,5.))*.5;
      float bare=smoothstep(1.03-.5*hurtBike.x,1.10-.42*hurtBike.x,mark)*(${paint.map(n=>'m=='+n).join('||')}?1.:.35);
      base=mix(base,vec3(.30,.29,.275),bare*.85);lacquer*=1.-bare;rough=mix(rough,.6,bare);
      float mud1=hurtBike.y*(1.-smoothstep(.10,.85,site.y))*(.45+.9*grain3(site*vec3(21.,17.,21.)));
      mud1=clamp(mud1,0.,.88);base=mix(base,vec3(.215,.150,.092),mud1);lacquer*=1.-mud1;metal*=1.-mud1;rough=mix(rough,.95,mud1);
    }
    diffuseColor.rgb=base;`).replace('outgoingLight=aerial(',`
    if(hurtBike.z>.5&&m==${lamp})outgoingLight*=.10+.25*step(.68,grain3(site*60.));
    outgoingLight=aerial(`)
}
export function rideWear(w){
  if(!w){saddle.hurtBike.value.fill(0);return}
  const v=saddle.hurtBike.value
  v[0]=Math.min(1,w.scratch.reduce((a,b)=>a+b,0)*.7);v[1]=w.mud;v[2]=w.lamps[0]&&w.lamps[1]||w.lamps[0]+w.lamps[1]&&w.engine>.2?1:0
}
// Copy one wound into its slot. Sizes in metres; x to the driver's left.
export function fill(slot,w,k){
  const s=slot-1,{hurtAt,hurtWay,hurtBody,hurtPane,hurtTyre,hurtSize,hurtMore}=wounds
  for(let i=0;i<HITS;i++){
    const h=w.hits[i],n=4*(s*HITS+i)
    if(!h){hurtAt.value[n+3]=0;continue}
    hurtAt.value[n]=h.x;hurtAt.value[n+1]=h.y;hurtAt.value[n+2]=h.z;hurtAt.value[n+3]=h.depth
    hurtWay.value[n]=h.nx;hurtWay.value[n+1]=-.12;hurtWay.value[n+2]=h.nz;hurtWay.value[n+3]=h.wide
  }
  for(let i=0;i<4;i++){
    hurtBody.value[4*s+i]=w.scratch[i];hurtPane.value[4*s+i]=w.panes[i];hurtTyre.value[4*s+i]=w.tyres[i]===1?1:0
  }
  let lamps=0
  for(let i=0;i<4;i++)if(w.lamps[i])lamps+=2**i
  hurtSize.value.set([k.l,k.w,k.height,w.seed%97+.137],4*s)
  hurtMore.value.set([lamps,w.mud,(w.bumper[0]?1:0)+(w.bumper[1]?2:0),k.wheel*.2],4*s)
}
