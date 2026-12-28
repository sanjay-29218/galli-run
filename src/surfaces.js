import {landShader} from './land-shader.js'
import {CanvasTexture,LinearMipmapLinearFilter,Vector2} from 'three'
import {TILE} from './valley.js'
import {terrainVertex} from './terrain.js'
import {shadows,lighting} from './sunlight.js'
import {floodPools,floodShader} from './floodlights.js'
import {cloudDeck} from './sky.js'
import {streetShader} from './streets-shader.js'
import {facadeShader} from './houses-shader.js'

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
  }
  function update(p){
    const off=Math.max(Math.abs(p[0]-at.x-SPAN/2),Math.abs(p[1]-at.y-SPAN/2))
    if(!work){
      if(off<130)return
      next.set(Math.round(p[0])-SPAN/2,Math.round(p[1])-SPAN/2)
      work=draw()
    }
    // After a jump the old patch is no use: draw the new one at once.
    if(off>SPAN/2-40){
      next.set(Math.round(p[0])-SPAN/2,Math.round(p[1])-SPAN/2)
      work=draw()
      while(!work.next().done){}
    }else{
      const begin=performance.now()
      while(!work.next().done)if(performance.now()-begin>.8)return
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
  return {tex,at,span:SPAN,update,warm,finishWarm}
}

export const vertex=`
#ifdef STREET
// This variant already uses all 16 samplers. Static batches supply the
// matching per-vertex height instead of requiring a 17th texture unit.
attribute float siteRise;
varying float groundRise;
vec3 drape(vec3 p){groundRise=siteRise;p.y+=siteRise;return p;}
#else
${terrainVertex}
#endif
attribute vec3 shade;
attribute float tile;
attribute float bend;
varying vec3 vN;
varying vec3 vTint;
varying vec3 vP;
varying vec2 vUV;
varying float vTile;
void main(){
  vP=position;
  vUV=uv;vTint=shade;vTile=tile;vN=vec3(0.);
  if(bend>.5){
    vec2 e=vec2(floor((bend-1.)/4096.),mod(bend-1.,4096.))/4094.*2.-1.;
    vN=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y);
    if(vN.y<0.)vN.xz=(1.-abs(vN.zx))*vec2(vN.x<0.?-1.:1.,vN.z<0.?-1.:1.);
    vN=normalize(vN);
  }
  vP=drape(vP);
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`
export const fragment=`
  uniform sampler2D living;
  uniform sampler2D shops;
  uniform sampler2D lanes;
  uniform sampler2D heritage;
  uniform sampler2D materials;
  uniform sampler2D density;
  uniform highp sampler2DArray scans;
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
  varying vec3 vP;
  varying vec2 vUV;
  varying float vTile;
  ${shadows}
  ${lighting}
  ${floodShader}
  ${cloudDeck}
  float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
    vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
    return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
  }
  vec3 sampleSheet(sampler2D sheet,float cell,float cols,vec2 st,vec2 ux,vec2 uy){
    vec2 index=vec2(mod(cell,cols),floor(cell/cols));
    // Inset at distance so neighbouring cells never leak into small windows.
    float border=min(.095,.005+.38*max(length(ux),length(uy)));
    return textureGrad(sheet,(index+mix(vec2(border),vec2(1.-border),st))/cols,ux/cols,uy/cols).rgb;
  }
  // Colour of the sky in a direction, for water, glass and metal.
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
    float lod=clamp(log2(max(1.,slope*.82)),.35,2.5);
    for(int i=0;i<7;i++){
      float h=.9+float(i)*.91+.65*(grain-.5);
      vec2 uv=st+ray*min(60.,slope*h)/256.;
      light+=textureLod(emitters,uv,lod).rgb*(1.-smoothstep(.44,.5,max(abs(uv.x-.5),abs(uv.y-.5))));
    }
    light*=.21+.075*lod;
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
  vec3 rainFilm(vec3 base,float id,vec3 eye,float dist,vec2 area,float weathering){
    vec2 g=vP.xz;
    float grain=noise(g*21.);
    float level=.32*weathering+.39*noise(g*1.1)+.19*noise(g*3.5)+.10*grain;
    if(id>=90.&&id<=96.){
      float width=floor(vTint.r*255.+.5)*.1;
      float lane=width/max(1.,mod(floor(vTint.g*255.+.5),10.));
      float track=abs(mod(vUV.x+width*.5,lane)-lane*.5);
      float kerb=width*.5-abs(vUV.x);
      level+=.25*(1.-smoothstep(.03,.61,abs(kerb-.28)))+.17*(1.-smoothstep(.02,.41,abs(track-.76)));
    }
    float pool=smoothstep(.685,.723,level-.19*(1.-damp));
    float coat=sqrt(damp);
    float grazing=1.-clamp(eye.y,0.,1.);
    float fresnel=.022+.978*pow(grazing,5.);
    vec2 ray=-eye.xz/max(.001,length(eye.xz));
    float slope=length(eye.xz)/max(.05,eye.y);
    // Building footprints along this bearing remove sky from the reflection.
    vec2 stepUV=ray*min(40.,10.*slope)/640.;
    float block=.56*textureLod(density,area+.22*stepUV,.55).r+
                .51*textureLod(density,area+.53*stepUV,.85).r+
                .42*textureLod(density,area+stepUV,1.1).r;
    vec3 sky=min(mix(skyTop,fogColor,.50)*fresnel,vec3(.080,.087,.095))*(1.-.76*min(1.,block));
    float gloss=(.12+.31*grain+.56*pool)*(1.-smoothstep(40.,90.,dist));
    float luminance=dot(base,vec3(.21,.72,.07));
    vec3 stone=max(vec3(0.),mix(vec3(luminance),base,1.+.19*coat));
    vec3 col=stone*(1.-coat*(.45+.22*pool))+sky*gloss*coat;
    if(night>.001&&dist<55.){
      vec3 light=wetLights(ray,slope,grain);
      float spec=.15+.26*grain+.29*pool;
      col+=light*coat*(.18+.82*grazing)*spec*(.54+grain*.92)*night*(1.-smoothstep(37.,55.,dist));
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
    float id=floor(vTile+.5);
    float dist=length(vP-cameraPosition);
    vec3 face=faceNormal(vP);
    vec3 n=face;
    if(dot(vN,vN)>.1){n=normalize(vN);if(dot(n,face)<0.)n=-n;}
    vec2 st=fract(vUV),ux=dFdx(vUV),uy=dFdy(vUV);
    // At the far edge aerial() returns only the valley. Skip lighting,
    // facade and surface reads once the blend has reached exactly one.
    #ifndef CROPS
    if(dist>=.94*sight){
      gl_FragColor=vec4(valley(vec3(vP.x,groundRise,vP.z),vec3(0.,1.,0.),fogColor,dist),1.);
      return;
    }
    #endif
    float above=vP.y-groundRise;
    bool ground=above<.115 && face.y>.8;
    float shine=0.,rough=1.;
    bool shop=(id>=9.&&id<24.);
    bool wall=id<9.||(id>=24.&&id<=26.);
    if(shop&&!gl_FrontFacing)st.x=1.-st.x;
    if(id>=33.&&id<40.){
      vec2 reverse=mod(floor(vUV),2.);
      st=mix(st,1.-st,reverse);
    }
    vec3 tex=vec3(1.);
    if(id<9.)tex=sampleSheet(living,id,3.,st,ux,uy);
    else if(id<18.)tex=sampleSheet(shops,id-9.,3.,st,ux,uy);
    else if(id<27.)tex=sampleSheet(lanes,id-18.,3.,st,ux,uy);
    else if(id<36.)tex=sampleSheet(heritage,id-27.,3.,st,ux,uy);
    else if(id<40.)tex=sampleSheet(materials,id-36.,2.,st,ux,uy);
    else if(id==41.)tex=vec3(.79+.19*smoothstep(-.72,.78,cos(vUV.x*85.)));
    else if(id==42.){
      // Painted plaster and stone: broad stains, vertical rain streaks, fine grain.
      float across=vP.x*.8+vP.z*.6;
      tex=vec3(.70+.17*noise(vec2(across,vP.y)*.9)+.12*noise(vec2(across*6.,vP.y*.7))+.07*noise(vec2(across,vP.y)*23.));
    }
    else if(id==40.)tex=vec3(.90+.12*noise(vec2(vP.x+vP.z,vP.y)*5.));
    else if(id==43.)tex=vec3(.75+.2*noise(vP.xz*.6)+.09*noise(vP.xz*7.));
    if(id>=45.&&id<64.||id==65.||id==113.){
      float layer=id-45.;
      vec3 detail;
      if(id==65.||id==113.){
        ${landShader}
      }else{
        tex=textureGrad(scans,vec3(vUV,layer),ux,uy).rgb;
        // Past 70 m the normal perturbation is zero. Only reflective
        // materials still consume the roughness channel.
        detail=vec3(.5,.5,1.);
        if(dist<70.||id==52.||id==56.)detail=textureGrad(relief,vec3(vUV,layer),ux,uy).rgb;
        // Break up the repeat on lawns and fields.
        if(id==45.||id==62.||id==63.){
          vec3 again=textureGrad(scans,vec3(vUV.yx*.37+.31,layer),uy*.37,ux*.37).rgb;
          tex=mix(tex,again,.45)*(.82+.36*noise(vP.xz*.21));
        }
      }
      // Bumps from the scan, on whatever axes the texture runs along.
      vec3 px=dFdx(vP),py=dFdy(vP);
      vec2 tx=id==65.||id==113.?dFdx(vP.xz):ux,ty=id==65.||id==113.?dFdy(vP.xz):uy;
      vec3 s1=cross(py,n),s2=cross(n,px);
      vec3 T=s1*tx.x+s2*ty.x,B=s1*tx.y+s2*ty.y;
      float size=max(dot(T,T),dot(B,B));
      vec2 b=(detail.xy-.5)*2.*(1.-smoothstep(18.,70.,dist));
      if(size>1e-20){T/=sqrt(size);B/=sqrt(size);n=normalize(n*max(.35,sqrt(max(0.,1.-dot(b,b))))+T*b.x-B*b.y);}
      rough=detail.z;
      if(id==56.)shine=1.;
      else if(id==52.)shine=.22;
    }
    if(id==44.){
      // Low wind ripples on the ponds. Pashupati's tinted Bagmati mesh
      // carries silt and moves downstream along the local river axis.
      float river=1.-step(.78,vTint.r);
      vec2 p=vP.xz-vec2(-.6,.8)*(.31*river*time);
      vec2 w=vec2(noise(p*vec2(.92,3.4)+time*.25),noise(p*vec2(1.3,5.6)-time*.42))-.5;
      float amplitude=(.019+.012*river+.021*wet)*(1.-smoothstep(10.,90.,dist));
      n=normalize(vec3(w.x*amplitude,1.,w.y*amplitude));
      tex=mix(vec3(.17,.296,.205),vec3(.33,.29,.2),river)*(.94+.12*noise(p*.086));
      shine=2.;rough=.025;
    }
    if(id==64.){
      // Window wall: dark glass in slim frames, one pane per texture repeat.
      vec2 e=min(st,1.-st),aa=max(vec2(.035),vec2(fwidth(vUV.x),fwidth(vUV.y)));
      float bar=1.-min(smoothstep(.0,aa.x,e.x-.02),smoothstep(.0,aa.y,e.y-.02));
      tex=mix(vec3(.10,.13,.15)*(.7+.6*hash(floor(vUV))),vec3(.62),bar);
      shine=bar>.5?0.:1.5;
    }
    if(id==40.||id==42.){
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
      // Cut blades and seed heads. Light the leaf cluster from above,
      // including the back of a card facing away from the sun.
      float y=vUV.y,x=vUV.x+.22*y*y*sin(4.*vUV.x)+.14*y;
      float blade=floor(x),h=hash(vec2(blade,19.)),stem=fract(x)-.5;
      float t=y/(.32+.68*h);
      float mid=.21*t*sin(blade*14.+1.4*t);
      float leaf=abs(stem-mid)/(.12+.24*(1.-t));
      float vein=abs(abs(stem)-.41*t-.05);
      bool sideLeaf=vein<.17*sin(4.1*t)&&t<.77;
      if(t>1.||(leaf>1.&&!sideLeaf))discard;
      col*=(.46+.44*t+.16*noise(vP.xz*27.))*(.74+.40*hash(vec2(blade,23.)));
      col*=sideLeaf?.76:1.+.25*step(mid,stem);
      if(id==111.)col=mix(col,vec3(.93,.76,.13)*(.82+.24*h),smoothstep(.58,.74,t+.1*noise(vP.xz*31.)));
      n=normalize(vec3(.37*n.x,.88,.37*n.z));
    }
    #endif
    ${streetShader}
    ${facadeShader}
    if(id==44.||id==64.)col=tex*mix(vec3(1.),vTint,.35);
    // No direct light can reach the back-facing side of a solid surface.
    float sh=dot(n,sunDir)>0.?cityShade(vP,face):1.;
    // Raised pavements, steps and terraces receive moving shadows too.
    if(face.y>.4&&dist<48.&&sh<1.)sh=max(sh,peopleShade(vP));

    vec2 area=clamp((vP.xz-patchAt)/640.,.001,.999);
    float occlusion=1.;
    float weathering=noise(vP.xz*.25+above*.35);
    if(ground&&id>=44.){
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
      if(id==36.)col*=vec3(.96,1.045,1.12);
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
    // The atlas and vertex tints are authored in display space. Decode once,
    // then evaluate exactly the same linear lighting as the glTF materials.
    col=sRGBTransferEOTF(vec4(clamp(col,0.,2.),1.)).rgb;
    // Dark timber sheets already contain deep occlusion in their scans.
    if(id>=27.&&id<=31.)col*=1.39;
    vec3 incident=cityIrradiance(vP,n,sh,occlusion*occlusion,night);
    if(night>.001)incident+=night*occlusion*flood(vec3(vP.x,above,vP.z),n,id);
    col*=incident;
    vec3 eye=normalize(cameraPosition-vP);
    bool gilt=id==32.||(id==56.&&vTint.r>1.3*vTint.b&&vTint.g>1.1*vTint.b)
      ||((id==40.||id==42.)&&vTint.r>.6&&vTint.b<vTint.r*.55&&vTint.g>vTint.r*.55);
    if(shine>0.||gilt){
      vec3 back=reflect(-eye,n);
      float edge=pow(1.-clamp(dot(n,eye),0.,1.),5.);
      float spark=pow(clamp(dot(back,sunDir),0.,1.),mix(220.,24.,clamp(rough,0.,1.)))*(1.-sh);
      vec3 sky=reflectedSky(back);
      if(id==44.){
        // Occluders along the reflected ray darken the shore and break the
        // reflection into silhouettes without a second scene render.
        vec2 bank=area+back.xz*min(115.,5./max(.04,back.y))/640.;
        sky*=1.-.58*textureLod(density,bank,2.8).r;
        vec2 shrine=vec2(624.11,-199.8)-vP.xz;
        if(abs(shrine.x)<85.&&abs(shrine.y)<66.){
          // Intersect the reflected ray with the central shrine and western
          // causeway. Approximate their cross sections in metres.
          vec2 ray=back.xz/max(.001,length(back.xz));
          float ripple=noise(vec2(vP.x+vP.z*.35,(vP.z-vP.x*.3)*7.)+time*.32)-.5;
          ray+=vec2(ray.y,-ray.x)*ripple*.055;
          float travel=dot(shrine,ray);
          float y=travel*back.y/max(.001,length(back.xz));
          float width=y<2.?9.:y<8.?4.8:4.3-.27*(y-8.);
          float span=length(shrine-ray*travel);
          float temple=step(0.,travel)*(1.-smoothstep(width-.23,width+.23,span))*(1.-smoothstep(19.,21.,y));
          float z=-202.05+.01973*(vP.x-543.275)-vP.z;
          float crossing=(z-1.82*sign(z))/(ray.y-.01973*ray.x+.00001);
          float x=vP.x+crossing*ray.x;
          float height=crossing*back.y/max(.001,length(back.xz));
          float arch=(mod(x-543.275,4.5)-2.25)/1.73;
          float opening=1.51*sqrt(max(0.,1.-arch*arch));
          float bridge=step(0.,crossing)*step(543.,x)*step(x,615.5)*(1.-smoothstep(2.92,3.15,height))
            *smoothstep(opening-.12,opening+.12,height);
          vec3 brick=bounce*vec3(.43,.246,.169);
          // Distant eaves make a soft broken band along the opposite bank.
          vec2 toBank=(shrine+sign(ray)*vec2(81.,61.))/(ray+.00001);
          float shore=max(0.,min(toBank.x,toBank.y))+19.;
          float roof=6.+9.*noise((vP.xz+shore*ray)*.078);
          float bankHeight=shore*back.y/max(.001,length(back.xz));
          sky=mix(sky,bounce*vec3(.48,.43,.4),.64*(1.-smoothstep(roof-2.,roof+2.,bankHeight)));
          sky=mix(sky,brick*(.95+.21*ripple),bridge);
          float door=step(span,1.1)*step(2.,y)*(1.-step(6.5,y));
          vec3 tower=mix(brick,bounce*(.82+.17*ripple),smoothstep(6.7,7.3,y));
          sky=mix(sky,tower*(1.-.7*door),temple);
        }
        col=mix(col,sky*vec3(.54,.66,.57),.09+.61*edge)+direct*spark*.36;
        if(night>.0)col+=night*vec3(.30,.13,.035)*textureLod(lightField,(vP.xz+back.xz*min(80.,5./max(.06,back.y))-fieldAt)/384.+.5,1.).b*edge;
      }
      else if(id==64.)col=mix(col,sky*.72,.24+.64*edge)+direct*spark*.5;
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
      if(ground&&id!=44.&&id!=45.&&id!=62.&&id!=63.&&id!=65.&&id!=113.&&id!=43.){
        col=rainFilm(col,id,eye,dist,area,weathering);
      }else col*=1.-wet*.24;
      if(wet>.001&&abs(n.y)<.45&&dist<18.){
        float x=(vP.x+vP.z)*27.,seed=hash(vec2(floor(x),3.));
        float drip=smoothstep(.95,1.,seed)*smoothstep(.86,1.,fract(vP.y*.5+time*(.42+seed)+x*.003));
        col+=wet*drip*bounce*.19;
      }
    }
    if(night>.001){
      if(id==89.)col+=night*vec3(6.,3.67,1.62);
      if(shop)col+=night*tex*tex*vec3(1.45,.95,.52)*(id==79.?3.4:1.);
      if(wall||id==64.){
        float bay=hash(floor(vUV)+floor(vP.xz/12.)*3.);
        vec2 edge=abs(st-.5);
        float window=id==64.?step(.1,shine):(1.-smoothstep(.215,.26,edge.x))*(1.-smoothstep(.235,.28,edge.y));
        float panes=1.-smoothstep(.014,.032,min(edge.x,edge.y));
        // Newer blocks provide a per-sash glass mask, including their muntins.
        if(id>=66.&&id<=77.){window=tex.r;panes=0.;}
        vec3 glow=mix(vec3(1.,.5,.16),vec3(.54,.76,1.),step(.88,bay));
        col+=night*glow*window*step(.63,bay)*(.3+tex.r)*(.82-.65*panes);
      }
    }
    gl_FragColor=vec4(aerial(col,vP,dist,sight,fogColor),1.);
  }`

// Reuse the same soft stamps across streamed tiles. Read each new Batch
// once at night, so the pools follow actual lamp heads and shop fronts.
export function streetLights(){
  const c=document.createElement('canvas'),at=new Vector2(1e9,1e9)
  c.width=c.height=512
  const ctx=c.getContext('2d',{alpha:false}),tex=new CanvasTexture(c),cache=new WeakMap()
  tex.flipY=false
  const spots=document.createElement('canvas')
  spots.width=spots.height=512
  const dots=spots.getContext('2d',{alpha:false}),emitters=new CanvasTexture(spots)
  emitters.flipY=false
  const stamps=['#f00','#0f0','#00f','#f92','#6bf'].map(color=>{
    const s=document.createElement('canvas');s.width=s.height=48
    const a=s.getContext('2d'),g=a.createRadialGradient(24,24,0,24,24,24)
    g.addColorStop(0,color);g.addColorStop(.4,color+'7');g.addColorStop(1,color+'0')
    a.fillStyle=g;a.fillRect(0,0,48,48)
    return s
  })
  function collect(g){
    const {tile,position}=g.attributes,points=[],used=new Set()
    const order=g.index?.array
    for(let k=0;k<(order?.length??tile.count)-2;k+=3){
      const i=order?order[k]:k,id=tile.getX(i),lamp=id===89
      if(!lamp&&id!==79&&(id<9||id>=24||position.getY(i)>4))continue
      const j=order?order[k+2]:k+2,x=(position.getX(i)+position.getX(j))*.5,z=(position.getZ(i)+position.getZ(j))*.5
      const key=Math.round(x)*32768+Math.round(z)
      if(used.has(key))continue
      used.add(key);points.push([x,z,lamp,Number(key%5===0)])
    }
    cache.set(g,points)
    return points
  }
  let dirty=true
  function update(scene,p,fresh,night){
    dirty||=fresh
    if(night<.001||(!dirty&&Math.abs(p[0]-at.x)<34&&Math.abs(p[1]-at.y)<34))return
    at.set(Math.round(p[0]),Math.round(p[1]));dirty=false
    ctx.clearRect(0,0,512,512);ctx.globalCompositeOperation='lighter'
    dots.clearRect(0,0,512,512);dots.globalCompositeOperation='lighter'
    floodPools(ctx,stamps[2],at)
    scene.traverseVisible(o=>{
      const g=o.geometry
      if(!g?.attributes.tile)return
      for(const [x,z,lamp,cool] of cache.get(g)??collect(g)){
        const radius=lamp?13:7
        const r=lamp?4:3
        dots.globalAlpha=lamp?1:.58
        dots.drawImage(stamps[3+cool],256+(x-at.x)*2-r,256+(z-at.y)*2-r,r*2,r*2)
        ctx.globalAlpha=lamp?.91:.44
        ctx.drawImage(stamps[cool],256+(x-at.x)*4/3-radius,256+(z-at.y)*4/3-radius,radius*2,radius*2)
      }
    })
    tex.needsUpdate=true;emitters.needsUpdate=true
  }
  return {uniforms:{monument:{value:[0,0,0,0]},emitters:{value:emitters},lightField:{value:tex},fieldAt:{value:at}},update}
}
