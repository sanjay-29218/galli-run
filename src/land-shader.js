// Strip UVs cover each parcel once. The three spare tint bytes encode crop
// and ripeness, bearing of the rows, and surrounding building density.
import {vergeShader} from './ground-near.js'
import {LAND,BAND,plotTone,vec,num} from './land-tone.js'
export const landShader=`
        vec2 g=vP.xz,gx=dFdx(g),gy=dFdy(g);
        #if LEVEL < 2
        // The same plots and crops as in the fine shader, without its furrows.
        float parcel=floor(vUV.y);
        float code=mod(floor(vTint.r*255.+.5)*(1.+4.*parcel)+157.*parcel,256.),seed=code/255.;
        // Coarser reads far away: a tile of 2.6 m must not show as a pattern.
        float calm=1.+7.*smoothstep(20.,150.,dist);
        vec3 earth=textureGrad(scans,vec3(g/2.6,1.),gx*calm/2.6,gy*calm/2.6).rgb;
        // The scan is a red clay; the valley's lake soil is a dusty grey brown.
        earth=mix(earth,vec3(dot(earth,vec3(.32,.52,.16))),.34)*vec3(.98,.98,1.);
        vec3 turf=textureGrad(scans,vec3(g/2.2,0.),gx*calm/2.2,gy*calm/2.2).rgb;
        #if LEVEL == 0
        float worn=.5,patchy=textureLod(vapour,g*.004,0.).r;
        #else
        float worn=noise(g*.46),patchy=.6*textureLod(vapour,g*.0021,0.).r+.4*textureLod(vapour,g*.011,0.).r;
        #endif
        float leaf=dot(turf,vec3(.86,1.75,.44)),crumb=dot(earth,vec3(.5,1.,.5));
        float bare=max(step(${BAND.mustard},seed)*step(seed,${BAND.stubble}),step(${BAND.wheat},seed));
        if(id==113.){
          tex=mix(${vec(LAND.lawn)},${vec(LAND.lawnDry)},smoothstep(.38,.62,patchy))*(.34+.72*leaf);
          tex=mix(tex,earth*.86,.55*smoothstep(.60,.78,.5*patchy+.5*worn));
        }else{
          tex=${plotTone}*mix(.24+.62*leaf,.26+.70*crumb,bare);
          // Winter crops stand thin: soil shows between the rows, which are not drawn here.
          tex=mix(tex,earth*.80,(1.-bare)*(.34+.22*smoothstep(.40,.62,patchy)));
          tex=mix(tex,vec3(dot(tex,vec3(.32,.52,.16))),.20);
          tex=mix(tex,vec3(dot(tex,vec3(.32,.52,.16)))*${vec(LAND.straw)},${num(LAND.dry)}*smoothstep(.36,.66,patchy));
          tex*=.90+.18*fract(seed*18.);
          // Plots meet in a low bank of mud and grass.
          vec2 edge=min(st,1.-st)*vec2(13.,21.);
          float margin=min(edge.x,edge.y)+.5*(worn-.5),line=.55*(fwidth(vUV.x)*13.+fwidth(vUV.y)*21.);
          tex=mix(tex,mix(earth*.80,${vec(LAND.lawnDry)}*.82,.25+.5*worn),(1.-smoothstep(.12,.7+line,margin))/(1.+line));
        }
        // Between houses standing close: trodden earth (`built` in ground-near.js).
        vec2 at=(g-patchAt)/640.;
        float built=smoothstep(.07,.20,(textureLod(density,at,5.).r-(id==113.?.05:0.))*(1.-smoothstep(.36,.49,max(abs(at.x-.5),abs(at.y-.5)))));
        vec3 dust=mix(earth,vec3(dot(earth,vec3(.32,.52,.16))),.38)*vec3(.94,.92,.88)*(.92+.20*worn);
        tex=mix(tex,dust,built*smoothstep(.12,.42,worn+.3*built));
        detail=vec3(.5,.5,.9);
        if(closeDetail>0.)detail=textureGrad(relief,vec3(g/2.6,1.),gx/2.6,gy/2.6).rgb;
        #else
        // Coarser reads far away: a scan of 2.6 m must not show as a pattern.
        float calm=1.+7.*smoothstep(20.,150.,dist);
        vec2 uv=(g-patchAt)/640.;
        float local=1.-smoothstep(.36,.49,max(abs(uv.x-.5),abs(uv.y-.5)));
        vec2 occupied=textureLod(density,uv,2.).rg*local;
        float town=smoothstep(.23,.87,vTint.b);
        float yard=smoothstep(.01,.31,occupied.r),path=smoothstep(.015,.22,occupied.g);
        float parcel=floor(vUV.y);
        float code=mod(floor(vTint.r*255.+.5)*(1.+4.*parcel)+157.*parcel,256.);
        float seed=code/255.;
        vec3 crop=${plotTone};
        float theta=(vTint.g+(mod(code,5.)==0.?.5:0.))*3.14159265;
        vec2 axis=vec2(cos(theta),sin(theta));
        float spacing=.53+.44*fract(seed*3.757);
        float grain=noise(g*2.8),clumps=noise(g*.46),fine=noise(g*8.7);
        float row=dot(g,axis)/spacing;
        float aa=fwidth(row);
        float bare=step(${BAND.mustard},seed)*(1.-step(${BAND.stubble},seed)*step(seed,${BAND.wheat}));
        float furrow=cos((row+.23*(grain-.5)+.21*(clumps-.5)+bare*(1.5*noise(g*.13)+.5*noise(g*.41)))*6.283185);
        float wheat=step(${BAND.stubble},seed)*step(seed,${BAND.wheat});
        float rows=step(seed,${BAND.stubble})*(.34+.50*grain)*(seed>${BAND.greens}?.45:1.);
        rows*=smoothstep(.11,.50,clumps+.25*grain);
        rows=max(rows,wheat*(.44+.34*grain)*smoothstep(.10,.50,clumps+.22*grain));
        if(seed>${BAND.mustard}&&seed<${BAND.tilled})rows*=.08;
        float fur=furrow*(1.-smoothstep(.19,.72,aa));
        vec2 edge=min(st,1.-st)*vec2(13.,21.);
        float ex=edge.x,ey=edge.y;
        float margin=min(ex,ey)+.15*(clumps-.5)+.24*(noise(g*.21)-.5)+.05*(grain-.5);
        float width=min(1.9,.06+.52*max(fwidth(ex),fwidth(ey)));
        vec3 earth=textureGrad(scans,vec3(g/2.6,1.),gx*calm/2.6,gy*calm/2.6).rgb;
        // The scan is a red clay; the valley's lake soil is a dusty grey brown.
        earth=mix(earth,vec3(dot(earth,vec3(.32,.52,.16))),.34)*vec3(.98,.98,1.);
        vec3 grass=textureGrad(scans,vec3(g/2.2,0.),gx*calm/2.2,gy*calm/2.2).rgb;
        grass=mix(grass,vec3(dot(grass,vec3(.32,.52,.16)))*vec3(1.07,1.03,.72),.42);
        // Broken paving only where there are houses: open fields skip the read.
        float homes=textureLod(density,uv,5.).r*local;
        vec3 slab=vec3(.5);
        if(town+yard>0.||homes>.07)slab=textureGrad(scans,vec3(g/3.4,3.),gx*calm/3.4,gy*calm/3.4).rgb*vec3(.94,.92,.88);
        vec3 hay=textureGrad(scans,vec3(g/1.41,18.),gx*calm/1.41,gy*calm/1.41).rgb;
        float leaf=dot(mix(grass,hay*.81,.45),vec3(.86,1.75,.44));
        float crumb=dot(earth,vec3(.5,1.,.5));
        float crumbly=clamp(step(${BAND.tilled},seed)-wheat,0.,1.);
        crop*=mix(.09+.91*leaf,.28+.72*crumb,crumbly);
        // Damp and dry ground change over whole fields, not at plot edges.
        float patchy=textureLod(vapour,g*.004,0.).r;
        crop=mix(crop,vec3(dot(crop,vec3(.32,.52,.16)))*${vec(LAND.straw)},${num(LAND.dry)}*smoothstep(.36,.66,patchy));
        crop*=.78+.22*clumps+.19*grain+.26*(fract(seed*18.)-.5);
        crop=mix(crop,earth*vec3(.84,.77,.69),(.58-.52*fur)*rows);
        crop*=1.+.19*fur*rows*(.62+.38*clumps);
        float tilled=clamp(step(${BAND.wheat},seed)+step(${BAND.mustard},seed)*(1.-step(${BAND.tilled},seed)),0.,1.);
        crop=mix(crop,earth*vec3(.80,.73,.65)*(.82+.26*grain+.14*fine),.34*tilled);
        crop*=1.+.10*fur*tilled*smoothstep(.18,.6,noise(g*.17));
        float weeds=smoothstep(.52,.80,.55*noise(g*.12)+.3*clumps+.15*grain);
        crop=mix(crop,mix(grass*vec3(.98,.95,.72),hay*.86,noise(g*.31)),.62*weeds*tilled);
        crop=mix(crop,earth*.87,.62*step(${BAND.mustard},seed)*(1.-step(${BAND.tilled},seed)));
        float closeUp=1.-smoothstep(22.,70.,length(vP-cameraPosition));
        float under=noise(g*15.)*.55+noise(g*34.)*.45;
        crop*=1.+closeUp*(.42*(under-.5)*smoothstep(.08,.55,clumps+.2)+.14*fur*rows)*(1.-.6*tilled);
        float stubble=step(${BAND.tilled},seed)*(1.-step(${BAND.stubble},seed));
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
        // Its foot crumbles into the field in clods, so no line shows where the ridge stands.
        float foot=margin+closeUp*(.34*(under-.5)+.20*(grain-.5)-.12);
        float bund=1.-smoothstep(.10-width,.215+width,foot);
        float crown=1.-smoothstep(.01,.17,margin);
        vec3 mud=earth*vec3(.94,.90,.83)*(.84+.24*grain+.10*fine);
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
          float wear=.30*noise(g*.057)+.14*noise(g*.205)+.18*clumps+.38*patchy;
          crop=mix(${vec(LAND.lawn)}*(.30+.86*leaf),${vec(LAND.lawnDry)}*(.38+.78*dot(hay,vec3(.5,.9,.4))),smoothstep(.36,.64,wear));
          crop*=.90+.20*grain+.10*(noise(g*.021)-.5);
          crop=mix(crop,earth*.86,.72*smoothstep(.60,.80,.55*wear+.45*noise(g*.09)));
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
        if(closeDetail>0.){
          // Clods on open soil, and the rows as ridges the sun can catch.
          float open=(1.-.6*max(town,yard))*(1.-water)*(id==113.?.35:1.);
          detail=textureGrad(relief,vec3(g/1.27,1.),gx/1.27,gy/1.27).rgb;
          float lump=dot(textureGrad(scans,vec3(g/.93+.37,1.),gx/.93,gy/.93).rgb,vec3(.5,1.,.5));
          tex*=1.+closeDetail*open*clamp(1.9*(lump-.957)-.03,-.36,.24);
          float ridge=(1.-smoothstep(.19,.72,aa))*(1.-bund)*open*(id==113.?0.:1.)*max(rows,.8*tilled);
          float lean=.17*ridge*sin((row+.23*(grain-.5)+.21*(clumps-.5)+bare*(1.5*noise(g*.13)+.5*noise(g*.41)))*6.283185);
          detail.xy=.5+(detail.xy-.5)*(1.2+.75*open)+lean*vec2(axis.x,-axis.y);
        }
        #endif
`

// Lawns, river meadows and the airfield (ids 45, 62, 63). Dry season: damp hollows
// stay green, rises go to straw, and feet and wheels wear it to the soil. All
// change at scales the 2.5 m scan cannot show, and the scan itself fades to its
// mean before its repeat can be seen from the air.
export const lawnShader=`
      if((id==45.||id==62.||id==63.)&&face.y>.45){
        vec2 g=vP.xz,gx=px.xz,gy=py.xz;
        float calm=1.+7.*smoothstep(20.,150.,dist);
        vec3 blades=textureGrad(scans,vec3(g/2.35,layer),gx*calm/2.35,gy*calm/2.35).rgb;
        float lit=dot(blades,vec3(.86,1.75,.44));
        // A bank marks its bare foot with half the blue in its tint (src/streets-water.js).
        float foot=id==45.&&abs(vTint.r-.8118)+abs(vTint.g-.8157)<.004?clamp(2.-2.63*vTint.b,0.,1.):0.;
        #if LEVEL == 0
        // One read of the slow noise, and plain soil where the grass is worn.
        float dryness=textureLod(vapour,g*.006,0.).r;
        vec3 sward=mix(${vec(LAND.lawn)},${vec(LAND.lawnDry)},smoothstep(.36,.60,dryness))*(.34+.78*lit);
        sward=mix(sward,vec3(.49,.43,.35),max(foot,.60*smoothstep(.62,.80,dryness)));
        tex=id==62.?mix(tex*.9,sward,.35):sward;
        #else
        vec3 soil=textureGrad(scans,vec3(g/2.9,1.),gx*calm/2.9,gy*calm/2.9).rgb;
        float broad=textureLod(vapour,g*.0021,0.).r,mid=textureLod(vapour,g*.011,0.).r;
        float small=noise(g*.32),tuft=noise(g*2.1);
        float dryness=.36*broad+.30*mid+.20*small+.14*tuft;
        vec3 sward=mix(${vec(LAND.lawn)}*(.30+.86*lit),${vec(LAND.lawnDry)}*(.42+.70*lit),smoothstep(.33,.57,dryness));
        #if LEVEL == 2
        if(closeDetail>0.){
          vec3 straw=textureGrad(scans,vec3(g/2.6,18.),gx/2.6,gy/2.6).rgb;
          sward=mix(sward,mix(blades,straw,.65)*vec3(1.0,.95,.80),.30*closeDetail);
        }
        #endif
        vec2 path=(g-patchAt)/640.;
        float worn=textureLod(density,path,1.2).g*(1.-smoothstep(.38,.49,max(abs(path.x-.5),abs(path.y-.5))));
        sward=mix(sward,soil*.88,.72*smoothstep(.54,.80,.42*dryness+.38*mid+.20*tuft+.45*worn));
        if(foot>0.)sward=mix(sward,soil*vec3(1.03,1.,.95),smoothstep(.34,.62,foot+.55*(small-.5)+.42*(tuft-.5)));
        tex=id==62.?mix(tex*.9,sward,.35):sward*(.90+.20*small);
        #endif
        if(foot>0.)tex.b*=.76/vTint.b;
      }
`
