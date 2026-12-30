import * as T from 'three'
import {terrainUniforms,terrainVertex} from './terrain.js'
import {Q} from './quality.js'
import {deinterleaveGeometry} from 'three/addons/utils/BufferGeometryUtils.js'
import {receiveCityShadows} from './sunlight.js'

// One palette draw for the mixed population. Only topology changes write to
// the mesh. Four vectors per animal fit the WebGL2 minimum uniform limit.
const MAX=36
const species=['dog','cow','goat','monkey','hen','crow','duck','egret','kite']
const shared=`
varying vec3 bind;
varying vec2 coat;
varying float coverage;
#if LEVEL == 2
  varying float shell;
#endif
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`
// Pose order matters. Keep the brisket and belly on one phase across the
// symmetry plane. Match stance toe speed to the root, then fold the hocks
// under and stretch the front paws. Curl around the belly last, preserving
// the skull and toes as rigid ends while the tail follows the spine.
const body=`
uniform vec4 palette[144];
attribute float slot;
void pose(inout vec3 p,inout vec3 n){
  int i=int(slot)*4;
  vec4 site=palette[i],axis=palette[i+1],state=palette[i+2],mood=palette[i+3];
  int kind=int(axis.z);
  float t=state.x,phase=state.y,move=state.z,lie=state.w,sit=mood.x,gesture=mood.y;
  float side=step(0.,p.x),front=step(0.,p.z);
  coverage=mood.w;
  coat=axis.zw;
  bind=p;
  if(kind<=2){
    bool dog=kind==0,cow=kind==1;
    float h=cow?1.615:dog?.742:.876;
    float l=cow?2.334:dog?1.111:1.056;
    float y=p.y/h,z=p.z/l;
    float tail=dog?(1.-smoothstep(-.323,-.251,z))*smoothstep(.258,.34,p.y):cow?(1.-smoothstep(-.342,-.304,z))*(1.-smoothstep(.62,.82,y)):0.;
    float paw=1.-smoothstep(.12,.48,y);
    float limb=smoothstep(.0,.104,abs(z))*smoothstep(.003,.066,abs(p.x)/h);
    float leg=(1.-smoothstep(.114,.49,y))*(1.-tail)*mix(1.,limb,smoothstep(.135,.318,y));
    float head=smoothstep(.205,.385,z)*smoothstep(.37,.66,y);
    float stride=cow?1.38:dog?.89:.758;
    float f=fract(phase+.5*side+front*(cow?.75:.5));
    float duty=cow?.62:.46;
    float swing=max(0.,(f-duty)/(1.-duty));
    float dz=stride*(duty*.5-f+swing*swing*(3.-2.*swing));
    float lift=sin(swing*3.14159);
    lift*=lift;
    float bob=(cow?.009:.014)*move*sin(phase*12.566);
    p.y+=bob*(1.-leg)+leg*move*lift*(cow?.105:.094);
    p.z+=leg*move*(dz+(front-.5)*lift*(1.-paw)*.16);
    p.y-=move*leg*(1.-paw)*dz*dz*(cow?.42:.89);
    float fold=mix(sit+lie,lie,front);
    float rest=lie+sit*(1.-smoothstep(-.27,.17,z));
    float drop=cow?.577:.288;
    float folded=max(p.y-drop,p.y*.123);
    p.y=mix(p.y,folded,rest);
    p.z+=leg*fold*(cow?.34:.198)*mix(1.,cow?-.82:1.,front);
    p.x+=leg*fold*sign(p.x)*.046;
    if(dog){
      p.x*=1.-.122*smoothstep(.18,.4,z)*smoothstep(.39,.7,y);
      p.z+=.026*smoothstep(.43,.54,z);
      p.y-=.029*smoothstep(.89,1.,y);
      #if LEVEL == 2
        float slim=.12+.045*axis.w;
        float waist=1.-smoothstep(.04,.24,abs(z+.082));
        p.x*=1.-slim*waist-.19*head-.08*leg;
        p.y+=waist*slim*.34*(1.-smoothstep(.44,.66,y))*(1.-leg)*(1.-lie);
        float ear=smoothstep(.878,.99,y);
        p.y-=ear*.019;
        p.x+=ear*(side-.5)*.035;
        p.z+=ear*.031;
        float curl=tail*(1.-lie)*smoothstep(.30,.55,-z);
        p.y+=curl*(.29+.035*sin(t*2.4));
        p.z+=curl*curl*.195-.095*sin(3.14159*curl);
      #endif
      float scratch=gesture*(1.-front)*side*leg;
      p.y+=scratch*(.255+.034*sin(t*29.));
      p.z+=scratch*(.37+.033*cos(t*29.));
      p.x+=scratch*.073;
      p.x+=gesture*head*.079;
      float bend=lie*3.76;
      float axisZ=clamp(p.z,-.32-.31*tail,.36);
      float a=bend*axisZ;
      if(bend>.001){
        p.xz=vec2((1.-cos(a))/bend,sin(a)/bend)+p.x*vec2(cos(a),-sin(a))+(p.z-axisZ)*vec2(sin(a),cos(a));
        p.x+=lie*(.052*leg*front+.025*tail);
        p.z+=lie*(.052*leg*front-.04*head+.07*tail);
        n.xz=turn(-a)*n.xz;
        #if LEVEL == 2
          p.x-=lie*.10*p.x;
          p.y-=lie*(.082*tail+.017*(1.-head)*(1.-leg));
        #endif
      }
      p.y=max(.006*lie,p.y-lie*head*(.104+.052*smoothstep(.404,.515,z)));
      p.y-=tail*lie*.014;
      p.x+=tail*(1.-lie)*(.137*mix(sin(t*4.+z*6.),sin(t*7.+z*6.),move)+.044);
      p.y+=tail*(1.-lie)*(.063*sin(t*2.1)-sit*.046);
    }else if(cow){
      #if LEVEL == 2
        float dewlap=smoothstep(.25,.36,z)*(1.-smoothstep(.36,.5,z))*(1.-smoothstep(.45,.68,y));
        p.y-=.048*dewlap;
        p.x+=.015*dewlap*sin(47.*bind.y);
      #endif
      float bull=step(1.5,axis.w);
/*city*/      if(axis.w>2.5){
        // Water buffalo: a level back, and horns that sweep wide and backwards.
        bull=0.;
        p.y-=(1.-head)*max(0.,y-.8)*h*.72;
        float horn=head*smoothstep(.93,1.,y)*smoothstep(.03,.09,abs(p.x));
        p.x*=1.+1.3*horn;p.z-=.17*horn;p.y-=.05*horn;
      }
/*end*/      p.x*=1.+bull*.13*smoothstep(.4,.67,y);
      p.y+=bull*.086*smoothstep(.79,.98,y)*(1.-head);
      p.x+=tail*(.275*sin(t*2.2+y*3.)+.101*sin(t*3.7))*smoothstep(.1,.7,.87-y);
      p.y+=head*smoothstep(.45,.57,z)*.013*sin(t*6.3);
    }
    float look=head*(sin(t*.91)*.151+sin(t*.42)*.19)*(1.-lie);
    p.xz=turn(look)*(p.xz-vec2(0.,.25*l))+vec2(0.,.25*l);
    n.xz=turn(look)*n.xz;
    p.y+=head*(.014*sin(t*2.)+mood.z*.047);
    p.x*=1.+.018*sin(t*2.4)*(1.-leg);
  }else if(kind==3){
    #if LEVEL == 2
      if(uv.x<0.)p=vec3(.015,.376,.18)+p*mood.z*.79;
    #endif
    float arm=smoothstep(.02,.06,abs(p.x))*smoothstep(.034,.085,p.z)*(1.-smoothstep(.21,.32,p.y))*smoothstep(.07,.129,p.y);
    float head=smoothstep(.314,.444,p.y);
    float a=head*(.39*sin(t*1.48)+.27*sin(t*.57));
    p.xz=turn(a)*p.xz;n.xz=turn(a)*n.xz;
    p.y+=gesture*arm*(.071+.026*sin(t*11.));
    p.x*=1.-.32*arm*gesture;
    p.y-=gesture*head*.052;
    p.y+=move*(.044*sin(phase*6.283)*smoothstep(.0,.25,p.y)+arm*.05*cos(phase*6.283));
    p.zy=turn(-move*.69)*(p.zy-vec2(0.,.122))+vec2(0.,.122);
    p.y+=move*.042;
    float feet=1.-smoothstep(.015,.133,bind.y);
    #if LEVEL == 2
      float stepCycle=fract(phase+.5*side);
      float recovery=smoothstep(.39,1.,stepCycle);
      p.z+=move*feet*.77*(.195-stepCycle+recovery);
      p.y+=move*feet*.059*sin(recovery*3.14159);
    #else
    p.z+=move*feet*.081*sin(phase*6.283+side*3.14159);
    p.y+=move*feet*.055*max(0.,cos(phase*6.283+side*3.14159));
    #endif
    p.y+=smoothstep(.055,.26,-p.z)*(.032+.052*move)*(.6+.4*sin(t*2.));
    p.z+=arm*move*.104*sin(phase*6.283+side*3.14159);
  }else if(kind==8){
    float d=smoothstep(.09,.84,abs(p.x));
    p.y+=d*(.086+.102*sin(t*4.+d)*pow(max(0.,sin(t*.47)),5.));
  }else{
    float head=smoothstep(.15,.32,p.y);
    float angle=-gesture*head*1.62;
    p.zy=turn(angle)*(p.zy-vec2(.056,.17))+vec2(.056,.17);
    n.zy=turn(angle)*n.zy;
    p.y-=gesture*head*.064;
    p.x+=head*sin(t*1.9)*.019;
    #if LEVEL == 2
      float foot=1.-smoothstep(.02,.12,p.y);
      float f=fract(phase+.5*side),s=smoothstep(.61,1.,f);
      p.z+=move*foot*.24*(.305-f+s);
      p.y+=move*foot*.043*sin(3.14159*s);
    #else
    p.z+=move*.071*sin(phase*6.283+side*3.14159)*(1.-smoothstep(.02,.12,p.y));
    p.y+=move*.043*abs(sin(phase*6.283))*(1.-smoothstep(.02,.12,p.y));
    #endif
  }
  mat2 yaw=mat2(axis.x,-axis.y,axis.y,axis.x);
  p.xz=yaw*p.xz;n.xz=yaw*n.xz;
  p=site.xyz+p*site.w;
}
`
const plumage=`
attribute vec4 flock;
void pose(inout vec3 p,inout vec3 n){
  float t=flock.x,air=flock.y,peck=flock.z;
  coverage=1.;
  coat=vec2(10.,flock.w);
  bind=p;
  if(uv.x<0.){
    float d=abs(p.x)-.031;
    // Lead with the wrist on the recovery stroke. Sweep the outer
    // primaries back so the wing shortens as it folds.
    float beat=t*44.,wrist=smoothstep(.05,.23,d);
    float a=1.12*sin(beat-d*2.8)+.11;
    float sweep=air*wrist*(.35+.32*cos(beat));
    p.x=sign(p.x)*(.031+air*d*cos(a)*cos(sweep));
    p.y=.128+air*(p.y-.128+d*sin(a));
    p.z=air*(p.z-.54*d*sin(sweep));
    n.xy=turn(sign(p.x)*a)*n.xy;
  }else{
    float neck=smoothstep(.105,.19,p.y);
    float a=-neck*(1.39*peck+.59*air);
    p.zy=turn(a)*(p.zy-vec2(.041,.119))+vec2(.041,.119);
    n.zy=turn(a)*n.zy;
    p.y-=.056*peck*neck;
    p.z+=.011*sin(t*8.)*neck;
    p.y+=air*.076*(1.-smoothstep(0.,.08,p.y));
    p.y+=air*max(0.,-p.z)*.35;
    p.y-=air*.011*neck;
  }
}
`
const paint=`
  float k=coat.x,v=coat.y+.01;
  vec3 c=diffuseColor.rgb;
  float lum=dot(c,vec3(.35,.54,.11));
  // Fine directional guard hairs in bind space. Fade before they alias.
  vec3 root=bind*vec3(480.,655.,237.);
  float grain=fract(52.982*fract(dot(floor(root),vec3(.06711,.00583,.1789))));
  float hair=1.+.26*(grain-.5)*(1.-smoothstep(.4,1.9,length(fwidth(root))));
  vec3 q=bind*(k<.5?2.35:1.);
  float fleck=.6*sin(q.z*6.+sin(q.y*8.)+.4*sin(q.x*19.))+.64*cos(q.y*9.+sin(q.z*7.)+q.x*6.)
      +.185*cos(q.z*23.-q.y*19.+q.x*11.)+.067*sin(q.z*55.+q.y*39.);
  if(k<.5){
    vec3 black=vec3(.122,.126,.145)*lum+.002;
    if(v<1.)c*=vec3(.98,.87,.78);
    else if(v<2.)c=black;
    else if(v<3.)c=mix(c,black,smoothstep(.26,.36,bind.y+.041*fleck-.24*bind.z));
    else c=mix(c,vec3(1.25,1.22,1.15)*lum,smoothstep(-.2,.11,fleck+.35));
  }else if(k<1.5){
    if(v<1.)c*=mix(vec3(.032,.03,.033),vec3(1.),smoothstep(.07,.16,fleck));
    else if(v<2.)c*=vec3(.51,.215,.102);
/*city*/    else if(v>3.)c=vec3(.115,.107,.108)*(.5+lum);
/*end*/    else c*=vec3(.83,.84,.86);
  }else if(k>2.5&&k<3.5){
    float face=smoothstep(.3,.406,bind.y)*smoothstep(.039,.095,bind.z);
    c=mix(mix(c*vec3(.83,.88,.96),vec3(lum)*vec3(.99,1.,1.08),.48),c*.88,face);
  }else if(k>9.)c*=.63+.56*v;
  #if LEVEL == 2
    if(k<.5){
      vec3 tan=diffuseColor.rgb*vec3(.96,.79,.69);
      vec3 soot=vec3(.10,.09,.089)*lum+.002;
      float y=bind.y,z=bind.z;
      if(v<1.)c=tan;
      else if(v<2.)c=mix(tan,soot,smoothstep(.19,.34,y-.23*z+.016*fleck)*(1.-smoothstep(.46,.54,z)));
      else if(v<3.){
        float saddle=min(length((bind.yz-vec2(.53,-.03))*vec2(6.,5.)),length((bind.yz-vec2(.45,-.36))*9.));
        c=mix(soot,vec3(1.42,1.35,1.24)*lum,smoothstep(.8,1.12,saddle+.054*fleck));
        if(bind.x>0.)c=mix(c,tan,smoothstep(.62,.69,y));
      }else c=tan*vec3(.5,.32,.24);
    }else if(k<1.5){
      float muzzle=smoothstep(1.18,1.32,bind.z);
      if(v<1.)c=diffuseColor.rgb*mix(.042,1.,smoothstep(-.025,.21,fleck+.044*(grain-.5)));
      c*=1.-.81*muzzle;
    }else if(k>2.5&&k<3.5){
      if(bind.y<.035&&bind.z<.035&&vColor.r>.8&&vColor.b<.03)c=diffuseColor.rgb*1.6;
      c*=1.+.45*smoothstep(.04,.12,bind.z)*(1.-smoothstep(.22,.34,bind.y));
    }else if(k>9.){
      float bar=min(abs(abs(bind.x)-.115),abs(abs(bind.x)-.151));
      c*=.36+.64*smoothstep(.003,.011,bar);
      float neck=smoothstep(.11,.15,bind.y)*(1.-smoothstep(.163,.19,bind.y))*smoothstep(.028,.065,bind.z);
      c*=mix(vec3(1.),mix(vec3(.53,1.06,.99),vec3(.87,.61,1.12),.5+.5*sin(bind.y*116.+bind.x*41.)),neck);
    }
  #endif
  if(k<3.5)c*=hair;
  diffuseColor.rgb=c*(.61+.39*smoothstep(.0,k<1.5?.36:.095,bind.y));
`
// Tileable combed fibres. Green stores the transverse normal slope.
function fibres(){
  const data=new Uint8Array(128*64*4)
  for(let j=0;j<64;j++)for(let i=0;i<128;i++){
    const a=i*Math.PI/64,b=j*Math.PI/32,u=a+.064*Math.sin(b+3*a)
    const h=Math.sin(u*47+b)+.55*Math.sin(u*21-b)+.32*Math.sin(u*11)
    const n=4*(j*128+i)
    data[n]=128+66*h;data[n+1]=128+79*Math.cos(u*47+b)+33*Math.cos(u*21-b)
    data[n+2]=data[n+3]=255
  }
  const tex=new T.DataTexture(data,128,64)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=tex.needsUpdate=true
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  return tex
}
function material(map,lit,palette,birds,fibre){

  const m=receiveCityShadows(new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide}),lit)
  // The city's actor depth pass normally replaces the material, which would
  // lose the palette transform. Retain our vertex animation in that pass.
  m.allowOverride=false
  const quality='#ifndef LEVEL\n#define LEVEL '+(fibre?2:0)+'\n#endif\n'
  m.customProgramCacheKey=()=>birds?'valley-flock':'valley-fauna'
  const city=m.onBeforeCompile
  m.onBeforeCompile=s=>{
    city(s)
    s.uniforms.palette={value:palette}
    if(fibre)s.uniforms.fibre={value:fibre}
    s.vertexShader=quality+shared+(birds?plumage:body)+s.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 placed=position; pose(placed,objectNormal);\n#if LEVEL == 2\nshell=step(1.,uv.y); if(shell>.5){vMapUv.y-=1.;placed+=objectNormal*(coat.x>4.?.0009:.0016+.002*smoothstep(.24,.36,bind.y)*(1.-smoothstep(.32,.42,bind.z)));}\n#endif')
      .replace('#include <begin_vertex>','vec3 transformed=placed;')
    s.fragmentShader=quality+'uniform sampler2D fibre;\n'+shared+s.fragmentShader
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      #if LEVEL == 2
        float nearCoat=1.-smoothstep(1.,6.,length(vViewPosition));
        if(shell>.5&&nearCoat<.01)discard;
        if(nearCoat>0.){
          vec2 uvF=vec2(bind.y+bind.x*.47+bind.z*.17+.008*sin(bind.z*33.+bind.x*16.),bind.z-bind.y*.31)*(k<1.5?8.:12.);
          vec2 f=texture2D(fibre,uvF).rg-.5;
          if(shell>.5&&f.x<.51-.39*nearCoat)discard;
          vec3 strand=normalize(cross(normal,dFdx(vViewPosition)*dFdy(uvF.x)-dFdy(vViewPosition)*dFdx(uvF.x))+vec3(1e-9));
          float eye=(1.-smoothstep(.012,.05,lum))*smoothstep(.03,.07,bind.z)
            *smoothstep(k<.5?.55:k<1.5?1.25:k<2.5?.7:k<3.5?.44:.17,k<.5?.59:k<1.5?1.4:k<2.5?.75:k<3.5?.46:.19,bind.y);
          if(shell>.5&&eye>.2)discard;
          diffuseColor.rgb+=vec3(.45,.48,.54)*nearCoat*eye*pow(max(0.,dot(normal,normalize(normalize(vViewPosition)+vec3(.25,.37,.18)))),36.);
          normal=normalize(normal+strand*f.y*.42*nearCoat);
          diffuseColor.rgb*=1.+f.x*.31*nearCoat;
        }
      #endif`)
      .replace('#include <color_fragment>','#include <color_fragment>\n'+paint)
      .replace('void main() {',`void main() {
        if(coverage<.999&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))>coverage)discard;
        #if LEVEL == 2
          if(isOrthographic&&shell>.5)discard;
        #endif
        if(isOrthographic){gl_FragColor=vec4(1.);return;}`)
  }
  return m
}

// Cambered wings with separated outer primaries. Both fold into the shoulder
// as the bird lands. Negative U marks the wing and wraps to white in the atlas.
function wings(g,raptor=false){
  const p=[],uv=[],c=[],idx=[],norm=[]
  for(const side of [-1,1]){
    const point=(x,y,z,b)=>{
      p.push(x*side,y,z);uv.push(-.25,.93);norm.push(0,1,0)
      if(raptor)c.push(b*.31,b*.20,b*.145)
      else c.push(b*.87,b*.95,b*1.08)
      return p.length/3-1
    }
    let a,b
    const strip=(x,y,z,w,k)=>{
      const u=point(x,y,z,k),v=point(x,y-.012,z-w,k*.73)
      if(a!=null)idx.push(a,b,u,u,b,v)
      a=u;b=v
    }
    if(raptor){
      strip(.002,0,.14,.41,.22);strip(.115,.035,.105,.32,.31)
      strip(.39,.086,.159,.307,.36);strip(.592,.078,.166,.235,.21)
    }else{
      strip(.016,.127,.066,.142,.225);strip(.107,.155,.083,.162,.292)
      strip(.145,.16,.081,.166,.091);strip(.171,.163,.082,.162,.228)
    }
    const fingers=raptor?7:6
    for(let j=0;j<fingers;j++){
      const f=j/fingers,t=(j+1)/fingers
      const base=raptor?.592:.171,y=raptor?.078:.163,lead=raptor?.166:.082,w=raptor?.235:.162
      const tip=base+(raptor?.217:.143)*(.96-.50*f*f-.38*Math.abs(.29-f))
      const z=lead-w*f-(raptor?.08:.009+.029*f)
      const u=point(base,y-.012*f,lead-w*f,.163),v=point(base,y-.012*t,lead-w*t,.14)
      const m=point(tip,y-.018,z,.064),n=point(tip-.021,y-.024,z-w/fingers,.085)
      idx.push(u,v,m,m,v,n)
    }
    if(raptor){
      const u=point(0,0,-.189,.24),v=point(.071,0,-.14,.28),m=point(.151,0,-.481,.12),n=point(0,0,-.397,.14)
      idx.push(u,v,m,m,n,u)
    }
  }
  if(raptor){
    // Keel, breast and projecting head seen from below.
    let last
    for(const [z,r,y] of [[-.27,.006,.0],[-.12,.056,.0],[.075,.082,.0],[.146,.054,.018],[.205,.039,.026],[.258,.004,.004]]){
      const ring=p.length/3
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,s=Math.sin(a),t=Math.cos(a)
        p.push(s*r,y+t*r,z);norm.push(s,t,0);uv.push(.75,.92);c.push(.094,.061,.038)
        if(last!==undefined){
          const j=(i+1)%6
          idx.push(last+i,last+j,ring+j,last+i,ring+j,ring+i)
        }
      }
      last=ring
    }
  }
  return append(g,p,uv,c,idx,norm)
}
// Short curving Bos indicus horns, broad horn sheaths darkening at the tips.
function horns(g){
  const p=[],uv=[],c=[],idx=[],norm=[]
  for(const side of [-1,1]){
    for(let i=0;i<=4;i++){
      const t=i/4,r=.047*(1.-t*.98),brightness=.057+.31*Math.sin((t+.2)*2.92)
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3,x=Math.cos(a),z=Math.sin(a),u=p.length/3
        p.push(side*(.067+.2*t-.03*t*t+r*x),1.545+.198*t*t+.028*t-r*x*.44,1.024+.09*t*t+r*z)
        norm.push(side*x,-x*.44,z);uv.push(.72,.92);c.push(brightness,brightness*.85,brightness*.69)
        if(i){const v=j===5?u-5:u+1;idx.push(u-6,v-6,v,v,u,u-6)}
      }
    }
  }
  return append(g,p,uv,c,idx,norm)
}
function append(g,p,uv,c,idx,norm){
  const k=g?.attributes.position.count??0
  const out=new T.BufferGeometry()
  for(const [name,a,d] of [['position',p,3],['normal',norm,3],['color',c,3],['uv',uv,2]]){
    const data=new Float32Array(k*d+a.length)
    if(k)data.set(g.attributes[name].array)
    data.set(a,k*d)
    out.setAttribute(name,new T.BufferAttribute(data,d))
  }
  const base=g?.index.count??0,index=new Uint16Array(base+idx.length)
  if(base)index.set(g.index.array)
  for(let i=0;i<idx.length;i++)index[base+i]=idx[i]+k
  out.setIndex(new T.BufferAttribute(index,1))
  return out
}
// A single outer nap on close models. The surplus V coordinate tags
// the second skin without adding a vertex channel to either batch.
function nap(g){
  const {position,uv,color,normal}=g.attributes
  const st=uv.array.slice()
  for(let i=1;i<st.length;i+=2)st[i]++
  return append(g,position.array,st,color.array,g.index.array,normal.array)
}
// Soft contact remains in the shade of the temples. Reuse the pose
// palette so the ellipse follows each curled body, even during a turn.
function contacts(scene,palette){
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{...terrainUniforms,palette:{value:palette}},
    vertexShader:terrainVertex+`
      uniform vec4 palette[144];
      varying vec2 q;
      varying float power;
      void main(){
        int i=gl_InstanceID*4;
        vec4 p=palette[i],a=palette[i+1],m=palette[i+3];
        float lie=palette[i+2].w;
        if(isOrthographic||a.z>3.||a.z==3.&&p.y>.3||distance(cameraPosition.xz,p.xz)>16.){gl_Position=vec4(2.);return;}
        bool cow=a.z==1.;
        q=position.xy;
        vec2 r=cow?vec2(.74,1.55):a.z==3.?vec2(.31,.33):vec2(.34+.17*lie,.69-.18*lie);
        vec2 loc=vec2(q.x,-q.y)*r;
        if(a.z==0.)loc.x+=lie*.15;
        p.xz+=mat2(a.x,-a.y,a.y,a.x)*loc*p.w;
        p.y+=.024;
        power=(.32+.49*(lie+m.x))*m.w;
        gl_Position=projectionMatrix*viewMatrix*vec4(drape(p.xyz),1.);
      }`,
    fragmentShader:`varying vec2 q;varying float power;
    void main(){gl_FragColor=vec4(0.,0.,0.,power*(1.-smoothstep(.04,1.,dot(q,q))));}`})
  mat.allowOverride=false
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(2,2),mat,MAX)
  mesh.visible=mesh.frustumCulled=false
  scene.add(mesh)
  return mesh
}
export function animalRenderer(scene,models,lit,small){
  const art=models['animal-valley'].scene,parts={},palette=new Float32Array(MAX*16)
  let map
  art.traverse(o=>{if(o.isMesh){deinterleaveGeometry(o.geometry);parts[o.name]=o.geometry;map=o.material.map}})
  map.anisotropy=4
  parts.kite0=wings(null,true)
  parts.cow0=horns(parts.cow0);parts.cow1=horns(parts.cow1)
  if(!small&&(globalThis.galliLevel??2)===2){
    // A piece of fruit in the muzzle, folded to a point when empty.
    const fruit=new T.SphereGeometry(.03,8,5),{position,normal}=fruit.attributes
    const c=[],uv=[]
    for(let i=0;i<position.count;i++){
      c.push(.89,.29+.18*normal.getY(i),.019);uv.push(-.25,.93)
    }
    parts.monkey1=append(parts.monkey1,position.array,uv,c,fruit.index.array,normal.array)
  }
  const capacity=small?20000:60000
  const batch=new T.BufferGeometry(),cols=['position','normal','color','uv','slot']
  for(const key of cols){
    const d=key==='uv'?2:key==='slot'?1:3
    batch.setAttribute(key,new T.BufferAttribute(new Float32Array(capacity*d),d).setUsage(T.DynamicDrawUsage))
  }
  batch.setIndex(new T.BufferAttribute(new Uint16Array(capacity*3),1).setUsage(T.DynamicDrawUsage))
  const fibre=!small&&(globalThis.galliLevel??2)===2?fibres():null
  const contact=fibre&&contacts(scene,palette)
  const mesh=new T.Mesh(batch,material(map,lit,palette,false,fibre))
  mesh.name='Valley wildlife';mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.visible=false;scene.add(mesh)
  const batchAttrs=[...Object.values(batch.attributes),batch.index]
  const batchRanges=batchAttrs.map(()=>({start:0,count:0}))
  const flock=Array.from({length:small?1:2},(_,i)=>{
    const g=wings(i&&fibre?nap(parts.pigeon1):parts['pigeon'+i]),n=i?4:small?82:232
    g.setAttribute('flock',new T.InstancedBufferAttribute(new Float32Array(n*4),4))
    const m=new T.InstancedMesh(g,material(map,lit,null,true,fibre),n)
    m.frustumCulled=false;m.matrixAutoUpdate=false;m.visible=false;m.count=0;m.name='Rock doves '+i;scene.add(m)
    return m
  })
  const layout=[],chosen=[],nearest=[]
  const modelsByKind=Object.fromEntries(species.map((kind,id)=>[kind,{id,low:parts[kind+0],high:parts[kind+1]}]))
  if(fibre)for(const kind of ['dog','cow','monkey','goat']){
    const m=modelsByKind[kind]
    m.fur=nap(m.high)
  }
  const cost=g=>g.index.count/3
  return (actors,birds,time)=>{
    let remaining=capacity-(contact?2*actors.length:0),count=0,dirty=false
    for(const f of flock)f.count=0
    // Reserve the complete low-detail population first.
    for(const a of actors)remaining-=cost(modelsByKind[a.kind].low)
    remaining-=birds.length*cost(flock[0].geometry)
    for(const a of actors){
      const {low,high,fur,id}=modelsByKind[a.kind]
      let g=low
      if(high&&a.d2<(a.kind==='cow'?324:100)&&remaining>=cost(high)-cost(g)){
        remaining-=cost(high)-cost(g);g=high
      }
      if(fur&&Q.shader===2&&g===high&&a.d2<36&&remaining>=cost(fur)-cost(g)){
        remaining-=cost(fur)-cost(g);g=fur
      }
      if(layout[count]!==g)dirty=true
      chosen[count]=g
      const i=count*16
      palette[i]=a.x;palette[i+1]=a.y;palette[i+2]=a.z;palette[i+3]=a.scale
      palette[i+4]=Math.cos(a.yaw);palette[i+5]=Math.sin(a.yaw)
      palette[i+6]=id;palette[i+7]=a.coat
      palette[i+8]=time+a.seed;palette[i+9]=a.phase;palette[i+10]=a.move;palette[i+11]=a.lie
      palette[i+12]=a.sit;palette[i+13]=a.gesture;palette[i+14]=a.food??a.call
      palette[i+15]=a.fade??1
      count++
    }
    if(dirty||count!==layout.length){
      let v=0,n=0
      layout.length=count
      for(let j=0;j<count;j++){
        const g=layout[j]=chosen[j],len=g.attributes.position.count
        for(const key of cols){
          const b=batch.attributes[key]
          if(key==='slot')b.array.fill(j,v,v+len)
          else b.array.set(g.attributes[key].array,v*b.itemSize)
        }
        for(let k=0;k<g.index.count;k++)batch.index.array[n++]=g.index.array[k]+v
        v+=len
      }
      batch.setDrawRange(0,n)
      for(let i=0;i<batchAttrs.length;i++){
        const b=batchAttrs[i],r=batchRanges[i]
        r.count=b===batch.index?n:v*b.itemSize
        b.updateRanges[0]=r;b.updateRanges.length=1;b.needsUpdate=true
      }
    }
    if(contact){contact.count=count;contact.visible=count>0}
    mesh.visible=count>0
    const extra=small?0:cost(flock[1].geometry)-cost(flock[0].geometry)
    const limit=small?0:Math.min(4,Math.floor(remaining/extra))
    nearest.length=0
    if(limit)for(const bird of birds){
      const d=bird.d2*(bird.close?.79:1)
      if(d>20)continue
      let i=nearest.length
      while(i>0&&d<nearest[i-1].rank)i--
      if(i>=limit)continue
      for(let j=Math.min(limit-1,nearest.length);j>i;j--)nearest[j]=nearest[j-1]
      bird.rank=d;nearest[i]=bird
    }
    for(const b of birds){
      const close=b.close=nearest.includes(b)
      const f=flock[+close],j=f.count++,s=b.scale,c=Math.cos(b.yaw)*s,r=Math.sin(b.yaw)*s
      // InstancedMesh initializes every slot to identity. Only yaw,
      // uniform scale and translation change, in column-major order.
      const m=f.instanceMatrix.array,i=j*16
      m[i]=c;m[i+2]=-r;m[i+5]=s;m[i+8]=r;m[i+10]=c
      m[i+12]=b.x;m[i+13]=b.y;m[i+14]=b.z
      f.geometry.attributes.flock.setXYZW(j,time+b.seed,b.air,b.gesture,b.coat)
    }
    for(const f of flock){
      f.visible=f.count>0
      if(f.visible){f.geometry.attributes.flock.needsUpdate=true;f.instanceMatrix.needsUpdate=true}
    }
  }
}
