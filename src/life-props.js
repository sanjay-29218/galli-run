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
  // A smooth rounded-square body from rings of [height, half width, half depth].
  function pouch(row,col,n=12,at=[0,0,0],square=.6,ruck=0){
    const base=v.length/3
    for(const [k,[y,w,d]] of row.entries())for(let j=0;j<n;j++){
      const a=j*tau/n,c=Math.cos(a),s=Math.sin(a),f=1+ruck*Math.sin(5*a+k*2.1)
      vertex([at[0]+Math.sign(c)*Math.abs(c)**square*w*f,at[1]+y,at[2]+Math.sign(s)*Math.abs(s)**square*d*f],color.setHex(col[k]??col[0]).multiplyScalar(1-ruck*1.6*(.5+.5*Math.sin(j*2.4+k))).getHex())
      const p=base+n*k+j,q=base+n*k+(j+1)%n
      if(k)i.push(p-n,p,q,p-n,q,q-n)
    }
  }
  function disk(y,r,h,col,x,z,n){
    lathe([[0,y],[r,y],[r,y+h],[0,y+h]],col,n,x,z)
  }
  if(name==='football'){
    const ball=new T.IcosahedronGeometry(.113,1).attributes.position
    for(let j=0;j<ball.count;j++){
      vertex([ball.getX(j),ball.getY(j),ball.getZ(j)],Math.floor(j/3)%4===3?ink:milk)
      i.push(j)
    }
  }else if(name==='umbrella'){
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
    // Milk tea in a small ribbed glass, as every corner sells it.
    lathe([[0,-.043],[.021,-.043],[.022,-.034],[.03,.03]],0x9a6a45,12)
    lathe([[.03,.03],[.032,.046],[.0295,.046],[.0285,.03]],0xd9e2de,12)
    disk(.028,.029,.002,0x8f5f3c,0,0,12)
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
/*city*/  }else if(globalThis.POKHARA&&name==='vest'){
    // Life jacket for the boats on Phewa: foam panels, straps over the shoulders, buckles.
    const rows=[[-.27,.2,.15],[-.12,.213,.166],[.04,.21,.17],[.17,.185,.15],[.25,.13,.105]],at=(j,[y,a,b],k=0)=>[(a+k)*Math.sin(j*tau/20),y,(b+k)*Math.cos(j*tau/20)]
    for(let j=0;j<20;j++)for(let k=1;k<5;k++){
      const side=Math.abs(Math.sin((j+.5)*tau/20))
      if(k>2&&side>.78||k>3&&side<.42)continue
      quad(at(j,rows[k-1]),at(j+1,rows[k-1]),at(j+1,rows[k]),at(j,rows[k]),j===0||j===19?0xc24f1c:0xf0661e)
    }
    for(let j=0;j<20;j++)for(const y of [-.17,-.02]){const r=[y,.214,.17],q=[y+.03,.214,.17];quad(at(j,r,.006),at(j+1,r,.006),at(j+1,q,.006),at(j,q,.006),ink)}
    for(const s of [-1,1]){quad([s*.06,.25,.1],[s*.125,.25,.08],[s*.125,.25,-.08],[s*.06,.25,-.1],0xf0661e);box(s*.1,.1,.158,.07,.022,.012,0xe4e6df)}
    for(const y of [-.155,-.005])box(0,y,.184,.05,.04,.012,0x3a3d40)
/*end*/  }else if(name==='plate'){
    lathe([[0,-.017],[.117,-.017],[.154,.009],[.16,.012],[.159,.016],[.149,.015],[.114,-.012],[0,-.012]],brass,16)
    disk(-.01,.038,.028,0xb02016)
    for(let j=0;j<11;j++){
      const x=.089*Math.cos(tau*j/11),z=.087*Math.sin(tau*j/11)
      disk(-.01,.031,.031,j%3?0xe6740e:0x508145,x,z,6)
      disk(.018,.022,.016,j%3?0xffae0a:0xaf1610,x,z,5)
    }
/*city*/  }else if(name==='rucksack'){
    // A trekker’s rucksack: body, lid, mat and two side pockets.
    const c=cloth[dye],dark=color.setHex(c).multiplyScalar(.62).getHex()
    box(0,0,-.03,.31,.44,.19,c);box(0,.245,-.035,.33,.075,.225,dark);box(0,-.08,-.145,.23,.2,.06,dark)
    for(const s of [-1,1]){box(s*.18,-.09,-.03,.06,.2,.13,dark);box(s*.115,.06,.068,.05,.36,.012,ink)}
    for(let k=0;k<6;k++){const a=k*tau/6,b=(k+1)*tau/6,p=(a,s)=>[s*.215,-.285+.068*Math.sin(a),-.05+.068*Math.cos(a)];quad(p(a,-1),p(b,-1),p(b,1),p(a,1),0x4a86a8)}
/*end*/  }else if(name==='bag'){
    // Shopping bag hanging from the fingers: full below, gathered at the handles.
    const col=[0xc9c4b6,0x8f3a34,0x2b2d32,0x8a7650,0x4c6a58,0x5f6f8a][dye]
    pouch([[-.055,.01,.032],[-.1,.035,.074],[-.17,.05,.09],[-.26,.056,.098],[-.315,.05,.09],[-.328,.02,.05],[-.329,0,0]],[col],14,[0,0,0],.62,.09)
    for(const s of [-1,1])for(const u of [-1,1])quad([s*.006,.004,u*.008],[s*.006,.004,u*.026],[s*.012,-.075,u*.05],[s*.012,-.075,u*.03],col)
  }else if(name==='tote'){
    // Handbag on a shoulder strap, hanging beside the hip. The origin is the top of the shoulder.
    const col=[0x3b2a24,0x7c4a2b,0x23262e,0x6e2a33,0x5e5138,0x8a6a48][dye],dark=color.setHex(col).multiplyScalar(.6).getHex()
    const x=.066
    pouch([[-.435,0,0],[-.434,.016,.085],[-.45,.028,.1],[-.485,.036,.108],[-.59,.043,.115],[-.635,.036,.106],[-.642,.012,.08],[-.642,0,0]],[dark,dark,dark,col,col,col,dark,dark],14,[x,0,0],.5)
    for(const s of [-1,1]){
      const way=[[-.012,.012,0],[-.004,-.005,.05],[.018,-.09,.095],[.05,-.25,.104],[x,-.45,.09]]
      for(let k=1;k<way.length;k++){const [a,b,c]=way[k-1],[d,e,f]=way[k];quad([a-.012,b,s*c],[a+.012,b,s*c],[d+.012,e,s*f],[d-.012,e,s*f],dark)}
    }
  }else if(name==='pack'){
    // Day pack: two rounded bodies, the smaller pocket behind.
    const col=[0x2c3440,0x4a2f33,0x33503f,0x55504a,0x31506e,0x6e5a35][dye],dark=color.setHex(col).multiplyScalar(.62).getHex()
    const body=(z,h,w,d,y,c)=>pouch([[-1,0],[-1,.5],[-.92,.9],[-.6,1],[.4,1],[.44,1],[.74,.92],[.93,.66],[1,.2],[1,0]].map(([v,r])=>[v*h,w*r,d*r]),[c,c,c,c,c,dark,c,c,c,c],14,[0,y,z],.55)
    body(0,.225,.14,.062,0,col);body(-.075,.12,.105,.03,-.07,dark)
    for(const s of [-1,1]){
      const way=[[.09,.17,.05],[.112,.2,.13],[.12,.19,.2],[.122,.13,.262],[.125,.02,.29],[.14,-.09,.265],[.165,-.15,.17],[.13,-.18,.06]]
      for(let k=1;k<way.length;k++){const [a,b,c]=way[k-1],[d,e,f]=way[k];quad([s*(a-.02),b,c],[s*(a+.02),b,c],[s*(d+.02),e,f],[s*(d-.02),e,f],dark)}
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
    const dye=['umbrella','bag','tote','pack'/*city*/,'rucksack'/*end*/].includes(type)?w.id%cloth.length:0
    const q=cache[type+dye]??=shape(type,dye),n=q.v.length/3
    if(size+n>cap||count+q.i.length>g.index.count)return
    mat.makeRotationFromEuler(rot.set(a,b,d)).setPosition(x,y,z)
    if(w)mat.premultiply(w.root.matrix)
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
  return (list,balls=[])=>{
    size=count=0
    for(const ball of balls)add(null,ball)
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
