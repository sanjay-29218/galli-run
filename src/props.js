import {forecourts} from './streets-market.js'
import {Q} from './quality.js'
import {marketNear} from './dressing.js'
import * as T from 'three'
import {BIKES} from './ride.js'
import {BOUNDS,bikeFooting} from './vehicle-bounds.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {receiveCityShadows} from './sunlight.js'
import {TILE} from './valley.js'
import {parkedOn} from './plots.js'
import {bridge,clear} from './streets-edge.js'
import {meshContext} from './streets-mesh.js'

/*city*/import {parked as kerbRow} from './pokhara/strip.js'
import {rowOf} from './pokhara/row.js'
/*end*/
const REACH=62,FAR=14,CELL=32,empty=[]
const cellKey=(i,j)=>i*65536+j
// [model, weight, half-length along street, half-depth toward kerb,
// collision radius, visible cap, local Z offset of footprint centre].
// Bounds include the projecting tray, vehicle wheels and canopy.
const STREET=[
  ['scooter',9,.95,.36,.5,9],['moto',7,1.03,.36,.5,8],['cargo',5,1.08,.36,.5,6],['cycle',4,1.04,.32,.4,5],
  ['cart',5,1.71,.9,.95,4],['cloth',8,1,.54,.75,7,-.139],['pottery',4,.96,.66,.75,3,.257],
  ['fruit',6,.33,.23,.36,12],['sack',7,.24,.17,.3,14],['pots',4,1.87,.51,.7,4,.454],['flowers',5,.27,.32,.3,12]
]
// Keep the original placement and per-family caps. Variants share footprints.
const choice={moto:['sathi','gorkha','baagh','danfe','himal','naag','yak'],scooter:['chari','maiti'],cycle:['cycle','roadster','vendor','mountain']}
// No longer put out by the street, but jobs still lend them and riders leave them.
const LEFT={moto:['moto','commuter','classic','dirt','cruiser'],scooter:['scooter','electric']}
const RIDES=['cargo',...Object.values(choice).flat(),...Object.values(LEFT).flat()],LOOSE=['fruit','sack','pots','flowers']

// Merge a model into at most two draws: textured surfaces and plain colours.
function flatten(gltf,uniforms){
  if(gltf.parked)return gltf.parked()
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
function layout(data,index,start,small){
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
  for(const [name,ahead,side,turn] of [['gorkha',3.5,-.7,.45],['cycle',4.6,-2.3,.45]]){
    const a=-1.07,x=start[0]+Math.sin(a)*ahead+Math.cos(a)*side,z=start[1]-Math.cos(a)*ahead+Math.sin(a)*side
    if(!blocked(x,z,.7)&&!index.inside(x,z,.7))add({name,x,z,r:.5,fixed:true,turn:Math.PI-a+turn,scale:1,y:index.level(x,z)})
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
/*city*/  // Lakeside: the closed row of scooters along the kerb (src/pokhara/strip.js).
  if(globalThis.POKHARA)for(const [x,z,turn,n] of kerbRow(index,l=>ctx.get(l)))
    add({name:n%5===2?'moto':'scooter',x,z,r:.5,turn,scale:1,y:index.level(x,z),row:n})
/*end*/  function fill(ti,tj){
    const tag=ti+','+tj
    if(done.has(tag))return
    done.add(tag)
    // plots: bikes left in yards and on parking ground.
    if(data.count)for(const [x,z,turn,name] of parkedOn(ti,tj))if(!blocked(x,z,.6)&&!near(x,z,.4)&&!index.inside(x,z,.3))add({name,x,z,r:.5,turn,scale:1,y:index.level(x,z),plot:true})
    for(const lane of index.lanesIn(ti,tj)){
      if(lane.w<2||lane.k<2&&lane.w>=6)continue
      const next=random(lane.id+11),d=Math.sqrt(lane.d2),ux=lane.dx/d,uz=lane.dz/d
      const paved=lane.k>=2
      if(paved&&!small&&(globalThis.galliLevel??2)===2)forecourts(ctx.get(lane),index,(kind,pos,k)=>{
        if(kind!==1)return
        for(const a of [-1.12,0,1.12]){
          const [x,z]=pos(a)
          if(!blocked(x,z,1.1)&&!near(x,z,.55)&&clear(index,[x,z],1.18))
            add({name:a?'scooter':'moto',x,z,r:.58,turn:Math.atan2(k*uz,-k*ux)+.14,scale:1,y:index.level(x,z)})
        }
      })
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
  function floor(x,z){
    const q=index.nearest(x,z)
    if(q&&q.lane.k>=2&&q.d>q.lane.w/2&&q.d<q.lane.w/2+2.04){
      const f=ctx.get(q.lane),side=Math.sign((z-q.lane.a[1])*f.u-(x-q.lane.a[0])*f.v)
      if(pavement(f,q.t*f.d,side,0))return .156
    }
    return index.level(x,z)
  }
  return {cells,add,floor,// Up to `ms` of it; true once all is laid out.
    around(x,z,r,ms){
      const begin=performance.now()
      for(let i=Math.floor((x-r)/TILE);i<=Math.floor((x+r)/TILE);i++)for(let j=Math.floor((z-r)/TILE);j<=Math.floor((z+r)/TILE);j++){
        if(performance.now()-begin>ms)return false
        fill(i,j)
      }
      return true
    },
    async aroundAsync(x,z,r,pace){for(let i=Math.floor((x-r)/TILE);i<=Math.floor((x+r)/TILE);i++)for(let j=Math.floor((z-r)/TILE);j<=Math.floor((z+r)/TILE);j++){fill(i,j);await pace()}}}
}
const profiles=new WeakMap()
// Local XY support profile of the actual parked instance. The terrain
// shader drapes each vertex afterwards, so survey rise is not added here.
// Bucket by centimetre to bound work even for the detailed bikes.
function profile(meshes,tray){
  const key=meshes[0].geometry
  if(profiles.has(key))return profiles.get(key)
  const columns=new Map()
  let front=-Infinity,rear=Infinity,left=Infinity,right=-Infinity
  for(const mesh of meshes){
    const a=mesh.geometry.attributes.position
    for(let i=0;i<a.count;i++){
      // Pots share a long tray. Tip across its depth (local -Z), so
      // the row does not stand vertically on the pot at one end.
      const x=tray?-a.getZ(i):a.getX(i),y=a.getY(i),z=tray?a.getX(i):a.getZ(i),key=Math.floor(x*100)
      left=Math.min(left,x);right=Math.max(right,x)
      front=Math.max(front,z);rear=Math.min(rear,z)
      const b=columns.get(key)
      if(!b)columns.set(key,[x,x,y,y])
      else{b[0]=Math.min(b[0],x);b[1]=Math.max(b[1],x);b[2]=Math.min(b[2],y);b[3]=Math.max(b[3],y)}
    }
  }
  const result={front,rear,centre:(left+right)/2,columns:[...columns.values()]}
  profiles.set(key,result)
  return result
}
export async function propsAsync(scene,models,uniforms,data,index,small,pace,focus){
  const flattened={}
  for(const name of new Set([...STREET.map(s=>s[0]),...RIDES])){
    if(!models[name])continue
    flattened[name]=flatten(models[name],uniforms)
    if(flattened[name].length)profile(flattened[name],name==='pots')
    await pace()
  }
  const api=props(scene,models,uniforms,data,index,small,flattened)
  if(focus)await api.warm(focus,pace)
  return api
}
export function props(scene,models,uniforms,data,index,small,flattened=null){
  const {cells,add,floor,around:prepare,aroundAsync}=layout(data,index,data.nodes[data.stops[0]],small),kinds={},flying=[]
  const caps={}
  for(const [base,,,,,cap] of STREET)for(const name of [...choice[base]??[base],...LEFT[base]??[]]){
    if(!models[name])continue
    caps[name]=base
    const max=small?Math.ceil(cap*.6):cap
    const instanced=({geometry,material,finish})=>{
      const mesh=new T.InstancedMesh(geometry,material,max/*city*/+(globalThis.POKHARA&&!small?7:0)/*end*/)
      mesh.count=0;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.userData.finish=finish;scene.add(mesh);return mesh
    }
    // plots: bikes further off than FAR take the lighter shape, as those in traffic do.
    kinds[name]={max,meshes:(flattened?flattened[name]:flatten(models[name],uniforms)).map(instanced),far:models[name].parked?.(1)?.map(instanced),m:0}
  }
  for(const [name,kind] of Object.entries(kinds))if(BIKES[name]){
    const scene=models[name].scene
    kind.axles=['wheel_F','wheel_R'].map(key=>scene?.getObjectByName?.(key)?.getWorldPosition(new T.Vector3()).z)
  }
/*city*/  const lined=globalThis.POKHARA&&rowOf(scene,uniforms,small,small?170:640)
/*end*/  const pitch=new T.Quaternion(),right=new T.Vector3(1,0,0)
  const last=[Infinity,Infinity],m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),v=new T.Vector3(),k=new T.Vector3()
  // Returns true when the set changed, so the cached shadow map can follow.
  let turn=Q.turn
  const update=(p,dt)=>{
    if(turn!==Q.turn){turn=Q.turn;last[0]=Infinity}
    const landed=tumble(dt);car=null
    if(flying.length)fill(p)
    if(landed)last[0]=Infinity
    if(Math.hypot(last[0]-p[0],last[1]-p[1])<7)return false
    if(!prepare(p[0],p[1],REACH+8,dt?7:Infinity))return false
    last[0]=p[0];last[1]=p[1];fill(p)
    return true
  }
  const vendors=[],debris=index.parkedProps=[]
  let generation=0
  function fill(p){
    vendors.length=debris.length=0;generation++
    const found=[],reach=REACH*Q.props/*city*/,span=lined?small?85:Math.max(reach,230*Q.props):reach/*end*/,n=Math.ceil((/*city*/lined?span:/*end*/reach)/CELL),i0=Math.floor(p[0]/CELL),j0=Math.floor(p[1]/CELL)
    for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const s of cells.get(cellKey((i0+i),(j0+j)))??empty){
      const d=Math.hypot(s.x-p[0],s.z-p[1])
      if(d<reach/*city*/||s.row&&d<span/*end*/)found.push([d,s])
    }
    found.sort((a,b)=>a[0]-b[0])
    for(const kind of Object.values(kinds))kind.n=kind.m=0
    const used={}
/*city*/    if(lined)lined.begin()
/*end*/    for(const [d,s] of found){
      const options=choice[s.name]
      if(!small&&options&&!s.fixed){
        const name=options[Math.abs(Math.round(41*s.x+17*s.z))%options.length]
        if(kinds[name])s.name=name
        s.fixed=true
      }
      // Phones and failed packs show a left bike as the light one of its family.
      const as=kinds[s.name]?s.name:BIKES[s.name]?.family,kind=kinds[as],base=caps[as]
      if(!kind)continue
/*city*/      // The row takes none of the places of other bikes: seven of a kind at arm's length and seven
      // light ones up to 14 m are the game's own models, the rest the plain shape.
      const plain=lined&&s.row&&!s.q&&(small||Q.shader<1||d>FAR||((d>4?kind.m:kind.n)>=7))
/*end*/      if(/*city*/!s.row&&/*end*/(used[base]??0)>=kind.max)continue
      /*city*/if(!s.row)/*end*/used[base]=(used[base]??0)+1
      if(!s.fly&&!s.q&&!RIDES.includes(s.name)&&s.name!=='sack')vendors.push(s)
      const b=s.box??=shape(s)
      if(s.fallen||s.fixed&&s.dropped)debris.push(b)
      const rotation=s.q??q.setFromAxisAngle(up,s.turn)
      v.set(s.x,s.y,s.z)
      v.x=b.x-b.fx*b.off-b.fz*b.side
      v.z=b.z-b.fz*b.off+b.fx*b.side
      if(kind.axles&&index.tyreLevel&&!s.q){
        const [y,slope]=bikeFooting(index.tyreLevel,v.x,v.z,b.fx,b.fz,...kind.axles)
        v.y=y;rotation.multiply(pitch.setFromAxisAngle(right,-slope))
      }
      m.compose(v,rotation,k.setScalar(s.scale))
/*city*/      if(plain){lined.put(m,s);s.drawn=generation;continue}
/*end*/      const far=kind.far&&d>(s.plot?10:/*city*/s.row?4:/*end*/FAR),at=far?kind.m++:kind.n++
      for(const mesh of far?kind.far:kind.meshes){mesh.setMatrixAt(at,m);mesh.userData.finish?.(at,s)}
      s.drawn=generation
    }
    const show=(set,n)=>{for(const mesh of set??[]){mesh.count=n;mesh.visible=n>0;if(n)mesh.instanceMatrix.needsUpdate=true}}
    for(const kind of Object.values(kinds)){show(kind.meshes,kind.n);show(kind.far,kind.m)}
/*city*/    if(lined)lined.end()
/*end*/  }
  function drop(s){const list=cells.get(cellKey(Math.floor(s.x/CELL),Math.floor(s.z/CELL)));const i=list?.indexOf(s);if(i>=0)list.splice(i,1)}
  // Everything within reach, nearest first.
  function around(x,z,reach,names){
    const out=[],i0=Math.floor(x/CELL),j0=Math.floor(z/CELL)
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const s of cells.get(cellKey((i0+i),(j0+j)))??empty){
      const d=Math.hypot(s.x-x,s.z-z)
      if(s.drawn===generation&&d<reach+s.r&&names.includes(s.name))out.push([d,s])
    }
    return out.sort((a,b)=>a[0]-b[0]).map(o=>o[1])
  }
  // A toppled bike can settle sideways against the curb. Measure the
  // rider's reach to its actual resting footprint, as for a walking collision.
  const ride=(x,z)=>around(x,z,3,RIDES).find(s=>s.fallen?contact(s.box,x,z,null,1.5):Math.hypot(s.x-x,s.z-z)<1.5+s.r)??null
  function take(s){
    const i=flying.indexOf(s)
    if(i>=0)flying.splice(i,1)
    drop(s);last[0]=Infinity
  }
  function shape(s,angle=0){
    const kind=kinds[s.name]??kinds[BIKES[s.name]?.family]
    const bike=!!BIKES[s.name],fx=Math.sin(s.turn),fz=Math.cos(s.turn)
    let w,l,off=0,side=0,bottom=0
    if(kind?.meshes.length){
      const tray=s.name==='pots',{front,rear,columns,centre}=profile(kind.meshes,tray),a=Math.sin(angle),b=Math.cos(angle)
      let lo=Infinity,hi=-Infinity
      bottom=Infinity
      for(const [x,X,y,Y] of columns){
        lo=Math.min(lo,x*b-(a>0?Y:y)*a);hi=Math.max(hi,X*b-(a>0?y:Y)*a)
        bottom=Math.min(bottom,y*b+(a>0?x:X)*a)
      }
      w=(hi-lo)*s.scale/2;l=(front-rear)*s.scale/2
      side=(lo+hi)*s.scale/2;off=(front+rear)*s.scale/2;bottom*=s.scale
      if(tray){
        const dz=(-centre-(s.offset??0))*s.scale
        return {fx,fz,w:l,l:w,side:0,off:-side,bottom,x:s.x+fx*dz,z:s.z+fz*dz,parked:true,speed:0}
      }
    }else if(bike){w=angle?.65:.36;l=1.04;bottom=angle?-.35:0}
    else{const row=STREET.find(a=>a[0]===s.name);w=row[2]*s.scale;l=row[3]*s.scale}
    // Keep the centre of a rolling load over its support, not its old
    // upright origin. The local Z offset remains part of the pose.
    const dz=off-(s.offset??0)*s.scale
    return {fx,fz,w,l,side,off,bottom,x:s.x+fx*dz,z:s.z+fz*dz,parked:true,speed:0}
  }
  function overlap(a,b){
    const x=b.x-a.x,z=b.z-a.z,c=Math.abs(a.fx*b.fx+a.fz*b.fz),d=Math.abs(a.fx*b.fz-a.fz*b.fx)
    return Math.abs(x*a.fx+z*a.fz)<a.l+c*b.l+d*b.w+.012&&Math.abs(z*a.fx-x*a.fz)<a.w+d*b.l+c*b.w+.012&&
      Math.abs(x*b.fx+z*b.fz)<b.l+c*a.l+d*a.w+.012&&Math.abs(z*b.fx-x*b.fz)<b.w+d*a.l+c*a.w+.012
  }
  // Closest point of a rounded box. Use the same box for walking, the
  // crowd's clearance query, and all vehicle wheel / bumper probes.
  function contact(b,x,z,out,pad){
    const dx=x-b.x,dz=z-b.z,skin=Math.min(.08,b.w,b.l)
    const u=Math.max(skin-b.l,Math.min(b.l-skin,dx*b.fx+dz*b.fz))
    const v=Math.max(skin-b.w,Math.min(b.w-skin,dx*b.fz-dz*b.fx))
    const X=b.x+b.fx*u+b.fz*v,Z=b.z+b.fz*u-b.fx*v
    if((x-X)**2+(z-Z)**2>=(skin+pad)**2)return false
    if(out)out.push([X,Z,skin])
    return true
  }
  let external=()=>[],car=null
  function fits(s,b){
    if(car&&overlap(b,car))return false
    const {x,z,w,l,fx,fz}=b
    // Cover the whole box with short rows of discs, including the corners.
    const n=Math.ceil(l/.24),m=Math.ceil(w/.24),r=Math.hypot(l/n,w/m)
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const a=l*((2*i+1)/n-1),d=w*((2*j+1)/m-1)
      if(index.inside(x+fx*a+fz*d,z+fz*a-fx*d,r))return false
    }
    const i0=Math.floor(x/CELL),j0=Math.floor(z/CELL)
    for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++)
      for(const other of cells.get(cellKey(i,j))??empty){
        if(other===s||other.drawn!==generation||Math.abs(x-other.x)>5||Math.abs(z-other.z)>5)continue
        if(overlap(b,other.box??=shape(other)))return false
      }
    for(const [u,v,r] of external(x,z))if(contact(b,u,v,null,r+.035))return false
    return !index.wet(x,z)||index.raised(x,z)>.3||index.nearest(x,z)?.d<1.5
  }
  function shift(s,dx,dz){
    const x=s.x+dx,z=s.z+dz
    const moved=Math.floor(x/CELL)!==Math.floor(s.x/CELL)||Math.floor(z/CELL)!==Math.floor(s.z/CELL)
    if(moved)drop(s)
    s.x=x;s.z=z;s.box.x+=dx;s.box.z+=dz
    if(moved)add(s)
  }
  // Only a new parking / drop, or a body already intersected at load,
  // needs a search. During flight every short step must fit in sequence.
  function place(s,box,reach){
    const x=box.x,z=box.z
    for(let r=0;r<=reach;r+=.25)for(let j=0,n=Math.max(1,Math.ceil(6.29*r/.35));j<n;j++){
      const a=j*6.283185/n,dx=Math.sin(a)*r,dz=Math.cos(a)*r
      box.x=x+dx;box.z=z+dz
      if(fits(s,box)){shift(s,dx,dz);return true}
    }
    return false
  }
  function launch(s,vx,vz,lean=1,drop=false){
    if(s.fly||flying.length>=18)return false
    const speed=Math.hypot(vx,vz),angle=lean*Math.PI/2
    // Reserve enough room for the widest part of the turn. If hemmed
    // in, leave the stand up rather than tipping through a neighbour.
    const end=shape(s,angle),axis=s.name==='pots'?'l':'w'
    // Projection between consecutive samples is bounded by the larger
    // endpoint support divided by cos(half the angular spacing).
    for(let i=0;i<8;i++)end[axis]=Math.max(end[axis],shape(s,angle*i/8)[axis])
    end[axis]/=Math.cos(Math.PI/32)
    if(!place(s,end,drop?5:.5))return false
    s.q=new T.Quaternion().setFromAxisAngle(up,s.turn)
    s.fly={vx,vz,lean,time:0,lift:Math.min(1.65,speed*.3),axis,extent:end[axis]}
    s.box[axis]=end[axis]
    s.fallen=true;flying.push(s)
    return true
  }
  function park(name,x,z,turn,fallen=0){
    const item={name,x,z,r:.5,turn,fixed:true,dropped:true,scale:1,y:index.level(x,z),drawn:generation}
    item.box=shape(item);add(item)
    if(!fallen||!launch(item,0,0,-Math.sign(fallen),true))place(item,{...item.box},6)
    item.y=floor(item.x,item.z)-item.box.bottom
    last[0]=Infinity
    return item
  }
  function smash(x,z,vx,vz){
    let hits=0
    for(const s of around(x,z,.52,LOOSE)){
      const side=(s.x-x)*vz-(s.z-z)*vx<0?-1:1
      if(launch(s,vx*.42+side*vz*.25,vz*.42-side*vx*.25,side))hits++
    }
    return hits
  }
  function protect(ride,spec){
    const [x,z]=ride.pos
    car={x,z,fx:Math.sin(ride.heading),fz:-Math.cos(ride.heading),l:spec?spec.length/2:1,w:spec?spec.width/2:.36}
  }
  function strike(s,ride,spec){
    if(Math.abs(ride.v)<4||s.fly||s.fallen)return false
    const [x,z]=ride.pos,u=Math.sin(ride.course),v=-Math.cos(ride.course)
    protect(ride,spec)
    const side=(s.x-x)*v-(s.z-z)*u<0?-1:1
    return launch(s,(u*.45+side*v*.35)*ride.v,(v*.45-side*u*.35)*ride.v,side)
  }
  function shove(ride,spec){
    const [x,z]=ride.pos
    protect(ride,spec)
    if(!spec)return 0
    let hits=0
    for(const s of around(x,z,car.l+2,RIDES)){
      const b=s.box??=shape(s)
      if(!overlap(b,car))continue
      if(strike(s,ride))hits++
      else if(place(s,{...b},3)){s.y=floor(s.x,s.z)-b.bottom;last[0]=Infinity}
    }
    return hits
  }
  const fallAngle=new T.Euler()
  function tumble(dt){
    let landed=false
    for(let i=flying.length-1;i>=0;i--){
      const s=flying[i],f=s.fly
      const steps=Math.max(1,Math.ceil(dt*Math.hypot(f.vx,f.vz)/.14))
      for(let j=0;j<steps;j++){
        const t=dt/steps,dx=f.vx*t,dz=f.vz*t,b=s.box
        if((dx||dz)&&fits(s,{...b,x:b.x+dx,z:b.z+dz}))shift(s,dx,dz)
        else{f.vx=f.vz=0;break}
        const k=Math.exp(-t*5)
        f.vx*=k;f.vz*=k
      }
      const t=f.time+=dt,k=Math.min(1,t/.48),angle=f.lean*Math.PI/2*k*k*(3-2*k)
      const tray=s.name==='pots'
      s.q.setFromEuler(fallAngle.set(tray?angle:0,s.turn,tray?0:angle,'YXZ'))
      s.box=shape(s,angle)
      if(t<.55)s.box[f.axis]=f.extent
      s.y=floor(s.x,s.z)-s.box.bottom+Math.max(0,t*(f.lift-4.9*t))
      if(t>=.55){s.fly=null;flying.splice(i,1);landed=true}
    }
    return landed
  }
  // Things standing within arm's reach of a point: [x, z, radius].
  function near(x,z,riding,traffic=false){
    const out=[],i0=Math.floor(x/CELL),j0=Math.floor(z/CELL)
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const s of cells.get(cellKey((i0+i),(j0+j)))??empty){
      if(s.drawn!==generation)continue
      const dx=x-s.x,dz=z-s.z
      if(dx*dx+dz*dz>9)continue
      if(contact(s.box??=shape(s),x,z,out,1)&&riding){
        const hit=out.at(-1)
        hit.prop=s
        // The two wheel discs miss the corners of the tyre and load
        // envelope on a diagonal approach to a square prop.
        if(riding===true)hit[2]+=.065
        if(!s.fly&&!s.fallen&&(BIKES[s.name]&&riding==='car'||LOOSE.includes(s.name)))hit.strike=(ride,spec)=>strike(s,ride,spec)
      }
      // Ambient traffic must clear both ends of parked bikes.
      const hull=traffic&&!s.fallen&&BOUNDS[s.name]
      if(hull)for(const sign of [-1,1]){
        const d=hull.offset+sign*(hull.l-hull.w)
        out.push([s.x+d*Math.sin(s.turn),s.z+d*Math.cos(s.turn),hull.w])
      }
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
        if(s.drawn===generation&&contact(s.box??=shape(s),x,z,null,pad))return true
      }
    }
    return marketNear(x,z,null,pad)
  }
  async function warm(p,pace){await aroundAsync(p[0],p[1],REACH+8,pace)}
  return {update,vendors,near,clutterHit,ride,take,park,smash,shove,warm,set contacts(fn){external=fn}}
}
