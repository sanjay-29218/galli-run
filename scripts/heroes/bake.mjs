// Input: W1 and the dressed body from the second casting session. Reproduction in README.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS,EXTMeshoptCompression,EXTTextureWebP} from '@gltf-transform/extensions'
import {prune} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'
import sharp from 'sharp'
import * as T from 'three'
import {body,dress,shift,taper,leg} from './outfit.mjs'
import {atlas} from './cloth.mjs'
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder})
const input=process.argv[2]||'checks/characters2'
const casting=process.argv[3]||input+'/../../assets/source/casting',wardrobe='assets/source/heroes'
const read=file=>readFileSync(input+'/'+file)
const step=T.MathUtils.smoothstep,p0=new T.Vector3()
// Her shirt and both pairs of jeans were cut for these bodies. The jacket is
// taken in here, sleeve by sleeve, towards the line of the bones under it.
const figures={
  true:{
    shape:{'universal-female-young-averagemuscle-minweight':.45},
    pieces:rest=>[
      {name:'shirtW',side:0,region:0,levels:1,keep:p=>p.box.max.y>3,shape(p,b){
        const x=Math.abs(p.x),shoulder=step(x,.085,.165)*(1-step(x,.21,.34))*step(p.y,1.27,1.4)
        taper(rest,p,b.arm,[.9,.96],[1,1])
        p.x*=1-.05*shoulder;p.y-=.02*shoulder
      }},
      {name:'jeansW',side:1,region:255,levels:1,inner:.955,keep:p=>p.faces.length!==48,shape:p=>leg(rest,p,.93)}
    ],
    panels:[['shirtW','shirt',1.2],['jeansW','denim',1]]
  },
  false:{
    shape:{'universal-male-young-averagemuscle-minweight':.3},
    pieces:rest=>[
      ...[p=>p.faces.length!==308,p=>p.faces.length===308].map((part,i)=>({
        name:'jacketM',side:0,region:128*i,levels:1,keep:p=>p.box.max.y>3&&part(p),shape(p,b){
          const x=Math.abs(p.x),shoulder=step(x,.1,.2)*(1-step(x,.26,.4))*step(p.y,1.3,1.45)
          const chest=(1-step(p.y,1.38,1.5))*(.55+.45*step(p.y,.86,1.02))
          taper(rest,p,b.arm,[.78,.84],[1-.12*chest,1-.16*chest])
          p.x*=1-.03*shoulder;p.y-=.016*shoulder
        }})),
      {name:'jeansM',side:1,region:255,levels:1,inner:.875,keep:p=>![48,26].includes(p.faces.length),shape:p=>leg(rest,p,.86)}
    ],
    panels:[['jacketM','jacket',1],['jeansM','denim',1]]
  }
}
function outfit(female,rest){
  const f=figures[female],shape=body(casting,wardrobe+'/targets',female,f.shape)
  const pieces=f.pieces(rest).map(p=>({...p,obj:`${wardrobe}/${p.name}.obj.gz`,clo:`${wardrobe}/${p.name}.mhclo.gz`}))
  const coat=dress(shape,rest,female,pieces)
  return {coat,move:shift(shape,rest,female),picture:atlas(f.panels.map(([name,kind,fold],i)=>({file:wardrobe+'/'+name,kind,fold,triangles:coat.prints[i],plain:i?[]:coat.plain})))}
}

// The photographed sideburns end in a square corner on his cheek. Taper them
// into skin borrowed from the cheek just below, at different heights per hair.
async function sideburns(image,quality){
  const {data,info:{width:w,height:h,channels:c}}=await sharp(image).removeAlpha().raw().toBuffer({resolveWithObject:true})
  const from=Uint8Array.from(data),k=w/2048
  for(let y=Math.round(560*k);y<760*k;y++)for(let x=Math.round(520*k);x<1520*k;x++){
    const u=x/k,left=u<700
    if(!left&&u<1370)continue
    const front=left?step(u,560,650):1-step(u,1400,1500)
    const hair=Math.sin(u*.61)*9+Math.sin(u*1.73+1)*7+Math.sin(u*.17)*8
    const m=step(y/k,640-66*front+hair,674-66*front+hair)*(left?step(u,534,556):1-step(u,1482,1506))*(1-step(y/k,716,756))
    if(!m)continue
    const i=c*(y*w+x),j=c*((y+Math.round(92*k))*w+x+Math.round((left?84:-84)*k))
    for(let q=0;q<3;q++)data[i+q]=from[i+q]+(from[j+q]-from[i+q])*m
  }
  return sharp(data,{raw:{width:w,height:h,channels:c}}).webp({quality,smartSubsample:true}).toBuffer()
}

// W1 was rigid above the neck in the casting study. Fit her lids, cheeks,
// jaw and mouth to the game's existing expression joints in bind space.
// Keep the blend on the rest of the head so adjacent rings follow smoothly.
function expressions(part,p,ids,weights,joints){
  if(!['skin','brow','lash','eye','cornea'].includes(part))return
  for(let j=0;j<p.count;j++){
    const x=Math.abs(p.getX(j)),y=p.getY(j),z=p.getZ(j),side=p.getX(j)>0?'L':'R'
    if(x>.076||y<1.49||z<.006)continue
    const assign=(joint,amount)=>{
      const influence=Math.round(amount*255)
      if(!influence)return
      const head=joints.get('Head'),motion=joints.get(joint)
      if(motion==null)throw Error(joint)
      ids.set([motion,head,0,0],4*j)
      weights.set([influence,255-influence,0,0],4*j)
    }
    const brow=amount=>{
      const total=Math.round(amount*255),outer=Math.round(total*step(x,.021,.047))
      ids.set([joints.get(side+'InnerEyebrow'),joints.get(side+'OuterEyebrow'),joints.get('Head'),0],4*j)
      weights.set([total-outer,outer,255-total,0],4*j)
    }
    if(part==='eye'||part==='cornea')assign(side+'Eye',1)
    else if(part==='brow')brow(.68)
    else if(y>1.594){
      const eye=1-step(Math.abs(x-.032),.008,.021)
      const upper=y>1.611,lash=part==='lash'
      const depth=step(z,.024,.046)
      const lid=eye*depth*(lash?1:1-step(Math.abs(y-1.612),.005,.014))
      if(lid>.01)assign(side+(upper?'EyeBlinkTop':'EyeBlinkBottom'),lid*(upper?.77:.64))
      else if(y>1.62)brow(.52*depth*step(x,.002,.011)*(1-step(Math.abs(y-1.629),.004,.019))*(1-step(x,.044,.065)))
    }else{
      const forward=step(z,.018,.05)
      const corner=step(x,.004,.022)*(1-step(x,.023,.048))*(1-step(Math.abs(y-1.55),.006,.025))
      const grin=Math.round(255*.35*forward*corner)
      const jaw=Math.round(255*.32*forward*(1-step(y,1.536,1.551))*(1-step(x,.028,.056)))
      const cheek=Math.round(255*.32*forward*step(x,.012,.034)*(1-step(Math.abs(y-1.58),.002,.014)))
      if(grin+jaw+cheek>0){
        ids.set([joints.get(side+'MouthCorner'),joints.get('MJaw'),joints.get(side+'Cheek'),joints.get('Head')],4*j)
        weights.set([grin,jaw,cheek,255-grin-jaw-cheek],4*j)
      }
    }
  }
}

const suits={}
for(const female of [true,false])for(const fine of process.env.DRAFT?[true]:[false,true]){
  const code=female?'W1':'M1',id=female?'heroHood':'hero'
  if(process.env.ONLY&&process.env.ONLY!==code[0])continue
  const rest=JSON.parse(read(id+'.json')),suit=suits[code]??=outfit(female,rest)
  const meta=JSON.parse(read(code+'.json')),data=Uint8Array.from(gunzipSync(read(code+'.bin')))
  const doc=await io.read('assets/runtime/'+id+'.glb'),root=doc.getRoot(),buffer=root.listBuffers()[0]
  for(const n of root.listNodes())if(n.getMesh()){
    if(!female&&!fine&&n.getMesh().listPrimitives()[0].getMaterial().getName()==='m024_head'){
      const photo=n.getMesh().listPrimitives()[0].getMaterial().getBaseColorTexture()
      photo.setMimeType('image/webp').setImage(await sideburns(photo.getImage(),82))
      continue
    }
    n.setMesh(null).setSkin(null)
  }
  const attr=(array,type,normalized=false)=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(array).setNormalized(normalized)
  const skeleton=doc.createSkin(),inverse=[],joints=new Map()
  for(const n of root.listNodes())if(n.getName().startsWith('Bip01 ')){
    joints.set(n.getName().slice(6).replaceAll(' ','_'),joints.size)
    inverse.push(...new T.Matrix4().fromArray(n.getWorldMatrix()).invert().elements)
    skeleton.addJoint(n)
  }
  skeleton.setInverseBindMatrices(attr(Float32Array.from(inverse),'MAT4'))
  const maps={},files={skin:female?'female':'male',coat:female?'coat1':'coat5',shoes:'shoes',eye:'brown_eye',brow:'eyebrow008',lash:'eyelashes04'}
  if(!female&&fine){
    const hd=await io.read('assets/runtime/heroHD.glb')
    maps.face=doc.createTexture().setMimeType('image/webp').setImage(await sharp(hd.getRoot().listTextures()[0].getImage()).sharpen({sigma:1,m1:.5,m2:1.1}).png().toBuffer().then(b=>sideburns(b,85)))
  }
  let ptr = 0
  const take = (Type, n) => {
    const end = ptr + Type.BYTES_PER_ELEMENT * n
    const a = new Type(data.slice(ptr, end).buffer)
    ptr = end
    return a
  }
  for (let {part, n, count, bones} of meta.parts) {
    let geo = new T.BufferGeometry()
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        Float32Array.from(take(Int16Array, n * 3), (v) => v / 15000),
        3
      )
    )
    geo.setAttribute('uv', new T.BufferAttribute(take(Uint16Array, n * 2), 2, true))
    geo.setAttribute('skinIndex', new T.BufferAttribute(take(Uint8Array, n * 4), 4))
    geo.setAttribute('skinWeight', new T.BufferAttribute(take(Uint8Array, n * 4), 4, true))
    geo.setAttribute('shade', new T.BufferAttribute(take(Uint8Array, n), 1, true))
    geo.setAttribute('normal', new T.BufferAttribute(take(Int8Array, n * 3), 3, true))
    geo.setIndex(new T.BufferAttribute(take(Uint16Array, count), 1))
    if (part === 'skin') {
      // Bring the inside edge of the lower lip up to the upper lip. This
      // narrow band of the HM08 face island leaves the chin unchanged.
      const {position: p, uv} = geo.attributes,
        step = T.MathUtils.smoothstep
      for (let j = 0; j < n; j++) {
        const u = uv.getX(j) * 2048,
          v = uv.getY(j)
        const shift =
          step(u, 1859, 1866) * (1 - step(u, 1875, 1895)) * (1 - step(Math.abs(v - 0.483), 0.013, 0.024))
        const side = Math.abs(p.getX(j))
        const corner = step(side, 0.012, 0.022)
        const smile =
          step(side, 0.008, 0.026) *
          (1 - step(side, 0.026, 0.056)) *
          (1 - step(Math.abs(p.getY(j) - meta.focus[1] + (code[0] === 'M' ? 0.077 : 0.064)), 0.005, 0.029)) *
          step(p.getZ(j) - meta.focus[2], -0.012, 0.012)
        const lift = code[1] === '3' ? 0.0012 : 0.0006
        p.setY(
          j,
          p.getY(j) + shift * (0.00113 + 0.00098 * corner) + smile * lift * (1 + 0.18 * Math.sign(p.getX(j)))
        )
      }
    }
    if(!female&&!['skin','coat','shoes'].includes(part))continue
    if(part==='coat'){
      const c=suit.coat
      geo=new T.BufferGeometry().setIndex(new T.BufferAttribute(c.index,1));n=c.position.length/3;bones=c.bones
      for(const [k,array,size] of [['position',c.position,3],['uv',c.uv,2],['skinIndex',c.skinIndex,4],['skinWeight',c.skinWeight,4],['shade',c.shade,1],
        ['normal',Int8Array.from(c.normal,x=>Math.round(127*x)),3]])geo.setAttribute(k,new T.BufferAttribute(array,size))
    }
    const a=geo.attributes,p=a.position,uv=a.uv
    for(let j=0;j<n;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j),side=Math.abs(x)
      if(part==='shoes'){
        // Shoes05 was aligned to the down-sloping ankle-to-toe joint.
        // Rotate its sole back to the street, without tilting the ankle.
        const angle=female?.44:.335,c=Math.cos(angle),s=Math.sin(angle)
        const toe=female?.066:.137
        const upSole=c*y+s*(z-toe)+.003,depth=toe+c*(z-toe)-s*y+.023
        // Keep the sock inside the trouser cuff after levelling the shoe.
        const sock=step(upSole,.082,.137)
        p.setXYZ(j,x+sock*(Math.sign(x)*.113-x)*.64,upSole,depth+sock*((female?-.054:-.015)-depth)*.85)
        const normal=a.normal,up=normal.getY(j),forward=normal.getZ(j)
        normal.setXYZ(j,normal.getX(j),c*up+s*forward,c*forward-s*up)
      }
      if(female&&part==='skin'){
        const mouth=step(z,.033,.048)*(1-step(side,.024,.048))*(1-step(Math.abs(y-1.55),.009,.025))
        // The lower lip was almost twice the height of the upper one.
        const drop=1.5385-y,full=step(z,.03,.045)*(1-step(side,.021,.034))
        const lower=full*step(drop,0,.015)*(1-step(drop,.019,.037)),upper=full*step(-drop,0,.006)*(1-step(-drop,.007,.018))
        p.setXYZ(j,x*(1-.096*mouth),y-(y-1.55)*.14*mouth+.0056*lower-.0011*upper,z-.0012*mouth-.0026*lower-.0008*upper)
      }
      if(part==='skin'&&side<.24&&y>1.2&&y<(female?1.475:1.54)){
        // Follow the slimmer body under the new collar, fading up the neck.
        const k=1-step(y,female?1.41:1.47,female?1.475:1.54),d=suit.move(p0.set(x,y,z)).multiplyScalar(k)
        const sink=(female?.008:.006)*(1-step(y,female?1.415:1.4,female?1.475:1.5))
        p.setXYZ(j,x+d.x-a.normal.getX(j)*sink,y+d.y-a.normal.getY(j)*sink,z+d.z-a.normal.getZ(j)*sink)
      }
      if(part==='skin'&&side<.3&&y<(female?1.475:1.565)){
        const shoulder=step(side,.064,.114)
        const narrow=female?1-.31*shoulder:1-.34*shoulder-.16*step(y,1.485,1.54)
        p.setXYZ(j,p.getX(j)*narrow,p.getY(j)-shoulder*.031,p.getZ(j)*narrow)
      }
    }
    // Only the hands and lower neck come from the male suit. Preserve
    // Rocketbox's animated head, down to its jaw and normal map.
    let idx=Uint32Array.from(geo.index.array)
    if(part==='skin'){
      // Skin under the clothes would only show through them as they bend.
      const cover=new Uint8Array(n),at=new T.Vector3(),out=new T.Vector3()
      for(let j=0;j<n;j++){
        at.fromBufferAttribute(p,j);out.fromBufferAttribute(a.normal,j)
        // The side of her neck stays visible inside the open collar.
        const open=female&&at.y>1.4&&at.z>-.075&&Math.abs(at.x)<.074
        cover[j]=!open&&Math.abs(at.x)<.3&&(at.y<(female?1.33:1.3)||Math.abs(at.x)>.075||at.z<-.03)&&at.y<(female?(at.z<-.05?1.467:at.z<-.03?1.43:1.4):1.46)&&(suit.coat.hidden(at,out)||female&&at.z<-.045-.03*step(at.y,1.435,1.45)&&at.y<1.467)?1:0
      }
      idx=idx.filter((v,i)=>{
        const f=i-i%3,y=p.getY(idx[f])
        return y>.48&&(female||y<1.54)&&!(cover[idx[f]]&&cover[idx[f+1]]&&cover[idx[f+2]])
      })
    }
    if(!fine){
      const ratio={coat:.37,skin:female?.17:.4,shoes:.3,eye:.17,cornea:.14,brow:.42,lash:.55}[part]
      const target=part==='coat'?(female?6150:8850)*3:Math.floor(idx.length*ratio/3)*3
      // Weigh the texture too, so no triangle stretches from one island to the next.
      const extra=new Float32Array(n*5)
      for(let j=0;j<n;j++)extra.set([a.normal.array[3*j]/127,a.normal.array[3*j+1]/127,a.normal.array[3*j+2]/127,uv.array[2*j]/65535,uv.array[2*j+1]/65535],5*j)
      const cloth=part==='coat'||part==='skin'
      ;[idx]=cloth?MeshoptSimplifier.simplifyWithAttributes(idx,p.array,3,extra,5,[.15,.15,.15,1.5,1.5],null,target,.05,['Permissive'])
        :MeshoptSimplifier.simplify(idx,p.array,3,target,.012,['Permissive'])
    }
    else if(part==='coat'){
      // Spend the triangles on folds and seams, and few on flat cloth.
      const soft=Float32Array.from(a.normal.array,v=>v/127)
      ;[idx]=MeshoptSimplifier.simplifyWithAttributes(idx,p.array,3,soft,3,[.35,.35,.35],null,(female?16600:23900)*3,.01,[])
    }
    const [remap,size]=MeshoptSimplifier.compactMesh(idx)
    const primitive=doc.createPrimitive().setIndices(attr(Uint16Array.from(idx),'SCALAR'))
    function add(name,array,width,normalized){
      const out=new array.constructor(size*width)
      for(let j=0;j<n;j++)if(remap[j]<size)for(let k=0;k<width;k++)out[remap[j]*width+k]=array[j*width+k]
      primitive.setAttribute(name,attr(out,width===1?'SCALAR':'VEC'+width,normalized))
    }
    add('POSITION',p.array,3)
    add('TEXCOORD_0',uv.array,2,true)
    add('NORMAL',Float32Array.from(a.normal.array,v=>v/127),3)
    const ids=Uint8Array.from(a.skinIndex.array,v=>{const i=joints.get(bones[v]);if(i==null)throw Error(bones[v]);return i})
    if(female)expressions(part,p,ids,a.skinWeight.array,joints)
    add('JOINTS_0',ids,4)
    add('WEIGHTS_0',a.skinWeight.array,4,true)
    add('_SHADE',a.shade.array,1,true)
    if(part==='coat')add('_LEG',suit.coat.region,1,true)
    const key=part==='cornea'?'eye':part
    if(!maps[key]){
      const width=key==='skin'&&female?(fine?2048:1024):key==='coat'?(fine?1536:768):fine?768:384
      const image=key==='coat'?await (await suit.picture)(fine?2048:1024,fine?(female?72:58):(female?59:66)):await sharp(read(files[key]+'.webp')).flip().resize({width,withoutEnlargement:true}).webp({quality:fine?89:78}).toBuffer()
      maps[key]=doc.createTexture().setMimeType('image/webp').setImage(image)
    }
    const mat=doc.createMaterial(part).setDoubleSided(true).setBaseColorTexture(maps[key])
    if(part==='skin'&&maps.face)mat.setEmissiveTexture(maps.face)
    const node=doc.createNode(part).setMesh(doc.createMesh().addPrimitive(primitive.setMaterial(mat))).setSkin(skeleton)
    root.listScenes()[0].addChild(node)
    console.log(part,size,idx.length/3,maps[key].getImage().length)
  }
  await doc.transform(prune({keepLeaves:true,keepAttributes:true}))
  doc.createExtension(EXTTextureWebP).setRequired(true)
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
  const out=await io.writeBinary(doc),file='assets/heroes/'+id+(fine?'HD':'')+'.glb'
  writeFileSync(file,out)
  console.log(file,out.length,gzipSync(out).length)
}
