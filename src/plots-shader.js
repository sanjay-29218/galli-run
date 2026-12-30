// The ground between the houses. `density` is a map round the player with the houses in red and
// the lanes in green; its coarser levels see further round.
export const soils=`
  float plotsNear(vec2 at){return 1.-smoothstep(.40,.49,max(abs(at.x-.5),abs(at.y-.5)));}
  // Slow, middling and fine noise of a place.
  vec3 plotsGrain(vec2 g){
    #if LEVEL == 0
    return vec3(.62*textureLod(vapour,g*.004,0.).r+.2,.24+.52*textureLod(vapour,g*.031,0.).r,.5);
    #else
    return vec3(noise(g*.11),.6*noise(g*.9)+.4*noise(g*3.7),noise(g*11.));
    #endif
  }
  vec3 sward(vec2 g,vec2 gx,vec2 gy,float ragged){
    float lit=dot(textureGrad(scans,vec3(g/2.35,0.),gx/2.35,gy/2.35).rgb,vec3(.86,1.75,.44));
    return mix(vec3(.35,.375,.24),vec3(.51,.47,.35),smoothstep(.30,.75,ragged))*(.42+.66*lit);
  }
  vec3 soilScan(vec2 g,vec2 gx,vec2 gy){
    vec3 soil=textureGrad(scans,vec3(g/2.6,1.),gx/2.6,gy/2.6).rgb;
    return mix(soil,vec3(dot(soil,vec3(.32,.52,.16))),.62)*vec3(.91,.885,.85);
  }
  // Trodden earth, grass where nobody walks, and a damp dirty foot along every wall.
  vec3 trodden(vec2 g,vec2 gx,vec2 gy,float house,float lane,vec3 r){
    vec3 soil=soilScan(g,gx,gy)*(.82+.24*r.x+.14*r.z);
    #if LEVEL == 0
    soil=mix(soil,sward(g,gx,gy,.7),.5*smoothstep(.50,.62,.45*r.x+.55*r.y));
    #else
    float worn=textureLod(density,(g-patchAt)/640.,.7).g;
    float wild=.42*r.x+.30*r.y+.28*noise(g*.37)+.08*(.3-house)-.5*lane-.55*worn;
    soil*=1.+.16*smoothstep(.08,.3,worn);
    wild=.80*smoothstep(.46,.68,wild)*(.55+.45*smoothstep(.35,.6,r.z));
    if(wild>.01)soil=mix(soil,sward(g,gx,gy,r.y),wild);
    #endif
    return soil*(1.-.26*smoothstep(.14,.48,house)*(.5+.5*r.z));
  }
`
const here=`vec2 at=(g-patchAt)/640.,gx=px.xz*calm,gy=py.xz*calm;float near=plotsNear(at);
          vec3 r=plotsGrain(g);
          #if LEVEL == 0
          float house=.2;
          #else
          float house=near*textureLod(density,at,1.6).r;
          #endif
          float lane=near*textureLod(density,at,3.).g;`
// The old towns lie on one wide sheet of brick (src/land.js). Here its paving ends some metres
// from the lanes and squares, in broken courses.
// Paving that lies wholly under earth is not worked out at all: `bareness` goes before it.
export const bareness=`
        float calm=1.+7.*smoothstep(20.,150.,dist);
        ${here}
        bare=mix(.62*smoothstep(.35,.6,r.x+.12),smoothstep(.02,-.02,lane-.045-.05*(r.x-.5)-.035*(r.y-.5)),near);
        if(bare>.003)earth=trodden(g,gx,gy,house,lane,r);
        lost=.55*smoothstep(.62,.74,r.y+.25*(r.z-.5))*(1.-smoothstep(.5,1.,bare));
`
export const unpaved=`
        if(bare>.004){
          // Lost bricks still lie in the earth where the courses break off.
          vec3 soil=mix(earth,col*.86,lost);
          col=mix(col,soil,bare);
          rough=mix(rough,.95,bare);
          n=normalize(mix(n,face,.6*bare));
        }
`
// New quarters: where houses stand close (src/land.js gives how close in the blue of the strip)
// the same earth lies between them, with old concrete here and there.
export const yards=`
        {
          vec2 g=vP.xz;
          float calm=1.+7.*smoothstep(20.,150.,dist);
          ${here}
          // Out of the map's reach the strip tells; close by, how much is built round here.
          float close=max((id==113.?.8:1.)*smoothstep(.44,.72,vTint.b),near*smoothstep(.08,.20,textureLod(density,at,5.).r-(id==113.?.04:0.)));
          if(close>.004){
          vec3 soil=trodden(g,gx,gy,house,lane,r);
          #if LEVEL > 0
          float slab=smoothstep(.59,.65,noise(g*.085)+.22*(noise(g*.41)-.5))*(1.-smoothstep(60.,160.,dist));
          if(slab>.01)soil=mix(soil,textureGrad(scans,vec3(g/3.1,3.),gx/3.1,gy/3.1).rgb*vec3(.80,.78,.75)*(.80+.28*r.z),.75*slab);
          #endif
          tex=mix(tex,soil,.92*close);
          }
        }
`
// Id 121: the ground of one plot. vUV.x runs from 0 at its rim, where it is the earth all
// round, to 1; vUV.y says what lies inside: 0 grass, 1 dug or bare soil, 2 gravel, 3 old concrete.
// 4 more where old-town paving lies round it, which takes the rain as the patch does.
export const patches=`
    if(id==121.){
      vec2 g=vP.xz;
      float calm=1.+7.*smoothstep(20.,150.,dist);
      ${here}
      float lies=mod(vUV.y+.5,4.)-.5;
      // Most of a plot shows only one of the two, so only that one is worked out.
      float into=smoothstep(.18,.72,vUV.x+.75*(r.y-.5)+.3*(r.z-.5));
      vec3 rim=vec3(0.),inner=vec3(0.);
      if(into<.99)rim=trodden(g,gx,gy,house,lane,r);
      if(into>.01){
        if(lies<.5){
          float bald=.65*smoothstep(.52,.72,.6*r.y+.4*r.x);
          inner=sward(g,gx,gy,r.y);
          if(bald>.01)inner=mix(inner,soilScan(g,gx,gy)*.92,bald);
        }else inner=lies<1.5?soilScan(g,gx,gy):lies<2.5?textureGrad(scans,vec3(g/2.2,10.),gx/2.2,gy/2.2).rgb:textureGrad(scans,vec3(g/3.1,3.),gx/3.1,gy/3.1).rgb*vec3(.86,.85,.82);
        inner*=vTint*(.86+.18*r.x+.12*r.z)*(1.-.22*smoothstep(.14,.48,house));
      }
      col=mix(rim,inner,smoothstep(.01,.99,into));
      rough=.85;
    }
`
// Open earth soaks the rain up: a puddle ends inside the plot and not along its rim.
export const soaked=`
        if(id==121.&&vUV.y<3.5)col=mix(before*(1.-wet*.24),col,smoothstep(.35,.95,vUV.x+.5*(noise(vP.xz*.9)-.5)));
`
