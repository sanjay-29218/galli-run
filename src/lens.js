// Keeps the view of the player free: whatever stands between the lens and the
// player dissolves in a tube around the line of sight.
export const LENS=`
uniform vec4 lens;
bool inWay(vec3 p,float noise){
  if(lens.w<=0.)return false;
  vec3 way=lens.xyz-cameraPosition,d=p-cameraPosition;
  float len=length(way),along=dot(d,way)/max(len,.01);
  if(along>len-lens.w)return false;
  float off=length(d-way/max(len,.01)*max(along,0.));
  return smoothstep(1.5,.75,off)>noise;
}
// Vehicles are wide and close.
bool tooClose(vec3 p,float noise){
  // The 161 m recycling boundary includes the longest coach overhang.
  vec2 offset=p.xz-lens.xz;
  if(smoothstep(140.*140.,155.*155.,dot(offset,offset))>noise)return true;
  if(lens.w<=0.)return false;
  vec3 way=lens.xyz-cameraPosition,d=p-cameraPosition;
  float len=length(way),along=dot(d,way)/max(len,.01);
  if(along>len-lens.w)return false;
  // A cone from the lens to the player, so a car alongside stays whole.
  float off=length(d-way/max(len,.01)*max(along,0.)),wide=.55+1.35*clamp(along/max(len,.01),0.,1.);
  return smoothstep(wide,wide*.6,off)>noise;
}`

// A wall can retract the chase boom all the way to the boot. Stay above
// the roof (including the coach rack and truck load) as the gap closes.
// A mapped lintel still limits the camera from above.
export function overRoof(k,d,up,ceiling){
  const gap=d-k.length*.5
  const tight=Math.max(0,Math.min(1,(3-gap)/3))
  const roof=k.height+(k.length>6?.52:.21)
  return Math.min(ceiling,Math.max(up,roof+.23+tight*1.15))
}
