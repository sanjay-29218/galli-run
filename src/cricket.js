import {Group,SkinnedMesh,BufferGeometry,InterleavedBuffer,InterleavedBufferAttribute,DynamicDrawUsage,Mesh,MathUtils} from 'three'
import {ground,centre,bays,buildings,seat,tuCricket} from './places/tu-cricket.js'
import {crowdClips,pedestrian,placeRoot} from './people.js'
import {Batch} from './batch.js'
import {floodMaterial} from './floodlights.js'
import {round,release,trajectory,atCrease,pickup} from './cricket-round.js'

const red=0xe43c37,blue=0x0874c5,white=0xfaf8ed,smooth=MathUtils.smoothstep,pi=Math.PI
const field=[[.48,-23],[0,12.9],[-4,13],[17,5],[34,27],[-24,1],[-48,-23],[24,-13],[-12,-34],[12,-54],[48,-25],
  [.25,9.13],[-2.6,-9.6],[0,-12.2],[-23,9]]
const colors=[blue,red,white]
function movement({left,right,legs,turn,back,head,pelvis,grip,target,q,X,Y},t,w){
  const {id,game:g}=w,s=t-g.contact
  // Joint matrices will contain the final pose when the equipment is drawn.
  if(id===1||id>=11)w.joints??={head,legs,gloves:[left.end,right.end]}
  if(id===0){
    const phase=t-release,wind=smooth(phase,-.45,-.04)*(1-smooth(phase,.09,.43))
    const angle=phase*7
    turn(back,q.setFromAxisAngle(X,.42*smooth(phase,-.1,.2)*(1-smooth(phase,.24,.66))))
    right.reach(target.set(-.26,1.45+.69*Math.cos(angle),.68*Math.sin(angle)),wind,.3,-1)
    left.reach(target.set(.21,1.21-.41*Math.sin(angle),.39),wind)
  }else if(id===11||id===12||id===1){
    if(w.running)return
    const keeper=id===1,bend=keeper?.37-.26*smooth(s,.16,.45):.13
    pelvis.position.y-=bend
    turn(back,q.setFromAxisAngle(X,bend+.1))
    turn(head,q.setFromAxisAngle(X,-bend))
    for(const l of legs)l.reach(target.set(l.sign*(keeper?.34:.19),.105,.09*l.sign),1,.52)
    if(keeper){
      for(const l of [left,right])grip(l,l.sign*.11,.52+.29*smooth(s,-.24,.18),.48,0,.02,.09)
    }else{
      const shot=id===11?w.shot:0
      turn(back,q.setFromAxisAngle(Y,.58*shot-.27))
      for(const l of [left,right])grip(l,.16+.05*l.sign,.96+l.sign*.046+.37*shot,.36+.12*shot,0,0,.083)
    }
  }else if(w.collect){
    const d=s-(g.result===1?1.52:2.46)
    const bend=smooth(d,-.41,-.08)*(1-smooth(d,.03,.36))
    turn(back,q.setFromAxisAngle(X,bend))
    pelvis.position.y-=.27*bend
    for(const l of legs)l.reach(target.set(l.sign*.22,.105,0),bend)
    right.reach(target.set(-.14,.17,.4),bend)
    const arm=smooth(d,.1,.32)*(1-smooth(d,.5,.71))
    right.reach(target.set(-.24,1.61,.68*Math.sin((d-.38)*8)),arm)
  }else if(id===13&&g.cheer){
    const up=smooth(s,2,2.36)*(1-smooth(s,3.3,3.7))
    if(g.result===6)for(const l of [left,right])l.reach(target.set(.3*l.sign,2.12,.13),up)
    else right.reach(target.set(.6*Math.sin(s*9),1.37,.47),up)
  }
}
// Small moving pieces share one city draw. The same storage is overwritten
// in place, with no per-delivery geometries, materials or shader variants.
function equipment(scene,material){
  const b=new Batch(),g=new BufferGeometry(),buf=new InterleavedBuffer(new Float32Array(52000),10)
  buf.setUsage(DynamicDrawUsage)
  for(const [name,n,i] of [['position',3,0],['shade',3,3],['tile',1,6],['uv',2,7],['bend',1,9]])
    g.setAttribute(name,new InterleavedBufferAttribute(buf,n,i))
  const mesh=new Mesh(g,material)
  mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh)
  function draw(game,players){
    b.data.length=0
    const ball=trajectory(game)
    if(ball)b.blob(...ground(ball[0],ball[2]),ball[1],.052,.052,.052,white,50,8)
    for(const {id,root,shot,joints,running} of players){
      const {x,y,z}=root.position
      if(joints){
        const m=root.matrix.elements
        const point=(bone,d=0)=>{
          const a=bone.matrixWorld.elements
          return [x+m[0]*a[12]+m[8]*(a[14]+d),z+m[2]*a[12]+m[10]*(a[14]+d),y+a[13]]
        }
        const [u,v,h]=point(joints.head)
        if(id>=13){
          b.drum(u,v,h+.114,.205,.023,white,50,.205,10)
          b.drum(u,v,h+.13,.13,.1,white,50,.102,10)
        }else{
          const shell=id===1?0x184885:0x7e212b
          b.blob(u,v,h+.144,.132,.12,.148,shell,50,9)
          b.drum(...point(joints.head,.063).slice(0,2),h+.12,.15,.018,shell,50,.15,9)
          for(const height of [.032,.068]){
            const a=point(joints.head,.174)
            b.beam([a[0]-.107,a[1]],[a[0]+.107,a[1]],h+height,h+height,.011,0x444953,56)
          }
          for(const l of joints.legs){
            const a=point(l.end,.08),k=point(l.lower,.07)
            b.beam(a,k,a[2]+.1,k[2]+.1,.128,white,50)
            b.beam([a[0]-.05,a[1]],[a[0]+.05,a[1]],a[2]+.12,a[2]+.12,.021,shell)
          }
          for(const hand of joints.gloves){
            const [hx,hz,hy]=point(hand,.06)
            b.blob(hx,hz,hy,.068,.078,.091,white,50,6)
          }
          if(running){
            const grip=point(joints.gloves[1]),end=point(joints.gloves[1],-.84)
            b.beam(grip,end,grip[2],grip[2]-.4,.095,0xf0c684,30)
          }
        }
      }
      if((id===11||id===12)&&!running){
        const k=z>centre[1]?-1:1,a=-.49+2.76*shot
        const grip=[x+k*.16,z+k*(.36+.12*shot)],h=y+.96+.37*shot
        const at=d=>[grip[0]+k*.05*d,grip[1]+k*d*Math.sin(a)]
        b.beam(grip,at(.3),h+.07,h-.3*Math.cos(a),.04,0x364857)
        b.beam(at(.24),at(.87),h-.24*Math.cos(a),h-.87*Math.cos(a),.105,0xf0c684,30)
      }
      if(id<15)continue
      if(id%3===0){
        const u=game.t*5+id,lift=game.cheer?.51:0
        const pole=[x+.25,z-.08],tip=[x+.25+.18*Math.cos(u),z+.17]
        b.beam(pole,tip,y+.6,y+2.11+lift,.031,0xf0d8bd)
        for(let j=0;j<5;j++){
          const corner=(k,v)=>[[tip[0]+.16*k,tip[1]+.094*Math.sin(k-u)],y+2.1+lift+v-.012*k]
          for(const v of [0,-.24])b.quad([corner(j,v),corner(j+1,v),corner(j+1,v-.24),corner(j,v-.24)],v?white:id%2?blue:red,50)
        }
      }
      if(id%5===1){
        const at=[x+.42*Math.sin(root._rotY),z+.42*Math.cos(root._rotY)]
        b.drum(...at,y+.4,.185,.31,0xbb6334,30,.19,8)
        b.drum(...at,y+.71,.2,.032,white,50,.2,8)
      }
    }
    const board=buildings[3][0],overs=game.balls
    const digit=(x,d)=>{
      const bits=[63,6,91,79,102,109,125,7,127,111][d]
      for(let j=0;j<7;j++)if(bits&(1<<j)){
        const u=x+[0,.41,.41,0,-.41,-.41,0][j],v=[1.66,.86,.06,.06,.06,.86,.86][j],w=j%3?.065:.41
        b.wall(board(u-w,.41),board(u+w,.41),8.28+v-.06,8.28+v+(j%3?.74:.07),white,89)
      }
    }
    for(let j=0;j<3;j++){
      digit(-4.6+1.27*j,Math.floor(game.runs/10**(2-j))%10)
      digit(1.4+1.27*j,j===2?overs%6:Math.floor(overs/(j?6:60))%10)
    }
    b.wall(board(3.21,.41),board(3.39,.41),8.29,8.5,white,89)
    buf.array.set(b.data.buffer.subarray(0,b.data.length))
    buf.clearUpdateRanges();buf.addUpdateRange(0,b.data.length);buf.needsUpdate=true
    g.setDrawRange(0,b.data.length/10)
  }
  return {mesh,draw}
}

// In the upper rows a group of supporters can share the same skeleton
// palette. Only the batched renderer sees these extra seats. No mixers,
// extra texture uploads or individual fallback draws on smaller devices.
async function supporters(fans,small,pace){
  const extras=[]
  for(let i=0;i<(small?48:144);i++){
    if(i%18===0)await pace()
    const source=fans[(7*i+Math.floor(i/5))%fans.length]
    const root=new Group(),bay=bays[(i*5)%bays.length]
    const spot=seat(bay,13+(i*3)%10,3+Math.floor(i/16)*2)
    root.matrixAutoUpdate=root.matrixWorldAutoUpdate=root.visible=false
    root.scale.setScalar(.94+.07*Math.sin(i))
    placeRoot(root,spot.at[0],spot.y,spot.at[1],pi-spot.yaw)
    source.root.traverse(o=>{
      if(!o.isSkinnedMesh||!o.userData.levels||o.userData.fringe)return
      const member=new SkinnedMesh(o.userData.levels[2],o.material)
      member.skeleton=o.skeleton;member.bindMode=o.bindMode;member.bindMatrix.copy(o.bindMatrix)
      member.matrixWorld=root.matrix;member.userData=o.userData
      root.add(member)
    })
    extras.push({root,gender:source.gender,kind:source.kind,outfit:i})
  }
  return extras
}

// A separate roster keeps street navigation, combat and callbacks out of
// the ground. It shares the crowd's clips, skeleton textures and draw calls.
export async function cricket(scene,models,lit,material,pace,small){
  const roster=[],events=[],male=crowdClips(models,'M07'),female=crowdClips(models,'F08')
  const props=equipment(scene,floodMaterial(material,tuCricket))
  for(let i=0;i<15+(small?12:24);i++){
    const fan=i>=15,kind=fan?['M07','F08','M08','F05'][i%4]:i===12?'M15':['M07','M08','M15'][i%3]
    const kit=fan?null:colors[i<11?0:i<13?1:2]
    const actor=pedestrian(models,lit,kind,i+1,kind[0]==='M'?male:female,kit)
    const {root,player}=actor
    if(!fan)root.scale.setScalar(1)
    root.visible=false;scene.add(root);player.play('idle')
    const spot=fan?seat(bays[(i*7)%16],i<31?4:8,5+i%11):null
    roster.push({...actor,id:i,kind,gender:kind[0]==='M'?'male':'female',spot,skip:0,shot:0,job:fan?{seat:.4}:null})
    await pace()
  }
  const crowd=roster.concat(await supporters(roster.slice(15),small,pace))
  let game=round(),day=0,lastHour=0,wasCheer=false,active=false,age=0
  function update(focus,state,dt,{hour,mode,rain,day:today}){
    if(mode==='cycle'&&hour<1&&lastHour>23)day++
    lastHour=hour
    const distance=Math.hypot(focus[0]-centre[0],focus[1]-centre[1])
    const near=atCrease(state)
    if(!near&&(game.playing||game.done))game=round()
    const on=distance<216&&(game.playing||game.done||hour>=9&&hour<21.5&&rain<.57&&(mode==='now'?today:day)%3!==2)
    if(on!==active){
      active=props.mesh.visible=on
      for(const w of crowd){w.root.visible=on;w.skip=1}
    }
    if(!on)return
    game.step(dt)
    if(!wasCheer&&game.cheer)events.push(['cheer',...ground(-55,25)],['damaru',...ground(56,47)])
    wasCheer=game.cheer
    const {t,contact,swing,cheer}=game,cut=pickup(game),s=t-contact
    age+=dt
    for(const w of roster){
      const {spot,id,root,player}=w
      let x,z,h,yaw,task,clip='idle',speed=1
      if(spot){
        ;[x,z]=spot.at;h=spot.y;yaw=spot.yaw
        task=cheer?{name:id%2?'clap':'wave',weight:1,t:age+id}:'listen'
      }else{
        let [u,v]=field[id]
        h=id===0||id>=11&&id<=13?.12:.095
        yaw=Math.atan2(-u,v)
        if(id===0){
          const end=t-contact
          u+=.72*(1-smooth(t,release-.61,release))+.85*smooth(end,0,1.2)
          v=-23+5.32*Math.min(t,release)+2.7*smooth(t,release,release+.64)-16.266*smooth(end,.12,3.7)
          yaw=pi*(1-smooth(end,-.15,.23)+smooth(end,3.25,3.7))
          if(end<3.5){clip='run';speed=1.54}
        }else if(id===11||id===12){
          // On a single the two identical batters finish at exchanged ends.
          // They pass on opposite sides of the strip, and turn for a second.
          const second=game.result===2&&s>3.32
          const leg=second?s-3.32:s,forward=(id===11)!==second
          const start=forward?field[11]:field[12],finish=forward?field[12]:field[11]
          const f=cut?MathUtils.clamp((leg-(second?0:.42))/2.79,0,1):0
          w.running=f>0&&f<1
          u=start[0]+(finish[0]-start[0])*f+(forward?1:-1)*1.72*Math.sin(pi*f)
          v=start[1]+(finish[1]-start[1])*f
          yaw=(forward?0:pi)+pi*smooth(f,.91,1)
          if(w.running){clip='run';speed=1.74}
        }else if(id===1)yaw=0
        else if(id===13)yaw=pi
        else if(id!==14){
          w.collect=cut?.[0]===id
          if(w.collect){
            const grab=game.result===1?1.52:2.46
            const f=smooth(s,.24,grab-.12)-smooth(s,grab+.67,grab*2+.56)
            const dx=cut[1]-u,dz=cut[2]-v
            yaw=Math.atan2(dx,-dz)+(s>grab+.67?pi:0)
            u+=dx*f;v+=dz*f
            if(f>.999)yaw=Math.atan2(-u,v-12.9)
            else if(f>0){clip='run';speed=1.18}
            else yaw=Math.atan2(-u,v)
          }else if(game.result>=4){
            const drift=(smooth(s,.12,1.53)-smooth(s,1.9,3.53))*2.3
            const side=id%2?1:-1
            u+=side*Math.cos(yaw)*drift;v+=side*Math.sin(yaw)*drift
            if(drift>0){clip='walk';speed=1.18;yaw+=side*(s<1.7?1:-1)*1.31}
          }
        }
        ;[x,z]=ground(u,v)
        if(id===11)w.shot=swing===null?0:smooth(t,swing-.07,swing+.18)*(1-smooth(t,swing+.35,swing+.91))
        task=movement
      }
      placeRoot(root,x,h,z,pi-yaw)
      const d=Math.hypot(focus[0]-x,focus[1]-z),lod=d<14?0:d<36?1:2
      w.skip+=dt
      if(w.skip<(spot?cheer?.08:.24:lod===2?.082:lod?.035:0))continue
      if(player.clip!==clip)player.crossFade(clip,.16,speed)
      w.game=game
      w.pose(w.skip,lod,d,w,task,t)
      w.skip=0
    }
    props.draw(game,roster)
  }
  const view={eye:[centre[0]-1.8,2.27,centre[1]+12.33],at:[centre[0]+.15,.94,centre[1]+6.2]}
  return {batting:s=>game.playing&&atCrease(s)&&view,roster:crowd,update,events:()=>events.splice(0),get game(){return game}}
}
