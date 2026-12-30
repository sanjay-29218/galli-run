import {bikeWear} from './damage/shader.js'
import {LENS} from './lens.js'
import {Q} from './quality.js'
// Finish of the realistic two-wheelers. One material serves the ridden bike,
// parked ones and traffic: what a surface is made of arrives per vertex in
// `_look` = [material, part, open sky 0..255, spare] (assets/source/vehicles/bikes).
// Graphics classes come from the host, as in fleet-view.js.

// Colours per bike, in the order of its paints: tank, seat, lamp housing.
export const FINISHES={
  gorkha:[
    [0x7c0a10,0x94683c,0x08080a],[0x08090b,0x15130f,0x08090b],[0x51543a,0x2a1c13,0x51543a],
    [0x7a8a94,0x17140f,0x0b0b0d],[0x0d2b26,0x7a4524,0x0b0b0d],[0xb9a07a,0x3a2416,0x15120f]
  ],
  // Tank, saddle, second colour (screens, guards, side panels, rim stripes).
  baagh:[
    [0x0a3f9c,0x131315,0x0b0b0d],[0x8a0d12,0x131315,0x15161a],[0x0b0b0d,0x131315,0x8f1218],
    [0xd9a50e,0x131315,0x15161a],[0x9aa0a4,0x131315,0x17181c],[0xb8460f,0x131315,0x0b0b0d]
  ],
  sathi:[
    [0x0a0a0c,0x121214,0x2f55b5],[0x640b10,0x121214,0x15161a],[0x10204c,0x121214,0x15161a],
    [0x0b0b0d,0x121214,0x15161a],[0x43484c,0x121214,0x15161a],[0x17362c,0x121214,0x15161a]
  ],
  danfe:[
    [0x1560c4,0x141416,0xf0efec],[0xc3230f,0x141416,0xf0efec],[0xe8e8e4,0x8e1710,0x15161a],
    [0x178a3c,0x141416,0xf0efec],[0x15161a,0x141416,0xd8a010],[0xe0660c,0x141416,0x15161a]
  ],
  himal:[
    [0xe4e5e3,0x161618,0x1a1c1f],[0x2d4a58,0x161618,0x1a1c1f],[0x7d2413,0x161618,0x1a1c1f],
    [0x55584a,0x161618,0x1a1c1f],[0x15171a,0x161618,0x2a2d30],[0xa98b5a,0x161618,0x1a1c1f]
  ]
}
// Where the exhaust leaves the head, and how far its colours run.
const HEAT={gorkha:[-.034,.628,.165,.20],baagh:[-.03,.60,.165,.24],sathi:[-.02,.36,.285,.16],danfe:[-.02,.64,.14,.30],himal:[-.03,.608,.16,.26]}
// The ridden bike's clocks move: needles and seven-bar figures over the printed
// faces, in pixels of the picture sheet. `kmh` is the road speed.
const CLOCKS=`
      float bar7(vec2 p,int d){
        // Bits: top, upper right, lower right, bottom, lower left, upper left, middle.
        int bits=int[10](63,6,91,79,102,109,125,7,127,111)[d];
        float on=0.;
        for(int i=0;i<7;i++){
          if((bits>>i&1)==0)continue;
          bool flat1=i==0||i==3||i==6;
          vec2 c=i==0?vec2(.5,0.):i==3?vec2(.5,2.):i==6?vec2(.5,1.):vec2(i==1||i==2?1.:0.,i==1||i==5?.5:1.5);
          vec2 e=abs(p-c);if(!flat1)e=e.yx;
          on=max(on,step(e.x,.40)*step(e.y,.10));
        }
        return on;
      }
      float figures(vec2 px,vec2 right,float w,float v){
        float on=0.;int n=int(v+.5);
        for(int i=0;i<3;i++){
          if(i>0&&n==0)break;
          on=max(on,bar7((px-right+vec2(w*(1.+1.45*float(i)),0.))/w,n%10));n/=10;
        }
        return on;
      }
      float needle(vec2 px,vec2 c,float r,float a){
        vec2 q=px-c,d=vec2(sin(a),-cos(a));float t=dot(q,d);
        return max(step(-.18*r,t)*step(t,r)*step(abs(dot(q,vec2(-d.y,d.x))),r*mix(.045,.015,t/r)),step(length(q),r*.12));
      }
      vec3 clocks(vec3 c,vec2 px,float kmh){
        float on=0.;vec3 ink=vec3(.012,.018,.012);
        if(px.x>768.&&px.y<256.){on=needle(px,vec2(896.,128.),88.,-2.356+4.712*min(kmh,165.)/160.);ink=vec3(.5,.03,.01);}
        else if(px.x>512.&&px.x<768.&&px.y>256.&&px.y<512.){
          if(px.x<676.){on=needle(px,vec2(596.,384.),58.,-2.356+4.712*clamp(.09+kmh/115.,0.,1.));ink=vec3(.8,.09,.02);}
          else on=figures(px,vec2(748.,346.),17.,kmh);
        }else if(px.x>512.&&px.x<768.&&px.y>512.&&px.y<640.)on=figures(px,vec2(650.,547.),29.,kmh);
        return mix(c,ink,on);
      }`
const linear=(T,hex)=>new T.Color(hex)
// Every bike keeps its own colour for life: it follows from the paint number or
// from the place where it was first parked.
export const paintOf=seed=>(Math.imul(seed|0,-1640531527)>>>13)%6

// Linear base colour and roughness, then metalness and lacquer, by material.
const TABLE=[
  ['paint',1,1,1,.42,.35,1],['panel',1,1,1,.42,.2,1],['chrome',.90,.91,.93,.04,1,0],['polished',.84,.84,.83,.21,1,0],
  ['cast',.54,.54,.53,.44,.9,0],['enamel',.007,.007,.008,.16,0,1],['plastic',.020,.020,.021,.52,0,0],['tyre',.011,.011,.012,.82,0,0],
  ['rubber',.014,.014,.015,.66,0,0],['seat',1,1,1,.50,0,0],['piping',.75,.68,.56,.6,0,0],['headlamp',.9,.92,.95,.05,1,0],
  ['red',.42,.008,.010,.10,0,1],['amber',.80,.20,.012,.12,0,1],['decal',1,1,1,.35,0,.4],['badge',1,1,1,.42,.35,1],
  ['disc',.47,.46,.45,.30,1,0],['gold',.62,.38,.10,.24,1,0],['mirror',.86,.88,.9,.02,1,0],['steel',.52,.52,.52,.26,1,0],
  ['skin',.42,.2,.12,.6,0,0],['shirt',1,1,1,.85,0,0],['helmet',1,1,1,.2,0,1],['trousers',.02,.03,.055,.9,0,0],
  ['visor',.01,.012,.016,.06,0,1],['dark',.004,.004,.004,.9,0,0],['finned',.020,.020,.021,.5,.2,0],['drl',.9,.93,1,.2,0,0],
  ['screen',.03,.032,.036,.05,0,1],['pillion',1,1,1,.85,0,0],['shawl',1,1,1,.9,0,0],['topi',.35,.09,.05,.9,0,0],
  ['case',1,1,1,.5,0,.4],['rack',.013,.013,.014,.45,0,0]
]
const f=n=>Number(n).toFixed(4)
const index=Object.fromEntries(TABLE.map((r,i)=>[r[0],i]))

export function proBikes(T,{receive,lit,sheet,sky,fine=true}){
  // `use`: 'ridden' (named parts moved by the rig), 'parked' (instances) or
  // 'traffic' (instances whose wheels, bars and lamps follow `controls`).
  function material(kind,use,axles,state={brake:{value:0},signal:{value:0},on:{value:0},finish:{value:0},gauge:{value:0}}){
    const mat=receive(new T.MeshLambertMaterial({side:T.DoubleSide}),lit),city=mat.onBeforeCompile
    const coats=FINISHES[kind],many=use!=='ridden'
    mat.name='pro-'+kind
    mat.defines={...(fine&&{FINE:1}),...(fine&&HEAT[kind]&&{HOT:`vec4(${HEAT[kind].map(f)})`}),...(many&&{MANY:1}),...(use==='traffic'&&{RIG:1})}
    mat.customProgramCacheKey=()=>'pro-bike-3-'+kind+use+'-'+fine+'-'+coats.length
    const coat={value:coats.flat().map(hex=>linear(T,hex))}
    mat.onBeforeCompile=shader=>{
      city(shader)
      Object.assign(shader.uniforms,{sheet:{value:sheet},panorama:{value:sky},coat,brake:state.brake,signal:state.signal,lampOn:state.on,finishAt:state.finish,gauge:state.gauge??{value:0},axles:{value:axles}})
      const vary=`flat varying vec3 kind;varying float open,high;varying vec3 site;varying vec2 st;flat varying vec3 dye[3],lamps;flat varying float serial;\n`
      shader.vertexShader=vary+`attribute vec4 _look;uniform vec3 coat[${coats.length*3}];
        #ifdef RIG
        attribute vec4 controls;uniform vec3 axles[3];
        vec3 pitched(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
        vec3 yawed(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);}
        #else
        uniform float brake,signal,lampOn;
        #endif
        #ifdef MANY
        attribute vec2 finish;
        #else
        uniform float finishAt;
        #endif
        ${shader.vertexShader}`.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        #ifdef RIG
        if(_look.y==2.||_look.y==3.)objectNormal=pitched(objectNormal,controls.x);
        if(_look.y==1.||_look.y==2.)objectNormal=yawed(objectNormal,-controls.y*.49);
        #endif`).replace('#include <begin_vertex>',`#include <begin_vertex>
        #ifdef RIG
        if(_look.y==2.)transformed=pitched(transformed-axles[1],controls.x)+axles[1];
        if(_look.y==3.)transformed=pitched(transformed-axles[2],controls.x)+axles[2];
        if(_look.y==1.||_look.y==2.)transformed=yawed(transformed-axles[0],-controls.y*.49)+axles[0];
        if(_look.y==4.&&controls.w>0.)transformed=axles[0];
        lamps=vec3(mod(controls.z,2.),floor(controls.z*.5)-1.,step(.001,controls.w));
        #else
        lamps=vec3(brake,signal,lampOn);
        #endif
        #ifdef MANY
        int which=int(finish.x)*3;serial=finish.y;
        #else
        int which=int(finishAt)*3;serial=finishAt;
        #endif
        for(int i=0;i<3;i++)dye[i]=coat[which+i];
        kind=vec3(_look.xy,0.);open=_look.z/255.;high=_look.w/180.;site=position;st=uv;`)
      const tools=`#include <common>
      ${vary}uniform sampler2D sheet,panorama;uniform float wet,gauge;
      ${many?'':CLOCKS}
      ${LENS}
      const vec4 PIGMENT[${TABLE.length}]=vec4[${TABLE.length}](${TABLE.map(r=>`vec4(${r.slice(1,5).map(f)})`)});
      const vec2 BODY[${TABLE.length}]=vec2[${TABLE.length}](${TABLE.map(r=>`vec2(${r.slice(5,7).map(f)})`)});
      vec3 metalSpec;
      float hash13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
      float grain3(vec3 p){
        vec3 i=floor(p),w=fract(p);w=w*w*(3.-2.*w);
        return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),w.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),w.x),w.y),
          mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),w.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),w.x),w.y),w.z);
      }
      // What polished metal sees: the sky above uneven rooftops, sunlit and
      // shaded house fronts, and paving that darkens below the machine itself.
      vec3 around(vec3 d,float rough,float night,float shade){
        float az=atan(d.z,d.x),soft=.012+rough*.55;
        vec2 uv=vec2(.5+az/6.283185,.5-asin(clamp(d.y,-1.,1.))/3.14159);
        vec3 sky=1.7*pow(textureLod(panorama,uv,1.+rough*7.).rgb,vec3(2.2))*(1.-.93*night);
        sky=mix(sky,skyTop+bounce*.6,.25);
        float block=az*4.1,cell=floor(block),edge=smoothstep(0.,.03+rough,fract(block))*smoothstep(1.,.97-rough,fract(block));
        float pick=fract(sin(cell*12.98)*43758.5),roof=.10+.27*pick;
        roof*=mix(.72,1.,edge);
        vec3 front=mix(vec3(.30,.135,.075),vec3(.44,.38,.30),step(.52,fract(pick*7.3)));
        float panes=smoothstep(.35,.4,fract(block*5.))*smoothstep(.75,.7,fract(block*5.))*smoothstep(.3,.36,fract(d.y*15.))*smoothstep(.8,.74,fract(d.y*15.));
        front*=1.-.62*panes*(1.-smoothstep(.05,.3,rough));
        vec2 flat2=normalize(d.xz+1e-4);
        front*=bounce*.9+direct*.55*max(0.,-dot(flat2,normalize(sunDir.xz+1e-4)));
        front*=mix(.30,1.,smoothstep(.0,.07+soft,d.y));
        front+=night*panes*vec3(.55,.31,.10)*step(.5,fract(pick*3.7));
        vec3 paving=vec3(.31,.295,.27)*(bounce+direct*max(0.,sunDir.y)*(1.-.75*shade*smoothstep(-.35,-.85,d.y)));
        paving*=mix(.30,1.,smoothstep(-1.,-.45,d.y));
        // The far end of the street lies in shade: the dark line that makes chrome read as chrome.
        paving*=mix(.24,1.,smoothstep(.0,-.20-soft,d.y));
        vec3 c=mix(paving,front,smoothstep(-.015-soft,.015+soft,d.y));
        return mix(c,sky,smoothstep(roof-soft,roof+soft,d.y));
      }
      float ggx(float nh,float a){float d=(nh*a*a-nh)*nh+1.;return a*a/(3.14159*d*d+1e-6);}
      vec3 ruffle(vec3 n,vec3 p,float h){
        vec3 px=dFdx(p),py=dFdy(p),a=cross(py,n),b=cross(n,px);
        float det=dot(px,a);
        vec3 r=abs(det)*n-sign(det)*(dFdx(h)*a+dFdy(h)*b);float l=dot(r,r);
        return l>1e-30?r*inversesqrt(l):n;
      }\n`
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',()=>tools).replace('#include <color_fragment>',`#include <color_fragment>
      #ifdef MANY
      if(tooClose(actualWorld,fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))))discard;
      #endif
      int m=int(kind.x+.5);
      float brake=lamps.x,signal=lamps.y,lampOn=lamps.z;
      vec4 pigment=PIGMENT[m];vec2 make=BODY[m];
      vec3 base=pigment.rgb;float rough=pigment.a,metal=make.x,lacquer=make.y,relief=0.,glow=0.;
      vec3 shine=vec3(0.);
      float far=length(actualWorld-cameraPosition),crisp=1.-smoothstep(4.,9.,far);
      if(m==${index.paint}||m==${index.badge})base=dye[0];
      if(m==${index.panel})base=dye[2];
      if(m==${index.seat})base=dye[1];
      ${kind==='gorkha'?`if(m==${index.enamel}&&kind.y==1.&&high>.80)base=dye[2];`:''}
      if(m==${index.badge}){
        vec4 art=texture2D(sheet,st);
        base=mix(base,pow(art.rgb/max(art.a,.01),vec3(2.2)),art.a);metal*=1.-art.a;
      }
      if(m==${index.decal}){
        vec2 q=st;
        // Three registrations share the first plate's place on the sheet.
        vec2 px=q*vec2(textureSize(sheet,0));
        if(px.x>=256.&&px.x<512.&&px.y>=768.&&px.y<896.)q.x+=.25*mod(floor(serial),3.);
        vec4 art=texture2D(sheet,q);if(art.a<.5)discard;
        base=pow(art.rgb/art.a,vec3(2.2));${many?'':'\n        base=clocks(base,px,gauge);'}
      }
      if(m==${index.tyre}){
        // Moulded grooves on the crown, fine rings on the wall.
        float around1=st.x*46.,v=st.y-.5,side=abs(v);
        float crown=1.-smoothstep(.215,.235,side);
        float zig=abs(fract(around1)-.5)*.034,centre=1.-smoothstep(.006,.011,abs(v-zig+.0085));
        float rib=1.-smoothstep(.006,.011,abs(side-.105-zig*.6));
        float cut=fract(around1*.5+side*3.4+step(0.,v)*.5);
        float sipe=smoothstep(.0,.03,cut)*smoothstep(.16,.13,cut)*step(.03,side);
        float groove=crown*max(max(centre,rib),sipe);
        float ring=(1.-crown)*(.5+.5*sin(side*420.))*smoothstep(.5,.42,side)*.25;
        // A dull line of dust where the wall meets the road.
        base=mix(base,vec3(.17,.135,.10),smoothstep(.215,.25,side)*smoothstep(.31,.26,side)*.13*(.5+grain3(vec3(st.x*90.,side*30.,serial))));
        groove*=mix(.55,1.,crisp);
        base*=1.-.72*groove;relief=-(groove*.0016+ring*.0003);rough+=.1*groove;
      }
      if(m==${index.disc}){
        vec2 q=st-.5;float r=length(q),a=atan(q.y,q.x);
        float hole=1.;
        for(int i=0;i<3;i++){
          float R=.108+.0125*float(i),n=24.,t=(fract(a/6.283185*n+float(i)*.333)-.5)*6.283185/n*R;
          hole=min(hole,smoothstep(.0028,.0036,length(vec2(t,r-R))));
        }
        base=mix(vec3(.006),base,mix(.75,hole,crisp));metal*=hole;
        rough+=.10*sin(r*2600.)*crisp;
      }
      #ifdef FINE
      if(crisp>0.){
        if(m==${index.seat}){float g=grain3(site*620.);relief+=.00016*g*crisp;rough+=.12*g;}
        if(m==${index.cast}||m==${index.finned}){float g=grain3(site*700.),close=1.-smoothstep(1.1,2.8,far);relief+=.00020*g*close;rough+=.16*(g-.5)*close;}
        if(m==${index.polished}){float g=grain3(site*vec3(60.,1400.,60.));rough+=.10*(g-.4);relief+=.00002*g*crisp;}
        if(m==${index.rubber}&&kind.y<.5&&high>.72){float g=.5+.5*sin((site.y+site.z*.25)*520.);relief+=.0012*g;base*=.55+.6*g;}
        if(m==${index.plastic}||m==${index.rubber})relief+=.00007*grain3(site*1100.)*crisp;
      }
      #endif
      #ifdef HOT
      if((m==${index.chrome}||m==${index.steel})&&kind.y<.5){
        // Straw, then violet and blue, where the pipe leaves the head.
        float t=1.-smoothstep(.02,HOT.w,distance(site,HOT.xyz));
        base*=mix(vec3(1.),mix(vec3(.86,.66,.36),vec3(.42,.40,.62),smoothstep(.62,.95,t)),smoothstep(.05,.45,t)*.75);
      }
      #endif
      // Road dust settles low, in corners and on ledges.
      float cloud=grain3(site*vec3(19.,27.,19.))*.6+grain3(site*vec3(61.,83.,61.))*.4;
      float worn=.55+.45*fract(serial*.37);
      float dust=(1.-smoothstep(.02,.50,high+.22*cloud))*(.14+.46*cloud)+(1.-open)*.10*cloud;
      dust*=worn*(1.-.65*wet);
      if(m==${index.headlamp}||m==${index.mirror}||m==${index.decal})dust*=.4;
      base=mix(base,vec3(.215,.165,.115),clamp(dust,0.,.6));
      rough=mix(rough,.85,clamp(dust*1.2,0.,.8));lacquer*=1.-.8*dust;metal*=1.-.75*dust;
      rough=clamp(mix(rough,rough*.55,wet*.6),.02,1.);
      diffuseColor.rgb=base;`).replace('outgoingLight=aerial(',`
      vec3 I=normalize(actualWorld-cameraPosition),N=surfaceNormal;
      if(dot(N,I)>0.)N=-N;
      vec3 Nc=N;
      // From the camera: in Bhaktapur whole metres leave no room for the grain of the paint.
      vec3 nearby=-(vViewPosition*mat3(viewMatrix));
      #ifdef FINE
      if(relief!=0.)N=ruffle(N,nearby,relief);
      if(lacquer>.5){
        // Orange peel: the lacquer is never quite flat.
        float peel=grain3(site*150.)*.6+grain3(site*330.)*.4;
        Nc=ruffle(Nc,nearby,peel*.00010*crisp);
      }
      #endif
      float openness=open*open*(3.-2.*open),ndv=max(.02,-dot(N,I));
      float sunlit=(1.-block)*smoothstep(.12,.55,open);
      vec3 R=reflect(I,N),H=normalize(sunDir-I);
      vec3 F0=mix(vec3(.04*(1.-lacquer)),base,metal);
      vec3 F=F0+(max(vec3(1.-rough),F0)-F0)*pow(max(0.,1.-ndv),5.)*(1.-lacquer*(1.-metal));
      // Straight down there is only the bike's own shade.
      float hidden=mix(.10,1.,clamp(openness+.12,0.,1.));
      vec3 spec=around(R,rough,night,block)*F*(1.-.35*rough)*hidden;
      float nl=max(0.,dot(N,sunDir)),alpha=max(.045,rough*rough);
      spec+=direct*min(14.,ggx(max(0.,dot(N,H)),alpha)*.25/max(.25,ndv))*nl*F*sunlit;
      spec+=localLight(actualWorld,R,night)*F*.55*hidden;
      vec3 lightOn=cityIrradiance(actualWorld,N,1.-sunlit,mix(.10,1.,open),night);
      outgoingLight=diffuseColor.rgb*(1.-metal)*lightOn+spec;
      #ifdef FINE
      if((m==${index.paint}||m==${index.badge}||m==${index.panel})&&far<3.2){
        // Aluminium flakes under the lacquer wink as the eye moves.
        vec3 cell=floor(site*1500.);float r1=hash13(cell),r2=hash13(cell+7.7);
        vec3 fn=normalize(N+vec3(r1-.5,r2-.5,fract(r1*9.7)-.5)*.75);
        float wink=pow(max(0.,dot(fn,H)),70.)*sunlit+.05*pow(max(0.,-dot(fn,I)),30.);
        outgoingLight+=metal*base*wink*(1.-smoothstep(1.2,3.2,far))*direct*5.;
      }
      #endif
      if(lacquer>0.){
        float fc=(.04+.96*pow(max(0.,1.-max(0.,-dot(Nc,I))),5.))*lacquer;
        vec3 Rc=reflect(I,Nc);
        vec3 gloss=around(Rc,.03+.10*(1.-lacquer),night,block)*hidden;
        gloss+=direct*min(30.,ggx(max(0.,dot(Nc,H)),.022)*.2)*max(0.,dot(Nc,sunDir))*sunlit*.25;
        gloss+=localLight(actualWorld,Rc,night)*.5;
        outgoingLight=outgoingLight*(1.-fc)+gloss*fc*mix(1.,.8,wet);
      }
      if(m==${index.headlamp}){
        // Silvered bowl behind fluted glass.
        float r=1.-st.y,a=st.x*6.283185;
        vec3 axis=normalize(N+I*.0),bowl=normalize(reflect(refract(I,N,.66),normalize(N*1.6+I*.5)));
        float flute=.5+.5*sin(a*0.+site.x*420.);
        vec3 inner=around(normalize(bowl+vec3(0.,.35*sin(r*9.),0.)),.12,night,block)*(.42+.38*flute);
        inner*=mix(.35,1.,smoothstep(1.,.78,r));
        inner+=vec3(.5,.52,.55)*smoothstep(.20,.13,r)*(bounce+direct*.3);
        outgoingLight=mix(inner,around(reflect(I,Nc),.02,night,block),.05+.75*pow(max(0.,1.-ndv),4.));
        outgoingLight+=lampOn*(.12+night)*mix(vec3(1.4,1.16,.78),vec3(6.,5.2,3.9),smoothstep(.9,.1,r))*(.75+.25*flute);
      }
      if(m==${index.red}||m==${index.amber}){
        // Prisms moulded inside the lens.
        vec2 g=abs(fract(site.xy*170.)-.5);
        float prism=.70+.6*max(g.x,g.y);
        outgoingLight*=mix(1.,prism,crisp);
        if(m==${index.red})outgoingLight+=lampOn*(.7*night+2.1*brake)*prism*vec3(1.,.022,.010);
        else outgoingLight+=step(.5,-site.x*signal*20.)*prism*vec3(3.4,1.05,.02);
      }
      if(m==${index.drl})outgoingLight+=lampOn*vec3(1.7,1.8,2.);
      outgoingLight=aerial(`)
      if(!many)bikeWear(shader,{paint:[index.paint,index.badge,index.panel],lamp:index.headlamp}) // src/damage
    }
    mat.userData.state=state
    return mat
  }
  // Tenths of a millimetre on disk, metres in memory.
  function unpack(g){
    const a=g.attributes.position
    if(!a||a.array instanceof Float32Array)return g
    const n=a.count,out=new Float32Array(n*3)
    for(let i=0;i<n;i++)for(let k=0;k<3;k++)out[i*3+k]=a.getComponent(i,k)*1e-4
    g.setAttribute('position',new T.BufferAttribute(out,3))
    return g
  }
  return {material,unpack}
}

const hasPack=file=>!!globalThis.galliPacks?.has(file)
// Loads every pack into `models`, beside the older bikes: `scene` for the rider's
// rig, `ridden` for its paint and lamps, `parked` for the kerb.
export function bikeShed(T,{receive,lit,sky,fine=true}){
  const kinds={}
  let kit
  async function load(art,pace){
    if(!hasPack('bikes-sheet.webp'))return
    // A pack that fails leaves its bike to the light model of its family.
    const sheet=await art.loadTexture('bikes-sheet').catch(()=>null)
    if(!sheet)return
    sheet.anisotropy=8
    kit=proBikes(T,{receive,lit,sheet,sky,fine})
    for(const name of Object.keys(FINISHES)){
      // Scooters (src/scooters-pro.js) come in packs of their own name.
      const id=(hasPack('scooters-'+name+'.glb')?'scooters-':'bikes-')+name
      if(!hasPack(id+'.glb'))continue
      const {scene}=await art.loadModel(id).catch(()=>({})),levels=[]
      if(!scene)continue
      scene.traverse(o=>{if(o.isMesh)kit.unpack(o.geometry)})
      for(const o of [...scene.children])if(/_\d$/.test(o.name)){levels[+o.name.at(-1)]=o.geometry;scene.remove(o)}
      const fork=scene.getObjectByName('fork').position
      const axles=[fork.clone(),fork.clone().add(scene.getObjectByName('wheel_F').position),scene.getObjectByName('wheel_R').position.clone()]
      kinds[name]={levels,axles}
      art.models[name]={scene,ridden:state=>kit.material(name,'ridden',axles,state),parked:(level=0)=>{ // plots: 1 is the lighter shape for bikes down the street
        if(!levels[level])return null
        const g=share(levels[level]),paint=new T.InstancedBufferAttribute(new Float32Array(32),2)
        g.setAttribute('finish',paint)
        return [{geometry:g,material:kit.material(name,'parked',axles),finish(n,s){
          s.finish??=Math.round(s.x*31+s.z*57);paint.setXY(n,paintOf(s.finish),Math.abs(s.finish)%97);paint.needsUpdate=true
        }}]
      }}
      await pace?.()
    }
  }
  // Instances add their own attributes, so each use needs a separate shell
  // round the same vertex data.
  function share(g){
    const out=new T.BufferGeometry();out.setIndex(g.index)
    for(const [k,a] of Object.entries(g.attributes))out.setAttribute(k,a)
    return out
  }
  const LIMITS=[12,30,40]
  // Same calls as proCars: which body, one put per vehicle, one finish per frame.
  function fleet(scene,older,olderMaterial){
    const batches=[],sets={},last={},m=new T.Matrix4()
    function batch(geometry,material,limit,near,name,extra){
      const mesh=new T.InstancedMesh(share(geometry),material,limit)
      for(const [key,size] of [['controls',4],extra])mesh.geometry.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(limit*size),size))
      mesh.setColorAt(0,new T.Color())
      mesh.name=name;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false
      ;(near?scene:scene.parent??scene).add(mesh);batches.push(mesh);return mesh
    }
    for(const [name,{levels,axles}] of Object.entries(kinds)){
      const mat=kit.material(name,'traffic',axles)
      sets[name]=levels.map((g,i)=>batch(g,mat,LIMITS[i],i===0,'pro-'+name+'_'+i,['finish',2]))
    }
    // Beyond the reach of the dressed riders the older fleet's figures sit on
    // the saddle: the same meshes with the machine left out of the index.
    const figures={}
    for(const family of ['moto','scooter'])for(const lod of [1,2]){
      const from=older.find(o=>o.name===family+'_'+lod)?.geometry
      if(!from)continue
      const rig=from.attributes._rig,index=from.index.array,keep=[]
      const person=i=>{const p=rig.getX(i);return p<0||rig.getY(i)===1&&rig.getZ(i)===0||p>=11&&p<=16}
      for(let i=0;i<index.length;i+=3)if(person(index[i]))keep.push(index[i],index[i+1],index[i+2])
      const g=share(from);g.setIndex(keep)
      ;(figures[family]??=[])[lod-1]=batch(g,olderMaterial,40,lod===1,'pro-rider-'+family+lod,['outfit',4])
    }
    return {
      has:name=>Object.hasOwn(sets,name),sit:()=>null,axles:name=>kinds[name].axles,
      body:c=>sets[c.kind]&&c.kind,
      reset(){for(const b of batches)b.count=0;for(const k in last)delete last[k]},
      put(name,c,matrix,color,occupancy,signal,own){
        // The bike under the player is drawn by the rider's own rig.
        if(own)return
        const set=sets[name],d=c.distance
        let lv=d<24**2?0:d<71**2?1:2
        while(lv<set.length-1&&set[lv].count>=LIMITS[lv])lv++
        const mesh=set[lv],n=mesh.count
        if(n>=LIMITS[lv])return
        mesh.count++;mesh.setMatrixAt(n,matrix)
        const flags=(c.braking?1:0)+2+2*signal
        mesh.geometry.attributes.controls.setXYZW(n,c.spin??0,c.steer??0,flags,occupancy)
        mesh.geometry.attributes.finish.setXY(n,paintOf(c.colour??0),(c.id??7)%97)
        const figure=figures[c.k.family]?.[lv===2?1:0]
        if(occupancy<=0||!figure||figure.count>=40)return
        const k=figure.count++
        figure.setMatrixAt(k,m.copy(matrix));if(c.k.saddle)figure.setMatrixAt(k,m.multiply(lift.makeTranslation(0,c.k.saddle,0)))
        figure.setColorAt(k,color)
        figure.geometry.attributes.controls.setXYZW(k,0,0,2,occupancy)
        figure.geometry.attributes.outfit.setXYZW(k,c.shirt??0x557087,c.helmet??0x222838,c.fabric??0xb4431c,c.load??0)
      },
      finish(){
        for(const b of batches){
          b.visible=b.count>0
          if(!b.visible)continue
          b.instanceMatrix.needsUpdate=true;if(b.instanceColor)b.instanceColor.needsUpdate=true
          for(const k of ['controls','finish','outfit'])if(b.geometry.attributes[k])b.geometry.attributes[k].needsUpdate=true
        }
      }
    }
  }
  const lift=new T.Matrix4()
  return {load,fleet}
}
// Close-up cars and close-up bikes behind one door.
export function together(cars,bikes){
  if(!cars||!bikes)return cars||bikes||null
  const by=name=>bikes.has(name)?bikes:cars
  // A taken bike with its own rider rig stays on that rig after a quality
  // change. Its put() skips the traffic body, keeping just the contact shadow.
  return {axles:bikes.axles,body:c=>c.bike?Q.rich||c.fleet?bikes.body(c):null:cars.body(c),sit:name=>by(name).sit?.(name),reset(){cars.reset();bikes.reset()},
    put(name,...rest){by(name).put(name,...rest)},finish(){cars.finish();bikes.finish()}}
}
