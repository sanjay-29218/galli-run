// Strip UVs cover each parcel once. The three spare tint bytes encode crop
// and ripeness, bearing of the rows, and surrounding building density.
import {vergeShader} from './ground-near.js'
export const landShader=`
        vec2 g=vP.xz,gx=dFdx(g),gy=dFdy(g);
        #if LEVEL < 2
        float seed=fract(vTint.r+floor(vUV.y)*.617);
        float layer=id==113.?18.:vTint.b>.57?3.:seed<.52?0.:seed<.74?18.:1.;
        vec2 uv=g/2.6;
        tex=textureGrad(scans,vec3(uv,layer),gx/2.6,gy/2.6).rgb*(.8+.28*seed);
        vec3 earth=textureGrad(scans,vec3(uv,1.),gx/2.6,gy/2.6).rgb;
        float worn=noise(g*.46);
        vec3 dry=dot(tex,vec3(.32,.52,.16))*vec3(1.17,1.02,.70);
        if(id==113.){
          // Winter lawn: dry grass worn through to the earth in places.
          float wear=.6*noise(g*.057)+.4*worn;
          tex=mix(mix(tex*vec3(.88,.95,.86),dry,.62),earth*.84,.08+.62*smoothstep(.48,.80,wear));
        }else{
          // Fields: drier green, and plots meet in a low bank of mud and grass.
          tex=mix(tex,dry,.42*smoothstep(0.,.05,tex.g-max(tex.r,tex.b)));
          vec2 edge=min(st,1.-st)*vec2(13.,21.);
          float margin=min(edge.x,edge.y)+.9*(worn-.5);
          tex=mix(tex,mix(earth*vec3(.86,.80,.68),dry*.92,.25+.5*worn),1.-smoothstep(.12,1.15,margin));
        }
        // Between houses standing close: trodden earth (`built` in ground-near.js).
        vec2 at=(g-patchAt)/640.;
        float built=smoothstep(.07,.20,(textureLod(density,at,5.).r-(id==113.?.05:0.))*(1.-smoothstep(.36,.49,max(abs(at.x-.5),abs(at.y-.5)))));
        vec3 dust=mix(earth,vec3(dot(earth,vec3(.32,.52,.16))),.38)*vec3(.94,.92,.88)*(.92+.20*worn);
        tex=mix(tex,dust,built*smoothstep(.12,.42,worn+.3*built));
        detail=vec3(.5,.5,.9);
        if(closeDetail>0.)detail=textureGrad(relief,vec3(uv,layer),gx/2.6,gy/2.6).rgb;
        #else
        vec2 uv=(g-patchAt)/640.;
        float local=1.-smoothstep(.36,.49,max(abs(uv.x-.5),abs(uv.y-.5)));
        vec2 occupied=textureLod(density,uv,2.).rg*local;
        float town=smoothstep(.23,.87,vTint.b);
        float yard=smoothstep(.01,.31,occupied.r),path=smoothstep(.015,.22,occupied.g);
        float parcel=floor(vUV.y);
        float code=mod(floor(vTint.r*255.+.5)*(1.+4.*parcel)+157.*parcel,256.);
        float seed=code/255.;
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
        float bare=step(.643,seed)*(1.-step(.847,seed)*step(seed,.925));
        float furrow=cos((row+.23*(grain-.5)+.21*(clumps-.5)+bare*(1.5*noise(g*.13)+.5*noise(g*.41)))*6.283185);
        float wheat=step(.846,seed)*step(seed,.925);
        float rows=step(seed,.846)*(.34+.50*grain)*(seed>.54?.45:1.);
        rows*=smoothstep(.11,.50,clumps+.25*grain);
        rows=max(rows,wheat*(.44+.34*grain)*smoothstep(.10,.50,clumps+.22*grain));
        if(seed>.64&&seed<.71)rows*=.08;
        float fur=furrow*(1.-smoothstep(.19,.72,aa));
        vec2 edge=min(st,1.-st)*vec2(13.,21.);
        float ex=edge.x,ey=edge.y;
        float margin=min(ex,ey)+.15*(clumps-.5)+.24*(noise(g*.21)-.5)+.05*(grain-.5);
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
        float tilled=clamp(step(.846,seed)*(1.-wheat)+step(.643,seed)*(1.-step(.714,seed)),0.,1.);
        crop=mix(crop,earth*vec3(.84,.73,.58)*(.82+.26*grain+.14*fine),.34*tilled);
        crop*=1.+.10*fur*tilled*smoothstep(.18,.6,noise(g*.17));
        float weeds=smoothstep(.52,.80,.55*noise(g*.12)+.3*clumps+.15*grain);
        crop=mix(crop,mix(grass*vec3(.98,.95,.72),hay*.86,noise(g*.31)),.62*weeds*tilled);
        crop=mix(crop,earth*.87,.62*step(.643,seed)*(1.-step(.714,seed)));
        float closeUp=1.-smoothstep(22.,70.,length(vP-cameraPosition));
        float under=noise(g*15.)*.55+noise(g*34.)*.45;
        crop*=1.+closeUp*(.42*(under-.5)*smoothstep(.08,.55,clumps+.2)+.14*fur*rows)*(1.-.6*tilled);
        float stubble=step(.714,seed)*(1.-step(.846,seed));
        crop=mix(crop,hay*vec3(1.08,.98,.72),.34*stubble*(.35+.65*fur));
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
        float bund=1.-smoothstep(.10-width,.215+width,margin);
        float crown=1.-smoothstep(.01,.17,margin);
        vec3 mud=earth*vec3(1.0,.95,.83)*(.84+.24*grain+.10*fine);
        mud=mix(mud,hay*vec3(1.05,.98,.80),.30*smoothstep(.42,.8,grain));
        vec3 bankCol=mix(mud,grass*vec3(.96,1.0,.82),.52*smoothstep(.25,.70,clumps+.25*grain)*(1.-.3*crown));
        bankCol*=.95+.11*crown;
        crop=mix(crop,bankCol,bund);
        float hx=dFdx(groundRise),hy=dFdy(groundRise);
        float steep=length(vec2(hx,hy))/max(.0001,max(length(gx),length(gy)));
        float bench=groundRise/1.3+.16*(noise(g*.06)-.5),stepAA=fwidth(bench);
        float terrace=smoothstep(.030,.085,steep)*(1.-smoothstep(.18,.5,stepAA));
        float riser=abs(fract(bench)-.5)*2.;
        crop=mix(crop,grass*vec3(.66,.72,.52)*(.8+.4*grain),terrace*smoothstep(.70,.80,riser)*.85);
        crop*=1.+.13*terrace*smoothstep(.45,.68,riser)*(1.-smoothstep(.68,.74,riser));
        if(id==113.){
          float wear=.51*noise(g*.057)+.25*noise(g*.205)+.24*clumps+.11;
          crop=mix(grass*1.04,hay*.91,smoothstep(.18,.86,wear))*(.93+.15*grain);
          crop*=mix(vec3(.72,1.,.96),vec3(.98,.95,.94),smoothstep(.26,.74,wear));
          crop=mix(crop,earth*.84,.75*smoothstep(.55,.86,wear));
          town*=.35;
        }
        tex=mix(crop,mix(earth*.88,mix(hay*.80,grass*.92,clumps),.55*smoothstep(.45,.75,.6*noise(g*.09)+.4*clumps)*(1.-path)),max(yard,path));
        tex=mix(tex,mix(earth*.95,slab,.45+.33*clumps),max(town,yard*.72));
        ${vergeShader}
        float bank=textureLod(density,uv,3.1).b*local;
        if(bank>.005){
          vec3 cobble=textureGrad(scans,vec3(g/3.1,10.),gx/3.1,gy/3.1).rgb;
          vec3 masonry=textureGrad(scans,vec3(g/2.2,8.),gx/2.2,gy/2.2).rgb;
          vec3 fringe=mix(mud,cobble,smoothstep(.16,.59,grain+.36*bank));
          fringe=mix(fringe,grass*.90,smoothstep(.43,.69,clumps+.35*grain-.79*bank));
          fringe=mix(fringe,masonry,smoothstep(.24,.41,bank)*smoothstep(.26,.66,town+yard));
          tex=mix(tex,fringe,smoothstep(.015,.29,bank));
        }
        detail=vec3(.5,.5,.9);
        if(closeDetail>0.)detail=textureGrad(relief,vec3(g/2.6,1.),gx/2.6,gy/2.6).rgb;
        #endif
`
