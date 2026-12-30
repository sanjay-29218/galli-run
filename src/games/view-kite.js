// Kites from a roof in Jhochhen: paper diamonds on a coated line, neighbours with the same idea.
import {levels,newSky,step,result,better,SPOOL} from './kite-rules.js'
import {clock,ease} from './kit.js'

export function kite(env){
  const {ui,session,world,index,actor,shape,put,show,hide,person,dismiss,act,T,V,keys,held}=env
  const place=env.spots.find(p=>p.id==='kite'),[X,Z]=place.at,ROOF=index.roof(X,Z)??0,e=[0,0,0],at=[0,0,0]
  let s=null,sky=null,kites=[],lines=[],spool=null,men=[],yaw=0,tilt=.5,press=0,mouse=null,wait=0
  const a=V(),b=V(),n=V(),u=V(),r=V(),m=new T.Matrix4(),hands=V(),up=new T.Vector3(0,1,0),quat=new T.Quaternion()
  // A changa is a square on its corner: a spine, a bent bow, bright paper with a patch.
  function paper(colour,i){
    const g=shape(),light=[0xf4ead2,0xf7b71d,0xffffff,0x17110e][i%4]
    const k=new T.BufferGeometry(),w=.62,h=.62
    const p=[[0,h,0],[w,.08,-.1],[0,-h,0],[-w,.08,-.1],[0,.05,.03]],v=[],c=[],one=new T.Color(colour),two=new T.Color(light)
    for(const [x,y,z,q] of [[0,1,4,one],[1,2,4,two],[2,3,4,one],[3,0,4,two]])for(const j of [x,y,z]){v.push(...p[j]);c.push(q.r,q.g,q.b)}
    k.setAttribute('position',new T.Float32BufferAttribute(v,3));k.setAttribute('color',new T.Float32BufferAttribute(c,3));k.computeVertexNormals()
    g.bar([0,h,.02],[0,-h,.02],.012,0x9a7a45);g.bar([-w,.08,-.1],[0,.3,.03],.01,0x9a7a45).bar([0,.3,.03],[w,.08,-.1],.01,0x9a7a45)
    const paper=new T.Mesh(k,env.material({vertexColors:true,side:T.DoubleSide,emissive:0x2c2620,roughness:.7})),bones=g.mesh()
    paper.matrixAutoUpdate=bones.matrixAutoUpdate=false;paper.frustumCulled=false;return {paper,bones}
  }
  function line(){const g=new T.CylinderGeometry(1,1,1,5,1);g.translate(0,.5,0);const x=new T.Mesh(g,env.material({color:0xf6f1e2,emissive:0x77736a}));x.matrixAutoUpdate=false;x.frustumCulled=false;return x}
  // The neighbours stand on real roofs of about this height; without one near, nobody is seen.
  function settle(f){
    let best=null,far=1e9
    for(let d=0;d<16;d+=2)for(let k=0;k<Math.max(1,d*3);k++){
      const t=k/Math.max(1,d*3)*6.283,x=X+f.home[0]+Math.sin(t)*d,z=Z+f.home[2]+Math.cos(t)*d,h=index.roof(x,z)
      if(h==null||Math.abs(h-ROOF)>7)continue
      if([0,1.57,3.14,4.71].some(w=>Math.abs((index.roof(x+Math.sin(w)*.8,z+Math.cos(w)*.8)??-9)-h)>.1))continue
      const cost=d+Math.abs(h-ROOF)*1.5;if(cost<far){far=cost;best=[x-X,h-ROOF+1.2,z-Z]}
    }
    if(best)f.home=best;f.seen=!!best
  }
  const lattai=(pull,t)=>l=>{const y=1.12+.16*pull*Math.sin(t*13);l.left.reach(hands.set(.17,.98,.3),1);l.right.reach(hands.set(-.12,y+.12,.42),1)}
  return {
    still:true,levels,better,uses:['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'],
    text:'Hold to pull: the kite shoots where its nose points. Let go and the nose turns. Cross their line and keep yours running, pulling in or letting out. A line at rest gets cut.',
    keys:[['Space or hold click','pull'],['A D','turn the nose'],['S','let the line run'],['R','start again'],['Esc','leave']],
    touch:[['Pull','shoot along the nose'],['Left, Right','turn the nose'],['Run','let the line out']],
    buttons:[['left','Left'],['right','Right'],['give','Run'],['pull','Pull',true]],
    ready:()=>env.city.ready()&&ROOF>3,tell:x=>x.us+(x.us===1?' kite':' kites')+' cut, '+x.them+' lost',
    start({level,seed}){
      if(session.state().ride)env.leaveBehind()
      sky=env.daylight(15,sky)
      s=newSky({level,seed,heading:place.heading});wait=0
      session.visit([X,Z],place.heading,ROOF);world.recenter(place.heading);yaw=place.heading;tilt=.34
      hide(...kites.flatMap(k=>[k.paper,k.bones]),...lines);for(const p of men)dismiss(p);men=[]
      s.flyers.forEach((f,i)=>{
        kites[i]??=paper([0xe2432e,0x2f7fd0,0xf2b51d,0x7b3fa0,0x2f9a5b][i],i);lines[i]??=line()
        show(kites[i].paper,kites[i].bones,lines[i])
        if(i){settle(f);if(f.seen)men[i]=person(['','M02','F05','M17','F08'][i],i)}
      })
      if(!spool)spool=shape().rod(.075,.17,0,0,0,0xf1e7cf,0,0,Math.PI/2).rod(.095,.012,.09,0,0,0xb23a24,0,0,Math.PI/2,.095,14).rod(.095,.012,-.09,0,0,0xb23a24,0,0,Math.PI/2,.095,14).rod(.012,.46,0,0,0,0x7a5226,0,0,Math.PI/2).mesh()
      show(spool)
      actor.hero=root=>{
        const l=env.hero(root),body=root.children[0];if(!l)return
        const f=s.flyers[0],y=1.12+.16*f.pull*Math.sin(s.clock*13)
        l.left.reach(env.inBody(body,.17,.98,.3),1);l.right.reach(env.inBody(body,-.12,y+.12,.42),1);root.updateMatrixWorld(true)
        a.setFromMatrixPosition(l.left.end.matrixWorld).add(b.setFromMatrixPosition(l.right.end.matrixWorld)).multiplyScalar(.5)
        put(spool,a.x,a.y-.08,a.z,session.state().heading)
      }
      return 'Cut as many as you can. You have '+SPOOL+' kites and three minutes.'
    },
    pointer(what,ev){
      if(what==='down'){mouse=ev.clientX;press=1}
      if(what==='move'&&press)mouse=ev.clientX
      if(what==='up'||what==='cancel')press=0
    },
    tick(dt,state,dir,bars,ended){
      const on=(...list)=>list.some(k=>keys.has(k))
      const turn=(on('KeyD','ArrowRight')||held.right?1:0)-(on('KeyA','ArrowLeft')||held.left?1:0)
      if(!ended)step(s,dt,{pull:on('Space','KeyW','ArrowUp')||held.pull||press?1:0,turn,give:on('KeyS','ArrowDown')||held.give})
      for(const [what,f,x] of s.events.splice(0)){
        if(what==='chet'){ui.call('चेट!','Chet! '+f.name+' lost a kite'+(s.streak>1?' · '+s.streak+' in a row':''),1.6);ui.play('missionDone',{gain:.8})}
        if(what==='lost'){ui.call('Your line is gone',x?x+(x===1?' kite':' kites')+' left':'That was the last one',1.6);ui.play('missionFail',{gain:.5})}
        if(what==='launch'&&!f.i)ui.tip('A new one is up.',2)
      }
      const you=s.flyers[0],t=s.touching
      if(!ended)ui.bar([String(s.cuts),'cut',s.cuts>s.lost?'gold':''],[clock(s.left),'left',s.left<20?'hot':''],[Math.round(you.line*100)+'%',t?'your line':Math.round(you.len)+' m of line',you.line<.35?'hot':''],...(t?[[Math.round(t.f.line*100)+'%',t.f.name,'hot']]:[]))
      ui.power(t?Math.max(0,1-t.f.line):null)
      draw(dt);return undefined
    },
    over:()=>s.state==='over'&&(wait+=1/60)>.8,
    result(){const x=result(s);return {...x,title:x.won?'King of the roofs':x.us?'A fair afternoon':'The wind had other plans',big:x.us+' cut',list:[['Cut',String(x.us),true],['Lost',String(x.them)],['Best streak',String(x.streak)]]}},
    stop(again){
      if(again)return
      hide(...kites.flatMap(k=>[k.paper,k.bones]),...lines,spool);for(const p of men)dismiss(p);men=[];actor.hero=null;ui.power(null);press=0
      world.fly(null);sky=env.daylight(null,sky);session.visit(place.stop,place.heading);world.recenter(place.heading)
    }
  }
  function draw(dt){
    const you=s.flyers[0]
    for(const f of s.flyers){
      const {paper,bones}=kites[f.i],px=X+f.x,py=ROOF+f.y,pz=Z+f.z
      a.set(px,py,pz);b.set(X+f.home[0],ROOF+f.home[1],Z+f.home[2])
      n.subVectors(b,a).normalize();r.crossVectors(up,n).normalize();u.crossVectors(n,r)
      // Seen from the hand: the nose up along `u`, tipped to the right by f.nose. Near the eye at
      // its own size, further off a little larger than life, so that one can read its nose.
      const c=Math.cos(f.nose),k=Math.sin(f.nose),size=1.25+Math.min(1.9,f.len*.028),tx=u.x*c+r.x*k,ty=u.y*c+r.y*k,tz=u.z*c+r.z*k
      b.set(tx,ty,tz);r.crossVectors(b,n)
      m.makeBasis(r,b,n);m.scale(u.setScalar(size));m.setPosition(a)
      for(const o of [paper,bones]){o.matrix.copy(m);o.matrixWorld.copy(m);o.visible=true}
      const l=lines[f.i];l.visible=!f.cut
      if(!f.cut){
        b.set(X+f.home[0],ROOF+f.home[1],Z+f.home[2]);n.subVectors(a,b);const len=n.length(),thick=f.i?.02:.012
        quat.setFromUnitVectors(up,n.normalize());l.position.copy(b);l.quaternion.copy(quat);l.scale.set(thick,len,thick);l.updateMatrix();l.matrixWorld.copy(l.matrix)
      }
      const p=men[f.i]
      if(p)act(p,X+f.home[0],ROOF+f.home[1]-1.2,Z+f.home[2],Math.atan2(f.x-f.home[0],f.home[2]-f.z),0,dt,lattai(f.pull,s.clock+f.i))
    }
    // The eye stands behind your shoulder and follows the kite, slower than the kite moves. The kite
    // keeps to the upper half, so that the roofs and the horizon stay in sight as long as they can.
    const go=1-Math.exp(-dt*2.6),el=you.cut?tilt+.26:you.el
    if(!you.cut)yaw+=Math.atan2(Math.sin(you.az-yaw),Math.cos(you.az-yaw))*go
    tilt+=(Math.min(1.12,Math.max(.05,el-.26))-tilt)*go
    const sx=Math.sin(yaw),cx=-Math.cos(yaw)
    e[0]=X-sx*2.8+cx*-.6;e[1]=ROOF+2;e[2]=Z-cx*2.8+sx*.6
    at[0]=e[0]+sx*20;at[1]=e[1]+Math.tan(tilt)*20;at[2]=e[2]+cx*20
    world.recenter(yaw);world.fly(e,at,true)
    if(Math.abs(Math.sin(session.state().heading-yaw))>.12)session.nudge?.(0,0,yaw)
  }
}
