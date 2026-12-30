// What one carries, the lamps that stay on the path, and the people who wait at the next goal.
import {cast,bearing} from './chapters.js'
// The people come from the crowd, by the way src/life.js fills the spots of a place.
export function company(index){
  const spot={name:'',at:[1e9,1e9],radius:60,visitors:[]}
  const sites=index.visitorSites??=index.places.slice()
  sites.push(spot)
  const free=(x,z)=>!index.inside(x,z,.45)&&!index.wet(x,z)
  // Two steps from where one stands, facing it, and never on the way there.
  function place(at,who,from,n=0){
    const way=bearing(at,from)
    for(let i=0;i<12;i++){
      const a=way+Math.PI*.5*(i%2?-1:1)+(i>>1)*.38*(i%2?1:-1)+n*.9,x=at[0]+Math.sin(a)*(1.9+n*.4),z=at[1]-Math.cos(a)*(1.9+n*.4)
      if(!free(x,z))continue
      spot.visitors.push({x,z,yaw:Math.atan2(at[0]-x,at[1]-z),type:n%2?'tea':'talk',kind:cast[who],night:true,id:'saga'+who})
      return
    }
  }
  function gather(m,s,t){
    spot.visitors.length=0
    spot.at=t.at
    if(t.wet||t.by==='tandem'||t.deep||t.by==='any')return
    const from=m.steps[s.step-2]?.at??m.at
    const here=t.dawn?['Man Bahadur','Dilmaya','Captain Tek','Anu']:cast[t.line?.split(' · ')[0]]?[t.line.split(' · ')[0]]:[]
    here.forEach((who,i)=>place(t.at,who,from,i))
  }
  function opening(m){
    spot.visitors.length=0;spot.at=m.at
    const ahead=[m.at[0]+Math.sin(m.heading)*9,m.at[1]-Math.cos(m.heading)*9]
    ;[...new Set(m.scene.filter(l=>l[2]!=='on the radio'&&l[2]!=='on the telephone').map(l=>l[0]))].slice(0,3).forEach((who,i)=>place(m.at,who,ahead,i))
  }
  return {gather,opening,clear(){spot.visitors.length=0;spot.at=[1e9,1e9]}}
}
// Small meshes on the runner's back, made from the few shapes the game hands out (world.gear).
export function burden(world){
  const {Mesh,Sphere,Plane,material}=world.gear
  let shown=null,rack=null,mesh=null
  const lamps=[]
  const coat=(color,more)=>material({color,roughness:.86,...more})
  const ball=(m,x,y,z,a,b=a,c=a)=>{const o=new Mesh(new Sphere(1,14,9),m);o.position.set(x,y,z);o.scale.set(a,b,c);return o}
  function box(m,w,h,d){
    const o=new Mesh(new Plane(w,h),m);o.position.z=d/2
    const add=(a,b,x,y,z,rx,ry)=>{const p=new Mesh(new Plane(a,b),m);p.position.set(x,y,z-d/2);p.rotation.set(rx,ry,0);o.add(p)}
    add(w,h,0,0,-d/2,0,Math.PI);add(d,h,w/2,0,0,0,Math.PI/2);add(d,h,-w/2,0,0,0,-Math.PI/2)
    add(w,d,0,h/2,0,-Math.PI/2,0);add(w,d,0,-h/2,0,Math.PI/2,0)
    return o
  }
  const group=()=>{const o=new Mesh(new Plane(.001,.001),coat(0x5a4028));return o}
  function make(kind){
    const o=group()
    if(kind==='planks'){
      // On the shoulder, the long way.
      for(let i=0;i<3;i++){const b=box(coat([0xb07a48,0x9c6a3c,0xbd8a56][i]),.16,.035,2.3);b.position.set(.235,1.5+i*.041,1.15+(i-1)*.06);o.add(b)}
      return o
    }
    if(kind==='tin'){const b=box(coat(0x5d6b52,{metalness:.35,roughness:.5}),.3,.2,.13);b.position.set(0,1.24,-.2);o.add(b);return o}
    // A doko: the open basket of the hills, wide above and narrow below, with its headband.
    const reed=coat(0xa87f45,{side:2}),basket=new Mesh(new Sphere(1,16,7,0,Math.PI*2,Math.PI/2,Math.PI/2),reed)
    basket.position.set(0,1.5,-.36);basket.scale.set(.25,.56,.22);o.add(basket)
    const rim=new Mesh(new Sphere(1.03,18,2,0,Math.PI*2,1.5,.12),coat(0x7d5a2c,{side:2}));basket.add(rim)
    const strap=new Mesh(new Sphere(1,18,2,0,Math.PI*2,1.42,.2),coat(0xc9b68e,{side:2}))
    strap.position.set(0,1.665,-.1);strap.scale.set(.125,.2,.22);strap.rotation.x=.34;o.add(strap)
    if(kind==='lamps')for(let i=0;i<5;i++)o.add(ball(coat(0xf2d9a0),.13*Math.sin(i*1.26),1.53,-.36+.11*Math.cos(i*1.26),.055,.085,.055))
    else for(const [x,z,r,c] of [[-.09,-.38,.1,0x7fa552],[.1,-.33,.095,0x93b562],[.02,-.46,.07,0xe8dcc4],[-.02,-.28,.06,0xf0e7d4]])o.add(ball(coat(c),x,1.52,z,r,r*.86,r))
    return o
  }
  function drop(){if(mesh){mesh.removeFromParent();mesh.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});mesh=null}shown=null}
  function update(kind,s){
    const kit=world.courier
    if(!kit?.rack)return
    if(shown!==kind||rack!==kit.rack){
      drop();shown=kind;rack=kit.rack
      if(kind){mesh=make(kind);mesh.traverse(o=>{o.frustumCulled=false});rack.add(mesh)}
    }
    if(!mesh)return
    mesh.visible=!s.excursion&&s.ride?.type!=='car'
    // It rides a little on every step.
    mesh.position.y=s.moving?.014*Math.sin(s.travel*4.6):0
    mesh.updateMatrixWorld(true)
  }
  function lamp(){
    const v=world.courier?.rack?.getWorldPosition(new world.gear.Vector())
    if(!v)return
    // Beside the path, where one stands to put it down.
    const o=ball(coat(0x3b332b),v.x+.8,v.y+.5,v.z+.5,.024,.5,.024)
    const light=ball(coat(0xffe2a0,{emissive:0xffb84a,emissiveIntensity:2.4}),0,1.12,0,3.6,.17,3.6);o.add(light)
    world.scene.add(o);o.updateMatrixWorld(true);lamps.push(o)
  }
  // The lamps of the hill stay for the visit.
  return {update,drop,lamp}
}
