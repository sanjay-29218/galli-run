// Fit MakeHuman garments to the two sculpted bodies and bind them to the
// game's rigs. Input files and their licences are listed in the README.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'

const {abs,min,max,sign,hypot}=Math
const smooth=(x,a,b)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const V=a=>new T.Vector3(...a)
const text=f=>f.endsWith('.gz')?gunzipSync(readFileSync(f)).toString():readFileSync(f,'utf8')

function obj(file){
  const v=[],uv=[],groups={}
  let g='-'
  for(const line of text(file).split('\n')){
    const a=line.trim().split(/\s+/)
    if(a[0]==='v')v.push(a.slice(1,4).map(Number))
    else if(a[0]==='vt')uv.push(a.slice(1,3).map(Number))
    else if(a[0]==='g')g=a[1]
    else if(a[0]==='f')(groups[g]??=[]).push(a.slice(1).map(k=>k.split('/').slice(0,2).map(b=>b-1)))
  }
  return {v,uv,faces:Object.values(groups).flat(),groups}
}

// HM08 with the study's own ethnic targets. The extra body targets fade out
// at the base of the neck and at the wrists, where the baked skin takes over.
export function body(casting,macro,female,shape){
  const base=obj(casting+'/base.obj')
  const joint=(v,k)=>{
    const ids=base.groups['joint-'+k].flat().map(c=>c[0]),out=[0,0,0]
    for(const i of ids)for(let k=0;k<3;k++)out[k]+=v[i][k]/ids.length
    return out
  }
  const target=(v,file,w)=>{
    for(const line of text(file).split('\n')){
      const a=line.trim().split(/\s+/).map(Number)
      if(a.length===4&&Number.isFinite(a[3]))for(let k=0;k<3;k++)v[a[0]][k]+=w*a[k+1]
    }
  }
  const old=base.v.map(p=>[...p]),sex=female?'female':'male'
  for(const [n,w] of [['asian',.49],['caucasian',.39],['african',.12]])target(old,`${casting}/targets/${n}-${sex}-young.target.gz`,w)
  const fit=old.map(p=>[...p])
  for(const [n,w] of Object.entries(shape))target(fit,`${macro}/${n}.target.gz`,w)
  // Ratios are taken in the space of each body's own joints.
  return {base,old,fit,joint}
}

function garment(file,v){
  const mesh=obj(file.obj),scale=[1,1,1],points=[]
  let live=false
  for(const line of text(file.clo).split('\n')){
    const a=line.trim().split(/\s+/)
    const axis=a[0].match(/^([xyz])_scale$/)
    if(axis){const k='xyz'.indexOf(axis[1]);scale[k]=abs(v[a[1]][k]-v[a[2]][k])/a[3]}
    else if(a[0]==='verts')live=true
    else if(a[0]==='delete_verts')live=false
    else if(live&&/^\d+$/.test(a[0])){
      if(a.length===1)points.push([...v[a[0]]])
      else points.push([0,1,2].map(k=>v[a[0]][k]*a[3]+v[a[1]][k]*a[4]+v[a[2]][k]*a[5]+scale[k]*(a[6+k]??0)))
    }
  }
  if(points.length!==mesh.v.length)throw Error(`${file.clo}: ${points.length} of ${mesh.v.length}`)
  mesh.v=points
  return mesh
}

// Catmull-Clark, with linear texture coordinates and sharp open hems.
function subdivide({v,uv,faces}){
  const out=v.map(()=>[0,0,0]),tex=[...uv],edges=new Map(),count=v.length
  const add=(a,b,w)=>{for(let k=0;k<3;k++)a[k]+=b[k]*w}
  const centre=faces.map(f=>{const c=[0,0,0];for(const [i] of f)add(c,v[i],1/f.length);return c})
  const key=(a,b)=>min(a,b)*count+max(a,b)
  faces.forEach((f,n)=>f.forEach(([i],k)=>{
    const j=f[(k+1)%f.length][0],id=key(i,j)
    if(!edges.has(id))edges.set(id,{i,j,f:[]})
    edges.get(id).f.push(n)
  }))
  const faceSum=v.map(()=>[0,0,0,0]),edgeSum=v.map(()=>[0,0,0,0]),rim=v.map(()=>[0,0,0,0])
  faces.forEach((f,n)=>{for(const [i] of f){add(faceSum[i],centre[n],1);faceSum[i][3]++}})
  for(const e of edges.values()){
    const p=[0,0,0]
    add(p,v[e.i],.5);add(p,v[e.j],.5)
    for(const i of [e.i,e.j]){
      add(edgeSum[i],p,1);edgeSum[i][3]++
      if(e.f.length!==2){add(rim[i],p,1);rim[i][3]++}
    }
    if(e.f.length===2){for(let k=0;k<3;k++)p[k]*=.5;for(const n of e.f)add(p,centre[n],.25)}
    e.at=out.push(p)-1
  }
  v.forEach((p,i)=>{
    const n=edgeSum[i][3]
    if(!n)return
    if(rim[i][3]){add(out[i],p,.5);add(out[i],rim[i],.5/rim[i][3])}
    else{add(out[i],faceSum[i],1/n/faceSum[i][3]);add(out[i],edgeSum[i],2/n/n);add(out[i],p,(n-3)/n)}
  })
  const first=out.length;out.push(...centre)
  const mids=new Map(),result=[]
  const mid=(a,b)=>{
    const id=min(a,b)+','+max(a,b)
    if(!mids.has(id))mids.set(id,tex.push([(uv[a][0]+uv[b][0])/2,(uv[a][1]+uv[b][1])/2])-1)
    return mids.get(id)
  }
  faces.forEach((f,n)=>{
    const c=[0,0];for(const [,t] of f){c[0]+=uv[t][0]/f.length;c[1]+=uv[t][1]/f.length}
    const ct=tex.push(c)-1
    f.forEach(([i,t],k)=>{
      const [j,tj]=f[(k+1)%f.length],[h,th]=f[(k+f.length-1)%f.length]
      result.push([[i,t],[edges.get(key(i,j)).at,mid(t,tj)],[first+n,ct],[edges.get(key(h,i)).at,mid(th,t)]])
    })
  })
  return {v:out,uv:tex,faces:result}
}

export function islands({v,faces}){
  const parent=Int32Array.from(v,(_,i)=>i)
  const find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i}
  for(const f of faces)for(const [i] of f)parent[find(i)]=find(f[0][0])
  const parts=new Map()
  for(const f of faces){
    const k=find(f[0][0])
    if(!parts.has(k))parts.set(k,{faces:[],box:new T.Box3()})
    const p=parts.get(k);p.faces.push(f);for(const [i] of f)p.box.expandByPoint(V(v[i]))
  }
  return [...parts.values()]
}

// The limb and torso mapping used for the baked skin, one point at a time.
export function binder(v,joint,rest,female){
  const j=k=>joint(v,k),B=k=>V(rest[k])
  const [hip,knee,ankle]=['upper-leg','knee','ankle'].map(k=>V(j('l-'+k)))
  const [arm,elbow,hand]=['shoulder','elbow','hand'].map(k=>V(j('l-'+k)))
  const eye=V(j('l-eye')),size=female?.109:.11,focus=B('LEye')
  focus.z+=.004;focus.x=0;eye.x=0
  const turn=(a,b)=>new T.Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize())
  const segment=(u,e,k,h)=>{
    const a=B('L_'+k),b=B('L_'+h),q=turn(e.clone().sub(u),b.clone().sub(a)),s=a.distanceTo(b)/u.distanceTo(e)
    return p=>p.clone().sub(u).applyQuaternion(q).multiplyScalar(s).add(a)
  }
  const top=segment(arm,elbow,'UpperArm','Forearm'),low=segment(elbow,hand,'Forearm','Hand')
  const upper=segment(hip,knee,'Thigh','Calf'),lower=segment(knee,ankle,'Calf','Foot')
  const footTurn=turn(V(j('l-foot-2')).sub(ankle),B('L_Toe0').sub(B('L_Foot')))
  const along=(p,o,u)=>p.clone().sub(o).dot(u.clone().normalize())
  return point=>{
    const s=point[0]>0?1:-1,q=V([abs(point[0]),point[1],point[2]]),a=q.x,y=q.y,z=q.z,w={}
    const put=(k,x)=>{if(x>0)w[(s>0?'L_':'R_')+k]=x}
    const fore=smooth(along(q,elbow,hand.clone().sub(arm)),-.72,.71)
    const wrist=smooth(along(q,hand,hand.clone().sub(elbow)),-.35,.3)
    let m=smooth(a,arm.x-.37,arm.x+.43)*smooth(y,hip.y-1.5,hip.y-.5)
    m*=smooth(a-arm.x+.32*(y-arm.y),-.3,.28)
    m=max(m,smooth(a,elbow.x-.32,elbow.x+.28))
    const arms=top(q).lerp(low(q),fore)
    put('Hand',m*wrist);put('Forearm',m*(1-wrist)*fore);put('UpperArm',m*(1-wrist)*(1-fore))
    const legs=(1-m)*(1-smooth(y,hip.y-.69,hip.y+.84))
    const calf=1-smooth(y,knee.y-.53,knee.y+.59),shoe=1-smooth(y,ankle.y-.12,ankle.y+.55)
    put('Thigh',legs*(1-calf));put('Calf',legs*calf*(1-shoe));put('Foot',legs*shoe)
    const foot=q.clone().sub(ankle).applyQuaternion(footTurn).multiplyScalar(size).add(B('L_Foot'))
    const leg=upper(q).lerp(lower(q),calf).lerp(foot,shoe)
    const spine=(y-hip.y)/(arm.y-hip.y),centre=min(1,max(0,spine))
    const chest=V([a*size,rest.Pelvis[1]+spine*(rest.L_UpperArm[1]-rest.Pelvis[1]),(z-hip.z-(arm.z-hip.z)*centre)*size+centre*rest.L_UpperArm[2]])
    const head=smooth(y,eye.y-1.51,eye.y-1.02),face=q.clone().sub(eye).multiplyScalar(size).add(focus)
    const trunk=chest.lerp(face,head),fixed=(1-m)-legs
    const neck=smooth(y,eye.y-1.84,eye.y-1.29)
    w.Head=fixed*head;w.Neck=fixed*(1-head)*neck
    const back=fixed*(1-head)*(1-neck),t=min(3,max(0,spine*3.8))
    ;['Pelvis','Spine','Spine1','Spine2'].forEach((n,k)=>w[n]=back*max(0,1-abs(t-k)))
    const p=trunk.multiplyScalar(fixed).addScaledVector(arms,m).addScaledVector(leg,legs)
    p.x*=s
    const four=Object.entries(w).filter(e=>e[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=four.reduce((n,e)=>n+e[1],0)
    return {p,w:four.map(([k,x])=>[k,x/sum]),arm:m,leg:legs}
  }
}

// Triangles in 3 cm cells. Rays here never reach further than 5 cm.
function cells(pos,index){
  const cell=.03,grid=new Map(),key=(x,y,z)=>x+64*(y+128*z),at=n=>Math.floor(n/cell)
  const P=i=>V([pos[3*i],pos[3*i+1],pos[3*i+2]]),tris=[]
  for(let i=0;i<index.length;i+=3){
    const t=[index[i],index[i+1],index[i+2]].map(P),box=new T.Box3().setFromPoints(t);tris.push(t)
    for(let x=at(box.min.x);x<=at(box.max.x);x++)for(let y=at(box.min.y);y<=at(box.max.y);y++)for(let z=at(box.min.z);z<=at(box.max.z);z++){
      const k=key(x,y,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(tris.length-1)
    }
  }
  return (p,reach)=>{
    const near=new Set()
    for(let x=at(p.x-reach);x<=at(p.x+reach);x++)for(let y=at(p.y-reach);y<=at(p.y+reach);y++)for(let z=at(p.z-reach);z<=at(p.z+reach);z++)
      for(const t of grid.get(key(x,y,z))??[])near.add(t)
    return Array.from(near,t=>tris[t])
  }
}
const hit=V([0,0,0])
function cast(ray,triangles,reach){
  let best=reach
  for(const t of triangles)if(ray.intersectTriangle(...t,false,hit))best=min(best,hit.distanceTo(ray.origin))
  return best
}
export function shade(pos,normal,index,rays=14,reach=.05){
  const near=cells(pos,index),out=new Uint8Array(pos.length/3),ray=new T.Ray(),z=V([0,0,1]),q=new T.Quaternion(),cache=new Map()
  const flat=Array.from({length:rays},(_,i)=>{const r=Math.sqrt((i+.5)/rays),a=2.399963*i;return V([r*Math.cos(a),r*Math.sin(a),Math.sqrt(1-r*r)])})
  for(let i=0;i<out.length;i++){
    const p=V([pos[3*i],pos[3*i+1],pos[3*i+2]]),id=p.toArray().map(n=>Math.round(n*1e5)).join()
    if(cache.has(id)){out[i]=cache.get(id);continue}
    const n=V([normal[3*i],normal[3*i+1],normal[3*i+2]]).normalize()
    q.setFromUnitVectors(z,n);ray.origin.copy(p).addScaledVector(n,.0009)
    const list=near(ray.origin,reach);let sum=0
    for(const d of flat){ray.direction.copy(d).applyQuaternion(q);const r=cast(ray,list,reach);if(r<reach)sum+=1-r/reach}
    const value=Math.round(255*max(.5,1-.95*sum/rays));out[i]=value;cache.set(id,value)
  }
  return out
}
// Is a point on an inner layer under cloth? Look outwards from just behind it.
export function under(pos,index,inside=.022,reach=.05){
  const near=cells(pos,index),ray=new T.Ray()
  return (p,n)=>{
    ray.direction.copy(n).normalize();ray.origin.copy(p).addScaledVector(ray.direction,-inside)
    return cast(ray,near(ray.origin,reach),reach)<reach
  }
}

// Combine fitted pieces: {obj, clo, side of the atlas, region, levels of smoothing, keep(island), cull(corners), shape(point)}
// Take cloth in towards the bones of the arm, or towards the spine.
export function taper(rest,p,arm,sleeve,trunk){
  const s=sign(p.x)||1,q=V([abs(p.x),p.y,p.z]),line=[rest.L_UpperArm,rest.L_Forearm,rest.L_Hand].map(V),near=V([0,0,0]),c=V([0,0,0])
  let best=9,along=0
  for(let i=0;i<2;i++){
    const l=new T.Line3(line[i],line[i+1]),t=l.closestPointToPointParameter(q,true);l.at(t,c)
    if(c.distanceTo(q)<best){best=c.distanceTo(q);near.copy(c);along=i+t}
  }
  const body=V([q.x*trunk[0],q.y,(q.z+.012)*trunk[1]-.012])
  q.lerp(near,1-sleeve[0]-(sleeve[1]-sleeve[0])*along/2)
  q.lerp(body,1-arm)
  p.set(q.x*s,q.y,q.z)
}
// Trouser legs keep their crease lines while the tube closes on the bones.
export function leg(rest,p,k){
  const s=sign(p.x)||1,[hip,knee,foot]=[rest.L_Thigh,rest.L_Calf,rest.L_Foot].map(V)
  const [a,b]=p.y>knee.y?[knee,hip]:[foot,knee],t=(p.y-a.y)/(b.y-a.y)
  const c=V([a.x+(b.x-a.x)*t,p.y,a.z+(b.z-a.z)*t]),up=smooth(p.y,hip.y-.34,hip.y-.13)
  c.x*=1-up;c.z*=1-up
  p.x=s*(c.x+(abs(p.x)-c.x)*(k+(.93-k)*up));p.z=c.z+(p.z-c.z)*(k+(.93-k)*up)
}
export function dress(shape,rest,female,pieces){
  const to=binder(shape.fit,shape.joint,rest,female)
  const pos=[],uv=[],ids=[],weights=[],region=[],index=[],normals=[],prints=[],plain=[]
  const bones=['Pelvis','Spine','Spine1','Spine2','Neck','Head',...['UpperArm','Forearm','Hand','Thigh','Calf','Foot'].flatMap(k=>['L_'+k,'R_'+k])]
  let hidden
  for(const piece of pieces){
    let mesh=garment(piece,shape.fit)
    const kept=islands(mesh).filter(piece.keep??(()=>true))
    mesh.faces=kept.flatMap(k=>k.faces)
    for(let i=0;i<piece.levels;i++)mesh=subdivide(mesh)
    const bound=mesh.v.map(p=>{const b=to(p);piece.shape?.(b.p,b,p);return b})
    const n=mesh.v.map(()=>V([0,0,0])),split=new Map(),tri=[]
    const e=V([0,0,0]),f=V([0,0,0])
    for(const face of mesh.faces){
      const c=face.map(([i])=>bound[i].p)
      if(piece.cull?.(c))continue
      const m=e.copy(c[2]).sub(c[0]).cross(f.copy(c[3]??c[0]).sub(c[1])).clone()
      for(const [i] of face)n[i].add(m)
      for(let k=2;k<face.length;k++)tri.push(face[0],face[k-1],face[k])
    }
    // Drop the waistband and belt loops well inside the shirt or jacket.
    if(piece.inner){
      const over=mesh.v.map((_,i)=>bound[i].p.y>piece.inner&&hidden(bound[i].p,n[i]))
      const keep=[];for(let k=0;k<tri.length;k+=3)if(!over[tri[k][0]]||!over[tri[k+1][0]]||!over[tri[k+2][0]])keep.push(tri[k],tri[k+1],tri[k+2])
      tri.splice(0,tri.length,...keep)
    }
    const side=piece.side,print=(prints[side]??=[])
    for(let k=0;k<tri.length;k+=3){const t=[0,1,2].map(j=>mesh.uv[tri[k+j][1]]);print.push(t);if(piece.region===128)plain.push(t)}
    for(const [i,t] of tri){
      const key=i+','+t
      if(!split.has(key)){
        split.set(key,pos.length/3)
        const b=bound[i],[u,w]=mesh.uv[t]
        pos.push(...b.p.toArray());normals.push(...n[i].normalize().toArray())
        uv.push((side+u)/2,w)
        const four=[0,1,2,3].map(k=>b.w[k]??['Pelvis',0]),q=four.map(k=>Math.round(k[1]*255))
        q[0]+=255-q.reduce((a,b)=>a+b)
        ids.push(...four.map(k=>bones.indexOf(k[0])));weights.push(...q)
        region.push(typeof piece.region==='function'?piece.region(mesh.uv[t],b.p,mesh.v[i]):piece.region)
      }
      index.push(split.get(key))
    }
    hidden=under(pos,index)
  }
  return {bones,prints,plain,hidden:(p,n)=>hidden(p,n),position:Float32Array.from(pos),uv:Uint16Array.from(uv,n=>Math.round(65535*min(1,max(0,n)))),
    skinIndex:Uint8Array.from(ids),skinWeight:Uint8Array.from(weights),normal:Float32Array.from(normals),
    region:Uint8Array.from(region),index:Uint32Array.from(index),shade:shade(pos,normals,index,process.env.DRAFT?3:14)}
}
// How far the slimmer body moved a point of the baked skin.
export function shift(shape,rest,female){
  const a=binder(shape.old,shape.joint,rest,female),b=binder(shape.fit,shape.joint,rest,female)
  const near=shape.old.map((p,i)=>[a(p).p,b(shape.fit[i]).p]).filter(([p])=>p.y>1.2&&abs(p.x)<.26)
  return p=>{
    const best=near.map(([o,f])=>[o.distanceToSquared(p),o,f]).sort((x,y)=>x[0]-y[0]).slice(0,6)
    const d=V([0,0,0]);let sum=0
    for(const [r,o,f] of best){const w=1/(r+1e-7);sum+=w;d.addScaledVector(f,w).addScaledVector(o,-w)}
    return d.multiplyScalar(1/sum)
  }
}
