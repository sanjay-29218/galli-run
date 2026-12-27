import {CanvasTexture,LinearMipmapLinearFilter} from 'three'
import {shadows} from './sunlight.js'

// Multiscale occupancy field. The red channel shades the bases of walls and
// the green channel follows the eroded centre of the street. Mips give us a
// soft metre-scale falloff without running a screen-space blur every frame.
export function occlusion(data){
  const c=document.createElement('canvas'),n=2048
  c.width=c.height=n
  const ctx=c.getContext('2d',{alpha:false})
  ctx.scale(n/1472,n/1472);ctx.translate(576,768)
  ctx.lineCap=ctx.lineJoin='round'
  ctx.strokeStyle='#00ff00'
  for(const [w,,,ns] of data.roads){
    ctx.beginPath()
    for(const id of ns)ctx.lineTo(...data.nodes[id])
    ctx.lineWidth=w*.7;ctx.stroke()
  }
  ctx.fillStyle='#ff0000'
  for(const [r] of data.buildings){
    ctx.beginPath()
    for(let j=0;j<r.length;j+=2)ctx.lineTo(r[j]*.1,r[j+1]*.1)
    ctx.fill()
  }
  const tex=new CanvasTexture(c)
  tex.flipY=false;tex.minFilter=LinearMipmapLinearFilter
  return tex
}

export const vertex=`
attribute vec3 shade;
attribute float tile;
varying vec3 vTint;
varying vec3 vP;
varying vec2 vUV;
varying float vTile;
void main(){
  vP=position;
  vUV=uv;vTint=shade;vTile=tile;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`
export const fragment=`
  uniform sampler2D living;
  uniform sampler2D shops;
  uniform sampler2D lanes;
  uniform sampler2D heritage;
  uniform sampler2D materials;
  uniform sampler2D density;
  uniform vec3 fogColor;
  uniform float night;
  uniform float wet;
  uniform float sight;
  uniform vec2 hero;
  varying vec3 vTint;
  varying vec3 vP;
  varying vec2 vUV;
  varying float vTile;
  ${shadows}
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
  void main(){
    float id=floor(vTile+.5);
    float dist=length(vP-cameraPosition);
    vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));
    vec2 st=fract(vUV),ux=dFdx(vUV),uy=dFdy(vUV);
    bool ground=vP.y<.115 && n.y>.8;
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
    if(id==40.||id==42.){
      // Fresh limewash is clean and warm; only faint streaks survive repainting.
      float across=vP.x*.8+vP.z*.6;
      vec3 lime=vec3(1.05,1.02,.965)*(.94+.05*noise(vec2(across*2.2,vP.y*.35))+.03*noise(vec2(across,vP.y)*11.));
      tex=mix(tex,lime,smoothstep(.90,.95,min(vTint.r,min(vTint.g,vTint.b))));
    }
    vec3 col=tex*vTint;
    float staticShadow=cityShade(vP,n);
    float sh=staticShadow;
    if(ground)sh=max(sh,peopleShade(vP));
    float diffuse=max(dot(n,sunDir),0.);
    float sun=diffuse*(1.-sh)*sunPower;
    vec2 area=(vP.xz+vec2(576.,768.))/1472.;
    float occlusion=1.;
    float weathering=noise(vP.xz*.25+vP.y*.35);
    if(ground){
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
      float foot=1.-smoothstep(.0,1.37+.47*weathering,vP.y);
      occlusion=(1.-.30*foot)*(.945+.085*weathering);
      if(wall){
        float edge=smoothstep(.075,.0,min(st.x,1.-st.x));
        // No two window bays in a row have weathered the same way.
        float bay=hash(floor(vUV)+floor(vP.xz*.07)*7.);
        col*=.90+.17*bay;
        col*=1.-.065*edge-.095*(1.-smoothstep(.0,.165,st.y));
      }
      if(shop)col*=vec3(1.04,1.01,.98);
    }
    // Textures contain the local material contrast. Sky bounce is cool, sun warm.
    vec3 ambient=mix(vec3(.80,.835,.90),vec3(.93,.935,.94),max(0.,n.y));
    ambient*=mix(vec3(1.),vec3(.42,.50,.66),night);
    vec3 sunlight=vec3(1.02,.80,.52)*sun;
    col*=ambient*occlusion+sunlight*(.54+.46*occlusion);
    // Gilded metal catches the sun and a little of the bright horizon.
    if(id==32.||((id==40.||id==42.)&&vTint.r>.6&&vTint.b<vTint.r*.55&&vTint.g>vTint.r*.55)){
      vec3 eye=normalize(cameraPosition-vP);
      float glint=pow(max(dot(n,normalize(eye+sunDir)),0.),26.)*(1.-sh)*sunPower;
      float rim=pow(1.-abs(dot(n,eye)),3.);
      col+=vec3(1.,.80,.42)*(glint*.65+rim*.22*(1.-night*.7));
    }
    col*=mix(vec3(1.),vec3(.82,.88,.93),wet);
    if(wet>.01&&ground){
      float puddle=smoothstep(.33,.66,weathering*.58+.42*noise(vP.xz*1.5));
      float gloss=pow(1.-clamp((cameraPosition.y-vP.y)/dist,0.,1.),3.);
      col=mix(col,col*.64+fogColor*gloss*.44,wet*(.27+.73*puddle));
    }
    if(night>.0){
      float d=length(hero-vP.xz);
      float lamps=(1.-smoothstep(1.,10.,d))*.29;
      if(shop)lamps+=1.25*max(tex.r-.10,0.);
      if(wall)lamps+=.85*step(.60,hash(floor(vUV)+floor(vP.xz/9.)*3.))*smoothstep(.30,.16,abs(st.x-.5))*smoothstep(.32,.18,abs(st.y-.5))*max(tex.r-.05,0.);
      col+=night*vec3(.93,.62,.34)*lamps;
    }
    float f=dist/sight;
    float fog=clamp(.4*f+smoothstep(.29,1.,f)*.8,0.,1.);
    // Soft shoulder keeps sunlit plaster from clipping; slight lift in colour.
    col=max(col,0.);col=col*(1.+col*.42)/(1.+col*.58);
    float grey=dot(col,vec3(.24,.62,.14));
    col=max(vec3(0.),mix(vec3(grey),col,1.10));
    col=mix(col,col*col*(3.-2.*col),.22);
    gl_FragColor=vec4(mix(col,fogColor,fog),1.);
  }`
