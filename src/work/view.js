// One extra city rig. Keep the same person, clothes and lighting from hail
// through boarding to the goodbye. Use the driver's IK for ankles and wrists.
export function streetView(world,index){
  const {T,AnimationMixer,people,models,lit,clone,dress,wardrobe,rider,expressivePose,material}=world.gear
  const actors=new Map(),props=new T.Group()
  people.add(props)
  function box(group,colour,x,y,z,w,h,d){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material({color:colour,roughness:.69}))
    mesh.position.set(x,y,z);mesh.frustumCulled=false;mesh.castShadow=true;group.add(mesh)
    return mesh
  }
  const ink=0x27214c,mint=0x74efd1,cream=0xffedbf
  function crate(parent,w,h,d,colour){
    const g=new T.Group();parent.add(g)
    box(g,colour,0,h/2,0,w,h,d)
    box(g,ink,0,h*.9,0,w+.025,.045,d+.025)
    for(const sign of [-1,1])box(g,ink,sign*w*.35,h*.5,0,.04,h+.015,d+.014)
    // A stitched mountain and the short peak beside it.
    for(const [x,y,r,l] of [[-.09,.48,-.63,.125],[-.022,.48,.63,.125],[.044,.43,-.62,.081],[.09,.43,.62,.081]])
      box(g,cream,x,y*h,-d*.5-.005,.027,l,.01).rotation.z=r
    return g
  }
  const parcel=crate(props,.55,.47,.46,mint),bag=crate(props,.41,.54,.24,0xd39138)
  box(parcel,ink,0,-.026,0,.43,.055,.41)
  // Make the same peaks legible from either side of the bike.
  for(const side of [-1,1]){
    const badge=new T.Group()
    parcel.add(badge);badge.position.set(.278*side,.21,0);badge.rotation.y=side*Math.PI/2
    for(const [x,y,r,l] of [[-.085,.01,-.58,.16],[-.002,.01,.58,.16],[.048,-.012,-.6,.1],[.103,-.012,.6,.1]])
      box(badge,ink,x,y,0,.026,l,.014).rotation.z=r
  }
  box(bag,ink,0,.65,0,.18,.026,.03)
  for(const sign of [-1,1])box(bag,ink,.08*sign,.59,0,.018,.12,.018)
  const counter=new T.Group();props.add(counter)
  box(counter,0x895137,0,.77,0,.83,.075,.45)
  for(const x of [-.32,.32])box(counter,0x714332,x,.38,0,.066,.76,.32)
  crate(counter,.38,.24,.25,mint).position.y=.82
  function actor(kind){
    if(actors.has(kind))return actors.get(kind)
    const root=new T.Group(),body=clone(models[kind].scene),female=kind[0]==='F'
    // One geometry per cloth, discarding the distant crowd LODs.
    const seen=new Set(),drop=[]
    body.traverse(o=>{if(o.isSkinnedMesh){if(seen.has(o.material))drop.push(o);seen.add(o.material)}})
    for(const o of drop)o.removeFromParent()
    const meshes=dress(body,lit,true,new T.Color(0x589995))
    for(const o of meshes)o.userData.levels=[o.geometry]
    wardrobe(body,meshes,kind,lit,1)
    for(const o of meshes){o.geometry=o.userData.levels[0];o.frustumCulled=false}
    const bone=n=>body.getObjectByName('Bip01_'+n),gesture=expressivePose(body,bone,female)
    const rest=[]
    body.traverse(o=>{if(o.isBone)rest.push([o,o.quaternion.clone(),o.position.clone()])})
    const seat={hip:[.92,-.69],hand:[.19,1.07,-.32],foot:[.23,.46,-.57],lean:.16,knee:.56}
    const fit=rider(root,body,null,lit,seat)
    const mixer=new AnimationMixer(body),idle=models[female?'female':'male'].animations.find(a=>a.name==='idle')
    if(idle)mixer.clipAction(idle).play()
    people.add(root)
    // AnimationMixer writes only changed tracks. Restore the previous idle
    // sample before mixing again so a paused wave retains the free arm's pose.
    const standing=rest.map(([o,q,p])=>[o,q.clone(),p.clone()])
    function reset(pose=rest){
      for(const [o,q,p] of pose){o.quaternion.copy(q);o.position.copy(p)}
    }
    function stand(time){
      reset(standing);mixer.setTime(time%30)
      for(const [o,q,p] of standing){q.copy(o.quaternion);p.copy(o.position)}
    }
    const item={root,seat,fit,stand,gesture,reset}
    actors.set(kind,item);return item
  }
  // A hen peering out of a bamboo carrying basket.
  const hen=new T.Group();props.add(hen)
  function round(x,y,z,w,h,d,colour){
    const part=new T.Mesh(new T.SphereGeometry(1,10,7),material({color:colour}))
    part.scale.set(w,h,d);part.position.set(x,y,z);part.frustumCulled=false;hen.add(part)
    return part
  }
  round(0,0,0,.155,.116,.136,0xae7240)
  round(0,.08,0,.113,.09,.11,0xffdfa1)
  round(.03,.17,.04,.066,.083,.058,0xd88b47)
  round(.03,.24,.04,.021,.034,.05,0xb85021)
  round(.03,.162,.109,.025,.017,.041,0xffbd33)
  for(const sign of [-1,1])round(.03+sign*.049,.19,.068,.008,.008,.01,ink)
  // The two light scooter models have a storage case baked into the body.
  // Remove just that part on the rider's local copy, keeping the rack and
  // sharing every vertex attribute with the original mesh.
  const racks=new WeakMap()
  let fitted
  function clearRack(machine){
    if(fitted===machine)return
    racks.get(fitted)?.(false)
    fitted=machine
    if(!machine)return
    if(!racks.has(machine)){
      const lid=machine.getObjectByName('lid')
      if(!lid){racks.set(machine,()=>{});return}
      const parts=[],v=new T.Vector3(),relative=machine.matrixWorld.clone().invert()
      for(const name of ['body','fittings']){
        machine.getObjectByName(name)?.traverse(o=>{
          if(!o.isMesh)return
          const geo=o.geometry,position=geo.attributes.position,ids=geo.index
          const matrix=relative.clone().multiply(o.matrixWorld),keep=[]
          const behind=Array.from({length:position.count},(_,i)=>{
            v.fromBufferAttribute(position,i).applyMatrix4(matrix)
            return v.z<-.48&&v.y>.825
          })
          if(!behind.some(Boolean))return
          for(let i=0;i<(ids??position).count;i+=3){
            const a=ids?ids.getX(i):i,b=ids?ids.getX(i+1):i+1,c=ids?ids.getX(i+2):i+2
            if(!behind[a]&&!behind[b]&&!behind[c])keep.push(a,b,c)
          }
          const open=new T.BufferGeometry()
          for(const [key,attr] of Object.entries(geo.attributes))open.setAttribute(key,attr)
          open.setIndex(keep);parts.push({o,geo,open})
        })
      }
      racks.set(machine,on=>{
        lid.visible=!on
        for(const {o,geo,open} of parts)o.geometry=on?open:geo
      })
    }
    racks.get(machine)(true)
  }
  let visible
  function place(state,s,hide,goodbye){
    if(visible)visible.visible=false
    parcel.visible=counter.visible=bag.visible=hen.visible=false
    const w=state?.work,r=s.ride?.kind===state?.vehicle?s.ride:null
    clearRack(w&&r?.type==='bike'&&(state.step>1||state.hold>.12)?world.courier?.machine?.():null)
    if(hide||!w&&!goodbye)return
    const q=w?.q??goodbye,{person,delivery,luggage}=q,taxi=q.mode==='taxi',pickup=state?.step===1
    const stop=w?q.legs[state.step-1].stop:goodbye.stop,[x,z]=stop.at
    const local=metresTo(x,z,s.pos)<70,aboard=w&&!pickup&&!delivery&&r
    const turn=Math.atan2(s.pos[0]-x,s.pos[1]-z),ground=local?index.level(x,z):0
    if(aboard&&!taxi&&world.courier?.bag)world.courier.bag.visible=false
    if(delivery){
      if(pickup&&local){
        counter.visible=true;counter.position.set(x,ground,z);counter.rotation.y=turn
      }else if(!pickup&&r){
        const rack=world.courier?.rack
        if(rack&&parcel.parent!==rack)rack.add(parcel)
        parcel.visible=true;parcel.position.set(0,.85,-.76)
      }
      if(pickup)return
    }
    if(!local&&!aboard)return
    if(luggage&&(pickup||!w)&&local){
      bag.visible=true;bag.position.set(x+.52*Math.cos(turn),ground,z-.52*Math.sin(turn));bag.rotation.y=turn
    }
    const names=person.id%2?['M02','M07','M08']:['F14','F03','F08']
    const kind=names[Math.floor(person.id/2)%names.length]
    if(!models[kind])return
    const a=actor(kind),{root,seat}=a
    visible=root;root.visible=true
    const final=w&&state.step===state.total,f=state?.hold??0,time=w?state.time:4-goodbye.left
    const progress=!w||delivery?0:pickup?Math.max(0,(f-.12)/.88):final?1-f:1
    if(person.role==='chicken'){
      hen.visible=true;hen.rotation.y=turn+.12*Math.sin(time*5)
      const seated=progress>.5&&r
      hen.position.set(seated?s.pos[0]+.25*Math.cos(s.heading)-.55*Math.sin(s.heading):x+.23*Math.cos(turn),
        (seated?s.y+1.06:ground+.94)+.012*Math.sin(time*8),seated?s.pos[1]+.25*Math.sin(s.heading)+.55*Math.cos(s.heading):z-.23*Math.sin(turn))
      if(taxi&&seated)hen.visible=false
    }
    if(!progress||!r){
      a.fit(null,0);root.position.set(x,ground,z);root.rotation.y=turn
      a.stand(time)
      a.gesture({name:pickup||delivery?'wave':'namaste',t:time,weight:1})
      root.updateMatrixWorld(true)
      return
    }
    a.reset()
    const h=s.heading,c=Math.cos(h),d=Math.sin(h),sx=x-s.pos[0],sz=z-s.pos[1]
    const lift=r.family==='moto'?.065:0
    if(taxi){
      root.position.set(s.pos[0]-.34*c-.5*d,s.y,s.pos[1]-.34*d+.5*c)
      Object.assign(seat,{hip:[.48,0],hand:[.16,.68,.24],foot:[.14,.13,.32],lean:.07,knee:.12})
    }else{
      root.position.set(s.pos[0],s.y,s.pos[1])
      Object.assign(seat,{hip:[.9+lift,-.68],hand:[.185,1.08+lift,-.29],foot:[.231,.46,-.57],lean:.16,knee:.56})
    }
    root.rotation.y=Math.PI-h
    const move=progress<1?{x:-c*sx-d*sz,z:d*sx-c*sz,t:progress}:null
    a.fit({...r,kind:'back',slope:r.slope||0,lift:r.lift||0,lean:r.lean||0,roll:r.roll||0,steer:0},0,move)
    root.updateMatrixWorld(true)
  }
  return (state,s,hide,goodbye)=>{
    place(state,s,hide,goodbye)
    // The people scene does not run automatic world-matrix updates.
    if(parcel.visible)parcel.updateWorldMatrix(true,true)
    if(hen.visible||bag.visible||counter.visible)props.updateMatrixWorld(true)
  }
}
const metresTo=(x,z,p)=>Math.hypot(x-p[0],z-p[1])
