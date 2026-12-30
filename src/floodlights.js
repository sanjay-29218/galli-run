import {ShaderMaterial,Vector4} from 'three'
import {cityMaterial} from './quality-shaders.js'
import {sites} from './landmarks/index.js'
import {places} from './places/index.js'

// A place keeps its own uniform across near/far rebuilds. Share all texture,
// weather and shadow uniforms and the same compiled city program.
const focus={
  'Swayambhunath':[2,17],'Boudhanath':[3,32],'Dharahara':[4,16],
  'Narayanhiti Palace Museum':[5,106,894,-974],'Singha Durbar':[6,112,1488,892],
  'TU International Cricket Ground, Kirtipur':[7,104],'Dasharath Rangasala':[7,134,580,1217],'Rani Pokhari':[8,16],
  'Pashupatinath':[9,65],'Siddha Pokhari':[0,0],'Tribhuvan International Airport':[0,0]
}
/*city*/// Pokhara's lakeside is lit by its own lamps (`flood:[0,0]` on the place).
/*end*/const profile=p=>focus[p.name]??/*city*/p.flood??/*end*/[1,Math.min(p.radius,112)]
export function floodMaterial(base,p){
  const [kind,r,x=p.at[0],z=p.at[1]]=profile(p)
  if(!kind||!base.isShaderMaterial)return base
  const {vertexShader,fragmentShader,side,defines,uniforms}=base
  return cityMaterial(new ShaderMaterial({vertexShader,fragmentShader,side,defines,
    uniforms:{...uniforms,monument:{value:new Vector4(x,z,r,kind)}}}))
}

// Local spill shares the blue channel of the street light field with the
// building materials, so the paving, wet reflections and passing people agree.
const courts=[
  ...sites.map(([x,z],i)=>[x,z,[16,9,10,13,16,7,8,4,6][i]??7]),
  ...places.flatMap(p=>{
    const [k,r,x=p.at[0],z=p.at[1]]=profile(p)
    return k?[[x,z,Math.min(26,r*.72)]]:[]
  }),
  [1574,3588,9],[1568,3607,7],[1574,3634,8],[1591,3578,7],[1596,3560,7],
  [1594,3624,7],[1590,3650,7],[1565,3666,6]
]
export function floodPools(ctx,stamp,at){
  for(const [x,z,r] of courts){
    if(Math.abs(x-at.x)>225||Math.abs(z-at.y)>225)continue
    const size=Math.min(13,r*.97)
    ctx.globalAlpha=.39
    const n=Math.max(8,Math.ceil(.89*r))
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n
      ctx.drawImage(stamp,256+(x-at.x+r*Math.sin(a))*4/3-size,256+(z-at.y+r*Math.cos(a))*4/3-size,size*2,size*2)
    }
  }
}

// Linear incident light, before surface albedo and aerial extinction.
// Tall volumes have dedicated crown lights. Paving gets only the local field.
export const floodShader=`
uniform vec4 monument;
vec3 flood(vec3 p,vec3 n,float id){
  float k=monument.w,h=p.y;
  if(id==44.||id==62.||id==63.)return vec3(0.);
  // Hanuman Dhoka and Asan are part of ordinary city batches. Restrict
  // the extra light to the surveyed landmark footprints.
  if(k<.5){
    if(h<.21||p.x< -350.||p.x>420.||p.z< -175.||p.z>332.)return vec3(0.);
    float reach=0.;
    ${sites.map(([x,z],i)=>{
      const radius=[22,11,13,15,23,6,7,3.3,10][i]??7
      return `reach=max(reach,1.-smoothstep(${(radius*.67).toFixed(2)},${radius.toFixed(2)},distance(p.xz,vec2(${x.toFixed(2)},${z.toFixed(2)}))));`
    }).join('\n')}
    if(reach<=0.)return vec3(0.);
    float side=.53+.47*dot(n,vec3(-.55,-.7,.45));
    float pools=.68+.32*cos(dot(p.xz,vec2(1.27,.83)));
    vec3 tint=id==42.?vec3(.94,.8,.59):vec3(1.,.52,.18);
    return tint*reach*side*pools*(.33+exp(-h*.085)+.72*float(id==32.||id==56.));
  }
  vec2 q=p.xz-monument.xy;
  float r=length(q),rad=monument.z;
  float coverage=1.-smoothstep(.73,1.22,r/rad);
  float face=.55+.45*dot(n,vec3(-.49,-.67,.55));
  float gilt=float(id==32.||id==56.);
  float lobes=.5+.5*cos(dot(q,vec2(.79,.31)))*cos(dot(q,vec2(.23,.86)));
  if(k==2.||k==3.){
    if(k==2.)h-=77.;
    if(h<-.05)return vec3(0.);
    float dome=k==2.?8.4:17.2;
    float lateral=dot(n.xz,vec2(.85,.48));
    float white=.61+.27*lateral+.17*lobes-.24*max(0.,n.y);
    float cone=1.-smoothstep(dome,dome*3.3,h);
    float key=mix(.12,white,cone)+.65*gilt;
    return vec3(1.,.82,.61)*coverage*key*smoothstep(.0,.8,h);
  }
  if(k==4.){
    float crown=smoothstep(57.,64.,h)*(1.-smoothstep(68.,73.,h));
    return coverage*(vec3(.47,.42,.32)*(.32+.68*face)*(.29+.71*exp(-h*.076))+
      vec3(1.95,.28,.036)*crown*(.5+face));
  }
  if(k==7.)return vec3(.53,.63,.78)*coverage*(.37+.49*max(n.y,0.)+.3*lobes);
  if(k==9.)h=max(0.,h-7.);
  float vertical=1.-smoothstep(.38,.96,n.y);
  float lift=(.19+.81*vertical)*smoothstep(.03,1.05,h);
  float power=(.14+1.21*lobes)*(.21+.79*face)*(.19+.81*exp(-h*.104));
  vec3 warmth=vec3(1.,.54,.22);
  if(k==5.)warmth=vec3(.93,.65,.4);
  if(k==6.)warmth=vec3(.83,.74,.58);
  if(k==8.)warmth=vec3(1.68,.91,.46);
  if(id>=27.&&id<=31.)power*=1.56;
  return warmth*coverage*lift*(power+gilt*(.44+.58*face));
}`
