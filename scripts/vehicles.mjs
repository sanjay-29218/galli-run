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
import {openBrowser} from './headless.mjs'
import {readFileSync} from 'node:fs'
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder})
const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene()
doc.createExtension(EXTMeshoptCompression).setRequired(true)
const pi=Math.PI,black=0x1b2025,rubber=0x25252a,steel=0x9ea3a7,cream=0xffecd3,chrome=0xc9d1d3,glass=0x122135,red=0xc51e25,gold=0xffae28,white=0xf7f5ee
// The atlas uses the game's existing OFL face, including its Devanagari shaping.
const labels=[
 ['TAXI','#ffcf19','#171a20'],['नगर यात्रा  •  कलङ्की','#133566','#fffde6'],['सपना  एक्सप्रेस','#9c1727','#fff0b3'],
 ['बिस्तारै हिँडौँ','#11394d','#ffdf62'],['फूलको बाटो','#b41e24','#fff8c7'],['नगर प्रहरी','#15336b','#f5fafc'],
 ['घरदैलो सेवा','#fceacd','#115776'],['सफा सवारी','#0d7152','#fdfcf3'],['रत्नपार्क  •  पाटन','#13272e','#f5e473'],
 ...Array.from({length:13},(_,i)=>['बा '+(i%8+1)+' '+(i%2?'ज':'ख')+' '+String(3124+307*i).replace(/\d/g,n=>'०१२३४५६७८९'[n]),[1,2,7,8,9].includes(i)?'#9c131c':'#121419','#fff7df'])
]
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
      const c=document.createElement('canvas');c.width=1024;c.height=1536
      const ctx=c.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle'
      labels.forEach(([text,bg,fg],i)=>{
        const x=i%2*512,y=(i>>1)*128
        ctx.fillStyle=bg;ctx.fillRect(x,y,512,128)
        ctx.strokeStyle=fg;ctx.lineWidth=3;ctx.strokeRect(x+9,y+9,494,110)
        ctx.font='94px f0,f1';ctx.fillStyle=fg
        ctx.fillText(text,x+256,y+72,466)
      })
      return c.toDataURL().split(',')[1]
    },{labels,fonts})
    const bytes=Buffer.from(data,'base64')
    writeFileSync('assets/source/vehicles/lettering.png',bytes)
    await sharp(bytes).webp({quality:93}).toFile('assets/runtime/car-signs.webp')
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
    else uv.push((sign%2+.008+.984*a.uv.getX(i))/2,((sign>>1)+.01+.98*(1-a.uv.getY(i)))/12)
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
  if(pos.length/3>65535||idx.length/3>[18000,3000,399][level])throw Error('Mesh budget '+name)
  scene.addChild(doc.createNode(name+'_'+level).setMesh(doc.createMesh().addPrimitive(prim)))
}
const V=a=>new T.Vector3(...a)
function box(c,x,y,z,w,h,d,tag=0,round=0,rz=0,rx=0){
  const g=round&&!level?new RoundedBoxGeometry(w,h,d,1,round):new T.BoxGeometry(w,h,d)
  add(g.rotateZ(rz).rotateX(rx).translate(x,y,z),c,tag)
}
function ball(c,x,y,z,w,h,d,tag=0){
  add(new T.SphereGeometry(1,level?5:10,level?3:7).scale(w,h,d).translate(x,y,z),c,tag)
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
    for(const offset of [-.36,.36])add(new T.TorusGeometry(.89*y,.105*y,6,n).rotateY(pi/2).translate(x+wide*offset,y,z),black)
    disc(black,.49*y,.025,edge+s*.004)
    disc(chrome,.2*y,.046,edge+s*.012,2)
    for(let i=0;i<7;i++){
      const a=i*pi*2/7,dy=Math.sin(a)*y,dz=Math.cos(a)*y
      box(steel,edge+s*.024,y+dy*.34,z+dz*.34,.02,y*.13,y*.42,2,0,0,-a)
      ball(black,edge+s*.036,y+dy*.15,z+dz*.15,.013,.014,.014)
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
function coach(name,k,id){
  const {width,length,height:H,wheel:R,wheelbase:B}=k,W=width/2,L=length/2
  const taxi=name==='taxi',bus=name==='bus'||name==='private',micro=name==='micro',tempo=name==='tempo',truck=name==='tipper'
  const bed=truck||name==='pickup'||name==='police',boxy=bus||micro||tempo||truck||name==='van'
  const colour=white
  const paint=taxi||micro?2:1
  const sill=R*.68,belt=bus?1.53:truck?1.65:boxy?1.12:H*.61
  const front=L-(bus||truck?.09:boxy?.49:name==='jeep'?1.26:1.06),back=bed?L-(truck?2.06:3.17):-L+.08
  const peak=front-(bus||truck?.19:boxy?.34:name==='hatch'?.75:.54),tail=back+(boxy||bed?.07:.35)
  const top=H-.083,wide=W-.036,narrow=W-(boxy?.094:.157)
  const accent=taxi?0x741f2a:bus?0x61d1de:tempo?white:truck?gold:0x303943
  const low=level===2
  // Sills and deep inset chassis between the tyres. Cut real arches in both wings.
  box(black,0,sill+.075,0,width-.39,.17,length-.17)
  box(colour,0,(belt+2*R)/2,0,width,belt-2*R+.055,length-.13,paint,.045)
  if(!low){
    const r=R*1.12
    for(const s of [-1,1]){
      const wing=new T.Shape()
      wing.moveTo(-L+.07,sill);wing.lineTo(-L+.07,2*R+.04);wing.lineTo(L-.07,2*R+.04);wing.lineTo(L-.07,sill)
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
        wheel(tempo&&z>0?0:s*(W-R*.31),R,z,R*.62)
      }
    }
  }else{
    box(colour,0,(sill+2*R)/2,0,width,2*R-sill,length-.18,paint)
    for(const z of [-B/2,B/2])for(const s of [-1,1])wheel((W-.075)*s,R,z,.18)
  }
  // Glass has a real void behind it. Keep a solid dash, roof, pillars and seats.
  box(white,0,top+.037,(peak+tail)/2,narrow*2+.074,.092,peak-tail+.09,boxy&&!truck?2:paint,.043)
  for(const s of [-1,1]){
    const a=s*wide,b=s*narrow
    const count=bus?8:truck?1:boxy?4:3
    for(let j=0;j<count;j++){
      const p=j/count,q=(j+1)/count,y=back+(front-back)*p,t=tail+(peak-tail)*p
      const door=micro&&s>0&&j===2
      if(!door)face(name==='van'&&j<3?white:glass,[a,belt,y],[a,belt,back+(front-back)*q],[b,top,tail+(peak-tail)*q],[b,top,t],name==='van'&&j<3?2:6)
      if(!low)bar(j?black:colour,[a,belt,y],[b,top,t],j?.044:.082,j?0:paint,5)
    }
    if(!low){
      bar(colour,[a,belt,front],[b,top,peak],.061,paint)
      bar(black,[a,belt+.013,back],[a,belt+.013,front],.03)
      box(micro?white:accent,s*(W+.004),belt-.12,0,.014,micro?.152:taxi?.092:.068,length-.235,micro?1:0)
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
        if(name==='van'||name==='police'||tempo||bus)
          plate(bus?name==='bus'?1:2:tempo?7:name==='van'?6:5,s*(W+.016),belt-.295,0,bus?2.25:1.13,bus?.33:.213,s,false)
        if(bus){
          for(let j=0;j<3;j++)box([gold,red,accent][j],s*(W+.011),belt-.55-j*.09,0,.018,.068,length-.24)
          for(let j=0;j<8;j++){
            const z=back+(j+.45)*(front-back)/8
            box(0x2e3841,s*(W-.39),belt-.06,z,.62,.69,.137,0,.063)
            bar(steel,[a,belt+.38,z-.49],[a,belt+.38,z+.49],.016)
          }
        }
      }
    }
  }
  face(glass,[-wide,belt,front],[wide,belt,front],[narrow,top,peak],[-narrow,top,peak],6)
  face(glass,[wide,belt,back],[-wide,belt,back],[-narrow,top,tail],[narrow,top,tail],6)
  if(front<L-.22){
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
      for(const s of [-1,1])box(white,s*(W+.007),sill+.135,.36,.023,.113,B-.17)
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
    if(name==='private'){
      for(let i=0;i<13;i++){
        const x=(i-6)*.15
        ball(i%2?red:gold,x,top-.32+Math.abs(x)*.075,peak+.077,.048,.064,.048)
      }
    }
    if(name==='tipper'){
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
    if(!low)plate(bus?name==='bus'?1:2:truck?4:micro?8:7,0,top-.134,peak+Math.max(.14,(front-peak)*.27/(top-belt)+.021),width-.22,.268)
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
  if(name==='police'){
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
  if(bed){
    const tall=truck?1.15:.24,y=belt+tall/2-.12,d=back+L-.15
    for(const s of [-1,1]){
      box(colour,s*(W-.063),y,back-.042-d/2,.111,tall+.24,d,paint,.027)
      if(!low)for(let j=0;j<6;j++)box(accent,s*W,y,-L+.155+j*(d-.11)/5,.048,tall+.21,.06)
      if(!level&&truck)for(let j=0;j<5;j++){
        const z=-L+.15+(j+.5)*(d-.1)/5
        for(let a=0;a<8;a++)add(new T.SphereGeometry(1,6,3).scale(.037,.112,.099).translate(W*s,y+.261*Math.sin(a*pi/4),z+.243*Math.cos(a*pi/4)),j%2?red:cream)
        ball(gold,W*s,y,z,.051,.14,.14)
      }
    }
    box(colour,0,y,-L+.09,width-.049,tall+.24,.134,paint)
    if(truck&&!low)plate(3,0,y,-L+.015,width-.21,.481,-1)
  }
  for(const s of [-1,1]){
    const y=bus||truck?.866:belt-.19
    if(!low)box(colour,0,(sill+2*R)/2,s*(L-.099),width-.043,2*R-sill+.026,.088,paint,.031)
    box(black,0,sill+.14,s*(L-.103),width+.013,.226,.208,0,.057)
    if(!low){
      box(steel,0,sill+.177,s*(L+.003),width-.083,.033,.016,2)
      plate(9+id,0,sill+.106,s*(L+.021),.484,.17,s)
    }
    if(s===1){
      if(!level){
        // Rubber seals and slim chrome divider around the windscreen.
        bar(black,[-wide,belt,front+.01],[wide,belt,front+.01],.029)
        bar(black,[-narrow,top,peak+.012],[narrow,top,peak+.012],.029)
        for(const side of [-1,1]){
          bar(black,[side*(wide-.052),belt,front],[side*(narrow-.052),top,peak],.031)
          box(black,side*W*.732,y,L-.059,W*.436,.231,.099,0,.031)
        }
      }
      box(black,0,y,L-.043,width*.564,.251,.046)
      if(!level)for(let j=-2;j<=2;j++)box(steel,0,y+j*.041,L-.013,width*.532,.012,.021,2)
    }
    for(const side of [-1,1]){
      const x=side*W*.732,z=s*(L-.058)
      box(s>0?cream:red,x,y,z,W*.389,.183,.133,s>0?3:4,.046)
      if(!low){
        box(gold,x+side*W*.16,y,z+s*.011,W*.083,.154,.143,2,.019)
        box(s>0?gold:red,side*(W-.022),y,s*(L-.164),.058,.098,.152,s>0?2:4,.021)
      }
      if(!level)for(let j=-2;j<=2;j++)box(s>0?steel:0x931420,x,y+j*.029,z+s*.068,W*.26,.004,.006)
    }
  }
}
for(const [id,[name,k]] of Object.entries(CARS).entries()){
  for(let lod=0;lod<3;lod++){begin(lod);coach(name,k,id);finish(name)}
}
for(const name of ['moto','scooter'])for(let lod=0;lod<3;lod++){
  begin(lod)
  if(!lod)await motor(name)
  else{
    wheel(0,.29,-.65,.149);wheel(0,.29,.661,.139)
    box(white,0,.635,-.19,.434,.237,1.19,1)
    box(black,0,.788,-.35,.379,.106,.837)
    box(white,0,.818,.37,.364,.383,.47,1,.044,0,-.297)
    box(cream,0,.922,.607,.22,.122,.04,3)
    box(red,0,.713,-.79,.25,.087,.04,4)
  }
  if(lod<2)person(0,name==='moto'?.917:.846,-.25,true,name==='moto')
  else{
    ball(white,0,1.112,-.252,.214,.361,.173,8)
    ball(white,0,1.581,-.211,.168,.184,.168,9)
  }
  loadout(name==='moto')
  finish(name)
}
await doc.transform(weld())
const bytes=await io.writeBinary(doc)
writeFileSync('assets/runtime/car-fleet.glb',bytes)
console.log(bytes.length,'bytes')
