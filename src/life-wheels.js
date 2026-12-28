// Each gallery is part of its place's ordinary batch. The negative half of
// the packed normal channel is unused. Store wheel id, bearing in thousandths
// of a turn and radius variant as an exactly representable integer there.
export function prayerWheel(b,[x,z],y,r,h){
  const drums=b.drums??=[]
  const index=drums.length
  drums.push({x,z,y:y+h/2,r,h,index,angle:0,speed:0})
  const n=10,step=2*Math.PI/n
  const pt=(i,k)=>[x+r*k*Math.cos(i*step),z+r*k*Math.sin(i*step),
    -(1+index*4096+Math.round(i*100)*4+(k===1?0:k===1.047?1:2))]
  function face(i,j,Y,H,c,k=1,id=56){
    const a=pt(i,k),d=pt(j,k)
    const v=(p,t,u)=>b.data.push(p[0],y+t*h,p[1],(c>>16)/255,((c>>8)&255)/255,(c&255)/255,id,u,t,p[2])
    v(a,Y,0);v(d,Y,.35);v(d,H,.35);v(d,H,.35);v(a,H,0);v(a,Y,0)
  }
  for(let i=0;i<n;i++){
    face(i,i+1,0,1,i%3?0xb77a3a:0x95612d)
    for(const t of [.145,.79])face(i,i+1,t,t+.057,0xe7b654,1.047)
    if(i%2===0)face(i+.05,i+.92,.36,.64,i===0?0x773725:0xf3d5a3,1.041,28)
  }
  b.drum(x,z,y-.063,.026,h+.134,0x9c6033,56,.026,5)
}

const galleries=new Map(),spinning=new Set(),sounds=[]
const cell=(x,z)=>Math.floor(x/2)*65536+Math.floor(z/2)
export function wheelMaterial(skin,batch,place){
  if(!batch.drums||!skin?.isShaderMaterial||skin.uniforms.drumPose)return skin
  const drums=batch.drums,grid=new Map()
  // At most 123 vec4s for Boudha. The street shader needs every texture
  // unit already, so keep this below WebGL2's 256 vertex uniform minimum.
  const size=Math.ceil(drums.length/4)
  const values=new Float32Array(size*4)
  const g={values,grid,centre:place.at,reach:place.radius+3}
  galleries.set(place.name,g)
  for(const d of drums){
    const key=cell(d.x,d.z)
    if(!grid.has(key))grid.set(key,[])
    grid.get(key).push(d)
    d.g=g
  }
  skin.uniforms.drumPose={value:values}
  skin.vertexShader=`uniform vec4 drumPose[${size}];\n`+skin.vertexShader.replace('vP=drape(vP);',`
    if(bend<-.5){
      int code=int(-bend)-1;
      int id=code>>12;
      float angle=drumPose[id>>2][id&3];
      if(angle!=0.){
        float theta=float((code>>2)&1023)*.006283185307;
        float radius=${drums[0].r}*((code&3)==0?1.:(code&3)==1?1.047:1.041);
        vP.xz+=radius*(vec2(cos(theta+angle),sin(theta+angle))-vec2(cos(theta),sin(theta)));
      }
    }
    vP=drape(vP);`)
  return skin
}

let quiet=0
export const wheelSounds=()=>sounds.splice(0)
function nearest(x,z,y,radius){
  let best=null,score=radius*radius
  for(const {grid,centre,reach} of galleries.values()){
    if(Math.abs(x-centre[0])>reach||Math.abs(z-centre[1])>reach)continue
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const row=grid.get(cell(x+i*2,z+j*2))
      if(!row)continue
      for(const d of row){
        if(Math.abs(y-d.y)>.5*d.h+.045)continue
        const r=(x-d.x)**2+(z-d.z)**2
        if(r<score){best=d;score=r}
      }
    }
  }
  return best
}
// Find the wall on the walker's right, within a hand span of a full reach.
// Return a point on the exposed face to the arm solver.
export function wallAt(x,z,y,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const d=nearest(x+.82*c+.12*s,z+.82*s-.12*c,y+1.15,.405)
  if(!d)return
  const u=d.x-x,v=d.z-z,lateral=u*c+v*s
  if(lateral<.47||lateral>d.r+.794)return
  const [a,b]=d.g.centre
  if((x-a)*(-c)-(z-b)*s<=0)return
  return [d.x-d.r*c,d.y,d.z-d.r*s]
}
export function brushWheel(x,y,z){
  const d=nearest(x,z,y,.334)
  if(!d||d.speed>3.4||Math.hypot(x-d.x,z-d.z)>d.r+.126)return
  if(quiet<=0&&d.speed<1&&sounds.length<2){sounds.push(['wheel',d.x,d.z]);quiet=.65}
  d.speed=5.6+.36*(d.index%5)
  spinning.add(d)
}
export function advanceWheels(dt){
  quiet-=dt
  const decay=Math.exp(-dt*1.32)
  for(const d of spinning){
    d.angle+=d.speed*(1-decay)/1.32;d.speed*=decay
    d.g.values[d.index]=d.angle
    if(d.speed<.043){d.speed=0;spinning.delete(d)}
  }
}
