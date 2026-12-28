import {marketNear} from './dressing.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {receiveCityShadows} from './sunlight.js'
import {TILE} from './valley.js'
import {bridge,clear} from './streets-edge.js'
import {meshContext} from './streets-mesh.js'

const REACH=62,CELL=32,empty=[]
const cellKey=(i,j)=>i*65536+j
// [model, weight, half-length along street, half-depth toward kerb,
// collision radius, visible cap, local Z offset of footprint centre].
// Bounds include the projecting tray, vehicle wheels and canopy.
const STREET=[
  ['scooter',9,.95,.36,.5,9],['moto',7,1.03,.36,.5,8],['cargo',5,1.08,.36,.5,6],['cycle',4,1.04,.32,.4,5],
  ['cart',5,1.71,.9,.95,4],['cloth',8,1,.54,.75,7,-.139],['pottery',4,.96,.66,.75,3,.257],
  ['fruit',6,.33,.23,.36,12],['sack',7,.24,.17,.3,14],['pots',4,1.87,.51,.7,4,.454],['flowers',5,.27,.32,.3,12]
]
const RIDES=['cycle','scooter','cargo','moto'],LOOSE=['fruit','sack','pots','flowers']

// Merge a model into at most two draws: textured surfaces and plain colours.
function flatten(gltf,uniforms){
  const groups=new Map()
  gltf.scene.updateMatrixWorld(true)
  gltf.scene.traverse(o=>{
    if(!o.isMesh)return
    const m=o.material,key=m.map?m.map.uuid:'plain'
    const g=new T.BufferGeometry(),src=o.geometry,n=src.attributes.position.count
    const read=(name,size)=>{
      const out=new Float32Array(n*size),a=src.attributes[name]
      if(a)for(let i=0;i<n;i++)for(let k=0;k<size;k++)out[i*size+k]=a.getComponent(i,k)
      return new T.BufferAttribute(out,size)
    }
    g.setAttribute('position',read('position',3));g.setAttribute('normal',read('normal',3));g.setAttribute('uv',read('uv',2))
    // Some props carry their paint per vertex on top of the texture.
    const color=new Float32Array(n*3),paint=src.attributes.color,base=m.color.toArray()
    for(let i=0;i<n;i++)for(let k=0;k<3;k++)color[i*3+k]=base[k]*(paint?paint.getComponent(i,k):1)
    g.setAttribute('color',new T.BufferAttribute(color,3))
    g.setIndex(src.index?Array.from(src.index.array):[...Array(n).keys()])
    g.applyMatrix4(o.matrixWorld)
    if(!groups.has(key))groups.set(key,{map:m.map,cut:false,parts:[]})
    const group=groups.get(key);group.parts.push(g);group.cut||=m.alphaTest>0||m.transparent
  })
  return [...groups.values()].map(({map,cut,parts})=>{
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:cut?.4:0,side:cut?T.DoubleSide:T.FrontSide})
    return {geometry:mergeGeometries(parts),material:receiveCityShadows(mat,uniforms)}
  })
}
function random(seed){
  let s=seed*2654435761>>>0
  return ()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
}
// Street furniture stands where the mapped walls leave room beside the lane, so
// it never moves or blocks an OpenStreetMap street.
function layout(data,index,start){
  const cells=new Map()
  // Open concourses and playing fields can contain OSM footways. A place
  // can reserve the space without making it impassable to the player.
  const reserved=index.places.filter(p=>p.noStreetProps)
  const blocked=(x,z,r)=>index.raised(x,z)!==null||reserved.some(p=>p.noStreetProps(x,z,r))
  const near=(x,z,r)=>{
    if(marketNear(x,z,null,r))return true
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
      for(const s of cells.get(cellKey((Math.floor(x/CELL)+i),(Math.floor(z/CELL)+j)))??empty)if(Math.hypot(s.x-x,s.z-z)<r+s.r)return true
    return false
  }
  const add=s=>{const k=cellKey(Math.floor(s.x/CELL),Math.floor(s.z/CELL));if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s)}
  // A choice of bikes waits beside the start.
  for(const [name,ahead,side,turn] of [['moto',3.5,-.7,.45],['cycle',4.6,-2.3,.45]]){
    const a=-1.07,x=start[0]+Math.sin(a)*ahead+Math.cos(a)*side,z=start[1]-Math.cos(a)*ahead+Math.sin(a)*side
    if(!blocked(x,z,.7)&&!index.inside(x,z,.7))add({name,x,z,r:.5,turn:Math.PI-a+turn,scale:1,y:index.level(x,z)})
  }
  const total=STREET.reduce((n,s)=>n+s[1],0)
  const done=new Set()
  const ctx=meshContext(index,data)
  // Check the whole oriented footprint against every nearby segment. A
  // footway or service road can be nearer than the main carriageway.
  function obstructs(x,z,ux,uz,w,t,paved){
    return index.nearest(x,z,l=>{
      const X=x-l.a[0],Z=z-l.a[1],p=Math.max(0,Math.min(1,(X*l.dx+Z*l.dz)/l.d2))
      const dx=X-p*l.dx,dz=Z-p*l.dz,d2=dx*dx+dz*dz
      // Leave the central 2.2 m of narrow lanes clear. At junctions,
      // alley props must also stay off the intersecting pavement.
      const limit=l.k>=2||l.w>=6?l.w/2+(paved?.78:2.04):1.1
      if(d2<=limit*limit)return true
      return d2<limit*Math.sqrt(d2)+w*Math.abs(dx*ux+dz*uz)+t*Math.abs(dx*uz-dz*ux)
    })
  }
  // Only the 2.04 m pavers in streets-edge have space outside the 18 cm
  // kerb and 60 cm setback. Test the same 3.2 m sections as the mesh,
  // skipping bridges, mitred ends, medians and shared service verges.
  function pavement(f,s,side,w){
    const {l,d,r,at}=f,n=Math.ceil(d/3.2)
    if(l.k<2||l.way===side||bridge(f,index))return false
    if(s-w<Math.abs(f.start.m)*(r+2.04)||s+w>d-Math.abs(f.end.m)*(r+2.04))return false
    for(let i=Math.floor((s-w)*n/d);i<=Math.floor((s+w)*n/d);i++){
      const m=(i+.5)*d/n
      if(!clear(index,at(m,side*(r+.16)),.14)||!clear(index,at(m,side*(r+1.05)),1.02))return false
      if(l.way){
        const service=index.nearest(...at(m,side*r),a=>a!==l&&a.way&&a.k>=2&&
          (a.a[0]-l.a[0])*(-f.v*side)+(a.a[1]-l.a[1])*f.u*side>r&&
          (a.dx*f.u+a.dz*f.v)*a.way*l.way>.96*Math.sqrt(a.d2))
        if(service&&service.d-service.lane.w*.5<4.25)return false
      }
    }
    return true
  }
  function fill(ti,tj){
    const tag=ti+','+tj
    if(done.has(tag))return
    done.add(tag)
    for(const lane of index.lanesIn(ti,tj)){
      if(lane.w<2||lane.k<2&&lane.w>=6)continue
      const next=random(lane.id+11),d=Math.sqrt(lane.d2),ux=lane.dx/d,uz=lane.dz/d
      const paved=lane.k>=2
      for(let at=1.2+next()*3;at<d-1;at+=paved?4+next()*9:1.5+next()*3.6){
        const side=next()<.5?-1:1,nx=-uz*side,nz=ux*side
        let roll=next()*total,item=STREET[0]
        for(const s of STREET){item=s;roll-=s[1];if(roll<0)break}
        const [name,,half,depth,r,,offset=0]=item
        const bike=RIDES.includes(name),scale=name==='fruit'||name==='sack'?1+next()*.25:1
        const w=half*scale,t=depth*scale
        const turn=Math.atan2(-nx,-nz)+(bike?(next()<.5?-1:1)*Math.PI/2:0)
        function stand(s){
          const x0=lane.a[0]+ux*s,z0=lane.a[1]+uz*s
          let gap
          if(paved){
            if(2*t>1.21||!pavement(ctx.get(lane),s,side,w))return false
            gap=lane.w*.5+2.01-t
          }else{
            // Stop at a wall, never use the end of the search as a wall.
            gap=1.11+t
            while(gap<6.2&&!index.inside(x0+nx*gap,z0+nz*gap,t+.06))gap+=.15
            if(gap>=6.2||gap<1.25+t)return false
            gap-=.15
          }
          const x=x0+nx*gap,z=z0+nz*gap
          if(blocked(x,z,w)||near(x,z,w+.08)||obstructs(x,z,ux,uz,w,t,paved))return false
          for(const k of [-w,0,w])if(index.inside(x+ux*k,z+uz*k,t+.02)||index.wet(x+ux*k,z+uz*k))return false
          add({name,x,z,r,turn,scale,offset,y:paved?.156:index.level(x,z)})
          return true
        }
        if(stand(at)&&!paved&&(name==='sack'||name==='fruit'||name==='flowers')&&next()<.75)
          stand(at+(r*2+.16)*(next()<.5?-1:1))
      }
    }
  }
  return {cells,add,around(x,z,r){for(let i=Math.floor((x-r)/TILE);i<=Math.floor((x+r)/TILE);i++)for(let j=Math.floor((z-r)/TILE);j<=Math.floor((z+r)/TILE);j++)fill(i,j)},
    async aroundAsync(x,z,r,pace){for(let i=Math.floor((x-r)/TILE);i<=Math.floor((x+r)/TILE);i++)for(let j=Math.floor((z-r)/TILE);j<=Math.floor((z+r)/TILE);j++){fill(i,j);await pace()}}}
}
export async function propsAsync(scene,models,uniforms,data,index,small,pace,focus){
  const flattened={}
  for(const s of STREET){
    const name=s[0]
    flattened[name]=flatten(models[name],uniforms)
    await pace()
  }
  const api=props(scene,models,uniforms,data,index,small,flattened)
  if(focus)await api.warm(focus,pace)
  return api
}
export function props(scene,models,uniforms,data,index,small,flattened=null){
  const {cells,add,around:prepare,aroundAsync}=layout(data,index,data.nodes[data.stops[0]]),kinds={},flying=[]
  for(const [name,cap] of [...STREET.map(s=>[s[0],s[5]])]){
    const max=small?Math.ceil(cap*.6):cap
    kinds[name]={max,meshes:(flattened?flattened[name]:flatten(models[name],uniforms)).map(({geometry,material})=>{
      const mesh=new T.InstancedMesh(geometry,material,max)
      mesh.count=0;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;scene.add(mesh);return mesh
    })}
  }
  const last=[Infinity,Infinity],m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),v=new T.Vector3(),k=new T.Vector3()
  // Returns true when the set changed, so the cached shadow map can follow.
  const update=(p,dt)=>{
    const landed=tumble(dt)
    if(flying.length)fill(p)
    if(landed)last[0]=Infinity
    if(Math.hypot(last[0]-p[0],last[1]-p[1])<7)return false
    last[0]=p[0];last[1]=p[1];prepare(p[0],p[1],REACH+8);fill(p)
    return true
  }
  const vendors=[]
  function fill(p){
    vendors.length=0
    const found=[],n=Math.ceil(REACH/CELL),i0=Math.floor(p[0]/CELL),j0=Math.floor(p[1]/CELL)
    for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const s of cells.get(cellKey((i0+i),(j0+j)))??empty){
      const d=Math.hypot(s.x-p[0],s.z-p[1])
      if(d<REACH)found.push([d,s])
    }
    found.sort((a,b)=>a[0]-b[0])
    for(const kind of Object.values(kinds))kind.n=0
    for(const [,s] of found){
      const kind=kinds[s.name]
      if(kind.n>=kind.max)continue
      if(!s.fly&&!s.q&&!RIDES.includes(s.name)&&s.name!=='sack')vendors.push(s)
      const rotation=s.q??q.setFromAxisAngle(up,s.turn)
      v.set(s.x,s.y,s.z)
      if(s.offset)v.add(k.set(0,0,-s.offset*s.scale).applyQuaternion(rotation))
      m.compose(v,rotation,k.setScalar(s.scale))
      for(const mesh of kind.meshes)mesh.setMatrixAt(kind.n,m)
      kind.n++
    }
    for(const kind of Object.values(kinds))for(const mesh of kind.meshes){mesh.count=kind.n;mesh.visible=kind.n>0;mesh.instanceMatrix.needsUpdate=true}
  }
  function drop(s){const list=cells.get(cellKey(Math.floor(s.x/CELL),Math.floor(s.z/CELL)));list?.splice(list.indexOf(s),1)}
  // Everything within reach, nearest first.
  function around(x,z,reach,names){
    const out=[],i0=Math.floor(x/CELL),j0=Math.floor(z/CELL)
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const s of cells.get(cellKey((i0+i),(j0+j)))??empty){
      const d=Math.hypot(s.x-x,s.z-z)
      if(d<reach+s.r&&names.includes(s.name))out.push([d,s])
    }
    return out.sort((a,b)=>a[0]-b[0]).map(o=>o[1])
  }
  const ride=(x,z)=>around(x,z,1.5,RIDES)[0]??null
  function take(s){drop(s);last[0]=Infinity}
  function park(name,x,z,turn,fallen=0){
    const item={name,x,z,r:.5,turn,scale:1,y:index.level(x,z)}
    if(fallen){
      item.q=new T.Quaternion().setFromAxisAngle(up,turn)
      item.fly={lean:-Math.sign(fallen),time:0,ground:item.y}
      item.fallen=true;flying.push(item)
    }
    add(item);last[0]=Infinity
  }
  // Send light things flying when a bike runs into them.
  function smash(x,z,vx,vz){
    let hits=0
    for(const s of around(x,z,.42,LOOSE)){
      if(s.fly||flying.length>=18)continue
      const speed=Math.hypot(vx,vz),out=Math.atan2(s.x-x,s.z-z)+(Math.random()-.5)*.6
      s.q??=new T.Quaternion().setFromAxisAngle(up,s.turn)
      s.fly={x:vx*.62+Math.sin(out)*speed*.3,y:1.6+speed*.17+Math.random(),z:vz*.62+Math.cos(out)*speed*.3,axis:new T.Vector3(vz,0,-vx).normalize().applyAxisAngle(up,(Math.random()-.5)*1.6),spin:3+speed*.7,time:0}
      flying.push(s);hits++
    }
    return hits
  }
  function move(s,x,z){drop(s);s.x=x;s.z=z;add(s)}
  // A car pushes parked bikes aside, and knocks them over at speed.
  function shove({pos:[x,z],heading,course=heading,v},{length,width}){
    const fx=Math.sin(heading),fz=-Math.cos(heading),l=length/2+.22,w=width/2+.22,seen=new Set()
    let hits=0
    for(const k of [-.62,0,.62])for(const s of around(x+fx*l*k,z+fz*l*k,l*.5+w,RIDES)){
      if(seen.has(s)||s.fly)continue
      seen.add(s)
      const dx=s.x-x,dz=s.z-z,a=dx*fx+dz*fz,b=dz*fx-dx*fz
      if(Math.abs(a)>=l||Math.abs(b)>=w)continue
      const side=b<0?-1:1,speed=Math.abs(v)
      if(speed>4&&flying.length<18){
        const vx=Math.sin(course)*v,vz=-Math.cos(course)*v
        s.q??=new T.Quaternion().setFromAxisAngle(up,s.turn)
        s.fly={x:vx*.55-fz*side*speed*.22,y:.9+speed*.05,z:vz*.55+fx*side*speed*.22,axis:new T.Vector3(vz,0,-vx).normalize().applyAxisAngle(up,side*.8),spin:1.6+speed*.12,time:0}
        flying.push(s);hits++
      }else{
        // The shorter way out: off the bumper or past a flank.
        const end=(a<0?-l:l)-a,flank=side*w-b,along=Math.abs(end)<Math.abs(flank)
        for(const first of [along,!along]){
          const p=first?s.x+fx*end:s.x-fz*flank,q=first?s.z+fz*end:s.z+fx*flank
          if(index.inside(p,q,s.r*.7))continue
          move(s,p,q);last[0]=Infinity;break
        }
      }
    }
    return hits
  }
  const spin=new T.Quaternion(),fallAngle=new T.Euler()
  function tumble(dt){
    let landed=false
    for(let i=flying.length-1;i>=0;i--){
      const s=flying[i],f=s.fly
      if(f.lean){
        const t=f.time+=dt,k=Math.min(1,t/.37),bounce=Math.max(0,1-(t-.37)/.34)*Math.abs(Math.sin(Math.max(0,t-.37)*18))
        const tilt=1.38*k*k-.21*bounce
        s.q.setFromEuler(fallAngle.set(0,s.turn+f.lean*.24*k,tilt*f.lean,'YXZ'))
        s.y=f.ground+(s.name==='cycle'?.12:.21)*Math.sin(tilt)+.08*bounce
        if(t>.71){s.fly=null;flying.splice(i,1);landed=true}
        continue
      }
      f.y-=11*dt;f.time+=dt
      const x=s.x+f.x*dt,z=s.z+f.z*dt
      if(index.inside(x,z,s.r*.7)){f.x*=-.4;f.z*=-.4}else{
        const home=cellKey(Math.floor(s.x/CELL),Math.floor(s.z/CELL))!==cellKey(Math.floor(x/CELL),Math.floor(z/CELL))
        if(home)drop(s)
        s.x=x;s.z=z
        if(home)add(s)
      }
      s.y+=f.y*dt
      s.q.premultiply(spin.setFromAxisAngle(f.axis,-f.spin*dt)).normalize()
      const floor=index.level(s.x,s.z)+s.r*.25
      if(s.y<floor){
        s.y=floor;f.y=Math.abs(f.y)*.34;f.x*=.62;f.z*=.62;f.spin*=.55
        if(f.y<.7||f.time>4){s.fly=null;flying.splice(i,1);landed=true}
      }
    }
    return landed
  }
  // Things standing within arm's reach of a point: [x, z, radius].
  function near(x,z,riding){
    const out=[],i0=Math.floor(x/CELL),j0=Math.floor(z/CELL)
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const s of cells.get(cellKey((i0+i),(j0+j)))??empty){
      if(riding&&LOOSE.includes(s.name)||riding==='car'&&RIDES.includes(s.name)||s.fly)continue
      const r=s.r*.85
      if((s.x-x)**2+(s.z-z)**2<(r+1)**2)out.push([s.x,s.z,r])
    }
    marketNear(x,z,out)
    return out
  }
  function clutterHit(x,z,pad){
    const i0=Math.floor(x/CELL),j0=Math.floor(z/CELL)
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const list=cells.get(cellKey(i0+i,j0+j))
      if(!list)continue
      for(let k=0;k<list.length;k++){
        const s=list[k]
        if(s.fly)continue
        const dx=s.x-x,dz=s.z-z,lim=s.r*.85+pad
        if(dx*dx+dz*dz<lim*lim)return true
      }
    }
    return marketNear(x,z,null,pad)
  }
  async function warm(p,pace){await aroundAsync(p[0],p[1],REACH+8,pace)}
  return {update,vendors,near,clutterHit,ride,take,park,smash,shove,warm}
}
