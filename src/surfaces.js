import {riverMask} from './streets-water.js'
/*city*/import {meadow} from './pokhara/green.js'
/*end*/import {landShader,lawnShader} from './land-shader.js'
import {cropShader,pathDust} from './ground-near.js'
import {CanvasTexture,LinearMipmapLinearFilter,Vector2} from 'three'
import {TILE} from './valley.js'
import {terrainVertex,partLayers} from './terrain.js'
import {shadows,lighting} from './sunlight.js'
import {floodShader} from './floodlights.js'
export {streetLights} from './night.js'
import {cloudDeck} from './sky.js'
import {footpaths} from './plots.js'
import {soils,bareness,unpaved,yards,patches,soaked} from './plots-shader.js'
import {streetShader,brickFloor} from './streets-shader.js'
import {facadeShader,flankShader} from './houses-shader.js'
/*city*/import {rockShader,rockTint,rockLight,rockNoise} from './pokhara/torrent.js' // rock, white water, caves
/*end*/
// Multiscale occupancy field around the player. The red channel shades the bases of
// walls and the green channel follows the eroded centre of the street. Mips give a soft
// metre-scale falloff without running a screen-space blur every frame.
const SPAN=640
export function occlusion(data,index,small){
  const c=document.createElement('canvas'),n=small?512:1024
  c.width=c.height=n
  const ctx=c.getContext('2d',{alpha:false}),tex=new CanvasTexture(c),at=new Vector2(1e9,1e9)
  tex.flipY=false;tex.minFilter=LinearMipmapLinearFilter
  ctx.lineCap=ctx.lineJoin='round'
  // The canvas is redrawn when the player nears the edge of the patch, a few blocks per
  // picture. The texture and its place change together once the whole patch is drawn.
  // One fill per block: closing thousands of houses in a single path took over 100 ms.
  const next=new Vector2()
  let work=null
  function* draw(radius=null,center=null){
    ctx.setTransform(n/SPAN,0,0,n/SPAN,-next.x*n/SPAN,-next.y*n/SPAN)
    ctx.fillStyle='#000';ctx.fillRect(next.x,next.y,SPAN,SPAN)
    const i0=radius==null?Math.floor(next.x/TILE)-1:Math.floor(center[0]/TILE)-radius
    const j0=radius==null?Math.floor(next.y/TILE)-1:Math.floor(center[1]/TILE)-radius
    const i1=radius==null?i0+Math.ceil(SPAN/TILE)+2:i0+radius*2
    const j1=radius==null?j0+Math.ceil(SPAN/TILE)+2:j0+radius*2
    // plots: a trace of green keeps the paving on squares, which have no lane (src/plots-shader.js).
    ctx.fillStyle='#050'
    for(const p of index.places)if(p.radius<140&&Math.abs(p.at[0]-next.x-SPAN/2)<SPAN&&Math.abs(p.at[1]-next.y-SPAN/2)<SPAN){ctx.beginPath();ctx.arc(p.at[0],p.at[1],p.radius,0,7);ctx.fill()}
    if(!small&&radius==null)for(let i=i0;i<=i1;i++){for(let j=j0;j<=j1;j++)footpaths(ctx,data,index,i,j);yield} // plots
    ctx.strokeStyle='#0f0'
    for(let i=i0;i<=i1;i++){
      const widths=new Map()
      for(let j=j0;j<=j1;j++)for(const l of index.lanesIn(i,j)){
        if(!widths.has(l.w))widths.set(l.w,new Path2D())
        const path=widths.get(l.w);path.moveTo(...l.a);path.lineTo(...l.b)
      }
      for(const [w,path] of widths){ctx.lineWidth=w*.7;ctx.stroke(path)}
      yield
    }
    ctx.fillStyle='#f00'
    const {start,xy}=data
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      ctx.beginPath()
      for(const [a,b] of data.ranges(i,j))for(let q=a;q<b;q++){
        if(data.hidden(q))continue
        for(let v=start[q]*2,first=v;v<start[q+1]*2;v+=2)v===first?ctx.moveTo(xy[v]*.1,xy[v+1]*.1):ctx.lineTo(xy[v]*.1,xy[v+1]*.1)
        ctx.closePath()
      }
      ctx.fill('nonzero')
      yield
    }
    if(radius==null&&(globalThis.galliLevel??2)===2)yield* riverMask(ctx,data,next.x,next.y,SPAN)
  }
  // `whole`: a picture is taken at once, nothing may be missing. `ms`: time to spend.
  function update(p,whole=false,ms=.8){
    const off=Math.max(Math.abs(p[0]-at.x-SPAN/2),Math.abs(p[1]-at.y-SPAN/2))
    if(!work){
      if(off<130)return
      next.set(Math.round(p[0])-SPAN/2,Math.round(p[1])-SPAN/2)
      work=draw()
    }
    // After a jump the old patch is no use: draw the middle of the new one at once.
    if(off>SPAN/2-40){
      next.set(Math.round(p[0])-SPAN/2,Math.round(p[1])-SPAN/2)
      if(!whole){
        for(const inner=draw(2,p);!inner.next().done;);
        at.copy(next);tex.needsUpdate=true;work=draw()
        return
      }
      work=draw()
      while(!work.next().done){}
    }else{
      const begin=performance.now()
      while(!work.next().done)if(performance.now()-begin>ms)return
    }
    work=null
    at.copy(next);tex.needsUpdate=true
  }
  async function warm(p){
    const yieldStep=()=>globalThis.scheduler?.yield?.()??new Promise(r=>setTimeout(r,0))
    next.set(Math.round(p[0])-SPAN/2,Math.round(p[1])-SPAN/2)
    // Paint the inner ±128 m square around the start first (~4 ms); hydrate fills the full 640 m patch.
    const inner=draw(2,p)
    let begin=performance.now()
    while(!inner.next().done){
      if(performance.now()-begin>5){await yieldStep();begin=performance.now()}
    }
    at.copy(next);tex.needsUpdate=true
  }
  async function finishWarm(p,pace){
    if(work)return
    const saved=next.clone()
    next.set(Math.round(p[0])-SPAN/2,Math.round(p[1])-SPAN/2)
    const full=draw()
    while(!full.next().done){
      if(work){next.copy(saved);return}
      await pace()
    }
    if(!work){at.copy(next);tex.needsUpdate=true}
  }
  // Draw the patch again where it is, for a level that shows more in it.
  const renew=()=>{if(!work&&at.x<1e8){next.copy(at);work=draw()}}
  return {tex,at,span:SPAN,update,warm,finishWarm,renew}
}

export const vertex=`
// The same dot to the last bit as in the depth drawn first (depth-first.js).
invariant gl_Position;
#ifdef STREET
// This variant already uses all 16 samplers. Static batches supply the
// matching per-vertex height instead of requiring a 17th texture unit.
attribute float siteRise;
varying float groundRise;
${partLayers}
vec3 drape(vec3 p){groundRise=siteRise;p.y+=groundRise;return p;}
#else
${terrainVertex}
#endif
attribute vec3 shade;
attribute float tile;
attribute float bend;
varying vec3 vN;
varying vec3 vTint;
varying vec3 vRelative;
varying vec2 vUV;
varying float vTile;
void main(){
  vec3 vP=position;
  vUV=uv;vTint=shade;vTile=tile;vN=vec3(0.);
  if(bend>.5){
    vec2 e=vec2(floor((bend-1.)/4096.),mod(bend-1.,4096.))/4094.*2.-1.;
    vN=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y);
    if(vN.y<0.)vN.xz=(1.-abs(vN.zx))*vec2(vN.x<0.?-1.:1.,vN.z<0.?-1.:1.);
    vN=normalize(vN);
  }
  float ahead=nearer(vP.y);
  vP=drape(vP);
  // Keep derivatives accurate on close surfaces 12 km east of the origin.
  vRelative=vP-cameraPosition;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
  gl_Position.z-=ahead*gl_Position.w;
}`
export const fragment=`
  uniform sampler2D living;
  uniform sampler2D shops;
  uniform sampler2D lanes;
  uniform sampler2D heritage;
  uniform sampler2D materials;
  uniform sampler2D density;
  uniform sampler2D streetAtlas;
  uniform highp sampler2DArray relief;
  uniform float time;
  uniform vec2 patchAt;
  uniform vec3 fogColor;
  uniform float night;
  uniform float wet;
  uniform sampler2D emitters;
  uniform float bodyLength[6];
  uniform float sight;
  uniform vec2 hero;
  varying vec3 vTint;
  varying vec3 vN;
  varying vec3 vRelative;
  vec3 vP;
  varying vec2 vUV;
  varying float vTile;
  ${shadows}
  // land: the last tiles turn into the map of the city (far-map.js), which lies in scans.
  #define PLAN
  #if LEVEL == 0
  #define FLATREAD
  #endif
  ${lighting}
  ${floodShader}
  ${cloudDeck}
  float materialDetail;
  // Textures one third of a level sharper than the dots ask for; the edges are smoothed 4x anyway.
  #if LEVEL == 2
  #define FINER .78
  #else
  #define FINER 1.
  #endif
  #if LEVEL == 0
  float hash(vec2 p){return .5;}
  float noise(vec2 p){return .5;}
  #else
  // The existing 256² valley texture carries independent, uniformly
  // distributed bytes in alpha. Its repeating bilinear filter interpolates
  // four corners for one read without using a seventeenth texture unit.
  float hash(vec2 p){return textureLod(vapour,(floor(p)+.5)/256.,0.).a;}
  float noise(vec2 p){return textureLod(vapour,(p+.5)/256.,0.).a;}
  #endif
/*city*/  ${globalThis.POKHARA?rockNoise:''}
/*end*/  vec3 sampleSheet(sampler2D sheet,float cell,float cols,vec2 st,vec2 ux,vec2 uy){
    vec2 index=vec2(mod(cell,cols),floor(cell/cols));
    // Inset at distance so neighbouring cells never leak into small windows.
    float border=min(.095,.005+.38*max(length(ux),length(uy)));
    return textureGrad(sheet,(index+mix(vec2(border),vec2(1.-border),st))/cols,ux/cols,uy/cols).rgb;
  }
  // Both maps share their derivatives. The 32 px gutter contains a wrapped
  // copy of the opposite edge. Limit the footprint before it can see a
  // different material on the smaller mip levels.
  vec3 detailTile(float tile,vec2 uv,vec2 dx,vec2 dy,out vec3 bump){
    vec2 cell=vec2(mod(tile,4.),floor(tile/4.)*2.);
    vec2 st=.25*cell+(fract(uv)+.03125)/4.25;
    float k=min(1.,.028/max(.0001,max(length(dx),length(dy))))/4.25;
    bump=vec3(.5,.5,.86);
    if(materialDetail>0.)bump=textureGrad(materials,st+vec2(0.,.25),dx*k,dy*k).rgb;
    vec3 colour=textureGrad(materials,st,dx*k,dy*k).rgb;
    if(tile==1.)colour=mix(colour,vec3(dot(colour,vec3(.3,.56,.14))),.23)*vec3(.975,.95,.988);
    return colour;
  }
  vec3 reliefNormal(vec3 n,vec3 px,vec3 py,vec2 tx,vec2 ty,vec2 slope){
    vec3 s1=cross(py,n),s2=cross(n,px);
    vec3 T=s1*tx.x+s2*ty.x,B=s1*tx.y+s2*ty.y;
    float size=max(dot(T,T),dot(B,B));
    if(size<1e-20)return n;
    return normalize(n*max(.35,sqrt(max(0.,1.-dot(slope,slope))))+(T*slope.x-B*slope.y)*inversesqrt(size));
  }
  ${brickFloor}
  ${soils}
  // The central stone path, transverse bands and brick aprons in Patan
  // have their own geometry. Keep the flagstones aligned to the palace.
  vec3 paving(vec2 g,bool stone,bool hd,out vec3 bump){
    bool patan=g.y>3500.&&g.y<3740.&&g.x>1480.&&g.x<1690.;
    vec2 p=patan?mat2(.97014,-.24254,.24254,.97014)*g:g;
    bool edgeBrick=!stone&&!patan;
    bool east=edgeBrick&&g.x>11000.;
    float drain=100.,along=g.x;
    if(east){
      // Centre lines point toward each temple entrance. Paired stone
      // channels carry the monsoon runoff along the processional way.
      vec2 d=g-vec2(12463.05,3603.64);
      float across=d.y-.025*d.x;
      if(g.x<12000.){
        bool palace=g.y<3800.;
        d=g-(palace?vec2(11772.79,3757.62):vec2(11872.83,3830.82));
        across=palace?d.y-.094*d.x:.94*d.x+.34*d.y;
        along=palace?d.x:.94*d.y-.34*d.x;
      }
      drain=abs(abs(across)-3.15);
      stone=drain<.46;
    }
    vec2 uv=p/(stone?3.14:2.34);
    vec2 local=vRelative.xz/(stone?3.14:2.34);
    if(patan)local=mat2(.97014,-.24254,.24254,.97014)*local;
    vec2 dx=dFdx(local)*FINER,dy=dFdy(local)*FINER;
    // Slide whole courses only, with the discontinuity inside a dirt joint.
    if(stone)uv.x+=hash(vec2(floor(uv.y),46.));
    vec3 base;
    float course=stone?4.:0.;
    if(hd)base=detailTile(course,uv,dx,dy,bump);
    else{
      base=sampleSheet(materials,stone?2.:course,2.,fract(uv),dx,dy);
      bump=vec3(.5,.5,.83);
    }
    #if LEVEL < 2
    if(drain<.15)base=vec3(.197,.172,.146);
    if(edgeBrick)base=mix(vec3(dot(base,vec3(.3,.56,.14))),base,.70)*vec3(.66,.54,.49);
    else if(!stone)base*=vec3(.80,.75,.78);
    return base;
    #else
    if(patan)bump.xy=.5+mat2(.97014,.24254,-.24254,.97014)*(bump.xy-.5);
    float patina=noise(g*.103),dirt=.5;
    float wear=1.-smoothstep(16.,36.,length(vRelative));
    if(wear>0.)dirt=mix(.5,noise(g*.58)*.52+noise(g*3.6)*.31+noise(g*18.)*.17,wear);
    // Traffic polishes the middle. Away from the route dust packs into
    // the rougher joints and wet silt remains down by the shop steps.
    vec2 area=(g-patchAt)/640.;
    float nearPatch=1.-smoothstep(.37,.48,max(abs(area.x-.5),abs(area.y-.5)));
    float traffic=0.;
    if(nearPatch>0.&&wear>0.)traffic=textureLod(density,area,1.1).g*nearPatch*wear;
    bump.b=clamp(bump.b-.13*traffic+.09*(dirt-.5),.2,1.);
    base*=.71+.31*patina+.20*dirt+.047*traffic;
    if(!stone&&edgeBrick){
      float wall=nearPatch*smoothstep(.10,.42,textureLod(density,area,.6).r);
      base=brickFloor(g,dFdx(vRelative.xz),dFdy(vRelative.xz),mix(vec3(dot(base,vec3(.3,.56,.14))),base,.74)*vec3(.80,.64,.58),dirt,traffic,wall,bump);
    }else if(!stone)base*=vec3(.91,.874,.86);
    else base=mix(base,vec3(dot(base,vec3(.24,.62,.14))),.23);
    base=mix(base,base*vec3(.68,.62,.54),smoothstep(.57,.79,dirt+.045*(1.-traffic)));
    if(drain<.15){
      float lid=step(.013,mod(along,.69))*max(step(.03,mod(along,.085)),step(.08,drain));
      base=vec3(.069,.06,.052)+lid*vec3(.19,.167,.137)*(.62+.83*dirt);
      bump.b=.45;
    }
    // A little sindur clings to the joints immediately before the image.
    vec2 offering=g.y>3000.?vec2(1584.15,3589.33):g.x>0.?vec2(318.,-155.04):vec2(-261.7,200.06);
    vec2 spot=g-offering;
    float rim=length(spot*vec2(.83,1.18));
    if(rim<.40&&wear>0.){
      float edge=1.-smoothstep(.12,.40,rim);
      float powder=smoothstep(.44,.75,dirt+.26*noise(spot*45.)+.13*(.5-base.g));
      base=mix(base,vec3(.51,.142,.093),powder*edge*.28);
      float fleck=noise(spot*vec2(121.,185.));
      base=mix(base,vec3(.96,.84,.59),edge*smoothstep(.90,.97,fleck));
      base=mix(base,vec3(.92,.47,.10),edge*smoothstep(.86,.95,noise(spot*36.)));
    }
    return base;
    #endif
  }
  // Colour of the sky in a direction, for glass and metal. Water has a shader of its own (water-shader.js).
  vec3 reflectedSky(vec3 d){
    float up=clamp(d.y,0.,1.);
    // The reflection uses the moving lower cloud layer, softened by the surface.
    float mass=textureLod(vapour,cloudUV(d,up,time),1.6).r+cloud*.34;
    float cover=smoothstep(.50,.72,mass)*smoothstep(.02,.22,up);
    vec3 horizon=horizonTint(fogColor,d);
    return mix(mix(horizon,skyTop,1.-exp(-up*4.75)),horizon,cover*.72);
  }
  // Project the small sources onto the water film. Sampling along the
  // reflected ray smears the highlights towards the viewer, not sideways.
  vec3 wetLights(vec2 ray,float slope,float grain){
    vec2 st=(vP.xz-fieldAt)/256.+.5;
    vec3 light=vec3(0.);
    float lod=clamp(log2(max(1.,slope*1.5)),.35,3.7);
    for(int i=0;i<8;i++){
      float h=.8+float(i)*(.7+.09*float(i))+.65*(grain-.5);
      vec2 uv=st+ray*min(60.,slope*h)/256.;
      light+=textureLod(emitters,uv,lod).rgb*(1.-smoothstep(.44,.5,max(abs(uv.x-.5),abs(uv.y-.5))));
    }
    light*=.36+.30*lod;
    for(int i=0;i<6;i++){
      if(i>=beamCount)break;
      vec3 d=beamPos[i].xyz-vP;d.y+=groundRise;
      vec2 axis=beamAxis[i].xz;
      bool rear=dot(axis,ray)>0.;
      // Automatic cones have a vehicle body and a pair of red tail lamps.
      if(rear&&bodyLength[i]==0.)continue;
      if(rear)d.xz-=axis*bodyLength[i];
      float along=dot(d.xz,ray),side=dot(d.xz,vec2(-ray.y,ray.x));
      float beam=rear?smoothstep(.4,.95,dot(axis,ray)):smoothstep(beamAxis[i].w,1.,dot(-d,beamAxis[i].xyz)*inversesqrt(max(.01,dot(d,d))));
      float delta=(along-slope*d.y)/(.65+.65*slope);
      float x=abs(side)-.55*step(2.9,bodyLength[i])*abs(dot(ray,axis));
      vec3 tint=rear?vec3(.46,.012,.004):vec3(1.,.80,.52);
      light+=tint*beamPos[i].w*beam*smoothstep(0.,.8,along)/(1.+26.*x*x+delta*delta);
    }
    return light;
  }
  vec3 rainFilm(vec3 base,float id,vec3 eye,float dist,vec2 area,float weathering,float rough,vec3 n){
    vec2 g=vP.xz;
    float grain=clamp(noise(g*21.)+.42*(.72-rough),0.,1.);
    float level=.32*weathering+.39*noise(g*1.1)+.19*noise(g*3.5)+.10*grain;
    if(id>=90.&&id<=96.){
      float width=floor(vTint.r*255.+.5)*.1;
      float lane=width/max(1.,mod(floor(vTint.g*255.+.5),10.));
      float track=abs(mod(vUV.x+width*.5,lane)-lane*.5);
      float kerb=width*.5-abs(vUV.x);
      level+=.25*(1.-smoothstep(.03,.61,abs(kerb-.28)))+.17*(1.-smoothstep(.02,.41,abs(track-.76)));
    }
    float pool=smoothstep(.593,.717,level-.25*(1.-damp)+.1*(.67-rough));
    float coat=sqrt(damp);
    float grazing=1.-clamp(eye.y,0.,1.);
    float fresnel=.022+.978*pow(grazing,5.);
    vec2 ray=-eye.xz/max(.001,length(eye.xz));
    ray+=n.xz*.13*(1.-pool);
    float slope=length(eye.xz)/max(.05,eye.y);
    // Building footprints along this bearing remove sky from the reflection.
    vec2 stepUV=ray*min(40.,10.*slope)/640.;
    float block=.56*textureLod(density,area+.22*stepUV,.55).r+
                .51*textureLod(density,area+.53*stepUV,.85).r+
                .42*textureLod(density,area+stepUV,1.1).r;
    vec3 sky=min(mix(skyTop,fogColor,.50)*(fresnel+.11*pool),vec3(.089,.121,.158))*(1.-.76*min(1.,block));
    float gloss=(.18+.28*grain+.49*pool)*(1.-smoothstep(40.,90.,dist));
    float luminance=dot(base,vec3(.21,.72,.07));
    vec3 stone=max(vec3(0.),mix(vec3(luminance),base,1.+.19*coat));
    vec3 col=stone*(1.-coat*(.45+.20*evening.x+.22*pool))+sky*mix(gloss,.10+.62*pool*(1.-smoothstep(40.,90.,dist)),evening.x)*coat;
    if(evening.x>.001&&dist<55.){
      vec3 light=wetLights(ray,slope,grain);
      float spec=.30+.12*grain+.62*pool;
      col+=light*coat*(.18+.82*grazing)*spec*(.85+grain*.3)*evening.x*(1.-smoothstep(37.,55.,dist));
    }
    if(pool>.001&&wet>.01&&dist<7.){
      vec2 cell=g*5.;
      float phase=fract(time*1.6+hash(floor(cell)))*4.;
      vec2 offset=vec2(hash(floor(cell)+1.),hash(floor(cell)-1.))-.5;
      float ring=abs(length(fract(cell)-.5-.5*offset)-(.075+.125*phase));
      col+=wet*pool*bounce*.072*(1.-smoothstep(.003,.024,ring))*max(0.,1.-phase)*(1.-smoothstep(3.,7.,dist));
    }
    return col;
  }
  // Facade atlas operations still take place before the material decode.
  vec3 skyward(vec3 d){return sRGBTransferOETF(vec4(reflectedSky(d),1.)).rgb;}
  void main(){
    float id=floor(vTile+.5),night=evening.x;
    vP=cameraPosition+vRelative;
    float dist=length(vRelative);
    vec3 face=faceNormal(vRelative);
    vec3 n=face;
    if(dot(vN,vN)>.1){n=normalize(vN);if(dot(n,face)<0.)n=-n;}
    vec2 st=fract(vUV),ux=dFdx(vUV)*FINER,uy=dFdy(vUV)*FINER;
    // At the far edge aerial() returns only the valley. Skip lighting,
    // facade and surface reads once the blend has reached exactly one.
    // It works that valley out for every dot, near or far: with a second copy here the
    // program outgrew the registers of an Intel chip and ran half as fast.
    vec3 shown=vec3(0.);
    #ifndef CROPS
/*city*/${globalThis.POKHARA?`    // Far away a house keeps its paint and a lit and a shaded side (src/pokhara/green.js).
    if(vP.y-groundRise>.5){
      float cap=smoothstep(.45,.85,abs(face.y));
      seen=vec4(1.,0.,0.,0.);
      ownTone=mix(vec3(.31,.285,.25)*vTint,mix(vec3(.20,.198,.188),.36*vTint,.45),cap)*(.62+.55*max(0.,dot(face,solarDir)));
    }else seen=vec4(0.,id==44.||id==45.||id==46.||id==62.||id==63.||id==65.||id==113.?0.:.7,0.,id==62.?1.:0.);
`:''}/*end*/    #endif
    #ifdef CROPS
    {
    #else
    if(dist<(LEVEL==0?.86:.94)*sight){
    #endif
    float above=vP.y-groundRise;
    bool ground=above<.115 && face.y>.8 || (id==45.||id==46.)&&above<.6&&face.y>.45; // land: earth banks too
    float shine=0.,rough=1.;
    bool shop=(id>=9.&&id<24.);
    bool wall=id<9.||(id>=24.&&id<=26.);
    if(shop&&!gl_FrontFacing)st.x=1.-st.x;
    if(id>=33.&&id<40.){
      vec2 reverse=mod(floor(vUV),2.);
      st=mix(st,1.-st,reverse);
    }
    vec3 px=dFdx(vRelative),py=dFdy(vRelative);
    #if LEVEL == 0
    bool hd=false;
    float closeDetail=0.;
    #else
    bool hd=textureSize(materials,0).x>2048;
    float closeDetail=1.-smoothstep(LEVEL==2?14.:6.,LEVEL==2?42.:18.,dist);
    #endif
    materialDetail=closeDetail;
    bool hdWall=hd&&(id==30.||id==34.||id>=36.&&id<=39.||id>=47.&&id<=51.||id==58.||id==59.);
/*city*/${globalThis.POKHARA?`    // The ghat floor uses the same concrete scan down to the water,
    // without HD wall streaks or a change to terrain shading below 11.5 cm.
    if(id==48.&&vTile>48.125){hdWall=false;ground=false;}
`:''}/*end*/    vec3 tex=vec3(1.);
    if(id<9.)tex=sampleSheet(living,id,3.,st,ux,uy);
    else if(id<18.)tex=sampleSheet(shops,id-9.,3.,st,ux,uy);
    else if(id<27.)tex=sampleSheet(lanes,id-18.,3.,st,ux,uy);
    else if(id<36.&&!hdWall)tex=sampleSheet(heritage,id-27.,3.,st,ux,uy);
    else if(id==38.&&!hd)tex=textureGrad(scans,vec3(vUV,2.),ux,uy).rgb;
    else if(id<40.&&!hdWall&&!(id==36.&&ground))tex=sampleSheet(materials,id-36.,2.,st,ux,uy);
    else if(id==41.)tex=vec3(.79+.19*smoothstep(-.72,.78,cos(vUV.x*85.)));
    else if(LEVEL<2&&id==42.)tex=vec3(.873);
    else if(LEVEL<2&&(id==40.||id==43.))tex=vec3(id==40.?.96:.895);
    else if(id==42.){
      // Painted plaster and stone: broad stains, vertical rain streaks, fine grain.
      float across=vP.x*.8+vP.z*.6;
      tex=vec3(.70+.17*noise(vec2(across,vP.y)*.9)+.12*noise(vec2(across*6.,vP.y*.7))+.07*noise(vec2(across,vP.y)*23.));
    }
    else if(id==40.)tex=vec3(.90+.12*noise(vec2(vP.x+vP.z,vP.y)*5.));
    else if(id==43.)tex=vec3(.75+.2*noise(vP.xz*.6)+.09*noise(vP.xz*7.));
    if(!hdWall&&!(ground&&id==54.)&&(id>=45.&&id<64.||id==65.||id==113.)){
      float layer=id-45.;
      vec3 detail;
      if(id==65.||id==113.){
        ${landShader}
        ${yards}
      }else{
        // land: lawns take their own colour below.
        bool sward=(id==45.||id==63.)&&face.y>.45;
        if(!sward)tex=textureGrad(scans,vec3(vUV,layer),ux,uy).rgb;
        // Skip the relief map once its normal contribution has faded.
        detail=vec3(.5,.5,1.);
        if(closeDetail>0.)detail=textureGrad(relief,vec3(vUV,layer),ux,uy).rgb;
        // Break up the repeat on lawns and fields.
        if(LEVEL==2&&closeDetail>0.&&!sward&&(id==45.||id==62.||id==63.)){
          vec3 again=textureGrad(scans,vec3(vUV.yx*.37+.31,layer),uy*.37,ux*.37).rgb;
          tex=mix(tex,again,.45*closeDetail)*(1.+.36*closeDetail*(noise(vP.xz*.21)-.5));
        }
      }
      ${lawnShader}
/*city*/${globalThis.POKHARA?meadow:''}/*end*/      // Bumps from the scan, on whatever axes the texture runs along.
      vec2 tx=id==65.||id==113.?dFdx(vP.xz):ux,ty=id==65.||id==113.?dFdy(vP.xz):uy;
      n=reliefNormal(n,px,py,tx,ty,(detail.xy-.5)*(id==45.||id==63.?3.2:2.)*closeDetail); // land: turf stands higher
      rough=detail.z;
      if(id==56.)shine=1.;
      else if(id==52.)shine=.22;
    }
/*city*/    ${globalThis.POKHARA?rockShader:''}
/*end*/    if(id==64.){
      // Window wall: dark glass in slim frames, one pane per texture repeat.
      vec2 e=min(st,1.-st),aa=max(vec2(.035),vec2(fwidth(vUV.x),fwidth(vUV.y)));
      float bar=1.-min(smoothstep(.0,aa.x,e.x-.02),smoothstep(.0,aa.y,e.y-.02));
      tex=mix(vec3(.10,.13,.15)*(.7+.6*hash(floor(vUV))),vec3(.62),bar);
      shine=bar>.5?0.:1.5;
    }
    if(LEVEL==2&&(id==40.||id==42.)){
      // Fresh limewash is clean and warm; only faint streaks survive repainting.
      float across=vP.x*.8+vP.z*.6;
      vec3 lime=vec3(.93,.91,.87)*(.94+.05*noise(vec2(across*2.2,vP.y*.35))+.03*noise(vec2(across,vP.y)*11.));
      tex=mix(tex,lime,smoothstep(.90,.95,min(vTint.r,min(vTint.g,vTint.b))));
    }
    vec3 col=(id==65.||id==113.)?tex:tex*vTint;
    // A discard anywhere in the program prevents opaque hidden-surface
    // removal on tile GPUs, even on a street with no plants.
    #ifdef CROPS
    if(id>=110.&&id<=112.){
      ${cropShader}
    }
    #endif
    ${streetShader}
    ${pathDust}
    ${patches}
    ${facadeShader}
    // After hours the roller comes down over the counter, one trade after another (night.js).
    if(night>.001&&shop){
      float trade=id>=9.&&id<24.?id:id==114.&&st.y>=.31?floor(vUV.x):0.;
      if(trade>0.&&(evening.w>20.9+mod(trade*1.7,2.3)||evening.w<5.8)){
        float rib=fract(above*11.),fine=1.-smoothstep(12.,30.,dist);
        col=mix(vec3(.40,.47,.47),vec3(.37,.44,.60),fract(trade*.37))*(.86+fine*(.34*smoothstep(0.,.3,rib)-.42*smoothstep(.72,1.,rib)));
        shop=false;
      }
    }
    if(id==64.)col=tex*mix(vec3(1.),vTint,.35);
/*city*/    ${globalThis.POKHARA?rockTint:''}
/*end*/    // The same atlas serves both the early landmark ids and the newer
    // photographed materials. Wall UVs are authored with different pitches.
    if((id==36.||id==54.)&&ground){
      vec2 g=vP.xz;
      bool durbar=g.x< -130.&&g.x> -351.&&g.y>110.&&g.y<272.;
      bool patan=g.x>1539.&&g.x<1620.&&g.y>3544.&&g.y<3700.;
      bool stone=id==54.||durbar||length(g-vec2(318.,-151.4))<21.||
        (patan&&abs(dot(g-vec2(1600.,3635.),vec2(.97014,.24254))+16.)<8.5);
      vec3 bump;
      // Temple floors and some through ways meet at exactly the same
      // height in Bhaktapur. Use one finish across their shared surface.
      // plots: the wide sheet under an old town (src/land.js) carries a blue of nought.
      bool wide=id==36.&&vTint.b<.03,sheet=wide&&!stone;
      vec3 tone=g.x>11000.?vec3(.91,.806,.75):wide?vec3(.941,.906,.859):vTint;
      float bare=0.,lost=0.;vec3 earth; // plots
      if(sheet){
        ${bareness}
      }
      if(bare<.996){
        col=paving(g,stone,hd,bump)*mix(vec3(1.),tone,stone?.23:.55);
        n=normalize(face+vec3(bump.r-.5,0.,.5-bump.g)*2.1*closeDetail);
        rough=bump.b;
      }else{n=face;rough=.95;}
      if(sheet){
        ${unpaved}
      }
    }else if(hdWall){
      float tile=id==30.?7.:id==34.||id==50.||id==51.?5.:id==36.?0.:id==37.||id==59.?1.:
        id==38.||id==47.?2.:id==39.||id==58.?3.:6.;
      vec2 rep=tile==1.?vec2(.72):tile==3.?vec2(.65):vec2(1.);
      vec2 uv=vUV*rep,du=ux*rep,dv=uy*rep;
      if(tile==7.||tile==3.){uv=uv.yx;du=du.yx;dv=dv.yx;}
      vec3 bump;
      vec3 albedo=detailTile(tile,uv,du,dv,bump);
      if(LEVEL==2&&closeDetail>0.&&(tile==5.||tile==6.)){
        vec2 p=vec2(dot(vP.xz,vec2(.72,.69)),vP.y);
        float streak=.66*noise(p*vec2(5.,.38))+.34*noise(p*vec2(21.,1.6));
        float staining=smoothstep(.54,.84,streak+.16*(1.-smoothstep(.25,2.2,above)));
        albedo*=vec3(1.)-staining*closeDetail*vec3(.20,.22,.24);
        if(tile==5.)albedo*=1.03;
      }
      if(LEVEL==2&&tile==1.&&closeDetail>0.)albedo*=1.+.16*closeDetail*(noise(vec2(vP.x+vP.z,vP.y)*.43)-.5);
      if(tile==7.)albedo*=vec3(.92,.82,.8);
      col=albedo*vTint;
      n=reliefNormal(face,px,py,du,dv,(bump.rg-.5)*1.8*closeDetail);
      rough=bump.b;
    }
    if((id>=66.&&id<=73.||id==50.||id==51.)&&vTint.r>vTint.g*1.13&&vTint.b>vTint.g*.88)
      col=mix(col,vec3(dot(col,vec3(.33,.52,.15))),.31);
    ${flankShader}
    // No direct light can reach the back-facing side of a solid surface.
    float sh=dot(n,sunDir)>0.?cityShade(vP,face):1.;
    // Raised pavements, steps and terraces receive moving shadows too.
    if(face.y>.4&&dist<48.&&sh<1.)sh=max(sh,peopleShade(vP));

    vec2 area=clamp((vP.xz-patchAt)/640.,.001,.999);
    float occlusion=1.;
    float weathering=.5;
    #if LEVEL == 2
    if(closeDetail>0.)weathering=mix(.5,noise(vP.xz*.25+above*.35),closeDetail);
    if(ground&&(id>=44.||id==36.)){
      float fade=1.-smoothstep(.39,.49,max(abs(area.x-.5),abs(area.y-.5)));
      occlusion=1.-fade*(.45*textureLod(density,area,.5).r+.25*textureLod(density,area,2.2).r);
    }else if(ground){
      vec2 local=textureLod(density,area,.5).rg;
      float around=textureLod(density,area,2.2).r;
      occlusion=1.-.49*local.r-.30*around;
      float dirt=.42*weathering+.31*noise(vP.xz*.73)+.27*noise(vP.xz*4.3);
      float wear=.77+.33*dirt+.12*local.g;
      col=mix(col,vec3(dot(col,vec3(.24,.62,.14))),.22+.14*(1.-local.g));
      col=mix(col,vec3(.57,.50,.42),.24*smoothstep(.40,.72,dirt)*(1.-local.g));
      col*=wear;
      if(id==38.)col*=vec3(.86,.89,.91);
    }else{
      float foot=1.-smoothstep(.0,1.37+.47*weathering,above);
      occlusion=(1.-.30*foot)*(.945+.085*weathering);
      if(wall){
        float edge=1.-smoothstep(.0,.075,min(st.x,1.-st.x));
        // No two window bays in a row have weathered the same way.
        float bay=hash(floor(vUV)+floor(vP.xz*.07)*7.);
        col*=.90+.17*bay;
        col*=1.-.065*edge-.095*(1.-smoothstep(.0,.165,st.y));
      }
      if(shop)col*=vec3(1.04,1.01,.98);
    }
    #else
    if(ground){
      if(LEVEL==1&&dist<55.)occlusion=1.-.51*textureLod(density,area,1.4).r;
    }else occlusion=1.-.30*(1.-smoothstep(.0,1.6,above));
    #endif
    // The atlas and vertex tints are authored in display space. Decode once,
    // then evaluate exactly the same linear lighting as the glTF materials.
    col=sRGBTransferEOTF(vec4(clamp(col,0.,2.),1.)).rgb;
/*city*/    ${globalThis.POKHARA?'vec3 dry=col;':''}
/*end*/    // Dark timber sheets already contain deep occlusion in their scans.
    if(id>=27.&&id<=31.)col*=1.39;
    vec3 incident=cityIrradiance(vP,n,sh,occlusion*occlusion,night);
    if(night>.001)incident+=night*occlusion*flood(vec3(vP.x,above,vP.z),n,id);
    col*=incident;
/*city*/    ${globalThis.POKHARA?rockLight:''}
/*end*/    vec3 eye=normalize(-vRelative);
    bool gilt=id==32.||(id==56.&&vTint.r>1.3*vTint.b&&vTint.g>1.1*vTint.b)
      ||((id==40.||id==42.)&&vTint.r>.6&&vTint.b<vTint.r*.55&&vTint.g>vTint.r*.55);
    if(closeDetail>0.&&rough<.99&&shine==0.){
      float gloss=clamp(1.-rough+.22*damp,0.,1.);
      float lobe=pow(max(0.,dot(reflect(-eye,n),sunDir)),mix(12.,86.,gloss));
      col+=direct*(1.-sh)*lobe*gloss*gloss*.17*closeDetail;
    }
    if(shine>0.||gilt){
      vec3 back=reflect(-eye,n);
      float edge=pow(1.-clamp(dot(n,eye),0.,1.),5.);
      float spark=pow(clamp(dot(back,sunDir),0.,1.),mix(220.,24.,clamp(rough,0.,1.)))*(1.-sh);
      vec3 sky=reflectedSky(back);
      if(id==64.)col=mix(col,sky*.72,.24+.64*edge)+direct*spark*.5;
      else if(gilt){
        // Preserve the warm metal's spectral response in the sky reflection.
        // Tint intensity carries the carving's baked cavity shadow.
        float patina=smoothstep(.34,.51,vTint.b/max(.01,vTint.r));
        float vault=smoothstep(-.26,.46,back.y);
        float cavity=vTint.r*vTint.r;
        vec3 alloy=mix(vec3(1.,.53,.086),vec3(.52,.337,.128),patina);
        vec3 environment=mix(vec3(.31,.17,.072),vec3(1.),vault);
        float value=dot(sky,vec3(.25,.6,.15));
        vec3 light=incident*(.26+.12*n.y)+environment*value*(.15+.54*vault+.24*edge);
        float flash=pow(max(0.,dot(back,sunDir)),105.)*(1.-sh);
        col=cavity*(alloy*light*(.64+.44*tex.r)+direct*flash*vec3(2.9,2.28,1.28));
      }
      else if(id==56.)col=mix(col,vTint*tex*sky,.46)+vTint*direct*spark*1.6+vTint*edge*.25*sky;
      else col+=sky*edge*.32+direct*spark*shine;
    }
    if(damp>.001||wet>.001){
      if(ground&&id!=45.&&id!=62.&&id!=63.&&id!=65.&&id!=113.&&id!=43.){
        vec3 before=col; // plots
        if(LEVEL==2&&dist<90.)col=rainFilm(col,id,eye,dist,area,weathering,rough,n);
        else col=col*(1.-.45*sqrt(damp))+.06*fogColor*damp*pow(1.-max(0.,eye.y),5.);
        ${soaked}
      }else col*=1.-wet*.24;
      if(LEVEL==2&&wet>.001&&abs(n.y)<.45&&dist<18.){
        float x=(vP.x+vP.z)*27.,seed=hash(vec2(floor(x),3.));
        float drip=smoothstep(.95,1.,seed)*smoothstep(.86,1.,fract(vP.y*.5+time*(.42+seed)+x*.003));
        col+=wet*drip*bounce*.19;
      }
    }
    if(night>.001){
/*city*/${globalThis.POKHARA?`      // Reflected light on the boats tied up at Phewa. Material selection rounds vTile.
      if(id==50.)col+=night*max(0.,vTile-id)*vTint*vTint;
`:''}/*end*/      if(id==89.){
        // Strips over the counters go out with the shops; a grey tint is a dead lamp.
        float on=vTint.r<.6||abs(vTint.b-.78)<.004&&(evening.w>22.2||evening.w<5.8)?0.:1.;
/*city*/${globalThis.POKHARA?`        // Café strips use negative U to keep their painted hue when lit.
        if(vUV.x<0.&&vUV.x>=-1.&&vUV.y>=0.&&vUV.y<=1.)col+=night*2.7*vTint*vTint;
        else
`:''}/*end*/        col+=night*on*mix(vec3(6.,3.67,1.62),vec3(4.9,5.4,5.7),smoothstep(.93,.985,vTint.b));
      }
      if(shop){
        // Boards stay lit a little longer than the counters below them.
        float board=id==79.?floor(vUV.x):id==114.&&st.y<.31?floor(vUV.y):-1.;
        float on=board>=0.&&(evening.w>21.3+mod(board*.77,2.6)||evening.w<5.6)?.05:1.;
        col+=night*on*tex*tex*vec3(1.6,1.16,.74)*(id==79.?3.6:1.25);
      }
      if(wall||id==64.){
        #if LEVEL == 0
        float bay=fract(dot(floor(vUV)+floor(vP.xz/12.)*3.,vec2(.618,.3247)));
        #else
        // One seed for the whole pane, taken at its middle.
        float turn=ux.x*uy.y-ux.y*uy.x;
        vec2 run=dist<70.&&abs(turn)>1e-9?(px.xz*uy.y-py.xz*ux.y)/turn:vec2(0.);
        float bay=hash(floor(vUV)+floor((vP.xz-run*(st.x-.5))/12.)*3.);
        #endif
        vec2 edge=abs(st-.5);
        float window=id==64.?step(.1,shine):(1.-smoothstep(.215,.26,edge.x))*(1.-smoothstep(.235,.28,edge.y));
        float panes=1.-smoothstep(.014,.032,min(edge.x,edge.y));
        // Newer blocks provide a per-sash glass mask, including their muntins.
        if(id>=66.&&id<=77.){window=tex.r;panes=0.;}
        // Bulbs, tubes, a few coloured curtains and the restless blue of a television.
        float lit=step(1.-evening.y,bay),hue=fract(bay*17.3),power=.45+1.25*fract(bay*43.7);
        vec3 glow=hue<.60?vec3(1.,.53,.19):hue<.86?vec3(.92,.96,.90):hue<.93?vec3(1.,.27,.11):vec3(.26,.46,1.);
        #if LEVEL > 0
        if(hue>=.93)power*=.55+.65*noise(vec2(floor(time*5.)*.37,bay*99.))+.3*noise(vec2(time*1.7,bay*41.));
        #endif
        col+=night*glow*window*lit*power*(.3+tex.r)*(1.45-1.1*panes)*(1.+2.2*smoothstep(90.,600.,dist));
      }
    }
    shown=col;
    }
    gl_FragColor=vec4(aerial(shown,vP,dist,sight,fogColor),1.);
  }`

