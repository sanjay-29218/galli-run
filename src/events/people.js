// Many people at the price of a few draws: the city's own avatars, with their saris, topis and
// robes, posed once into a texture of bone matrices and then drawn as instances. Everybody runs
// through their own moment of a gesture. Nobody here is a walker of src/people.js: they cannot be
// hit, they step aside for the player, and a whole group goes when its event is over.
const TAU=Math.PI*2
// clip: recording underneath. n: poses kept. metres: how far one round of it walks.
// pose(u, k): hands and body on top of it, u from 0 to 1; targets in metres, +z forward.
const hands=(k,l,r)=>{if(l)k.left.reach(k.at(...l),1);if(r)k.right.reach(k.at(...r),1)}
const beat=(u,n,o=0)=>Math.max(0,Math.sin(TAU*(u*n+o)))
export const POSES={
  stand:{clip:'idle',n:10,sec:4},
  walk:{clip:'walk',n:16},
  talk:{clip:'talk',n:14,sec:4.6},
  run:{clip:'run',n:12},
  // A drum hangs at the belly: stick in the right hand, open palm left.
  drum:{clip:'walk',n:16,pose:(u,k)=>hands(k,[.27,1.0+.04*beat(u,2,.5),.2],[-.27,1.02+.16*beat(u,2),.22])},
  horn:{clip:'walk',n:16,pose:(u,k)=>{hands(k,[.05,1.36,.33],[-.07,1.33,.27]);k.nod(-.08)}},
  tuba:{clip:'walk',n:16,pose:(u,k)=>hands(k,[.19,1.02,.25],[-.13,1.2,.27])},
  cymbal:{clip:'walk',n:16,pose:(u,k)=>{const o=.05+.17*Math.abs(Math.sin(TAU*u));hands(k,[o,1.17,.34],[-o,1.2,.34])}},
  // Hands on a rope at the hip, weight thrown back or forward.
  pull:{clip:'walk',n:16,pose:(u,k)=>{k.lean(.26);hands(k,[.03,.98,.36],[-.12,1.02,.18])}},
  push:{clip:'walk',n:16,pose:(u,k)=>{k.lean(.42);hands(k,[.21,1.12,.55],[-.21,1.12,.55])}},
  carry:{clip:'walk',n:16,pose:(u,k)=>hands(k,[.16,1.04,.33],[-.16,1.04,.33])},
  lift:{clip:'walk',n:16,pose:(u,k)=>hands(k,[.18,1.42,.2],[.02,1.42,.2])},
  dance:{clip:'idle',n:20,sec:2.2,pose:(u,k)=>{
    const s=Math.sin(TAU*u),c=Math.cos(TAU*u)
    k.drop(.05+.045*Math.abs(Math.sin(TAU*2*u)));k.twist(.3*s);k.sway(.1*s)
    hands(k,[.34+.1*c,1.45+.22*s,.22],[-.34+.1*c,1.45-.22*s,.22])}},
  // Lakhe: wide knees, arms out, the head thrown from side to side.
  lakhe:{clip:'idle',n:24,sec:2.6,pose:(u,k)=>{
    const s=Math.sin(TAU*u),c=Math.cos(TAU*u),stamp=Math.abs(Math.sin(TAU*2*u))
    k.drop(.13+.07*stamp);k.stride(.24,.1*s,.12*Math.max(0,s),.12*Math.max(0,-s));k.twist(.5*s);k.sway(.16*c);k.shake(.45*Math.sin(TAU*2*u))
    hands(k,[.52,1.32+.3*s,.2+.14*c],[-.52,1.32-.3*s,.2-.14*c])}},
  clap:{clip:'idle',n:14,sec:1.3,pose:(u,k)=>{const o=.03+.1*beat(u,2);hands(k,[o,1.24,.34],[-o,1.24,.34])}},
  pray:{clip:'idle',n:10,sec:5,pose:(u,k)=>{hands(k,[.022,1.21,.25],[-.022,1.21,.25]);k.nod(.2+.1*Math.sin(TAU*u))}},
  throw:{clip:'idle',n:20,sec:2.4,pose:(u,k)=>{
    const a=u<.45?u/.45:u<.6?1-(u-.45)/.15:0,f=u>=.45&&u<.75?1:0
    k.twist(-.4*a+.25*f);hands(k,[.16,1.05,.3],[-.3+.1*f,1.2+.5*a+.2*f,.05+.45*f])}},
  kite:{clip:'idle',n:14,sec:1.5,pose:(u,k)=>{const s=.12*Math.sin(TAU*u);k.nod(-.5);hands(k,[.08,1.18+s,.36],[-.1,1.12-s,.27])}},
  ride:{clip:'idle',n:12,sec:3.1,pose:(u,k)=>{const s=Math.sin(TAU*u);k.drop(.13+.1*s);k.stride(.11,.02,0,0);hands(k,[.25,1.62,.02],[-.25,1.62,.02])}},
  sit:{clip:'idle',n:10,sec:5,pose:(u,k)=>{k.sit(.43);hands(k,[.16,.63,.33],[-.16,.63,.33])}},
  // Cross-legged on the ground, as near as these legs get to it.
  ground:{clip:'idle',n:10,sec:6,pose:(u,k)=>{k.sit(.1);hands(k,[.22,.42,.3],[-.22,.42,.3]);k.nod(.06*Math.sin(TAU*u))}},
  bat:{clip:'idle',n:16,sec:4,pose:(u,k)=>{const h=u>.55&&u<.75?Math.sin((u-.55)*5*Math.PI):0;k.drop(.09);k.lean(.24);k.twist(-.5+1.1*h);hands(k,[-.12+.2*h,.86+.2*h,.32+.12*h],[-.16+.2*h,.79+.24*h,.3+.12*h])}},
  bowl:{clip:'run',n:20,sec:4,pose:(u,k)=>{const a=TAU*u*2;hands(k,[.25,1.25,.25],[-.24,1.35+.42*Math.cos(a),.42*Math.sin(a)])}},
  keeper:{clip:'idle',n:10,sec:3,pose:(u,k)=>{k.drop(.24);k.lean(.4);hands(k,[.1,.62,.42],[-.1,.62,.42])}},
  // Bent forward with a pot under the tap or a brick in the hands.
  bend:{clip:'idle',n:14,sec:3.2,pose:(u,k)=>{const s=.5-.5*Math.cos(TAU*u);k.drop(.1*s);k.lean(.2+.5*s);hands(k,[.14,1.05-.5*s,.42],[-.14,1.05-.5*s,.42])}},
  bless:{clip:'idle',n:12,sec:3,pose:(u,k)=>{k.sit(.43);k.lean(.1);hands(k,[.14,.72,.36],[-.05,1.02+.05*Math.sin(TAU*u),.5])}},
  hurry:{clip:'run',n:12,pose:(u,k)=>{k.lean(.12);hands(k,[.14,1.78,.08],[-.14,1.78,.08])}}
}
// What someone wears beyond the avatar's own clothes: `kind` picks the avatar, `up` and `low` dye
// its shirt and trousers, `wrap` its sari or shawl; `with` names parts of src/events/costumes.js.
const VERT=`
attribute vec4 skinIndex,skinWeight,moment;
attribute vec3 upperDye,lowerDye;
uniform highp sampler2D bonesAt;
varying vec3 restAt,dyeUp,dyeLow;
varying float someone;
mat4 boneOf(float frame,float bone){
  ivec2 at=ivec2(int(bone+.5)*3,int(frame+.5));
  vec4 a=texelFetch(bonesAt,at,0),b=texelFetch(bonesAt,at+ivec2(1,0),0),c=texelFetch(bonesAt,at+ivec2(2,0),0);
  return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);
}
mat4 poseOf(float frame){
  return boneOf(frame,skinIndex.x)*skinWeight.x+boneOf(frame,skinIndex.y)*skinWeight.y
    +boneOf(frame,skinIndex.z)*skinWeight.z+boneOf(frame,skinIndex.w)*skinWeight.w;
}
`
const SHARED=['position','normal','uv','color','skinIndex','skinWeight']
export function troupes(kit){
  const {T,models,lit,pedestrian,crowdClips,limbs,receiveCityShadows,costumes,people,scene}=kit
  let held=null
  const casts=new Map(),v=new T.Vector3(),m4=new T.Matrix4(),m5=new T.Matrix4(),X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),q=new T.Quaternion()
  function material(source,bones,info,plain){
    const m=new T.MeshLambertMaterial({map:source?.map??null,vertexColors:!!plain||info?.part==='WARDROBE',side:plain||source?.alphaTest?T.DoubleSide:source?.side??T.FrontSide,alphaTest:source?.alphaTest||0})
    m.allowOverride=false
    receiveCityShadows(m,lit)
    const city=m.onBeforeCompile,part=plain?'PLAIN':info?.part??'BODY',tone=info?.pigment??[1,1,1]
    m.onBeforeCompile=s=>{
      city(s)
      s.uniforms.bonesAt={value:bones};s.uniforms.tone={value:new T.Vector3(...tone)};s.uniforms.woven={value:info?.matColor??new T.Color(1,1,1)}
      s.vertexShader=VERT+s.vertexShader
        .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
          mat4 pose=poseOf(moment.x)*(1.-moment.z)+poseOf(moment.y)*moment.z;objectNormal=mat3(pose)*objectNormal;`)
        .replace('#include <begin_vertex>',`vec3 transformed=(pose*vec4(position,1.)).xyz;
          restAt=position;dyeUp=upperDye;dyeLow=lowerDye;someone=moment.w;`)
      s.fragmentShader='varying vec3 restAt,dyeUp,dyeLow;varying float someone;uniform vec3 tone,woven;\n'+s.fragmentShader
        .replace('#include <map_fragment>',`#include <map_fragment>
          vec3 cloth=diffuseColor.rgb;float grey=dot(cloth,vec3(.3,.55,.15));`+(({
          BODY:`
            float skin=smoothstep(.39,.54,abs(restAt.x))*smoothstep(.05,.19,cloth.r-cloth.b),shoe=1.-smoothstep(-.88,-.74,restAt.y);
            float low=1.-smoothstep(-.12,-.05,restAt.y);
            vec3 dye=mix(dyeUp,dyeLow,low);
            if(dye.r>=0.)diffuseColor.rgb=mix(cloth,dye*(.3+1.7*sqrt(grey)),(1.-skin)*(1.-shoe)*.94);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.765,.719,.73)*tone,skin);`,
          FACE:`
            float hair=(1.-smoothstep(.024,.14,cloth.r-cloth.b))*(1.-smoothstep(.13,.33,cloth.r));
            diffuseColor.rgb*=mix(vec3(.765,.719,.73)*tone*(.94+.12*fract(someone*7.3)),vec3(.47,.40,.38),hair);`,
          CARDS:'diffuseColor.rgb*=vec3(.42,.36,.34);'})[part]??''))
        .replace('#include <color_fragment>',`#include <color_fragment>
          `+(part==='WARDROBE'?'if(dyeUp.r>=0.){float hem=smoothstep(.1,.4,vColor.g/max(.01,vColor.r))*smoothstep(.2,.4,vColor.r);diffuseColor.rgb=mix(dyeUp,dyeLow.r>=0.?dyeLow:vColor.rgb,hem)*(.4+.75*grey);}else diffuseColor.rgb*=woven;':''))
    }
    m.customProgramCacheKey=()=>'troupe-'+part
    return m
  }
  // The avatar's bones in every pose it is asked for, one row a pose.
  function* bake(cast){
    const p=pedestrian(models,lit,cast.kind,cast.variant,cast.clips),meshes=[]
    p.root.traverse(o=>{if(o.isSkinnedMesh&&!o.userData.fringe)meshes.push(o)})
    const body=meshes.find(o=>o.userData.batchInfo?.part==='BODY')??meshes[0],rig=body.skeleton.rig,bone=n=>rig.getObjectByName('Bip01_'+n)
    const {left,right,legs,turn}=limbs(bone),pelvis=bone('Pelvis'),spine=bone('Spine1'),chest=bone('Spine2'),head=bone('Head'),size=pelvis.position.y>.86?1:.76
    const at=new T.Vector3(),low=pelvis.position.y
    const k={left,right,at:(x,y,z)=>at.set(x*size,y*size,z*size),
      nod:a=>turn(head,q.setFromAxisAngle(X,a)),shake:a=>turn(head,q.setFromAxisAngle(Y,a)),
      lean:a=>{turn(spine,q.setFromAxisAngle(X,a));turn(head,q.setFromAxisAngle(X,-a*.7))},
      twist:a=>turn(spine,q.setFromAxisAngle(Y,a)),sway:a=>turn(chest,q.setFromAxisAngle(Z,a)),
      feet(w,z,l,r){legs.forEach((g,i)=>g.reach(at.set(g.sign*w*size,.105+(i?r:l),(i?-z:z)*size),1,.35))},
      drop(d){this.y=-d*size;pelvis.position.y+=this.y;this.feet(.1,.03,0,0)},
      stride(w,z,l,r){this.feet(w,z,l,r)},
      sit(h){pelvis.position.y=(h+.1)*size;legs.forEach(g=>g.reach(at.set(g.sign*.16*size,.105,(h<.3?.3:.42)*size),1,h<.3?1.3:.2))}
    }
    const first={},metres={},names=[...cast.poses],rows=names.reduce((n,a)=>n+POSES[a].n,0)
    const skins=[...new Set(meshes.map(o=>o.skeleton))],tables=skins.map(s=>new Float32Array(rows*s.bones.length*12))
    const binds=new Map(meshes.map(o=>[o.skeleton,[o.bindMatrix.clone(),o.bindMatrix.clone().invert()]]))
    let row=0,slice=0
    for(const name of names){
      const {clip,n,pose}=POSES[name];first[name]=row
      const sec=cast.clips[clip].duration;p.player.play(clip,1,false)
      if(clip==='walk'||clip==='run')metres[name]=sec*(clip==='run'?3.1:cast.kind[0]==='F'||cast.kind==='C03'||cast.kind==='C04'?1.214:1.012)*(size<1?.79:1)
      for(let i=0;i<n;i++){
        p.player.time=sec*i/n;p.player.update(0)
        rig.updateMatrixWorld(true);pose?.(i/n,k);rig.updateMatrixWorld(true)
        skins.forEach((s,j)=>{
          s.update()
          const [bind,back]=binds.get(s),out=tables[j],w=s.bones.length
          for(let b=0;b<w;b++){
            const e=m4.fromArray(s.boneMatrices,b*16).multiply(bind).premultiply(back).elements,o=(row*w+b)*12
            for(let r=0;r<3;r++)for(let c=0;c<4;c++)out[o+r*4+c]=e[c*4+r]
          }
        })
        row++
        if(++slice%5===0)yield
      }
    }
    const textures=new Map(skins.map((s,j)=>{
      const t=new T.DataTexture(tables[j],s.bones.length*3,rows,T.RGBAFormat,T.FloatType);t.needsUpdate=true
      return [s,t]
    }))
    // All at once, so that whoever is on show stays there while new gestures are made.
    dropMeshes(cast,true);cast.wear.clear();cast.first=first;cast.metres=metres
    cast.boneTex=textures.get(body.skeleton);cast.table=tables[skins.indexOf(body.skeleton)];cast.bones=body.skeleton.bones.map(b=>b.name.replace('Bip01_',''));cast.size=size
    cast.parts=meshes.map(o=>({levels:o.userData.levels??[o.geometry],bones:textures.get(o.skeleton),info:o.userData.batchInfo,source:o.material,shade:/BODY|WARDROBE/.test(o.userData.batchInfo?.part??'BODY')}))
    // Where the skull ends and where it sits, for hats and masks: measured, not guessed.
    const skull=meshes.find(o=>o.userData.batchInfo?.part==='FACE');cast.crown=1.72*size
    if(skull){
      // By its own bones: they are not always the body's.
      const {position,skinIndex,skinWeight}=(skull.userData.levels?.[0]??skull.geometry).attributes,box=new T.Box3(),sum=new T.Vector3(),own={bones:skull.skeleton.bones,table:tables[skins.indexOf(skull.skeleton)]}
      for(let i=0;i<position.count;i+=3){
        sum.set(0,0,0)
        for(let j=0;j<4;j++){const f=skinWeight.getComponent(i,j);if(f)sum.addScaledVector(v.fromBufferAttribute(position,i).applyMatrix4(cast.matrix.call(own,skinIndex.getComponent(i,j),first.stand??0)),f)}
        box.expandByPoint(sum)
      }
      cast.crown=box.max.y;cast.face=[(box.min.x+box.max.x)/2,(box.min.z+box.max.z)/2]
    }
    cast.ready=true
  }
  function castOf(role){
    const poses=role.poses,key=role.kind+'|'+(role.variant??0)
    let c=casts.get(key)
    if(!c){
      c={key,kind:role.kind,variant:role.variant??0,poses:['stand','walk'],actors:[],meshes:[],wear:new Map(),ready:false,version:0,clips:crowdClips(models,role.kind),idle:0,
        matrix(b,row){const w=this.bones.length,t=this.table,o=(row*w+b)*12;return m5.set(t[o],t[o+1],t[o+2],t[o+3],t[o+4],t[o+5],t[o+6],t[o+7],t[o+8],t[o+9],t[o+10],t[o+11],0,0,0,1)}}
      casts.set(key,c)
    }
    if(poses.some(p=>!c.poses.includes(p))){c.poses=[...new Set([...c.poses,...poses])];c.work=null;c.behind=true}
    return c
  }
  function dropMeshes(c,all){
    for(const e of c.meshes){
      const g=e.mesh.geometry;e.mesh.removeFromParent()
      // The avatar's own buffers stay: the walkers of the city draw from them too.
      if(!e.wear){g.setIndex(null);for(const n of SHARED)g.deleteAttribute(n)}
      g.dispose();e.mesh.dispose();e.mesh.material.dispose()}
    c.meshes=[];if(all){for(const g of c.wear.values())g.dispose();for(const p of c.parts??[])p.bones.dispose();c.parts=null;c.ready=false}
  }
  // Instances share the avatar's vertex buffers; only what differs from person to person is new.
  function instanced(c,geometry,mat,count,shade,wear){
    const g=new T.BufferGeometry();g.setIndex(geometry.index)
    for(const n of SHARED)if(geometry.attributes[n])g.setAttribute(n,geometry.attributes[n])
    const add=(n,size)=>{const a=new T.InstancedBufferAttribute(new Float32Array(count*size),size);a.setUsage(T.DynamicDrawUsage);g.setAttribute(n,a);return a}
    const moment=add('moment',4),up=add('upperDye',3),low=add('lowerDye',3),mesh=new T.InstancedMesh(g,mat,count)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false
    ;(held??(shade?people:scene)).add(mesh)
    c.meshes.push({mesh,moment,up,low,wear,count:0})
  }
  function dress(c){
    dropMeshes(c)
    const count=c.actors.length;if(!count)return
    const lod=kit.lod(count)
    for(const p of c.parts)instanced(c,p.levels[Math.min(lod,p.levels.length-1)],material(p.source,p.bones,p.info),count,p.shade,null)
    const wears=new Map()
    for(const a of c.actors)for(const w of a.role.with??[])wears.set(w,(wears.get(w)??0)+1)
    for(const [name,n] of wears){
      if(!c.wear.has(name))c.wear.set(name,costumes(name,c,T))
      instanced(c,c.wear.get(name),material(null,c.boneTex,null,true),n,true,name)
    }
    c.version=0
  }
  const colour=new Map(),rgb=h=>{if(h==null)return none;let c=colour.get(h);if(!c)colour.set(h,c=new T.Color(h));return c},none={r:-1,g:-1,b:-1}
  return {
    casts,
    // Two people unseen, kept for good, so that every shader is ready before the first one walks in.
    async rehearse(group,roles,next){
      const actors=roles.map(role=>this.add({role:{...role,poses:['stand']},x:0,z:0,y:-99,yaw:0,pose:'stand',phase:0,scale:1,seed:.5}));held=group
      for(let i=0;i<900&&actors.some(a=>!a.cast.ready||a.cast.stale);i++){this.update(.01,()=>true);await next()}
      held=null
      for(const a of actors){a.cast.meshes=[];this.remove(a);a.cast.stale=false}
    },
    // An actor: {role, x, z, y, yaw, pose, phase, rate, scale, seed}. Whoever adds it moves it.
    add(actor){const c=castOf(actor.role);c.actors.push(actor);c.stale=true;c.idle=0;actor.cast=c;return actor},
    remove(actor){const c=actor.cast,i=c.actors.indexOf(actor);if(i>=0){c.actors.splice(i,1);c.stale=true}},
    // One slice of baking per picture, then the instances of everyone near.
    update(dt,seen){
      let worked=false
      for(const c of casts.values()){
        if(!c.actors.length){
          if(c.stale){dropMeshes(c);c.stale=false}
          // An avatar nobody plays any more gives its memory back after a while.
          if((c.idle+=dt)>90){dropMeshes(c,true);casts.delete(c.key)}
          continue
        }
        if(!c.ready||c.behind){
          if(!worked){
            c.work??=bake(c);worked=true
            const until=performance.now()+1.6
            while(performance.now()<until)if(c.work.next().done){c.stale=true;c.work=null;c.behind=false;break}
          }
          if(!c.ready)continue
        }
        if(c.stale){dress(c);c.stale=false}
        for(const e of c.meshes)e.count=0
        for(const a of c.actors){
          const spec=POSES[a.pose],first=c.first[a.pose]
          if(first==null)continue
          a.phase+=dt*(spec.sec?1/spec.sec:(a.speed??1)/(c.metres[a.pose]||1.2)/(a.scale||1))
          a.phase-=Math.floor(a.phase)
          if(a.gone||!seen(a.x,a.z))continue
          const f=a.phase*spec.n,i=Math.floor(f)%spec.n,s=Math.sin(Math.PI-a.yaw)*a.scale,o=Math.cos(Math.PI-a.yaw)*a.scale
          const up=rgb(a.role.up),low=rgb(a.role.low)
          for(const e of c.meshes){
            if(e.wear&&!a.role.with?.includes(e.wear))continue
            const n=e.count++,m=e.mesh.instanceMatrix.array,k=n*16
            m[k]=o;m[k+1]=0;m[k+2]=-s;m[k+3]=0;m[k+4]=0;m[k+5]=a.scale;m[k+6]=0;m[k+7]=0;m[k+8]=s;m[k+9]=0;m[k+10]=o;m[k+11]=0;m[k+12]=a.x;m[k+13]=a.y;m[k+14]=a.z;m[k+15]=1
            const t=e.moment.array;t[n*4]=first+i;t[n*4+1]=first+(i+1)%spec.n;t[n*4+2]=f-Math.floor(f);t[n*4+3]=a.seed
            const u=e.up.array,l=e.low.array;u[n*3]=up.r;u[n*3+1]=up.g;u[n*3+2]=up.b;l[n*3]=low.r;l[n*3+1]=low.g;l[n*3+2]=low.b
          }
        }
        for(const e of c.meshes){
          e.mesh.count=e.count;e.mesh.visible=e.count>0
          if(e.count){e.mesh.instanceMatrix.needsUpdate=e.moment.needsUpdate=e.up.needsUpdate=e.low.needsUpdate=true}
        }
      }
    },
    dispose(){for(const c of casts.values())dropMeshes(c,true);casts.clear()}
  }
}
