// One articulated door for the local interaction. Reuse the panel and
// hardware across makes, with the hinge just aft of the windscreen pillar.
export function driverDoor(T,scene,lit,receive){
  const root=new T.Group(),unit=new T.BoxGeometry(),trim=0x181d22
  root.name='driver-door';root.visible=false;scene.add(root)
  const part=(color,glass=false)=>{
    const mat=receive(new T.MeshLambertMaterial({color,transparent:glass,opacity:glass?.43:1,depthWrite:!glass}),lit)
    const mesh=new T.Mesh(unit,mat)
    // The vertex shader adds terrain altitude after CPU culling.
    mesh.frustumCulled=false
    root.add(mesh)
    return (x,y,z,w,h,l,paint)=>{
      mesh.position.set(x,y,z);mesh.scale.set(w,h,l)
      if(paint!=null)mat.color.set(paint)
    }
  }
  const panel=part(0xffffff),inside=part(0x34343b),stripe=part(trim),handle=part(trim),pull=part(0x96958b)
  const top=part(trim),front=part(trim),rear=part(trim),window=part(0x81abc2,true)
  const bounds={value:new T.Vector3()}
  function show(c){
    const d=c.door
    if(!d||d.angle<.025)return false
    const z=d.front-.045,x=c.w+.013,y=d.belt,bottom=d.tall?.58:.26,height=d.top-y
    root.position.set(c.x-c.fz*x+c.fx*z,c.y,c.z+c.fx*x+c.fz*z)
    root.rotation.y=Math.PI-c.heading+d.angle
    root.visible=true
    bounds.value.set(c.w-.23,z,d.top)
    panel(0,(y+bottom)/2,-.51,.066,y-bottom,1.02,c.kind==='micro'?0xffffff:c.colour)
    inside(.042,(y+bottom)/2,-.51,.025,y-bottom-.06,.97)
    stripe(-.034,y-.122,-.51,.008,.077,1.02,c.kind==='taxi'?0x741f2a:trim)
    handle(-.055,y-.069,-.855,.043,.041,.167)
    pull(.085,y-.17,-.57,.065,.052,.29)
    window(0,y+height/2,-.51,.014,height,.985)
    front(0,y+height/2,-.02,.042,height,.04)
    rear(0,y+height/2,-1,.042,height,.04)
    top(0,d.top,-.51,.04,.04,1.02)
    // The traffic parent uses manual world matrices.
    root.updateMatrixWorld(true)
    return true
  }
  return {bounds,show,hide(){root.visible=false}}
}
