import {crossings} from './junctions-map.js'
// Red brick laid in herringbone, 230 x 115 mm with sandy joints: every brick has a tone, a
// height and an age of its own. Seen flat it is sampled three times along the view, so
// it stays brick instead of running into streaks. `far` is the same floor from the scans.
export const brickFloor=`
  vec4 brick(vec2 g,float width,out vec2 lean){
    vec2 p=g/.117,i=floor(p),f=p-i;
    float k=mod(i.x-i.y,4.);
    bool across=k<1.5;
    float a=k<.5?f.x:k<1.5?1.+f.x:k<2.5?1.+f.y:f.y,c=across?f.y:f.x;
    vec2 id=k<.5?i:k<1.5?i-vec2(1.,0.):k<2.5?i-vec2(0.,1.):i;
    float ends=min(a,2.-a),sides=min(c,1.-c),e=min(ends,sides)*.117;
    vec2 to=ends<sides?vec2(a<1.?-1.:1.,0.):vec2(0.,c<.5?-1.:1.);
    lean=(across?to:to.yx)*(1.-smoothstep(.004,.017,e));
    return vec4(hash(id*vec2(1.,3.)+7.),hash(id*vec2(5.,1.)+91.),smoothstep(.0025,.0065+width,e),e);
  }
  vec3 brickFloor(vec2 g,vec2 dx,vec2 dy,vec3 far,float dirt,float traffic,float wall,inout vec3 bump){
    vec2 major=dot(dx,dx)>dot(dy,dy)?dx:dy,minor=dot(dx,dx)>dot(dy,dy)?dy:dx;
    float reach=length(major),thin=length(minor),clear=1.-smoothstep(.055,.17,reach);
    if(clear<=0.)return far;
    vec3 sum=vec3(0.);
    vec2 lean=vec2(0.),l;
    float mortar=0.;
    // A fixed count: with a variable one the compiler keeps the loop, and every pixel of the
    // game pays for it (4.5 ms per picture on an M-series Mac), brick or not.
    const int n=3;
    float grain=noise(g*47.);
    for(int j=0;j<n;j++){
      vec4 b=brick(g+major*(float(j)-1.)*.34,thin+reach/float(n)*.5,l);
      vec3 tone=mix(vec3(.41,.255,.215),vec3(.55,.355,.285),b.x);
      tone=mix(tone,vec3(.33,.215,.195),step(.86,b.y));
      tone=mix(tone,vec3(.66,.44,.33),step(b.y,.09));
      // Sunken and broken bricks have filled up with earth.
      tone=mix(tone,vec3(.43,.35,.28),.62*smoothstep(.70,.80,.55*dirt+.45*b.y));
      vec3 joint=mix(vec3(.40,.34,.275),vec3(.20,.20,.135),wall)*(.72+.5*grain);
      sum+=mix(joint,tone*(.84+.30*grain),b.z);
      mortar+=1.-b.z;lean+=l;
    }
    sum/=float(n);mortar/=float(n);lean/=float(n);
    sum=mix(sum,vec3(.47,.415,.35),.10+.20*smoothstep(.45,.75,dirt));
    sum*=.86+.25*dirt+.12*traffic;
    // Dust packs along the walls, and what the gutters drip keeps the foot of them dark.
    sum=mix(sum,vec3(.44,.375,.30)*(.7+.5*grain),wall*.42*smoothstep(.35,.7,dirt));
    sum*=1.-.34*wall*smoothstep(.62,.42,dirt);
    bump=mix(bump,vec3(.5+.33*lean.x,.5-.33*lean.y,.80+.12*mortar-.20*traffic-.16*wall*(1.-dirt)),clear);
    return mix(far,sum,clear);
  }
`
// Road UVs are metres across and along the way. Tint bytes carry width
// in decimetres, lanes (+10 one-way, +20 trunk, +40 court), paint mask.
export const streetShader=`
  const vec3 boxes[${crossings.length}]=vec3[](${crossings.map(([x,z,r])=>'vec3('+x+'.,'+z+'.,'+r+'.)').join(',')});
  if(id>=90.&&id<=96.){
    vec2 g=vP.xz,gx=px.xz,gy=py.xz;
    float width=floor(vTint.r*255.+.5)*.1,code=floor(vTint.g*255.+.5);
    float lanes=mod(code,10.),lane=width/lanes,edge=width*.5-abs(vUV.x);
    float x=mod(vUV.x+width*.5,lane),track=abs(x-lane*.5);
    float mottling=.5,grit=.5;
    if(LEVEL==2&&closeDetail>0.){
      mottling=mix(.5,noise(g*.14)*.61+noise(g*.6)*.39,closeDetail);
      grit=mix(.5,noise(g*4.5),closeDetail);
    }
    float layer=id<=91.?2.:id==92.?3.:id==93.?10.:id==94.?1.:id==95.?15.:9.;
    float scale=id<=92.?3.:2.;
    vec2 uv=g/scale;
    vec3 base,bump=vec3(.5,.5,.91);
    if(id==96.)base=paving(g,true,hd,bump);
    else if(hd&&id<=92.){
      base=detailTile(id==92.?6.:2.,uv,gx/scale,gy/scale,bump);
    }else{
      if(id<=91.)uv.x=.21+.24*abs(fract(uv.x/.48)*2.-1.);
      base=textureGrad(scans,vec3(uv,layer),gx/scale,gy/scale).rgb;
      if(closeDetail>0.)bump=textureGrad(relief,vec3(uv,layer),gx/scale,gy/scale).rgb;
    }
    n=normalize(face+vec3(bump.r-.5,0.,.5-bump.g)*1.9*closeDetail);
    rough=bump.b;
    bool trunk=code>=20.;
    vec3 aggregate=base;
    if(LEVEL==2&&id!=96.&&closeDetail>0.){
      aggregate=textureGrad(scans,vec3(g.yx/2.1+.39,10.),gx.yx/2.1,gy.yx/2.1).rgb;
    }
    float mask=floor(vTint.b*255.+.5);
    vec3 asphalt=base;
    if(id<=91.){
      base=mix(base,aggregate*.73,(trunk?.12:.23)*closeDetail);
      base*=vec3(.94,.97,1.)*(.84+.32*mottling);
      // In the unpainted junction box the tracks bend across the lane.
      if(LEVEL==2&&id==90.&&mod(mask,2.)<.5&&closeDetail>0.){
        float sweep=abs(mod(vUV.x+.84*sin(vUV.y*.22)+lane*.5,lane)-lane*.5);
        float rub=1.-smoothstep(.04,.23,abs(sweep-.74));
        base*=1.-rub*closeDetail*(.09+.21*grit);
      }
      float worn=1.-smoothstep(.03,.49,abs(track-.76+.13*(mottling-.5)));
      base*=1.-worn*(LEVEL==2&&trunk?.13+.30*mottling:.10+.20*mottling);
      float dustLine=1.-smoothstep(.04,.49,min(x,lane-x));
      base=mix(base,vec3(.57,.483,.37),dustLine*(.09+.35*grit));
      rough=clamp(.48+.5*rough-.24*worn,0.,1.);
      if(id==91.)base=mix(base,vec3(.48,.44,.40),.19*mottling);
      if(LEVEL==2&&closeDetail>0.){
        float rag=noise(g*38.);
        // Each cut is local to one lane. A ragged bitumen bead outlines
        // the darker infill. Older roads also lose chunks of the top coat.
        vec2 key=vec2(floor((vUV.x+width*.5)/lane),floor(vUV.y/8.));
        // Keyed to the ground, so no two streets carry the same mends in the same places.
        float seed=hash(key*vec2(1.,3.)+floor(g*.012)*vec2(7.,5.)),span=hash(key+2.),old=hash(key+5.);
        vec2 local=vec2(x-lane*(.25+.5*seed),mod(vUV.y,8.)-2.-3.7*hash(key+1.));
        // Now and then the cut goes right across for a pipe.
        bool across=!trunk&&span>.80;
        vec2 delta=abs(local+vec2(0.,across?.16*local.x*(old-.5):0.))-(across?vec2(9.,.17+.12*old):vec2(.26+.75*span,.35+1.5*old*old));
        float cut=max(delta.x,delta.y)+.22*(grit-.5)+.09*(rag-.5);
        float repair=step(trunk?.80:.74,seed)*closeDetail,fill=1.-smoothstep(-.03,.05,cut);
        base=mix(base,old<.62?base*(.60+.20*span+.13*grit)+aggregate*.05:aggregate*.82+.05,repair*fill*.85);
        base*=1.-(.06+.22*span)*repair*(1.-smoothstep(.004,.05,abs(cut)));
        if(!trunk&&seed<.27){
          float pit=length(local*vec2(1.8,1.))+.29*(grit-.5)+.13*(rag-.5);
          float hole=1.-smoothstep(.28,.51,pit);
          base=mix(base,aggregate*(.39+.42*grit),hole*closeDetail);
          base*=1.-.44*closeDetail*(1.-smoothstep(.01,.09,abs(pit-.35)));
          rough=mix(rough,.28,hole);
        }
        // The trench of the water main, filled with whatever was at hand, on one side of the way.
        if(!trunk){
          float run=hash(floor(vec2(vUV.y/61.,g.x*.002))+31.);
          float t=abs(vUV.x-(run<.5?-1.:1.)*(width*.5-.85-.5*run)+.25*(noise(vec2(vUV.y*.11,3.))-.5))+.10*(grit-.5)+.05*(rag-.5);
          float trench=step(.52,run)*(1.-smoothstep(.20,.27,t))*closeDetail;
          base=mix(base,mix(aggregate*.95,vec3(.50,.47,.42),.45)*(.72+.45*grit),trench*(.45+.4*mottling));
        }
        float oil=.55*smoothstep(.60,.82,.40*noise(g*.93+5.)+.36*grit+.24*rag)*(1.-smoothstep(.08,.6,track));
        float split=abs(noise(g*.54)-.5+.066*(grit-.5)+.018*(rag-.5));
        float crack=(1.-smoothstep(.002,.012,split))*smoothstep(trunk?.71:.52,.80,mottling);
        float tar=(1.-smoothstep(.008,.034,min(x,lane-x)+.042*(grit-.5)))*smoothstep(.38,.60,mottling);
        base*=1.-closeDetail*(.43*oil+.52*crack+.27*tar);
        rough*=1.-.47*oil-.26*tar;
      }
    }else if(id!=96.)base*=.84+.24*mottling;
    if(id!=96.){
      // The asphalt ends in crumbs, not in a line: earth washes in here and there, further along the lanes.
      float bite=trunk?0.:1.9*(noise(g*.83)-.5)+.7*(noise(g*3.1)-.5);
      float dust=1.-smoothstep(-.12,trunk&&LEVEL==2?1.56:1.12,edge+.78*(mottling-.5)+.23*(grit-.5)+bite*smoothstep(2.,5.,width));
      vec3 dustCol=vec3(.57,.49,.41);
      if(LEVEL==2&&dust>0.&&closeDetail>0.){
        vec3 sand=textureGrad(scans,vec3(g/2.6,1.),gx/2.6,gy/2.6).rgb;
        dustCol=mix(dustCol,mix(sand,aggregate,.49*grit),closeDetail);
      }
      base=mix(base,dustCol,dust*(trunk&&LEVEL!=2?.69:.84));
    }else if(code<40.){
      // Open drain between the walking flags, with lipped iron covers.
      float aa=clamp(fwidth(vUV.x),.003,.14);
      float drain=1.-smoothstep(.131-aa,.131+aa,abs(vUV.x));
      float slot=smoothstep(.025,.031,abs(mod(vUV.y,.087)-.0435));
      float rim=smoothstep(.088,.11,abs(vUV.x));
      float cap=step(.019,mod(vUV.y,.696));
      vec3 iron=mix(vec3(.12,.107,.095),vec3(.32,.29,.25),max(rim,slot)*cap)*(.77+.48*grit);
      base=mix(base,iron,drain*(1.-smoothstep(14.,36.,dist)));
      rough=mix(rough,.42,drain);
    }
    // At intersections adjacent roads use different UV frames. Fade
    // their lane-relative wear to a single world-space asphalt finish.
    if(id==90.&&mask>=2.){
      vec3 box=boxes[int(mask*.5)-1];
      float blend=1.-smoothstep(box.z-2.,box.z,length(g-box.xy));
      vec3 mixWay=mix(asphalt,aggregate*.73,.16*closeDetail)*vec3(.94,.97,1.)*(.77+.32*mottling);
      base=mix(base,mixWay,blend);
      rough=mix(rough,bump.b,blend);
    }
    if(id==90.&&mod(mask,2.)>.5){
      float aa=clamp(fwidth(vUV.x)*.6,.012,.38);
      float line=1.-smoothstep(.056-aa,.056+aa,abs(edge-.25));
      float dash=1.-smoothstep(1.35,1.55,abs(mod(vUV.y,8.)-4.));
      if(edge>.5&&lanes>1.){
        float solid=mod(code,20.)<10.&&abs(vUV.x)<.3?1.:dash;
        line=max(line,solid*(1.-smoothstep(.065-aa,.065+aa,min(x,lane-x))));
      }
      vec3 paint=edge<.5?vec3(.96,.73,.25):vec3(.96,.95,.89);
      float scuff=.5;
      // Whole stretches are driven off, others still stand.
      if(LEVEL>0&&line>0.)line*=1.-.72*smoothstep(.50,.74,noise(g*vec2(.37,.31)+7.));
      if(LEVEL==2&&line>0.&&closeDetail>0.)scuff=mix(.5,.56*grit+.44*noise(g*58.),closeDetail);
      base=mix(base,paint,line*(trunk?.73:.66)*smoothstep(.25,.62,scuff)*min(1.,.14/aa));
    }
    col=base;
  }else if(id==116.){
    vec2 g=vP.xz;
    float chalk=.5;
    if(LEVEL==2&&closeDetail>0.)chalk=mix(.5,.43*noise(g*3.)+.26*noise(g*13.)+.31*noise(g*55.),closeDetail);
    vec3 road=textureGrad(scans,vec3(g/3.,2.),px.xz/3.,py.xz/3.).rgb;
    col=mix(road,vTint,.79*smoothstep(.29,.56,chalk));
  }else if(id==97.){
    #ifdef STREET
    col=textureGrad(streetAtlas,vUV,ux,uy).rgb;
    #endif
  }else if(id==98.){
    float chip=.5;
    if(LEVEL==2&&closeDetail>0.)chip=mix(.5,noise(vP.xz*7.)*.55+.45*noise(vP.xz*33.),closeDetail);
    float end=abs(fract(vUV.x+.115*chip)-.5);
    col=mix(vec3(.145,.14,.13),vec3(.94,.69,.18),step(.5,fract(vUV.x*.5)));
    // Kerbs lose their paint by the stretch, and here and there the edge itself.
    float bare=LEVEL>0?noise(vP.xz*.29+3.):.4,broken=LEVEL>0?smoothstep(.66,.72,noise(vP.xz*1.3)):0.;
    col=mix(col,vec3(.53,.48,.42),max(smoothstep(.56,.74,chip),.86*smoothstep(.42,.66,bare+.3*(chip-.5))));
    col=mix(col,vec3(.30,.27,.235),broken)*(.74+.4*chip)*(1.-.63*smoothstep(.46,.50,end));
  }else if(id==99.){
    col=vec3(.90,.64,.24)*(.78+.18*step(.33,fract(vUV.x*4.))+.09*noise(vP.xz*28.));
  }
`
