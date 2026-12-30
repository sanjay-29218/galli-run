// Small tools the games share: shapes in one mesh, flat paint on the ground, people to play with.
export function toolkit(ctx,city){
  const {three:T,limbs}=ctx,{people,scene,models,figure,light}=city
  const V=()=>new T.Vector3(),paint=new Map()
  function material(options={}){
    const key=JSON.stringify(options)
    if(!paint.has(key))paint.set(key,light(new T.MeshStandardMaterial({roughness:.85,...options})))
    return paint.get(key)
  }
  // Boxes, bars and balls of one thing, in one mesh with a colour at every corner.
  function shape(){
    const pos=[],nor=[],col=[],idx=[],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=V(),n=V(),c=new T.Color(),one=new T.Vector3(1,1,1)
    const add=(g,x,y,z,colour,rx=0,ry=0,rz=0)=>{
      m.compose(V().set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),one);c.set(colour)
      const a=g.attributes.position,b=g.attributes.normal,from=pos.length/3
      for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(m);n.fromBufferAttribute(b,i).applyQuaternion(q);pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);col.push(c.r,c.g,c.b)}
      const list=g.index?.array??Array.from({length:a.count},(_,i)=>i)
      for(const i of list)idx.push(from+i)
      g.dispose();return api
    }
    const api={
      box:(w,h,d,x,y,z,colour,rx,ry,rz)=>add(new T.BoxGeometry(w,h,d),x,y,z,colour,rx,ry,rz),
      rod:(r,h,x,y,z,colour,rx,ry,rz,r2=r,sides=10)=>add(new T.CylinderGeometry(r2,r,h,sides),x,y,z,colour,rx,ry,rz),
      ball:(r,x,y,z,colour,w=12,h=8)=>add(new T.SphereGeometry(r,w,h),x,y,z,colour),
      // A bar from one point to another.
      bar(a,b,r,colour,sides=6){
        const d=V().set(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=d.length();q.setFromUnitVectors(V().set(0,1,0),d.normalize());e.setFromQuaternion(q)
        return add(new T.CylinderGeometry(r,r,len,sides),(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,colour,e.x,e.y,e.z)
      },
      mesh(options={}){
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx)
        const mesh=new T.Mesh(g,material({vertexColors:true,...options}));mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false
        mesh.matrixAutoUpdate=false;return mesh
      }
    }
    return api
  }
  // The street's own scene never works out where things are: whoever moves one says so.
  function put(mesh,x,y,z,heading=0,rx=0,rz=0){
    mesh.position.set(x,y,z);mesh.rotation.set(rx,Math.PI-heading,rz,'YXZ');mesh.updateMatrix();mesh.matrixWorld.copy(mesh.matrix);mesh.visible=true;return mesh
  }
  const show=(...list)=>{for(const m of list)people.add(m)}
  const hide=(...list)=>{for(const m of list){people.remove(m)}}
  // Free the shapes; the paint is shared and stays.
  const drop=(...list)=>{for(const m of list){people.remove(m);m.geometry?.dispose()}}
  const kinds=['M02','M07','M08','M17','M15','M03','F02','F05','F08','F06','F03','F14']
  const have=k=>!!models[k]
  // Somebody to play with: stands, walks and runs by how fast they are moved, and takes a pose of
  // the arms and legs made by hand on top. They are kept, because a person is costly to dress.
  const cast=[]
  function person(kind,variant=0){
    if(!have(kind))kind=kinds.find(k=>have(k)&&k[0]===kind[0])??kinds.find(have)
    if(!kind)return null
    let p=cast.find(p=>!p.busy&&p.kind===kind&&p.variant===variant)??cast.find(p=>!p.busy&&p.kind===kind)
    if(!p){
      const body=figure(kind,variant),rig=[]
      const bones={};body.rig.traverse(o=>{bones[o.name]=o})
      const arms=limbs(n=>bones['Bip01_'+n]),joints=[...[arms.left,arms.right,...arms.legs].flatMap(l=>[l.upper,l.lower,l.end]),bones.Bip01_Pelvis,bones.Bip01_Spine1]
      for(const j of joints)rig.push([j,j.quaternion.clone()])
      p={...body,kind,variant,arms,rig,bones,hip:bones.Bip01_Pelvis,hipAt:bones.Bip01_Pelvis.position.clone(),posed:false,clip:'',x:0,z:0,h:0,w:{job:null,glance:0,items:[]}}
      cast.push(p);people.add(p.root)
    }
    p.busy=true;p.clip='';p.w.root=p.root;p.w.job=null;return p
  }
  const dismiss=p=>{if(p){p.busy=false;p.root.visible=false}}
  // `move` poses the limbs in the person's own metres: +x to their left, y up, +z ahead.
  function act(p,x,y,z,heading,speed,dt,move,task){
    if(p.posed){for(const [j,q] of p.rig)j.quaternion.copy(q);p.hip.position.copy(p.hipAt);p.posed=false}
    const clip=speed>2.3?'run':speed>.25?'walk':'idle'
    if(clip!==p.clip){p.clip=clip;p.player.play(clip)}
    if(clip!=='idle')p.player.stride(clip,Math.max(.6,speed/(clip==='run'?3.4:1.2)))
    p.put(x,y,z,heading);p.root.visible=true;p.x=x;p.z=z;p.h=heading
    p.pose(dt,0,3,p.w,task??null,performance.now()/1000)
    if(move){
      for(const r of p.rig)r[1].copy(r[0].quaternion)
      p.hipAt.copy(p.hip.position);p.posed=true
      move(p.arms,p);p.bones.Bip01.updateMatrixWorld(true)
    }
    // Skins follow the bones only when told that the actor has moved.
    p.root.userData.wRev=(p.root.userData.wRev|0)+1
  }
  // The player's own arms and legs, for the one frame they are drawn.
  let own=null,ownRoot=null
  function hero(root){
    const body=root.children[0];if(!body)return null
    if(ownRoot!==body){ownRoot=body;own=limbs(n=>root.getObjectByName('Bip01_'+n),body)}
    return own
  }
  const spot=V(),inBody=(body,x,y,z)=>body.localToWorld(spot.set(x,y,z))
  // Flat paint: lines, circles and glows on the ground, made on a canvas.
  function decal(w,d,size,draw,options={}){
    const c=document.createElement('canvas');c.width=size;c.height=Math.round(size*d/w);draw(c.getContext('2d'),c.width,c.height)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const g=new T.PlaneGeometry(w,d,Math.max(1,Math.ceil(w/6)),Math.max(1,Math.ceil(d/6)));g.rotateX(-Math.PI/2)
    const m=new T.Mesh(g,light(new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,...options})))
    m.receiveShadow=true;m.frustumCulled=false;m.matrixAutoUpdate=false;m.renderOrder=2;return m
  }
  return {T,V,light,material,shape,put,show,hide,drop,person,dismiss,act,hero,inBody,decal,kinds,scene,people}
}
export const ease=(t,a,b)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)}
export const clock=t=>{t=Math.max(0,t);return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
