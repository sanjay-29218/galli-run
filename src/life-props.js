import * as T from 'three'
import {receiveCityShadows} from './sunlight.js'

// Small moving objects share one draw, including the folded paper and the
// spokes under each umbrella. Build each local template only on first use.
const ink=0x232323,brass=0xd99a35,rim=0xffce56,milk=0xfff4dd,wood=0x753c22
const cloth=[0x902a36,0x345378,0x2d3744,0x633166,0x1c6971,0xae5732]
function shape(name,dye){
  const v=[],c=[],i=[],color=new T.Color()
  const vertex=(p,col)=>{color.setHex(col);c.push(color.r,color.g,color.b);v.push(...p)}
  function quad(a,b,d,e,col){
    const n=v.length/3
    for(const p of [a,b,d,e])vertex(p,col)
    i.push(n,n+1,n+2,n,n+2,n+3)
  }
  function box(x,y,z,w,h,d,col){
    const p=k=>[x+(k&1?w:-w)/2,y+(k&2?h:-h)/2,z+(k&4?d:-d)/2]
    for(const f of [[0,2,3,1],[4,5,7,6],[2,6,7,3],[0,1,5,4],[0,4,6,2],[1,3,7,5]])quad(...f.map(p),col)
  }
  const tau=Math.PI*2
  function lathe(profile,col,n=10,x=0,z=0){
    const p=(j,[r,h])=>[x+Math.cos(j*tau/n)*r,h,z+Math.sin(j*tau/n)*r]
    for(let j=0;j<n;j++)for(let k=1;k<profile.length;k++){
      const a=profile[k-1],b=profile[k]
      quad(p(j,a),p(j,b),p(j+1,b),p(j+1,a),col)
    }
  }
  function disk(y,r,h,col,x,z,n){
    lathe([[0,y],[r,y],[r,y+h],[0,y+h]],col,n,x,z)
  }
  if(name==='umbrella'){
    disk(-.12,.01,.9,ink,0,0,6);disk(-.132,.018,.18,wood,0,0,7)
    disk(.76,.014,.074,ink)
    // Eight bowed ribs. Share the vertex normals across each gore, with a
    // shallow dip in the fabric between ribs and a scalloped, piped edge.
    const rows=[0,.126,.253,.369,.468,.535,.57,.584,.603]
    const p=(j,r,off=0)=>{
      const t=r/.603,sag=Math.abs(Math.sin(j*Math.PI/6)),a=j*tau/48
      const d=r*(1-.056*sag*t*t)
      return [Math.cos(a)*d,.786-.256*t*t-.032*sag*t+off,Math.sin(a)*d]
    }
    const base=v.length/3
    for(const [k,r] of rows.entries())for(let j=0;j<48;j++){
      const seam=j%6===0,hem=k===6||k===7
      vertex(p(j,r),hem?0xd9c5ae:color.setHex(cloth[dye]).multiplyScalar(seam?.57:1).getHex())
      const a=base+48*k+j,b=base+48*k+(j+1)%48
      if(k)i.push(a-48,b-48,b,a-48,b,a)
    }
    for(let j=0;j<48;j+=6){
      for(let k=1;k<rows.length;k++){
        const lo=rows[k-1],r=rows[k]
        quad(p(j,lo),p(j,r),p(j,r,-.009),p(j,lo,-.009),ink)
      }
      quad(p(j,.42),p(j,.42,-.009),[0,.48,0],[0,.49,0],ink)
    }
  }else if(name==='phone'){
    box(0,0,0,.073,.148,.01,ink);box(0,0,-.0055,.068,.135,.002,0x5b8196)
    box(.019,.05,.006,.027,.035,.003,0x535051)
    box(.019,.057,.008,.012,.012,.003,0x161922)
  }else if(name==='tea'){
    lathe([[0,-.05],[.027,-.05],[.042,.051],[.037,.051],[.033,.031]],milk)
    lathe([[.04,.027],[.041,.034]],0x326879)
    disk(.033,.036,.002,0x96501e)
    for(const s of [-1,1])box(-.046,s*.022,0,.03,.009,.012,milk)
    box(-.061,0,0,.01,.05,.012,milk)
  }else if(name==='wheel'){
    disk(-.09,.012,.32,wood);disk(.12,.065,.119,0x9e3c23)
    for(const y of [.115,.139,.207,.231])disk(y,.069,.012,brass)
    lathe([[.045,.243],[.024,.255],[.009,.273],[0,.278]],rim)
    // Repoussé lozenges, axle and counterweight visibly rotate with the drum.
    for(let j=0;j<10;j++){
      const p=(a,h)=>[Math.cos((j+a)*tau/10)*.066,h,Math.sin((j+a)*tau/10)*.066]
      quad(p(0,.158),p(.19,.179),p(0,.201),p(-.19,.179),rim)
    }
    box(.119,.169,0,.11,.004,.005,brass);disk(.153,.016,.029,rim,.176,0,6)
  }else if(name==='plate'){
    lathe([[0,-.017],[.117,-.017],[.154,.009],[.16,.012],[.159,.016],[.149,.015],[.114,-.012],[0,-.012]],brass,16)
    disk(-.01,.038,.028,0xb02016)
    for(let j=0;j<11;j++){
      const x=.089*Math.cos(tau*j/11),z=.087*Math.sin(tau*j/11)
      disk(-.01,.031,.031,j%3?0xe6740e:0x508145,x,z,6)
      disk(.018,.022,.016,j%3?0xffae0a:0xaf1610,x,z,5)
    }
  }else if(name==='paper'){
    for(const side of [-1,1]){
      const p=(x,y)=>[side*x,y,.017-x*.23]
      quad(p(0,-.161),p(.235,-.161),p(.235,.185),p(0,.185),0xf2eee6)
    }
  }else{
    const d=name==='bench'?.53:.152
    box(0,.402,0,2*d+.077,.055,.362,wood);box(0,.35,0,2*d,.071,.293,0x562617)
    for(const s of [-1,1])for(const u of [-1,1])box(s*d,.18,.122*u,.049,.36,.05,wood)
    for(const s of [-1,1])box(0,.143,s*.12,2*d,.026,.027,wood)
  }
  const g=new T.BufferGeometry()
  g.setIndex(i);g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals()
  const uv=new Float32Array(v.length/3*2)
  if(name==='paper')for(let j=0;j<v.length/3;j++){
    uv[2*j]=.5+.48*v[3*j]/.235;uv[2*j+1]=.02+.96*(v[3*j+1]+.161)/.346
  }
  return {v:g.attributes.position.array,c:new Float32Array(c),i:g.index.array,uv,n:g.attributes.normal.array}
}

// Two illustrated columns and a local masthead across the full broadsheet.
// All unprinted objects sample the white outside corner of this same sheet.
function newspaper(){
  const paper=document.createElement('canvas')
  paper.width=768;paper.height=512
  const c=paper.getContext('2d')
  function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
  rect(0,0,768,512,'white')
  for(let k=0;k<2;k++){
    const x=35+k*360
    c.fillStyle=k?'#992421':'#172331';c.font='bold 50px sans-serif'
    c.fillText(k?'उपत्यका':'नगर समाचार',x,76,319)
    rect(x,85,330,4,'#8d1815')
    c.fillStyle='#323230';c.font='bold 23px sans-serif'
    c.fillText(k?'जात्राको तयारी सुरु':'सम्पदा संरक्षणमा स्थानीय पहल',x,120,329)
    rect(x,133,215,130,k?'#92b1c5':'#8294a0')
    for(let j=0;j<9;j++)rect(x+24*j,202+19*Math.sin(j*17),23,42,['#a66746','#a08b6c','#75422e'][j%3])
    rect(x,233,215,30,'#9b8979')
    rect(x+87,161,40,80,'#813820')
    for(let j=0;j<3;j++){
      c.fillStyle='#3f352b';c.beginPath();c.moveTo(x+107,137+j*27)
      c.lineTo(x+76-j*12,163+j*27);c.lineTo(x+138+j*12,163+j*27);c.fill()
    }
    for(let j=0;j<3;j++)for(let r=0;r<46;r++){
      if(j<2&&r<18)continue
      for(let q=0;q<5;q++){
        const m=Math.sin(j*31+r*101+q*79)
        if(r%9===7&&q>=3)break
        rect(x+j*112+q*21,134+r*7.5,16+3*m,2.5+1.1*m,'#393839')
      }
    }
  }
  const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace
  return map
}

export function accessories(scene,uniforms,small){
  const cache={},mat=new T.Matrix4(),rot=new T.Euler()
  const cap=small?15500:41000
  let size=0,count=0,print=typeof document!=='undefined'?newspaper():null
  function attribute(){
    return new T.BufferAttribute(new Float32Array(cap*3),3).setUsage(T.DynamicDrawUsage)
  }
  const g=new T.BufferGeometry(),pos=attribute(),normal=attribute(),color=attribute()
  const uv=new T.BufferAttribute(new Float32Array(cap*2),2).setUsage(T.DynamicDrawUsage)
  g.setAttribute('uv',uv);g.setAttribute('position',pos);g.setAttribute('normal',normal);g.setAttribute('color',color)
  g.setIndex(new T.BufferAttribute(new Uint16Array(cap*4),1).setUsage(T.DynamicDrawUsage))
  // Create the mesh and its final material before warmSubtree runs so
  // accessories never compile a program or upload a texture mid-play.
  const material=receiveCityShadows(new T.MeshLambertMaterial({map:print,side:T.DoubleSide,vertexColors:true}),uniforms)
  const mesh=new T.Mesh(g,material)
  mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.visible=false
  scene.add(mesh)
  const updateAttrs=[pos,normal,color,uv,g.index]
  const updateRanges=updateAttrs.map(()=>({start:0,count:0}))
  function add(w,[type,x,y,z,a=0,b=0,d=0]){
    const dye=type==='umbrella'?w.id%cloth.length:0
    const q=cache[type+dye]??=shape(type,dye),n=q.v.length/3
    if(size+n>cap||count+q.i.length>g.index.count)return
    mat.makeRotationFromEuler(rot.set(a,b,d)).setPosition(x,y,z).premultiply(w.root.matrix)
    // Transform the compact templates directly into the upload buffers.
    // The upper 3x3 is a rotation with only slight actor scale variation.
    const m=mat.elements,p=pos.array,r=normal.array,u=q.v,f=q.n
    for(let k=0,j=3*size;k<u.length;k+=3,j+=3){
      const x=u[k],y=u[k+1],z=u[k+2],a=f[k],b=f[k+1],c=f[k+2]
      p[j]=m[0]*x+m[4]*y+m[8]*z+m[12]
      p[j+1]=m[1]*x+m[5]*y+m[9]*z+m[13]
      p[j+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
      r[j]=m[0]*a+m[4]*b+m[8]*c
      r[j+1]=m[1]*a+m[5]*b+m[9]*c
      r[j+2]=m[2]*a+m[6]*b+m[10]*c
    }
    uv.array.set(q.uv,size*2)
    color.array.set(q.c,size*3)
    for(let j=0;j<q.i.length;j++)g.index.array[count++]=size+q.i[j]
    size+=n
  }
  return list=>{
    size=count=0
    for(const w of list)if(w.root.visible&&w.items?.length){
      if(w.root.matrixAutoUpdate)w.root.updateMatrix()
      for(const item of w.items)add(w,item)
    }
    mesh.visible=count>0
    if(!count)return
    for(let i=0;i<updateAttrs.length;i++){
      const a=updateAttrs[i],r=updateRanges[i]
      r.count=a===g.index?count:size*a.itemSize
      a.updateRanges[0]=r;a.updateRanges.length=1;a.needsUpdate=true
    }
    g.setDrawRange(0,count)
  }
}
