// The air between the eye and the land, shared by the city's last tiles, the hills and the
// snow mountains: dust that lies in the valley, thin air above it, and mist on winter mornings.
// Every far wall of the city runs this too, so it counts its exponentials. Measured straight
// along the ray, so ridges stand behind one another by their real distance.
// Needs horizonTint, skyTop, rainfall, afterDark, mist, damp and solarDir.
export const air=`
#define EARTH_CURVE 6.82e-8
float slab(float a,float b,float height){
  float d=(b-a)/height,k=abs(d)<.01?1.-.5*d:(1.-exp(-d))/d;
  return exp(-a/height)*k;
}
// rgb: light added on the way. a: share of the land's own light that arrives.
vec4 airBetween(float top,float dist,vec3 view,vec3 haze,float hush){
  float a=max(cameraPosition.y,-60.),b=max(top,-420.);
  float dust=smoothstep(.05,-.55,solarDir.x)*smoothstep(-.02,.2,solarDir.y)*(1.-damp);
  float washed=max(0.,damp-rainfall),thick=max(rainfall,mist);
  float low=(6.6e-5*(1.+.6*dust)*(1.-.35*washed)+4.2e-4*rainfall+2.4e-3*mist*mist)*slab(a,b,mix(270.,900.,thick));
  float high=(5.1e-6*(1.-.3*washed)+4.e-5*thick)*exp(-(a+b)/10400.);
  // Cold air pools over the fields until the sun has warmed them.
  float hour=normalize(vec2(solarDir.x,dot(solarDir.yz,vec2(.465,.885)))).y;
  float dawn=smoothstep(-.2,.0,hour)*(1.-smoothstep(.08,.32,hour))*step(0.,solarDir.x)*(1.-rainfall);
  float pool=0.;
  if(dawn>0.)pool=dawn*hush*2.3e-4*slab(a,b,62.);
  vec3 depth=dist*(vec3(low+pool)*vec3(.93,1.,1.08)+high*vec3(.6,.95,1.5));
  float toward=max(0.,dot(view,solarDir));
  vec3 glow=horizonTint(haze,view)*mix(vec3(1.),vec3(1.12,1.,.86),dust)*(1.+.35*toward*toward*(1.-rainfall));
  // Thin air scatters blue, dust and mist white.
  vec3 thin=mix(glow,skyTop*1.15+.16*haze,.7*(1.-thick));
  glow*=mix(vec3(1.),vec3(.50,.63,.80),(1.-thick)*(1.-dusk));
  vec3 colour=(glow*(low+pool)+thin*high)/max(1e-9,low+pool+high);
  // Rain far off is darker than the sky over it.
  colour*=mix(vec3(1.),vec3(.70,.77,.83),rainfall*smoothstep(1500.,8000.,dist));
  colour*=1.-.5*afterDark;
  vec3 left=exp(-min(depth,vec3(12.)));
  return vec4(colour*(1.-left),dot(left,vec3(.3,.5,.2)));
}
`
