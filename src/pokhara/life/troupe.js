// People who do one thing over and over, far more of them than the crowd of src/people.js could
// carry: the same four avatars, posed once through their skeletons, every frame of every action in
// one texture. A person is then one instance (matrix, shirt, action, phase), and all wearers of one
// outfit are one draw for each of three levels of detail.
import * as T from 'three'
import {bakePrep,skinMesh,riderMaterial} from '../../runner-seats.js'
import {limbs} from '../../life-pose.js'
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),tau=Math.PI*2,WIDE=2048
const {sin,cos,abs,max}=Math

// ---- Poses. +z is forward, +x the left hand, metres above the soles. `u` runs from 0 to 1 over the action.
// Every entry: [frames, clip of the crowd to start from, what to do with the limbs, length of the clip used].
const seat=(k,h,{knee=.2,out=.13,ahead=.42,foot=.1,lean=.1}={})=>{
  k.hip.position.set(0,h,0)
  for(const l of k.legs)l.reach(k.at(l.sign*out,foot,ahead+l.sign*.03),1,knee)
  k.bend(k.back,X,lean)
}
export const acts={
  walk:[8,'walk'],
  jog:[8,'run'],
  // On the thwart, a paddle on the right: catch, pull, lift, forward.
  row:[8,'idle',(k,u)=>{
    const [h,l]=stroke(u)
    seat(k,.355,{foot:.02,lean:.16+.13*cos(u*tau)})
    k.bend(k.spine,Y,.1*sin(u*tau))
    k.left.reach(k.at(h[0],h[1],h[2]),1,.6);k.right.reach(k.at(l[0],l[1],l[2]),1,.6);k.fist(1.2)
  }],
  sit:[2,'idle',(k,u)=>{
    seat(k,.355,{foot:.02,lean:.07+.02*u});k.bend(k.head,Y,.3*(u?1:-1))
    for(const l of [k.left,k.right])l.reach(k.at(l.sign*.13,.43,.36),1,.6)
  }],
  // Flowers and rice on a brass plate held in the lap on the way to the goddess.
  offer:[2,'idle',(k,u)=>{
    seat(k,.355,{foot:.02,lean:.05});k.bend(k.head,X,.12+.1*u)
    for(const l of [k.left,k.right])l.reach(k.at(l.sign*.12,.56,.33),1,.7)
  }],
  pilot:[2,'idle',(k,u)=>{
    k.hip.position.set(0,.78,-.3);k.bend(k.back,X,-.12)
    for(const l of k.legs)l.reach(k.at(l.sign*.17,.4,.34),1,.25)
    for(const l of [k.left,k.right])l.reach(k.at(l.sign*.33,1.72-.3*u,-.06),1,.75);k.fist(1.2)
  }],
  guest:[2,'idle',(k,u)=>{
    k.hip.position.set(0,.68,.3);k.bend(k.back,X,-.1);k.bend(k.head,Y,u?.45:-.35)
    for(const l of k.legs)l.reach(k.at(l.sign*.12,.27,.86),1,.2)
    for(const l of [k.left,k.right])l.reach(k.at(l.sign*.22,1.16,.42),1,.5);k.fist(1)
  }],
  // Cast net: gathered at the hip, swung back, thrown wide, hauled in hand over hand.
  net:[8,'idle',(k,u)=>{
    const f=Math.round(u*8)%8,turn=[0,-.45,-.8,.5,.35,.1,0,0][f],lean=[.1,.12,.05,.3,.34,.3,.36,.24][f]
    for(const l of k.legs)l.reach(k.at(l.sign*.19,.1,l.sign*.1),1,.3)
    k.hip.position.y-=.05;k.bend(k.back,X,lean);k.bend(k.spine,Y,turn)
    const L=[[.2,1.02,.3],[-.05,1.1,.25],[-.25,1.12,.05],[.42,1.35,.62],[.34,1.1,.6],[.1,.9,.58],[.12,1.12,.34],[.1,.88,.55]][f]
    const R=[[-.2,1,.28],[-.4,1.05,0],[-.5,1.12,-.25],[-.4,1.4,.6],[-.3,1.12,.6],[-.12,1.12,.34],[-.1,.9,.58],[-.14,1.1,.36]][f]
    k.left.reach(k.at(...L),1,.6);k.right.reach(k.at(...R),1,.6);k.fist(1)
  }],
  // Slow yoga before breakfast: hands joined, arms up, fold, warrior to both sides, the tree.
  yoga:[6,'idle',(k,u)=>{
    const f=Math.round(u*6)%6,wide=f===3||f===4,side=f===3?1:-1
    if(wide){
      k.hip.position.y-=.2;k.hip.position.x+=side*.16
      for(const l of k.legs)l.reach(k.at(l.sign*.55,.1,0),1,.75)
      for(const l of [k.left,k.right])l.reach(k.at(l.sign*.72+side*.1,1.24,0),1,.1)
      k.bend(k.head,Y,side*1.1)
    }else{
      for(const l of k.legs)l.reach(f===5&&l.sign>0?k.at(-.02,.62,.05):k.at(l.sign*.09,.1,0),1,f===5&&l.sign>0?1.6:.1)
      if(f===2){
        k.hip.position.z-=.14;k.bend(k.low,X,1.05);k.bend(k.back,X,.6);k.bend(k.head,X,.3)
        for(const l of [k.left,k.right])l.reach(k.at(l.sign*.13,.22,.2),1,.3)
      }else for(const l of [k.left,k.right]){
        if(f===0)l.reach(k.at(l.sign*.05,1.17,.24),1,1);else l.reach(k.at(l.sign*.1,1.86,.02),1,.5)
      }
    }
  }],
  // On the grass round a fire, knees up.
  ground:[2,'idle',(k,u)=>{
    k.hip.position.set(0,.13,-.1);k.bend(k.back,X,.22+.05*u);k.bend(k.head,Y,u?.3:-.25)
    for(const l of k.legs)l.reach(k.at(l.sign*.15,.09,.47),1,.32)
    for(const l of [k.left,k.right])l.reach(k.at(l.sign*.09,.42,.34),1,.9)
  }],
  clap:[4,'idle',(k,u)=>{
    k.hip.position.set(0,.13,-.1);k.bend(k.back,X,.16+.05*sin(u*tau));k.bend(k.head,Z,.12*sin(u*tau))
    for(const l of k.legs)l.reach(k.at(l.sign*.17,.09,.45),1,.35)
    const gap=.045+.13*abs(sin(u*tau));for(const l of [k.left,k.right])l.reach(k.at(l.sign*gap,.72,.32),1,.8)
  }],
  // On a low stool with the guitar over the right thigh; the neck points to the left.
  guitar:[4,'idle',(k,u)=>{
    seat(k,.5,{ahead:.36,out:.16,lean:.14});k.bend(k.head,X,.22);k.bend(k.head,Y,.25)
    k.left.reach(k.at(.5,.92+.03*sin(u*tau*2),.27),1,.7);k.left.curl(1.1)
    k.right.reach(k.at(-.13,.78+.075*cos(u*tau),.3),1,1);k.right.curl(.6)
  }],
  // The corn seller fans the coals with a bamboo fan and turns a cob.
  fan:[4,'idle',(k,u)=>{
    seat(k,.36,{ahead:.4,out:.2,lean:.26});k.bend(k.head,X,.2)
    k.right.reach(k.at(-.2+.13*sin(u*tau),.5,.46),1,.9);k.right.curl(1.1)
    k.left.reach(k.at(.16,.46+.03*cos(u*tau),.5),1,.7);k.left.curl(.9)
  }],
  // A string of prayer beads, one after the other through the fingers.
  beads:[4,'idle',(k,u)=>{
    seat(k,.5,{ahead:.34,out:.12,lean:.1});k.bend(k.head,X,.14+.04*sin(u*tau))
    k.right.reach(k.at(-.1,.86+.012*sin(u*tau),.27),1,.9);k.right.curl(.9+.3*u)
    k.left.reach(k.at(.12,.62,.3),1,.7)
  }],
  stand:[2,'idle',(k,u)=>{
    k.bend(k.head,Y,u?.35:-.3)
    for(const l of [k.left,k.right])l.reach(k.at(l.sign*(.24+.01*u),.86,.07),1,.35);k.left.curl(.4);k.right.curl(.4)
  }]
}
// Hands on the paddle at `u` of a stroke, [upper hand, lower hand] in metres from the thwart. Also places the paddle.
export function stroke(u){
  const c=cos(u*tau),s=sin(u*tau)
  return [[.02-.05*s,.98-.05*s,.32+.17*c],[-.46,.62+.1*max(0,-s)-.06*max(0,s),.3+.33*c]]
}
const people={
  M02:{role:'back',acts:['walk','row','net','stand','sit']},
  M08:{role:'moto',acts:['walk','jog','sit','pilot','ground','clap','guitar','yoga','stand']},
  F08:{role:'moto',acts:['walk','jog','sit','guest','ground','clap','yoga','stand']},
  F14:{role:'back',acts:['walk','sit','offer','fan','beads','stand']}
}
// Skin, clothes and hair of one outfit in all its poses.
async function bake(kind,models,lit,pace){
  const {role,acts:mine}=people[kind],prep=bakePrep(models[kind],kind,role,lit),{body,meshes,rest}=prep
  const bone=n=>body.getObjectByName('Bip01_'+n),clips=models[kind[0]==='F'?'female':'male'].animations
  const {left,right,legs,turn}=limbs(bone),v=new T.Vector3(),q=new T.Quaternion()
  const k={left,right,legs,hip:bone('Pelvis'),low:bone('Spine')??bone('Spine1'),back:bone('Spine1'),spine:bone('Spine2'),head:bone('Head'),
    at:(x,y,z)=>v.set(x,y,z),bend(j,axis,a){body.updateMatrixWorld(true);turn(j,q.setFromAxisAngle(axis,a))},
    fist(a){left.curl(a);right.curl(a)}}
  for(const l of [left,right])l.curl=a=>{for(const j of l.fingers)j.rotateZ(a*(/\d\d$/.test(j.name)?.9:.5))}
  const mixer=new T.AnimationMixer(body),tag=m=>m.name.endsWith('body')?0:m.name.endsWith('head')?1:m.name.endsWith('opacity')?2:3
  // Skin, head and hair keep their vertices at every level; a sewn garment has meshes of its own.
  const parts=[],maps=[]
  for(const mesh of meshes){
    const t=tag(mesh.material),levels=mesh.userData.levels
    maps[t]=mesh.material.map
    const same=levels.every(g=>g.attributes.position===levels[0].attributes.position)
    if(same)parts.push({mesh,t,g:levels[0],index:[0,1,2].map(i=>levels[Math.min(levels.length-1,i)].index.array)})
    else for(let i=0;i<Math.min(3,levels.length);i++)parts.push({mesh,t,g:levels[i],index:[0,1,2].map(j=>j===i?levels[i].index.array:null)})
  }
  let count=0;for(const p of parts){p.start=count;count+=p.g.attributes.position.count}
  const frames=mine.reduce((n,a)=>n+acts[a][0],0),rows=Math.ceil(frames*count/WIDE),texels=new Float32Array(WIDE*rows*4),first={}
  const out={v:0,idx:0,pos:new Float32Array(count*3),norm:new Float32Array(count*3),uv:new Float32Array(count*2),col:new Float32Array(count*3),part:new Float32Array(count*3),index:[]}
  let frame=0
  for(const name of mine){
    const [n,clipName,shape]=acts[name],clip=clips.find(c=>c.name===clipName)
    first[name]=[frame,n]
    mixer.stopAllAction();const action=mixer.clipAction(clip).play()
    for(let i=0;i<n;i++,frame++){
      for(const [o,r,p] of rest){o.quaternion.copy(r);o.position.copy(p)}
      const u=i/n;action.time=shape?0:u*clip.duration;mixer.update(0)
      if(!shape)k.hip.position.x=0,k.hip.position.z=0 // the walk goes nowhere by itself
      body.updateMatrixWorld(true)
      shape?.(k,u);body.updateMatrixWorld(true)
      out.v=0
      const plain=frame>0
      for(const p of parts){p.mesh.geometry=p.g;out.idx=0;skinMesh(p.mesh,p.g,p.t,kind,'troupe',out,plain)}
      for(let j=0,o=frame*count*4;j<count;j++,o+=4){
        texels[o]=out.pos[3*j];texels[o+1]=out.pos[3*j+1];texels[o+2]=out.pos[3*j+2]
        // The normal in one number, seven bits and a half a side.
        const c=i=>Math.round((out.norm[3*j+i]*.5+.5)*180)
        texels[o+3]=c(0)*32761+c(1)*181+c(2)
      }
      await pace()
    }
  }
  const poses=new T.DataTexture(texels,WIDE,rows,T.RGBAFormat,T.FloatType);poses.needsUpdate=true
  const attributes={position:[out.pos,3],normal:[out.norm,3],uv:[out.uv,2],color:[out.col,3],region:[out.part,3]}
  for(const a in attributes)attributes[a]=new T.BufferAttribute(...attributes[a])
  const index=[0,1,2].map(l=>{const list=[];for(const p of parts)if(p.index[l])for(const i of p.index[l])list.push(i+p.start);return new T.BufferAttribute(count<65536?new Uint16Array(list):new Uint32Array(list),1)})
  mixer.uncacheRoot(body)
  return {attributes,index,maps,poses,count,first}
}
function material(baked,lit,kind){
  const mat=riderMaterial(baked.maps,lit,kind),patch=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>'troupe-2-'+kind
  mat.onBeforeCompile=s=>{
    patch(s)
    // The street's crowd ends 155 m from the player (tooClose in src/lens.js). A rower is seen across the lake.
    if(!s.fragmentShader.includes('tooClose(actualWorld,seed)'))throw Error('The seated riders clear the view another way now')
    s.fragmentShader=s.fragmentShader.replace('tooClose(actualWorld,seed)','inWay(actualWorld,seed)')
    s.uniforms.poses={value:baked.poses}
    s.vertexShader=`uniform highp sampler2D poses;
      attribute vec4 act;
      vec4 poseOf(float frame){int i=int(frame)*${baked.count}+gl_VertexID;return texelFetch(poses,ivec2(i%${WIDE},i/${WIDE}),0);}
      vec3 facing(float n){float a=floor(n/32761.),b=floor((n-a*32761.)/181.);return vec3(a,b,n-a*32761.-b*181.)/90.-1.;}
    `+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      // act: first frame, frames, place in the cycle 0 to 1, unused
      float beat=fract(act.z)*act.y,from=floor(beat),into=beat-from;
      vec4 poseA=poseOf(act.x+from),poseB=poseOf(act.x+mod(from+1.,act.y));
      objectNormal=mix(facing(poseA.w),facing(poseB.w),into);`)
      .replace('regionAt=region;','transformed=mix(poseA.xyz,poseB.xyz,into);regionAt=region;')
      // Stands upright on its own spot: the matrix carries the height, the hill does not bend the body.
      .replace('actualWorld=drape((modelMatrix*site).xyz);','actualWorld=(modelMatrix*site).xyz;groundRise=elevation(actualWorld.xz);')
  }
  return mat
}
const REACH=[15,46]
// Includes all frames in the pose texture, even the outstretched rower's
// arms. The position attribute alone only holds one frame.
export const actorBounds=new T.Sphere(new T.Vector3(0,.85,0),1.65)
export async function troupe(group,models,lit,small,pace,inView){
  const list={},most=small?10:22
  for(const kind in people){
    if(!models[kind])continue
    const baked=await bake(kind,models,lit,pace),mat=material(baked,lit,kind)
    list[kind]={first:baked.first,levels:baked.index.map((index,l)=>{
      const g=new T.BufferGeometry(),n=l?most:small?4:8
      g.setIndex(index);for(const a in baked.attributes)g.setAttribute(a,baked.attributes[a])
      for(const a of ['paint','act'])g.setAttribute(a,new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage))
      const m=new T.InstancedMesh(g,mat,n)
      m.name='troupe-'+kind+l;m.userData.baked=baked;m.count=0;m.visible=false;m.frustumCulled=false;m.matrixAutoUpdate=false
      group.add(m);return m
    })}
    await pace()
  }
  return {
    begin(){for(const k in list)for(const m of list[k].levels)m.count=0},
    // `d` metres from the eye, `phase` counts cycles.
    put(kind,act,phase,matrix,shirt,d){
      const p=list[kind],a=p?.first[act]
      if(!a)return false
      if(!inView(actorBounds,matrix))return true
      let l=small?1:0;while(l<2&&d>REACH[l])l++
      while(l<2&&p.levels[l].count>=p.levels[l].instanceMatrix.count)l++
      const m=p.levels[l],i=m.count
      if(i>=m.instanceMatrix.count)return false
      m.count++;m.setMatrixAt(i,matrix)
      m.geometry.attributes.paint.setXYZW(i,shirt,0x222838,0,1)
      m.geometry.attributes.act.setXYZW(i,a[0],a[1],phase-Math.floor(phase),0)
      return true
    },
    end(){for(const k in list)for(const m of list[k].levels){m.visible=m.count>0;if(m.visible)m.instanceMatrix.needsUpdate=m.geometry.attributes.paint.needsUpdate=m.geometry.attributes.act.needsUpdate=true}}
  }
}
