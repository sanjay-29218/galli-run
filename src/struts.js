// Read the axle centres from the actual LOD. A light SUV can wear a
// hatch mesh, and the short van scales the microbus in all three axes.
export function axleRig(geometry){
  const r=geometry.attributes._rig,points=[]
  for(let i=0;i<r.count;i++){
    if(r.getZ(i)<=.001||r.getX(i)===12)continue
    const x=r.getY(i),z=r.getW(i),j=(z>0?0:2)+(x<0?1:0)
    if(!points[j])points[j]={x,z}
    else if(j>=2&&Math.abs(points[j].x-x)>.02){
      // Close-up coaches and lorries have a second pair of rear tyres.
      const outer=Math.abs(points[j].x)>Math.abs(x)
      points[j+2]=outer?{x,z}:points[j]
      if(!outer)points[j]={x,z}
    }
  }
  return points
}
export function fitStruts(T,geometry,limit,heavy=false){
  geometry.userData.axles=axleRig(geometry)
  if(heavy)geometry.setAttribute('twins',new T.InstancedBufferAttribute(new Float32Array(limit*3),3))
  geometry.setAttribute('struts',new T.InstancedBufferAttribute(new Float32Array(limit*4),4))
}
// Instance matrices are YXZ rotation followed by optional model scaling.
// Lift each wheel vertically in world space, leaving contact X/Z fixed.
// The body is free to pitch and roll independently under acceleration.
export function settleWheels(index,geometry,n,matrix){
  if(!index)return
  const levels=geometry.attributes.struts.array,p=geometry.userData.axles,m=matrix.elements
  const twins=geometry.attributes.twins?.array
  if(p[4]&&twins)twins[3*n+2]=(Math.abs(p[4].x)+Math.abs(p[2].x))*.5
  for(let i=0;i<p.length;i++){
    if(!p[i])continue
    const {x,z}=p[i],u=m[12]+m[0]*x+m[8]*z,v=m[14]+m[2]*x+m[10]*z
    const lift=(index.tyreLevel??index.level)(u,v)-m[13]-m[1]*x-m[9]*z
    if(i<4)levels[4*n+i]=lift
    else if(twins)twins[3*n+i-4]=lift
  }
}
export const settleVertex=`
  float lift=_rig.w>0.?(_rig.y<0.?struts.y:struts.x):(_rig.y<0.?struts.w:struts.z);
  #ifdef TWIN_TYRES
  if(_rig.w<0.&&abs(_rig.y)<twins.z)lift=_rig.y<0.?twins.y:twins.x;
  #endif
  vec3 up=vec3(instanceMatrix[0].y,instanceMatrix[1].y,instanceMatrix[2].y);
  transformed+=lift*up/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),
    dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
`
