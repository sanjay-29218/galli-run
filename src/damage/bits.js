// What comes off: scraps of trim and glass that lie about for half a minute, and bumpers,
// which first hang by one bracket. Two instanced draws, both hidden when nothing is loose.
const LIE=28,G=9.8
export function looseBits(T,{receive,lit,level,small}){
  const N=small?16:44,B=10
  // A bent strip of plastic, not a box: one corner is folded up.
  const chip=new T.BufferGeometry()
  chip.setAttribute('position',new T.Float32BufferAttribute([-.5,0,-.3, .45,.05,-.42, .5,0,.35, -.38,.16,.4, 0,.1,0],3))
  chip.setIndex([0,4,1,1,4,2,2,4,3,3,4,0]);chip.computeVertexNormals()
  // One bumper: a shallow bow, 1 m wide, 1 high, 1 deep, scaled to the vehicle.
  const pts=[],faces=[],arc=9
  for(let i=0;i<=arc;i++){
    const u=i/arc*2-1,z=-.16*u*u-(Math.abs(u)>.9?.55:0)
    for(const [y,d] of [[.5,-.05],[.18,.03],[-.2,.03],[-.5,-.06]])pts.push(u*.5,y,z+d)
  }
  for(let i=0;i<arc;i++)for(let j=0;j<3;j++){const a=i*4+j;faces.push(a,a+1,a+4,a+4,a+1,a+5)}
  const bow=new T.BufferGeometry();bow.setAttribute('position',new T.Float32BufferAttribute(pts,3));bow.setIndex(faces);bow.computeVertexNormals()
  const group=new T.Group(),colour=new T.Color(),pose=new T.Matrix4(),turn=new T.Euler(),spot=new T.Vector3(),size=new T.Vector3(),q=new T.Quaternion()
  const make=(g,n,name)=>{
    const m=new T.InstancedMesh(g,receive(new T.MeshLambertMaterial({side:T.DoubleSide}),lit),n)
    m.setColorAt(0,colour.setHex(0xffffff));m.count=0;m.visible=m.frustumCulled=false;m.name=name;group.add(m);return m
  }
  const chips=make(chip,N,'loose-chips'),bars=make(bow,B,'loose-bumpers')
  const list=[],fallen=[]
  function scatter(x,y,z,n,hex,vx=0,vz=0,scale=.09){
    for(let i=0;i<n;i++){
      if(list.length===N)list.shift()
      const a=Math.random()*6.283,v=.6+Math.random()*2.2
      list.push({x,y,z,vx:vx*.5+Math.cos(a)*v,vz:vz*.5+Math.sin(a)*v,vy:.8+Math.random()*2,rx:a,ry:a*2,spin:(Math.random()-.5)*22,
        s:scale*(.5+Math.random()),hex,age:0,still:false})
    }
  }
  function drop(b){if(fallen.length===5)fallen.shift();fallen.push({...b,age:0})}
  function put(mesh,x,y,z,rx,ry,rz,sx,sy,sz,hex){
    const n=mesh.count
    if(n>=(mesh===bars?B:N))return
    q.setFromEuler(turn.set(rx,ry,rz,'YXZ'));pose.compose(spot.set(x,y,z),q,size.set(sx,sy,sz))
    mesh.setMatrixAt(n,pose);mesh.setColorAt(n,colour.setHex(hex));mesh.count++
  }
  const fly=(b,dt)=>{
    b.age+=dt
    if(b.still)return
    b.vy-=G*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.rx+=(b.spin??0)*dt
    const floor=level(b.x,b.z)+.012
    if(b.y<floor){
      b.y=floor;b.vy=-b.vy*.28;b.vx*=.55;b.vz*=.55;b.spin*=.5
      if(Math.abs(b.vy)<.35){b.still=true;b.rx=0}
    }
  }
  // `hanging`: bumpers still on their vehicles, [{x,y,z,turn,droop,width,hex}].
  function draw(dt,hanging){
    chips.count=bars.count=0
    for(let i=list.length-1;i>=0;i--){
      const b=list[i];fly(b,dt)
      if(b.age>LIE){list.splice(i,1);continue}
      const s=b.s*Math.min(1,LIE-b.age);put(chips,b.x,b.y,b.z,b.rx,b.ry,0,s,s,s*.8,b.hex)
    }
    for(let i=fallen.length-1;i>=0;i--){
      const b=fallen[i];fly(b,dt)
      if(b.age>LIE){fallen.splice(i,1);continue}
      const s=Math.min(1,LIE-b.age);put(bars,b.x,b.y+.05,b.z,b.still?1.35:b.rx,b.turn,0,b.width*s,.2*s,s,b.hex)
    }
    for(const b of hanging)put(bars,b.x,b.y,b.z,0,b.turn,b.droop,b.width,.2,1,b.hex)
    for(const m of [chips,bars]){m.visible=m.count>0;if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}
  }
  return {group,scatter,drop,draw,get busy(){return list.length+fallen.length>0},get count(){return list.length+fallen.length}}
}
