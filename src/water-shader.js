import {shadows,lighting} from './sunlight.js'
import {cloudDeck} from './sky.js'
import {LAND,vec} from './land-tone.js'

// The surface of all water. One program for every body; what differs (river, pond, lake ...)
// comes with the corner points: see src/water.js for the kinds and how to add a body.
// Loops here have a fixed count, and nothing of this file is in the city's own shader.
//
// Rows per kind: [ripples in calm air, ripples in a gust, clouding per metre, rise of the bank],
// [foam, scum along the shore, share of long waves, follows the shore map].
const rows=`
const vec4 BODY[7]=vec4[7](
  vec4(.034,.100,2.1,.12), // river
  vec4(.010,.060,2.6,.42), // pond
  vec4(.010,.105,.55,.16), // lake
  vec4(.095,.150,6.5,.16), // glacier river
  vec4(.009,.056,2.4,0.),  // tank: a pond between stone walls
  vec4(.012,.026,.30,0.),  // pool: a clean basin
  vec4(.060,.110,2.1,.12)  // wake: the river behind a stone
);
const vec4 HABIT[7]=vec4[7](
  vec4(1.,0.,.0,1.),vec4(0.,1.,.10,1.),vec4(0.,.12,.36,1.),vec4(1.,0.,.12,1.),
  vec4(0.,.55,.12,0.),vec4(0.),vec4(1.,0.,0.,1.)
);`

export const waterFragment=`
  uniform float time,wet,night,sight,wind,mirrorOn,stirred;
  uniform vec3 fogColor,mirrorShift;
  uniform vec2 patchAt,mirrorSize;
  uniform vec4 shoreAt,stir[6],stirWay[6];
  uniform mat4 mirrorView;
  uniform sampler2D waves,shoreMap,mirror,density,emitters;
  uniform samplerCube heavens;
  varying vec3 vTint,vN,vRelative;
  varying vec2 vUV;
  varying float vTile;
  vec3 vP;
  ${shadows}
  // land: far water turns into the river on the map of the city (far-map.js, which declares scans).
  #define PLAN
  #if LEVEL == 0
  #define FLATREAD
  #endif
  ${lighting}
  ${cloudDeck}
  ${rows}
  // Rounded between its points: plain blending draws straight-edged contours.
  float noise(vec2 p){vec2 i=floor(p),f=p-i;return textureLod(vapour,(i+f*f*(3.-2.*f)+.5)/256.,0.).a;}
  // Noise drawn out along the current. (Turning the plane by the current instead would tear: far
  // from the middle of the map the smallest turn moves the pattern by metres.)
  float drawn(vec2 p,vec2 along){return .5+1.7*(.36*noise(p)+.32*noise(p+along)+.32*noise(p-along)-.5);}
  float hash(vec2 p){return textureLod(vapour,(floor(p)+.5)/256.,0.).a;}
  // The sky in a direction, with the mountains; on Low the plain colours of it.
  vec3 heaven(vec3 d,float lod){
    #if LEVEL == 0
      float up=clamp(d.y,0.,1.);
      float cover=smoothstep(.50,.72,textureLod(vapour,cloudUV(d,up,time),1.6).r+cloud*.34)*smoothstep(.02,.22,up);
      vec3 low=horizonTint(fogColor,d);
      return mix(mix(low,skyTop,1.-exp(-up*4.75)),low,cover*.72);
    #else
      return textureLod(heavens,d,lod).rgb;
    #endif
  }
  // Slope of the water where one tile of the wave field covers \`size\` metres, turned by \`turn\`.
  // The field is flat on average, so far away the mip levels calm it down by themselves; what
  // they swallow comes back as roughness (\`lost\`).
  vec2 field(vec2 g,vec2 gx,vec2 gy,float size,vec2 turn,vec2 drift,bool slow){
    mat2 m=mat2(turn.x,turn.y,-turn.y,turn.x);
    vec4 s=textureGrad(waves,(m*g+drift)/size,(m*gx)/size,(m*gy)/size)*5.-2.5;
    return (slow?s.ba:s.rg)*m;
  }
  float lost(float dots,float size){return smoothstep(-1.5,5.,log2(max(.0001,dots*256./size)));}
  #if LEVEL == 2
  // What stands behind the shore, taken from the last picture (src/water.js keeps it, with
  // 1/depth in alpha). On screen a mirrored ray is a straight line and 1/depth runs evenly along
  // it. The steps are closest at both ends: at the bank, and at the hills far off. Whatever is further away than the water
  // itself and nearer than the ray has been hit; what stands in front of the water never counts.
  // Never blended: between a man and the sky behind him lies every depth there is.
  float behind(vec2 uv){return texelFetch(mirror,ivec2(uv*mirrorSize),0).a;}
  vec4 reflected(vec3 ray,float rough){
    vec4 a=mirrorView*vec4(vRelative+mirrorShift,1.),d=mirrorView*vec4(ray,0.);
    if(d.w<.03||a.w<.12)return vec4(0.);
    vec2 s0=a.xy/a.w*.5+.5,way=d.xy/d.w*.5+.5-s0;
    // Up to the edge of the picture.
    vec2 room=mix(-s0,1.-s0,step(0.,way))/(way+vec2(1e-6)*sign(way+1e-9));
    float end=clamp(min(room.x,room.y),0.,1.),k0=1./a.w,last=0.,at=end;
    // Depth is known to one dot of the small picture: closer than that, water would hit itself.
    float slack=2./max(4.,length(way*mirrorSize));
    bool hit=false;
    for(int i=1;i<=14;i++){
      float t=float(i)/14.;t=end*t*(.25+t*(2.25-1.5*t));
      float k=behind(s0+way*t);
      if(k<k0*.985&&k>k0*(1.-t+slack)){hit=true;at=t;break;}
      last=t;
    }
    if(hit)for(int i=0;i<4;i++){
      float t=.5*(last+at),k=behind(s0+way*t);
      if(k<k0*.985&&k>k0*(1.-t+slack))at=t;else last=t;
    }
    else if(end<.999)return vec4(0.);
    vec2 uv=s0+way*at;
    // Ripples draw the picture out along the line of sight.
    float lod=clamp(log2(1.+rough*mirrorSize.y*.10),0.,4.5),long_=rough*(.35+.65*at);
    vec2 tall=normalize(way*mirrorSize+vec2(0.,1e-5))/mirrorSize*mirrorSize.y*long_*.42;
    vec3 c=textureLod(mirror,uv,lod).rgb*.34
      +textureLod(mirror,min(uv+tall*.45,.998),lod).rgb*.24+textureLod(mirror,max(uv-tall*.35,s0+way*at*.3),lod).rgb*.18
      +textureLod(mirror,min(uv+tall,.998),lod+.7).rgb*.14+textureLod(mirror,min(uv+tall*1.9,.998),lod+1.2).rgb*.10;
    vec2 rim=smoothstep(vec2(0.),vec2(.07,.10),min(uv,1.-uv));
    return vec4(c,rim.x*mix(1.,rim.y,step(.5,uv.y))*smoothstep(.03,.14,d.w)/*city*/${globalThis.POKHARA?'*(1.-smoothstep(1700.,3200.,a.w))':''}/*end*/);
  }
  #endif
  void main(){
    vP=cameraPosition+vRelative;
    float dist=length(vRelative);
    vec3 eye=-vRelative/max(.001,dist);
    int kind=int(vUV.x+.0005);
    float full=fract(vUV.x+.0005)*16.;
    bool far=kind==2;
    if(!far&&dist>=.94*sight){
      gl_FragColor=vec4(valley(vec3(vP.x,groundRise,vP.z),vec3(0.,1.,0.),fogColor,dist),1.);
      return;
    }
    vec4 body=BODY[kind],habit=HABIT[kind];
    vec2 g=vP.xz,gx=dFdx(vRelative.xz),gy=dFdy(vRelative.xz);
    float dots=max(length(gx),length(gy)),slim=min(length(gx),length(gy));
    float footprint=sqrt(dots*max(slim,dots*.125));

    // Waves shorter than two pixels would only glitter at random: they count as roughness.
    vec2 wx=gx*1.7,wy=gy*1.7;
    float blur=footprint*1.7;

    // 1. Where in the body this is: metres to the shore, the current, how deep.
    vec2 uv=(g-shoreAt.xy)*shoreAt.z;
    float known=shoreAt.w*(1.-smoothstep(.42,.49,max(abs(uv.x-.5),abs(uv.y-.5))));
    vec4 lay=textureLod(shoreMap,uv,0.);
    float shore=mix(30.,lay.r*lay.r*40.,known),half_=mix(30.,lay.a*40.,known);
    vec2 flow=normalize(mix(vec2(-.6,.8),lay.gb*2.-1.,known)+1e-4);
    float speed=floor(vUV.y)*.0625;
    if(kind!=6&&speed>0.){float a=fract(vUV.y)*7.-3.5;flow=vec2(cos(a),sin(a));}
    bool runs=kind==0||kind==3||kind==6;
    float swell=noise(g*.13),grit=noise(g*.94),deep=full,rapid=0.;
    #if LEVEL > 0
    if(runs){
      // The stream keeps to the lower part of its winter bed, between bars of gravel and sand.
      float across=shore/max(1.,half_),braid=noise(g*.031),bar=noise(g*.083+7.);
      float brink=mix(.05,.40,smoothstep(3.5,13.,half_))*known*(1.-.7*wet);
      deep=(across-brink+(.36*(braid-.5)+.20*(bar-.5))*known*smoothstep(2.,9.,half_))*min(half_,10.)*body.w
        +.11*(swell-.5)+.055*(grit-.5)+.022*(noise(g*5.1)-.5);
      deep=mix(.3+.5*braid,deep,known)+.05*(1.-known);
      // Shallows over stones run fast and break.
      rapid=smoothstep(.30,.04,deep)*smoothstep(.40,.72,noise(g*.043)+.35*(bar-.5))+.8*smoothstep(.62,.80,noise(g*.021+3.));
      rapid=min(1.,rapid*(kind==3?1.7:1.));
    }else
    #endif
    if(body.w>0.)deep=min(full,shore*body.w*(.7+.6*swell)+.035*(grit-.5)-.015);
    float land=0.;
    #if LEVEL > 0
    land=(1.-smoothstep(-.010,.012+.3*footprint,deep))*step(.01,habit.w);
    #endif

    // 2. Its slopes. Gusts wander over still water; in the lee of the bank it stays calm.
    float gust=smoothstep(.38,.70,.62*noise(g*.017-time*vec2(.021,.012))+.38*noise(g*.061+time*vec2(-.05,.03)));
    float lee=runs?1.:smoothstep(.5,far?26.:9.,shore);
    float force=wind*gust*lee;
    float tall=runs?mix(body.x,body.y,rapid):mix(body.x*(.4+wind),body.y,force);
    tall*=1.+.6*wet;
    vec2 s=vec2(0.);
    float rough=0.;
    if(land<.99){
      vec2 breeze=time*vec2(.10,.04);
      if(runs){
        // Two copies carried along by the current take turns, so nothing ever gets torn. (Never move
        // anything by flow*time alone: where the current turns, that shears without end.)
        float pace=.35+.45*swell+1.1*rapid,turn=time*.42+noise(g*.07);
        for(int i=0;i<2;i++){
          float f=fract(turn+.5*float(i)),w=1.-abs(2.*f-1.);
          vec2 q=g-flow*pace*(f-.5)*2.4+17.3*float(i);
          #if LEVEL == 0
          s+=w*1.2*field(q,wx,wy,2.9,vec2(.8,.6),vec2(0.),false);
          #else
          s+=w*1.2*(.72*field(q,wx,wy,2.1,vec2(.8,.6),vec2(0.),false)+.62*field(q,wx,wy,8.3,vec2(.28,-.96),vec2(0.),false));
          // Boils and seams lie along the current.
          s+=w*.6*flow.yx*vec2(-1.,1.)*(drawn(q*.9,flow*1.3)-.5);
          #endif
        }
        rough=.55*lost(blur,2.1)+.45*lost(blur,8.3);
      }else{
        vec3 share=vec3(.62-.3*habit.z,.68-.2*habit.z,habit.z);
        s=share.x*field(g,wx,wy,2.3,vec2(.8,.6),breeze,false)+share.y*field(g,wx,wy,9.1,vec2(.96,-.28),-breeze*1.7,false);
        #if LEVEL > 0
        if(habit.z>0.)s+=share.z*(field(g,wx,wy,41.,vec2(.6,.8),vec2(0.),true)+.3*field(g,wx,wy,117.,vec2(.92,.39),vec2(0.),true));
        #endif
        rough=share.x*share.x*lost(blur,2.3)+share.y*share.y*lost(blur,9.1)+share.z*share.z*lost(blur,41.);
      }
      #if LEVEL == 0
      if(!far){float calm=1.-.65*smoothstep(35.,140.,dist);s*=calm;}
      #endif
      s*=tall;rough=rough*tall*tall;
      #if LEVEL > 0
      // Rings: drops when it rains, a fish now and then in still water.
      if(wet>.01&&dist<34.){
        float seen=1.-smoothstep(14.,34.,dist);
        for(int i=0;i<2;i++){
          vec2 q=g*(i==0?3.1:4.3)+float(i)*13.7,cell=floor(q);
          float beat=time*(1.2+.3*float(i))+hash(cell)*7.,phase=fract(beat);
          vec2 off=fract(q)-.5-.45*(vec2(hash(cell+floor(beat)*3.+1.),hash(cell-floor(beat)*5.-1.))-.5);
          float l=length(off),w=(l-.36*phase)*24.;
          s+=off/max(.02,l)*sin(w)*exp(-w*w*.18)*(1.-phase)*(1.-phase)*.42*wet*seen;
        }
        rough+=.0025*wet;
      }else if(!runs&&kind!=5&&dist<60.){
        vec2 q=g/7.3,cell=floor(q);
        float beat=time*.045+hash(cell+3.)*9.,phase=fract(beat)*7.;
        if(phase<1.&&hash(cell+floor(beat)*2.)>.55){
          vec2 off=(fract(q)-.5-.4*(vec2(hash(cell+floor(beat)),hash(cell-floor(beat)))-.5))*7.3;
          float l=length(off),w=(l-1.5*phase)*16.;
          s+=off/max(.05,l)*sin(w)*exp(-w*w*.05)*(1.-phase)*.11;
        }
      }
      // Whoever moves in or over the water.
      if(stirred>.5)for(int i=0;i<6;i++){
        vec4 at=stir[i];
        vec2 away=g-at.xy;
        float l=length(away);
        if(at.w<=0.||l>at.z*7.)continue;
        vec4 way=stirWay[i];
        vec2 out_=away/max(.05,l);
        // Wind from a rotor comes in puffs: its rings are bent, broken and soon gone.
        float puff=way.w*(noise(g*.55-out_*time*1.3)+.5*noise(g*1.7)-.75);
        float size=.22+.11*at.z,ring=sin(6.283*(l/size+1.5*puff)-time*sqrt(61.6/size))*exp(-l/(at.z*1.9))*smoothstep(0.,at.z*.35,l);
        ring*=1.-way.w*(.35+.65*smoothstep(-.25,.35,puff));
        if(way.z>.25){
          // A bow wave opens behind anything that travels.
          float back_=-dot(away,way.xy),side=dot(away,vec2(-way.y,way.x)),arm=(abs(side)-.36*back_-.3*at.z)/(.18*at.z+.05*max(0.,back_));
          s+=vec2(-way.y,way.x)*sign(side)*exp(-arm*arm)*step(0.,back_)*exp(-back_/(at.z*5.))*at.w*min(1.,way.z*.35);
          ring*=.4;
        }
        s+=out_*ring*at.w;
        float gale=way.w*exp(-l*l/(at.z*at.z*3.));
        s+=gale*at.w*1.1*field(g,wx,wy,1.9,vec2(.6,.8),time*vec2(1.6,.9),false);
        rough+=gale*at.w*.03;
      }
      #endif
    }
    vec3 n=normalize(vec3(-s.x,1.,-s.y));

    // 3. Light that goes in and comes back: the bed through clear or cloudy water.
    float sh=1.;
    if(sunDir.y>0.){sh=cityShade(vP,vec3(0.,1.,0.));if(dist<48.&&sh<1.)sh=max(sh,peopleShade(vP));}
    vec3 incident=cityIrradiance(vP,vec3(0.,1.,0.),sh,1.,night);
    vec3 mud=sRGBTransferEOTF(vec4(clamp(vTint,0.,1.),1.)).rgb;
    mud*=.80+.42*noise(g*(far?.011:.047))-.10*swell;
    if(runs){
      // Darker where it is deep, and streaked with silt along the current.
      mud*=mix(1.05,.60,smoothstep(.05,.75,deep))*(kind==3?1.3:1.);
      #if LEVEL > 0
      mud*=.74+.52*drawn(g*.31,flow*4.2);
      #endif
      mud=mix(mud,vec3(.165,.105,.055),.75*wet);
    }
    vec3 col=mud;
    float cloudy=1.;
    #if LEVEL > 0
    if(kind!=5&&deep<1.6){
      // Refraction moves the bed about under the ripples.
      vec2 p=g+s*max(0.,deep)*1.4;
      vec3 silt=textureGrad(scans,vec3(p/2.6,1.),gx/2.6,gy/2.6).rgb,bed=silt;
      float up=clamp(-deep*5.,0.,1.);
      #if LEVEL == 2
      vec3 stones=textureGrad(scans,vec3(p/2.7,10.),gx/2.7,gy/2.7).rgb;
      float coarse=runs?smoothstep(.34,.60,.6*noise(p*.49)+.4*grit+.25*rapid):kind==2?.8:.15;
      bed=mix(silt*vec3(1.02,.99,.95),stones*.94,coarse);
      if(runs&&up>.2){
        // land: the same winter grass as on the bank above, thin where the river last stood.
        vec3 turf=textureGrad(scans,vec3(g/2.35,0.),gx/2.35,gy/2.35).rgb;
        float lit=dot(turf,vec3(.86,1.75,.44)),fine=noise(g*2.7);
        turf=mix(${vec(LAND.lawn)}*(.30+.86*lit),${vec(LAND.lawnDry)}*(.42+.70*lit),smoothstep(.36,.80,.55*noise(g*.11)+.30*noise(g*.43)+.15*fine));
        bed=mix(bed,turf,.92*smoothstep(.60,.92,up+.62*(noise(g*.37)-.5)+.34*(grit-.5)+.30*(fine-.5)));
      }
      #endif
      // A dark wet margin, then dry sand.
      bed*=(.76+.28*swell+.16*grit)*mix(.50,1.,smoothstep(.02,.30,up));
      if(!runs)bed*=vec3(.72,.76,.58);
      bed=sRGBTransferEOTF(vec4(clamp(bed,0.,1.),1.)).rgb;
      vec3 dim=exp(-max(0.,deep)*body.z*vec3(1.05,1.,1.28)*(1.+.75/max(.42,eye.y*.75+.35)));
      col=mix(mud,bed*(land>0.?1.:.92),mix(dim,vec3(1.),land));
      cloudy=1.-dim.g;
    }
    #endif

    // 4. What floats on it. It takes the shine away.
    float film=1.-land,mat_=0.;
    #if LEVEL > 0
    if(habit.x>0.&&film>.01){
      float streak=0.,froth=0.,f0=fract(time*.42+noise(g*.07));
      if(rapid>.05||kind==6||dist<70.){
        for(int i=0;i<2;i++){
          float f=fract(f0+.5*float(i)),w=1.-abs(2.*f-1.);
          vec2 q=g-flow*(.5+1.3*rapid)*(f-.5)*2.4+17.3*float(i);
          streak+=w*drawn(q*3.7,flow*1.15);froth+=w*(.55*noise(q*8.7)+.45*noise(q*23.));
        }
      }else{streak=.45;froth=.5;}
      float foam=min(1.,rapid)*smoothstep(.56,.76,streak+.10*rapid)*(.45+.55*noise(g*.7));
      // Lines of old foam on slow water, drawn out by the current.
      float line=noise(vec2(shore*.8+1.8*noise(g*.11),3.5+4.*noise(g*.021+time*.004)));
      foam+=.30*smoothstep(.70,.92,line)*smoothstep(.48,.80,streak)*(1.-rapid);
      // Where it laps against the gravel.
      foam+=.4*smoothstep(.05,.0,deep)*smoothstep(.5,.72,streak)*(.12+rapid);
      if(kind==6){
        // Behind a stone: two arms of broken water with an eddy between them.
        float u=fract(vUV.x+.0005)*1.25,v=vUV.y*2.-1.,arm=abs(v)-.16-.62*u;
        foam+=exp(-arm*arm*55.)*pow(max(0.,1.-u),3.)*smoothstep(.02,.12,u)*smoothstep(.42,.80,streak)*1.1
          +exp(-v*v*14.)*exp(-u*8.)*smoothstep(0.,.10,u)*.6*smoothstep(.40,.8,streak);
      }
      // Bubbles with gaps between them, never a sheet of white.
      foam*=.72;foam=smoothstep(.10,1.,foam*(.35+1.5*smoothstep(.28,.72,froth)));
      foam=min(1.,foam*habit.x)*mix(1.,.55,smoothstep(20.,90.,dist));
      col=mix(col,vec3(.54,.525,.47),foam*.80);
      mat_=foam*.8;
    }
    #if LEVEL == 2
    if(habit.y>0.&&film>.01&&dist<160.){
      // Green scum gathers in the still corners and along the edge, with leaves and petals in it.
      float edgy=exp(-shore*.55),cling=.62*noise(g*.21+time*.002)+.38*noise(g*1.3)+.10*(noise(g*6.)-.5);
      float scum=habit.y*smoothstep(.80-.42*edgy,.92-.38*edgy,cling)*(1.-.6*wet);
      float fleck=smoothstep(.35,.7,noise(g*9.)+.25*(noise(g*23.)-.5));
      scum*=mix(.55+.45*fleck,.7,smoothstep(10.,45.,dist));
      col=mix(col,mix(vec3(.060,.092,.022),vec3(.135,.165,.045),noise(g*.9)),scum*.82);
      mat_=max(mat_,scum*.75);
      if(dist<38.){
        vec2 q=g*1.7+time*.004,cell=floor(q);
        float pick=hash(cell+11.),want=.10+.62*edgy+.35*scum;
        if(pick<want*habit.y*.5){
          vec2 off=(fract(q)-.5-.5*(vec2(hash(cell+4.),hash(cell+9.))-.5))/1.7;
          float a=pick*61.,c=cos(a),z=sin(a);
          off=vec2(c*off.x+z*off.y,(c*off.y-z*off.x)*2.3);
          float leaf=1.-smoothstep(.034,.040+dots,length(off));
          leaf*=1.-smoothstep(20.,38.,dist);
          col=mix(col,mix(vec3(.23,.135,.045),vec3(.17,.19,.05),step(.5,fract(a*3.7))),leaf);
          mat_=max(mat_,leaf*.85);n=normalize(mix(n,vec3(0.,1.,0.),leaf));
        }
      }
    }
    #endif
    #endif
    col*=incident;
/*city*/${globalThis.POKHARA?`    // Lamps light a lake by their mirror, hardly by what floats in it.
    if(far)col*=mix(1.,.28,night);
`:''}/*end*/
    // 5. The mirror. Rough water shows less of it and from a little higher up.
    float mu=clamp(dot(n,eye),.015,1.),spread=sqrt(rough+1e-6);
    float fresnel=.02+.98*pow(1.-mu,5.*exp(-2.69*spread))/(1.+22.7*pow(spread,1.5));
    fresnel*=film*(1.-mat_);
    if(fresnel>.004){
      vec3 back=reflect(-eye,n);
      back.y=abs(back.y)+.55*spread+.004;back=normalize(back);
      vec3 sky=heaven(back,clamp(.4+spread*26.,0.,5.));
      vec3 seen=sky;
      #if LEVEL == 0
      // Whatever stands around the water, as one soft dark band.
      if(!far)seen=mix(seen,bounce*vec3(.24,.24,.18)+direct*vec3(.07,.065,.04),.62*(1.-smoothstep(.04,.24,back.y)));
      #else
      // Outside the picture: footprints along this bearing stand for the houses and the bank.
      float plain=max(.001,length(back.xz)),climb=back.y/plain;
      vec2 ray=back.xz/plain,area=(g-patchAt)/640.;
      vec3 wall=(bounce*vec3(.42,.35,.30)+direct*vec3(.14,.105,.08))*(1.-.5*night),leaves=bounce*vec3(.13,.16,.08)+direct*vec3(.035,.042,.014);
      if(max(abs(area.x-.5),abs(area.y-.5))<.47){
        float reach=7.+3.*swell,clear=1.;
        for(int i=0;i<4;i++){
          vec2 at=area+ray*reach/640.;
          #if LEVEL == 1
          // Nothing else is mirrored here: rows of houses, not the slits between them.
          vec2 hit=textureLod(density,at,4.4+.3*float(i)).rb;
          #else
          vec2 hit=textureLod(density,at,1.4+.6*float(i)).rb;
          #endif
          float y=reach*climb,rnd=noise((g+ray*reach)*.11);
          float house=(LEVEL==1?.85*smoothstep(.01,.16,hit.x):smoothstep(.12,.75,hit.x))*(1.-smoothstep(4.+6.*rnd,8.5+6.*rnd,y));
          seen=mix(seen,wall*(.55+.6*rnd),clear*house);clear*=1.-house;
          reach*=2.1;
        }
        if(!far&&known>.5){
          float line=(3.+2.8*noise(vec2(atan(ray.x,ray.y)*9.,3.)))/max(2.,shore+half_*.6);
          seen=mix(seen,leaves,.75*clear*known*(1.-smoothstep(line*.45,line*1.45,climb)));
        }
      }
      #endif
      #if LEVEL == 2
      if(mirrorOn>.5){
        vec4 there=reflected(back,spread*1.6);
        seen=mix(seen,there.rgb,there.a);
        sky=vec3(there.a);
      }else sky=vec3(0.);
      if(evening.x>.001){
        // Lamps outside the picture, drawn out towards the viewer.
        vec2 at=(g-fieldAt)/256.+.5;
        vec3 lamps=vec3(0.);
        for(int i=0;i<4;i++){
          float h=1.2+1.9*float(i);
          vec2 q=at+ray*min(70.,h/max(.05,climb))/256.;
          lamps+=textureLod(emitters,q,clamp(1.5+spread*20.,1.,4.)).rgb*(1.-smoothstep(.44,.5,max(abs(q.x-.5),abs(q.y-.5))));
        }
        // Lamps in the picture too: their thin posts and glow leave no depth to be hit.
        seen+=lamps*evening.x*1.4*(1.-.4*sky.x);
      }
      #elif LEVEL == 1
      if(evening.x>.001)seen+=evening.x*vec3(.62,.30,.10)*textureLod(lightField,(g+ray*min(70.,4./max(.06,climb))-fieldAt)/384.+.5,1.5).r;
      #endif
      col=mix(col,seen,fresnel);
    }

    // 6. Sun and moon: every facet that happens to lean the right way flashes.
    if(film>.01&&sunDir.y>.004){
      vec3 h=normalize(eye+sunDir);
      vec2 want=-h.xz/max(.08,h.y)-s;
      float fine=rough+tall*tall*.05+.00022,hy2=h.y*h.y;
      float d=exp(-.5*dot(want,want)/fine)/(6.283*fine*hy2*hy2);
      float f=.02+.98*pow(1.-clamp(dot(h,sunDir),0.,1.),5.);
      vec3 flash=direct*mix(1.,2.6,night)*f*d*.785/max(.10,mu)*(1.-sh)*film*(1.-mat_);
      col+=min(flash,vec3(11.));
    }
    if(far){
      // A lake reaches beyond the drawn city: the haze of the valley, but still water.
      float amount=1.-exp(-dist*(.00016+.00063*rainfall+.0030*mist*mist)*airAmount);
      vec3 air=mix(horizonTint(fogColor,-eye),skyTop,.12)*mix(vec3(.34,.45,.57),vec3(.8),max(rainfall,mist))*(1.-.6*night);
      gl_FragColor=vec4(mix(col,air,amount),1.);
    }else gl_FragColor=vec4(aerial(col,vP,dist,sight,fogColor),1.);
  }`

// The moving wave field, drawn anew for each picture: two sets of tileable waves, each running at
// the speed its length has in nature. red, green: slopes of ripples; blue, alpha: of long waves.
export const FAST=26,SLOW=14
export const waveFragment=`
  varying vec2 st;
  uniform vec4 fast[${FAST}],slow[${SLOW}];
  void main(){
    vec2 p=st*6.28318531;
    vec4 s=vec4(0.);
    for(int i=0;i<${FAST};i++){
      float a=dot(fast[i].xy,p)+fast[i].w,c=cos(a);
      // Crests a little sharper than troughs.
      s.xy+=normalize(fast[i].xy)*fast[i].z*c*(1.+.35*sin(a));
    }
    for(int i=0;i<${SLOW};i++){float a=dot(slow[i].xy,p)+slow[i].w;s.zw+=normalize(slow[i].xy)*slow[i].z*cos(a);}
    gl_FragColor=clamp(s*.2+.5,0.,1.);
  }`
// The last picture at half size: colour, and 1/depth in alpha. 0 is the sky.
export const mirrorFragment=`
  varying vec2 st;
  uniform sampler2D frame,zbuffer;
  uniform float nearZ,farZ;
  void main(){
    float z=texture(zbuffer,st).r;
    gl_FragColor=vec4(min(texture(frame,st).rgb,vec3(30.)),z>=.9999995?0.:(1.-z*(1.-nearZ/farZ))/nearZ);
/*city*/${globalThis.POKHARA?`    // Far land and the far end of the lake: back from the scale of src/range/depth.js.
    float t=(1.-z)*2./2.4e-5;
    if(t<1.&&z<.9999995)gl_FragColor.a=exp2(-7.6*(1.-t))/1200.;
`:''}/*end*/  }`
