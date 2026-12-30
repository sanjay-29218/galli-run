// Accessories belong to the local player. Never change a shared bike template.
export function dressRider(world,{wear}){
  const {Mesh,Sphere,Plane,material,Texture,Vector}=world.gear
  let actor,helmet,decal,previous
  function sticker(){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=128
    const c=canvas.getContext('2d')
    c.translate(64,64)
    c.fillStyle='#f6dc99';c.beginPath();c.arc(0,0,62,0,7);c.fill()
    c.fillStyle='#a52116';c.beginPath();c.arc(0,0,56,0,7);c.fill()
    c.fillStyle='#ffbd17'
    for(let i=0;i<8;i++){
      c.rotate(Math.PI/4)
      if(wear.decal==='flower'){c.beginPath();c.ellipse(0,29,9,19,0,0,7);c.fill()}
      else c.fillRect(-4,28,8,20)
    }
    c.beginPath();c.arc(0,0,wear.decal==='flower'?12:22,0,7);c.fill()
    return new Texture(canvas)
  }
  return s=>{
    if(actor!==world.courier){
      actor=world.courier
      helmet=decal=previous=null
    }
    if(!actor)return
    const {jacketDye,head,neck,rack}=actor,bike=s.ride?.type==='bike'
    if(wear.coat==='teal')jacketDye.setRGB(.12,2.6,2.8)
    else if(wear.coat==='saffron')jacketDye.setRGB(1.5,2.7,.35)
    // Bought clothes bring their own colour (src/economy/clothes.js).
    else if(!actor.tailored)jacketDye.setRGB(1,1,1)
    if(head&&wear.hat&&!helmet&&head.scale.x>.5){
      helmet=new Mesh(new Sphere(1,24,14,0,Math.PI*2,0,1.86),material({color:0x143954,roughness:.32}))
      const pivot=head.getWorldPosition(new Vector()),base=neck.getWorldPosition(new Vector())
      helmet.position.copy(pivot).addScaledVector(pivot.clone().sub(base).normalize(),.116)
      helmet.scale.set(.133,.128,.155)
      const trim=new Mesh(new Sphere(1.005,24,3,0,Math.PI*2,1.58,.11),material({color:0xf4ae32}))
      helmet.add(trim)
      helmet.traverse(o=>{o.frustumCulled=false;o.userData.personal=true})
      helmet.updateMatrixWorld(true);head.attach(helmet)
    }
    if(helmet)helmet.visible=!!wear.hat
    if(bike&&wear.decal&&!decal){
      decal=new Mesh(new Plane(.16,.16),material({alphaTest:.4,side:2}))
      decal.userData.personal=decal.userData.ownMap=true;decal.frustumCulled=false;decal.rotation.y=Math.PI;rack.add(decal)
    }
    if(decal){
      decal.visible=!!bike&&!!wear.decal
      // The rear carrier tilts with the bike. Keep the tail lamp visible.
      if(s.ride?.kind==='gorkha')decal.position.set(0,.52,-1.165)
      else decal.position.set(0,.62,-1.02)
      if(previous!==wear.decal){
        previous=wear.decal
        decal.material.map?.dispose();decal.material.map=sticker();decal.material.map.needsUpdate=true
      }
    }
  }
}
