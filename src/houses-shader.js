// End of the colour scan array: six local and 12 general sign layers, then four
// layers of four sashes. One repeat = one bay x one storey.
export const facadeShader=`
  if(id>=66.&&id<=78.){
    bool raw=id>=70.&&id<=73.||id==78.;
    bool inset=id>=74.&&id<=77.;
    vec2 size=raw?vec2(.42,.47):vec2(.62,.565);
    vec2 pane=inset?st:(st-vec2(.5,.4475))/size+.5;
    vec2 edge=min(pane,1.-pane);
    float rim=min(edge.x,edge.y);
    float aa=min(.33,max(.003,max(length(ux),length(uy))));
    float coverage=inset?1.:smoothstep(-aa,aa,rim);
    if(!inset){
      vec2 scale=raw?vec2(2.12,1.84):vec2(1.13,.96);
      vec3 stucco=textureGrad(scans,vec3(vUV*scale,raw?14.:5.),ux*scale,uy*scale).rgb;
      float streak=noise(vec2(vP.x*4.3+vP.z*6.7,vP.y*.45));
      col=stucco*vTint*(.99+.13*streak);
      if(raw){
        float beam=min(st.y-.079,min(st.x,1.-st.x)-.043);
        vec3 cement=textureGrad(scans,vec3(vUV,4.),ux,uy).rgb;
        col=mix(cement*.94,col*vec3(1.12,.97,.88),smoothstep(-aa*.45,aa*.45,beam));
      }
      col*=.83+.17*smoothstep(0.,.18,st.y);
      if(id!=78.)col*=1.-.23*smoothstep(-.06,0.,rim);
    }
    if(id!=78.&&coverage>0.){
      float style=mod(id-66.,4.);
      float choice=mod(floor(vUV.x)+floor(vUV.y)*3.,4.);
      vec2 uv=(vec2(mod(choice,2.),floor(choice*.5))+clamp(pane,.018,.982))*.5;
      float k=inset?.5:raw?1.08:.85;
      vec3 sash=textureGrad(scans,vec3(uv,float(textureSize(scans,0).z)-4.+style),ux*k,uy*k).rgb;
      sash*=.79+.35*hash(floor(vUV));
      vec3 reflected=reflect(normalize(vP-cameraPosition),face);
      float fresnel=pow(1.-clamp(dot(reflected,face),.0,1.),4.);
      float glass=smoothstep(.018,.07,rim)*(1.-smoothstep(.30,.55,sash.r));
      sash=mix(sash,skyward(reflected),(.13+.42*fresnel)*glass);
      col=mix(col,sash,coverage);
      // Feed only glass to the existing living-cell light selection.
      wall=true;tex=vec3(.65*glass*coverage);
    }
  }else if(id==79.){
    float signNo=floor(vUV.x);
    if(signNo>=48.)signNo-=72.;
    vec2 uv=vec2(gl_FrontFacing?st.x:1.-st.x,(mod(signNo,4.)+.035+.93*st.y)*.25);
    col=textureGrad(scans,vec3(uv,float(textureSize(scans,0).z)-16.+floor(signNo*.25)),ux*vec2(1.,.23),uy*vec2(1.,.23)).rgb*vTint;
    tex=col*.38;shop=true;
  }else if(id==80.){
    float rib=fract(st.y*6.);
    col=vTint*(.77+.19*smoothstep(.07,.32,rib)+.16*smoothstep(.82,.96,rib));
  }else if(id==81.){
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
    tex=mix(vec3(.65,.62,.58),vec3(.55,.73,.94),step(.85,room))*step(.59,room)*pane*band*(.95-.39*blinds)*(.8+.18*st.y);
  }else if(id==82.){
    // Fine, laid asphalt, sampling only the intact part of the road scan.
    vec2 uv=vP.xz/2.4;
    uv.x=.32+.24*abs(fract(uv.x/.48)*2.-1.);
    vec3 grain=textureGrad(scans,vec3(uv,2.),dFdx(vP.xz)/2.4,dFdy(vP.xz)/2.4).rgb;
    col=mix(grain,vec3(.39,.395,.41),.46)*vTint*(.96+.09*noise(vP.xz*.51));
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
`
