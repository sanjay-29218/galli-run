import * as T from 'three'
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
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`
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
    // The brisket, dewlap and belly cross both symmetry planes. Never
    // give adjacent points there opposite limb phases.
    float limb=smoothstep(.0,.104,abs(z))*smoothstep(.003,.066,abs(p.x)/h);
    float leg=(1.-smoothstep(.114,.49,y))*(1.-tail)*mix(1.,limb,smoothstep(.135,.318,y));
    float head=smoothstep(.205,.385,z)*smoothstep(.37,.66,y);
    float stride=cow?1.38:dog?.89:.758;
    // Diagonal trot or four-beat lateral sequence. During stance the toe
    // travels backwards exactly as fast as the root advances.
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
    // Folding rear hocks under the haunch, front paws stretched forward.
    float fold=mix(sit+lie,lie,front);
    float rest=lie+sit*(1.-smoothstep(-.27,.17,z));
    float drop=cow?.577:.288;
    float folded=max(p.y-drop,p.y*.123);
    p.y=mix(p.y,folded,rest);
    p.z+=leg*fold*(cow?.34:.198)*mix(1.,cow?-.82:1.,front);
    p.x+=leg*fold*sign(p.x)*.046;
    if(dog){
      // Narrow the ruff, lengthen the muzzle and soften the ear tips.
      p.x*=1.-.122*smoothstep(.18,.4,z)*smoothstep(.39,.7,y);
      p.z+=.026*smoothstep(.43,.54,z);
      p.y-=.029*smoothstep(.89,1.,y);
      float scratch=gesture*(1.-front)*side*leg;
      p.y+=scratch*(.255+.034*sin(t*29.));
      p.z+=scratch*(.37+.033*cos(t*29.));
      p.x+=scratch*.073;
      p.x+=gesture*head*.079;
      // Curve the spine around the sleeping dog's belly.
      float bend=lie*4.84;
      float a=bend*p.z;
      if(bend>.001){
        p.xz=vec2((1.-cos(a))/bend,sin(a)/bend)+p.x*vec2(cos(a),-sin(a));
        n.xz=turn(-a)*n.xz;
      }
      p.y=max(.006*lie,p.y-lie*head*(.149+.037*smoothstep(.404,.515,z)));
      p.y-=tail*lie*.014;
      p.x+=tail*(1.-lie)*(.137*mix(sin(t*4.+z*6.),sin(t*7.+z*6.),move)+.044);
      p.y+=tail*(1.-lie)*(.063*sin(t*2.1)-sit*.046);
    }else if(cow){
      float bull=step(1.5,axis.w);
      p.x*=1.+bull*.13*smoothstep(.4,.67,y);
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
    // Seated macaque. Reach, comb through the fur, then tuck for a bound.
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
    p.z+=move*feet*.081*sin(phase*6.283+side*3.14159);
    p.y+=move*feet*.055*max(0.,cos(phase*6.283+side*3.14159));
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
    p.z+=move*.071*sin(phase*6.283+side*3.14159)*(1.-smoothstep(.02,.12,p.y));
    p.y+=move*.043*abs(sin(phase*6.283))*(1.-smoothstep(.02,.12,p.y));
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
    else c*=vec3(.83,.84,.86);
  }else if(k>2.5&&k<3.5){
    float face=smoothstep(.3,.406,bind.y)*smoothstep(.039,.095,bind.z);
    c=mix(mix(c*vec3(.83,.88,.96),vec3(lum)*vec3(.99,1.,1.08),.48),c*.88,face);
  }else if(k>9.)c*=.63+.56*v;
  if(k<3.5)c*=hair;
  diffuseColor.rgb=c*(.61+.39*smoothstep(.0,k<1.5?.36:.095,bind.y));
`
function material(map,lit,palette,birds){
  const m=receiveCityShadows(new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide}),lit)
  // The city's actor depth pass normally replaces the material, which would
  // lose the palette transform. Retain our vertex animation in that pass.
  m.allowOverride=false
  m.customProgramCacheKey=()=>birds?'valley-flock':'valley-fauna'
  const city=m.onBeforeCompile
  m.onBeforeCompile=s=>{
    city(s)
    s.uniforms.palette={value:palette}
    s.vertexShader=shared+(birds?plumage:body)+s.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 placed=position; pose(placed,objectNormal);')
      .replace('#include <begin_vertex>','vec3 transformed=placed;')
    s.fragmentShader=shared+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+paint)
      .replace('void main() {',`void main() {
        if(coverage<.999&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))>coverage)discard;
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
  out.setIndex([...(g?.index.array??[]),...idx.map(i=>i+k)])
  return out
}
export function animalRenderer(scene,models,lit,small){
  const art=models['animal-valley'].scene,parts={},palette=new Float32Array(MAX*16)
  let map
  art.traverse(o=>{if(o.isMesh){deinterleaveGeometry(o.geometry);parts[o.name]=o.geometry;map=o.material.map}})
  map.anisotropy=4
  parts.kite0=wings(null,true)
  parts.cow0=horns(parts.cow0);parts.cow1=horns(parts.cow1)
  const capacity=small?20000:60000
  const batch=new T.BufferGeometry(),cols=['position','normal','color','uv','slot']
  for(const key of cols){
    const d=key==='uv'?2:key==='slot'?1:3
    batch.setAttribute(key,new T.BufferAttribute(new Float32Array(capacity*d),d).setUsage(T.DynamicDrawUsage))
  }
  batch.setIndex(new T.BufferAttribute(new Uint16Array(capacity*3),1).setUsage(T.DynamicDrawUsage))
  const mesh=new T.Mesh(batch,material(map,lit,palette,false))
  mesh.name='Valley wildlife';mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.visible=false;scene.add(mesh)
  const batchAttrs=[...Object.values(batch.attributes),batch.index]
  const batchRanges=batchAttrs.map(()=>({start:0,count:0}))
  const flock=Array.from({length:small?1:2},(_,i)=>{
    const g=wings(parts['pigeon'+i]),n=i?4:small?82:232
    g.setAttribute('flock',new T.InstancedBufferAttribute(new Float32Array(n*4),4))
    const m=new T.InstancedMesh(g,material(map,lit,null,true),n)
    m.frustumCulled=false;m.matrixAutoUpdate=false;m.visible=false;m.count=0;m.name='Rock doves '+i;scene.add(m)
    return m
  })
  const layout=[],chosen=[],nearest=[]
  const modelsByKind=Object.fromEntries(species.map((kind,id)=>[kind,{id,low:parts[kind+0],high:parts[kind+1]}]))
  const cost=g=>g.index.count/3
  return (actors,birds,time)=>{
    let remaining=capacity,count=0,dirty=false
    for(const f of flock)f.count=0
    // Reserve the complete low-detail population first.
    for(const a of actors)remaining-=cost(modelsByKind[a.kind].low)
    remaining-=birds.length*cost(flock[0].geometry)
    for(const a of actors){
      const {low,high,id}=modelsByKind[a.kind]
      let g=low
      if(high&&a.d2<(a.kind==='cow'?324:100)&&remaining>=cost(high)-cost(g)){
        remaining-=cost(high)-cost(g);g=high
      }
      if(layout[count]!==g)dirty=true
      chosen[count]=g
      const i=count*16
      palette[i]=a.x;palette[i+1]=a.y;palette[i+2]=a.z;palette[i+3]=a.scale
      palette[i+4]=Math.cos(a.yaw);palette[i+5]=Math.sin(a.yaw)
      palette[i+6]=id;palette[i+7]=a.coat
      palette[i+8]=time+a.seed;palette[i+9]=a.phase;palette[i+10]=a.move;palette[i+11]=a.lie
      palette[i+12]=a.sit;palette[i+13]=a.gesture;palette[i+14]=a.call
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
