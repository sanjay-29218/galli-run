// Original metre-scale coachwork, trim and painted signs. Run from the repo root.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {weld} from '@gltf-transform/functions'
import {Document,NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions'
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer'
import {writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {CARS} from '../src/car.js'
import {BIKES} from '../src/ride.js'
import {boarding} from '../src/vehicles.js'
import {openBrowser} from './headless.mjs'
import {readFileSync} from 'node:fs'
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder})
let doc,buffer,scene
function start(){
  doc=new Document();buffer=doc.createBuffer();scene=doc.createScene()
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
}
async function save(name){
  await doc.transform(weld())
  const bytes=await io.writeBinary(doc)
  writeFileSync('assets/runtime/'+name+'.glb',bytes)
  console.log(name,bytes.length,'bytes')
}
const pi=Math.PI,black=0x1b2025,rubber=0x25252a,steel=0x9ea3a7,cream=0xffecd3,chrome=0xc9d1d3,glass=0x122135,red=0xc51e25,gold=0xffae28,white=0xf7f5ee
// The atlas uses the game's existing OFL face, including its Devanagari shaping.
const variants={cab:'taxi',sedan:'hatch',ev:'hatch',coach:'bus',school:'private',freight:'tipper',tanker:'tipper',ambulance:'van'}
// Kinds with a twin have no body here; counting them would shift every sign below.
const cars=[...Object.keys(CARS).filter(k=>!CARS[k].twin),...Object.keys(variants)]
const digits=n=>String(n).replace(/\d/g,n=>'०१२३४५६७८९'[n])
const labels=[
 ['TAXI','#ffd126','#19191c'],['कीर्तिपुर  •  रत्नपार्क','#103373','#fffbe5'],['नेपाल यातायात','#12603b','#fff8db'],
 ['हर्न बजाउनुहोस्','#103445','#ffed93'],['फूलको बाटो','#b41e24','#fff8c7'],['नगर प्रहरी','#15336b','#f5fafc'],
 ['घरदैलो सेवा','#fceacd','#115776'],['सफा टेम्पो','#0d7152','#fdfcf3'],['रत्नपार्क  •  पाटन','#13272e','#f5e473'],
 ...cars.map((k,i)=>{
   const taxi=k==='taxi'||k==='cab',priv=['hatch','sedan','pickup','jeep','school','van','ev'].includes(k)
   const bg=['ev','tempo'].includes(k)?'#036444':k==='police'?'#f7f3e3':priv?'#ae1622':'#101419'
   return ['बा '+digits(i%8+1)+' '+(taxi?'ज':priv?'च':'ख')+' '+digits(3124+307*i),bg,k==='police'?'#9c1021':'#fffbe5']
 }),
 ['हिमशिखर डिलक्स','#891d24','#ffedbb'],['विद्यालय बस','#fec443','#121620'],['खानेपानी','#175389','#fffce9'],
 ['एम्बुलेन्स','#f4f2df','#c51c31'],['स्वागत छ','#083f60','#fedad4'],['काठमाडौँ  •  पोखरा','#541b41','#ffe287'],
 ['उपत्यका सेवा','#114284','#fff7cf'],['बिस्तारै हिँडौँ','#b42c21','#fceabd'],['जय नेपाल','#165690','#ffec78'],
 ['गन्तव्य','#166951','#ffe2ba'],['बा ७ प ५९६२','#aa1719','#fff7ee']
]
const signFor={bus:34,private:2,coach:28,school:29,tanker:30,ambulance:31,freight:32,tipper:4,tempo:7,micro:8,van:6,police:5}
async function atlas(){
  const browser=await openBrowser()
  try{
    const page=await browser.newPage()
    const fonts=['devanagari','latin'].map(n=>readFileSync('node_modules/@fontsource/yatra-one/files/yatra-one-'+n+'-400-normal.woff2').toString('base64'))
    const data=await page.evaluate(async({labels,fonts})=>{
      for(const [i,src] of fonts.entries()){
        const f=new FontFace('f'+i,'url(data:font/woff2;base64,'+src+')')
        document.fonts.add(await f.load())
      }
      const c=document.createElement('canvas');c.width=1024;c.height=2560
      const ctx=c.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle'
      labels.forEach(([text,bg,fg],i)=>{
        const x=i%2*512,y=(i>>1)*128
        ctx.fillStyle=bg;ctx.fillRect(x,y,512,128)
        ctx.strokeStyle=fg;ctx.lineWidth=2;ctx.strokeRect(x+6,y+6,500,116)
        if(i>=28||i===2||i===3||i===4){
          ctx.save()
          for(const side of [-1,1])for(let j=0;j<12;j++){
            ctx.fillStyle=['#f19634','#ffeab2','#4fb8ae'][j%3]
            ctx.beginPath();ctx.arc(x+23+42*j,y+64+side*50,3.4,0,Math.PI*2);ctx.fill()
          }
          ctx.restore()
        }
        ctx.font='94px f0,f1';ctx.fillStyle=fg
        ctx.save()
        if(i>=28||i===2||i===3){ctx.shadowColor='#220d16';ctx.shadowOffsetX=2;ctx.shadowOffsetY=3}
        ctx.fillText(text,x+256,y+71,470)
        ctx.restore()
      })
      return c.toDataURL().split(',')[1]
    },{labels,fonts})
    const bytes=Buffer.from(data,'base64')

    await sharp(bytes).webp({quality:93}).toFile('assets/runtime/car-signs-hd.webp')
  }finally{await browser.close()}
}
if(!process.argv.includes('--mesh'))await atlas()

// _RIG.x is surface treatment, yzw the wheel pivot. Negative material ids
// distinguish the driver from the empty seats when a vehicle is parked.
let pos,norm,col,uv,rig,idx,pivot,level,driver
function begin(lod){pos=[];norm=[];col=[];uv=[];rig=[];idx=[];pivot=[0,0,0];driver=false;level=lod}
function add(g,c,tag=0,sign=-1){
  const start=pos.length/3,a=g.attributes,b=new T.Color(c)
  for(let i=0;i<a.position.count;i++){
    for(let j=0;j<3;j++){
      pos.push(Math.round(a.position.getComponent(i,j)*2048)/2048)
      norm.push(Math.round(a.normal.getComponent(i,j)*512)/512)
      col.push(Math.round(255*(a.color?a.color.getComponent(i,j):[b.r,b.g,b.b][j])))
    }
    // Store optional attachments inside the seat so the city's depth-only
    // override never casts a ghost passenger or a permanent delivery box.
    if(tag>=11){
      for(let j=0;j<3;j++)pos[pos.length-3+j]=pos[pos.length-3+j]*.125+[0,.62,-.32][j]
    }
    rig.push(driver?-tag-1:tag,...pivot)
    if(sign<0)uv.push(0,0)
    else uv.push((sign%2+.008+.984*a.uv.getX(i))/2,((sign>>1)+.01+.98*(1-a.uv.getY(i)))/20)
  }
  const n=g.index?.count??a.position.count
  for(let j=0;j<n;j++)idx.push(start+(g.index?g.index.getX(j):j))
}
function finish(name){
  const acc=(type,arr)=>doc.createAccessor().setType(type).setArray(arr).setBuffer(buffer)
  const prim=doc.createPrimitive().setIndices(acc('SCALAR',new Uint16Array(idx)))
  for(const [key,type,arr] of [['POSITION','VEC3',pos],['NORMAL','VEC3',norm],['COLOR_0','VEC3',col],['TEXCOORD_0','VEC2',uv],['_RIG','VEC4',rig]]){
    const color=key==='COLOR_0'
    prim.setAttribute(key,acc(type,color?new Uint8Array(arr):new Float32Array(arr)).setNormalized(color))
  }
  console.log(name,level,idx.length/3)
  if(pos.length/3>65535||idx.length/3>[BIKES[name]?12000:18000,3000,500][level])throw Error('Mesh budget '+name)
  scene.addChild(doc.createNode(name+'_'+level).setMesh(doc.createMesh().addPrimitive(prim)))
}
const V=a=>new T.Vector3(...a)
function box(c,x,y,z,w,h,d,tag=0,round=0,rz=0,rx=0){
  const g=round&&!level?new RoundedBoxGeometry(w,h,d,1,round):new T.BoxGeometry(w,h,d)
  add(g.rotateZ(rz).rotateX(rx).translate(x,y,z),c,tag)
}
function ball(c,x,y,z,w,h,d,tag=0){
  add(new T.SphereGeometry(1,level?5:8,level?3:6).scale(w,h,d).translate(x,y,z),c,tag)
}
function bar(c,a,b,r,tag=0,n=level?4:7){
  const A=V(a),B=V(b),v=B.clone().sub(A),g=new T.CylinderGeometry(r,r,v.length(),n,1,true)
  add(g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())).translate(...A.lerp(B,.5).toArray()),c,tag)
}
function face(c,a,b,d,e,tag=0,sign=-1){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...d,...e],3))
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
  g.setIndex([0,1,2,2,3,0]);g.computeVertexNormals();add(g,c,tag,sign)
}
function plate(id,x,y,z,w,h,side=1,end=true){
  const p=(u,v)=>[x+(end?side*u:0),y+v,z+(end?0:-side*u)]
  face(white,p(-w/2,-h/2),p(w/2,-h/2),p(w/2,h/2),p(-w/2,h/2),5,id)
}
function wheel(x,y,z,wide){
  const s=Math.sign(x)||1,n=[24,10,6][level],edge=x+s*wide*.5
  pivot=[x,y,z]
  function disc(c,r,l,u,tag=0){
    add(new T.CylinderGeometry(r,r,l,n).rotateZ(pi/2).translate(u,y,z),c,tag)
  }
  disc(rubber,y,wide,x)
  if(level<2)disc(steel,y*.61,.02,edge,2)
  if(!level){
    // Moulded shoulder, grooves, staggered tread blocks and inset wheel nuts.
    for(const offset of [-.39,.39])add(new T.TorusGeometry(.9*y,.102*y,5,n).rotateY(pi/2).translate(x+wide*offset,y,z),black)
    for(const u of [-.17,.17])add(new T.TorusGeometry(y,.005,3,n).rotateY(pi/2).translate(x+wide*u,y,z),0x101215)
    disc(black,.5*y,.025,edge+s*.004)
    disc(chrome,.203*y,.046,edge+s*.012,2)
    const spokes=y>.42?9:6
    for(let i=0;i<spokes;i++){
      const a=i*pi*2/spokes,dy=Math.sin(a)*y,dz=Math.cos(a)*y
      box(steel,edge+s*.024,y+dy*.34,z+dz*.34,.02,y*.13,y*.42,2,0,0,-a)
      add(new T.CylinderGeometry(.012,.012,.013,5).rotateZ(pi/2).translate(edge+s*.039,y+dy*.15,z+dz*.15),black)
    }
    for(let i=0;i<36;i++){
      const a=i*pi/18
      const p=(u,t)=>[x+wide*u,y+Math.sin(a+t)*(y+.002),z+Math.cos(a+t)*(y+.002)]
      for(const side of [-1,1])face(0x121215,p(0,0),p(.39*side,.045),p(.39*side,.071),p(0,.026))
    }
  }
  pivot=[0,0,0]
}
function person(x,y,z,bike=false,moto=false){
  const skin=0xab6948,shirt=0xffffff,tilt=moto?.23:.03
  driver=!bike
  ball(shirt,x,y+.25,z+tilt*.6,.218,.311,.138,8)
  ball(skin,x,y+.63,z+tilt,.114,.15,.118)
  ball(black,x,y+.71,z+tilt-.016,.126,.097,.124)
  if(bike){
    ball(white,x,y+.67,z+tilt,.159,.181,.165,9)
    ball(0x122233,x,y+.674,z+tilt+.08,.151,.109,.121,2)
    box(black,x,y+.54,z+tilt+.1,.235,.074,.142,0,.035)
    if(!level){
      // Visor hinges, nape trim, reflective strip and jacket hem.
      for(const s of [-1,1]){
        ball(black,s*.151,y+.673,z+tilt+.029,.015,.033,.031)
        ball(steel,s*.163,y+.673,z+tilt+.029,.007,.015,.014,2)
      }
      ball(black,0,y+.556,z+tilt,.146,.056,.147)
      ball(0xb3bcc3,0,y+.615,z+tilt-.147,.056,.012,.016,2)
      ball(0xbebab5,0,y+.057,z+tilt*.59,.181,.048,.129,8)
      bar(0x333438,[0,y+.101,z+tilt*.6+.126],[0,y+.483,z+tilt*.6+.113],.008)
    }
  }
  for(const s of [-1,1]){
    const elbow=[x+s*.254,y+.19,z+tilt+.11]
    bar(shirt,[x+s*.159,y+.41,z+tilt],elbow,.075,8)
    const hand=bike?[s*.27,moto?.91:1.12,moto?.35:.13]:[x+s*.15,y+.27,z+.47]
    bar(shirt,elbow,hand,.057,8);ball(skin,...hand,.043,.049,.055)
    if(bike){
      ball(white,...elbow,.073,.072,.071,8)
      if(!level){
        const cuff=elbow.map((v,j)=>v*.24+hand[j]*.76)
        bar(0xc3bdb4,cuff,hand,.061,8)
        ball(0xccc9c2,x+s*.146,y+.409,z+tilt,.092,.113,.102,8)
        bar(0x76716a,[x+s*.081,y+.46,z+tilt*.68-.101],[x+s*.145,y+.39,z+tilt*.68-.094],.009,8)
      }
    }
    if(bike){
      const knee=[s*.19,y-.2,z+.34],foot=[s*.158,.42,moto?-.3:.13]
      bar(0x283243,[s*.105,y,z],knee,.103)
      bar(0x283243,knee,foot,.078);ball(0x283243,...knee,.1,.101,.099)
      box(black,foot[0],foot[1],foot[2]+.045,.145,.12,.29,0,.052)
    }
  }
  driver=false
}
// Variants share one draw. A topi and a shawl have separate visibility tags.
function loadout(moto){
  const y=moto?.974:.854,z=moto?-.63:-.582
  if(level===2){
    ball(white,0,y+.28,z,.208,.334,.149,12)
    ball(0x4f3025,0,y+.64,z,.148,.172,.146,11)
  }else{
    ball(white,0,y+.25,z,.207,.323,.151,12)
    ball(0xb9754f,0,y+.623,z+.025,.111,.147,.116,11)
    ball(black,0,y+.692,z-.006,.122,.104,.12,11)
    if(!level){
      ball(0xab643b,0,y+.624,z+.139,.021,.031,.024,11)
      bar(0x76372d,[-.028,y+.571,z+.133],[.028,y+.571,z+.133],.005,11)
      for(const s of [-1,1]){
        ball(0xba774e,s*.11,y+.627,z+.018,.021,.035,.024,11)
        ball(0x241918,s*.047,y+.645,z+.129,.015,.009,.009,11)
        bar(0x3c221c,[s*.026,y+.661,z+.136],[s*.062,y+.664,z+.12],.005,11)
      }
    }
    // Muted woven Dhaka topi and contrast band.
    add(new T.CylinderGeometry(.118,.129,.136,12).scale(1,1,1.07).rotateZ(.12).translate(0,y+.748,z),0xa45242,13)
    add(new T.CylinderGeometry(.132,.133,.023,12).rotateZ(.12).translate(0,y+.716,z),0xe3c19c,13)
    if(!level)for(let j=0;j<24;j++){
      const a=j*pi/12
      box(j%2?cream:0x282136,.123*Math.sin(a),y+.753+.014*Math.sin(a),z+.132*Math.cos(a),.017,.024,.018,13,0,.78)
    }
    ball(black,0,y+.56,z-.108,.09,.18,.076,14)
    ball(white,0,y+.425,z,.247,.113,.171,14)
    box(white,.076,y+.22,z-.136,.163,.417,.039,14,.018,-.16)
    box(gold,.104,y+.059,z-.159,.162,.024,.008,14,0,-.16)
    for(const s of [-1,1]){
      const elbow=[s*.231,y+.156,z+.099],hand=[s*.193,y+.162,z+.364]
      bar(white,[s*.149,y+.403,z],elbow,.071,12)
      ball(white,...elbow,.069,.069,.069,12)
      bar(white,elbow,hand,.055,12);ball(0xb9754f,...hand,.051,.048,.064,11)
      const knee=[s*.245,y-.15,z+.275],foot=[s*.203,.427,z+.057]
      bar(0x252737,[s*.109,y,z],knee,.092,11)
      bar(0x252737,knee,foot,.065,11);ball(0x252737,...knee,.091,.088,.091,11)
      box(black,foot[0],foot[1],foot[2]+.052,.129,.094,.251,11,.039)
    }
  }
  box(white,0,y+.175,z-.037,.517,.402,.434,16,.042)
  box(black,0,y+.31,z-.037,.528,.026,.447,15)
  if(level<2){
    box(white,0,y+.346,z-.037,.533,.072,.456,16,.02)
    box(cream,0,y+.047,z-.037,.521,.033,.44,15)
    for(const s of [-1,1])box(black,s*.17,y+.143,z-.26,.036,.283,.022,15)
    box(white,0,y+.19,z-.261,.201,.092,.015,15,.007)
  }
}
// The source meshes use one textured primitive for the panels, mechanical
// parts and saddle. Split by face so the frame and tyres keep their finish.
function bikeBody(g,moto){
  const flat=g.toNonIndexed(),{position:p,color:rgb}=flat.attributes
  const paint=[],fixed=[]
  for(let i=0;i<p.count;i+=3){
    const y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3
    if(!moto&&z<-.57&&y>.872)continue // original hard case
    const panel=moto?(y>.7&&z>-.1&&z<.406||y>.655&&y<.87&&z<-.26||z>.54&&y>.8&&y<.98)
      :(y>.4&&y<.76&&z<.02||y>.4&&y<1.015&&z>.384||y>1&&y<1.154&&z>.126&&z<.365||y>.386&&y<.58&&z>.55)
    if(panel)for(let j=i;j<i+3;j++){
      const lum=.77+.29*rgb.getX(j)
      rgb.setXYZ(j,lum,lum,lum)
    }
    const indices=panel?paint:fixed
    indices.push(i,i+1,i+2)
  }
  for(const [tag,indices] of [fixed,paint].entries()){
    const out=new T.BufferGeometry()
    for(const key of ['position','normal','color']){
      const a=flat.attributes[key],values=[]
      for(const j of indices)values.push(a.getX(j),a.getY(j),a.getZ(j))
      out.setAttribute(key,new T.Float32BufferAttribute(values,3))
    }
    add(out,white,tag)
  }
}
async function motor(name){
  const d=await io.read('assets/runtime/'+name+'.glb')
  const tex=d.getRoot().listTextures()[0],{data,info}=await sharp(tex.getImage()).removeAlpha().raw().toBuffer({resolveWithObject:true})
  for(const node of d.getRoot().listNodes()){
    if(!node.getMesh()||/kickstand|^lid_/.test(node.getName()))continue
    const wheel=node.getName().match(/wheel_[FR]/)?.[0]
    if(wheel)pivot=d.getRoot().listNodes().find(n=>n.getName()===wheel).getWorldTranslation()
    for(const prim of node.getMesh().listPrimitives()){
      const g=new T.BufferGeometry(),m=prim.getMaterial()
      for(const [key,name] of [['position','POSITION'],['normal','NORMAL']]){
        const a=prim.getAttribute(name),values=[]
        for(let i=0;i<a.getCount();i++)values.push(...a.getElement(i,[]))
        g.setAttribute(key,new T.Float32BufferAttribute(values,3))
      }
      g.setIndex(Array.from(prim.getIndices().getArray()));g.applyMatrix4(new T.Matrix4().fromArray(node.getWorldMatrix()))
      const c=new T.Color().fromArray(m.getBaseColorFactor())
      if(m.getBaseColorTexture()){
        const u=prim.getAttribute('TEXCOORD_0'),rgb=[]
        for(let i=0;i<u.getCount();i++){
          const [x,y]=u.getElement(i,[]),j=(Math.floor((x%1+1)%1*info.width)+Math.floor((y%1+1)%1*info.height)*info.width)*3
          rgb.push(...new T.Color(data[j]/255,data[j+1]/255,data[j+2]/255).convertSRGBToLinear().toArray())
        }
        g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
      }
      if(node.getName()==='body'||name==='scooter'&&node.getName()==='fork_mesh'){bikeBody(g,name==='moto');continue}
      if(name==='scooter'&&m.getName()==='red'){
        // The original luggage case has a second lamp on its back face.
        const indices=g.index.array,p=g.attributes.position,tail=[]
        for(let j=0;j<indices.length;j+=3)if(p.getY(indices[j])<.88)tail.push(...indices.slice(j,j+3))
        g.setIndex(tail)
      }
      add(g,c,m.getName()==='lamp'?3:m.getName()==='red'?4:0)
    }
    pivot=[0,0,0]
  }
}
function coach(kind,k,id){
  const name=variants[kind]??kind,medical=kind==='ambulance',coach=kind==='coach',school=kind==='school'
  const sedan=kind==='sedan',ev=kind==='ev',tank=kind==='tanker',freight=kind==='freight'
  const route=signFor[kind]
  const {width,length,height:H,wheel:R,wheelbase:B}=k,W=width/2,L=length/2
  const taxi=name==='taxi'||kind==='cab',bus=name==='bus'||name==='private',micro=name==='micro',tempo=name==='tempo',truck=name==='tipper'
  const bed=truck||name==='pickup'||name==='police',boxy=bus||micro||tempo||truck||name==='van'
  const colour=school?0xffb613:kind==='private'?0x138347:white
  const paint=taxi||micro||medical||tempo||school||kind==='private'?2:1
  const sill=R*.68,{belt,front}=boarding[name]
  const back=bed?L-(truck?2.06:3.17):-L+(sedan?.67:.08)
  const peak=front-(bus||truck?.19:boxy?.34:ev?.87:kind==='cab'?.79:name==='hatch'?.71:.48),tail=back+(boxy||bed?.07:sedan?.55:ev?.47:kind==='cab'?.443:.26)
  const top=H-.083,wide=W-.036,narrow=W-(boxy?.094:.157)
  const accent=taxi?0x23272a:school?black:coach?gold:bus?cream:tempo?0x135a40:truck?gold:medical?red:ev?0x1acdce:0x303943
  const low=level===2
  // Sills and deep inset chassis between the tyres. Cut real arches in both wings.
  box(black,0,sill+.075,tempo?-.49:0,width-.39,.17,length-(tempo?1.15:.17))
  // Crown the bonnet by tapering the front of the shoulder down and in.
  const body=!level?new RoundedBoxGeometry(width,belt-2*R+.055,length-.13,2,boxy?.067:.097):new T.BoxGeometry(width,belt-2*R+.055,length-.13)
  body.translate(0,(belt+2*R)/2,0)
  if(!boxy){
    const p=body.attributes.position
    for(let i=0;i<p.count;i++){
      const t=Math.max(0,(p.getZ(i)-front)/(L-front)),y=p.getY(i)
      p.setY(i,y-.126*t*t*Math.max(0,(y-2*R)/(belt-2*R)))
    }
    body.computeVertexNormals()
  }
  add(body,colour,paint)
  if(!low){
    const r=R*1.12
    for(const s of [-1,1]){
      const wing=new T.Shape()
      wing.moveTo(-L+.07,sill);wing.lineTo(-L+.07,2*R+.04);wing.lineTo(L-.07,2*R+.04);wing.lineTo(L-(tempo?.81:.07),sill)
      for(const z of (tempo?[-B/2]:[B/2,-B/2])){
        wing.lineTo(z+r,sill);wing.lineTo(z+r,R)
        wing.absarc(z,R,r,0,pi,false);wing.lineTo(z-r,sill)
      }
      wing.closePath()
      const geom=new T.ExtrudeGeometry(wing,{depth:.065,bevelEnabled:false,curveSegments:level?4:10})
      add(geom.rotateY(-pi/2).translate(s*W+(s<0?.065:0),0,0),colour,paint)
      for(const z of [B/2,-B/2]){
        if(tempo&&z>0&&s<0)continue
        if(!level&&!(tempo&&z>0))add(new T.TorusGeometry(r,.021,5,20,pi).rotateY(-pi/2).translate(s*W,R,z),black)
        wheel(tempo&&z>0?0:s*(W-R*.31),R,tempo&&z>0?L-.275:z,R*.62)
      }
    }
  }else{
    box(colour,0,(sill+2*R)/2,tempo?-.395:0,width,2*R-sill,length-(tempo?.97:.18),paint)
    for(const z of [-B/2,B/2])for(const s of tempo&&z>0?[0]:[-1,1])wheel((W-.075)*s,R,tempo&&z>0?L-.275:z,.18)
  }
  // Glass has a real void behind it. Keep a solid dash, roof, pillars and seats.
  box(white,0,top+.037,(peak+tail)/2,narrow*2+.074,.092,peak-tail+.09,boxy&&!truck&&kind!=='van'?2:paint,.043)
  for(const s of [-1,1]){
    const a=s*wide,b=s*narrow
    const count=bus?8:truck?1:tempo?3:boxy?4:3
    for(let j=0;j<count;j++){
      const p=j/count,q=(j+1)/count,y=back+(front-back)*p,t=tail+(peak-tail)*p
      const door=micro&&s>0&&j===2
      if(!door)face(name==='van'&&j<3?white:glass,[a,belt,y],[a,belt,back+(front-back)*q],[b,top,tail+(peak-tail)*q],[b,top,t],name==='van'&&j<3?medical?2:1:6) // the closed sides of the delivery van are its own colour
      if(!low)bar(j?black:colour,[a,belt,y],[b,top,t],j?.044:.082,j?0:paint,5)
    }
    if(!low){
      bar(colour,[a,belt,front],[b,top,peak],.061,paint)
      bar(black,[a,belt+.013,back],[a,belt+.013,front],.03)
      box(micro?white:accent,s*(W+.004),belt-.12,boxy?0:-.271,.014,micro?.152:taxi?.092:.068,length-(boxy?.235:.777),micro?1:0)
      if(!level){
        box(black,s*(W+.005),sill+.036,0,.032,.072,B-2.3*R)
        for(let j=1;j<count;j++){
          const z=back+(front-back)*j/count
          if(!bus){
            box(black,s*(W+.004),belt*.68,z,.008,belt*.58,.011)
            box(black,s*(W+.023),belt-.07,z+.14,.035,.039,.163,0,.014)
          }
        }
        const z=front-.14
        bar(black,[a,belt+.03,z],[s*(W+.14),belt+.153,z],.033)
        box(black,s*(W+.16),belt+.17,z,.218,bus?.32:.137,.11,0,.046)
        box(steel,s*(W+.16),belt+.17,z-.058,.174,bus?.27:.099,.011,2)
        if(route!=null&&!truck&&!(micro&&s>0))
          plate(route,s*(W+.021),belt-.301,0,bus?2.59:1.13,bus?.33:.213,s,false)
        if(bus){
          for(let j=0;j<3;j++)box([accent,school?black:gold,accent][j],s*(W+.011),belt-.72-j*.071,0,.018,.049,length-.24)
          busSide(kind,s,W,L,belt,top,accent)
          for(let j=0;j<8;j++){
            const z=back+(j+.45)*(front-back)/8
            box(0x213955,s*(W-.39),belt+.06,z,.62,.83,.137)
            bar(steel,[a,belt+.38,z-.49],[a,belt+.38,z+.49],.016)
          }
        }
      }
    }
  }
  face(glass,[-wide,belt,front],[wide,belt,front],[narrow,top,peak],[-narrow,top,peak],6)
  face(glass,[wide,belt,back],[-wide,belt,back],[-narrow,top,tail],[narrow,top,tail],6)
  if(boxy&&front<L-.22){
    const h=boxy?.075:.154
    box(colour,0,belt-.064,(front+L-.084)/2,width-.043,.105,L-.084-front,paint,.041,0,h)
  }
  if(!level){
    // Rear window seals, hatch release, high stop light and wiper.
    const z=back-.021
    bar(black,[-wide,belt,z],[wide,belt,z],.028)
    bar(black,[-narrow,top,tail-.013],[narrow,top,tail-.013],.028)
    bar(black,[0,belt+.045,z],[.42,belt+.103,z+.103*(tail-back)/(top-belt)],.016)
    if(!bed){
      box(black,0,belt-.142,-L+.04,.342,.071,.071,0,.022)
      box(steel,0,belt-.139,-L+.001,.265,.022,.027,2)
      box(red,0,top-.054,tail-.057,.316,.044,.031,4)
      for(const s of [-1,1]){
        box(black,s*W*.524,(sill+belt)/2,-L+.059,.012,belt-sill-.03,.022)
        if(!boxy){
          box(0x232425,s*W*.44,belt-.039,back+.44,.493,.431,.137,0,.06)
          box(black,s*W*.44,belt+.197,back+.44,.264,.164,.132,0,.051)
        }
        if(micro||tempo)for(let j=0;j<3;j++)box(0x213340,s*W*.55,belt-.023,back+.38+j*.79,.52,.44,.125)
      }
    }else box(0x233134,0,belt+.022,(back-L)/2,width-.23,.034,L+back-.27)
    if(name==='jeep'){
      for(const s of [-1,1]){
        bar(black,[s*.591,H+.102,tail+.15],[s*.591,H+.102,peak-.09],.032)
        for(const e of [tail+.15,peak-.09])box(black,s*.591,H+.052,e,.07,.112,.134)
      }
      add(new T.CylinderGeometry(.344,.344,.212,24).rotateX(pi/2).translate(0,belt-.12,-L-.056),black)
      add(new T.CylinderGeometry(.221,.221,.22,24).rotateX(pi/2).translate(0,belt-.12,-L-.06),steel,2)
    }
    if(tempo){
      for(const s of [-1,1]){
        box(0x303438,s*(W+.007),sill+.076,-.121,.042,.099,B-.45)
        bar(steel,[s*W,.304,.74],[s*W,.522,L-.112],.014,2)
      }
    }
    box(0x24272b,0,belt+.01,(front+back)/2,width-.102,.031,front-back)
    if(!bed){
      for(const s of [-1,1]){
        box(0x283136,s*(W-.099),belt+.052,(back+front)/2,.06,.052,front-back)
        if(!boxy)box(black,s*(W+.01),sill+.152,0,.026,.045,B-2.33*R)
      }
    }
    if(bus||micro){
      // Roof ventilators and an emergency exit. Split doors in the rear.
      for(let i=0;i<(bus?3:1);i++)box(steel,0,H+.053,tail+.94+i*2.54,.87,.115,.83,2,.05)
      box(black,0,(belt+top)/2,back-.008,.06,top-belt,.05,0,0,0,(tail-back)/(top-belt))
      box(black,0,(belt+sill)/2,-L+.054,.015,belt-sill,.032)
      for(const s of [-1,1])for(let j=0;j<4;j++)
        box(gold,s*(W+.012),sill+.051,(-.375+j*.25)*length,.018,.05,.102,4)
    }
    if(coach||truck||kind==='private'){
      for(let i=0;i<19;i++){
        const x=(i-9)*.106
        add(new T.SphereGeometry(.061,7,4).translate(x,top-.57+.25*x*x,peak+.112),i%4?0xff9212:red)
      }
    }
    if(truck){
      // Painted sun visor, front edge stripes, marker lights.
      box(red,0,H+.016,peak+.096,width,.107,.3,2,.04)
      for(const s of [-1,1])for(let j=0;j<4;j++)box(j%2?gold:cream,s*.714,1.077+j*.1,L-.03,.81,.04,.083,2)
    }
    box(black,0,belt+.014,front-.177,width-.13,.118,.327,0,.049)
    for(const s of [-1,1]){
      const x=s*W*.48
      box(0x2b3137,x,belt-.05,front-.917,.487,.57,.145,0,.07)
      box(0x26262e,x,belt+.26,front-.937,.285,.2,.14,0,.057)
      bar(black,[s*.32,belt+.043,front+.008],[s*.32-.28,belt+.112,front+.01-(front-peak)*.112/(top-belt)],.012)
    }
    person(-W*.48,Math.min(belt-.22,top-.825),front-.726)
    add(new T.TorusGeometry(.174,.018,5,16).rotateX(-.56).translate(-W*.48,belt+.054,front-.298),black)
  }
  if(micro){
    box(white,0,sill+.32,0,width+.014,.139,length-.138,1)
    for(const s of [-1,1])box(white,0,belt-.122,s*(L-.057),width-.1,.156,.033,1)
  }
  if(bus||truck||micro||tempo){
    if(!low)plate(coach?33:kind==='bus'?1:route,0,top-.134,peak+Math.max(.14,(front-peak)*.27/(top-belt)+.021),width-.22,.268)
    if(!level)box(black,0,top-.134,peak+.038,width-.18,.287,.19)
  }
  if(taxi){
    box(gold,0,H+.098,peak-.26,.43,.153,.181,0,.026)
    if(!low)for(const s of [-1,1])plate(0,0,H+.097,peak-.26+s*.094,.415,.139,s)
    if(!level){
      for(const s of [-1,1]){
        bar(steel,[s*.515,H+.119,tail],[s*.515,H+.119,peak-.18],.019)
        for(const z of [tail+.062,peak-.24])bar(black,[s*.515,H,z],[s*.515,H+.125,z],.029)
      }
      for(let j=0;j<5;j++){
        const z=tail+.095+(peak-tail-.4)*j/4
        bar(steel,[-.53,H+.108,z],[.53,H+.108,z],.015)
      }
    }
  }
  if(name==='police'||medical){
    box(black,0,H+.065,peak-.32,.98,.08,.19)
    for(const s of [-1,1])box(s<0?0xf31e25:0x235ade,s*.29,H+.144,peak-.32,.34,.106,.178,7,.04)
  }
  if(micro&&!level){
    // A conductor hanging out of the open left slider.
    const x=W+.06,z=back+(front-back)*.62
    box(black,W+.01,belt-.395,z,.032,.804,1.04)
    box(steel,W+.09,.36,z,.326,.085,1.01)
    for(const s of [-1,1]){
      bar(steel,[W,.41,z+s*.51],[W,top,z+s*.51],.024)
      bar(0x334453,[x,1.15,z+s*.084],[x,.48,z+s*.147],.093)
      box(black,x,.451,z+s*.155,.141,.106,.245)
      bar(white,[x+.034,1.528,z+s*.12],[W,1.71,z+s*.495],.069,8)
      ball(0xb4744b,W,1.71,z+s*.495,.06,.06,.06)
    }
    ball(white,x+.07,1.352,z,.177,.34,.209,8)
    ball(0xaf694a,x+.136,1.79,z,.124,.162,.125);ball(black,x+.135,1.89,z,.141,.089,.143)
  }
  if(tank)cistern(W,L,belt,back)
  else if(bed){
    const tall=freight?1.67:truck?1.15:.24,y=belt+tall/2-.12,d=back+L-.15
    for(const s of [-1,1]){
      box(colour,s*(W-.063),y,back-.042-d/2,.111,tall+.24,d,paint,.027)
      if(!low)for(let j=0;j<6;j++)box(accent,s*W,y,-L+.155+j*(d-.11)/5,.048,tall+.21,.06)
      if(!level&&truck&&!freight)for(let j=0;j<5;j++){
        const z=-L+.15+(j+.5)*(d-.1)/5
        for(let a=0;a<8;a++)add(new T.SphereGeometry(1,5,3).scale(.037,.112,.099).translate(W*s,y+.261*Math.sin(a*pi/4),z+.243*Math.cos(a*pi/4)),j%2?red:cream)
        add(new T.SphereGeometry(1,7,4).scale(.051,.14,.14).translate(W*s,y,z),gold)
      }
    }
    box(colour,0,y,-L+.09,width-.049,tall+.24,.134,paint)
    if(truck&&!low)plate(3,0,y,-L+.015,width-.21,.481,-1)
  }
  if(!level)coachDetails(kind,W,L,H,belt,top,sill,back,front,peak,accent,paint)
  for(const s of [-1,1]){
    const y=bus||truck?.866:belt-(s>0&&!boxy?.231:.19)
    if(tempo&&s>0){
      if(!low)plate(9+id,0,.754,L+.004,.43,.145)
    }else{
    if(!low)box(colour,0,(sill+2*R)/2,s*(L-.099),width-.043,2*R-sill+.026,.088,paint,.031)
    box(black,0,sill+.14,s*(L-.103),width+.013,.226,.208,0,.057)
    if(!low){
      box(steel,0,sill+.177,s*(L+.003),width-.083,.033,.016,2)
      plate(9+id,0,sill+.106,s*(L+.021),.484,.17,s)
    }
    }
    if(s===1&&!tempo){
      if(!level){
        // Rubber seals and slim chrome divider around the windscreen.
        bar(black,[-wide,belt,front+.01],[wide,belt,front+.01],.029)
        bar(black,[-narrow,top,peak+.012],[narrow,top,peak+.012],.029)
        for(const side of [-1,1]){
          bar(black,[side*(wide-.052),belt,front],[side*(narrow-.052),top,peak],.031)
          box(black,side*W*.732,y,L-.059,W*.436,.231,.099,0,.031)
        }
      }
      box(ev?0x193244:black,0,y,L-.043,width*.564,ev?.107:.251,.046)
      if(!level&&!ev)for(let j=-2;j<=2;j++)box(steel,0,y+j*.041,L-.013,width*.532,.012,.021,2)
      if(!boxy&&!level){
        for(const t of [-1,1]){
          const p=i=>[t*(W-.157+.027*i),belt+.03-.123*(i/6)**2,front+(L-.168-front)*i/6]
          for(let i=0;i<6;i++)bar(black,p(i),p(i+1),.005,0,4)
          box(black,t*W*.687,sill+.146,L+.001,.197,.105,.026,0,.025)
          box(cream,t*W*.687,sill+.146,L+.018,.115,.042,.017,3,.008)
        }
        box(black,0,sill+.237,L-.027,width*.538,.079,.073)
      }
    }
    for(const side of [-1,1]){
      const x=side*W*.732,z=s*(L-.058)
      if(tempo&&s>0&&!level){
        for(const [r,d,c,t] of [[.135,0,black,0],[.104,.014,steel,2],[.086,.021,cream,3]])
          add(new T.CylinderGeometry(r,r,.072,16).rotateX(pi/2).translate(x,y,L-.04+d),c,t)
      }else box(s>0?cream:red,x,y,z,W*.389,ev?.104:.183,.133,s>0?3:4,.046)
      if(!low){
        box(gold,x+side*W*.16,y,z+s*.011,W*.083,.154,.143,2,.019)
        box(s>0?gold:red,side*(W-.022),y,s*(L-.164),.058,.098,.152,s>0?2:4,.021)
      }
      if(!level&&!(tempo&&s>0)){
        for(let j=-2;j<=2;j++)box(s>0?steel:0x931420,x,y+j*.029,z+s*.068,W*.26,.004,.006)
        if(!ev)for(const t of [-1,1]){
          const u=x+t*.068
          add(new T.TorusGeometry(.053,.007,4,12).translate(u,y,z+s*.073),s>0?chrome:0x841823,2)
          add(new T.SphereGeometry(1,8,4).scale(.044,.044,.012).translate(u,y,z+s*.073),s>0?0xfffbec:red,s>0?3:4)
        }
      }
    }
  }
}
// Small, separately decoded GLBs keep the post-Play work spread over frames.
for(const [group,names] of [
  ['fleet-city',['taxi','hatch','jeep','cab','sedan','ev']],
  ['fleet-service',['tempo','van','police','pickup','ambulance','micro']],
  ['fleet-bus',['bus','private','coach','school']],
  ['fleet-truck',['tipper','freight','tanker']]
]){
  start()
  for(const name of names)for(let lod=0;lod<3;lod++){
    begin(lod);coach(name,CARS[variants[name]??name],cars.indexOf(name));finish(name)
  }
  await save(group)
}
start()
for(const name of ['moto','scooter'])for(let lod=0;lod<3;lod++){
  begin(lod)
  if(!lod){
    await motor(name)
    for(const side of [-1,1]){
      ball(gold,side*.164,name==='moto'?.824:.93,.51,.037,.03,.036,2)
      ball(gold,side*.155,.714,-.821,.034,.026,.032,2)
    }
  }
  else{
    wheel(0,.29,-.65,.149);wheel(0,.29,.661,.139)
    box(white,0,.635,-.19,.434,.237,1.19,1)
    box(black,0,.788,-.35,.379,.106,.837)
    box(white,0,.818,.37,.364,.383,.47,1,.044,0,-.297)
    box(cream,0,.922,.607,.22,.122,.04,3)
    box(red,0,.713,-.79,.25,.087,.04,4)
  }
  pivot=[1,0,0]
  if(lod<2)person(0,name==='moto'?.917:.846,-.25,true,name==='moto')
  else{
    ball(white,0,1.112,-.252,.214,.361,.173,8)
    ball(white,0,1.581,-.211,.168,.184,.168,9)
  }
  pivot=[0,0,0]
  loadout(name==='moto')
  finish(name)
}
await save('fleet-riders')

// Painted sweeps follow the body waist. A split passenger entry has a step,
// black gaskets, glazed top leaves, pull rods and a rubber kick strip.
function busSide(kind,s,W,L,belt,top,accent){
  const x=s*(W+.016)
  for(let j=0;j<24;j++){
    const p=(i,h)=>[x,.88+.39*Math.cos((i/24+.05)*pi*1.59)+h,(i/12-1)*(L-.28)]
    face(accent,p(j,0),p(j+1,0),p(j+1,.135),p(j,.135))
    face(cream,p(j,-.064),p(j+1,-.064),p(j+1,-.039),p(j,-.039))
  }
  for(let j=0;j<8;j++){
    const z=(j-3.5)*(2*L-.44)/8
    box(black,s*(W-.06),top-.08,z,.046,.137,(2*L-.44)/8)
    if(kind==='coach'){
      for(const e of [-1,1])box(e<0?0xa74533:0xb96043,s*(W-.15),top-.51,z+e*.47,.08,1,.11)
    }
    bar(gold,[s*.47,top-.18,z],[s*.47,top,z],.017)
    add(new T.TorusGeometry(.075,.011,4,8).translate(s*.47,top-.25,z),black)
  }
  bar(steel,[s*.47,top-.18,-L+.42],[s*.47,top-.18,L-.44],.026,2)
  if(s<0)return
  const z=L-1.08
  box(black,x+.012,1.02,z,.043,1.32,1.13)
  for(const off of [-.264,.264]){
    box(0x1d2e39,x+.042,1.04,z+off,.021,1.03,.44,2)
    bar(black,[x,.44,z+off*2],[x,top,z+off*2],.047)
    bar(gold,[x+.061,.85,z+off*.58],[x+.061,2.05,z+off*.58],.015)
  }
  bar(black,[x,.43,z],[x,top,z],.054)
  box(steel,x+.028,.4,z,.108,.054,1.09,2)
}
function cistern(W,L,belt,back){
  const d=L+back-.28,z=back-d/2-.08,y=belt+.53,r=W*.808,n=level?9:32
  add(new T.CylinderGeometry(r,r,d,n).rotateX(pi/2).scale(1,.79,1).translate(0,y,z),0x297895,2)
  if(level)return
  for(const t of [-.47,-.29,.29,.47]){
    add(new T.CylinderGeometry(r+.023,r+.023,.074,n,1,true).rotateX(pi/2).scale(1,.79,1).translate(0,y,z+d*t),steel,2)
  }
  if(!level){
    for(const side of [-1,1]){
      plate(30,side*(r+.012),y,z,1.85,.37,side,false)
      bar(black,[side*1.08,belt+.095,z-d*.46],[side*1.08,belt+.095,z+d*.46],.078)
      for(let i=0;i<4;i++)box(chrome,side*1.079,belt+.095,z+(i-1.5)*d*.28,.175,.164,.051,2)
    }
    add(new T.CylinderGeometry(.315,.315,.15,16).translate(0,y+r*.79,z),steel,2)
    plate(35,0,y,z-d/2-.01,1.48,.326,-1)
    for(const x of [.51,.83])bar(steel,[x,.53,-L],[x,y+.58,-L],.028)
    for(let i=0;i<9;i++)bar(steel,[.51,.65+i*.25,-L],[.83,.65+i*.25,-L],.019)
  }
}
function coachDetails(kind,W,L,H,belt,top,sill,back,front,peak,accent,paint){
  const heavy=['tipper','tanker','freight','coach'].includes(kind)
  if(kind==='tempo'){
    box(0x134432,0,belt-.122,L-.04,W*2,.151,.054)
    box(0x104937,0,.554,L-.213,.342,.094,.538,2,.039)
    for(const s of [-1,1])bar(steel,[s*.099,.255,L-.275],[s*.099,.592,L-.392],.021,2)
    bar(black,[0,.27,L-.56],[0,.68,L-.39],.048)
    for(const s of [-1,1]){
      box(0x135638,s*(W+.015),belt-.183,0,.012,.051,L*2-.24)
      bar(steel,[s*.325,.35,-L],[s*.325,top,-L],.029)
    }
    box(black,0,.288,-L,.81,.075,.176)
    box(cream,0,H+.075,-.31,1.295,.166,2.28,2,.08)
  }
  if(kind==='cab'||kind==='taxi'){
    for(const s of [-1,1]){
      for(let i=0;i<30;i++)box(i%2?gold:white,s*(W+.014),belt-.115+(i%2?.019:-.019),-.87+i*.06,.009,.038,.059)
      box(black,s*(W+.006),belt-.282,.13,.016,.112,.31)
      plate(0,s*(W+.018),belt-.282,.13,.3,.106,s,false)
    }
  }
  if(kind==='ambulance'){
    for(const s of [-1,1]){
      for(const [w,h] of [[.13,.46],[.46,.13]])box(red,s*(W-.018),1.469,-1.515,.11,h,w)
      box(red,s*(W+.011),.607,0,.014,.11,2*L-.25)
      plate(31,0,top-.045,s*(s>0?peak+.18:L-.03),1.12,.236,s)
    }
  }
  if(kind==='cab'){
    // Raked rear hatch, high stop lamp, wraparound tail, narrow front
    // grille. Both taxis fit the same curbside stop and accept taxi jobs.
    box(white,0,top+.026,-L+.481,2*W-.237,.065,.281,2,.031)
    box(red,0,top+.012,-L+.334,.42,.026,.012,4)
    for(const s of [-1,1]){
      box(red,s*(W-.104),belt+.057,-L+.131,.153,.273,.127,4,.039)
      bar(steel,[s*.061,belt-.265,L+.007],[s*.393,belt-.182,L+.007],.016,2)
    }
  }
  if(kind==='sedan'){
    box(white,0,belt+.012,(back-L)/2,2*W-.05,.091,L+back-.075,paint,.044)
    box(white,0,belt+.088,-L+.091,2*W-.166,.062,.131,paint,.028)
  }
  if(kind==='ev'){
    box(black,0,top+.085,(back+peak+.43)/2,2*W-.332,.038,peak-back-.46,2,.014)
    box(0x92e4ed,0,belt-.175,L-.014,1.357,.022,.047,3)
    box(0xb71728,0,belt-.144,-L+.022,1.39,.024,.071,4)
  }
  if(kind!=='ev'&&kind!=='tempo'){
    const x=-W*.66,y=sill-.015
    add(new T.CylinderGeometry(.049,.049,.311,10).rotateX(pi/2).translate(x,y,-L+.121),steel,2)
    add(new T.CircleGeometry(.039,10).translate(x,y,-L-.036),black)
  }
  if(kind==='private'||kind==='bus'||kind==='school'){
    // The two city fleets have pressed steel bumper corners, service
    // grille, clearance lamps and marker strips below the front glass.
    const dark=kind==='private'?0x0b5138:kind==='bus'?0x103760:0x3b352d
    box(dark,0,1.227,L-.031,2*W-.138,.303,.096,2,.04)
    for(let i=0;i<5;i++)box(steel,0,1.138+.045*i,L+.022,1.13,.012,.017,2)
    for(const t of [-1,1]){
      box(cream,.849*t,1.231,L+.023,.456,.068,.021,2)
      box(dark,t*.844,.51,L+.004,.586,.205,.055,2,.03)
      box(cream,t*.844,.51,L+.032,.264,.077,.016,3,.014)
      for(const i of [0,1,2])box(gold,t*(.86-i*.087),top+.041,peak+.05,.048,.036,.021,3)
    }
  }
  if(!heavy)return
  if(kind==='freight'){
    const z=(back-L)/2
    box(0x213d63,0,belt+1.68,z,W*2+.014,.41,back+L-.046,0,.2)
    for(const s of [-1,1]){
      for(let i=0;i<6;i++){
        const a=-L+.155+i*(back+L-.26)/5
        bar(cream,[s*(W+.026),belt+.13,a],[s*(W+.026),belt+1.79,a],.018)
        if(i!==5)plate(36,s*(W+.018),belt+.79,a+.414,.694,.327,s,false)
      }
    }
  }
  plate(36,0,1.244,L+.021,1.04,.219)
  for(const s of [-1,1]){
    const x=s*(W-.17)
    bar(black,[x,top+.054,peak],[x,top+.425,peak],.016)
    for(let i=0;i<2;i++)face(red,[x,top+.415-i*.144,peak],[x-s*.242,top+.255-i*.144,peak],[x,top+.252-i*.144,peak],[x,top+.415-i*.144,peak])
    bar(gold,[x,top-.131,peak+.189],[x,top-.77,peak+.189],.018)
    add(new T.CylinderGeometry(.026,.084,.202,8).translate(x,top-.83,peak+.189),red)
    for(let j=0;j<9;j++){
      const a=(j-4)*.102
      box([0x2a898f,cream,red,gold][j%4],s*.64+a,1.43,L+.021,.072,.072,.024,0,0,pi/4)
    }
  }
}

// The same hard points as the game rider. Build in world metres, then move
// each rigid part back into its own pivot space for steering and pedalling.
// The parked and rider meshes have just one untextured material each.
// Run-length spans on the small red registration plate reproduce the
// shaped Devanagari strokes from our own sign, without another texture.
const stencil=await sharp('assets/runtime/car-signs-hd.webp').extract({left:0,top:19*128,width:512,height:128})
  .resize(96,24).extractChannel('green').raw().toBuffer()
function registration(){
  box(0x95121a,0,.644,-.864,.217,.087,.009)
  const p=(u,v)=>[(.5-u/96)*.217,.644+(.5-v/24)*.087,-.869]
  for(let y=0;y<24;y++)for(let x=0;x<96;){
    if(stencil[y*96+x]<120){x++;continue}
    let a=x++
    while(x<96&&stencil[y*96+x]>=120)x++
    face(cream,p(a,y+1),p(x,y+1),p(x,y),p(a,y))
  }
}
const roadBikes=['classic','commuter','cruiser','dirt','electric','roadster','vendor','mountain']
function twoWheeler(kind,part,moving=false){
  const classic=kind==='classic',cruiser=kind==='cruiser',dirt=kind==='dirt',electric=kind==='electric'
  const mountain=kind==='mountain',vendor=kind==='vendor',cycle=kind==='roadster'||vendor||mountain
  const color=moving?white:{classic:0x50252a,cruiser:0x202933,dirt:0xd94f29,electric:0x7fbdba,commuter:0x274774,roadster:0x181c20,mountain:0xc64b29,vendor:0x235749}[kind]
  const leather=classic||cycle?0x593727:0x24202a
  const rear=cycle?-.46:electric?-.64:-.7,front=cycle?.56:electric?.63:cruiser?.725:.657
  const tire=mountain?.037:cycle?.024:electric?.052:dirt?.045:cruiser?.074:.06
  const rim=cycle?.35:electric?.245:dirt?.35:classic?.331:.312
  const polished=classic||cruiser?chrome:steel
  function hoop(x,y,z,r,w,c,a=0,len=2*pi,n=32){
    add(new T.TorusGeometry(r,w,7,n,len).rotateZ(a).rotateY(-pi/2).translate(x,y,z),c)
  }
  function drum(c,x,y,z,r,w,n=20){
    add(new T.CylinderGeometry(r,r,w,n).rotateZ(pi/2).translate(x,y,z),c)
  }
  function lamp(x,y,z,r,c){
    for(const [size,h,t,colr] of [[1.09,.126,-.061,black],[1,.032,.012,polished],[.88,.017,.031,c]])
      add(new T.CylinderGeometry(r*size,r*size,h,16).rotateX(pi/2).translate(x,y,z+t),colr,colr===c?3:0)
  }
  function axle(z){
    part(z===front?'wheel_F':'wheel_R',[0,rim,z],z===front)
    hoop(0,rim,z,rim-tire,tire,rubber)
    hoop(0,rim,z,rim-tire*1.82,cycle?.012:.018,polished)
    const spokes=cycle?24:classic||dirt?20:7
    for(let i=0;i<spokes;i++){
      const a=i*2*pi/spokes,r=rim-tire*1.83
      bar(cycle?steel:polished,[(i%2?1:-1)*.034,rim,z],[0,rim+r*Math.sin(a),z+r*Math.cos(a)],spokes>9?cycle?.003:.004:.016,0,4)
    }
    drum(steel,0,rim,z,cycle?.037:.073,cycle?.116:.157)
    if(!dirt&&!cycle){
      for(let i=0;i<36;i++){
        const a=i*pi/18
        const p=(u,t)=>[u*tire,rim+(rim+.001-Math.abs(u)*tire*.29)*Math.sin(a+t),z+(rim+.001-Math.abs(u)*tire*.29)*Math.cos(a+t)]
        for(const side of [-1,1])face(black,p(0,.021),p(side*.49,.067),p(side*.49,.093),p(0,.047))
      }
    }
    if(mountain){
      drum(steel,.047,rim,z,.098,.007)
      for(let i=0;i<44;i++){
        const a=i*pi/22
        box(black,.009*(i%2?1:-1),rim+.349*Math.sin(a),z+.349*Math.cos(a),.051,.018,.016,0,0,0,-a)
      }
    }
    if(!cycle){
      drum(0x757575,.073,rim,z,.126,.009)
      hoop(.08,rim,z,.109,.005,chrome,0,pi*2,18)
      if(dirt)for(let i=0;i<32;i++){
        const a=i*pi/16
        box(black,0,rim+.342*Math.sin(a),z+.342*Math.cos(a),.077,.029,.028,0,0,0,-a)
      }
    }
  }
  part('body',[0,0,0])
  const saddle=cycle?.937:electric?.765:.795
  for(const s of [-1,1]){
    const x=s*(cycle?.061:.109)
    bar(black,[x,rim,rear],[x,.318,0],cycle?.013:.034)
    bar(polished,[x,rim,rear],[x,saddle-.08,-.395],cycle?.012:.022)
    if(!cycle&&!electric)for(let i=0;i<7;i++)
      drum(black,x,rim+.064+i*.034,rear+.05+i*.026,.026,.065,8)
    bar(color,[x,.31,0],[x*.7,.769,.365],cycle?.012:.022)
    bar(black,[x,.314,0],[x,saddle-.064,-.24],cycle?.015:.033)
    if(cycle&&!mountain){
      bar(black,[x,rim,rear],[x,.73,rear-.16],.008)
      bar(steel,[x,.732,-.73],[x,.732,-.33],.009)
    }else if(!cycle&&!electric){
      bar(black,[x,.66,-.24],[x,.764,-.76],.017)
      bar(black,[x,.387,-.22],[s*.199,.387,-.3],.022)
      bar(steel,[x,.439,.221],[x,.201,.155],.021)
      bar(steel,[x,.201,.155],[x,.229,-.316],.021)
      if(s<0||cruiser){
        bar(polished,[x,.229,-.316],[s*.168,.3,-.84],.061)
        drum(chrome,s*.132,.435,-.081,.109,.054)
        bar(black,[s*.168,.3,-.84],[s*.171,.302,-.856],.043)
      }
    }
  }
  if(cycle){
    for(const y of [.195,.365])bar(black,[.049,y,0],[.049,rim+(y-.28)*.52,rear],.006)
    bar(color,[0,.311,0],[0,saddle,-.269],.023)
    bar(chrome,[0,.821,-.219],[0,saddle,-.269],.016)
    bar(color,[0,mountain?.636:.766,mountain?-.148:-.205],[0,.822,.357],mountain?.035:.025)
    bar(color,[0,.318,0],[0,.792,.387],.021)
    ball(leather,0,saddle,-.258,.102,.042,.161)
    if(!mountain)for(let i=0;i<6;i++)bar(steel,[-.083,.738,-.71+i*.068],[.083,.738,-.71+i*.068],.006)
    if(vendor)for(const s of [-1,1]){
      const x=s*.222
      box(0x755033,x,.646,-.526,.218,.251,.399)
      for(let j=0;j<10;j++){
        const y=.526+j*.027
        box(j%2?0xd4a36a:0xb98144,x,y,-.526,.231,.016,.408)
      }
      for(const a of [-1,1])for(const b of [-1,1])
        bar(0x91532d,[x+a*.116,.512,-.526+b*.197],[x+a*.116,.801,-.526+b*.197],.009)
      for(let i=0;i<15;i++)add(new T.SphereGeometry(.047,7,4).translate(x+(i%3-1)*.071,.777+.021*Math.sin(i),-.68+Math.floor(i/3)*.073),[0xf58217,0xc74328,0x88a437][i%3])
    }
  }else if(electric){
    box(color,0,.274,.138,.38,.136,.604,0,.059)
    box(black,0,.336,.145,.342,.024,.559)
    box(color,0,.565,-.384,.397,.371,.873,0,.154)
    box(leather,0,.748,-.415,.356,.125,.713,0,.06)
    box(0x102132,0,.605,-.819,.311,.113,.038,0,.018)
    box(red,0,.605,-.841,.29,.034,.02,4)
    for(const s of [-1,1])box(gold,s*.144,.606,-.841,.046,.05,.023,2)
    for(const s of [-1,1])box(cream,.198*s,.567,-.376,.009,.037,.534)
  }else{
    box(black,0,.48,.018,.242,.341,.373,0,.066)
    for(let i=0;i<8;i++)box(i%2?0x7e8081:chrome,0,.48+i*.025,.079,.298,.011,.213)
    for(const s of [-1,1]){
      drum(steel,s*.14,.401,-.067,.107,.047)
      drum(0x4a4a4d,s*.166,.401,-.067,.082,.012)
      for(let j=0;j<7;j++)drum(chrome,s*.177,.401+Math.sin(j*.897)*.078,-.067+Math.cos(j*.897)*.078,.008,.012,6)
    }
    ball(color,0,.781,.125,dirt?.141:.18,dirt?.111:.157,.249)
    add(new T.CylinderGeometry(.049,.049,.019,14).translate(0,dirt?.892:.935,.149),chrome)
    for(const s of [-1,1]){
      if(!dirt)ball(classic?0xd8ac65:chrome,s*.16,.765,.136,.021,.057,.141)
      box(color,s*.115,.636,-.255,.059,.151,.262,0,.025,0,-.21)
    }
    box(leather,0,.759,-.297,.277,.119,.404,0,.055)
    box(leather,0,cruiser?.851:.803,-.607,.268,.109,.353,0,.054)
    if(cruiser)for(const s of [-1,1]){
      box(0x392b28,s*.208,.561,-.634,.149,.25,.385,0,.045)
      box(0x5a4131,s*.208,.637,-.634,.167,.085,.399,0,.031)
      box(steel,s*.292,.621,-.634,.013,.051,.068)
    }
    box(red,0,.765,-.803,.181,.058,.034,4,.016)
    for(const s of [-1,1])ball(gold,s*.154,.724,-.782,.034,.028,.041,2)
  }
  if(!cycle){
    // Inset plate and screw caps below the tail lens.
    box(black,0,.644,-.853,.235,.106,.018)
    if(moving)plate(38,0,.644,-.864,.217,.087,-1)
    else{
      registration()
      for(const t of [-1,1])drum(steel,t*.09,.669,-.872,.007,.009,6)
    }
  }
  if(!electric&&!mountain)hoop(0,rim,rear,rim+.036,cycle?.015:.037,dirt?color:black,.33,2.35,18)
  if(cycle){
    box(black,0,.712,mountain?-.179:-.754,.068,.092,.017)
    box(red,0,.712,mountain?-.19:-.766,.054,.075,.011,4)
  }
  axle(rear)
  part(cycle?'handlebar':'fork',[0,.852,.361])
  const hy=cycle?1.15:electric?1.13:.923,hz=cycle?.2:electric?.13:.324
  for(const s of [-1,1]){
    const x=s*(cycle?.066:.091)
    bar(polished,[x,rim,front],[x,.87,.354],cycle?.014:.021)
    bar(dirt?gold:black,[x,rim,front],[x,rim+.23,front-.113],cycle?.017:.033)
    bar(polished,[0,hy-.027,hz+.087],[s*.22,hy,hz+.03],.016)
    bar(black,[s*.21,hy,hz+.023],[s*.345,hy,hz-.022],.021)
    bar(steel,[s*.205,hy,hz+.061],[s*.338,hy+.007,hz+.051],.008)
    bar(black,[s*.21,hy,hz],[s*.047,.712,.419],.005)
    if(!cycle){
      bar(black,[s*.193,hy,hz+.035],[s*.321,hy+.216,hz+.118],.011)
      ball(black,s*.327,hy+.217,hz+.118,.082,.053,.024)
      ball(chrome,s*.327,hy+.217,hz+.104,.072,.044,.016)
      ball(gold,s*.141,.817,.534,.036,.028,.046,2)
    }
  }
  bar(polished,[0,.832,.359],[0,hy-.027,hz+.087],.028)
  if(electric){
    box(color,0,.647,.397,.364,.714,.173,0,.08,0,-.313)
    box(color,0,1.071,.257,.394,.139,.176,0,.065)
    box(cream,0,1.071,.337,.273,.065,.036,3,.014)
  }else{
    if(dirt)box(color,0,.87,.502,.212,.231,.072,0,.033,0,-.235)
    lamp(0,cycle?.92:.87,cycle?.516:.557,cycle?.047:dirt?.064:.103,cream)
  }
  if(!mountain)hoop(0,rim,front,rim+(dirt?.101:.039),cycle?.015:.035,classic?chrome:color,.596,1.896,16)
  axle(front)
  if(cycle){
    part('cranks',[0,.28,0])
    drum(steel,.051,.28,0,.093,.013)
    for(const s of [-1,1])bar(chrome,[s*.068,.28,0],[s*.077,.28,-s*.17],.015)
    for(const s of [-1,1]){
      part(s>0?'pedal_L':'pedal_R',[s*.1,.28,-s*.17],false,true)
      box(black,s*.132,.28,-s*.17,.132,.034,.093)
      box(gold,s*.132,.28,-s*.17+.047,.094,.021,.007)
    }
  }
  if(moving)return
  part('kickstand',[.085,.291,-.23])
  bar(steel,[.085,.291,-.23],[.229,0,-.29],.012)
}
async function rideModel(kind){
  start()
  let node,origin,steer,cranks,tri=0
  const mat=doc.createMaterial('enamel').setMetallicFactor(.19).setRoughnessFactor(.35)
  function flush(){
    if(!node)return
    tri+=idx.length/3
    const acc=(type,arr)=>doc.createAccessor().setType(type).setArray(arr).setBuffer(buffer)
    const primitive=doc.createPrimitive().setIndices(acc('SCALAR',new Uint16Array(idx)))
    const coords=pos.map((v,i)=>v-origin[i%3])
    primitive.setAttribute('POSITION',acc('VEC3',new Float32Array(coords)))
    primitive.setAttribute('NORMAL',acc('VEC3',new Float32Array(norm)))
    // Store lamp treatment and side independently of the enamel colour.
    primitive.setAttribute('TEXCOORD_0',acc('VEC2',new Float32Array(pos.flatMap((v,i)=>i%3?[]:[rig[i/3*4],Math.sign(v)]))))
    primitive.setAttribute('COLOR_0',acc('VEC3',new Uint8Array(col)).setNormalized(true))
    node.setMesh(doc.createMesh().addPrimitive(primitive.setMaterial(mat)))
  }
  twoWheeler(kind,(name,p,front,pedal)=>{
    flush();begin(0);origin=p
    const parent=front?steer:pedal?cranks:null
    node=doc.createNode(name).setTranslation(p.map((v,i)=>v-(parent?.getTranslation()[i]??0)))
    ;(parent??scene).addChild(node)
    if(name==='cranks')cranks=node
    if(name==='fork'||name==='handlebar')steer=node
  })
  flush()
  console.log(kind,tri)
  if(tri>12000)throw Error(kind+' too complex')
  await save(kind)
}
for(const kind of roadBikes)await rideModel(kind)

// Traffic assemblies use exactly the same frame, axle, grip and saddle
// locations as the steerable parked models. Only near meshes vary. At a
// distance bikes batch by family, with a separate open bicycle silhouette.
start()
for(const kind of roadBikes){
  const family=BIKES[kind].family,cycle=family==='cycle',moto=family==='moto'
  begin(0)
  twoWheeler(kind,(name,p)=>{
    pivot=name.startsWith('wheel')?p:name==='cranks'?[2,0,0]:name.startsWith('pedal')?[3,0,0]:[0,0,0]
  },true)
  const paint=new T.Color(white).toArray().map(v=>Math.round(v*255))
  for(let i=0;i<pos.length/3;i++){
    if(!rig[i*4]&&paint.every((v,j)=>col[i*3+j]===v))rig[i*4]=1
  }
  pivot=[1,0,0]
  // Keep the integrated depth proxy light. The instanced skinned
  // riders replace these figures in the near field.
  level=1
  person(0,cycle?1.03:moto?.917:.846,cycle?-.29:-.25,true,moto)
  pivot=[0,0,0]
  if(!cycle)loadout(moto)
  level=0
  finish(kind)
}
for(const lod of [1,2]){
  begin(lod)
  for(const z of [-.46,.56]){
    pivot=[0,.35,z]
    add(new T.TorusGeometry(.321,.029,4,lod===1?16:8).rotateY(pi/2).translate(0,.35,z),rubber)
    pivot=[0,0,0]
  }
  for(const [a,b] of [[[0,.35,-.46],[0,.28,0]],[[0,.35,-.46],[0,.93,-.24]],[[0,.28,0],[0,.93,-.24]],
    [[0,.28,0],[0,.81,.36]],[[0,.75,-.178],[0,.81,.36]],[[0,.35,.56],[0,1.147,.21]]])bar(white,a,b,.027,1)
  bar(black,[-.31,1.147,.21],[.31,1.147,.21],.022)
  pivot=[1,0,0]
  if(lod===1)person(0,1.03,-.29,true,false)
  else{
    ball(white,0,1.28,-.23,.194,.332,.146,8)
    ball(white,0,1.66,-.19,.15,.174,.147,9)
    for(const side of [-1,1]){
      bar(white,[side*.144,1.44,-.21],[side*.27,1.15,.2],.065,8)
      bar(black,[side*.094,1,-.29],[side*.122,.36,-side*.17],.081)
    }
  }
  finish('cycle')
}
await save('fleet-bikes')
