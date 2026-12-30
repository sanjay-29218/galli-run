// Ambient people are local to a page. A room has no common pedestrian IDs
// or authoritative pickup messages. Keep loose cash offline until it does.
const ceiling=360
export function purse(w,f,random=Math.random){
  if(w.child||w.elder||w.monk||w.animal||['wheel','offer','touch','pray','worship'].includes(w.task)||w.worshipper||w.hidden||w.sleep||w.job||['M05','M14'].includes(w.kind))return 0
  const rich=w.satchel==='pack'||w.satchel==='bag'||['M07','F08'].includes(w.kind)
  return f.job||f.tough?175+Math.floor(random()*101):random()<.025?320:
    rich?100+Math.floor(random()*101):15+Math.floor(random()*31)
}
export function pockets({index,driver,save,online,collect}){
  const piles=[],seen=new WeakSet()
  // Rs 12 per minute of play returns to the street, up to one small purse.
  // Debit at the drop, even if the player leaves it or reloads the game.
  driver.float=Number.isFinite(driver.float)?Math.max(0,Math.min(ceiling,driver.float)):ceiling
  function drop(w,f,body){
    if(online()||!f||seen.has(w))return
    seen.add(w)
    const amount=Math.min(Math.floor(driver.float),purse(w,f))
    if(amount<10)return
    for(const side of [1,-1])for(const along of [0,-.47,.48]){
      const x=body.x+body.dz*.77*side+body.dx*along,z=body.z-body.dx*.77*side+body.dz*along
      const y=index.level(x,z)
      if(index.inside(x,z,.32)||index.wet(x,z)||Math.abs(body.y-y)>.32||index.inside((x+body.x)/2,(z+body.z)/2,.14))continue
      driver.float-=amount;piles.push({x,z,y,amount,life:60});save();return
    }
  }
  let clock=0
  function update(dt,s){
    if(online()){piles.length=0;return}
    if(driver.float<ceiling){
      driver.float=Math.min(ceiling,driver.float+dt*.2)
      if((clock+=dt)>30){save();clock=0}
    }
    for(let i=piles.length-1;i>=0;i--){
      const p=piles[i]
      if((p.life-=dt)<=0){piles.splice(i,1);continue}
      if(s.ride||s.airborne||s.onRoof||p.life>59.2||Math.abs(s.y-p.y)>.48||Math.hypot(s.pos[0]-p.x,s.pos[1]-p.z)>.96)continue
      if(index.inside((s.pos[0]+p.x)/2,(s.pos[1]+p.z)/2,.1))continue
      piles.splice(i,1);collect(p.amount);save()
    }
  }
  return {drop,piles,update}
}
export function notes(world){
  const {T,material}=world.gear
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=128
  const c=canvas.getContext('2d')
  c.fillStyle='#e9f4ca';c.fillRect(0,0,256,128)
  c.fillStyle=c.strokeStyle='#216950';c.lineWidth=5;c.strokeRect(8,8,240,112)
  c.lineWidth=2;c.strokeRect(15,15,226,98)
  c.beginPath();c.moveTo(100,95);c.lineTo(148,37);c.lineTo(170,65);c.lineTo(185,49);c.lineTo(224,95);c.fill()
  c.font='66px Yatra';c.fillText('रू',28,88)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(.28,.14),material({map,side:T.DoubleSide,emissive:0x263215}),120)
  mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;world.scene.add(mesh)
  // Prepare the instanced, textured notes with the rest of the workshop
  // pack so the first dropped purse does not have to link a shader.
  world.gear.warm?.(mesh).catch(e=>console.warn('Could not prepare banknotes',e))
  const note=new T.Group()
  return piles=>{
    let n=0
    for(const p of piles)for(let i=0;i<3&&n<120;i++){
      note.position.set(p.x+.082*(i-1),p.y+.038+i*.008,p.z+Math.sin(i*3.8)*.08)
      note.rotation.set(-Math.PI/2,0,p.x+i*.83)
      note.updateMatrix();mesh.setMatrixAt(n++,note.matrix)
    }
    mesh.count=n;mesh.visible=!!n
    if(n)mesh.instanceMatrix.needsUpdate=true
  }
}
