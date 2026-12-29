// Mip 3 includes the grass shoulder beyond the dirt path. The finer
// level marks the trampled centre. Do not take row colour across a wall.
export const vergeShader=`
        vec2 border=textureLod(density,uv,3.05).rg*local;
        float flecks=.45*clumps+.31*grain+.24*under;
        float edgeWear=smoothstep(.30,.70,flecks);
        float apron=smoothstep(.015,.12,border.g+.06*(flecks-.5));
        float disturbed=max(apron,smoothstep(.03,.24,border.r));
        float scrub=max(disturbed,smoothstep(.46,.61,vTint.b));
        float dry=smoothstep(.29,.71,.35*noise(g*.039)+.33*noise(g*.38)+.32*flecks);
        vec3 turf=mix(grass*vec3(.88,.91,.84),hay*vec3(.94,.91,.96),dry);
        float dirt=smoothstep(.04,.31,occupied.g+.23*(flecks-.5));
        vec3 verge=mix(turf,mud,max(dirt,.58*edgeWear));
        // Between houses standing close the ground is trodden: earth and broken paving, weeds in the corners.
        float built=smoothstep(.07,.20,homes-(id==113.?.05:0.))*smoothstep(.16,.40,flecks+.12*edgeWear);
        verge=mix(verge,mix(mud,slab,.43),max(max(yard,.92*built),smoothstep(.55,.98,town)));
        verge=mix(verge,vec3(dot(verge,vec3(.32,.52,.16))),.32);
        float seam=1.-smoothstep(.01,.79,margin+.24*(grain-.5));
        if(id==65.)tex=mix(tex,mud*(.93+.16*fur),.89*(1.-smoothstep(9.,34.,dist))*(1.-bund)*(1.-water));
        float blend=max(max(scrub,built),max(.71*seam,id==113.?.62:0.));
        tex=mix(tex,verge*(.77+.46*under),blend);
`

// Each mustard cell has a gently swept stem and two unequal side racemes.
// Small flowers resolve into one softer head as the pixel footprint grows.
export const cropShader=`
      float y=vUV.y,x=abs(vUV.x);
      float blade=floor(x),h=hash(vec2(blade,19.)),s=fract(x)-.5;
      float t=y/(.65+.35*h);
      float stem=s-.13*sin(blade*21.)*t*t;
      float farBloom=smoothstep(4.,23.,dist);
      float vein=abs(stem);
      if(id==111.){
        float side=sign(stem),b=.47+.09*side*sin(blade);
        float arm=clamp((t-b)*3.,0.,1.);
        float end=.81+.085*side*sin(blade);
        float branch=abs(vein-.31*arm);
        float bud=min(length(vec2(vein,(t-.96)*4.)),length(vec2(vein-.31,(t-end)*4.)));
        float flower=1.-smoothstep(.038,.149+.088*farBloom,bud);
        float petals=noise(vec2(x*17.,y*89.));
        float leaf=abs(vein-.28*fract(t*4.1))-.122*sin(fract(t*4.1)*3.14);
        bool foliage=t<.58&&leaf<0.;
        if(flower+.85*(petals-.5)>.49){
          col=vec3(.95,.76,.17)*(.66+.36*petals);
        }else{
          if(t>1.||(!foliage&&vein>.05+.035*farBloom&&(branch>.042||t>end)))discard;
          col*=foliage?.61+.32*h:.86+.47*flower;
        }
      }else if(id==110.&&vUV.x<0.){
        float radius=.11+.37*sin(3.14*t);
        if(t>1.||vein>radius)discard;
        // Each leaf its own green, some yellowing; ribs only as faint as in the hand.
        col=mix(col,vec3(dot(col,vec3(.32,.52,.16)))*vec3(1.12,1.06,.62),.18+.42*h*h);
        col*=(.40+.46*t+.24*h)*(1.+.17*(1.-smoothstep(.015,.045,vein))+.045*cos(t*42.-vein*13.));
      }else{
        float mid=.23*t*sin(blade*14.+1.4*t);
        float width=id==112.?.14:.24-.20*t;
        if(t>1.||abs(stem-mid)>width)discard;
        col*=(.41+.55*t)*(.8+.39*h)*(1.+.21*step(mid,stem));
      }
      n=normalize(vec3(.37*n.x,.88,.37*n.z));
`

export const pathDust=`
    if((id==45.||id==63.)&&face.y>.45)col=mix(col,vec3(dot(col,vec3(.32,.52,.16))),.20);
    if(LEVEL==2&&id>=91.&&id<=96.&&dist<36.&&vTint.g<.15){
      float gap=vTint.r*12.75-abs(vUV.x);
      float loose=.14+.43*(noise(vP.xz*2.)-.5)+.14*(noise(vP.xz*21.)-.5);
      vec3 dust=textureGrad(scans,vec3(vP.xz/2.6,1.),px.xz/2.6,py.xz/2.6).rgb;
      col=mix(col,mix(dust,vec3(dot(dust,vec3(.28,.5,.22))),.57),.83*(1.-smoothstep(loose-.04,loose+.05,gap))*closeDetail);
    }
`
