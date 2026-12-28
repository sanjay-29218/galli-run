// Road UVs are metres across and along the way. The otherwise unused tint
// bytes carry width in decimetres, lane count (+10 for one-way), paint mask.
export const streetShader=`
  if(id>=90.&&id<=96.){
    vec2 g=vP.xz,gx=dFdx(g),gy=dFdy(g);
    float width=floor(vTint.r*255.+.5)*.1,code=floor(vTint.g*255.+.5);
    float lanes=mod(code,10.),lane=width/lanes,edge=width*.5-abs(vUV.x);
    float x=mod(vUV.x+width*.5,lane),track=abs(x-lane*.5);
    float mottling=noise(g*.14)*.61+noise(g*.6)*.39;
    float grit=noise(g*4.5);
    float layer=id<=91.?2.:id==92.?3.:id==93.?10.:id==94.?1.:id==95.?15.:9.;
    float scale=id<=92.?3.:2.;
    vec2 uv=g/scale;
    // Keep both the main crack and its small spur at x=.52 out of the fold.
    if(id<=91.)uv.x=.21+.24*abs(fract(uv.x/.48)*2.-1.);
    vec3 base=textureGrad(scans,vec3(uv,layer),gx/scale,gy/scale).rgb;
    if(id<=91.){
      // Mix in a little aggregate at a different orientation and pitch.
      vec3 fine=textureGrad(scans,vec3(g.yx/2.1+.39,10.),gx.yx/2.1,gy.yx/2.1).rgb*.73;
      base=mix(base,fine,.19);
      base*=vec3(.94,.97,1.)*(.85+.33*mottling);
      float worn=1.-smoothstep(.03,.49,abs(track-.76+.13*(mottling-.5)));
      base*=1.-worn*(.045+.12*mottling);
      rough=.94-.27*worn;
      if(id==91.)base=mix(base,vec3(.48,.44,.40),.22*mottling);
    }else base*=.84+.24*mottling;
    float dust=1.-smoothstep(-.18,.62,edge+.43*(mottling-.5)+.23*(grit-.5));
    vec3 sand=textureGrad(scans,vec3(g/2.6,1.),gx/2.6,gy/2.6).rgb;
    base=mix(base,sand,dust*(id==90.?.48:.86));
    if(id==90.&&vTint.b>.002){
      float aa=clamp(fwidth(vUV.x)*.6,.012,.38);
      float line=1.-smoothstep(.056-aa,.056+aa,abs(edge-.25));
      float dash=1.-smoothstep(1.35,1.55,abs(mod(vUV.y,8.)-4.));
      if(edge>.5&&lanes>1.){
        float solid=code<10.&&abs(vUV.x)<.3?1.:dash;
        line=max(line,solid*(1.-smoothstep(.065-aa,.065+aa,min(x,lane-x))));
      }
      vec3 paint=edge<.5?vec3(.96,.73,.25):vec3(.96,.95,.89);
      base=mix(base,paint,line*(.66+.25*grit)*min(1.,.14/aa));
    }
    col=base;
  }else if(id==97.){
    #ifdef STREET
    col=textureGrad(streetAtlas,vUV,ux,uy).rgb;
    #endif
  }else if(id==98.){
    col=mix(vec3(.145,.14,.13),vec3(.94,.69,.18),step(.5,fract(vUV.x*.5)))*(.79+.27*noise(vP.xz*7.));
  }else if(id==99.){
    col=vec3(.90,.64,.24)*(.78+.18*step(.33,fract(vUV.x*4.))+.09*noise(vP.xz*28.));
  }
`
