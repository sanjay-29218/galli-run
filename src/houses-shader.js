// End of the colour scan array: six local and 12 general sign layers, then four
// layers of four sashes. One repeat = one bay x one storey.
export const facadeShader=`
  // Opaque door, gate and roller tiles share the atlas with lit shops.
  if(id==10.||id==12.||id==15.||id==17.||id==25.){shop=false;wall=false;}
  if(id==0.||id==4.||id>=66.&&id<=88.||id==114.||id==115.){
    if(vUV.y<0.&&(id>=66.&&id<=78.||id==85.||id==86.)){
      col=textureGrad(scans,vec3(vUV,id>=85.?14.:id>=70.?4.:5.),ux,uy).rgb*vTint;
    }else if(id>=66.&&id<=78.){
      bool raw=id>=70.&&id<=73.||id==78.;
      bool inset=id>=74.&&id<=77.;
      // One of four sets of openings per house, as in houses-style.js. Far fronts also say
      // in the same number that they have galleries: open rails, or a solid parapet.
      float plan=mod(floor(vUV.x/64.),4.),rails=vUV.x<0.?0.:floor(vUV.x/256.);
      vec2 size=vec2(.62,.565);
      float middle=.4475;
      if(raw)size=plan==1.?vec2(.52,.42):plan==2.?vec2(.30,.50):vec2(.42,.47);
      else if(plan==1.){size=vec2(.78,.52);middle=.43;}
      else if(plan==2.){size=vec2(.43,.61);middle=.455;}
      else if(plan==3.){
        if(mod(mod(floor(vUV.x),32.),3.)==1.){size=vec2(.30,.28);middle=.31;}
        else size=vec2(.66,.565);
      }
      // Party walls and gables: bare brick loses every other window, rendered walls keep
      // only the small ones of stairs and bathrooms.
      bool blind=vUV.x>0.&&mod(floor(vUV.x/32.),2.)>0.;
      if(blind&&!raw){size=vec2(.26,.26);middle=.33;blind=mod(mod(floor(vUV.x),32.)+2.*floor(vUV.y/9.),3.)!=1.;}
      else blind=blind&&mod(floor(vUV.x),2.)>0.;
      vec2 pane=inset?st:(st-vec2(.5,middle))/size+.5;
      vec2 edge=min(pane,1.-pane);
      float rim=min(edge.x,edge.y);
      float aa=min(.33,max(.002,max(length(ux),length(uy))));
      float coverage=id==78.?0.:inset?1.:smoothstep(-aa,aa,rim);
      // Brick party returns usually have only stair or washroom lights.
      // Omit entire openings rather than stretching a single sash across a wall.
      
      if(blind)coverage=0.;
      if(coverage<1.){
        vec2 scale=raw?vec2(2.12,1.84):vec2(1.13,.96);
        vec3 stucco;
        #if LEVEL >= 1
        if(hd){
          // Use the same albedo on both sides of the detail radius. The
          // shared sampler stops reading relief when closeDetail hits zero.
          if(raw)scale*=.72;
          vec3 bump;
          stucco=detailTile(raw?1.:5.,vUV*scale,ux*scale,uy*scale,bump);
          #if LEVEL == 2
          if(closeDetail>0.)n=reliefNormal(face,px,py,ux*scale,uy*scale,(bump.rg-.5)*1.8*closeDetail*(1.-coverage));
          #endif
        }else
        #endif
        stucco=textureGrad(scans,vec3(vUV*scale,raw?14.:5.),ux*scale,uy*scale).rgb;
        col=stucco*vTint;
        if(raw){
          float beam=min(st.y-.079,min(st.x,1.-st.x)-.043);
          vec3 cement=vec3(.62);
          #if LEVEL == 2
          if(beam<aa&&dist<45.)cement=textureGrad(scans,vec3(vUV,4.),ux,uy).rgb;
          #endif
          col=mix(cement*.94,col*vec3(.95,.98,1.03),smoothstep(-aa*.45,aa*.45,beam));
        }
        #if LEVEL == 2
        if(hd&&dist<52.){
          // Runoff pools at the ends of a sill. Break up the skirt of
          // rising damp and expose grey plaster through the flaking paint.
          vec2 p=vec2(vP.x*3.7+vP.z*5.1,above);
          float streak=noise(p*vec2(1.7,.7)),grain=noise(p*vec2(9.,35.));
          float dampFoot=1.-smoothstep(.12,.9,above+.37*streak-.24*grain);
          float sill=smoothstep(.73,.75,st.y)*(1.-smoothstep(.75,.98,st.y));
          float wash=sill*(1.-smoothstep(.0,.18,abs(edge.x)))*streak;
          float wear=.45*noise(p)+.26*grain+.29*streak+.15*dampFoot+.17*wash;
          float fade=1.-smoothstep(32.,52.,dist);
          if(!raw)col=mix(col,vec3(.52,.485,.432)*(.75+grain*.42),fade*smoothstep(.755,.81,wear));
          col*=1.-fade*(.29*wash+.31*dampFoot+.09*streak);
        }
        #endif
        #if LEVEL >= 1
        // No storey was built in the same year as the one below, and rain leaves its marks
        // from the parapet down. Broad enough to be seen from across the valley.
        float run=vP.x*.31+vP.z*.37,storey=hash(vec2(floor(vUV.y)+floor(run*.12)*5.,17.));
        float rain=noise(vec2(run*3.1,above*.13));
        if(raw){
          col=mix(vec3(dot(col,vec3(.3,.55,.15))),col,.74)*mix(vec3(.98,1.01,1.),vec3(1.22,1.15,1.04),storey);
          col*=1.-.24*smoothstep(.5,.85,rain);
        }else col*=mix(vec3(1.),vec3(.77,.765,.75),smoothstep(.45,.85,rain)*.62);
        #endif
        // The edge of the slab, and its shadow on the wall under it.
        if(!raw)col=mix(col,vec3(dot(col,vec3(.4)))*.93,.55*(1.-smoothstep(.045,.045+aa,st.y)));
        col*=.79+.21*smoothstep(.03,.18,st.y)+(raw?0.:.17*(1.-smoothstep(.045,.045+aa,st.y)));
        if(id!=78.&&!blind)col*=1.-.23*smoothstep(-.06,0.,rim);
      }
      if(coverage>0.){
        float style=mod(id-66.,4.);
        float choice=mod(floor(vUV.x)+floor(vUV.y)*3.,4.);
        // Trace across the jamb to the sash, in the wall's own axes.
        // The same cells are cut into real masonry on street-level fronts.
        vec2 back=pane;
        #if LEVEL >= 1
        if(!inset&&dist<68.){
          vec2 tangent=vec2(face.z,-face.x)*(gl_FrontFacing?1.:-1.);
          float depth=.047*(1.-smoothstep(38.,68.,dist));
          back+=depth*vec2(dot(vRelative.xz,tangent),-vRelative.y)/(size*max(.14*dist,-dot(vRelative,face)));
        }
        #endif
        vec2 e=min(back,1.-back);
        float opening=min(e.x,e.y);
        vec2 uv=(vec2(mod(choice,2.),floor(choice*.5))+clamp(back,.01,.99))*.5;
        vec2 k=inset?vec2(.5):.5/size;
        // land: planOf.x is the number of pictures in `scans`; the map of the city lies behind them.
        vec3 sash=textureGrad(scans,vec3(uv,planOf.x-4.+style),ux*k,uy*k).rgb;
        float glass=smoothstep(.038,.053,opening)*(1.-smoothstep(.30,.55,sash.r));
        #if LEVEL >= 1
        sash*=.79+.35*hash(floor(vUV));
        if(style==2.)sash*=vec3(.79,1.,1.09);
        #if LEVEL == 2
        if(glass>0.&&dist<65.){
          vec3 reflected=reflect(vRelative/dist,face);
          float edge=1.-clamp(dot(reflected,face),0.,1.);
          sash=mix(sash,skyward(reflected),(.11+.4*edge*edge*edge*edge)*glass*(1.-smoothstep(44.,65.,dist)));
        }
        #endif
        sash*=.69+.31*smoothstep(0.,.11,opening);
        vec3 reveal=(raw?vec3(.51,.445,.39):vTint)*(.42+.19*smoothstep(.03,.13,-opening));
        sash=mix(reveal,sash,smoothstep(-aa,aa,opening));
        #endif
        col=mix(col,sash,coverage);
        wall=true;
        if(night>.001){
          // Keep the mullions dark against backlit folds.
          float bar=min(abs(fract(back.x*2.+.5)-.5)*.5,abs(back.y-.22));
          float folds=.72;
          #if LEVEL == 2
          if(dist<32.)folds+=.18*sin(back.x*79.)+.1*sin(back.x*145.);
          #endif
          tex=vec3(.46*glass*folds*coverage*smoothstep(.009,.021,bar));
        }
      }
      if(rails>0.&&!raw){
        // Slab, shade under it, and the parapet or the bars in front of the lower wall.
        float slab=1.-smoothstep(.035,.035+aa,st.y),shade=1.-smoothstep(.06,.42,st.y);
        float bars=smoothstep(.66-aa,.66,st.y);
        if(rails>1.)col=mix(col,vTint*.90,bars);
        else col=mix(col,vec3(.24,.25,.25),bars*mix(.38,.7,1.-smoothstep(.69,.69+aa,st.y)));
        col*=1.-.34*shade*(1.-slab);
        col=mix(col,vec3(.78,.76,.71),slab);
        tex*=1.-(rails>1.?bars:.4*bars);
      }
    }else if(id==85.||id==86.||id==0.||id==4.){
      // Brick and the dark carved surrounds of two- and three-light tikijhya.
      if(id>=85.)col=sampleSheet(living,id==85.?0.:4.,3.,st,ux,uy)*vTint;
      wall=false;
      col*=.83+.17*smoothstep(.0,.16,st.y);
      vec2 e=abs(st-vec2(.5,.48));
      float rim=min(.389-e.x,.335-e.y);
      float inset=smoothstep(.038,.056,rim);
      col*=1.-.17*inset;
      shop=true;
      if(night>.001){
        float lit=LEVEL==0?step(3.-3.*evening.y,mod(floor(vUV.x)+floor(vUV.y),3.)):step(1.-evening.y,hash(floor(vUV)));
        tex=vec3(.213,.15,.087)*inset*lit*max(0.,1.-col.r*3.);
      }
    }else if(id==87.){
      // Roller slats use metres down the curtain. A rolled bead catches
      // daylight but never lights up like the shelves behind the shutter.
      float rib=fract(vUV.y*13.7),fade=1.-smoothstep(.009,.061,abs(ux.y)+abs(uy.y));
      float roll=smoothstep(.0,.21,rib)-.65*smoothstep(.48,.98,rib);
      vec2 uv=vec2(vUV.x*2.,vUV.y*.54);
      vec3 sheet=textureGrad(scans,vec3(uv,4.),ux*vec2(2.,.54),uy*vec2(2.,.54)).rgb;
      col=vTint*(sheet+.17);
      #if LEVEL == 2
      if(dist<28.){
        vec2 p=vec2(vP.x+vP.z*.813,above);
        float fleck=noise(p*91.);
        float worn=.34*noise(p*vec2(16.,7.))+.34*noise(p*4.)+.32*fleck;
        float rust=smoothstep(.774,.86,worn+.105*(1.-smoothstep(.2,.75,above))+.05*step(.89,rib));
        col=mix(col+.064*(fleck-.5),vec3(.4,.28,.21),rust*(1.-smoothstep(16.,28.,dist)));
      }
      #endif
      col*=.92+fade*(.53*roll-.31);
      col*=.69+.31*smoothstep(0.,.058,min(st.x,1.-st.x));
      n=normalize(n+vec3(0.,fade*(roll-.48)*.71,0.));
      rough=.78;shine=.06;
    }else if(id==88.){
      vec2 e=min(st,1.-st);
      float rim=min(e.x,e.y);
      col=vTint*(.72+.26*smoothstep(.02,.05,rim));
      if(e.x>.16&&st.y>.17&&st.y<.4){
        col=vec3(.14,.17,.16)+.35*step(.47,fract(st.x*12.))*step(.23,st.y)*step(st.y,.34);
      }
      #if LEVEL == 2
      if(dist<12.)col*=.96+.08*noise(st*62.);
      #endif
      if(e.x>.14&&st.y>.67&&st.y<.86)col*=.36+.54*step(.35,fract(st.y*29.));
    }else if(id==115.){
      float pleat=0.;
      #if LEVEL == 2
      if(dist<22.)pleat=sin(31.*st.x+1.8*st.y)*.056+sin(62.*st.x-st.y)*.043+.1*(noise(st*148.)-.5);
      #endif
      float seam=smoothstep(.82,.832,st.y)-smoothstep(.88,.892,st.y);
      col=mix(vTint,vec3(.78,.74,.66),.58*seam)*(.91+pleat);
    }else if(id==114.){
      float bay=floor(vUV.x),board=floor(vUV.y);
      if(!gl_FrontFacing)st.x=1.-st.x;
      if(st.y<.31&&board!=49.){
        vec2 uv=vec2(st.x,(mod(board,4.)+clamp((st.y-.04)*3.7,.04,.96))*.25);
        col=board==48.?vTint:textureGrad(scans,vec3(uv,planOf.x-16.+floor(board*.25)),ux,uy).rgb;
      }else if(bay==10.||bay==15.)col=bay==10.?vec3(.42,.51,.48):vec3(.30,.35,.39);
      else{
        vec2 uv=vec2(st.x,.18+.82*st.y);
        col=bay<18.?sampleSheet(shops,bay-9.,3.,uv,ux,uy):sampleSheet(lanes,bay-18.,3.,uv,ux,uy);
      }
      shop=st.y<.31&&board!=49.||bay!=10.&&bay!=15.;tex=col*.52;
    }else if(id==79.){
      float signNo=floor(vUV.x);
      if(signNo>=48.)signNo-=72.;
      vec2 uv=vec2(gl_FrontFacing?st.x:1.-st.x,(mod(signNo,4.)+.035+.93*st.y)*.25);
      col=textureGrad(scans,vec3(uv,planOf.x-16.+floor(signNo*.25)),ux*vec2(1.,.23),uy*vec2(1.,.23)).rgb*vTint;
      tex=col*.38;shop=true;
    }else if(id==80.){
      float rib=fract(st.y*6.);
      col=vTint*(.77+.19*smoothstep(.07,.32,rib)+.16*smoothstep(.82,.96,rib));
    }else if(id==81.){
      // At distance a steel grid and sky tint already cover a pixel.
      #if LEVEL >= 1
      if(dist<85.){
        // Curtain wall module, one pane across and one floor high. Keep the
        // reflected skyline coherent across neighbouring rooms and floors.
        vec2 cell=floor(vUV);
        float seed=hash(cell),room=hash(vec2(floor(cell.x*.5),cell.y+29.));
        vec3 ray=reflect(normalize(vP-cameraPosition),n);
        float azimuth=dot(ray.xz,vec2(-n.z,n.x))+.013*(seed-.5);
        float horizon=.035+.32*hash(vec2(floor(azimuth*9.),4.));
        float openSky=smoothstep(horizon-.022,horizon+.022,ray.y);
        vec3 reflection=mix(vec3(.19,.23,.24)+.12*horizon,skyward(ray),openSky);
        vec3 interior=mix(vec3(.075,.117,.143),vec3(.19,.25,.265),seed);
        vec2 aa=clamp(abs(ux)+abs(uy),.0005,.19);
        float drop=step(.55,room)*(.21+.65*fract(room*11.3));
        float blinds=1.-smoothstep(drop-aa.y,drop+aa.y,st.y);
        float slats=cos(st.y*320.)*(1.-smoothstep(.003,.018,aa.y));
        interior=mix(interior,vec3(.47,.45,.41)*(.94+.1*slats),blinds);
        float edge=pow(1.-clamp(abs(dot(ray,n)),0.,1.),3.);
        col=mix(interior,reflection*vec3(.66,.83,.91),.28+.16*seed+.28*edge);
        col*=vTint*(.78+.3*smoothstep(.08,.51,st.y));
        vec2 e=min(st,1.-st);
        float opening=min(e.y,abs(st.y-.255));
        float pane=smoothstep(.018-aa.x*.5,.018+aa.x*.5,e.x)
          *smoothstep(.009-aa.y*.5,.009+aa.y*.5,opening);
        float band=smoothstep(.087-aa.y,.087+aa.y,e.y);
        col=mix(vec3(.15,.215,.248),col,.18+.82*band);
        col=mix(vec3(.21,.242,.255)+.21*step(.5,st.x)*step(e.x,.035),col,pane);
        // Share the emissive surface pass. Closed blinds diffuse the light.
        shop=true;
        tex=mix(vec3(.65,.62,.58),vec3(.55,.73,.94),step(.85,room))*step(1.-evening.y*.8,room)*pane*band*(.95-.39*blinds)*(.8+.18*st.y);
      }else
      #endif
      {
        vec2 edge=min(st,1.-st);
        float pane=step(.023,edge.x)*step(.05,edge.y);
        col=mix(vec3(.18,.23,.25),vec3(.27,.39,.46),pane)*vTint;
        if(night>.001){
          shop=true;
          tex=vec3(.54,.62,.66)*pane*step(3.-3.*evening.y,mod(floor(vUV.x)+floor(vUV.y),3.));
        }
      }
    }else if(id==82.){
      // Fine, laid asphalt, sampling only the intact part of the road scan.
      vec2 uv=vP.xz/2.4;
      uv.x=.32+.24*abs(fract(uv.x/.48)*2.-1.);
      vec3 grain=textureGrad(scans,vec3(uv,2.),dFdx(vP.xz)/2.4,dFdy(vP.xz)/2.4).rgb;
      col=mix(grain,vec3(.39,.395,.41),.46)*vTint;
      #if LEVEL == 2
      if(dist<42.)col*=.96+.09*noise(vP.xz*.51);
      #endif
    }else if(id==83.||id==84.){
      // Expansion joints run along the terminal, including on the apron.
      bool apron=id==83.;
      vec2 grid=vUV,aa=clamp(abs(ux)+abs(uy),.0005,.22);
      vec2 e=min(st,1.-st),joint=smoothstep(-aa*.5,aa*.5,e-(apron?.0025:.0045));
      vec3 base=textureGrad(scans,vec3(vP.xz/3.,apron?3.:7.),dFdx(vP.xz)/3.,dFdy(vP.xz)/3.).rgb;
      col=mix(base,vec3(.74),apron?.16:.41)*vTint*(.932+.095*hash(floor(grid)));
      col*=1.-.39*(1.-min(joint.x,joint.y))*(1.-smoothstep(.016,.16,max(aa.x,aa.y)));
      if(!apron&&mod(floor(grid.x),9.)==0.)col*=vec3(.64,.72,.76);
    }
  }
`

// Authored on the masonry itself, after the HD material replacement.
export const flankShader=`
  #if LEVEL >= 1
  if((id==48.||id==58.)&&face.y>.5&&above>2.5){
    // Terraces and tiles: standing water, black moss, and lime where someone has mended.
    vec2 g=vP.xz;
    float pool=noise(g*.41)*.62+noise(g*2.1+7.)*.38;
    if(id==48.){
      float fine=noise(g*5.3);
      col*=1.10-.25*pool-.12*fine-.13*smoothstep(.55,.72,pool+.22*(fine-.5));
    }else if(vTint.r<.76){
      col=mix(vec3(dot(col,vec3(.3,.55,.15))),col,.62);
      col=mix(col,vec3(.30,.31,.25),.45*smoothstep(.45,.80,pool));
    }
  }
  #endif
  #if LEVEL == 2 && defined(STREET)
  if(id==117.){
    vec2 p=(st-vec2(.36,.5))*vec2(1.44,1.);
    float r=length(p);
    float grille=.22+.42*step(.63,fract(r*28.))+.15*step(.91,fract(st.x*16.));
    col=vTint*(r<.08?.55:r<.43?grille:st.x>.72&&st.y<.24?.46:.89);
  }
  if(hd&&vUV.x< -144.&&vUV.x> -688.&&dist<64.&&abs(face.y)<.2&&
      (id==78.||id==37.||id==49.||id==50.)){
    float slot=floor(-vUV.x/32.+.5)-5.;
    float x=(mod(vUV.x+16.,32.)-16.)*(gl_FrontFacing?1.:-1.);
    float fade=1.-smoothstep(40.,64.,dist);
    vec2 p=vec2(x*3.,above);
    float drift=noise(p*vec2(8.,.68)),grain=noise(p*36.),blot=noise(p*1.9);
    float wear=.42*drift+.25*blot+.33*grain;
    float moss=1.-smoothstep(.07,.73,above+.56-1.25*wear);
    float wetEdge=(1.-smoothstep(.05,.47,st.y))*(.05+.34*drift*drift);
    col*=1.-fade*(wetEdge+moss*vec3(.46,.33,.51));
    bool paper=slot>=12.&&slot<16.,slogan=slot>=8.&&slot<12.,letters=slot>=4.&&!paper;
    if(paper){
      // Islands of older lime render survive on the rough fired brick.
      float renderMask=.52*noise(p*.51)+.22*blot+.26*wear;
      float lime=smoothstep(.512,.612,renderMask);
      col=mix(col,vec3(.67,.63,.55)*(.86+.22*grain),fade*lime*.74);
    }
    vec2 size=paper?vec2(.32,.75):slogan?vec2(1.59,.83):letters?vec2(1.73,1.47):vec2(1.86,2.22);
    float y=paper?1.62:slogan?1.76:slot==16.?3.88:letters?4.13:4.33;
    vec2 uv=vec2(x, y-above)/size+.5;
    if(paper){
      float sheet=floor(uv.x);
      uv.x=fract(uv.x)+.064*(uv.y-.5);
      uv.y+=sheet*.12;
      if(abs(sheet)>mod(slot,2.))uv.y=-1.;
    }
    vec2 edge=min(uv,1.-uv);
    float rim=min(edge.x,edge.y);
    if(rim>0.&&slot!=14.){
      float i=mod(slot,4.);
      vec2 k=vec2(1./size.x,3./size.y);
      vec2 scale=(letters?vec2(1.,.104):vec2(.5,.1))*k;
      vec2 at=letters?vec2(uv.x,(uv.y+i+(slot==16.?8.:slogan?0.:4.))*.10416667):vec2(uv.x+mod(i,2.),uv.y+5.+floor(i*.5))*vec2(.5,.1);
      vec4 ink=textureGrad(streetAtlas,at,ux*scale,uy*scale);
      vec3 pigment=slot==16.?vec3(.05,.29,.21):i<1.?vec3(.12,.27,.43):i<2.?vec3(.15,.35,.27):vec3(.59,.25,.09);
      vec3 cream=vec3(.88,.815,.683);
      vec3 paint=letters?mix(slogan?cream:pigment,slogan?vec3(.56,.09,.05):cream,1.32*(1.-ink.a)):ink.rgb;
      if(paper){
        float text=step(.43,fract(uv.y*26.))*step(uv.x,.92)*step(.08,uv.x);
        paint=mix(cream,vec3(.12,.16,.21),uv.y<.54?smoothstep(.14,.42,ink.g):text*.68);
      }
      float peel=smoothstep(.20,.44,wear+.07*rim);
      float mask=smoothstep(.0,.025,rim-(paper?.36:.038)*abs(grain-blot));
      col=mix(col,paint*(.63+.62*col.g),fade*mask*peel*(paper?.92:.67));
    }
  }
  #endif
`
