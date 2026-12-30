// Surfaces of the gorge, the falls and the caves, added to the city's shader (surfaces.js) in
// the Pokhara build only.
//   120 conglomerate: river pebbles in a pale lime matrix, in beds. u: how wet, v: how mossy.
//   121 the thin-bedded limestone of the caves, lit by its lamps alone: the tint is the light.
//   122 running white water. u: metres across, v: metres downstream. Tint: r foam, g speed / 4, b light.
//   124 white shingles (the dome at Pumdikot). u, v: two metres each.
//   125 a mown field. u: how worn it is.
//   123 painted or cast things underground, lit like 121.
export const rockShader=`
    // Rock under the edge of the ground is no street: rain darkens it and leaves no puddles.
    if(id>119.5&&id<123.5)ground=false;
    if(id>119.5&&id<121.5){
      vec3 w=vP,a=abs(n);a=a*a*a;a/=a.x+a.y+a.z;
      float damp0=clamp(vUV.x,0.,1.),den=step(120.5,id);
      // Along the face, whichever way it looks: metres across and metres up.
      float across=w.x*.72+w.z*.69;
      vec2 q=a.y>.55?w.xz:a.x>a.z?w.zy:w.xy,qx=a.y>.55?px.xz:a.x>a.z?px.zy:px.xy,qy=a.y>.55?py.xz:a.x>a.z?py.zy:py.xy;
      // Beds dip a little and are never quite straight.
      float bow=(grit(w.xz*.037)-.5)*3.4+(grit(w.xz*.19+7.)-.5)*.7+.035*w.x-.02*w.z;
      float y=w.y+bow;
      float bed=grit(vec2(y*.43,3.)),thin=grit(vec2(y*1.7,41.)),side=1.-smoothstep(.5,.85,abs(n.y));
      vec3 scan=textureGrad(scans,vec3(q/2.3,10.),qx/2.3,qy/2.3).rgb;
      float value=dot(scan,vec3(.34,.5,.16)),broad=grit(vec2(across,w.y)*.10),mid=grit(vec2(across,w.y*1.3)*.47+19.);
      vec3 stone=vec3(0.);
      vec2 dent=vec2(0.);
      if(den<.5){
        // Matrix of cemented sand, warmer in some beds and greyer in others.
        stone=mix(vec3(.66,.655,.635),vec3(.76,.735,.68),smoothstep(.3,.7,bed))*(.76+.55*value)*(.86+.28*mid);
        float close=1.-smoothstep(16.,46.,dist),coarse=smoothstep(.30,.56,bed+.35*(mid-.5));
        if(close>0.){
          // Rounded stones of two sizes, packed in rows.
          for(int s=0;s<2;s++){
            float k=s==0?3.4:8.3;
            vec2 g=q*k*vec2(.82,1.12)+float(s)*31.7,c=floor(g),f=g-c;
            float best=9.;vec2 to=vec2(0.),who=vec2(0.);
            for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
              vec2 o=vec2(i,j),h=vec2(hash(c+o),hash(c+o+57.));
              vec2 d=o+.18+.64*h-f;
              float r=dot(d,d)/(.30+.55*hash(c+o+113.));
              if(r<best){best=r;to=d;who=c+o;}
            }
            float here=step(s==0?.62:.34,hash(who+211.))*(s==0?coarse:.45+.55*coarse)*close,tone=hash(who+171.),body=(1.-smoothstep(.13,.26,best))*here;
            vec3 pebble=mix(vec3(.54,.555,.56),vec3(.86,.855,.83),tone);
            pebble=mix(pebble,vec3(.70,.62,.53),step(.87,hash(who+91.)));
            stone*=1.-.20*here*smoothstep(.45,.22,best)*step(.26,best);
            stone=mix(stone,pebble*(.72+.40*value)*(1.-.22*smoothstep(.02,.24,best)),.86*body);
            dent-=body*to*(s==0?1.5:1.1)*closeDetail;
          }
        }
        // From afar the beds are what one sees: pale coarse ones, dark soft ones washed back.
        stone*=1.-side*(.15*smoothstep(.60,.40,bed)*smoothstep(.25,.42,bed)+.09*smoothstep(.62,.75,thin));
      }else{
        // Sheets of limestone from a finger to an arm thick, with broken dark gaps between them.
        float yy=y*1.5+2.6*(grit(vec2(y*.55,11.))-.5)+.30*(mid-.5),leaf=yy*2.1,part=fract(leaf),own=hash(vec2(floor(leaf),9.));
        float fine=fract(leaf*3.7+own),far=1.-smoothstep(9.,26.,dist);
        stone=mix(vec3(.52,.515,.50),vec3(.74,.72,.675),mix(broad,own,side*.55))*(.62+.72*value)*(.78+.44*mid);
        // Iron and clay have washed over some of it, in clouds rather than in beds.
        stone=mix(stone,stone*vec3(1.20,.90,.66),.46*smoothstep(.50,.78,grit(vec2(across*.16+40.,w.y*.42+bow))));
        float broken=smoothstep(.34,.62,grit(vec2(across*.42+own*37.,w.y*.6)));
        float gap=smoothstep(.0,.07+.06*own,part)*(1.-smoothstep(.90,1.,part));
        stone*=mix(1.,.34+.66*gap,side*broken*(.30+.70*own)*far);
        stone*=1.-.16*side*far*(1.-broken*.5)*smoothstep(.30,.0,abs(fine-.5)-.12)*step(.4,own);
        dent.y+=side*(.5-part)*.55*closeDetail;
      }
      stone*=.80+.40*broad;
      // Water runs down in streaks and leaves dark and rusty paths.
      float run=smoothstep(.40,.72,grit(vec2(across*.85,w.y*.055+3.))*.7+.3*grit(vec2(across*3.1,w.y*.11)));
      float soak=clamp(damp0*(.35+1.1*run)+.6*(damp0-.6)*step(.6,damp0),0.,1.);
      stone=mix(stone,stone*vec3(.62,.635,.63),soak);
      stone=mix(stone,stone*vec3(1.10,.96,.80),.34*(1.-soak)*damp0*smoothstep(.55,.8,grit(vec2(across*1.3+50.,w.y*.07))));
      // Moss and small herbs on whatever faces up or stays damp, in hanging tongues.
      float green=clamp(vUV.y,-1.,1.5)+.38*n.y+.62*(grit(vec2(across*.55,w.y*.21)+5.)-.5)+.45*(mid-.5)+.34*(grit(q*2.7)-.5)+.30*(grit(q*8.1)-.5);
      green=smoothstep(.53,.72,green);
      if(green>.01){
        vec3 leaf=textureGrad(scans,vec3(q/1.1,16.),qx/1.1,qy/1.1).rgb;
        vec3 turf=textureGrad(scans,vec3(q/1.7,0.),qx/1.7,qy/1.7).rgb;
        leaf=mix(turf*vec3(.72,.84,.44),leaf*vec3(.86,.93,.60),smoothstep(.35,.65,grit(q*.9)));
        stone=mix(stone,leaf*vec3(1.06,1.,.92)*(.92+1.05*grit(q*1.9)*(.5+.9*grit(q*7.3))),green);
      }
      tex=stone;
      dent*=1.-green;
      vec3 relief0=closeDetail>0.?textureGrad(relief,vec3(q/2.3,10.),qx/2.3,qy/2.3).rgb:vec3(.5,.5,1.);
      n=reliefNormal(n,px,py,qx,qy,(relief0.xy-.5)*mix(1.2,.7,green)*closeDetail+dent);
      rough=mix(mix(.90,.99,green),.34,soak*(1.-green));
    }
    if(id==125.){
      // Short winter grass, yellow where it is dry; the wear shows as tufts first, then as earth.
      vec2 g=vP.xz;
      float broad=grit(g*.045),mid=grit(g*.31+9.),fine=grit(g*1.9+3.),wear=clamp(vUV.x,0.,1.);
      vec3 turf=textureGrad(scans,vec3(g/2.3,0.),px.xz/2.3,py.xz/2.3).rgb;
      vec3 straw=textureGrad(scans,vec3(g/2.6,18.),px.xz/2.6,py.xz/2.6).rgb;
      vec3 soil=textureGrad(scans,vec3(g/2.9,1.),px.xz/2.9,py.xz/2.9).rgb;
      tex=mix(turf*vec3(.98,1.,.80),straw*vec3(.86,.84,.68),clamp(.10+.8*(broad-.35)+.5*(mid-.5)+.5*wear,0.,.70));
      float bare=smoothstep(.36,.62,wear+.42*(mid-.5)+.34*(fine-.5)+.16*(broad-.5));
      tex=mix(tex,soil*vec3(1.05,.86,.68),bare);
      tex*=.86+.28*fine;
      vec3 bump=textureGrad(relief,vec3(g/2.6,mix(0.,1.,step(.5,bare))),px.xz/2.6,py.xz/2.6).rgb;
      n=reliefNormal(n,px,py,px.xz,py.xz,(bump.xy-.5)*1.4*closeDetail);rough=.95;
    }
    if(id==124.){
      // White cement shingles in staggered rows, each lip throwing a thin shadow on the next.
      vec2 t=vUV*vec2(6.,7.);float row=floor(t.y),part=t.y-row;t.x+=.5*mod(row,2.);
      vec2 wide=abs(ux)*vec2(6.,7.)+abs(uy)*vec2(6.,7.);
      float own=hash(vec2(floor(t.x),row)),side=abs(fract(t.x)-.5),soft=1.-smoothstep(.35,1.1,max(wide.x,wide.y));
      float lip=1.-smoothstep(.04,.20+wide.y,part),seam=smoothstep(.455-wide.x,.49,side);
      float run=grit(vec2(vUV.x*3.,vUV.y*.35+5.));
      tex=vec3(.97,.965,.95)*(1.-.10*soft*own)*(1.-soft*(.42*lip+.30*seam*(1.-lip)))*(1.-.05*(1.-soft))*(.86+.18*run);
      n=normalize(n+vec3(0.,soft*.16*(part-.5),0.));rough=.62;
    }
    if(id==122.){
      float foam=vTint.r,speed=vTint.g*4.,turn=time*speed;
      vec2 q=vUV;
      // Milk of lime: long soft folds that slide over each other, torn white where it is squeezed.
      float bend=2.2*(grit(vec2(q.x*.35,(q.y-turn*.5)*.10))-.5);
      float s1=grit(vec2(q.x*.85+bend,(q.y-turn)*.20));
      float s2=grit(vec2(q.x*2.1-bend+17.,(q.y-turn*1.22)*.55));
      float near0=1.-smoothstep(12.,60.,dist);
      float s3=mix(.5,grit(vec2(q.x*6.+bend,(q.y-turn*1.45)*1.9)),near0);
      float body=.50*s1+.32*s2+.18*s3;
      float white=smoothstep(.80-.46*foam,1.02-.38*foam,body+.10*foam);
      vec3 milk=mix(vec3(.44,.50,.49),vec3(.70,.74,.725),clamp(.25+.55*foam+.5*(s1-.4),0.,1.));
      tex=mix(milk,vec3(.90,.92,.915),white);
      n=normalize(n+vec3(s1-.5+.6*(s3-.5),0.,s2-.5+.4*(s3-.5))*(.32+.55*foam)*(.35+.65*near0));
      rough=.24+.55*white;shine=.30*(1.-white);
    }
`
// The light of underground surfaces does not follow the sky.
export const rockTint='if(id==122.)col=tex*vTint.b;'
export const rockLight=`
    if(id==120.||id==122.){
      // Pale walls close together throw the light of the sky from one to the other.
      float sunk=clamp(-.16*above,0.,1.);
      col+=.62*sunk*dry*max(vec3(0.),bounce*vec3(1.02,1.,.95)+direct*.10-.55*incident)*(id==120.?1.:.6);
    }
    if(id==121.||id==123.){
      float turned=.60+.28*dot(n,normalize(-vRelative))+.20*n.y;
      col=dry*turned*1.55;
      // v below -8: a hole to the sky.
      if(vUV.y<-8.)col*=1.-.94*night;
      col/=1.-wet*.24; // no rain in here
    }`
export const rockNoise='float grit(vec2 p){return textureLod(vapour,(p+.5)/256.,0.).a;}'
