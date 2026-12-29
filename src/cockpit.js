import {Q} from './quality.js'
import {driverPlaces,EYE,isAmbulance} from './cabins.js'
// Cockpits use eye-local coordinates (right, up, forward is -Z). The parked
// tricycle uses the same +Z and axle names as the other bikes in rider.js.
// Bake once, not on the first key press. A rigid moving assembly is one draw.
const {PI,sin,cos,abs,min,max}=Math, sides=[-1,1]
const rubber=0x17191d,coal=0x26282d,ink=0x0e1013,alloy=0xa7b0b3,bright=0xe7e9e4,gold=0xffb42e,
  red=0xb81826,blue=0x0d4860,mint=0x367b79,camel=0x985230
// Passenger carriage, about 1.06 m across the hubs. The bicycle frame,
// crank, handlebar and tyre profiles keep their original dimensions.
const trackScale=.8
export function bakeCockpit(T){
  const info=[],chunks=[],v=p=>new T.Vector3(...p)
  let pos=[],norm=[],rgb=[],index=[],finish=[]
  let carriage=false
  function add(g,c,f=0){
    if(carriage)g.scale(trackScale,1,1)
    const offset=finish.length,{position:p,normal:n}=g.attributes,col=new T.Color(c)
    for(let i=0;i<p.count;i++){
      for(let j=0;j<3;j++){
        pos.push(Math.round(p.getComponent(i,j)*10000))
        norm.push(Math.round(n.getComponent(i,j)*127))
        rgb.push(Math.round((j===0?col.r:j===1?col.g:col.b)*255))
      }
      finish.push(f)
    }
    for(let i=0;i<(g.index?.count??p.count);i++)index.push(offset+(g.index?g.index.array[i]:i))
  }
  function save(name){
    if(finish.length>65535)throw Error('Cabin mesh too large '+name)
    info.push([name,index.length,finish.length])
    // Separate streams gzip well; keep the next index aligned to two bytes.
    for(const a of [new Uint16Array(index),new Int16Array(pos),new Int8Array(norm),new Uint8Array(rgb),new Uint8Array(finish)])
      chunks.push(Buffer.from(a.buffer))
    if(finish.length%2)chunks.push(Buffer.alloc(1))
    pos=[];norm=[];rgb=[];index=[];finish=[]
  }
  const place=(g,c,p,f,rx=0,ry=0,rz=0)=>add(g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(...p),c,f)
  const oval=(c,p,w,h,d,f,rx,ry,rz,n=16)=>place(new T.SphereGeometry(1,n,max(5,n>>1)).scale(w,h,d),c,p,f,rx,ry,rz)
  const box=(c,p,w,h,d,f,rx,ry,rz)=>place(new T.BoxGeometry(w,h,d),c,p,f,rx,ry,rz)
  const ring=(c,p,r,t,f,rx,ry,rz,n=36)=>place(new T.TorusGeometry(r,t,8,n),c,p,f,rx,ry,rz)
  function rod(c,a,b,r,f=0,end=r,n=12){
    const d=v(b).sub(v(a)),mid=v(a).lerp(v(b),.5)
    add(new T.CylinderGeometry(end,r,d.length(),n).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate(...mid.toArray()),c,f)
  }
  function tube(c,pts,r,f=0,n=12,sections=7){
    add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v)),n,r,sections),c,f)
  }
  // A tailored glove. Back panels, stitched cuff, curved fingers and a thumb
  // passing under the grip. Rotate both hands with the assembly they hold.
  function glove(s,x,y,z,car=false){
    const at=(a,b,d)=>[x+s*a,y+b,z+d],leather=car?0x4d3530:camel
    const ball=(c,a,b,d,w,h,l,rx=0,ry=0,f=4)=>oval(c,at(a,b,d),w,h,l,f,rx,ry*s,0,14)
    const line=(c,pts,r)=>tube(c,pts.map(q=>at(...q)),r,4,9,5)
    // Forearm expands into a textile sleeve, with folded ribs on the cuff.
    const elbow=at(car?.086:.107,-.155,.333)
    rod(0x222b34,at(.019,-.01,.093),elbow,.052,4,.088,20)
    for(let i=0;i<4;i++)rod(i===2?0x43484b:coal,at(.02+i*.003,-.009-i*.005,.09+i*.012),at(.023+i*.003,-.014-i*.005,.103+i*.012),.055+.002*i,4,.057+.002*i,20)
    ball(leather,.011,.007,.055,.056,.046,.081,.19,.17)
    ball(0x412921,.014,.004,.082,.057,.046,.035,.22,.18)
    ball(leather,.002,.018,.012,.062,.039,.065,.12,.12)
    ball(0x663521,-.048,-.011,.02,.021,.022,.053,.65,.44)
    ball(leather,-.05,-.026,-.01,.017,.019,.026,.7,.27)
    for(let i=0;i<4;i++){
      const a=(i-1.5)*.026,h=.034-.003*i,d=-.027+.003*i
      ball(0x42281d,a,h-.012,d,.0155,.024,.038,-.22)
      ball(leather,a,h-.009,d,.0145,.021,.037,-.22)
      ball(leather,a,-.004,d-.021,.013,.032,.015,.17)
      ball(0x322626,a,h+.009,d+.008,.012,.007,.014,-.24)
      line(0x523020,[[a-.009,h+.006,d-.012],[a,h+.01,d-.012],[a+.009,h+.005,d-.012]],.0012)
    }
    ball(coal,.004,.048,.018,.052,.013,.03,.06,.12,2)
    for(let i=-1;i<=1;i++)ball(0x4b4945,i*.023,.058,.018,.009,.003,.017,.15,.13)
    line(0xc88752,[[-.042,.039,.052],[-.012,.05,.058],[.027,.046,.061],[.054,.025,.05]],.0015)
    line(0x211819,[[-.036,.04,.085],[-.01,.049,.091],[.035,.045,.097],[.066,.019,.09]],.004)
    for(let i=0;i<8;i++)ball(0xd6aa72,-.026+i*.009,.05-abs(i-3)*.0017,.086+i*.001,.0026,.001,.001)
  }
  function handlebar(kind){
    const cycle=kind==='cycle',scooter=kind==='scooter',body=scooter?mint:cycle?blue:red
    const x=cycle?.305:.342,y=cycle?-.45:scooter?-.432:-.46,z=cycle?-.51:-.535
    if(!cycle){
      // Lacquered tank and filler cap, or the step-through shield.
      if(!scooter){
        oval(red,[0,-.678,-.29],.235,.187,.344,5,-.27,0,0,32)
        oval(0x47242a,[0,-.517,-.327],.111,.024,.167,2,-.23)
        rod(alloy,[0,-.51,-.305],[0,-.483,-.305],.066,1,.068,32)
        ring(coal,[0,-.481,-.305],.052,.005,0,PI/2)
        for(let i=0;i<6;i++)rod(ink,[.059*sin(i*PI/3),-.49,-.305+.059*cos(i*PI/3)],[.059*sin(i*PI/3),-.48,-.305+.059*cos(i*PI/3)],.004)
      }else{
        oval(body,[0,-.755,-.651],.304,.349,.149,5,.21,0,0,28)
        oval(coal,[0,-.759,-.543],.246,.292,.102,2,.21)
      }
      save(kind+'-fixed')
    }
    // Tyre, painted front mudguard, inner fork and speedo housing.
    ring(rubber,[0,-1.19,-.757],.309,cycle?.022:.062,0,0,PI/2)
    oval(body,[0,-.838,-.763],cycle?.034:.085,.064,.248,5,.07)
    rod(alloy,[0,-.794,-.729],[0,y-.025,-.572],.032,1)
    if(scooter){
      oval(body,[0,y-.019,-.64],.3,.124,.139,5,-.36,0,0,36)
      oval(0x1e282d,[0,y+.005,-.588],.225,.091,.078,2,-.4)
    }
    if(!cycle){
      oval(ink,[0,y+.029,-.642],.185,.088,.097,2,-.51,0,0,32)
      oval(scooter?bright:coal,[0,y+.039,-.632],.177,.087,.096,1,-.51,0,0,32)
      oval(ink,[0,y+.045,-.62],.169,.086,.096,2,-.51,0,0,32)
    }else{
      box(ink,[0,y+.013,-.573],.102,.071,.034,2,-.64)
      rod(alloy,[0,y-.08,-.565],[0,y,-.565],.025,1)
      oval(gold,[-.172,y+.035,-.57],.042,.03,.04,1)
      rod(coal,[-.172,y+.033,-.57],[-.172,y+.066,-.57],.008)
    }
    for(const s of sides){
      const at=(a,b,d)=>[s*a,y+b,z+d]
      tube(cycle?alloy:0x9a9b9d,[at(0,-.035,-.032),at(.105,-.035,-.04),at(.178,.005,-.031),at(x,0,0)],.014,1,16,12)
      rod(rubber,at(x-.083,0,-.01),at(x+.083,0,.011),.022,0,.022,22)
      rod(ink,at(x+.08,0,.011),at(x+.101,0,.014),.024,2,.021,22)
      rod(alloy,at(x+.099,0,.014),at(x+.105,0,.015),.016,1)
      for(let i=0;i<3;i++)rod(coal,at(x+.055+.008*i,0,.008),at(x+.059+.008*i,0,.008),.023)
      const a=x-.105
      oval(coal,at(a,0,-.019),.039,.037,.042,2)
      rod(ink,at(a-.03,0,-.022),at(a-.041,0,-.023),.033)
      box(s>0?red:0x56575c,at(a,.027,.001),.03,.016,.021,2,-.61)
      if(!cycle){
        box(rubber,at(a-.03,.02,-.061),.069,.057,.054,2)
        box(0x515459,at(a-.03,.051,-.061),.071,.008,.055,1)
        for(const u of sides)rod(bright,at(a-.03+u*.023,.053,-.061),at(a-.03+u*.023,.057,-.061),.004,1)
        // A slightly convex mirror reflects the same panorama as the fleet.
        tube(coal,[at(a,.026,-.05),at(a+.022,.123,-.077),at(.387,.19,-.08),at(.473,.231,-.086)],.009,1)
        const w=scooter?.076:.104,h=scooter?.073:.061
        oval(ink,at(.479,.24,-.086),w,h,.031,2,-.127,-s*.39,.16*s,28)
        oval(alloy,at(.473,.246,-.067),w*.926,h*.9,.014,3,-.127,-s*.39,.16*s,28)
      }
      tube(alloy,[at(a-.023,0,-.026),at(a+.014,-.006,-.079),at(x,-.011,-.085),at(x+.074,-.019,-.067)],.008,1)
      oval(alloy,at(x+.074,-.019,-.067),.013,.012,.013,1)
      for(let i=0;i<2;i++)tube(ink,[at(a-.029,-.012,-.038),at(a-.086,.054+i*.022,-.12),at(.09+i*.03,.065,-.19),at(.015,-.232,-.147)],.004+i*.001,2,20)
      if(!scooter){
        box(coal,at(.063,-.036,-.034),.042,.051,.063,2)
        for(const u of sides)rod(alloy,at(.063,-.021,-.034+.019*u),at(.063,-.005,-.034+.019*u),.009,1,.009,6)
      }
      glove(s,s*x,y,z)
    }
    if(!cycle){
      // Laminate the smoked instrument glass into a stepped metal bezel.
      const dy=scooter?-.352:-.379,dz=scooter?-.523:-.522,a=scooter?-.58:-.61
      for(const [d,w,h,c,f] of [[-.014,.305,.144,coal,2],[-.009,.291,.128,alloy,1],[-.005,.283,.121,ink,2]]){
        box(c,[0,dy-d*sin(a),dz+d*cos(a)],w,h,.007,f,a)
      }
      for(const s of sides){
        const x=.146*s
        for(const d of [-.045,.045]){
          const at=v=>[x,dy+d*cos(a)-v*sin(a),dz+d*sin(a)+v*cos(a)]
          rod(alloy,at(-.012),at(-.006),.0035,1,.0035,6)
        }
        // Fluted gaiter on the chrome mirror stalk.
        for(let i=0;i<4;i++)rod(coal,[.236*s,y+.04+i*.009,z-.055],[.239*s,y+.048+i*.009,z-.059],.017-i*.0015,2)
      }
      // Ignition barrel, brass key and a short braided thread.
      rod(alloy,[0,y-.058,-.523],[0,y-.016,-.523],.029,1,.029,24)
      rod(ink,[0,y-.019,-.523],[0,y-.012,-.523],.022)
      box(0x353538,[0,y-.004,-.495],.038,.03,.014,2)
      ring(gold,[0,y+.006,-.489],.017,.0025,1,-.42)
      tube(red,[[0,y+.018,-.487],[.013,y-.006,-.47],[.065,y-.074,-.459]],.004)
    }
    save(kind)
  }
  for(const kind of ['moto','scooter','cycle'])handlebar(kind)
  function cabin(air){
    const width=air?.94:1.34,offset=air?0:-.32
    box(0x292d33,[offset,-.575,-.76],width*2,.49,.393,4)
    oval(0x252b33,[offset,-.345,-.829],width,.066,.229,4,0,0,0,36)
    box(0x11151b,[0,-.303,-.693],air?.83:.48,.245,.207,2,-.16)
    oval(ink,[0,-.198,-.696],air?.43:.25,.033,.144,2,-.09,0,0,32)
    for(const s of sides){
      const a=air?s*.674:s*.847-.348
      tube(coal,[[a,-.435,-.964],[a*.96,-.102,-.846],[a*.9,.357,-.554],[a*.87,.481,-.335]],air?.024:.054,4)
      tube(ink,[[a-s*.05,-.431,-.953],[a*.96-s*.041,-.102,-.846],[a*.9-s*.039,.357,-.554]],.012,2)
      box(coal,[a,-.52,-.17],.093,.355,1.53,4)
      box(ink,[a,-.34,-.17],.077,.034,1.45,2)
      for(let i=0;i<3;i++){
        const x=s*(.31+i*.06)
        rod(alloy,[x,-.351,-.585],[x,-.351,-.549],.021,1,.022,18)
        rod(i===1?red:rubber,[x,-.351,-.55],[x,-.351,-.524],.016,2)
      }
    }
    box(coal,[offset,.438,-.322],width*2,.157,.57,4)
    if(!air){
      box(ink,[-.448,.174,-.586],.313,.094,.04,2,0,.23)
      box(alloy,[-.444,.174,-.556],.295,.077,.004,3,.143,.23)
      rod(ink,[-.44,.205,-.587],[-.44,.38,-.525],.015)
      // Two strings of marigolds and tied threads hanging from the mirror.
      for(let i=0;i<21;i++){
        const a=i*PI/20,x=-.426+.083*cos(a),y=.137-.172*sin(a)
        oval(i%4===0?red:i%2?gold:0xe56d16,[x,y,-.558],.017,.019,.017,0,0,0,0,9)
        for(let j=0;j<5;j++)oval(i%3?0xffa11a:red,[x+.011*cos(1.257*j),y+.011*sin(1.257*j),-.546],.008,.009,.008,0,0,0,0,6)
      }
      for(let j=-2;j<=2;j++)rod(j%2?red:gold,[-.426,-.039,-.556],[-.426+.006*j,-.117,-.555],.003,0,.005)
      for(let i=0;i<7;i++)box(0x46494b,[-.421,-.448+i*.01,-.552],.24,.005,.022,1)
    }else{
      rod(ink,[0,-.242,-.945],[0,.458,-.62],.019)
      for(const s of sides){
        rod(alloy,[s*.22,-.56,-.566],[s*.22,-.56,-.289],.023,1)
        tube(ink,[[s*.32,-.42,-.29],[s*.307,-.524,-.29],[s*.22,-.56,-.29],[s*.121,-.524,-.29],[s*.113,-.42,-.29]],.022,2,16)
      }
    }
    save(air?'air':'car')
  }
  cabin(false);cabin(true)
  // Steering centred at the hub in its own tilted plane.
  ring(ink,[0,0,0],.193,.022,4,0,0,0,64)
  ring(0x704439,[0,0,.017],.191,.002,4,0,0,0,64)
  for(const s of sides){
    box(coal,[s*.12,.005,0],.136,.055,.035,2,0,0,s*.14)
    box(alloy,[s*.128,-.018,.017],.112,.007,.005,1,0,0,s*.14)
    for(let i=0;i<3;i++)box(0x676766,[s*.118,.018-i*.011,.022],.028,.006,.006)
    glove(s,s*.192,.033,0,true)
  }
  box(coal,[0,-.123,0],.058,.134,.033,2)
  oval(0x30343a,[0,-.033,0],.094,.063,.048,4)
  ring(alloy,[0,-.033,.048],.021,.003,1)
  save('wheel')
  rod(coal,[0,0,0],[.36,.068,0],.007,1)
  box(ink,[.366,.07,0],.482,.014,.012,0,0,0,.14)
  save('wiper')
  // The rickshaw's two rear wheels turn on one axle. All structural
  // dimensions are measured from the rider's crank, as on the bicycle.
  const enamel=0x0b546a,velvet=0xb32035,amber=0xe69728
  function wheel(x){
    const at=[x,0,0]
    ring(rubber,at,.323,.031,0,0,PI/2)
    ring(alloy,at,.293,.013,1,0,PI/2)
    ring(0xb2a581,at,.307,.005,0,0,PI/2)
    rod(alloy,[x-.067,0,0],[x+.067,0,0],.027,1)
    for(let i=0;i<24;i++){
      const a=i*PI/12
      rod(alloy,[x+(i%2?-.037:.037),0,0],[x,.294*sin(a),.294*cos(a)],.003,1,.003,4)
    }
  }
  wheel(0);save('wheel_F')
  for(const s of sides)wheel(.582*s*trackScale)
  save('wheel_R')
  for(const s of sides){
    const p=(x,y,z)=>[s*x,y,z]
    tube(enamel,[p(.054,-.579,.276),p(.062,-.393,.184),p(.041,-.11,.055),[0,0,0]],.019,5)
    tube(alloy,[[0,0,0],p(.032,.146,-.026),p(.177,.207,-.046),p(.351,.21,-.158)],.015,1)
    rod(rubber,p(.23,.21,-.076),p(.354,.21,-.158),.023)
    tube(ink,[p(.22,.19,-.095),p(.17,.23,.111),p(.038,-.184,.106)],.005)
  }
  oval(gold,[.2,.237,-.07],.04,.028,.039,1)
  save('handlebar')
  for(const s of sides)rod(alloy,[s*.093,0,0],[s*.093,0,-.17*s],.016,1)
  ring(alloy,[.076,0,0],.107,.008,1,0,PI/2)
  save('cranks')
  box(ink,[0,0,0],.103,.024,.085);save('pedal')
  // Passenger bench, a curved canvas hood with scalloped valance, brass
  // edging, painted sunbursts and colourful yarn tassels.
  tube(enamel,[[0,.929,.384],[0,.68,.218],[0,.29,0],[0,.35,-1.04]],.039,5)
  rod(enamel,[0,.283,0],[0,.98,-.284],.028,5)
  oval(0x4f2a1e,[0,.962,-.282],.137,.054,.193,4)
  carriage=true
  rod(coal,[-.578,.354,-1.069],[.578,.354,-1.069],.031)
  box(enamel,[0,.435,-1.001],1.023,.131,.943,5)
  box(amber,[0,.498,-.759],1.039,.036,.477,1)
  box(velvet,[0,.635,-1.167],1.015,.319,.531,5)
  box(0x1d3942,[0,.806,-1.166],1.006,.105,.524,4)
  box(velvet,[0,1.061,-1.417],1.022,.587,.087,4,-.146)
  for(let i=-4;i<=4;i++){
    oval(0x94192d,[i*.11,1.088,-1.364],.061,.262,.045,4,-.146,0,0,10)
    rod(amber,[i*.11,.56,-1.456],[i*.11,.78,-1.456],.008,1)
  }
  const arch=(a,z,r=.552)=>[sin(a)*r,1.277+cos(a)*.626,z]
  for(let j=0;j<24;j++){
    const a=(j-11.5)*PI/24,c=j%4===0?0xd63931:j%4===1?0xdc8724:j%4===2?0x116f71:0x1a4676
    box(c,arch(a,-1.159),.09,.034,.778,5,0,0,-a)
    rod(amber,arch(a,-1.554),arch(a,-.763),.009,1)
    oval(j%2?gold:velvet,arch(a,-.76),.046,.061,.019,4,0,0,-a,10)
    if(j%2)rod(red,arch(a,-.758),[sin(a)*.552,1.188+cos(a)*.626,-.758],.008,0,.019)
    const b=arch(a,-1.539)
    rod(j%2?enamel:blue,[0,1.256,-1.54],b,.019,0,.048,6)
  }
  function flower(x,y,z,s=0){
    const point=(u,v)=>[x+(s?0:u),y+v,z+(s?u:0)]
    for(let j=0;j<8;j++)oval(j%2?gold:bright,point(.089*sin(j*PI/4),.089*cos(j*PI/4)),.032,.04,.031,0,0,0,0,8)
    oval(amber,[x,y,z],.049,.051,.044,1)
  }
  for(const s of sides){
    const x=.494*s
    tube(enamel,[[0,.35,0],[x,.37,-.673],[x,.41,-1.16]],.023,5)
    if(s>0)for(let i=0;i<6;i++){
      rod(i%2?0x96542e:0xbd7544,[x,.506,-.56-.054*i],[-x,.506,-.56-.054*i],.025,4,.025,6)
    }
    for(const z of [-.794,-1.516])rod(amber,[x,.438,z],[s*.547,1.334,z],.022,1)
    box(enamel,[x,.988,-1.16],.066,.392,.654,5)
    tube(amber,[[x,.845,-.761],[x,1.188,-.884],[x,1.244,-1.496]],.029,1)
    for(const side of sides){
      const z=-1.16+side*.257
      rod(amber,[.528*s,.829,z],[.528*s,1.15,z],.008,1)
      const y=.986+.149*side
      rod(amber,[.528*s,y,-1.417],[.528*s,y,-.903],.008,1)
      for(let i=-2;i<=2;i++)oval(velvet,[.531*s,.989+i*.044,-1.16+side*(.2-.018*abs(i))],.013,.017,.014,5,0,0,0,8)
    }
    flower(.535*s,.991,-1.162,s)
    flower(.274*s,1.035,-1.49)
    rod(red,[x,.572,-1.45],[x,.572,-1.499],.051,2)
    const arc=Array.from({length:19},(_,i)=>[s*.582,.354+.41*sin(i*PI/18),-1.069+.41*cos(i*PI/18)])
    tube(velvet,arc,.046,5,24,8)
    tube(amber,arc.map(([x,y,z])=>[x+.041*s,y,z]),.008,1,24)
  }
  flower(0,1.357,-1.58)
  save('rickshaw')
  const head=Buffer.from(JSON.stringify(info)),len=Buffer.alloc(4)
  len.writeUInt32LE(head.length)
  return Buffer.concat([len,head,Buffer.alloc(head.length%2),...chunks])
}

// Reserve the first few centimetres of the depth buffer for the driver's
// assembly. Preserve perspective and self-occlusion, including the panel,
// when a wall is flush against a mirror or an A pillar.
function foreground(shader){
  shader.vertexShader=shader.vertexShader.replace('#include <clipping_planes_vertex>',`
    gl_Position.z=.24*gl_Position.z-.76*gl_Position.w;
    #include <clipping_planes_vertex>`)
}

// One shared backlit display. Repaint only if an indicated value changes.
function instruments(T){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=208
  const ctx=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false
  const panel=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:tex}))
  panel.material.onBeforeCompile=foreground
  const text=(s,x,y,size,c='#f6ead2')=>{
    ctx.fillStyle=c;ctx.font='bold '+size+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s,x,y)
  }
  const line=(x,y,u,v,c,w)=>{
    ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
  }
  function dial(x,y,r,label,value,full,scale){
    ctx.beginPath();ctx.arc(x,y,r,0,2*PI)
    ctx.fillStyle='#12191e';ctx.fill();ctx.strokeStyle='#808c8c';ctx.lineWidth=5;ctx.stroke()
    for(let i=0;i<=40;i++){
      const a=-2.29+i*4.58/40,u=sin(a),v=-cos(a)
      const major=i%5===0,l=r*(major?.8:.88)
      line(x+l*u,y+l*v,x+r*.95*u,y+r*.95*v,i>=35?'#f65129':'#e1dfd1',major?4:2)
      if(major)text((i*scale/40).toFixed(0),x+r*.655*u,y+r*.655*v,r*.19)
    }
    const a=-2.29+min(1,value/full)*4.58
    text(label,x,y+r*.41,r*.208,'#dcd7c2')
    line(x-r*.13*sin(a),y+r*.13*cos(a),x+r*.85*sin(a),y-r*.85*cos(a),'#ff552d',5)
    ctx.fillStyle='#c6bfae';ctx.beginPath();ctx.arc(x,y,7,0,2*PI);ctx.fill()
  }
  let last=''
  function refresh(type,r,fuel,t,night){
    const speed=Math.round(abs(r.v)*3.6),signal=abs(r.steer)>.22&&t%1<.52?Math.sign(r.steer):0
    const altitude=Math.round(r.agl||0),rpm=Math.round((r.rotor||0)*100),lit=night>.01
    const key=[type,speed,signal,altitude,rpm,lit,Math.round(fuel*100),r.braking].join()
    if(last===key)return
    last=key
    ctx.fillStyle='#10161a';ctx.fillRect(0,0,512,208)
    if(type==='cycle'){
      ctx.fillStyle='#b9c7a8';ctx.fillRect(8,8,496,192)
      text(speed,211,112,164,'#1f302d');text('km/h',409,134,48,'#1f302d')
    }else if(type==='air'){
      dial(97,104,91,'KM/H',speed,320,320)
      dial(415,104,91,'RPM %',rpm,100,100)
      text('AGL',256,49,27,'#8dbac9');text(altitude,256,106,47);text('M',256,155,21)
    }else{
      const left=type==='scooter'?256:111,right=type==='scooter'?87:334
      dial(left,104,97,'km/h',speed,120,120)
      text(speed,right,102,77,'#ceede5')
      if(type==='scooter')text('km/h',right,157,23)
      const f=type==='scooter'?430:right
      text('E',f-70,175,22);text('F',f+70,175,22)
      for(let i=0;i<10;i++){
        ctx.fillStyle=i>=fuel*10?'#364344':i<2?'#ff6134':'#b6e5d0';ctx.fillRect(f-56+i*11,166,8,18)
      }
      for(const s of sides){
        const x=type==='scooter'?256+s*201:332+s*91,c=signal===s?'#54ff87':'#355149'
        line(x-15*s,31,x+14*s,31,c,8);for(const v of sides)line(x,31+13*v,x+14*s,31,c,6)
      }
      const x=type==='scooter'?427:332,c=lit?'#58b7ff':'#33444d'
      ctx.strokeStyle=c;ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,31,12,-PI/2,PI/2);ctx.closePath();ctx.stroke()
      for(const v of [-1,0,1])line(x-6,31+v*8,x-21,31+v*8,c,4)
      if(r.braking)text('!',x+38,33,30,'#fa4d2c')
    }
    tex.needsUpdate=true
  }
  return {panel,refresh}
}

// The cockpit is rigid even on a terrain grid boundary. World lighting still
// sees its true position. Reflections use the valley sky, not a second render.
function finishMaterial(T,receive,lit,sky,exterior=false){
  const mat=receive(new T.MeshLambertMaterial({vertexColors:true}),lit),city=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>exterior?'tricycle':'cockpit-1'
  mat.onBeforeCompile=shader=>{
    city(shader)
    if(!exterior)foreground(shader)
    shader.uniforms.panorama={value:sky}
    const vary='varying float coat; varying vec3 siteLocal;\n'
    shader.vertexShader=vary+'attribute float finish;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\ncoat=finish; siteLocal=position*.0001;')
      .replace('actualWorld=drape((modelMatrix*site).xyz);',exterior?'actualWorld=drape((modelMatrix*site).xyz);':'actualWorld=(modelMatrix*site).xyz;')
    shader.fragmentShader=vary+'uniform sampler2D panorama;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 n=normalize(surfaceNormal),eye=normalize(actualWorld-cameraPosition);
      float edge=pow(max(0.,1.-abs(dot(n,eye))),3.);
      vec3 ray=reflect(eye,n);
      float speck=fract(52.982*fract(dot(floor(siteLocal*1050.),vec3(.06711056,.00583715,.0137))));
      float gloss=coat==4.?.028:coat==1.?.54:coat==3.?.92:coat==5.?.145:coat==2.?.077:.016;
      outgoingLight*=.84+.26*n.y;
      if(coat==4.)outgoingLight*=.69+.54*speck;
      if(coat==5.)outgoingLight*=.89+.18*speck;
      vec2 uvSky=vec2(.5+atan(ray.z,ray.x)/6.283185,.5-asin(clamp(ray.y,-1.,1.))/3.14159);
      vec3 skyLight=pow(texture2D(panorama,uvSky).rgb,vec3(2.2))*(1.-.94*night);
      skyLight=mix(vec3(.055,.045,.04)*(1.-night*.8),skyLight,smoothstep(-.2,.14,ray.y));
      outgoingLight=mix(outgoingLight,skyLight,min(1.,gloss+edge*(coat==4.?.08:.33)));
      outgoingLight+=vec3(.95,.87,.7)*pow(max(0.,dot(ray,sunDir)),coat==4.?15.:93.)*sunPower*gloss*(1.-block);
      outgoingLight+=night*(diffuseColor.rgb*.11+vec3(.004,.006,.007));
      #include <opaque_fragment>`)
  }
  return mat
}

// Phones share the eye pose, but use the map's existing 2D surface instead of
// loading a model, allocating an instrument texture or drawing a new GL pass.
function phonePanel(c,w,h,r,type,fuel,night,time,wet,dx,dy){
  const bike=r.type==='bike',car=r.type==='car',pedal=type==='cycle',scoot=type==='scooter'
  const landscape=w>h,k=landscape?min(h/390,w/810):min(w/454,h/825)
  const speed=Math.round(abs(r.v)*3.6),turn=r.steer||0
  const black='#14191f',steel='#a3a9a8',tan='#9b5533',gold='#ffbd42'
  function rect(x,y,a,b,rad,col){
    c.fillStyle=col;c.beginPath();c.roundRect(x,y,a,b,rad);c.fill()
  }
  function line(x,y,u,v,t,col){
    c.strokeStyle=col;c.lineWidth=t;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  function arc(x,y,size,start,end,t,col){
    c.strokeStyle=col;c.lineWidth=t;c.beginPath();c.arc(x,y,size,start,end);c.stroke()
  }
  function text(s,x,y,n,col){
    c.font='800 '+n+'px Barlow,sans-serif';c.fillStyle=col;c.fillText(s,x,y)
  }
  c.save()
  c.translate(w/2+dx-(landscape?36*k:0),h-(landscape?52*k:min(266,h*.325))+dy)
  c.scale(k,k);c.textAlign='center';c.lineCap='round'
  if(bike){
    c.rotate(.085*turn)
    if(!pedal){
      rect(-55,-1,110,landscape?115:244,45,scoot?'#276e70':'#921e2c')
      rect(-38,19,76,landscape?105:228,27,scoot?'#184545':'#b62331')
      arc(0,44,12,0,PI*2,4,steel)
    }
    for(const s of sides){
      c.save();c.scale(s,1)
      line(0,24,71,7,10,black);line(0,23,71,6,5,steel)
      line(71,6,137,14,13,black)
      line(70,5,81,-14,4,steel);line(81,-14,123,-13,4,steel)
      if(!pedal){
        line(71,2,87,-34,5,black);line(87,-34,121,-56,4,steel)
        rect(95,-76,55,33,15,black)
        const glass=c.createLinearGradient(0,-74,0,-46)
        glass.addColorStop(0,night?'#293440':'#8daac4');glass.addColorStop(.57,night?'#67685b':'#e4dfd6');glass.addColorStop(1,'#4e504b')
        rect(98,-73,49,27,14,glass)
      }
      rect(61,-4,22,24,6,'#2f363d');rect(65,2,10,6,2,s>0?'#db4937':steel)
      c.restore()
    }
  }else{
    rect(-193,-21,386,landscape?147:320,26,'#343941')
    if(car&&wet>.02){
      const a=.91*(1-cos(time*(3.3+wet*3)))
      for(const x of [-154,0])line(x,-24,x+125*cos(a),-28-91*sin(a),4,black)
    }
    if(car){
      for(let i=0;i<=12;i++)rect(-157+i*6,-39+12*sin(i*PI/12),8,9,4,i%3?gold:'#bd3419')
      c.save();c.rotate(turn*.47);arc(0,43,86,PI,2*PI,12,black)
      arc(0,43,86,PI,2*PI,2,'#605049');c.restore()
    }
  }
  if(bike||car)for(const s of sides){
    c.save();c.scale(s,1)
    const x=bike?106:84,y=bike?10:24+s*turn*23
    line(x,y,x+42,y+(landscape?81:218),32,'#202832')
    rect(x-19,y-12,39,38,11,tan);rect(x-16,y-3,34,14,7,'#352c2a')
    for(let i=-1;i<2;i++)rect(x-3+i*9,y,6,6,2,'#625858')
    line(x-11,y+22,x+18,y+15,3,'#dfa86c')
    c.restore()
  }
  const half=pedal?35:56
  rect(-half-3,-25,half*2+6,57,13,'#767f81')
  rect(-half,-22,half*2,51,10,black)
  text(speed,pedal?-8:-16,12,32,'#e3f5e8')
  text('km/h',pedal?18:16,10,12,steel)
  if(!pedal){
    if(r.type==='air')text(Math.round(r.agl)+' m',0,25,13,gold)
    else{
      for(let i=0;i<10;i++)rect(-39+8*i,17,6,5,1,i<fuel*10?gold:'#4b504d')
      if(night)text('◖',0,-9,14,'#68bdff')
      if(abs(turn)>.18&&time%1<.57)text(turn<0?'◀':'▶',44*Math.sign(turn),5,16,'#4edf88')
    }
  }
  c.restore()
}

// A phone reuses the bicycle, down to its animated crank, fork and tyres.
// The painted passenger carriage adds a single small mesh, no image or pack.
function lightRickshaw(T,source,receive,lit){
  const bike=source.clone(),rear=bike.getObjectByName('wheel_R'),axle=new T.Group()
  axle.name=rear.name;axle.position.set(0,.35,-1.069);rear.parent.add(axle)
  rear.name='tyre';rear.removeFromParent()
  for(const side of sides){
    const tyre=rear.clone()
    tyre.position.set(side*.58*trackScale,0,0);axle.add(tyre)
  }
  const positions=[],colors=[],normals=[],box=new T.BoxGeometry().toNonIndexed()
  function plank(color,x,y,z,w,h,d,a=0){
    const tint=new T.Color(color),cs=cos(a),sn=sin(a)
    const {position:p,normal:n}=box.attributes
    for(let i=0;i<p.count;i++){
      const u=w*p.getX(i),v=h*p.getY(i)
      positions.push(x+cs*u-sn*v,y+sn*u+cs*v,z+d*p.getZ(i))
      normals.push(cs*n.getX(i)-sn*n.getY(i),sn*n.getX(i)+cs*n.getY(i),n.getZ(i))
      colors.push(tint.r,tint.g,tint.b)
    }
  }
  plank(blue,0,.35,-.79,1.23,.054,.65)
  plank(gold,0,.47,-1.03,1.06,.052,.94)
  plank(red,0,.655,-1.189,1.04,.32,.54)
  plank(red,0,1.04,-1.424,1.04,.56,.074)
  for(const s of sides){
    plank(blue,s*.5,.967,-1.16,.06,.48,.65)
    for(const z of [-.85,-1.47])plank(gold,s*.51,.928,z,.04,.93,.04)
    plank(gold,s*.532,.993,-1.163,.026,.179,.179,0)
    plank(bright,s*.258,1.051,-1.465,.143,.143,.019,PI*.25)
  }
  for(let i=-6;i<=6;i++){
    const a=i*PI/13
    plank([red,gold,mint,blue][(i+6)%4],.533*sin(a),1.26+.59*cos(a),-1.152,.158,.046,.787,-a)
    plank(gold,.533*sin(a),1.235+.59*cos(a),-.76,.077,.105,.024,-a)
  }
  const g=new T.BufferGeometry()
  for(const [k,v] of [['position',positions],['normal',normals],['color',colors]])g.setAttribute(k,new T.Float32BufferAttribute(v,3))
  g.scale(trackScale,1,1)
  bike.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true})))
  const mats=new Map()
  bike.traverse(o=>{
    if(!o.isMesh)return
    if(!mats.has(o.material))mats.set(o.material,receive(o.material.clone(),lit))
    o.material=mats.get(o.material);o.frustumCulled=false
  })
  return bike
}

export async function cockpits(T,receive,rise,projectTerrain,bytes,{models,lit,sky,index,pace,warm,scene,people,bytes:fetchPack}){
  let places=null,active,previous,fuel=0,dip=0,rev=0,phase=0,cockpit,offsetX=0,offsetY=0
  const family=r=>r.type==='bike'?r.kind==='rickshaw'?'cycle':r.kind==='cargo'?'scooter':r.family??r.kind:r.type
  function consume(r,dt){
    if(r!==previous){previous=r;fuel=.83;dip=rev=0}
    if(r)fuel=max(0,fuel-dt*(abs(r.v)+.45+abs(r.throttle)*2)/48000)
  }
  function stand(bike,trike,shade){
    models.rickshaw={scene:bike}
    const parked=[]
    function park(x,z,turn){
      const model=bike.clone(),y=index.level(x,z)
      model.position.set(x,y,z);model.rotation.y=turn;model.name='Cycle rickshaw'
      if(shade)model.add(shade.clone())
      trike.add(model);model.updateMatrixWorld(true)
      // The mesh positions do not include the terrain displacement. Use the
      // whole parked vehicle's bounds for every piece in each render pass.
      const centre=new T.Vector3(x,y+rise(x,z)+.96,z)
      model.traverse(o=>{
        if(!o.isMesh)return
        o.boundingSphere=new T.Sphere(o.worldToLocal(centre.clone()),2.18/o.matrixWorld.getMaxScaleOnAxis())
        o.frustumCulled=true
      })
      parked.push({name:'rickshaw',model,x,z,y,turn})
    }
    park(-332,264,2.86)
    park(321,-156,1.46)
    park(364,-1184,2.88)
    return {park,
      show(eye,p){
        const x=eye?.[0]??p[0],z=eye?.[2]??p[1]
        for(const b of parked)b.model.visible=(b.x-x)**2+(b.z-z)**2<(bytes?52**2:23**2)
      },
      take(b){trike.remove(b.model);parked.splice(parked.indexOf(b),1)},
      ride(x,z){return parked.find(p=>Math.hypot(p.x-x,p.z-z)<1.94)},
      near(x,z,hits){
        for(const p of parked)if(abs(x-p.x)<3&&abs(z-p.z)<3){
          hits.push([p.x,p.z,.35],[p.x-sin(p.turn),p.z-cos(p.turn),.56],[p.x+.61*sin(p.turn),p.z+.61*cos(p.turn),.31])
        }
      }}
  }
  if(!bytes){
    const trike=new T.Group(),parking=stand(lightRickshaw(T,models.cycle.scene,receive,lit),trike)
    await warm(trike)
    scene.add(trike)
    return {aim,...parking,
      update(inside,r,dt,eye,p){parking.show(eye,p);consume(r,dt);active=inside&&r?family(r):null},
      panel(c,w,h,r){
        if(active&&abs(offsetX)<1.38)phonePanel(c,w,h,r,active,fuel,lit.night.value>.01,lit.time.value,lit.wet.value,
          -Math.tan(offsetX)*h*.61,-Math.tan(offsetY)*h*.61)
      }
    }
  }
  const data=bytes.buffer,head=new DataView(data).getUint32(0,true)
  const parts=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+head)))
  let offset=4+head+head%2
  const geometry={}
  for(const [name,n,count] of parts){
    const g=geometry[name]=new T.BufferGeometry()
    // In 0.1 mm units. Avoid scanning all the vertices to sort a new view.
    g.boundingSphere=new T.Sphere(new T.Vector3(),28000)
    g.setIndex(new T.BufferAttribute(new Uint16Array(data,offset,n),1));offset+=2*n
    for(const [key,ArrayType,size,normalized] of [['position',Int16Array,3,false],['normal',Int8Array,3,true],['color',Uint8Array,3,true],['finish',Uint8Array,1,false]]){
      const a=new ArrayType(data,offset,count*size)
      g.setAttribute(key,new T.BufferAttribute(a,size,normalized))
      offset+=a.byteLength
    }
    offset+=count%2
    await pace()
  }
  const paint=finishMaterial(T,receive,lit,sky),enamel=finishMaterial(T,receive,lit,sky,true)
  function mesh(parent,name,mat=paint){
    const o=new T.Mesh(geometry[name],mat)
    o.name=name+'-mesh';o.scale.setScalar(.0001);o.frustumCulled=false;parent.add(o)
    return o
  }
  function group(parent,name,x=0,y=0,z=0){
    const g=new T.Group()
    g.name=name;g.position.set(x,y,z);parent.add(g);return g
  }
  const root=new T.Group(),trike=group(root,'Parked')
  cockpit=group(root,'Driver')
  const bike=new T.Group()
  mesh(bike,'rickshaw',enamel)
  const fork=group(bike,'handlebar',0,.932,.384)
  mesh(fork,'handlebar',enamel)
  mesh(group(fork,'wheel_F',0,-.579,.276),'wheel_F',enamel)
  mesh(group(bike,'wheel_R',0,.353,-1.069),'wheel_R',enamel)
  const crank=group(bike,'cranks',0,.284,0)
  mesh(crank,'cranks',enamel)
  for(const s of sides)mesh(group(crank,s>0?'pedal_L':'pedal_R',s*.125,0,-s*.17),'pedal',enamel)
  const shade=new T.Mesh(new T.PlaneGeometry(2.16,3.36).rotateX(-PI/2),new T.MeshBasicMaterial({
    color:0x211c1a,transparent:true,depthWrite:false
  }))
  shade.material.onBeforeCompile=shader=>{
    projectTerrain(shader)
    shader.vertexShader='varying vec2 patchPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npatchPos=position.xz;')
    shader.fragmentShader='varying vec2 patchPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float frame=length((patchPos-vec2(0.,.25))*vec2(3.9,.87));
      float cart=length((patchPos+vec2(0.,.57))*vec2(1.,1.24));
      diffuseColor.a=.54*(1.-smoothstep(.23,1.,min(frame,cart)));
      #include <opaque_fragment>`)
  }
  shade.position.set(0,.019,-.44);shade.frustumCulled=false
  const parking=stand(bike,trike,shade)
  const {panel,refresh}=instruments(T),cabins={}
  for(const type of ['moto','scooter','cycle','car','air']){
    const g=cabins[type]=group(cockpit,type)
    const bars=group(g,'Steering',0,0,-.58)
    if(geometry[type+'-fixed'])mesh(g,type+'-fixed')
    if(type==='air'||type==='car')mesh(g,type)
    else mesh(bars,type).position.z=.58
    await pace()
  }
  const car=cabins.car,hub=group(car,'Column',0,-.374,-.46)
  hub.rotation.x=-.48
  const wheel=group(hub,'Wheel')
  mesh(wheel,'wheel')
  const wipers=[-.8,-.118].map(x=>{
    const pivot=group(car,'Wiper pivot',x,-.307,-.971)
    pivot.rotation.x=.42
    return mesh(pivot,'wiper')
  })
  cockpit.add(panel)
  // The modelled interiors (src/cabins.js) come when the level wants them; until then, and on
  // Low, the plain dashboard above stands in.
  places=driverPlaces(T,{receive,lit,sky});const sample=places.sample()
  cockpit.add(sample,places.root)
  await warm(root)
  sample.removeFromParent()
  let asking=false
  async function furnish(){
    if(asking||places.ready||!Q.rich)return
    asking=true
    try{const data=await fetchPack?.('cars-cabins');if(data)places.read(data)}catch{ /* The plain dashboard stays. */ }
    asking=false
  }
  globalThis.galliPacks?.ahead(['cars-cabins'],9)
  furnish();globalThis.addEventListener?.('galli-level',furnish)
  const wiperOn=parent=>mesh(parent,'wiper')
  // What an ambulance's roof lights throw on the street round it, in step with cars-pro.js.
  const pulse=new T.Mesh(new T.PlaneGeometry(17,17,6,6).rotateX(-PI/2),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  const beat={red:{value:0},blue:{value:0}};pulse.visible=false;pulse.frustumCulled=false;pulse.renderOrder=2
  pulse.material.onBeforeCompile=shader=>{
    projectTerrain(shader);Object.assign(shader.uniforms,beat)
    shader.vertexShader='varying vec2 spot;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nspot=position.xz;')
    shader.fragmentShader='varying vec2 spot;uniform float red,blue;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float far=length(spot),reach=smoothstep(8.4,1.5,far)*(.30+.70/(1.+far*far*.10));
      outgoingLight=reach*(vec3(1.,.035,.02)*red*smoothstep(-3.5,3.5,spot.x)+vec3(.03,.13,1.)*blue*smoothstep(3.5,-3.5,spot.x));
      #include <opaque_fragment>`)
  }
  await warm(pulse);scene.add(pulse)
  function flash(r){
    const on=r?.beacon>performance.now()&&isAmbulance(r),night=lit.night.value
    pulse.visible=on&&night>.02
    if(!on){places.beacon(0,0);return}
    const level=k=>{const t=(lit.time.value*1.15+.7337+k)%1;return t<.09||t>.16&&t<.25?1:0}
    beat.blue.value=level(0)*night*.20;beat.red.value=level(.5)*night*.08
    places.beacon(level(.5),level(0))
    if(pulse.visible){pulse.position.set(r.pos[0],index.level(...r.pos)+.19,r.pos[1]);pulse.rotation.y=-r.heading;pulse.updateMatrixWorld()}
  }
  scene.add(cockpit);people.add(trike)

  const layout={moto:[.266,.108,-.379,-.522,-.61],scooter:[.268,.109,-.352,-.523,-.58],cycle:[.093,.058,-.432,-.55,-.64],
    car:[.281,.114,-.285,-.529,-.16],air:[.557,.203,-.337,-.543,-.16]}
  function update(inside,r,dt,eye,p){
    parking.show(eye,p)
    cockpit.visible=!!(inside&&r)
    consume(r,dt)
    flash(r)
    const modelled=r?.type==='car'&&Q.rich&&places.prepare(r,wiperOn)
    if(!inside||!r)return
    cabins.car.visible=active==='car'&&!modelled;places.root.visible=modelled;panel.visible=!modelled
    const type=family(r)
    if(active!==type){
      active=type
      for(const [k,g] of Object.entries(cabins))g.visible=k===type&&!(k==='car'&&modelled)
      const [w,h,y,z,tilt]=layout[type],bike=r.type==='bike'
      const parent=bike?cabins[type].children[0]:cabins[type]
      parent.add(panel);panel.position.set(0,y,z+(bike?.58:0));panel.scale.set(w,h,1);panel.rotation.x=tilt
    }
    const time=lit.time.value
    if(r.type==='bike')cabins[type].children[0].rotation.y=-r.steer*max(.1,.62-abs(r.v)*.045)
    if(type==='car'){
      wheel.rotation.z=-r.steer*.71
      phase=lit.wet.value>.02?(phase+dt*(3.4+lit.wet.value*3.7))%(PI*2):0
      for(const w of wipers)w.rotation.z=.9*(1-cos(phase))
    }
    if(modelled){places.draw(r,dt,{fuel,phase});return}
    refresh(type,r,fuel,time,lit.night.value)
  }
  function aim(camera,r,spec,yaw,pitch,height,dt,calm){
    const [x,z]=r.pos,air=r.type==='air',car=r.type==='car',bike=r.type==='bike',cycle=active==='cycle',moto=active==='moto'
    const speed=abs(r.v),h=r.heading,steer=r.steer||0
    // Mount height is the Biped head socket plus the eye offset, without
    // the frame-to-frame nod and foot-down animation of the exterior rig.
    const seat=car&&places?.root.visible&&EYE[r.kind]
    const eye=seat?seat[1]:air?r.kind==='heli'?1.63:1.81:car?min(spec.height-.215,spec.height*.76+.07):cycle?1.73:moto?1.53:1.62
    const side=car?spec.width*.224:air?r.kind==='plane'?-.25:.36:0
    const ahead=seat?seat[0]:car?max(.02,spec.length*.5-(spec.big?1.06:1.77)):air?r.kind==='heli'?1.14:.46:moto?.084:-.124
    let cx=x+cos(h)*side+sin(h)*ahead,cz=z+sin(h)*side-cos(h)*ahead
    if(!air&&index.inside(cx,cz,.26)){cx=x;cz=z}
    const y=air?height+eye:min(height+eye,(index.ceiling(cx,cz)??Infinity)-.22)
    const motion=calm?0:1
    dip+=((r.braking&&speed>.4?.037:0)-dip)*(1-Math.exp(-dt*7))
    rev+=dt*(28+speed*2.1+abs(r.throttle)*19)
    const shake=motion*(air?0:(cycle?0:.0011*sin(rev))+.002*min(1,speed*.15)*sin((bike?r.roll:r.spin)*4.8))
    const bank=air?r.roll:car?r.roll:r.lean*.46
    const grade=air?r.pitch:car?-r.pitch:(r.lift||0)*.62
    const angle=air?.118:car?.114:.273
    const look=motion*(air?0:steer*min(.094,speed*.016))
    camera.position.set(cx,y+rise(cx,cz)+shake,cz)
    camera.rotation.set(max(-1.45,min(1.45,-angle-pitch+motion*(grade*.6-dip))),-yaw-look,-bank*motion*(air?.86:.34),'YXZ')
    if(!cockpit){offsetX=Math.atan2(sin(yaw-h),cos(yaw-h));offsetY=-pitch;return}
    cockpit.position.copy(camera.position);cockpit.position.y+=shake*1.6
    cockpit.rotation.set(grade*motion,-h,-bank*motion,'YXZ')
    if(places.root.visible)places.aim(camera,cockpit)
  }
  return {update,aim,...parking}
}
