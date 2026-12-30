// Static, bike-local poses. The only per-frame data are the same rigid
// transform as the vehicle, the two paint colours and the LOD transition.
import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {rider} from './rider.js'
import {boarding} from './vehicles.js'
import {wardrobe,characterLight} from './skin.js'
import {receiveCityShadows} from './sunlight.js'
import {Q} from './quality.js'
import {LENS} from './lens.js'

const seats={
  moto:{hip:[.91,-.25],hand:[.304,.918,.347],grip:[.215,.932,.336,.345,.917,.288],foot:[.192,.416,-.285],lean:.86,knee:.5},
  upright:{hip:[.895,-.30],hand:[.318,1.018,.187],grip:[.258,1.026,.214,.378,1.012,.156],foot:[.192,.395,-.06],lean:.3,knee:.42},
  scooter:{hip:[.86,-.22],hand:[.306,1.119,.08],grip:[.225,1.128,.156,.343,1.126,.11],foot:[.119,.402,.11],lean:.16,knee:.18},
  back:{hip:[.895,-.612],hand:[.193,1.056,-.308],foot:[.231,.456,-.571],lean:.16,knee:.56},
  cab:{hip:[0,0],hand:[.219,.51,.356],foot:[.11,-.41,.4],lean:.055,knee:.09,elbow:.16}
}
const V=T.Vector3
// An open-face shell with rolled rubber piping, a sun peak and two
// riveted side plates. Its frame is fitted before the head is tilted.
export function helmet(transform,append,short){
  const pos=[],idx=[],uv=[],colors=[],n=24
  const rim=0x161923
  function ring(y,x,z,opening,paint=0xffffff,lip=0){
    const start=pos.length/3
    for(let i=0;i<=n;i++){
      const a=opening+(2*Math.PI-2*opening)*i/n,c=Math.cos(a)
      pos.push(x*Math.sin(a),y+Math.max(0,c)*lip,z*c)
      uv.push(i/n,0);colors.push(...new T.Color(paint).toArray())
      if(i&&start){const k=i+start;idx.push(k-n-2,k-1,k,k,k-n-1,k-n-2)}
    }
  }
  ring(.16,.001,.001,0);ring(.152,.06,.068,0);ring(.123,.099,.116,0)
  ring(.084,.121,.142,0);ring(.06,.125,.154,0,0xffffff,.008)
  ring(.048,.126,.171,0,rim,.011);ring(.042,.123,.15,0,rim,.014)
  // Split the opening at the brow to leave the eyes and nose uncovered.
  const seam=idx.length
  ring(.051,.125,.151,.91,rim,.013)
  idx.length=seam
  ring(.036,.127,.148,.95);ring(-.042,.124,.144,.99)
  ring(-.058,.121,.137,.98,0xe2e2da)
  ring(-.068,.118,.131,.96);ring(-.079,.115,.126,.95,rim);ring(-.081,.101,.112,.95,rim)
  const shell=new T.BufferGeometry().setIndex(idx)
  for(const [key,arr,size] of [['position',pos,3],['color',colors,3],['uv',uv,2]])shell.setAttribute(key,new T.Float32BufferAttribute(arr,size))
  shell.computeVertexNormals()
  append(shell.applyMatrix4(transform),4)
  for(const side of [-1,1]){
    const mount=new T.CylinderGeometry(.023,.023,.012,10).rotateZ(Math.PI/2).translate(.123*side,.02,.021)
    const pin=new T.CylinderGeometry(.009,.009,.015,8).rotateZ(Math.PI/2).translate(.124*side,.02,.021)
    append(mount.applyMatrix4(transform),5,rim);append(pin.applyMatrix4(transform),5,0xa2a7aa)
  }
  const strap=new T.CatmullRomCurve3([
    new V(-.106,-.055,.034),new V(-.071,-.099,.06),new V(-.046,-.13,.074),
    new V(0,-.137,.076),new V(.046,-.13,.074),new V(.071,-.099,.06),new V(.106,-.055,.034)
  ])
  append(new T.TubeGeometry(strap,14,.009,5,false).scale(1,short?.81:1,1).applyMatrix4(transform),5,rim)
}

// A steel bracket and rubber-topped footrest under the ball of each boot.
function rests(x,y,z,append){
  for(const s of [-1,1]){
    const arm=new T.CylinderGeometry(.014,.016,.154,7).rotateZ(s*.55).translate(s*(x-.09),y+.054,z)
    const peg=new T.CylinderGeometry(.018,.018,.135,8).rotateZ(Math.PI/2).translate(s*x,y,z)
    append(arm,5,0x757579);append(peg,5,0x25242a)
  }
}

// Fast skinning into pre-sized Float32Arrays using the skeleton's boneMatrices directly,
// matching SkinnedMesh.getVertexAttribute('position'|'normal') + applyMatrix4(mesh.matrixWorld).
export function skinMesh(mesh,g,tag,kind,role,out,onlyPosNorm){
  mesh.skeleton.update()
  const bm=mesh.skeleton.boneMatrices,bind=mesh.bindMatrix.elements,inv=mesh.bindMatrixInverse.elements
  const mw=mesh.matrixWorld.elements,a=g.attributes
  const posAttr=a.position,normAttr=a.normal,uvAttr=a.uv,colAttr=a.color
  const siAttr=a.skinIndex,swAttr=a.skinWeight
  const count=posAttr.count,start=out.v
  const pos=out.pos,norm=out.norm,uv=out.uv,col=out.col,part=out.part
  const b0=bind[0],b1=bind[1],b2=bind[2],b4=bind[4],b5=bind[5],b6=bind[6],b8=bind[8],b9=bind[9],b10=bind[10],b12=bind[12],b13=bind[13],b14=bind[14]
  const i0=inv[0],i1=inv[1],i2=inv[2],i4=inv[4],i5=inv[5],i6=inv[6],i8=inv[8],i9=inv[9],i10=inv[10],i12=inv[12],i13=inv[13],i14=inv[14]
  const w0=mw[0],w1=mw[1],w2=mw[2],w4=mw[4],w5=mw[5],w6=mw[6],w8=mw[8],w9=mw[9],w10=mw[10],w12=mw[12],w13=mw[13],w14=mw[14]
  for(let i=0;i<count;i++){
    const ox=posAttr.getX(i),oy=posAttr.getY(i),oz=posAttr.getZ(i)
    const onx=normAttr.getX(i),ony=normAttr.getY(i),onz=normAttr.getZ(i)
    // bindMatrix * v
    const bx=b0*ox+b4*oy+b8*oz+b12,by=b1*ox+b5*oy+b9*oz+b13,bz=b2*ox+b6*oy+b10*oz+b14
    const bnx=b0*onx+b4*ony+b8*onz,bny=b1*onx+b5*ony+b9*onz,bnz=b2*onx+b6*ony+b10*onz
    let sx=0,sy=0,sz=0,snx=0,sny=0,snz=0
    for(let k=0;k<4;k++){
      const w=swAttr.getComponent(i,k)
      if(!w)continue
      const o=siAttr.getComponent(i,k)*16
      sx+=(bm[o]*bx+bm[o+4]*by+bm[o+8]*bz+bm[o+12])*w
      sy+=(bm[o+1]*bx+bm[o+5]*by+bm[o+9]*bz+bm[o+13])*w
      sz+=(bm[o+2]*bx+bm[o+6]*by+bm[o+10]*bz+bm[o+14])*w
      snx+=(bm[o]*bnx+bm[o+4]*bny+bm[o+8]*bnz)*w
      sny+=(bm[o+1]*bnx+bm[o+5]*bny+bm[o+9]*bnz)*w
      snz+=(bm[o+2]*bnx+bm[o+6]*bny+bm[o+10]*bnz)*w
    }
    // bindMatrixInverse * s
    const lx=i0*sx+i4*sy+i8*sz+i12,ly=i1*sx+i5*sy+i9*sz+i13,lz=i2*sx+i6*sy+i10*sz+i14
    const lnx=i0*snx+i4*sny+i8*snz,lny=i1*snx+i5*sny+i9*snz,lnz=i2*snx+i6*sny+i10*snz
    // matrixWorld * l
    let px=w0*lx+w4*ly+w8*lz+w12,py=w1*lx+w5*ly+w9*lz+w13,pz=w2*lx+w6*ly+w10*lz+w14
    let vx=w0*lnx+w4*lny+w8*lnz,vy=w1*lnx+w5*lny+w9*lnz,vz=w2*lnx+w6*lny+w10*lnz
    const vl=Math.hypot(vx,vy,vz)||1
    vx/=vl;vy/=vl;vz/=vl
    if(kind==='F14'&&tag===3&&oy<.91){
      const t=T.MathUtils.smoothstep(.91-oy,0,.35)
      px*=1-.088*t
      py-=t*(.015+Math.max(0,Math.abs(px)-.205)*1.04)
    }
    if(kind==='F14'&&tag===0&&py<.9){
      const knee=T.MathUtils.smoothstep(py,.535,.69)
      px*=1-.185*knee
      pz-=.059*knee
      py-=.019*knee
    }
    if(kind==='F14'&&tag===3&&pz<-.776&&py<1){
      py+=.112*T.MathUtils.smoothstep(1-py,0,.16)
    }
    if(role==='cab'&&(tag>=4||py<-.05)){px=0;py=-.04;pz=0}
    const p3=(start+i)*3
    pos[p3]=px;pos[p3+1]=py;pos[p3+2]=pz
    norm[p3]=vx;norm[p3+1]=vy;norm[p3+2]=vz
    if(!onlyPosNorm){
      const p2=(start+i)*2
      uv[p2]=uvAttr.getX(i);uv[p2+1]=uvAttr.getY(i)
      if(colAttr){col[p3]=colAttr.getX(i);col[p3+1]=colAttr.getY(i);col[p3+2]=colAttr.getZ(i)}
      else{col[p3]=col[p3+1]=col[p3+2]=1}
      part[p3]=tag;part[p3+1]=ox;part[p3+2]=oy
    }
  }
  if(!onlyPosNorm){
    const idx=g.index.array,dst=out.index
    for(let i=0;i<idx.length;i++)dst[out.idx++]=idx[i]+start
  }
  out.v+=count
}

// All indices reference the same skinned buffers at each LOD. Pull just
// the indices of the selected level, then bake with the actual skin weights.
export function bakePrep(source,kind,role,lit){
  const body=clone(source.scene),parts=[]
  body.traverse(o=>{if(o.isSkinnedMesh)parts.push(o)})
  const meshes=parts.filter((o,i)=>parts.findIndex(q=>q.material===o.material)===i)
  for(const o of meshes)o.userData.levels=parts.filter(q=>q.material===o.material).map(q=>q.geometry)
  if(role==='back'||role==='cab')wardrobe(body,meshes,kind,lit,0)
  const head=body.getObjectByName('Bip01_Head')
  body.updateMatrixWorld(true)
  const centre=new T.Matrix4().makeTranslation(0,kind==='F08'?1.617:kind==='F14'?1.609:1.7,kind==='F08'||kind==='F14'?-.039:.021)
  centre.premultiply(head.matrixWorld.clone().invert())
  const rest=[]
  body.traverse(o=>{if(o.isBone)rest.push([o,o.quaternion.clone(),o.position.clone()])})
  return {body,meshes,head,centre,rest}
}
function bakeFrom(prep,kind,role,lit,onlyPosNorm=false){
  const {body,meshes,head,centre,rest}=prep
  for(const [o,q,p] of rest){o.quaternion.copy(q);o.position.copy(p)}
  const root=new T.Group()
  const seat=kind==='F08'&&role==='moto'?{...seats.moto,lean:.96}:seats[role]
  const fit=rider(root,body,null,lit,seat)
  fit({kind:role,v:5,lift:0,lean:0,roll:0,steer:0},0)
  root.updateMatrixWorld(true)
  const maps=[],extra=[]
  const addExtra=(g,tag,tint=0xffffff)=>extra.push([g,tag,tint])
  if(role!=='back'||Q.rich&&kind==='F14')helmet(centre.clone().premultiply(head.matrixWorld),addExtra,kind==='F08'||kind==='F14')
  if(role==='back')rests(.231,.337,-.49,addExtra)
  if(role==='moto'||role==='cab')rests(.192,.30,-.202,addExtra)
  // All alternate poses share the same vertex and index layout.
  if(role==='upright')rests(.192,.286,-.005,addExtra)
  if(role==='scooter')rests(.121,.286,.159,addExtra)
  let totalV=0,totalI=0
  for(const mesh of meshes){
    const m=mesh.material,tag=m.name.endsWith('body')?0:m.name.endsWith('head')?1:m.name.endsWith('opacity')?2:3
    maps[tag]=m.map
    const lod=tag===2?1:0
    mesh.geometry=mesh.userData.levels[lod]
    totalV+=mesh.geometry.attributes.position.count
    totalI+=mesh.geometry.index.count
  }
  for(const [g] of extra){totalV+=g.attributes.position.count;totalI+=g.index.count}
  const out={
    v:0,idx:0,
    pos:new Float32Array(totalV*3),norm:new Float32Array(totalV*3),
    uv:onlyPosNorm?null:new Float32Array(totalV*2),
    col:onlyPosNorm?null:new Float32Array(totalV*3),
    part:onlyPosNorm?null:new Float32Array(totalV*3),
    index:onlyPosNorm?null:(totalV<65536?new Uint16Array(totalI):new Uint32Array(totalI))
  }
  for(const mesh of meshes){
    const m=mesh.material,tag=m.name.endsWith('body')?0:m.name.endsWith('head')?1:m.name.endsWith('opacity')?2:3
    skinMesh(mesh,mesh.geometry,tag,kind,role,out,onlyPosNorm)
  }
  const c=new T.Color()
  for(const [g,tag,tint] of extra){
    const a=g.attributes,n=a.position.count,start=out.v
    const pA=a.position,nA=a.normal,uA=a.uv,cA=a.color
    c.set(tint)
    for(let i=0;i<n;i++){
      let px=pA.getX(i),py=pA.getY(i),pz=pA.getZ(i)
      if(role==='cab'&&(tag>=4||py<-.05)){px=0;py=-.04;pz=0}
      const p3=(start+i)*3
      out.pos[p3]=px;out.pos[p3+1]=py;out.pos[p3+2]=pz
      out.norm[p3]=nA.getX(i);out.norm[p3+1]=nA.getY(i);out.norm[p3+2]=nA.getZ(i)
      if(!onlyPosNorm){
        const p2=(start+i)*2
        out.uv[p2]=uA.getX(i);out.uv[p2+1]=uA.getY(i)
        if(cA){out.col[p3]=cA.getX(i);out.col[p3+1]=cA.getY(i);out.col[p3+2]=cA.getZ(i)}
        else{out.col[p3]=c.r;out.col[p3+1]=c.g;out.col[p3+2]=c.b}
        out.part[p3]=tag;out.part[p3+1]=pA.getX(i);out.part[p3+2]=pA.getY(i)
      }
    }
    if(!onlyPosNorm){
      const idx=g.index.array
      for(let i=0;i<idx.length;i++)out.index[out.idx++]=idx[i]+start
    }
    out.v+=n
  }
  if(onlyPosNorm)return {position:new T.BufferAttribute(out.pos,3),normal:new T.BufferAttribute(out.norm,3)}
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(out.index,1))
  g.setAttribute('position',new T.BufferAttribute(out.pos,3))
  g.setAttribute('normal',new T.BufferAttribute(out.norm,3))
  g.setAttribute('uv',new T.BufferAttribute(out.uv,2))
  g.setAttribute('color',new T.BufferAttribute(out.col,3))
  g.setAttribute('region',new T.BufferAttribute(out.part,3))
  return {g,maps}
}

// Region tags select body, face, cutout hair, textile, shell and
// hardware. Apply the garment dye before lighting, preserving exposed skin.
export function riderMaterial(maps,lit,kind){
  const mat=receiveCityShadows(new T.MeshLambertMaterial({map:maps[0],side:T.DoubleSide,vertexColors:true}),lit)
  const patch=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>'seats-2-'+kind
  mat.onBeforeCompile=s=>{
    patch(s)
    const shared='varying vec3 regionAt,shirt,shell; varying float detail;\n'
    s.uniforms.faceMap={value:maps[1]};s.uniforms.hairMap={value:maps[2]};s.uniforms.trimMap={value:maps[3]??maps[0]}
    s.vertexShader=shared+`
      attribute vec3 region;
      attribute vec4 paint;
      ${kind==='M08'||kind==='F08'?'attribute vec3 scooterPosition,scooterNormal,uprightPosition,uprightNormal;':''}
      vec3 tint(float rgb){
        vec3 val=mod(floor(rgb/vec3(65536.,256.,1.)),256.)/255.;
        return val*val;
      }
    `+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      ${kind==='M08'||kind==='F08'?`
      if(paint.z==1.)transformed=scooterPosition;
      if(paint.z==-1.)transformed=uprightPosition;
      if(paint.z>2.){
        // Lift the hips onto the saddle, reach forward and follow the
        // two pedals half a turn apart. The feet remain horizontal.
        vec3 p=scooterPosition;
        float phase=paint.z-10.,side=sign(p.x),lower=1.-smoothstep(.42,.83,p.y);
        float grip=smoothstep(.02,.16,p.z)*smoothstep(.75,1.,p.y);
        transformed=p+vec3(0.,mix(.17,.028,grip),mix(-.07,.1,grip));
        transformed.yz+=lower*vec2(-.16+.17*side*sin(phase),-.195-.17*side*cos(phase));
      }`:''}
      regionAt=region;shirt=tint(paint.x);shell=tint(paint.y);detail=paint.w;
    `).replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      ${kind==='M08'||kind==='F08'?'if(paint.z==1.||paint.z>2.)objectNormal=scooterNormal;if(paint.z==-1.)objectNormal=uprightNormal;':''}
    `)
    s.fragmentShader=shared+'uniform sampler2D faceMap,hairMap,trimMap;\n'+s.fragmentShader
      .replace('#include <common>','#include <common>\n'+LENS)
      .replace('#include <map_fragment>',`
        float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(seed>=detail||tooClose(actualWorld,seed))discard;
        float tag=regionAt.x;
        vec3 pigment=${({M08:'vec3(.69,.49,.41)',M02:'vec3(.49,.37,.25)',F08:'vec3(.77,.61,.51)',F14:'vec3(.51,.38,.29)'})[kind]};
        if(tag<.5){
          vec3 cloth=texture2D(map,vMapUv).rgb;
          float skin=smoothstep(.032,.105,cloth.r-cloth.b)*smoothstep(${kind==='F08'?'.205,.256':kind==='M08'?'.335,.393':'.45,.52'},abs(regionAt.y));
          ${kind==='M02'?'skin*=step(.834,vMapUv.y);':''}
          float dye=(1.-skin)*smoothstep(-.13,-.04,regionAt.z);
          vec3 garment=cloth;
          ${kind==='F14'?'garment=vec3(.38*cloth.r+.18);':''}
          diffuseColor.rgb=mix(garment*(.05+shirt*1.52),cloth*(.91*pigment),skin);
          diffuseColor.rgb=mix(cloth,diffuseColor.rgb,clamp(dye+skin,0.,1.));
        }else if(tag<1.5){
          vec3 c=texture2D(faceMap,vMapUv).rgb;
          float eye=length(vMapUv-vec2(.263,.933));
          diffuseColor.rgb=c*mix(vec3(.31,.26,.24),pigment,smoothstep(.04,.19,c.r-c.b));
          if(eye<.047)diffuseColor.rgb=c*(eye<.018?vec3(.23,.098,.05):vec3(.74));
        }else if(tag<2.5){
          vec4 c=texture2D(hairMap,vMapUv);
          if(c.a<.42)discard;
          diffuseColor.rgb=c.rgb*vec3(.32,.25,.22);
        }else if(tag<3.5){
          diffuseColor.rgb=texture2D(trimMap,vMapUv).rgb;
          ${kind==='F14'?'if(vColor.g>vColor.r)diffuseColor.rgb*=(.024+shirt*.68)*vColor.g/.138/max(vColor.rgb,vec3(.003));':''}
        }else if(tag<4.5){
          diffuseColor.rgb=mix(vec3(1.),shell+.015,step(.82,vColor.g));
        }
      `).replace('outgoingLight=aerial(',`
        if(tag>3.5){
          vec3 V=normalize(cameraPosition-actualWorld);
          float glint=pow(max(0.,dot(surfaceNormal,normalize(V+sunDir))),55.);
          float rim=pow(1.-abs(dot(surfaceNormal,V)),3.);
          outgoingLight+=(1.-night)*(.4*glint*(1.-block)+rim*.07*skyTop);
        }
        outgoingLight=aerial(`)
    characterLight(s,'float(tag==1.)')
  }
  return mat
}

function finishBatch(scene,lit,limit,groups,kind,role,g,maps){
  g.setAttribute('paint',new T.InstancedBufferAttribute(new Float32Array(limit*4),4))
  const mesh=new T.InstancedMesh(g,riderMaterial(maps,lit,kind),limit)
  mesh.name='seated-'+kind;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false
  const shadow=role==='back',layer=shadow?scene:scene.parent??scene
  layer.add(mesh)
  const cost=(shadow?2:1)*g.index.count/3
  groups.push(mesh)
  return {cost,put(m,shirt,helmet,pose,weight){
    const i=mesh.count++
    mesh.setMatrixAt(i,m)
    g.attributes.paint.setXYZW(i,shirt,helmet,pose,weight)
  }}
}
function seatedController(groups,man,woman,driver,passengers,small,camera){
  const offset=new T.Matrix4(),matrix=new T.Matrix4(),raised=new T.Matrix4()
  let remaining
  return {
    reset(){remaining=250000;for(const m of groups)m.count=0},
    draw(c,base){
      if(c.parked)return 0
      const dist=camera?Math.hypot(c.x-camera.position.x,c.y+1-camera.position.y,c.z-camera.position.z):Math.sqrt(c.distance)
      const range=c.bike?(small?30:45):25
      if(dist>=range)return 0
      const weight=T.MathUtils.smoothstep(range-dist,0,4)
      const scooter=c.kind==='scooter'||c.k.family==='scooter',pedal=c.k.family==='cycle'
      const female=c.bike&&(scooter?c.id%3!==0:c.id%3===0)
      const pilot=c.bike?female?woman:man:driver
      const back=c.bike&&passengers[c.load]
      if(weight===0)return 0
      const cost=pilot.cost+(back?back.cost:0)
      if(cost>remaining)return 0
      remaining-=cost
      if(c.bike){
        if(c.k.saddle)base=raised.multiplyMatrices(base,offset.makeTranslation(0,c.k.saddle,0))
        pilot.put(base,c.shirt??0x557087,c.helmet??0x222838,pedal?10+c.spin*.35/.95:scooter?1:c.k.pose==='upright'?-1:0,weight)
        if(back){
          const h=scooter?-.019:.059
          back.put(matrix.multiplyMatrices(base,offset.makeTranslation(0,h,scooter?.005:-.015)),c.fabric??0xb4431c,0x36313b,0,weight)
        }
      }else{
        const {across,hip,seat}=c.sit??boarding[c.kind]
        offset.makeTranslation(across,hip,seat)
        driver.put(matrix.multiplyMatrices(base,offset),c.shirt??0x687899,0,2,weight)
      }
      return weight
    },
    finish(){
      for(const m of groups){
        m.visible=m.count>0
        if(m.visible)m.instanceMatrix.needsUpdate=m.geometry.attributes.paint.needsUpdate=true
      }
    }
  }
}

// Four colour draws plus at most two passenger draws in the depth pass.
// The original fleet drivers remain as cheap depth proxies inside the
// vehicle meshes. Every car is driven by a brown-skinned man in Nepali dress.
export function seatedTraffic(scene,models,lit,small,camera,limit){
  if(!['M08','F08','M02','F14'].every(k=>models[k]))return null
  const groups=[]
  function batch(kind,role){
    const prep=bakePrep(models[kind],kind,role,lit)
    const {g,maps}=bakeFrom(prep,kind,role,lit,false)
    function pose(name){
      const {position,normal}=bakeFrom(prep,kind,name,lit,true)
      g.setAttribute(name+'Position',position)
      g.setAttribute(name+'Normal',normal)
    }
    if(role==='moto'){pose('scooter');pose('upright')}
    return finishBatch(scene,lit,limit,groups,kind,role,g,maps)
  }
  const man=batch('M08','moto'),woman=batch('F08','moto'),driver=batch('M02','cab')
  const passengers=[null,batch('M02','back'),batch('F14','back')]
  return seatedController(groups,man,woman,driver,passengers,small,camera)
}

export async function seatedTrafficAsync(scene,models,lit,small,camera,limit,pace){
  if(!['M08','F08','M02','F14'].every(k=>models[k]))return null
  const groups=[]
  async function batch(kind,role){
    await pace()
    const prep=bakePrep(models[kind],kind,role,lit)
    await pace()
    const {g,maps}=bakeFrom(prep,kind,role,lit,false)
    async function pose(name){
      await pace()
      const {position,normal}=bakeFrom(prep,kind,name,lit,true)
      g.setAttribute(name+'Position',position)
      g.setAttribute(name+'Normal',normal)
    }
    if(role==='moto'){await pose('scooter');await pose('upright')}
    await pace()
    return finishBatch(scene,lit,limit,groups,kind,role,g,maps)
  }
  const man=await batch('M08','moto'),woman=await batch('F08','moto'),driver=await batch('M02','cab')
  const passengers=[null,await batch('M02','back'),await batch('F14','back')]
  return seatedController(groups,man,woman,driver,passengers,small,camera)
}
