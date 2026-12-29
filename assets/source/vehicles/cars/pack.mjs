// Packs what the Blender scripts wrote: node assets/source/vehicles/cars/pack.mjs raw_dir name... [--marks]
import {readFileSync,writeFileSync,statSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import sharp from 'sharp'
import {Document,NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions'
import {reorder} from '@gltf-transform/functions'
import {MeshoptEncoder} from 'meshoptimizer'
await MeshoptEncoder.ready
const args=process.argv.slice(2),marks=args.includes('--marks'),[raw,...names]=args.filter(a=>a!=='--marks')
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
async function car(name){
  const head=JSON.parse(readFileSync(`${raw}/${name}.json`)),bin=readFileSync(`${raw}/${name}.bin`)
  const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene(name)
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
  scene.setExtras({name:head.name,door:head.door,screen:head.screen,seat:head.seat})
  for(const l of head.levels){
    const read=(k,n,T=Float32Array)=>new T(bin.buffer.slice(bin.byteOffset+l[k],bin.byteOffset+l[k]+n*4))
    const n=l.vertices,p=read('p',n*3),N=read('n',n*3),c=read('c',n*4),uv=read('uv',n*2),r=read('r',n*4),idx=read('i',l.indices,Uint32Array)
    // A variant's own parts (van, ambulance) become meshes of their own: carlib.py adds 128, 256 or 384 to the tag.
    const sets={}
    for(let i=0;i<idx.length;i+=3){
      const tag=r[idx[i]*4],name=(l.level<2&&tag%32===6?'g':'')+['','m','c','a'][Math.floor(tag/128)]
      ;(sets[name]??=[]).push(idx[i],idx[i+1],idx[i+2])
    }
    for(let i=0;i<r.length;i+=4)r[i]%=128
    for(const [tail,list] of Object.entries(sets)){
      if(!list.length)continue
      const map=new Map(),at=list.map(v=>{let k=map.get(v);if(k===undefined)map.set(v,k=map.size);return k}),order=[...map.keys()]
      const pull=(a,w,f)=>order.flatMap(v=>Array.from({length:w},(_,j)=>f(a[v*w+j])))
      const acc=(type,arr,norm=false)=>doc.createAccessor().setType(type).setArray(arr).setNormalized(norm).setBuffer(buffer)
      const prim=doc.createPrimitive().setIndices(acc('SCALAR',order.length>65535?new Uint32Array(at):new Uint16Array(at)))
        .setAttribute('POSITION',acc('VEC3',new Float32Array(pull(p,3,v=>Math.round(v*4096)/4096))))
        .setAttribute('NORMAL',acc('VEC3',new Int16Array(pull(N,3,v=>Math.round(v*511)*64)),true))
        .setAttribute('COLOR_0',acc('VEC4',new Uint8Array(pull(c,4,v=>Math.round(Math.min(1,v)*255))),true))
        .setAttribute('TEXCOORD_0',acc('VEC2',new Float32Array(pull(uv,2,v=>Math.round(v*4096)/4096))))
        .setAttribute('_RIG',acc('VEC4',new Float32Array(pull(r,4,v=>Math.round(v*4096)/4096))))
      scene.addChild(doc.createNode(`${name}_${l.level}${tail}`).setMesh(doc.createMesh().addPrimitive(prim)))
      console.log(name,l.level+tail,at.length/3,'triangles',order.length,'vertices')
    }
  }
  await doc.transform(reorder({encoder:MeshoptEncoder}))
  const out=`assets/runtime/cars-${name}.glb`,bytes=await io.writeBinary(doc);writeFileSync(out,bytes)
  const tex=`assets/runtime/cars-${name}-detail.webp`
  await sharp(readFileSync(`${raw}/${name}-detail.raw`),{raw:{width:2048,height:2048,channels:3}}).webp({nearLossless:true,quality:60,effort:6}).toFile(tex)
  console.log(name,'glb',bytes.length,'gzip',gzipSync(bytes,{level:9}).length,'detail',statSync(tex).size)
}
async function sheet(){
  const {openBrowser}=await import('../../../../scripts/headless.mjs')
  const browser=await openBrowser()
  try{
    const page=await browser.newPage()
    const fonts=['devanagari','latin'].map(n=>readFileSync('node_modules/@fontsource/yatra-one/files/yatra-one-'+n+'-400-normal.woff2').toString('base64'))
    fonts.push(readFileSync('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2').toString('base64'))
    const data=await page.evaluate(async fonts=>{
      for(const [i,src] of fonts.entries())document.fonts.add(await new FontFace('f'+i,'url(data:font/woff2;base64,'+src+')').load())
      const c=document.createElement('canvas');c.width=c.height=1024
      const x=c.getContext('2d'),u=64;x.textAlign='center';x.textBaseline='middle'
      const box=(cx,cy,w,h,col)=>{x.fillStyle=col;x.fillRect(cx*u,cy*u,w*u,h*u)}
      const text=(s,cx,cy,size,col,font='f0,f1',max)=>{x.font=size+'px '+font;x.fillStyle=col;x.fillText(s,cx*u,cy*u,max)}
      // black public plate: zone, lot, class; the digits follow in their own row
      box(0,0,4,2,'#0c0d0f');text('बा १ ज',2,1.09,92,'#f4f4ee','f0,f1',236)
      box(4,0,4,2,'#f4c21a');text('TAXI',6,1.06,118,'#121212','f2')
      // a banner for the rear window
      x.save();x.shadowColor='#5a0d12';x.shadowOffsetX=2;x.shadowOffsetY=2;text('जय पशुपतिनाथ',12,.55,58,'#ffd84a','f0,f1',400);x.restore()
      for(const s of [-1,1])for(let k=0;k<6;k++){x.fillStyle='#ef5a2a';x.beginPath();x.ellipse((12+s*3.55)*u+13*Math.cos(k*1.047),.52*u+13*Math.sin(k*1.047),8,8,0,0,7);x.fill();x.fillStyle='#ffe27a';x.beginPath();x.arc((12+s*3.55)*u,.52*u,7,0,7);x.fill()}
      // round stickers: rising sun over a ridge, lotus
      const disc=(cx,cy,a,b)=>{x.fillStyle=a;x.beginPath();x.arc(cx*u,cy*u,61,0,7);x.fill();x.lineWidth=6;x.strokeStyle=b;x.beginPath();x.arc(cx*u,cy*u,53,0,7);x.stroke()}
      disc(9,2,'#f2b321','#a3201d');x.fillStyle='#d5402a';x.beginPath();x.arc(9*u,2*u-2,22,0,7);x.fill();x.fillStyle='#174a63';x.beginPath();x.moveTo(8.25*u,2.42*u);x.lineTo(8.7*u,2.05*u);x.lineTo(8.95*u,2.25*u);x.lineTo(9.3*u,1.85*u);x.lineTo(9.75*u,2.42*u);x.fill()
      disc(11,2,'#fbf3e4','#b03362');for(let k=-3;k<=3;k++){x.save();x.translate(11*u,2.4*u);x.rotate(k*.42);x.fillStyle=k%2?'#e06a96':'#c33c70';x.beginPath();x.ellipse(0,-27,9,27,0,0,7);x.fill();x.restore()}
      // road tax slip
      box(12,1,2,2,'#e9ecdf');box(12,1,2,.45,'#1b6b3c');text('२०८३',13,1.24,24,'#fff');text('सवारी कर',13,1.9,25,'#1e3040');text('तिरेको',13,2.4,25,'#9c1f22')
      // our emblem: three folded roofs of a pagoda
      box(14,1,2,2,'#1a1c20');box(14.62,1.4,.76,1.35,'#8b2a22');x.fillStyle='#e8c36a';for(const [y,w] of [[1.25,.42],[1.68,.62],[2.12,.85]]){x.beginPath();x.moveTo((15-w)*u,(y+.36)*u);x.quadraticCurveTo((15-w*.35)*u,(y+.25)*u,15*u,(y-.08)*u);x.quadraticCurveTo((15+w*.35)*u,(y+.25)*u,(15+w)*u,(y+.36)*u);x.lineTo((15+w*.72)*u,(y+.36)*u);x.quadraticCurveTo(15*u,(y+.14)*u,(15-w*.72)*u,(y+.36)*u);x.fill()}
      // delivery board, ambulance lettering and its telephone number
      box(0,14,7,2,'#fceacd');x.strokeStyle='#115776';x.lineWidth=5;x.strokeRect(9,14*u+9,7*u-18,2*u-18);text('घरदैलो सेवा',3.5,15.1,84,'#115776','f0,f1',400)
      text('एम्बुलेन्स',11,15.1,112,'#c0121b','f0,f1',490);text('AMBULANCE',12,6.05,118,'#c0121b','f2',500);text('१०२',9.5,7.56,62,'#c0121b','f0,f1',180)
      text('काठमाडौँ • ४२७',9.5,3.52,30,'#17191c','f0,f1',186)
      // gauges and fare meter
      box(0,5,4,2,'#0a0b0d');for(const [cx,r,n] of [[1.2,54,12],[2.95,46,8]]){x.strokeStyle='#d8dad8';x.lineWidth=2;for(let k=0;k<=n*2;k++){const a=2.35+k/(n*2)*4.7;x.beginPath();x.moveTo(cx*u+r*Math.cos(a),6*u+r*Math.sin(a));x.lineTo(cx*u+(r-(k%2?5:10))*Math.cos(a),6*u+(r-(k%2?5:10))*Math.sin(a));x.stroke()}
        x.strokeStyle='#ff6a21';x.lineWidth=4;x.beginPath();x.moveTo(cx*u,6*u);x.lineTo(cx*u-r*.62,6*u+r*.42);x.stroke();x.fillStyle='#1d1f22';x.beginPath();x.arc(cx*u,6*u,8,0,7);x.fill()}
      box(4,5,4,2,'#120506');text('125.00',6,5.98,84,'#ff2a1c','f2',230)
      for(let i=0;i<10;i++){box(i,8,1,2,'#0c0d0f');text('०१२३४५६७८९'[i],i+.5,9.09,92,'#f4f4ee','f0,f1',60)}
      for(let i=0;i<10;i++){box(i,10,1,2,'#a81720');text('०१२३४५६७८९'[i],i+.5,11.09,92,'#f8f4ee','f0,f1',60)}
      for(let i=0;i<10;i++){box(i,12,1,2,'#0a6b3f');text('०१२३४५६७८९'[i],i+.5,13.09,92,'#f8f8f0','f0,f1',60)}
      box(10,10,4,2,'#a81720');text('बा २२ च',12,11.09,86,'#f8f4ee','f0,f1',240);box(10,12,4,2,'#0a6b3f');text('बा ३ च',12,13.09,88,'#f8f8f0','f0,f1',240)
      box(15,15,1,1,'#fff')
      return c.toDataURL().split(',')[1]
    },fonts)
    await sharp(Buffer.from(data,'base64')).webp({quality:90,alphaQuality:90}).toFile('assets/runtime/cars-marks.webp')
    console.log('marks',statSync('assets/runtime/cars-marks.webp').size)
  }finally{await browser.close()}
}
if(marks)await sheet()
for(const n of names)await car(n)
