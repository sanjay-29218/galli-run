// The tier-two module reuses the renderer and terrain from the opening bundle.
export function aircraftKit(T,projectTerrain,rise,receiveCityShadows){

const {PI,sin,cos}=Math,tau=2*PI
const white=0xe4e7e5,navy=0x142b42,red=0xd63723,gold=0xffb52c,ink=0x192129,steel=0x929ca3,black=0x10151b
const sides=[-1,1],clamp=x=>Math.min(1,Math.max(0,x))
const vector=a=>new T.Vector3(...a)
const polar=(a,r)=>[r*cos(a),r*sin(a)]
const group=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group()
  parent.add(g);g.position.set(x,y,z)
  return g
}

// Assemble each rigid part into one draw per finish. A continuous grid
// shares normals across paint boundaries, including around the windows.
function workshop(root,materials,detail){
  const buckets=new Map(),colors=new Map()
  function add(g,color){
    if(!g.attributes.normal)g.computeVertexNormals()
    const {position,normal}=g.attributes
    for(let i=0;i<g.index.count;i+=3){
      const c=typeof color==='function'?color(i/6|0):color
      if(c==null)continue
      const mat=c==='glass'?materials.glass:materials.paint
      if(!buckets.has(mat))buckets.set(mat,{p:[],n:[],rgb:[]})
      const {p,n,rgb}=buckets.get(mat)
      if(!colors.has(c))colors.set(c,new T.Color(c==='glass'?0x203f50:c))
      const col=colors.get(c)
      for(let j=0;j<3;j++){
        const k=g.index.array[i+j]
        p.push(position.getX(k),position.getY(k),position.getZ(k))
        n.push(normal.getX(k),normal.getY(k),normal.getZ(k))
        rgb.push(col.r,col.g,col.b)
      }
    }
    g.dispose()
  }
  function grid(rows,cols,point,color){
    const p=[],idx=[]
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      p.push(...point(i,j))
      if(i&&j){
        const d=i*(cols+1)+j,a=d-cols-2
        idx.push(a,d-1,d,a,d,a+1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx)
    add(g,typeof color==='function'?k=>color(Math.floor(k/cols),k%cols):color)
  }
  function box(c,p,w,h,d,rx=0,ry=0,rz=0){
    add(new T.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(...p),c)
  }
  function rod(c,a,b,r,end=r,segments=detail?9:5){
    const d=vector(b).sub(vector(a))
    add(new T.CylinderGeometry(end,r,d.length(),segments).applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())
    ).translate(...vector(a).lerp(vector(b),.5).toArray()),c)
  }
  function line(c,pts,r){
    for(let i=1;i<pts.length;i++)rod(c,pts[i-1],pts[i],r,r,detail?6:4)
  }
  function oval(c,p,x,y,z,n=detail?14:8){
    add(new T.SphereGeometry(1,n,Math.max(4,n/2|0)).scale(x,y,z).translate(...p),c)
  }
  // z stations: centre height, half beam, half depth. Cross sections
  // range from round to softly squared for a shoulder on the cabin.
  function loft(rows,color,n=detail?40:20,power=1,x=0,warp=null){
    const round=v=>Math.sign(v)*Math.abs(v)**power
    const at=(i,a,extra=0)=>{
      const [z,y,w,h]=rows[i]
      if(warp)a=warp(i,a)
      return [x+(w+extra)*round(sin(a)),y+(h+extra)*round(cos(a)),z]
    }
    grid(rows.length-1,n,(i,j)=>at(i,j*tau/n),typeof color==='function'?
      (i,j)=>color(i,Math.min(j,n-1-j),n):color)
    return at
  }
  // Tapered airfoil, with sweep and dihedral. Rows are span, height,
  // leading edge, chord and thickness. Vertical rows form the rudder.
  function foil(rows,color,vertical=false){
    const profile=[[0,0],[.035,.31],[.23,.55],[.68,.33],[.99,.05],[1,0],[.69,-.16],[.21,-.39],[.035,-.25],[0,0]]
    grid(rows.length-1,profile.length-1,(i,j)=>{
      const [span,y,z,chord,t]=rows[i],[u,v]=profile[j]
      return vertical?[y+v*t,span,z-u*chord]:[span,y+v*t,z-u*chord]
    },color)
  }
  function finish(){
    for(const [m,{p,n,rgb}] of buckets){
      const g=new T.BufferGeometry()
      for(const [key,a] of [['position',p],['normal',n],['color',rgb]])
        g.setAttribute(key,new T.Float32BufferAttribute(a,3))
      if(Array.isArray(m)){
        // Preserve back-then-front blending without toggling a shared
        // material's side (and reselecting both programs) every frame.
        g.addGroup(0,p.length/3,0);g.addGroup(0,p.length/3,1)
      }
      const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;root.add(mesh)
    }
  }
  return {box,rod,line,oval,loft,foil,grid,finish,detail}
}

function cabin(b,heli){
  const {box,rod,oval,detail}=b
  const base=heli?.65:.83,front=heli?1.18:.46
  box(ink,[0,base,.34],heli?1.3:.73,.1,heli?2.3:1.96)
  box(0x353637,[0,base+1.18,.22],heli?1.12:.76,.04,1.38)
  for(const s of sides)for(const z of [front,front-.9]){
    const x=s*(heli?.39:.25),c=0x34383b
    box(c,[x,base+.24,z],.48,.15,.48)
    box(c,[x,base+.56,z-.22],.47,.65,.15,.12)
    oval(0x242e34,[x,base+.94,z-.25],.16,.118,.083,8)
    if(!detail)continue
    box(0x565954,[x,base+.58,z-.14],.364,.493,.053,.12)
    for(const u of sides){
      rod(0xb68c51,[x+u*.19,base+.28,z-.12],[x+u*.19,base+.84,z-.2],.012)
      rod(steel,[x+u*.16,base,z+.15],[x+u*.16,base+.21,z+.14],.019)
    }
    if(z===front){
      rod(ink,[x,base+.1,z+.33],[x,base+.49,z+.27],.023)
      box(black,[x,base+.49,z+.27],.15,.06,.05)
    }
  }
  const z=front+.51
  box(ink,[0,base+.49,z],heli?.94:.96,.47,.24)
  box(black,[0,base+.72,z],heli?.99:1,.07,.34)
  if(detail){
    for(let i=-2;i<=2;i++)for(let j=0;j<2;j++){
      const x=i*.15,y=base+.41+j*.15
      rod(steel,[x,y,z-.12],[x,y,z-.132],.064)
      rod(black,[x,y,z-.132],[x,y,z-.14],.054)
      box(white,[x,y,z-.144],.006,.073,.004,0,0,i*1.25+j)
    }
    for(let i=-3;i<=3;i++)oval(i%3?steel:red,[i*.072,base+.28,z-.14],.012,.012,.022,6)
  }
}

function helicopter(b){
  const {box,rod,line,oval,loft,foil,detail}=b
  const hull=[[-2.6,1.42,.11,.16],[-2.15,1.36,.43,.41],[-1.48,1.31,.65,.63],
    [-.94,1.29,.82,.78],[-.74,1.29,.89,.82],[.12,1.29,.94,.85],[.23,1.29,.95,.85],
    [1.29,1.28,.94,.83],[1.4,1.28,.93,.81],[1.82,1.21,.905,.71],[2.15,1.11,.851,.58],
    [2.43,.997,.753,.456],[2.581,.944,.606,.336],[2.714,.94,.356,.226],[2.79,.94,0,0]]
  const at=loft(hull,(i,j,n)=>{
    const a=(j+.5)*360/n
    if(i>=8&&i<=10&&a<90)return 'glass'
    if((i===4||i===6)&&a>=45&&a<90)return 'glass'
    if(i===6&&a>=117&&a<144)return 'glass'
    if(i>=11)return i===11&&a<99?white:navy
    if(i>=8)return a<99?white:navy
    if(a>=126||a>=108&&i>3)return navy
    if(a>=99)return white
    return red
  },40,.71,0,(i,a)=>{
    // Hold the windshield sill at the same height as the nose narrows.
    const offset=[0,5,13,24,38][i-8]??0
    return a-offset*PI/180*sin(a)
  })
  for(const s of sides){
    const edge=(i,j)=>at(i,s*j*PI/180,.009)
    for(const [i,j] of [[4,5],[6,7],[8,11]]){
      const border=[]
      const top=i===8?0:45,bottom=90
      for(let k=i;k<=j;k++)border.push(edge(k,bottom))
      for(let a=bottom-9;a>=top;a-=9)border.push(edge(j,a))
      for(let k=j-1;k>=i;k--)border.push(edge(k,top))
      for(let a=top+9;a<=bottom;a+=9)border.push(edge(i,a))
      line(ink,border,detail?.017:.014)
    }
    if(detail){
      for(const i of [4,6,8])line(0x632428,[27,45,63,81,99,117,135,153].map(a=>edge(i,a)),.008)
      for(const i of [4,6]){
        const [x,y,z]=edge(i,104)
        box(ink,[x,y,z+.17],.055,.032,.19)
        box(steel,[x+s*.028,y+.01,z+.17],.014,.014,.14)
      }
      for(let i=0;i<9;i++)oval(steel,[s*.929,1.1,.32+.11*i],.014,.01,.01,5)
      line(ink,[edge(10,87),edge(10,68),edge(10,44),edge(10,26)],.011)
    }
    // Twin curved cross tubes, skid shoes, steps and upturned toes.
    for(const z of [-.86,1.03]){
      line(ink,[[0,.51,z],[s*.69,.46,z],[s*.9,.34,z],[s*1.01,.06,z]],.044)
      rod(steel,[s*.97,.18,z],[s*1.17,.18,z],.022)
    }
    line(ink,[[s*1.01,.054,-1.61],[s*1.01,.054,1.54],[s*1.01,.12,1.82],[s*1.01,.26,2.08]],.055)
    rod(steel,[s*1.17,.18,-1.1],[s*1.17,.18,1.3],.024)
    for(const z of [-1.35,1.25])rod(steel,[s*1.01,.055,z],[s*1.01,.055,z+.22],.06)
    foil([[0,1.7,-4.83,.58,.1],[s*1.37,1.7,-5,.41,.065],[s*1.4,1.7,-5.04,.35,0]],red)
    box(gold,[s*1.39,1.71,-5.21],.046,.11,.4)
  }
  line(ink,[8,9,10,11].map(i=>at(i,0,.006)),.024)
  cabin(b,true)
  loft([[-6.72,1.98,.085,.11],[-6.05,1.89,.133,.17],[-5.8,1.86,.145,.18],
    [-4.3,1.66,.205,.24],[-2.55,1.44,.29,.34],[-1.45,1.37,.42,.45]],
    (i,j,n)=>i===1?white:j<n*.21?red:j<n*.3?white:navy,detail?24:12)
  foil([[.87,0,-6.69,.21,.025],[1.94,0,-6.13,.63,.18],[2.94,0,-6.59,.37,.1],[3.13,0,-6.71,.28,.01]],
    i=>i===2?gold:red,true)
  rod(ink,[0,.93,-6.8],[0,.7,-7.17],.021)
  oval(red,[0,3.14,-6.84],.069,.065,.076)
  // Engine cowling, intake, heat shield and exhaust.
  loft([[-2.18,1.65,.12,.13],[-1.56,1.88,.48,.38],[-.73,2.02,.63,.49],
    [.16,2.08,.6,.44],[.65,2.13,.43,.23],[.67,2.13,0,0]],(i)=>i===4?ink:red,detail?24:12,.76)
  rod(steel,[0,2.12,-1.15],[0,2.22,-2.25],.225,.171)
  rod(black,[0,2.22,-2.25],[0,2.223,-2.264],.145)
  for(const s of sides){
    oval(ink,[s*.562,2.16,-.66],.068,.145,.39)
    if(detail)for(let j=0;j<8;j++)box(steel,[s*.628,2.16,-.95+j*.08],.01,.19,.014,-.22)
  }
  rod(ink,[0,2.34,0],[0,2.99,0],.103)
  for(const [y,r,c] of [[2.54,.25,ink],[2.67,.28,steel],[2.73,.26,ink],[2.92,.22,steel],[3,.16,ink]])
    rod(c,[0,y,0],[0,y+.046,0],r)
  for(let i=0;i<3;i++){
    const [x,z]=polar(tau*i/3,.215)
    rod(steel,[x,2.4,z],[x,2.91,z],.02)
  }
  rod(steel,[0,1.97,-6.48],[.32,1.97,-6.48],.073)
  oval(ink,[0,.5,1.76],.18,.11,.18)
}

function wheel(b,x,z,r,y,shoes=false){
  const {rod,oval}=b
  rod(steel,[x,y,z],[x,r,z],r*.2)
  rod(black,[x-r*.37,r,z],[x+r*.37,r,z],r,r,b.detail?24:12)
  rod(steel,[x-r*.39,r,z],[x+r*.39,r,z],r*.47)
  if(shoes){
    oval(white,[x,r+.09,z-.065],r*.6,r*.81,r*1.68)
    oval(navy,[x,r+.11,z-.09],r*.61,r*.21,r*1.68)
  }
}
function plane(b){
  const {box,line,rod,loft,foil,oval,detail}=b
  const rows=[[-5.92,1.32,.02,.04],[-5.36,1.32,.11,.14],[-3.5,1.29,.24,.31],
    [-1.79,1.29,.43,.49],[-1.27,1.36,.515,.62],[-.42,1.39,.59,.71],
    [-.31,1.39,.61,.72],[.72,1.38,.61,.72],[.82,1.38,.6,.71],
    [1.37,1.18,.55,.49],[1.65,1.18,.53,.47],[2.26,1.21,.48,.41],[2.51,1.23,.4,.32],[2.54,1.23,0,0]]
  const at=loft(rows,(i,j,n)=>{
    const a=(j+.5)*360/n
    if(i===8&&a<72||(i===4||i===6)&&a>=45&&a<90)return 'glass'
    if(i>=9&&a<81)return navy
    if(a>=90&&a<108)return navy
    if(a>=108&&a<117)return gold
    return white
  },40,.74)
  cabin(b,false)
  for(const s of sides){
    const side=i=>a=>at(i,s*a*PI/180,.012)
    if(detail){
      for(const i of [4,6,8])line(ink,[36,54,72,90,108,126,144].map(side(i)),.008)
      for(const [i,j] of [[4,5],[6,7]]){
        line(ink,[side(i)(45),side(j)(45),side(j)(63),side(j)(90),side(i)(90),side(i)(63),side(i)(45)],.017)
      }
      box(steel,[.613*s,1.26,-.14],.04,.027,.14)
      for(let j=0;j<6;j++)box(ink,[s*(.526-j*.006),1.12,1.67+j*.074],.019,.18,.029,-.31)
    }
    foil([[0,2.065,1.05,1.66,.22],[s*2.13,2.14,1.05,1.65,.21],[s*5.36,2.27,.8,1.14,.14],
      [s*5.49,2.27,.76,1.05,.13],[s*5.54,2.28,.68,.91,0]],i=>i===2?navy:i===3?red:white)
    rod(white,[s*.47,.78,.62],[s*3.49,2.17,.39],.051,.047)
    if(detail){
      line(steel,[[s*.7,2.163,-.16],[s*2.13,2.22,-.16],[s*5.35,2.324,-.035]],.008)
      rod(steel,[s*3.44,2.263,.96],[s*3.44,2.263,-.45],.007)
      rod(ink,[s*3.66,2.16,.41],[s*3.66,2.08,1.26],.011)
    }
    oval(s===1?red:0x1fa365,[s*5.519,2.29,.54],.045,.048,.1)
    foil([[0,1.39,-4.16,1.52,.14],[s*1.79,1.43,-4.69,.91,.09],[s*1.86,1.43,-4.75,.81,0]],white)
    rod(steel,[s*.34,.79,-.38],[s*1.09,.24,-.59],.081,.052)
    wheel(b,s*1.09,-.59,.23,.34,true)
    oval(black,[s*.224,1.301,2.51],.128,.079,.073)
    if(detail){
      for(const j of [1,2,3,4,5,6,7,8,9])oval(steel,[s*.607,1.236,-.31+.1*j],.012,.009,.009,5)
      for(const i of [10,11])line(steel,[0,18,36,54,72,90,108,126,144].map(side(i)),.005)
      for(const j of [1,2,3,4,5]){
        const w=s*(.8+j*.7),t=clamp((Math.abs(w)-2.13)/3.23)
        rod(steel,[w,2.1+.037*Math.abs(w),1.05-t*.25],[w,2.1+.037*Math.abs(w),-.601+t*.256],.004)
      }
      rod(steel,[s*.369,.858,1.68],[s*.407,.695,1.61],.035)
    }
  }
  foil([[1.31,0,-3.62,2.21,.19],[1.66,0,-4.31,1.54,.15],[2.51,0,-4.98,.98,.09],
    [2.62,0,-5.07,.89,.08],[2.75,0,-5.18,.77,.07],[2.8,0,-5.24,.67,0]],i=>[white,navy,gold,white,red][i],true)
  rod(steel,[0,2.12,-.14],[0,2.44,-.27],.015)
  wheel(b,0,1.92,.19,.86,true)
  rod(steel,[0,1.25,2.51],[0,1.25,2.7],.134)
  rod(white,[0,1.25,2.7],[0,1.25,2.98],.172,.019,14)
}

function transport(b,turbo,gear){
  const {loft,foil,rod,box,oval}=b
  const color=turbo?0x087e78:0x254c84,trim=turbo?gold:red
  const h=turbo?2.88:3.76,r=turbo?1.39:1.98,l=turbo?13.55:18.77
  const hull=loft([[-l,h+1.23,.06,.06],[-.87*l,h+.84,.39*r,.44*r],[-.67*l,h+.21,.89*r,.88*r],
    [-.57*l,h,r,r],[.65*l,h,r,r],[.75*l,h-.03,.974*r,.96*r],[.832*l,h-.18,.86*r,.83*r],
    [.884*l,h-.23,.71*r,.78*r],[.935*l,h-.28,.564*r,.54*r],[.984*l,h-.45,.3*r,.31*r],[l,h-.5,0,0]],(i,j)=>{
    if(i<2)return i?trim:color
    return j===7?color:j>7?0xabb3ba:white
  },24)
  // Wrap the windscreen over the top of the radome, with narrow posts
  // separating the side windows. Sample the same sections as the shell.
  for(const s of sides){
    for(const [a,z,c,d] of [[6.15,6.99,66,81],[7.05,7.7,63,79],[7.76,8.33,56,75]]){
      b.grid(4,4,(i,j)=>{
        const t=a+(z-a)*i/4,angle=s*(c+(d-c)*j/4)*PI/180
        const k=Math.floor(t),p=hull(k,angle,.024),q=hull(k+1,angle,.024)
        return p.map((x,m)=>x+(q[m]-x)*(t-k))
      },ink)
    }
    b.grid(5,7,(i,j)=>{
      const angle=s*(2+53*j/7)*PI/180,t=(.85-.11*j/7)+i*(.75-.16*j/7)/5
      const k=7+Math.floor(t),p=hull(k,angle,.026),q=hull(k+1,angle,.026)
      return p.map((x,m)=>x+(q[m]-x)*(t%1))
    },ink)
  }
  const height=turbo?7.55:11.75
  foil([[h+.55,0,-l*.53,l*.42,.98],[h+2,0,-l*.65,l*.32,.8],
    [height-.68,0,-l*.905,l*.13,.31],[height,0,-l*.92,l*.12,.16],[height+.04,0,-l*.93,l*.1,0]],
    i=>i===2?trim:color,true)
  for(const s of sides){
    const y=turbo?h+1.22:h-1.25,span=turbo?13.52:17.25
    foil([[0,y,3.45,7.12,1.02],[s*4.4,y+.14,turbo?3.21:1.71,5.15,.71],
      [s*(span-.38),y+.94,turbo?1.9:-5.06,1.53,.17],[s*span,y+1.04,turbo?1.84:-5.24,1.25,.02]],0xc3ccd1)
    if(!turbo)foil([[y+.97,s*span,-5.18,1.31,.11],[y+3.15,s*(span+.75),-6.35,.56,.04]],color,true)
    const ty=turbo?height-.18:h+1.08
    foil([[0,ty,-l*.71,4.8,.51],[s*(turbo?5:6.2),ty+.76,-l*.88,1.63,.14],
      [s*(turbo?5.1:6.3),ty+.79,-l*.89,1.46,0]],white)
    const x=s*(turbo?4.58:5.78),cy=turbo?3.49:1.88,rad=turbo?.68:1.21
    loft([[-2,cy,0,0],[-1.7,cy,rad*.54,rad*.54],[.1,cy,rad*.88,rad*.91],[2.85,cy,rad,rad],
      [3.85,cy,rad*.94,rad*.95],[4.02,cy,rad*.83,rad*.83],[3.8,cy,rad*.72,rad*.72],[3.72,cy,0,0]],
      i=>i<2?steel:i<4?color:i===4?steel:black,16,1,x)
    rod(steel,[x,cy,3.76],[x,cy,turbo?4.69:3.99],turbo?.3:.22,.05)
    if(!turbo){
      box(steel,[x,2.7,1.86],.32,1.27,3.4)
      for(let j=0;j<16;j++){
        const a=j*PI/8
        box(0x404956,[x+.49*cos(a),cy+.49*sin(a),3.796],.63,.053,.022,.36,0,a+.13)
      }
    }
    for(let j=-.56*l;j<.635*l;j+=turbo?.8:.79){
      if(Math.abs(j)<.7)continue
      box(ink,[s*(r-.014),h+.24,j],.096,.37,.239)
    }
    for(const z of [-.55*l,.628*l]){
      box(steel,[s*(r-.014),h,z],.08,1.85,.95)
      box(white,[s*r,h,z],.064,1.73,.83)
      box(ink,[s*(r+.03),h+.23,z],.044,.33,.27)
    }
    oval(s===1?red:0x21966c,[s*span,y+1,turbo?1.7:-5.36],.13,.13,.21,6)
    if(gear){
      wheel(b,s*(turbo?1.48:3.49),-1.18,turbo?.43:.57,turbo?2.1:2.78)
      if(!turbo)wheel(b,s*4,-1.18,.57,1.07)
    }
  }
  if(gear)wheel(b,0,.74*l,.39,h)
}

function texture(draw,size=256){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  draw(ctx,size)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}
function softMap(){
  return texture((c,n)=>{
    const g=c.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2)
    g.addColorStop(0,'white');g.addColorStop(.53,'#ffffff84');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,n,n)
  },64)
}
// Side lettering follows the changing cross section of the tail. The small
// atlas is generated locally, including stencil chips and a twin-peak crest.
function markings(parent,kind,lit){
  const heli=kind==='heli',plane=kind==='plane',turbo=kind==='turbo'
  const map=texture((c,n)=>{
    c.scale(n/512,n/512)
    c.fillStyle=plane||heli?'#122839':turbo?'#127a74':'#22417a'
    c.textAlign='center';c.textBaseline='middle'
    c.font='italic 900 98px sans-serif'
    c.fillText(heli?'9N-XR7':plane?'9N-GL8':turbo?'KORA 72':'AEROVALE',256,65,490)
    c.fillStyle='#fff6dc'
    c.beginPath();c.moveTo(10,460);c.lineTo(195,185);c.lineTo(283,318)
    c.lineTo(349,244);c.lineTo(491,460);c.lineTo(336,349);c.lineTo(273,440)
    c.lineTo(201,310);c.closePath();c.fill()
    c.fillStyle='#ffb62a';c.beginPath();c.arc(293,220,33,0,tau);c.fill()
    for(let i=1;i<=320;i++)c.clearRect(i*821%511,i*i*39%512,1+i%5,1)
  },512)
  const mat=receiveCityShadows(new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,roughness:.58}),lit)
  mat.forceSinglePass=true // decals are single sheets with no internal layers
  function decal(side,z,y,w,h,depth,slope=0,logo=false){
    const points=[],uv=[],indices=[]
    for(let j=0;j<=4;j++)for(let i=0;i<=8;i++){
      const u=i/8,v=j/4,d=(.5-u)*w*side
      points.push(side*depth(d,v),y+(v-.5)*h+d*slope,z+d)
      uv.push(u,logo?v*.72:.74+v*.26)
      const k=j*9+i
      if(i&&j)indices.push(k-10,k-9,k,k-10,k,k-1)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(indices);geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;parent.add(mesh)
  }
  for(const s of sides){
    if(heli){
      decal(s,-3.46,1.56,1.16,.159,(d,v)=>.255+.049*d-.04*(v-.5)**2,-.126)
      decal(s,-1.24,1.5,.56,.45,(d,v)=>.748+.32*d-.17*(v-.5)**2,0,true)
    }else if(plane){
      decal(s,-2.62,1.461,1.38,.237,(d,v)=>.346+.111*d-.113*(v-.5)-.066*(v-.5)**2,.015)
      decal(s,-5.16,2.132,.665,.51,()=>.087,0,true)
    }else{
      decal(s,turbo?5:7,turbo?3.58:4.68,turbo?3.45:6,.64,(d,v)=>turbo?1.243-.37*(v-.5):1.807-.34*(v-.5))
      decal(s,turbo?-12.04:-16.39,turbo?6.47:9.2,turbo?1.65:2.81,turbo?1.42:2.59,()=>turbo?.35:.42,0,true)
    }
  }
}
function bladeMap(count){
  return texture((c,n)=>{
    c.translate(n/2,n/2)
    for(let i=0;i<count;i++){
      for(let j=0;j<28;j++){
        c.beginPath();c.moveTo(0,0)
        const a=i*tau/count-j*.026
        c.arc(0,0,n/2,a-.027,a)
        c.fillStyle='rgba(36,41,45,'+(.36-j*.011)+')';c.fill()
      }
      c.rotate(.01)
    }
    c.beginPath();c.arc(0,0,n*.482,0,tau)
    c.strokeStyle='rgba(255,183,62,.25)';c.lineWidth=n*.025;c.stroke()
  })
}

function rotor(parent,mats,detail,axis,center,r,count){
  const pivot=group(parent,...center),spokes=group(pivot)
  const b=workshop(spokes,mats,detail)
  if(axis==='y')pivot.rotation.x=-PI/2
  if(axis==='x')pivot.rotation.y=PI/2
  const main=axis==='y'
  for(let i=0;i<count;i++){
    const a=tau*i/count,at=t=>[...polar(a,r*t),0]
    b.rod(steel,at(0),at(.15),main?.052:.035)
    b.box(ink,at(.534),r*.84,main?.248:.126,main?.038:.03,0,0,a)
    b.box(gold,at(.973),r*.054,main?.248:.126,main?.038:.03,0,0,a)
    if(main)b.box(white,at(.906),.1,.254,.045,0,0,a)
  }
  b.finish()
  const blur=new T.Mesh(new T.PlaneGeometry(2*r,2*r),new T.MeshBasicMaterial({
    map:bladeMap(count),transparent:true,depthWrite:false,side:T.DoubleSide}))
  blur.material.forceSinglePass=true
  blur.material.onBeforeCompile=projectTerrain;blur.frustumCulled=false
  pivot.add(blur);blur.visible=false
  return (dt,speed)=>{
    spokes.rotation.z+=dt*speed*(main?41:axis==='x'?210:246)
    blur.rotation.z=spokes.rotation.z
    spokes.visible=speed<.48
    blur.visible=!spokes.visible
  }
}

// The city has no environment map. Reflect an analytic blue sky fading
// toward a bright horizon in the clearcoat and the tinted cabin glazing.
function finish(uniforms,glass){
  const m=receiveCityShadows(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
    roughness:glass?.16:.38,metalness:glass?.24:.16,transparent:glass,opacity:glass?.67:1,depthWrite:!glass}),uniforms)
  const compile=m.onBeforeCompile
  m.onBeforeCompile=shader=>{
    compile(shader)
    shader.fragmentShader=shader.fragmentShader.replace('vec3 wn=',`
      vec3 reflected=transformNormalByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      vec3 sky=mix(vec3(.83,.86,.87),vec3(.18,.43,.71),smoothstep(0.,.85,reflected.y));
      outgoingLight+=sky*smoothstep(-.1,.12,reflected.y)*(.21+.79*sunPower)*
        ${glass?'(.107+.52*fresnel)':'(.032+.11*fresnel)'};
      vec3 wn=`)
  }
  m.customProgramCacheKey=()=>glass?'air-window':'air-enamel'
  return m
}

function createAircraft(scene,uniforms,assets,small){
  const lit={...uniforms,cityFog:uniforms.cityFog??uniforms.fogColor}
  const mats={paint:finish(lit,false),glass:[T.BackSide,T.FrontSide].map(side=>Object.assign(finish(lit,true),{side}))}
  const distant={...lit,sight:{value:small?1800:2900}}
  const flightMats={paint:finish(distant,false)}
  const soft=softMap(),parked=[],cache=new Map()
  const patch=(parent,w,d,color,opacity)=>{
    const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:soft,color,transparent:true,opacity,depthWrite:false}))
    m.material.onBeforeCompile=projectTerrain;m.frustumCulled=false
    m.rotation.x=-PI/2;parent.add(m)
    return m
  }
  function model(kind,detail=false,gear=true){
    const root=new T.Group(),spinners=[],heli=kind==='heli',planeKind=kind==='plane'
    const b=workshop(root,heli||planeKind?mats:flightMats,detail)
    if(heli){
      helicopter(b)
      spinners.push(rotor(root,mats,detail,'y',[0,2.96,0],5.35,3),rotor(root,mats,detail,'x',[.31,1.97,-6.48],.92,2))
    }else if(planeKind){
      plane(b);spinners.push(rotor(root,mats,detail,'z',[0,1.25,2.67],.99,2))
    }else{
      transport(b,kind==='turbo',gear)
      if(kind==='turbo')for(const s of sides)spinners.push(rotor(root,flightMats,false,'z',[s*4.58,3.49,4.19],1.96,6))
    }
    b.finish()
    markings(root,kind,heli||planeKind?lit:distant)
    root.name=kind
    return {root,spin(dt,speed){for(const turn of spinners)turn(dt,speed)}}
  }
  const position=(m,x,z,y,turn,pitch=0,roll=0)=>{
    m.position.set(x,y,z)
    m.rotation.set(-pitch,PI-turn,roll,'YXZ')
  }
  function park(kind,x,z,y,turn){
    if(!cache.has(kind)){
      const m=model(kind).root
      patch(m,4.7,7.4,0x100d0d,.58).position.y=.025
      cache.set(kind,m)
    }
    const root=cache.get(kind).clone()
    position(root,x,z,y,turn)
    // The parked aircraft never move. Include the shader's terrain
    // displacement in one shared bound for the paint, rotor, decals and glass.
    const bounds=new T.Box3(),v=new T.Vector3()
    root.updateMatrixWorld(true)
    root.traverse(o=>{
      if(!o.isMesh)return
      const a=o.geometry.attributes.position
      for(let i=0;i<a.count;i++){
        v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
        v.y+=rise(v.x,v.z);bounds.expandByPoint(v)
      }
    })
    bounds.expandByScalar(.1)
    scene.add(root)
    const item={kind,x,z,y,turn,root,bounds}
    parked.push(item)
    return item
  }
  function take(item){
    const i=parked.indexOf(item)
    if(i>=0){scene.remove(item.root);parked.splice(i,1)}
    return item
  }
  function place(list){
    while(parked.length)take(parked.at(-1))
    for(const {kind,x,z,y,turn} of list)park(kind,x,z,y,turn)
  }
  async function placeAsync(list,pace){
    while(parked.length)take(parked.at(-1))
    for(const {kind,x,z,y,turn} of list){park(kind,x,z,y,turn);await pace()}
  }
  // `y` keeps to aircraft at that height, `hits` collects their bodies.
  function near(x,z,hits,y){
    let closest=null,range=4
    for(const item of parked){
      if(Math.abs(x-item.x)>7||Math.abs(z-item.z)>7)continue
      if(hits){
        const heli=item.kind==='heli',u=sin(item.turn),v=-cos(item.turn)
        const t=Math.max(heli?-1.33:-2.2,Math.min(1.96,(x-item.x)*u+(z-item.z)*v))
        hits.push([item.x+t*u,item.z+t*v,heli?.92:.59])
      }
      const d=Math.hypot(x-item.x,z-item.z)
      if(d<=range&&(y==null||Math.abs(item.y-y)<.65)){closest=item;range=d}
    }
    return closest
  }

  const active=group(scene),shadow=patch(scene,5,8,0x100d0d,.58),pool=patch(scene,6,12,0xffebbd,.8)
  scene.matrixAutoUpdate=scene.matrixWorldAutoUpdate=false
  const light=new T.Sprite(new T.SpriteMaterial({map:soft,color:0xfff2c8,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  light.material.onBeforeCompile=projectTerrain;light.frustumCulled=false
  active.add(light)
  const dust=group(scene),puffs=[]
  for(let i=0;i<(small?9:19);i++){
    const p=new T.Sprite(new T.SpriteMaterial({map:soft,color:0xccb695,transparent:true,depthWrite:false}))
    p.material.onBeforeCompile=projectTerrain;p.frustumCulled=false
    puffs.push(p);dust.add(p)
  }
  let current,age=0
  function fly(state,dt){
    active.visible=shadow.visible=!!state
    dust.visible=pool.visible=false
    if(!state)return
    const {kind,pos:[x,z],y,heading,pitch,roll,rotor:speed,agl=0}=state
    if(current?.root.name!==kind){
      if(current)active.remove(current.root)
      const key=kind+'-pilot'
      if(!cache.has(key))cache.set(key,model(kind,true))
      current=cache.get(key);active.add(current.root)
    }
    const heli=kind==='heli',night=uniforms.night?.value??clamp((.35-uniforms.sunPower.value)*4)
    // Wash out residual bank on contact so wheels and skids sit on the pad.
    const tilt=clamp(agl/1.3)
    position(active,x,z,y,heading,pitch*tilt,roll*tilt)
    current.spin(dt,speed)
    const floor=y-agl+.035
    position(shadow,x,z,floor,heading)
    shadow.rotateX(-PI/2)
    shadow.material.opacity=.61*clamp(1-agl/21)
    shadow.visible=!state.ditched&&agl<21
    light.visible=!state.ditched&&night>.1
    light.position.set(heli?0:1.12,heli?.47:2.09,heli?1.95:1.1)
    light.material.opacity=night
    if(agl<32&&light.visible){
      pool.visible=true
      const d=5+agl*.6
      position(pool,x+sin(heading)*d,z-cos(heading)*d,floor+.006,heading)
      pool.rotateX(-PI/2);pool.material.opacity=night*.82*(1-agl/32)
    }
    age+=dt
    if(state.ditched||heli&&speed>.5&&agl<7){
      dust.visible=true;dust.position.set(x,state.ditched?0:floor,z)
      puffs.forEach((p,i)=>{
        const t=(age*.92+i*.618)%1,r=1+6*t,a=i*2.4+age*.35
        p.position.set(r*cos(a),.17+t*.8,r*sin(a))
        p.scale.set(2+4*t,1+1.9*t,1)
        p.material.color.setHex(state.ditched?0xc9ebf5:0xccb695)
        p.material.opacity=state.ditched?.9*sin(PI*t)*(1-state.ditched/1.6):.24*sin(PI*t)*(1-agl/7)*speed
      })
    }
    active.updateMatrixWorld()
    if(shadow.visible)shadow.updateMatrixWorld()
    if(pool.visible)pool.updateMatrixWorld()
    if(dust.visible)dust.updateMatrixWorld()
  }
  fly(null,0)

  // Real runway 02/20 centreline, including both OSM extensions.
  const heading=/*city*/globalThis.POKHARA?Math.atan2(2096,-998):/*end*/Math.atan2(1245.8,3073.84),sx=sin(heading),sz=-cos(heading)
  const services=new Map()
  const trail=group(scene)
  for(const s of sides){
    const vapour=patch(trail,8,960,0xf1f6ff,.53)
    vapour.position.set(s*6,0,-487)
    vapour.material.side=T.DoubleSide;vapour.material.forceSinglePass=true
  }
  const runwayShadow=patch(scene,24,38,0x151923,.45)
  runwayShadow.visible=trail.visible=false
  const sources=[]
  let clock=0
  const frustum=new T.Frustum(),projection=new T.Matrix4()
  function traffic(dt,focus,time,camera,panorama=0){
    distant.sight.value=Math.max(small?1800:2900,6900*panorama)
    if(camera){
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      for(const item of parked)item.root.visible=frustum.intersectsBox(item.bounds)
    }
    sources.length=0
    clock=Number.isFinite(time)?time:clock+dt
    const t=(clock+60)%240,turbo=Math.floor((clock+60)/240)%2
    runwayShadow.visible=false
    for(const {root} of services.values())root.visible=false
    function show(key,type,gear){
      if(!services.has(key)){
        const m=model(type,false,gear)
        services.set(key,m);scene.add(m.root)
      }
      const m=services.get(key)
      m.root.visible=true;m.spin(dt,1)
      return m.root
    }
    const fx=focus?.x??focus?.[0]??0,fz=focus?.z??focus?.[1]??0
    function runway(t,kind){
      const arrival=t<159,rate=kind==='jet'?68:65
      // Roll out to the northern turning pad, then take off to the south.
      const rollTime=2*/*city*/(globalThis.POKHARA?1900:/*end*/2860/*city*/)/*end*//rate,elapsed=t-61,run=clamp(elapsed/rollTime)
      const launch=Math.max(0,t-159),rotate=37,air=Math.max(0,launch-rotate)
      const d=arrival?360+Math.min(elapsed,0)*rate+/*city*/(globalThis.POKHARA?1900:/*end*/2860/*city*/)/*end*/*run*(2-run):
        /*city*/(globalThis.POKHARA?2260:/*end*/3220/*city*/)/*end*/-rate*(Math.min(launch,rotate)**2/(2*rotate)+air)
      const alt=arrival?Math.max(0,-elapsed)*rate*.055:air*rate*.106
      const turn=clamp((t-61-rollTime)/9),turnaround=turn*turn*(3-2*turn)*PI
      const bend=Math.max(0,air-23),offset=.43*bend*bend
      const x=/*city*/(globalThis.POKHARA?3425:/*end*/4273.51/*city*/)/*end*/+d*sx+sz*offset,z=/*city*/(globalThis.POKHARA?2323:/*end*/2706.85/*city*/)/*end*/+d*sz-sx*offset
      if(Math.hypot(x-fx,z-fz)>Math.max(small?1850:3000,6500*panorama))return
      const gear=arrival?alt<190:alt<65
      const m=show(gear?kind:kind+'-clean',kind,gear)
      const pitch=arrival?.063*clamp(1-elapsed/3):.135*clamp((launch-32)/6)
      const floor=(assets?.ground?.(x,z)??0)+.115
      const bearing=heading+turnaround+Math.atan(.86*bend/rate)
      position(m,x,z,floor+alt+1.18*sin(pitch),bearing,pitch,.23*clamp(bend/9))
      m.updateMatrixWorld()
      sources.push({kind:kind==='turbo'?'plane':'jet',x,z,y:floor+alt,agl:alt,dx:sin(bearing),dz:-cos(bearing),
        speed:arrival?rate*(1-run):Math.hypot(rate*clamp(launch/rotate),.86*bend)})
      if(alt<30){
        runwayShadow.visible=true
        runwayShadow.material.opacity=.52*(1-alt/30)
        position(runwayShadow,x,z,floor+.01,heading+turnaround)
        runwayShadow.rotateX(-PI/2)
        runwayShadow.updateMatrixWorld()
      }
    }
    runway(t,turbo?'turbo':'jet')
    // Keep the previous departure visible as the next service approaches.
    if(t<55)runway(t+240,turbo?'jet':'turbo')
    const pass=clock%188-29
    trail.visible=Math.abs(pass)<22
    if(trail.visible){
      const jet=show('high','jet',false),ax=pass*171,az=-430+pass*43
      const bearing=Math.atan2(171,-43)
      position(jet,ax,az,530,bearing);jet.updateMatrixWorld()
      position(trail,ax,az,530,bearing);trail.updateMatrixWorld()
      sources.push({kind:'jet',x:ax,z:az,y:530,agl:530,speed:Math.hypot(171,43),dx:sin(bearing),dz:-cos(bearing)})
    }
    return sources
  }
  async function warmTraffic(pace){
    for(const [key,type,gear] of [['jet','jet',true],['jet-clean','jet',false],['turbo','turbo',true],['turbo-clean','turbo',false],['high','jet',false]]){
      if(!services.has(key)){
        const m=model(type,false,gear)
        m.root.visible=false
        services.set(key,m);scene.add(m.root)
        await pace()
      }
    }
    // The player's own two, with cabin and pilot: built here, or the first flight waits for them.
    for(const kind of ['heli','plane']){
      const key=kind+'-pilot'
      if(!cache.has(key)){cache.set(key,model(kind,true));await pace()}
      active.add(cache.get(key).root)
    }
  }
  function warmed(){for(const kind of ['heli','plane'])active.remove(cache.get(kind+'-pilot').root)}
  return {place,placeAsync,warmTraffic,warmed,parked,near,take,park,fly,traffic,model}
}
return createAircraft
}
