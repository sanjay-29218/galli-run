// Strip UVs cover each parcel once. The three spare tint bytes encode crop
// and ripeness, bearing of the rows, and surrounding building density.
export const landShader=`
        vec2 g=vP.xz,gx=dFdx(g),gy=dFdy(g);
        vec2 uv=(g-patchAt)/640.;
        float local=1.-smoothstep(.36,.49,max(abs(uv.x-.5),abs(uv.y-.5)));
        vec2 occupied=textureLod(density,uv,2.).rg*local;
        float town=smoothstep(.23,.87,vTint.b);
        float yard=smoothstep(.01,.31,occupied.r),path=smoothstep(.015,.22,occupied.g);
        float parcel=floor(vUV.y);
        float code=mod(floor(vTint.r*255.+.5)*(1.+4.*parcel)+157.*parcel,256.);
        float seed=code/255.;
        // These bands match the planted crop codes in src/crops.js:
        // cabbage, leafy greens, mustard, ploughed earth, stubble, wheat, tilled.
        vec3 crop=seed<.188?vec3(.31,.42,.21):seed<.314?vec3(.37,.45,.18):
          seed<.541?vec3(.25,.36,.155):seed<.643?vec3(.45,.45,.18):
          seed<.714?vec3(.50,.43,.28):seed<.847?vec3(.55,.46,.28):
          seed<.925?vec3(.30,.40,.17):vec3(.46,.35,.235);
        float theta=(vTint.g+(mod(code,5.)==0.?.5:0.))*3.14159265;
        vec2 axis=vec2(cos(theta),sin(theta));
        float spacing=.53+.44*fract(seed*3.757);
        float grain=noise(g*2.8),clumps=noise(g*.46),fine=noise(g*8.7);
        float row=dot(g,axis)/spacing;
        float aa=fwidth(row);
        float furrow=cos((row+.23*(grain-.5)+.21*(clumps-.5))*6.283185);
        float wheat=step(.846,seed)*step(seed,.925);
        float rows=step(seed,.846)*(.34+.50*grain)*(seed>.54?.45:1.);
        rows*=smoothstep(.11,.50,clumps+.25*grain);
        rows=max(rows,wheat*(.44+.34*grain)*smoothstep(.10,.50,clumps+.22*grain));
        if(seed>.64&&seed<.71)rows*=.08;
        float fur=furrow*(1.-smoothstep(.19,.72,aa));
        vec2 edge=min(st,1.-st)*vec2(13.,21.);
        float ex=edge.x,ey=edge.y;
        float margin=min(ex,ey)+.075*(clumps-.5)+.035*(grain-.5);
        float width=min(1.9,.06+.52*max(fwidth(ex),fwidth(ey)));
        vec3 earth=textureGrad(scans,vec3(g/2.6,1.),gx/2.6,gy/2.6).rgb;
        vec3 grass=textureGrad(scans,vec3(g/2.2,0.),gx/2.2,gy/2.2).rgb;
        vec3 slab=textureGrad(scans,vec3(g/3.4,3.),gx/3.4,gy/3.4).rgb*vec3(.94,.92,.88);
        vec3 hay=textureGrad(scans,vec3(g/1.41,18.),gx/1.41,gy/1.41).rgb;
        float leaf=dot(mix(grass,hay*.81,.45),vec3(.86,1.75,.44));
        float crumb=dot(earth,vec3(.5,1.,.5));
        float crumbly=clamp(step(.70,seed)-wheat,0.,1.);
        crop*=mix(.09+.91*leaf,.28+.72*crumb,crumbly);
        crop*=.78+.22*clumps+.19*grain+.17*(fract(seed*18.)-.5);
        crop=mix(crop,earth*vec3(.88,.77,.64),(.58-.52*fur)*rows);
        crop*=1.+.19*fur*rows*(.62+.38*clumps);
        // Ploughed and bare plots: ridged soil, dry clods and pale crumbs.
        float tilled=clamp(step(.846,seed)*(1.-wheat)+step(.643,seed)*(1.-step(.714,seed)),0.,1.);
        crop=mix(crop,earth*vec3(.84,.73,.58)*(.82+.26*grain+.14*fine),.34*tilled);
        crop*=1.+.14*fur*tilled;
        crop=mix(crop,earth*.87,.62*step(.643,seed)*(1.-step(.714,seed)));
        // Close to the eye, add low leafy cover between the modelled clumps so
        // the rows read as plants rather than turf.
        float closeUp=1.-smoothstep(22.,70.,length(vP-cameraPosition));
        float under=noise(g*15.)*.55+noise(g*34.)*.45;
        crop*=1.+closeUp*(.42*(under-.5)*smoothstep(.08,.55,clumps+.2)+.14*fur*rows)*(1.-.6*tilled);
        // Harvested stubble: flat straw flecks between the rows.
        float stubble=step(.714,seed)*(1.-step(.846,seed));
        crop=mix(crop,hay*vec3(1.08,.98,.72),.34*stubble*(.35+.65*fur));
        // Irrigation ditches along some long strip edges: damp soil, a dark
        // wet bed and a narrow moving glint of water.
        float longEdge=step(ex,ey),side=step(.5,st.x);
        float irr=step(.46,hash(vec2(code+(parcel+1.)*17.,side*31.+7.)))*longEdge;
        float cx=min(st.x,1.-st.x)*13.,cy=min(st.y,1.-st.y)*21.;
        float ditchNear=irr*smoothstep(.30,.55,cy);
        float wet=ditchNear*(1.-smoothstep(.12,.40,abs(cx-.62)));
        float water=ditchNear*(1.-smoothstep(.015,.05+width,abs(cx-.62)));
        float rippled=.5+.5*sin(cx*33.+dot(g,vec2(.7,.45))*1.9+time*1.1);
        vec3 waterCol=mix(vec3(.10,.13,.11),vec3(.20,.25,.22),.30+.35*clumps+.16*rippled);
        vec3 dampCol=earth*vec3(.52,.46,.36)*(.82+.28*grain);
        crop=mix(crop,dampCol,.58*wet);
        crop=mix(crop,waterCol,water*(.55+.45*clumps));
        // Low mud bunds with grassy shoulders and a lighter earth crown.
        float bund=1.-smoothstep(.10-width,.215+width,margin);
        float crown=1.-smoothstep(.01,.17,margin);
        vec3 mud=earth*vec3(1.0,.95,.83)*(.84+.24*grain+.10*fine);
        mud=mix(mud,hay*vec3(1.05,.98,.80),.30*smoothstep(.42,.8,grain));
        vec3 bankCol=mix(mud,grass*vec3(.96,1.0,.82),.52*smoothstep(.25,.70,clumps+.25*grain)*(1.-.3*crown));
        bankCol*=.95+.11*crown;
        crop=mix(crop,bankCol,bund);
        if(id==113.){
          float wear=.6*noise(g*.057)+.23*noise(g*.205)+.17*clumps;
          crop=mix(grass*1.04,hay*.91,smoothstep(.18,.86,wear))*(.93+.15*grain);
          crop*=mix(vec3(.72,1.,.96),vec3(.98,.95,.94),smoothstep(.26,.74,wear));
          crop=mix(crop,earth*.84,.55*smoothstep(.63,.89,wear));
          town*=.35;
        }
        tex=mix(crop,earth*.88,max(yard,path));
        tex=mix(tex,mix(earth*.95,slab,.45+.33*clumps),max(town,yard*.72));
        detail=textureGrad(relief,vec3(g/2.6,1.),gx/2.6,gy/2.6).rgb;
`
