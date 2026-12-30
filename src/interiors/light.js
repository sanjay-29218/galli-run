// Light in a room: openings to the street as glowing rectangles, tubes and bulbs as points, and what
// the walls throw back. Once in GLSL for the room's surfaces, once here for the people in it.
export const PORTALS=2,LAMPS=4,BOXES=16
const lum=c=>c[0]*.3+c[1]*.6+c[2]*.1
// `sky` is the mean colour of what one sees through the door, linear.
export function lights(p,sky){
  const day=Math.min(1,lum(sky)/.3),portals=[],lamps=[]
  const add=(x,y,w,h,k)=>portals.push({at:[x,y,p.D],n:[0,0,-1],area:w*h,colour:sky.map(c=>c*k)})
  if(!p.door.inner)add(p.door.x,p.door.h*.52,p.door.w,p.door.h*.9,8.5)
  if(p.window)add(p.window.at,p.window.y+p.window.h/2,p.window.w,p.window.h,14)
  // By day the tube is on in the depth of the shop, by night it is all there is.
  for(const [type,x,y,z] of p.lamps)lamps.push({at:[x,y-.06,z],soft:type==='tube'?.55:.3,
    colour:(type==='tube'?[.86,.98,1.02]:[1.25,.74,.36]).map(c=>c*(type==='tube'?1.75:1.55)*(1-.35*day))})
  // The gas ring or the wood fire.
  const fire=p.items.find(i=>i[0]==='chulo')
  if(fire)lamps.push({at:[fire[1],.32,fire[2]+.3],soft:.12,colour:[1.5,.55,.14],fire:true})
  const air=[0,1,2].map(i=>sky[i]*(p.window?.34:.3)+lamps.reduce((s,l)=>s+(l.fire?.02:.115)*l.colour[i],0)*Math.min(1.3,14/(p.W*p.D))+.012)
  return {portals,lamps,air}
}
export function irradiance(l,[x,y,z]){
  const sum=[0,0,0],dir=[0,0,0]
  const add=(dx,dy,dz,c,k)=>{const r=Math.hypot(dx,dy,dz)||1,w=lum(c)*k;for(let i=0;i<3;i++)sum[i]+=c[i]*k;dir[0]+=dx/r*w;dir[1]+=dy/r*w;dir[2]+=dz/r*w}
  for(const q of l.portals){
    const dx=q.at[0]-x,dy=q.at[1]-y,dz=q.at[2]-z,r2=dx*dx+dy*dy+dz*dz
    add(dx,dy,dz,q.colour,q.area*Math.max(0,dz/Math.sqrt(r2))/(q.area+3.14*r2))
  }
  for(const q of l.lamps){
    const dx=q.at[0]-x,dy=q.at[1]-y,dz=q.at[2]-z
    add(dx,dy,dz,q.colour,1/(q.soft+dx*dx+dy*dy+dz*dz))
  }
  const n=Math.hypot(...dir)||1
  return {direct:sum,dir:dir.map(v=>v/n),air:l.air,total:lum(sum)+lum(l.air)}
}
export const glsl=`
uniform vec3 roomAt,roomSize,roomAir;
uniform vec4 portalAt[${PORTALS}],lampAt[${LAMPS}],boxAt[${BOXES}],boxUp[${BOXES}];
uniform vec3 portalCol[${PORTALS}],lampCol[${LAMPS}];
vec3 roomLight(vec3 w,vec3 n){
  vec3 p=w-roomAt,l=vec3(0.);
  for(int i=0;i<${PORTALS};i++){
    vec3 d=portalAt[i].xyz-p;float r2=max(.02,dot(d,d));vec3 r=d*inversesqrt(r2);
    l+=portalCol[i]*portalAt[i].w*max(0.,r.z)*max(0.,.16+.84*dot(n,r))/(portalAt[i].w+3.14*r2);
  }
  for(int i=0;i<${LAMPS};i++){
    vec3 d=lampAt[i].xyz-p;float r2=dot(d,d);
    l+=lampCol[i]*max(0.,.14+.86*dot(n,d*inversesqrt(max(.0004,r2))))/(lampAt[i].w+r2);
  }
  // What stands on the floor keeps light from the floor and the wall beside it.
  float ao=1.;
  for(int i=0;i<${BOXES};i++){
    vec2 q=abs(p.xz-boxAt[i].xy)-boxAt[i].zw;
    float away=length(max(q,0.))+min(max(q.x,q.y),0.),over=boxUp[i].y-p.y;
    if(over>.03)ao*=1.-(1.-smoothstep(-.12,.08+.42*min(1.,over),away))*exp(-1.6*max(0.,boxUp[i].x-p.y))*(.22+.36*max(0.,n.y));
  }
  // Corners.
  vec3 e=min(p,roomSize-p),k=.74+.26*smoothstep(vec3(0.),vec3(.5),e);
  k=mix(k,vec3(1.),abs(n));
  ao*=k.x*k.y*k.z;
  return (l*mix(ao,1.,.25)+roomAir*(.86+.2*n.y)*ao);
}`
