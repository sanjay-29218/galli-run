// The people and things of src/events without a browser: poses the real avatars, hangs their
// costumes on them and draws everything flat-shaded into a PNG to look at.
//   node scripts/events-people-check.mjs out.png role:pose,role:pose…   people, front and side
//   node scripts/events-people-check.mjs out.png +kumari,+tanker…       things
import {readFileSync,writeFileSync} from 'node:fs'
import {deflateSync,crc32} from 'node:zlib'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {pedestrian,crowdClips} from '../src/people.js'
import {limbs} from '../src/life-pose.js'
import {troupes} from '../src/events/people.js'
import {costumes} from '../src/events/costumes.js'
import {roles} from '../src/events/roles.js'
import {workshop} from '../src/events/things.js'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function model(file){
  const glb=readFileSync('assets/runtime/'+file+'.glb'),end=20+glb.readUInt32LE(12),json=JSON.parse(glb.subarray(20,end))
  json.materials=json.materials?.map(({name})=>({name}));glb.fill(32,20,end);glb.write(JSON.stringify(json),20)
  return loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'')
}
const [out,list]=process.argv.slice(2),shows=list.split(',')
const W=170,H=300,wide=shows[0][0]==='+'?420:W*2,high=shows[0][0]==='+'?520:H,cols=Math.min(shows.length,shows[0][0]==='+'?3:6),rows=Math.ceil(shows.length/cols),PW=wide*cols,PH=high*rows
const picture=new Uint8Array(PW*PH*3).fill(196),depth=new Float32Array(PW*PH).fill(-1e9)
// p: vertices in metres; seen from the front, turned by `turn`.
function draw(p,index,colour,ox,oy,w,h,scale,turn,up){
  const s=Math.sin(turn),c=Math.cos(turn),n=p.length/3,q=new Float32Array(n*3)
  for(let i=0;i<n;i++){const x=p[i*3],y=p[i*3+1],z=p[i*3+2];q[i*3]=ox+w/2+(x*c+z*s)*scale;q[i*3+1]=oy+h-14-(y-up)*scale;q[i*3+2]=(-x*s+z*c)}
  const count=index?index.length:n
  for(let k=0;k<count;k+=3){
    const [a,b,d]=index?[index[k],index[k+1],index[k+2]]:[k,k+1,k+2]
    const ax=q[a*3],ay=q[a*3+1],bx=q[b*3],by=q[b*3+1],cx=q[d*3],cy=q[d*3+1],area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(area)<1e-6)continue
    const az=q[a*3+2]*scale,bz=q[b*3+2]*scale,cz=q[d*3+2]*scale
    let nx=(by-ay)*(cz-az)-(bz-az)*(cy-ay),ny=(bz-az)*(cx-ax)-(bx-ax)*(cz-az),nz=area;const l=Math.hypot(nx,ny,nz)||1,light=.35+.65*Math.abs((nx*.3+ny*.5*Math.sign(-nz||1)*-1+nz*.8)/l)
    for(let y=Math.max(oy,Math.ceil(Math.min(ay,by,cy)));y<=Math.min(oy+h-1,Math.max(ay,by,cy));y++)for(let x=Math.max(ox,Math.ceil(Math.min(ax,bx,cx)));x<=Math.min(ox+w-1,Math.max(ax,bx,cx));x++){
      const u=((bx-x)*(cy-y)-(by-y)*(cx-x))/area,v=((cx-x)*(ay-y)-(cy-y)*(ax-x))/area,t=1-u-v;if(u<0||v<0||t<0)continue
      const z=u*az+v*bz+t*cz,o=y*PW+x;if(z<=depth[o])continue;depth[o]=z
      const [r,g,e]=colour(a);picture[o*3]=255*Math.min(1,(r*light)**.4545);picture[o*3+1]=255*Math.min(1,(g*light)**.4545);picture[o*3+2]=255*Math.min(1,(e*light)**.4545)
    }
  }
}
const cell=i=>[(i%cols)*wide,Math.floor(i/cols)*high],tint=new T.Color()
if(shows[0][0]==='+'){
  const shop=workshop({T,lit:{},receiveCityShadows:m=>m})
  shows.forEach((name,i)=>{
    const s=shop.get(name.slice(1)),[ox,oy]=cell(i),g=s.geometry,box=new T.Box3().setFromBufferAttribute(g.attributes.position),size=Math.max((box.max.y-Math.min(0,box.min.y))/(high-40),Math.max(box.max.z-box.min.z,box.max.x-box.min.x)*1.15/wide)
    const put=(g,at=[0,0,0])=>{const p=Float32Array.from(g.attributes.position.array),c=g.attributes.color;for(let k=0;k<p.length;k+=3){p[k]+=at[0];p[k+1]+=at[1];p[k+2]+=at[2]}draw(p,g.index?.array,a=>[c.getX(a),c.getY(a),c.getZ(a)],ox,oy,wide,high,1/size,.62,Math.min(0,box.min.y))}
    put(g);for(const w of s.wheels??[])put(s.wheel,w)
    console.log(name,'triangles',g.attributes.position.count/3|0,'high',box.max.y.toFixed(2),'long',(box.max.z-box.min.z).toFixed(2),'wide',(box.max.x-box.min.x).toFixed(2))
  })
}else{
  const actors=shows.map(s=>{const [role,pose='stand']=s.split(':');if(!roles[role])throw Error('No role '+role);return {name:s,role:{...roles[role],poses:['stand','walk',pose]},pose,phase:.3,scale:1,seed:.4,x:0,y:0,z:0,yaw:Math.PI}})
  const kinds=[...new Set(actors.map(a=>a.role.kind))],models={};for(const k of ['male','female',...kinds])models[k]=await model(k)
  const people=new T.Scene(),cast=troupes({T,models,lit:{},pedestrian,crowdClips,limbs,receiveCityShadows:m=>{m.onBeforeCompile=()=>{};return m},costumes,people,scene:people,lod:()=>0})
  for(const a of actors)cast.add(a);const start=performance.now();while([...cast.casts.values()].some(c=>!c.ready||c.behind||c.stale)&&performance.now()-start<50000)cast.update(.016,()=>true)
  console.log('Posed in',(performance.now()-start).toFixed(0),'ms')
  actors.forEach((a,i)=>{
    const c=a.cast,row=c.first[a.pose]+Math.floor(a.phase*10),w=c.bones.length,[ox,oy]=cell(i),mats=c.bones.map((_,b)=>new T.Matrix4().copy(c.matrix(b,row))),v=new T.Vector3(),q=new T.Vector3(),all=new T.Box3()
    const bone=n=>{const e=mats[c.bones.indexOf(n)];return e}
    for(const e of c.meshes){
      if(e.wear&&!a.role.with?.includes(e.wear))continue
      const g=e.mesh.geometry,{position:P,skinIndex:I,skinWeight:S,color:C}=g.attributes,p=new Float32Array(P.count*3)
      const part=e.wear?null:c.parts[c.meshes.indexOf(e)]
      // Other skeletons (the wardrobe's) have tables of their own; only those that share the body's are drawn right.
      const table=part?part.bones.image.data:c.table,width=part?part.bones.image.width/3:w,m=part&&table!==c.table?Array.from({length:width},(_,b)=>{const o=(row*width+b)*12,t=table;return new T.Matrix4().set(t[o],t[o+1],t[o+2],t[o+3],t[o+4],t[o+5],t[o+6],t[o+7],t[o+8],t[o+9],t[o+10],t[o+11],0,0,0,1)}):mats
      for(let k=0;k<P.count;k++){
        v.set(0,0,0);for(let j=0;j<4;j++){const f=S.getComponent(k,j);if(f)v.addScaledVector(q.fromBufferAttribute(P,k).applyMatrix4(m[I.getComponent(k,j)]),f)}
        p[k*3]=v.x;p[k*3+1]=v.y;p[k*3+2]=v.z
        all.expandByPoint(v)
      }
      const info=part?.info?.part,up=tint.set(a.role.up??0x8a8a90).toArray(),low=tint.set(a.role.low??0x55555c).toArray(),skin=[.38,.2,.12]
      const colour=e.wear||info==='WARDROBE'&&a.role.up==null?k=>C?[C.getX(k),C.getY(k),C.getZ(k)]:up:info==='WARDROBE'?k=>{const r=C.getX(k),h=C.getY(k)/Math.max(.01,r);return h>.25&&r>.3?low:up}:info==='BODY'||!info?k=>{const x=Math.abs(P.getX(k)),y=P.getY(k);return y<-.8?[.03,.03,.03]:x>.47?skin:y<-.09?low:up}:info==='FACE'?()=>skin:()=>[.02,.015,.012]
      for(const [n,turn] of [[0,0],[1,Math.PI/2]])draw(p,g.index?.array,colour,ox+n*W,oy,W,H,H/3.05,turn,0)
    }
    console.log(a.name.padEnd(18),'from',all.min.y.toFixed(2),'to',all.max.y.toFixed(2),'crown',c.crown.toFixed(2),'face',c.face?.map(v=>v.toFixed(2)).join(),'parts',c.meshes.filter(e=>!e.wear).length,'hands',['L_Hand','R_Hand'].map(n=>bone(n)?'ok':'none').join())
  })
}
const raw=Buffer.alloc((PW*3+1)*PH);for(let y=0;y<PH;y++)Buffer.from(picture.buffer,y*PW*3,PW*3).copy(raw,y*(PW*3+1)+1)
const chunk=(type,data)=>{const b=Buffer.concat([Buffer.from(type),data]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(data.length);c.writeUInt32BE(crc32(b));return Buffer.concat([l,b,c])},head=Buffer.alloc(13)
head.writeUInt32BE(PW,0);head.writeUInt32BE(PH,4);head[8]=8;head[9]=2
writeFileSync(out,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]))
