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
  uniform float cutaway;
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
    vec3 viewLine=vec3(hero.x,1.64,hero.y)-cameraPosition;
    float along=dot(vP-cameraPosition,viewLine)/max(.1,dot(viewLine,viewLine));
    if(cutaway>.5 && along<1. && vP.y>.12 && dot(vP.xz-hero,normalize(viewLine.xz)) < -.60) discard;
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
    else if(id==42.)tex=vec3(.77+.2*noise(vP.xz*.8));
    else if(id==43.)tex=vec3(.75+.2*noise(vP.xz*.6)+.09*noise(vP.xz*7.));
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
        col*=1.-.065*edge-.095*(1.-smoothstep(.0,.165,st.y));
      }
      if(shop)col*=vec3(1.04,1.01,.98);
    }
    // Textures contain the local material contrast. Sky bounce is cool, sun warm.
    vec3 ambient=mix(vec3(.66,.710,.79),vec3(.86,.875,.90),max(0.,n.y));
    ambient*=mix(vec3(1.),vec3(.42,.50,.66),night);
    vec3 sunlight=vec3(.56,.455,.32)*sun;
    col*=ambient*occlusion+sunlight*(.54+.46*occlusion);
    col*=mix(vec3(1.),vec3(.82,.88,.93),wet);
    if(wet>.01&&ground){
      float puddle=smoothstep(.33,.66,weathering*.58+.42*noise(vP.xz*1.5));
      float gloss=pow(1.-clamp((cameraPosition.y-vP.y)/dist,0.,1.),3.);
      col=mix(col,col*.64+fogColor*gloss*.44,wet*(.27+.73*puddle));
    }
    if(night>.0){
      float d=length(hero-vP.xz);
      float lamps=(1.-smoothstep(1.,10.,d))*.29;
      if(shop)lamps+=.5*max(tex.r-.14,0.);
      if(wall)lamps+=.24*step(.62,hash(floor(vP.xz/5.)+floor(vP.y/3.)))*max(tex.r-.15,0.);
      col+=night*vec3(.93,.62,.34)*lamps;
    }
    float f=dist/sight;
    float fog=clamp(.4*f+smoothstep(.29,1.,f)*.8,0.,1.);
    col=(col-.36)*1.035+.36;
    gl_FragColor=vec4(mix(col,fogColor,fog),1.);
  }`
