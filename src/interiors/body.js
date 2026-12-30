// The player on a chair, and the hand that brings glass or food to the mouth. Works on the finished
// pose of the walker's own rig (src/people.js), after each update.
const smooth=(t,a,b)=>{const k=Math.min(1,Math.max(0,(t-a)/(b-a)));return k*k*(3-2*k)}
const pulse=(t,a,b,r)=>smooth(t,a,a+r)*(1-smooth(t,b-r,b))
// 0: the hand is at the table, 1: at the mouth.
export function sip(t,item){
  if(item.sip)return pulse(t,.1,2.5,.6)
  return item.cup?pulse(t%2,.25,1.75,.5):pulse(t%1.25,.2,1.05,.36)
}
export function sit(T,limbs,root){
  const bone=n=>root.getObjectByName('Bip01_'+n),model=bone('Pelvis').parent,{left,right,legs}=limbs(bone,root)
  const pelvis=bone('Pelvis'),head=bone('Head'),a=new T.Vector3(),b=new T.Vector3(),m=new T.Vector3()
  const world=(x,y,z)=>root.localToWorld(a.set(x,y,z))
  function chair(h){
    pelvis.position.set(0,h+.105,0);root.updateMatrixWorld(true)
    for(const l of legs)l.reach(world(l.sign*.13,.105,.407+l.sign*.03),1,.2)
    for(const l of [left,right]){l.reach(world(l.sign*.15,h+.2,.27),1,.55);l.aim(root.localToWorld(b.set(l.sign*.14,h+.19,.4)),1)}
  }
  // The right hand between the plate and the mouth, with the glass or the bottle in it.
  function hand(seat,item,k,items){
    root.updateMatrixWorld(true)
    head.getWorldPosition(m);root.worldToLocal(m)
    let x=-.16,y=1.12,z=.3
    if(seat?.plate){a.set(root.position.x,0,root.position.z);const [px,pz,py]=seat.plate,s=seat.yaw,dx=px-seat.at[0],dz=pz-seat.at[1]
      x=Math.cos(s)*dx-Math.sin(s)*dz-.03;z=Math.min(.46,Math.sin(s)*dx+Math.cos(s)*dz);y=py+.09}
    x+=(m.x-.035-x)*k;y+=(m.y-.035-y)*k;z+=(m.z+.15-z)*k
    right.reach(world(x-.075,y-.07,z-.02),1,.75,.4);right.aim(root.localToWorld(b.set(x-.035,y,z)),1)
    if(item.cup)items.push(['tea',x,y,z,-k*.32,0,-k*.13])
  }
  return {chair,hand,model}
}
