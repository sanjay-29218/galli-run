// Rubber on the road and furrows in the dirt: one ring of quads, oldest overwritten first,
// one draw, uploaded only where something was added.
export const LIFE=55
export function tyreMarks(T,{terrainVertex,terrainUniforms,time,level,small}){
  const N=small?240:640,g=new T.BufferGeometry()
  const at=new Float32Array(N*12),ink=new Float32Array(N*12),faces=new Uint16Array(N*6)
  for(let i=0;i<N;i++)faces.set([0,1,2,2,1,3].map(n=>n+i*4),i*6)
  const position=new T.BufferAttribute(at,3),mark=new T.BufferAttribute(ink,3)
  g.setAttribute('position',position);g.setAttribute('mark',mark);g.setIndex(new T.BufferAttribute(faces,1))
  const mat=new T.ShaderMaterial({uniforms:{...terrainUniforms,time},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`attribute vec3 mark;varying vec4 v;uniform float time;${terrainVertex}
      void main(){
        float age=time-mark.y;
        // Not drawn yet, or worn away: collapse it.
        v=vec4(abs(mark.x)*(1.-smoothstep(${(LIFE*.5).toFixed(1)},${LIFE.toFixed(1)},age)),mark.z,sign(mark.x),position.x+position.z);
        vec3 p=drape(position);
        gl_Position=v.x>.002?projectionMatrix*viewMatrix*vec4(p,1.):vec4(0.,0.,2.,1.);
        gl_Position.z-=nearer(.05)*gl_Position.w;
      }`,
    fragmentShader:`varying vec4 v;
      void main(){
        // Four ribs of the tread, softer to the edges.
        float u=v.y,edge=smoothstep(0.,.16,u)*smoothstep(1.,.84,u),rib=.72+.28*step(.22,fract(u*4.));
        gl_FragColor=vec4(v.z>0.?vec3(.018,.017,.019):vec3(.10,.066,.038),v.x*edge*rib);
      }`})
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.visible=false;mesh.renderOrder=1;mesh.name='tyre-marks'
  let next=0,last=-1e9
  const ends=Array.from({length:4},()=>({on:false,x:0,z:0,ax:0,az:0,bx:0,bz:0}))
  // Wheel `i` at (x,z) presses this hard; `soft` ground takes a furrow instead of rubber.
  function lay(i,x,z,width,power,soft,now){
    const e=ends[i]
    if(power<.06){e.on=false;return}
    const dx=x-e.x,dz=z-e.z,d=Math.hypot(dx,dz)
    if(!e.on||d>2.5){e.on=true;e.fresh=true;e.x=x;e.z=z;return}
    if(d<.2)return
    const nx=-dz/d*width/2,nz=dx/d*width/2,ax=x+nx,az=z+nz,bx=x-nx,bz=z-nz
    if(e.fresh){e.ax=e.x+nx;e.az=e.z+nz;e.bx=e.x-nx;e.bz=e.z-nz;e.fresh=false}
    const o=next*12,points=[e.ax,e.az,e.bx,e.bz,ax,az,bx,bz]
    for(let j=0;j<4;j++){
      const u=points[2*j],v=points[2*j+1]
      at[o+3*j]=u;at[o+3*j+1]=level(u,v)+.013;at[o+3*j+2]=v
      ink[o+3*j]=soft?-power*.55:power*.62;ink[o+3*j+1]=now;ink[o+3*j+2]=j&1
    }
    position.addUpdateRange(o,12);mark.addUpdateRange(o,12);position.needsUpdate=mark.needsUpdate=true
    next=(next+1)%N;last=now
    e.x=x;e.z=z;e.ax=ax;e.az=az;e.bx=bx;e.bz=bz
  }
  mesh.onAfterRender=()=>{position.clearUpdateRanges();mark.clearUpdateRanges()}
  return {mesh,lay,lift(){for(const e of ends)e.on=false},tick(now){mesh.visible=now-last<LIFE},get laid(){return next}}
}
