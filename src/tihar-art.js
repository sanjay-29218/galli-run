// Bulbs, clay lamps, marigold heads, distant bulbs and sparks share a point atlas.
// One world-space diameter for each, with a small minimum for unresolved lights.
export const vertex=`
attribute vec3 lamp;
uniform float time,night,sight,fade,pixels,reach;
varying vec4 tint;
varying vec2 shape;
vec3 dye(float c){
  return c<1.?vec3(1.,.48,.115):c<2.?vec3(1.,.073,.028):
    c<3.?vec3(.06,.68,.38):c<4.?vec3(.12,.34,1.):
    c<5.?vec3(1.,.146,.225):vec3(1.,.73,.38);
}
void main(){
  vec4 eye=modelViewMatrix*vec4(drape(position),1.);
  float d=length(eye.xyz),k=lamp.x;
  float zoom=pixels*projectionMatrix[1][1]*.5/max(.1,-eye.z);
  float a=fade*(1.-smoothstep(.57,1.,d/sight));
  float phase=lamp.z;
  vec3 c=dye(lamp.y);
  float size=.43;
  if(k<3.)a*=1.-smoothstep(reach*.61,reach,d);
  if(k==2.){
    size=.118;
    c=mix(vec3(.95,.19,.012),vec3(1.,.55,.035),lamp.y)*(.95-.46*night);
    a*=1.-smoothstep(17.,34.,d);
  }else{
    if(k==1.){
      size=.71;
      c=vec3(1.,.39,.054)*(1.+.15*sin(phase+time*14.)+.09*sin(time*23.+phase));
      a*=1.-smoothstep(24.,49.,d);
    }else if(k==3.){
      a*=smoothstep(reach*.47,reach*.83,d);
      size=1.28;
    }else if(k>=4.){
      a*=phase*smoothstep(105.,165.,d);
      size=k==4.?2.4:52.;
    }
    c*=mix(.64,1.15,night);
    if(k==0.||k==3.)c*=.91+.16*sin(time*2.1+phase)+.08*sin(time*3.9-phase);
  }
  gl_PointSize=clamp(size*zoom,k==3.?5.:k==4.?6.:3.,180.);
  shape=vec2(k,min(1.,size*zoom/gl_PointSize));
  tint=vec4(c,a);
  gl_Position=a<.003?vec4(2.,2.,2.,1.):projectionMatrix*eye;
}`
export const fragment=`
varying vec4 tint;
varying vec2 shape;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=dot(p,p),k=shape.x;
  if(r>1.)discard;
  if(k==5.){
    gl_FragColor=vec4(tint.rgb,tint.a*.37*exp(-5.*r));
    return;
  }
  if(k==2.){
    float petal=sin(atan(p.y,p.x)*11.+8.*r);
    float a=1.-smoothstep(.67,.94,r+.11*petal);
    gl_FragColor=vec4(tint.rgb*(1.-.46*r+.13*petal-.19*p.y),tint.a*a);
    return;
  }
  if(k==1.){
    vec2 q=vec2(p.x,(p.y-.16)*2.35);
    if(dot(q,q)<.058&&p.y>.118){
      gl_FragColor=vec4(mix(vec3(.17,.038,.015),vec3(.88,.23,.025),1.-smoothstep(.12,.19,p.y)),tint.a);
      return;
    }
  }
  float core=k==1.?dot(p*vec2(1.45,.61),p*vec2(1.45,.61)):r;
  float width=mix(.17,.022,shape.y);
  float hot=1.-smoothstep(width*.15,width,core);
  float halo=exp(-r*5.)*.19+exp(-r*24.)*.38;
  gl_FragColor=vec4(tint.rgb*(1.+hot*3.6)+hot*vec3(.44,.21,.055),tint.a*min(1.,hot+halo));
}`

// A pair of stamped feet leads inwards from a powdered lotus.
export function powder(){
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=384
  const c=canvas.getContext('2d')
  function oval(x,y,w,h,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
  }
  const white='#ffe6bb'
  for(let j=0;j<5;j++){
    c.save();c.translate(128+(j%2?11:-11),116-j*23);c.rotate(j%2?-.18:.18)
    oval(0,1,5,9,white);oval(0,-5,7,5,'#ed4429')
    for(let i=-2;i<=2;i++)oval(i*3,-12+Math.abs(i),1.4,1.7,white)
    c.restore()
  }
  c.translate(128,256)
  oval(0,0,109,109,'#b92e29')
  for(let i=0;i<12;i++){
    c.rotate(Math.PI/6)
    oval(0,73,21,44,white);oval(0,73,18,40,['#e52f66','#009e96','#e96916'][i%3])
    oval(0,64,8,25,'#ffca32');oval(0,97,4,4,white)
    oval(30,109,4,4,white)
  }
  oval(0,0,42,42,white);oval(0,0,37,37,'#ae1157')
  for(let i=0;i<8;i++){c.rotate(Math.PI/4);oval(0,21,6,14,'#ffb712')}
  oval(0,0,12,12,white)
  return canvas
}
export const matVertex=`
attribute vec3 mark;
uniform float fade;
varying vec3 v;
varying float strength;
void main(){
  vec4 eye=modelViewMatrix*vec4(drape(position),1.);
  strength=fade*(1.-smoothstep(21.,38.,length(eye.xyz)));
  v=mark;
  gl_Position=projectionMatrix*eye;
}`
export const matFragment=`
uniform sampler2D art;
uniform float night,time;
varying vec3 v;
varying float strength;
void main(){
  if(v.z<.5){
    vec4 c=texture2D(art,v.xy);
    gl_FragColor=vec4(c.rgb*(.88-.46*night),c.a*strength*.94);
  }else{
    vec2 p=v.xy*2.-1.;
    float a=exp(-4.*dot(p,p))*(.17+.22*night)*(.94+.06*sin(time*13.+v.z));
    gl_FragColor=vec4(1.,.284,.028,strength*a);
  }
}`
