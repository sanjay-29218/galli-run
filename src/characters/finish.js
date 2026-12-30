// Pigment and cut are uniforms, including the fit under a helmet. Switching a
// swatch changes neither the shader key nor the shared GLB or its morph targets.
import {Color,Vector4} from 'three'
const tones=[[.48,.33,.26],[.72,.58,.51],[1,1,1],[1.13,1.15,1.12],[1.29,1.4,1.44]]
const threads=[0x983041,0x2b3a34,0x216968,0xb27232,0x425d86,0x724363]
export function finish(woman){
  const colour=()=>({value:new Color()}),options=()=>({value:new Vector4()})
  const u={pigment:colour(),hairInk:colour(),irisInk:colour(),jacketInk:colour(),denimInk:colour(),shoeInk:colour(),features:options(),cut:options()}
  function change(p){
    u.pigment.value.setRGB(...tones[p.skin])
    u.hairInk.value.set([0x1b1713,0x291b13,0x3b2617,0x542916][p.tint])
    u.irisInk.value.set([0x422818,0x663b23,0x67502c][p.eyes])
    u.jacketInk.value.set(threads[p.coat])
    u.denimInk.value.set([0x303f58,0x282932,0x5b6250,0x866a56][p.trousers])
    u.shoeInk.value.set([0xe1d9ca,0x353338,0x853633][p.shoes])
    u.features.value.set([0,1,-1][p.face],p.detail,p.tika,p.top)
    u.cut.value.x=p.hair;u.cut.value.w=p.bag
  }
  return {u,change}
}

// All morph targets stay on the live male head. Only change the jaw width
// when requested and flatten the painted crown under the new hair or a hat.
const shape=`
  vec3 q=position*.93371+vec3(-.00189,.88847,.01119);
  float crown=smoothstep(1.714,1.818,q.y);
  float jaw=(1.-smoothstep(1.565,1.67,q.y))*smoothstep(1.49,1.55,q.y);
  float sides=smoothstep(.071,.098,abs(q.x))*smoothstep(1.663,1.718,q.y);
  transformed.x*=1.+jaw*features.x*.078-.18*crown-.084*sides;
  transformed.y-=crown*(.034+.01*cut.z);
  // The old haircut was part of the skull and made it 26 cm deep.
  transformed.z+=.31*max(0.,-q.z)*smoothstep(1.612,1.685,q.y);
`
const iris=`
  // Radial fibres between the pupil and the limbal ring. The two eyes
  // share the same island and move with the original eye bones.
  float radius=length(cornea);
  float ring=1.-smoothstep(.016,.0185,radius);
  float spokes=texture2D(fibreTex,vec2(atan(cornea.y,cornea.x)*.15915,radius*12.)).r;
  vec3 colour=irisInk*(.34+spokes*.87+.45*smoothstep(-.004,.012,cornea.y));
  colour*=.24+.76*(1.-smoothstep(.013,.016,radius));
  colour=mix(vec3(.004,.002,.002),colour,smoothstep(.006,.0074,radius));
  diffuseColor.rgb=mix(diffuseColor.rgb,colour*lid,ring);
  float spot=length((vMapUv-vec2(.5,.23))/vec2(.008,.011));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.48,.012,.01),features.z*(1.-smoothstep(.73,1.,spot)));
    float beardMask=mix(beard,moustache,step(1.5,features.y));
    diffuseColor.rgb*=1.-step(.5,features.y)*beardMask*(.1+.43*micro*smoothstep(.18,.49,grain.y));
`
export function personalise(shader,look){
  Object.assign(shader.uniforms,look.u)
  shader.vertexShader='uniform vec4 features,cut;\n'+shader.vertexShader
    .replace('#include <skinning_vertex>',shape+'\n#include <skinning_vertex>')
  shader.fragmentShader='uniform vec4 features;uniform vec3 hairInk,irisInk;\n'+shader.fragmentShader
    .replace('vec2(.043,.019)','vec2(.03163,.06717)')
    .replace('vec3 seen=albedo*(pigment.r>1.1?3.4:1.);','vec3 seen=albedo;')
    .replace('diffuseColor.rgb=mix(diffuseColor.rgb,base,.72','base=hairInk*(.39+min(.84,base.r*24.));diffuseColor.rgb=mix(diffuseColor.rgb,base,.72')
    .replace('diffuseColor.rgb*=1.-beard*(.115+.64*micro*smoothstep(.18,.49,grain.y));',iris)
    .replace('outgoingLight+=eye*vec3(.54,.61,.74)',`
      float lightDot=1.-smoothstep(.00065,.0028,length(cornea-vec2(-.005,-.0034)));
      float reflectDot=1.-smoothstep(.0005,.0019,length(cornea-vec2(.007,.004)));
      outgoingLight+=eye*vec3(.61,.72,.81)*(lightDot+.34*reflectDot)*(.43+.57*daylight);
      outgoingLight+=eye*vec3(.19,.22,.27)`)
}
