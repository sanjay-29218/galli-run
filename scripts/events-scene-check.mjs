// A whole festival or street event drawn in Node: the real scene, the real people, walls as
// plain blocks. For the eye only, and much quicker than the page on a machine without a graphics chip.
//   node scripts/events-scene-check.mjs out.png indra|!wedding x,z eyeX,eyeY,eyeZ toX,toY,toZ [seconds] [hour]
import {readFileSync,writeFileSync} from 'node:fs'
import {deflateSync,crc32} from 'node:zlib'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {pedestrian,crowdClips} from '../src/people.js'
import {limbs} from '../src/life-pose.js'
import {events} from '../src/events/index.js'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {extras} from '../src/landmarks/index.js'
import {network} from '../src/navigation.js'
const [out,what,at,eye,to,seconds=25,hour=16]=process.argv.slice(2),n=s=>s.split(',').map(Number),pos=n(at)
const data=valley();data.add(extras);const index=cityIndex(data,places),graph=network(data.nodes,data.roads,null,true)
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),models={}
for(const k of ['male','female','M07','M14','F03','F05','F08','F14','C01','C02','C03','C04']){
  const glb=readFileSync('assets/runtime/'+k+'.glb'),end=20+glb.readUInt32LE(12),json=JSON.parse(glb.subarray(20,end))
  json.materials=json.materials?.map(({name})=>({name}));glb.fill(32,20,end);glb.write(JSON.stringify(json),20)
  models[k]=await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'')
}
const v=x=>({value:x}),cars=[],scene=new T.Scene(),people=new T.Scene()
const world=events({T,scene,people,index,nodes:data.nodes,edges:graph.edges,small:false,uniforms:{evening:v(new T.Vector4(0,0,1,12)),night:v(0),wet:v(0)},notify:t=>console.log('Says:',t),
  traffic:()=>({park(kind,x,z,heading){const c={kind,x,z,heading,fx:Math.sin(heading),fz:-Math.cos(heading),l:2.4,w:.95,speed:0,parked:true,owned:true};cars.push(c);return c},inspect:()=>cars}),animals:()=>null,blocked:()=>false,
  sky:{now:()=>({}),set(){}},receiveCityShadows:m=>{m.onBeforeCompile=()=>{};return m},lit:{},models,pedestrian,crowdClips,limbs,terrainUniforms:{terrainMap:v(null)},terrainVertex:''})
const c={pos,look:[0,-1],ride:null,hour:+hour,month:7,job:{at:null},air:false};world.update(.05,c)
let e=null;if(what[0]==='!'){c.job=null;e=world.now(what.slice(1));console.log(e)}else world.choose(what)
for(let t=0;t<+seconds;t+=.05)world.update(.05,c)
for(let i=0;i<4000&&world.inspect().casts.some(s=>/…/.test(s));i++)world.update(.001,c)
world.update(.01,c);console.log(JSON.stringify(world.inspect()).slice(0,900))
// Before a procession, or beside whatever stands.
const ahead=()=>{const q=world.plan.active[0],i=q.path?.findIndex(p=>Math.hypot(p[0]-q.x,p[1]-q.z)<1.2)??-1,p=q.path?.[i+11];e.at=[q.x,q.z];return p?[p[0]-q.dz*.9,2,p[1]+q.dx*.9]:[q.x+q.dx*-9-q.dz*2.4,2.2,q.z+q.dz*-9+q.dx*2.4]}
const W=1200,H=700,picture=new Uint8Array(W*H*3),depth=new Float32Array(W*H).fill(1e9),camera=new T.PerspectiveCamera(58,W/H,.2,300)
for(let y=0;y<H;y++)for(let x=0;x<W;x++)picture.set([176,196,214],(y*W+x)*3)
const E=eye&&eye!=='-'?n(eye):ahead(),O=to&&to!=='-'?n(to):[e.at[0],1.2,e.at[1]],ground=index.level(O[0],O[2]);camera.position.set(E[0],E[1]+index.level(E[0],E[2]),E[2]);camera.lookAt(O[0],O[1]+ground,O[2]);camera.updateMatrixWorld()
const VP=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),p=new T.Vector4()
function triangles(xyz,idx,colour){
  const m=xyz.length/3,q=new Float32Array(m*3)
  for(let i=0;i<m;i++){p.set(xyz[i*3],xyz[i*3+1],xyz[i*3+2],1).applyMatrix4(VP);q[i*3]=(p.x/p.w*.5+.5)*W;q[i*3+1]=(.5-p.y/p.w*.5)*H;q[i*3+2]=p.w}
  const count=idx?idx.length:m
  for(let k=0;k<count;k+=3){
    const a=idx?idx[k]:k,b=idx?idx[k+1]:k+1,d=idx?idx[k+2]:k+2,az=q[a*3+2],bz=q[b*3+2],cz=q[d*3+2];if(az<.25||bz<.25||cz<.25)continue
    const ax=q[a*3],ay=q[a*3+1],bx=q[b*3],by=q[b*3+1],cx=q[d*3],cy=q[d*3+1],area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(area)<1e-5)continue
    const X=i=>xyz[i*3],Y=i=>xyz[i*3+1],Z=i=>xyz[i*3+2],ux=X(b)-X(a),uy=Y(b)-Y(a),uz=Z(b)-Z(a),wx=X(d)-X(a),wy=Y(d)-Y(a),wz=Z(d)-Z(a);let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;const l=Math.hypot(nx,ny,nz)||1,light=.42+.3*Math.abs(ny/l)+.35*Math.abs((nx*.6+nz*.4)/l),[r,g,s]=colour(a)
    for(let y=Math.max(0,Math.ceil(Math.min(ay,by,cy)));y<=Math.min(H-1,Math.max(ay,by,cy));y++)for(let x=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));x<=Math.min(W-1,Math.max(ax,bx,cx));x++){
      const u=((bx-x)*(cy-y)-(by-y)*(cx-x))/area,w=((cx-x)*(ay-y)-(cy-y)*(ax-x))/area,t=1-u-w;if(u<0||w<0||t<0)continue
      const z=1/(u/az+w/bz+t/cz),o=y*W+x;if(z>=depth[o])continue;depth[o]=z
      picture[o*3]=255*Math.min(1,(r*light)**.4545);picture[o*3+1]=255*Math.min(1,(g*light)**.4545);picture[o*3+2]=255*Math.min(1,(s*light)**.4545)
    }
  }
}
// Ground and walls: half-metre squares with their level, and four-metre stubs where something is built.
const quads=[],tone=[]
const quad=(a,b,d,f,t)=>{quads.push(...a,...b,...d,...a,...d,...f);for(let i=0;i<6;i++)tone.push(t)}
for(let x=O[0]-34;x<O[0]+34;x+=.5)for(let z=O[2]-34;z<O[2]+34;z+=.5){
  const y=index.level(x,z),wall=index.inside(x+.25,z+.25,0)
  if(!wall)quad([x,y,z],[x+.5,y,z],[x+.5,y,z+.5],[x,y,z+.5],(Math.floor(x)+Math.floor(z))%2?[.24,.22,.2]:[.27,.25,.23])
  else for(const [dx,dz,a,b] of [[.75,.25,[x+.5,z],[x+.5,z+.5]],[-.25,.25,[x,z],[x,z+.5]],[.25,.75,[x,z+.5],[x+.5,z+.5]],[.25,-.25,[x,z],[x+.5,z]]])if(!index.inside(x+dx,z+dz,0))quad([a[0],y,a[1]],[b[0],y,b[1]],[b[0],y+4,b[1]],[a[0],y+4,a[1]],[.42,.2,.14])
}
triangles(quads,null,i=>tone[i])
const M=new T.Matrix4(),q=new T.Vector3(),s=new T.Vector3(),skin=[.36,.19,.11],col=(C,k,t)=>[C.getX(k)*t[0],C.getY(k)*t[1],C.getZ(k)*t[2]]
for(const root of [people,scene])root.traverse(o=>{
  if(!o.isMesh||!o.visible)return
  const g=o.geometry,P=g.attributes.position,C=g.attributes.color
  if(!o.isInstancedMesh){const a=new Float32Array(P.count*3);for(let k=0;k<P.count;k++){q.fromBufferAttribute(P,k).applyMatrix4(o.matrixWorld);a.set([q.x,q.y,q.z],k*3)}triangles(a,g.index?.array,k=>col(C,k,[1,1,1]));return}
  const moment=g.attributes.moment,c=moment&&[...castList()].find(c=>c.meshes.some(e=>e.mesh===o)),entry=c?.meshes.find(e=>e.mesh===o),part=entry&&!entry.wear?c.parts[c.meshes.indexOf(entry)]:null
  for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,M);const a=new Float32Array(P.count*3),tint=[1,1,1];if(!moment&&o.instanceColor)tint.splice(0,3,o.instanceColor.getX(i),o.instanceColor.getY(i),o.instanceColor.getZ(i))
    const t=part?part.bones.image.data:c?.table,w=part?part.bones.image.width/3:c?.bones.length,row=moment?.getX(i),S=g.attributes.skinWeight,I=g.attributes.skinIndex
    for(let k=0;k<P.count;k++){
      q.fromBufferAttribute(P,k)
      if(moment){s.set(0,0,0);for(let j=0;j<4;j++){const f=S.getComponent(k,j);if(!f)continue;const b=(row*w+I.getComponent(k,j))*12,{x,y,z}=q;s.x+=f*(t[b]*x+t[b+1]*y+t[b+2]*z+t[b+3]);s.y+=f*(t[b+4]*x+t[b+5]*y+t[b+6]*z+t[b+7]);s.z+=f*(t[b+8]*x+t[b+9]*y+t[b+10]*z+t[b+11])}q.copy(s)}
      q.applyMatrix4(M);a[k*3]=q.x;a[k*3+1]=q.y;a[k*3+2]=q.z
    }
    const U=g.attributes.upperDye,L=g.attributes.lowerDye,dyed=U&&U.getX(i)>=0,up=dyed?[U.getX(i),U.getY(i),U.getZ(i)]:[.4,.4,.44],low=dyed?[L.getX(i),L.getY(i),L.getZ(i)]:[.16,.17,.22],info=part?.info?.part
    triangles(a,g.index?.array,!moment||entry.wear||info==='WARDROBE'&&!dyed?k=>col(C,k,tint):info==='WARDROBE'?k=>C.getY(k)/Math.max(.01,C.getX(k))>.25&&C.getX(k)>.3?low:up:info==='FACE'?()=>skin:info==='BODY'?k=>P.getY(k)<-.8?[.03,.03,.03]:Math.abs(P.getX(k))>.47?skin:P.getY(k)<-.09?low:up:()=>[.02,.015,.012])
  }
})
function castList(){return world.casts()}
// Lorries and buses are drawn by the game; here a box.
for(const c of cars){const a=[],k=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,w])=>[c.x+c.fx*u*c.l-c.fz*w*c.w,c.z+c.fz*u*c.l+c.fx*w*c.w]),y=index.level(c.x,c.z);for(let i=0;i<4;i++){const [x,z]=k[i],[x2,z2]=k[(i+1)%4];a.push(x,y+.3,z,x2,y+.3,z2,x2,y+2.4,z2,x,y+.3,z,x2,y+2.4,z2,x,y+2.4,z)}triangles(a,null,()=>[.7,.7,.66])}
const raw=Buffer.alloc((W*3+1)*H);for(let y=0;y<H;y++)Buffer.from(picture.buffer,y*W*3,W*3).copy(raw,y*(W*3+1)+1)
const chunk=(type,d)=>{const b=Buffer.concat([Buffer.from(type),d]),l=Buffer.alloc(4),k=Buffer.alloc(4);l.writeUInt32BE(d.length);k.writeUInt32BE(crc32(b));return Buffer.concat([l,b,k])},head=Buffer.alloc(13)
head.writeUInt32BE(W,0);head.writeUInt32BE(H,4);head[8]=8;head[9]=2
writeFileSync(out,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]))
