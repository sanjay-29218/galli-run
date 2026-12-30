// Where the parts of the hill villages and sport sites lie. Pure, and `rise` is always handed in, so the
// game (floors, walls) and the pack of drawings (draw.js) work out the very same places.
export const {PI,cos,sin,abs,max,min,hypot,atan2,floor,round}=Math
export const tau=PI*2
export const frame=([x,z],a=0)=>{const c=cos(a),s=sin(a);return (u,v)=>[x+u*c-v*s,z+u*s+v*c]}
export const back=([x,z],a,p)=>{const c=cos(a),s=sin(a),u=p[0]-x,v=p[1]-z;return [u*c+v*s,v*c-u*s]}
export const rect=(p,w,d,a=0)=>{const P=frame(p,a);return [P(-w/2,-d/2),P(w/2,-d/2),P(w/2,d/2),P(-w/2,d/2)]}
export const hash=n=>{const s=sin(n*127.1+311.7)*43758.5453;return s-floor(s)}
export const PORCH=1.35
// A house: [x,z,width,depth,angle,kind|4 with veranda,seed]; +v is the front, down the hill.
export function house([x,z,w,d,a,k,seed]){
  const kind=k&3,P=frame([x,z],a)
  // At Majhe Pokhari the eaves overhang the bend in Sarangkot Road.
  // Recess the wall and doorway, keeping the mapped roof and uphill edge.
  if(seed===6593&&x===-913.8&&z===-3814.9){
    const [u,v]=P(0,-.85)
    return {x:u,z:v,w,d:d-1.7,a,kind,porch:false,seed,P:frame([u,v],a),storeys:1,roof:{w,d,P,a,kind,seed}}
  }
  return {x,z,w,d,a,kind,porch:!!(k&4),seed,P,storeys:kind===0&&w*d>34?2:1}
}
// It stands plumb: level with its yard, but never dug more than a man's height into the hill.
export function seat(h,rise){
  let hi=-1e9
  for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]])hi=max(hi,rise(...h.P(s*h.w/2,t*h.d/2)))
  return max(rise(...h.P(0,h.d/2+.8))+.2,hi-1.7)
}
// An oval house has straight sides and round ends within the same footprint.
export function outline(h,grow=0,n=7){
  const {w,d,P}=h
  if(h.kind!==1)return [P(-w/2-grow,-d/2-grow),P(w/2+grow,-d/2-grow),P(w/2+grow,d/2+grow),P(-w/2-grow,d/2+grow)]
  const r=d/2,e=w/2-r,out=[]
  for(const s of [1,-1])for(let i=0;i<=n;i++){const t=(i/n-.5)*PI;out.push(P(s*(e+(r+grow)*cos(t)),s*(r+grow)*sin(t)))}
  return out
}
// Bungee: a steel platform hung outside the parapet of the Seti Bridge, seen along the bridge (t) and
// away from it (o). Steps lead from the pavement over the rail.
export function platform(c){
  const at=(t,o)=>[c.x+c.u*t-c.v*o,c.z+c.v*t+c.u*o],edge=c.w/2
  return {at,t:46.4,half:1.35,yaw:atan2(c.v,c.u),heading:atan2(-c.v,-c.u),foot:edge+.12,first:edge+1.42,lip:edge+5.6,high:1.25,steps:5}
}
export const GATE=1.4 // half of the opening in the bridge's mesh
