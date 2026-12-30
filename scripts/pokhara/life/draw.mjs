// Pictures of the life of the lake without a browser: the director and the things of the game, the
// real avatars in their baked poses, a small software camera. Ground and water are plain sheets,
// houses are missing, clothes have one colour. For poses, sizes, and what stands where.
//   sh scripts/pokhara/run scripts/pokhara/life/draw.mjs <folder> [view ...]
import sharp from 'sharp'
import {mkdirSync} from 'node:fs'
import {index,data,rise,water} from './world.mjs'
import {cast} from './cast.mjs'
import {spots} from '../../../data/pokhara/life-spots.js'
import {ways} from '../../../data/pokhara/life-ways.js'
const T=await import('three'),{pokharaLife}=await import('../../../src/pokhara/life/index.js')
const [out,...only]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const W=720,H=450,clock={hour:9,day:140,rain:0,cloud:.13,fog:0},lighting={clock:()=>clock,setWeather(v){Object.assign(clock,v)}}
const u=()=>({value:new T.Color()}),uniforms={time:{value:0},fogColor:u(),night:{value:0},solarDir:{value:new T.Vector3()},direct:u()}
const skin={uniforms,side:T.DoubleSide,defines:{},vertexShader:'attribute vec3 shade;\nvoid main(){vP=drape(vP);}',fragmentShader:'void main(){vP=cameraPosition+vRelative;}'}
const camera=new T.PerspectiveCamera(50,W/H,.1,4000),lit=new Proxy({},{get:(o,k)=>typeof k==='string'?o[k]??={value:0}:undefined})
Date.now=()=>41234567
const began=performance.now(),life=await pokharaLife({scene:new T.Scene(),models:await cast(),lit,skin,index,data,small:false,camera,pace:async()=>{},warm:async()=>{}})
console.log('made in',Math.round(performance.now()-began),'ms')
const meshes=[];life.group.traverse(o=>{if(o.isInstancedMesh&&/^(pokhara|troupe)-/.test(o.name))meshes.push(o)})
const depth=new Float32Array(W*H),px=Buffer.alloc(W*H*3),sun=new T.Vector3(.5,.75,.35).normalize()
const v=[0,1,2].map(()=>new T.Vector3()),s=[0,1,2].map(()=>new T.Vector3()),n=new T.Vector3(),e=new T.Vector3(),mvp=new T.Matrix4()
function tri(c){
  n.subVectors(v[1],v[0]).cross(e.subVectors(v[2],v[0])).normalize()
  const light=.5+.5*Math.abs(n.dot(sun))
  for(let i=0;i<3;i++){const p=v[i],w=mvp.elements,q=w[3]*p.x+w[7]*p.y+w[11]*p.z+w[15];if(q<.12)return;s[i].set((( w[0]*p.x+w[4]*p.y+w[8]*p.z+w[12])/q+1)*W/2,(1-(w[1]*p.x+w[5]*p.y+w[9]*p.z+w[13])/q)*H/2,1/q)}
  const [A,B,C]=s,area=(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x);if(Math.abs(area)<1e-6)return
  const x0=Math.max(0,Math.ceil(Math.min(A.x,B.x,C.x)-.5)),x1=Math.min(W-1,Math.floor(Math.max(A.x,B.x,C.x)-.5)),y0=Math.max(0,Math.ceil(Math.min(A.y,B.y,C.y)-.5)),y1=Math.min(H-1,Math.floor(Math.max(A.y,B.y,C.y)-.5))
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const X=x+.5,Y=y+.5,b=((X-A.x)*(C.y-A.y)-(Y-A.y)*(C.x-A.x))/area,c2=((B.x-A.x)*(Y-A.y)-(B.y-A.y)*(X-A.x))/area,a=1-b-c2
    if(a<0||b<0||c2<0)continue
    const z=a*A.z+b*B.z+c2*C.z,o=y*W+x;if(z<=depth[o])continue
    depth[o]=z;for(let k=0;k<3;k++)px[o*3+k]=255*Math.min(1,Math.pow(c[k]*light,1/2.2))
  }
}
const M=new T.Matrix4(),col=new T.Color()
function paint(){
  camera.updateMatrixWorld();camera.updateProjectionMatrix();mvp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse.copy(camera.matrixWorld).invert())
  depth.fill(0);for(let i=0;i<W*H;i++){px[i*3]=176;px[i*3+1]=200;px[i*3+2]=218}
  const E=camera.position
  for(const [step,far,near] of [[1.5,45,0],[12,420,45]])for(let i=-Math.ceil(far/step);i<far/step;i++)for(let j=-Math.ceil(far/step);j<far/step;j++){
    const x=(Math.floor(E.x/step)+i)*step,z=(Math.floor(E.z/step)+j)*step;if(Math.max(Math.abs(x-E.x),Math.abs(z-E.z))<near-step)continue
    const wet=water(x+step/2,z+step/2),h=(a,b)=>wet?.03:rise(a,b)-(near?.4:0),c=wet?[.12,.27,.32]:(i+j)&1?[.3,.36,.2]:[.33,.39,.22]
    v[0].set(x,h(x,z),z);v[1].set(x+step,h(x+step,z),z);v[2].set(x,h(x,z+step),z+step);tri(c)
    v[0].set(x+step,h(x+step,z+step),z+step);v[1].set(x+step,h(x+step,z),z);v[2].set(x,h(x,z+step),z+step);tri(c)
  }
  for(const m of meshes){
    if(!m.visible)continue
    const g=m.geometry,ix=g.index,p=g.attributes.position,k=ix?ix.count:p.count,man=m.userData.baked
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,M)
      let c=[1,1,1],a=0,b=0,f=0
      if(man){col.set(g.attributes.paint.getX(i));c=[.35+.5*col.r,.28+.5*col.g,.22+.5*col.b];const t=g.attributes.act,q=t.getZ(i)*t.getY(i);a=t.getX(i)+Math.floor(q);b=t.getX(i)+(Math.floor(q)+1)%t.getY(i);f=q%1}
      const dye=g.attributes.dye,shade=g.attributes.shade
      for(let j=0;j<k;j+=3){
        for(let l=0;l<3;l++){
          const o=ix?ix.getX(j+l):j+l
          if(man){const t=man.poses.image.data,A=(a*man.count+o)*4,B=(b*man.count+o)*4;v[l].set(t[A]*(1-f)+t[B]*f,t[A+1]*(1-f)+t[B+1]*f,t[A+2]*(1-f)+t[B+2]*f)}else v[l].fromBufferAttribute(p,o)
          v[l].applyMatrix4(M)
        }
        if(!man){const o=ix?ix.getX(j):j;c=[shade.getX(o)*dye.getX(i),shade.getY(o)*dye.getY(i),shade.getZ(o)*dye.getZ(i)]}
        tri(c)
      }
    }
  }
}
// [look at x, z, hour, from how far, bearing of the eye, height of the eye, height looked at] or a thing to look for.
const at=(p,hour,d,a=.4,up=1.7,to=.8)=>({p,hour,d,a:p[2]===undefined?a:p[2]+a,up,to})
const views={
  fire:at(spots.fires[0],20,5.2,.5,2.2),yoga:at(spots.yoga[0],6.4,6,.6,2.2),corn:at(spots.corn[0],16.5,3.4,.45),bicycles:at(spots.bicycles[0],12,6,.5),jetty:{p:[-1300,196],hour:9.5,d:9,a:.6,up:3,to:.8,runs:60},stall:at(spots.stalls[0],12,5,.4),beads:at(spots.beads[0],12,3.6,.4,1.6,.6),
  ferry:{find:'hull',hour:9.5,d:5.5,a:.7,up:1.9,to:.6,from:[-1395,205]},tour:{find:'vest',hour:11,d:5,a:2.4,up:1.7,to:.6,from:[-1400,60]},fisher:{find:'net',hour:6.5,d:8,a:1.1,up:2.2,to:1,from:[-1314,98]},
  wing:{find:'harness',hour:12,d:9,a:.8,up:2,to:4.5,from:[-1700,-3700],y:1},wingside:{find:'harness',hour:12,d:4.2,a:1.5,up:1.2,to:1.1,from:[-1700,-3700],y:1},
  mule:{find:'mule',hour:10.5,d:7,a:.9,up:2,to:.8,path:'sarangkot'},porter:{find:'doko',hour:10.5,d:4,a:.8,up:1.6,to:.95,path:'sarangkot'},trekker:{find:'pack',hour:10.5,d:4,a:2.4,up:1.6,to:.95,path:'sarangkot'},
  wader:{find:'wader',hour:13,d:6,a:.8,up:1.6,to:.3,from:[-1283,40]},vulture:{find:'vulture',hour:13,d:5,a:.8,up:-1,to:0,from:[-1500,-2700],y:1},walk:at([-1268,-120],6.6,14,.3,1.7)
}
const aim=(p,q)=>{camera.position.set(...p);camera.lookAt(...q);camera.updateMatrixWorld()}
for(const [name,o] of Object.entries(views)){
  if(only.length&&!only.includes(name))continue
  Object.assign(clock,{hour:o.hour,rain:0,cloud:.13});life.jump()
  let p=o.p,y=null,h=0
  if(o.find){
    const tries=o.path?ways[o.path].filter((q,i,l)=>i%Math.max(1,Math.floor(l.length/60))===0):Array(60).fill(o.from)
    for(const q of tries){
      for(let k=0;k<4&&y===null;k++){
        const a=k*Math.PI/2;aim([q[0],rise(...q)+3,q[1]],[q[0]+20*Math.sin(a),rise(...q)+(o.y?30*(k&1):2),q[1]-20*Math.cos(a)])
        life.jump();life.update(q,.25,lighting,true)
        const m=meshes.find(m=>m.visible&&m.name.startsWith('pokhara-'+o.find)&&!/Far/.test(m.name));if(m){m.getMatrixAt(0,M);p=[M.elements[12],M.elements[14]];y=M.elements[13]-(o.find==='doko'||o.find==='pack'||o.find==='vest'?1.1:0);h=Math.atan2(M.elements[8],-M.elements[10])}
      }
      if(y!==null)break
      for(let k=0;k<16;k++)life.update(q,.25,lighting,true)
    }
    if(y===null){console.log(name,'not found');continue}
  }
  const base=y??rise(p[0],p[1]),a=o.a+h,eye=[p[0]+o.d*Math.sin(a),base+o.up,p[1]-o.d*Math.cos(a)]
  aim(eye,[p[0],base+o.to,p[1]]);if(!o.find)life.jump();life.update(p,0,lighting,true)
  for(let k=0;k<(o.runs??0)*8&&!meshes.some(m=>m.visible&&m.name==='troupe-F140');k++)life.update(p,.25,lighting,true)
  paint()
  await sharp(px,{raw:{width:W,height:H,channels:3}}).jpeg({quality:85}).toFile(out+'/'+name+'.jpg')
  console.log(name,p.map(v=>+v.toFixed(1)).join(' '),meshes.filter(m=>m.visible).map(m=>m.name.replace('pokhara-','')+':'+m.count).join(' '))
}
console.log('done in',Math.round(performance.now()-began),'ms')
