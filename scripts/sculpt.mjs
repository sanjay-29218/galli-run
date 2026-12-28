// Offline carving workshop. Original modelling in metres, front +Z, feet Y=0.
// Run with node scripts/sculpt.mjs. Only the decimated shells ship.
import {MeshoptSimplifier as simplify} from 'meshoptimizer'
import {writeFileSync} from 'node:fs'
await simplify.ready
const {cos,sin,PI,abs,min,max,sqrt,round,floor}=Math,TAU=2*PI,S=[-1,1]
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i/n,i))
const pieces={}
function carve(name,bounds,density,target,model){
  // Sparse evaluation: only stamp the volume inside each tool's support.
  const [w,h,d]=bounds,unit=1/density,nx=Math.ceil(2*w*density)+4,ny=Math.ceil(h*density)+8,nz=Math.ceil(2*d*density)+4
  const stride=nx*ny,x0=nx>>1,z0=nz>>1,N=stride*nz
  const seatedFigure=['king','buddha','garuda'].includes(name)
  const dist=new Float32Array(N).fill(5),pigment=new Uint8Array(N)
  let paint=0
  function stamp(x,y,z,a,b,c,k,fn){
    const margin=abs(k)+unit*3
    const l=max(0,floor((x-a-margin)*density)+x0),r=min(nx,Math.ceil((x+a+margin)*density)+x0)
    const bot=max(0,floor((y-b-margin)*density)+4),top=min(ny,Math.ceil((y+b+margin)*density)+4)
    const back=max(0,floor((z-c-margin)*density)+z0),front=min(nz,Math.ceil((z+c+margin)*density)+z0)
    for(let j=back;j<front;j++)for(let i=bot;i<top;i++){
      const v=(i-4)*unit-y,t=(j-z0)*unit-z
      for(let u=l,o=j*stride+i*nx+l;u<r;u++,o++){
        const q=fn((u-x0)*unit-x,v,t),old=k<0?-dist[o]:dist[o]
        if(q>=old+abs(k))continue
        const blend=max(0,abs(k)-abs(q-old))
        const f=min(q,old)-blend*blend/(4*abs(k)||1)
        if(k>=0&&q<=old)pigment[o]=paint
        dist[o]=k<0?-f:f
      }
    }
  }
  function oval(x,y,z,a,b,c,k=.022,square=false){
    const r=min(a,b,c)
    stamp(x,y,z,a,b,c,k,(i,j,l)=>{
      const X=i*i/(a*a),Y=j*j/(b*b),Z=l*l/(c*c)
      return r*((square?sqrt(sqrt(X*X+Y*Y+Z*Z)):sqrt(X+Y+Z))-1)
    })
  }
  function line(path,k=.014){
    for(let i=1;i<path.length;i++){
      const [x,y,z,r]=path[i-1],[X,Y,Z,R]=path[i],a=X-x,b=Y-y,c=Z-z,L=a*a+b*b+c*c||1,t=max(r,R)
      stamp(x+a/2,y+b/2,z+c/2,abs(a)/2+t,abs(b)/2+t,abs(c)/2+t,k,(u,v,w)=>{
        const p=max(-.5,min(.5,(u*a+v*b+w*c)/L))
        return sqrt((u-p*a)**2+(v-p*b)**2+(w-p*c)**2)-r-(p+.5)*(R-r)
      })
    }
  }
  const band=(x,y,z,a,b,r,tilt=0)=>line(seq(25,(_,i)=>[x+a*cos(i*PI/12),y+tilt*sin(i*PI/12),z+b*sin(i*PI/12),r]),.005)
  const tint=(id,f)=>{const old=paint;paint=id;f();paint=old}
  model({o:oval,l:line,band,tint})
  for(let z=0;z<nz;z++)for(let y=0;y<=4;y++)for(let i=z*stride+y*nx;i<z*stride+(y+1)*nx;i++)dist[i]=max(dist[i],(4-y)*unit)
  // Surface nets. Cache one zero crossing centroid per cut cell. Derive
  // smooth normals from the original field, even for the distant mesh.
  const cells=new Int32Array(N),offs=[0,1,nx,nx+1,stride,stride+1,stride+nx,stride+nx+1]
  const pos=[],attr=[],idx=[],steps=[1,nx,stride],edges=[]
  for(let a=0;a<8;a++)for(let j=0;j<3;j++)if(!(a&(1<<j)))edges.push([a,a|(1<<j),j])
  const corners=new Float32Array(8)
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1,i=z*stride+y*nx+1;x<nx-1;x++,i++){
    if(dist[i]>unit*3)continue
    let mask=0
    for(let j=0;j<8;j++)if((corners[j]=dist[i+offs[j]])<0)mask|=1<<j
    if(!mask||mask===255)continue
    let X=0,Y=0,Z=0,n=0,closest=Infinity,col=0
    for(const [a,b,j] of edges){
      const A=corners[a],B=corners[b]
      if((A<0)===(B<0))continue
      const t=A/(A-B)
      X+=(a&1)+(j===0?t:0);Y+=((a>>1)&1)+(j===1?t:0);Z+=(a>>2)+(j===2?t:0);n++
      if(abs(A-B)<closest){col=pigment[i+offs[A<0?a:b]];closest=abs(A-B)}
    }
    const c=corners
    let a=c[1]+c[3]+c[5]+c[7]-c[0]-c[2]-c[4]-c[6],b=c[2]+c[3]+c[6]+c[7]-c[0]-c[1]-c[4]-c[5],e=c[4]+c[5]+c[6]+c[7]-c[0]-c[1]-c[2]-c[3]
    const len=Math.hypot(a,b,e)||1
    a/=len;b/=len;e/=len
    X=x+X/n;Y=y+Y/n;Z=z+Z/n
    let shade=0
    for(const [u,v,w] of rays){
      const dot=a*u+b*v+e*w
      if(dot<.05)continue
      for(const r of [3,7,14,25]){
        const xi=round(X+u*r),yi=round(Y+v*r),zi=round(Z+w*r)
        if(xi<0||yi<0||zi<0||xi>=nx||yi>=ny||zi>=nz)break
        if(dist[xi+nx*yi+stride*zi]<0){shade+=dot*15/(r+12);break}
      }
    }
    cells[i]=pos.length/3
    pos.push((X-x0)*unit,max(0,(Y-4)*unit),(Z-z0)*unit)
    const face=seatedFigure&&abs(X-x0)<.215*density&&Y>4+1.23*density&&Y<4+1.59*density&&Z>z0+.17*density
    const reclining=name==='vishnu'&&Y>4+1.34*density&&abs(Z-z0+1.49*density)<.31*density&&abs(X-x0)<.3*density
    attr.push(a,b,e,max(face||reclining?.81:.23,1-shade*.145),col)
    for(let j=0;j<3;j++)if((c[0]<0)!==(c[1<<j]<0)){
      const u=steps[(j+1)%3],v=steps[(j+2)%3],A=cells[i],B=cells[i-u],C=cells[i-u-v],D=cells[i-v]
      if(c[0]<0)idx.push(A,B,C,A,C,D)
      else idx.push(A,D,C,A,C,B)
    }
  }
  // Average the field gradients over the one-ring before decimation.
  // A sharp chisel edge keeps its own normal, while broad curves lose grid noise.
  const averaged=new Float32Array(attr)
  for(let i=0;i<idx.length;i++){
    const a=idx[i]*5,b=idx[i%3===2?i-2:i+1]*5
    if(attr[a]*attr[b]+attr[a+1]*attr[b+1]+attr[a+2]*attr[b+2]<.64)continue
    for(let j=0;j<3;j++)averaged[a+j]+=attr[b+j]
  }
  for(let i=0;i<attr.length;i+=5){
    const len=Math.hypot(averaged[i],averaged[i+1],averaged[i+2])||1
    for(let j=0;j<3;j++)attr[i+j]=averaged[i+j]/len
  }
  const vertices=new Float32Array(pos),triangles=new Uint32Array(idx),attributes=new Float32Array(attr)
  // Weight changes of normal at the eyes and lips more than at the seat.
  // Keep the original unit normals for rendering.
  if(seatedFigure||name==='vishnu')for(let i=0;i<pos.length/3;i++){
    const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2]
    const q=seatedFigure?max(abs(x)/.25,abs(y-1.434)/.232,(.32-z)/.24)
      :max(abs(x)/.31,abs(z+1.49)/.36,(1.56-y)/.29)
    const priority=1+min(1,max(0,(1-q)*3))*3.8
    for(let k=0;k<3;k++)attributes[i*5+k]*=priority
  }
  pieces[name]=[target,Math.min(1250,round(target*.45)),name==='makara'?170:name==='king'||name==='garuda'?274:346].map((budget,i)=>{
    const [indices]=simplify.simplifyWithAttributes(triangles,vertices,3,attributes,5,i?[.015,.015,.015,.02,0]:[.026,.026,.026,.033,.015],null,budget*3,1,['Prune','RegularizeLight'])
    const [map,count]=simplify.compactMesh(indices)
    const data=Buffer.alloc(count*12+indices.length*2)
    for(let j=0;j<map.length;j++)if(map[j]<count){
      const p=12*map[j]
      for(let k=0;k<3;k++){
        data.writeInt16LE(round(pos[3*j+k]*8000),p+k*2)
        data.writeInt8(round(attr[j*5+k]*127),p+6+k)
      }
      data[p+9]=round(attr[j*5+3]*255);data[p+10]=attr[j*5+4]
    }
    indices.forEach((v,j)=>data.writeUInt16LE(v,count*12+2*j))
    return [count,data.toString('base64')]
  })
  console.log(name,pieces[name].map(([n,s])=>(Buffer.from(s,'base64').length-12*n)/6))
}
const rays=seq(28,(t,i)=>{const y=t*2-1+1/28,r=sqrt(1-y*y);return [r*cos(i*2.4),y,r*sin(i*2.4)]})

// Surface inlays: 1 oxidised carving, 2 gilding, 3 vermilion, 4 ivory.
function singha({o,l,band,tint},male,mask=false){
  if(!mask){
    o(0,.52,-.22,.45,.54,.56)
    o(0,.95,.06,.5,.59,.44,.16)
    for(const s of S){
      o(.36*s,.39,-.35,.235,.38,.39,.08)
      l([[.44*s,.48,-.27,.17],[.51*s,.16,-.47,.123],[.46*s,.1,-.07,.116]],.05)
      l([[.365*s,1.08,.18,.19],[.35*s,.68,.3,.158],[.324*s,.21,.37,.115]],.054)
      o(.32*s,.105,.448,.18,.117,.246,.018,true)
      for(const k of [-1,0,1])o(s*.32+.102*k,.079,.65,.054,.086,.107,.007)
      for(const y of [.24,.31,.63])band(.33*s,y,.36-.18*(y-.25),y>.4?.163:.133,y>.4?.16:.13,.02)
    }
    l([[0,.24,-.55,.085],[0,.49,-.77,.07],[0,.84,-.78,.094],[0,1.09,-.57,.11],[0,1.29,-.62,.028]])
    tint(2,()=>{
      for(const y of [1.056,1.16])band(0,y,.08,.498,.434,.039,-.14)
      l([[-.3,.97,.44,.031],[0,.78,.535,.035],[.3,.97,.44,.031]])
      o(0,.8,.543,.084,.105,.071)
      l([[0,.76,.553,.035],[0,.64,.559,.084],[0,.615,.56,.117]],.004)
      o(0,.574,.56,.033,.046,.031)
    })
  }
  o(0,1.53,.086,.542,.533,.492,.09)
  o(0,1.71,.292,.49,.36,.348,.04,true)
  o(0,1.4,.52,.425,.216,.337,.036,true)
  o(0,1.409,.74,.361,.135,.309,-.015,true)
  tint(1,()=>o(0,1.367,.488,.31,.076,.112))
  tint(3,()=>o(0,1.313,.665,.19,.044,.148))
  for(const s of S){
    o(.204*s,1.548,.696,.217,.107,.169)
    o(s*.237,1.797,.59,.183,.15,.138,-.015)
    o(s*.237,1.787,.592,.127,.123,.116,.004)
    tint(1,()=>o(s*.233,1.79,.708,.07,.072,.041,.003))
    l([[.031*s,1.822,.641,.045],[.22*s,1.956,.587,.058],[.41*s,1.919,.532,.046],[.556*s,2.002,.265,.014]])
    l([[s*.385,1.795,.1,.107],[s*.557,2.04,.106,.104],[s*.532,2.18,.129,.024]])
    o(.51*s,2.034,.193,.061,.091,.051,-.01)
    tint(4,()=>{
      l([[s*.265,1.491,.785,.051],[s*.253,1.355,.798,.014]],.002)
      for(let j=0;j<3;j++)o(s*(.039+j*.074),1.464,.802,.035,.055,.046,.001,true)
    })
    // Scalloped spiral locks arranged around the cheeks and crown.
    for(let row=0;row<(male?3:2);row++)for(let j=0;j<8;j++){
      const t=j*.36-.66+row*.15,r=male?.596:.514
      const x=s*r*cos(t),y=1.62+r*.85*sin(t),z=.362-row*.264
      o(x,y,z,.125,.126,.135,.013)
      l(seq(11,t0=>{const a=t0*7,q=.093*(1-.79*t0);return [x+s*q*cos(a),y+q*sin(a),z+.134,.025]}),.005)
    }
    for(let j=0;j<3;j++)l([[s*.374,1.62-j*.069,.61,.018],[s*.49,1.58-j*.09,.47,.033],[s*.58,1.654-j*.087,.367,.01]])
  }
  o(0,1.693,.648,.147,.174,.127)
  tint(1,()=>o(0,1.636,.792,.169,.082,.098,.015,true))
  for(const s of S)o(.092*s,1.635,.869,.044,.036,.043,-.002)
  if(male)tint(2,()=>l([[0,2.055,.416,.082],[0,2.189,.423,.072],[0,2.322,.33,.012]]))
  else band(0,1.075,.086,.528,.455,.043,-.142)
}
for(const male of [true,false])carve(male?'singha':'singhini',[.77,2.32,1],83,5150,q=>singha(q,male))
carve('mask',[.78,2.32,1],74,2680,q=>singha(q,true,true))

function elephant({o,l,band,tint},rider){
  o(0,.93,-.21,.582,.657,.921,.08)
  o(0,1.144,.587,.467,.522,.489,.114)
  for(const s of S){
    for(const z of rider?[.371]:[-.727,.371]){
      const x=s*.337
      l([[x,.928,z,.246],[x,.47,z-.052,.177],[x,.145,z+.04,.163],[x,.067,z+.065,.188]],.075)
      for(let j=-1;j<=1;j++)o(x+j*.082,.045,z+.228-abs(j)*.02,.046,.065,.048,.005)
      band(x,.182,z+.037,.167,.17,.021)
    }
    if(rider)l([[s*.34,.884,-.57,.26],[s*.399,.439,-.529,.214],[s*.412,.166,-.837,.181],[s*.407,.117,-.214,.129]],.085)
    o(.459*s,1.128,.495,.157,.36,.277,.026)
    o(.605*s,1.187,.496,.077,.259,.185,-.02)
    for(let j=0;j<4;j++)l([[.56*s,1.306,.622,.02],[.592*s,1.289-.08*j,.425,.022],[.537*s,1.31-.12*j,.289,.013]])
    o(.31*s,1.195,.948,.103,.066,.077,-.018)
    tint(1,()=>o(.306*s,1.181,.927,.064,.056,.062))
    l([[.205*s,1.229,1.005,.023],[.314*s,1.255,.942,.034],[.402*s,1.26,.826,.02]])
    tint(4,()=>l([[s*.221,.995,.903,.079],[s*.286,.897,1.17,.054],[s*.306,.947,1.381,.009]]))
    // Draped saddle cloth, border and knotted fringe.
    o(.483*s,1.167,-.325,.126,.314,.553,.026,true)
    l([[s*.536,1.289,-.84,.041],[s*.605,1.434,-.487,.048],[s*.589,1.428,.096,.046],[s*.559,.934,.142,.035]])
    for(let j=-1;j<=1;j++){
      const z=-.325+.227*j,x=s*(.607-.018*abs(j))
      l([[x,1.046,z,.027],[x,1.181,z-.087,.029],[x,1.311,z,.027],[x,1.181,z+.087,.029],[x,1.046,z,.027]])
      o(x,1.178,z,.041,.049,.043,.004)
    }
    for(const y of [.925,1.02])l([[.48*s,y+.14,-.797,.033],[.576*s,y,-.59,.03],[.587*s,y,-.324,.03],[.552*s,y,.083,.035],[.481*s,y+.11,.195,.03]])
    for(let j=0;j<9;j++)o(.546*s,.93,-.664+j*.091,.039,.091,.04)
  }
  l([[0,1.254,.914,.207],[0,.875,1.023,.159],[0,.332,1.197,.102],[0,.149,1.138,.091],[0,.161,.96,.087],[0,.253,.881,.066]])
  for(let j=0;j<9;j++)band(0,.382+j*.058,1.18-j*.018,.112+j*.006,.108+j*.006,.011)
  o(0,1.054,-.311,.557,.548,.61,.038)
  if(rider){
    o(0,1.625,-.28,.384,.102,.424,.017,true)
    for(const s of S){
      l([[.123*s,1.78,-.34,.101],[.346*s,1.66,-.037,.093],[.448*s,1.397,.067,.068]])
      l([[.153*s,2.084,-.24,.07],[.227*s,1.928,-.119,.055],[.081*s,1.973,.083,.047]])
    }
    o(0,1.933,-.29,.189,.286,.142)
    o(0,2.298,-.232,.138,.184,.144)
    o(0,2.276,-.093,.033,.056,.033)
    for(const s of S){
      o(.058*s,2.318,-.104,.043,.019,.025,-.012)
      o(.142*s,2.277,-.222,.028,.064,.047)
      l([[0,1.995,.067,.03],[s*.125,1.953,.11,.036],[s*.193,1.653,.342,.017],[s*.333,1.318,.761,.023]])
    }
    band(0,1.829,-.297,.207,.175,.034)
    band(0,2.402,-.22,.145,.143,.031)
    l([[0,2.45,-.23,.112],[0,2.639,-.211,.021]])
  }
}
for(const rider of [true,false])carve(rider?'rider':'elephant',[.76,2.74,1.5],65,rider?5120:4360,q=>elephant(q,rider))
function save(){
  writeFileSync('assets/runtime/carvings.js','// Generated by scripts/sculpt.mjs\nexport default '+JSON.stringify(pieces)+'\n')
}

// The three seated figures share proportions but differ in pose, dress and crown.
function seated({o,l,band,tint},kind){
  const buddha=kind==='buddha',royal=kind==='king'
  o(0,.12,0,buddha?.753:.449,.142,buddha?.45:.512,.025,true)
  for(let j=0;j<14;j++){
    const a=j*TAU/14
    o((buddha?.74:.456)*cos(a),.128,(buddha?.439:.505)*sin(a),.102,.098,.079,.022)
  }
  o(0,.454,-.037,.319,.262,.259)
  l([[0,.55,-.062,.213],[0,.772,-.048,.197],[0,.98,-.007,.235]],.045)
  o(0,.988,-.013,.393,.178,.213,.063)
  o(0,1.204,.026,.129,.205,.131,.021)
  if(!buddha){
    band(0,1.143,.034,.214,.178,.037,-.074)
    band(0,.663,-.053,.244,.216,.037)
    l([[0,.981,.204,.033],[0,.884,.247,.061],[0,.777,.209,.016]])
    if(!royal)for(const s of S){
      l([[.151*s,1.16,.141,.032],[.241*s,1.219,.189,.038],[.279*s,1.269,.208,.055],[.231*s,1.298,.242,.022]])
    }
  }
  // Rounded planes of the cheeks and jaw. Model the closed lids in
  // relief instead of hollowing a socket or painting a pupil.
  o(0,1.474,.055,.235,.299,.23,.037)
  o(0,1.407,.134,.193,.201,.169,.04)
  o(0,1.269,.208,.097,.059,.074,.039)
  l([[0,1.526,.284,.028],[0,1.414,.317,.037],[0,1.399,.324,.034]],.026)
  o(0,1.555,.286,.019,.021,.017,.003)
  o(0,1.316,.299,.067,.021,.032,.008)
  for(const s of S){
    o(.221*s,1.415,.079,.054,buddha?.177:.096,.057)
    o(.239*s,1.451,.124,.025,.053,.028,-.006)
    if(buddha)l([[.25*s,1.394,.106,.029],[.239*s,1.237,.116,.034],[.21*s,1.196,.115,.025]])
    o(s*.105,1.406,.235,.084,.085,.056,.038)
    o(s*.032,1.391,.314,.028,.02,.024,.008)
    l([[0,1.35,.31,.019],[.029*s,1.353,.31,.019],[.084*s,1.35,.286,.009]],.005)
    l([[.023*s,1.528,.283,.017],[.095*s,1.545,.266,.021],[.17*s,1.513,.212,.009]],.016)
    o(.093*s,1.466,.257,.073,.039,.045,.018)
    l([[.036*s,1.465,.296,.01],[.081*s,1.452,.307,.013],[.121*s,1.455,.293,.011],[.164*s,1.476,.251,.007]],.004)
    l([[.04*s,1.454,.304,.005],[.081*s,1.439,.306,.008],[.123*s,1.444,.296,.007],[.155*s,1.46,.265,.005]],-.003)
    if(!buddha)tint(2,()=>o(s*.244,1.301,.076,.057,.078,.044))
    if(buddha){
      l([[.197*s,.384,-.087,.142],[.637*s,.352,.138,.143],[.115*s,.311,.364,.108],[s*-.289,.422,.309,.078]],.025)
      l([[.31*s,1.023,-.022,.114],[.403*s,.676,.02,.083],[.37*s,.544,.126,.088],s<0?[-.57,.442,.299,.074]:[.052,.508,.313,.063]])
      if(s<0)for(let j=0;j<4;j++)l([[-.618+.032*j,.451,.309,.023],[-.625+.031*j,.263,.324,.015]])
      else o(0,.515,.328,.144,.046,.078)
    }else{
      const raised=!royal&&s===1
      l([[s*.166,.49,-.12,.167],[s*.208,raised?.684:.356,.341,.14],[s*.222,.291,raised?.236:-.284,.113]],.02)
      for(let i=0;i<4;i++)l([[s*.12,.56-i*.043,.152,.018],[s*.269,.509-i*.043,.194,.021],[s*.32,.45-i*.043,.247,.017]])
      l([[.31*s,1.019,0,.109],[.372*s,.739,.171,.073],[.071*s,.972,.337,.061]])
      l([[.047*s,.951,.337,.057],[.029*s,1.148,.351,.047],[.014*s,1.233,.329,.014]],.007)
      for(const v of [.8,.853])o(s*(v-.45),v,.137,.089,.042,.089)
      for(let j=0;j<7;j++)o(s*(.023+j*.031),.878+j*.038,.217-.018*j,.029,.034,.033)
    }
  }
  if(buddha){
    tint(1,()=>{
      o(0,1.65,.03,.235,.144,.235)
      o(0,1.796,.02,.097,.087,.099)
      for(let j=0;j<3;j++)for(let i=0;i<16;i++){
        const a=(i+j*.5)*PI/8,r=.224-j*.014
        o(r*cos(a),1.613+j*.049,.043+r*sin(a),.03,.03,.03,.003)
      }
    })
    tint(3,()=>{for(let j=0;j<4;j++)l([[-.211,.694-j*.062,.092,.032],[.079,.76-j*.056,.197,.035],[.282,1.12-j*.042,.106,.061]],.011)})
  }else{
    for(const y of [1.585,1.666,1.747])band(0,y,.03,.244-(y-1.585)*.39,.244-(y-1.585)*.39,.033)
    o(0,1.693,.027,.213,.164,.211)
    l([[0,1.725,.033,.154],[0,1.894,.032,.068],[0,royal?2.021:1.977,.033,.023]])
    for(let j=-2;j<=2;j++)l([[j*.09,1.64,.25-abs(j)*.034,.041],[j*.094,1.827-abs(j)*.045,.23-abs(j)*.036,.012]])
    if(royal){
      l([[0,.18,-.37,.061],[0,1.393,-.594,.044],[0,2.073,-.466,.065],[0,2.27,-.212,.061],[0,2.214,.146,.055],[0,2.111,.187,.034]])
      o(0,2.225,-.056,.221,.065,.241)
      o(0,2.149,-.394,.175,.135,.121)
      // Bird on the cobra's head.
      o(0,2.342,-.096,.062,.079,.112)
      l([[0,2.35,-.053,.045],[0,2.442,.014,.05],[0,2.427,.102,.008]])
    }else for(const s of S){
      for(let j=0;j<8;j++){
        const r=.364+.074*j
        l([[.217*s,1.124,-.122,.073],[s*r,.664+.049*j,-.21,.061],[s*(r+.063),.278+.069*j,-.245,.033],[s*(r+.173),.246+.079*j,-.257,.012]],.004)
      }
      l([[.244*s,1.06,-.074,.072],[.452*s,.919,-.112,.055],[.707*s,.877,-.202,.035],[.914*s,.932,-.209,.024],[1.012*s,1.097,-.201,.035]])
    }
  }
}
for(const name of ['garuda','king','buddha'])carve(name,[1.13,2.57,.758],109,5230,q=>seated(q,name))

carve('nandi',[.914,2.18,1.64],76,4520,({o,l,band,tint})=>{
  o(0,.542,-.218,.627,.527,1.116,.057)
  o(0,1.176,.183,.448,.57,.465,.12)
  l([[0,.484,.532,.44],[0,1.259,.832,.298]],.088)
  o(0,1.322,.947,.39,.385,.412)
  l([[0,.79,1.077,.045],[0,.579,1.079,.068],[0,.491,1.081,.134]])
  l([[0,1.334,1.037,.303],[0,1.2,1.406,.184]],.055)
  o(0,1.224,1.423,.236,.151,.16,.011)
  o(0,1.154,1.572,.24,.014,.147,-.004)
  for(const s of S){
    o(.435*s,.442,-.743,.298,.433,.541,.064)
    l([[s*.54,.372,-.865,.211],[s*.628,.169,-1.091,.157],[s*.686,.102,-.38,.098]])
    l([[s*.409,.604,.409,.19],[s*.506,.138,.89,.147],[s*.548,.122,.061,.112]])
    tint(1,()=>o(s*.549,.105,.025,.119,.117,.121))
    // Horns flare from a chased ring, curve back, then turn in at the tip.
    l([[.218*s,1.552,.933,.106],[.343*s,1.654,.829,.082],[.407*s,1.774,.746,.059],[.416*s,1.891,.734,.036],[.378*s,1.987,.776,.006]])
    for(let j=0;j<3;j++)band(s*(.256+j*.033),1.585+j*.038,.904-j*.024,.115-j*.005,.1-j*.005,.016)
    l([[.294*s,1.431,.941,.083],[.527*s,1.391,.783,.103],[.699*s,1.418,.696,.02]])
    o(.531*s,1.428,.844,.113,.058,.084,-.021)
    o(.31*s,1.364,1.152,.089,.076,.084,-.012)
    tint(1,()=>o(.306*s,1.366,1.148,.062,.059,.059))
    o(.139*s,1.276,1.565,.042,.03,.044,-.008)
    for(let j=0;j<10;j++){
      const a=j*PI/10
      o(.448*s*sin(a),.906+.279*cos(a),.648-.462*cos(a),.071,.071,.072)
    }
  }
  l([[0,.86,-1.225,.052],[.208,.55,-1.364,.046],[.624,.282,-1.221,.035],[.773,.149,-.911,.075]])
})

// Hiti. Local origin at the retaining wall, water drops at z=1.055.
carve('makara',[.41,1.24,1.22],107,2930,({o,l,tint})=>{
  o(0,.353,.353,.187,.199,.548,.02,true)
  o(0,.38,.773,.235,.234,.281,.035)
  o(0,.188,.904,.182,.086,.236,.005,true)
  o(0,.311,1.004,.183,.106,.27,-.005,true)
  l([[0,.422,.93,.162],[0,.588,1.044,.116],...seq(17,t=>[0,.822+.202*sin(t*5.6-.4),.808+.205*cos(t*5.6-.4),.077-.024*t]),[0,.756,.81,.079]])
  tint(1,()=>o(0,.237,.85,.146,.075,.061))
  for(const s of S){
    for(let j=0;j<4;j++)tint(4,()=>l([[.131*s,.426,.911+j*.047,.026],[.135*s,.299,.921+j*.047,.008]]))
    o(.213*s,.509,.816,.097,.093,.089,-.012)
    o(.189*s,.505,.819,.08,.076,.07)
    tint(1,()=>o(.271*s,.515,.818,.049,.043,.042))
    tint(2,()=>l([[.181*s,.558,.981,.02],[.223*s,.601,.828,.036],[.226*s,.52,.685,.024]]))
    for(let j=0;j<6;j++){
      const v=j*.069
      tint(j%2?3:0,()=>l([[.18*s,.29,.667-v,.029],[.229*s,.476,.458-v,.038],[.249*s,.606,.379-v,.011]]))
    }
    l([[.16*s,.173,.885,.036],[.21*s,.088,.701,.032],[.213*s,.113,.516,.022],[.199*s,.178,.534,.028]])
  }
})
carve('vishnu',[1.56,2.34,3.15],55,5980,({o,l,tint})=>{
  // The loops of Shesha surround an inset couch.
  o(0,.314,0,1.128,.322,2.476,.03)
  for(let j=0;j<3;j++)l(seq(57,(_,i)=>{
    const a=i*PI/28
    return [(1.24-.049*j)*cos(a),.136+.197*j+.035*sin(3*a),2.583*sin(a),.123]
  }),.015)
  o(0,.85,.229,.537,.298,.46)
  for(const s of S){
    l([[.255*s,.843,.462,.22],[.306*s,.867,.842,.204],[s*.267,.829,1.227,.161]])
    tint(2,()=>o(s*-.092,.854+s*.118,1.973,.141,.146,.053))
  }
  l([[0,.834,.163,.29],[0,.875,-.584,.34],[0,.941,-.912,.353]],.094)
  o(0,.973,-.854,.643,.309,.368,.089)
  o(0,1.004,-1.251,.191,.204,.247)
  o(0,1.11,-1.562,.326,.362,.38)
  o(0,1.201,-1.417,.261,.28,.263,.039)
  l([[0,1.458,-1.62,.035],[0,1.506,-1.436,.055]],.027)
  o(0,1.476,-1.32,.092,.036,.028,.007)
  o(0,1.488,-1.368,.078,.029,.021,.007)
  tint(3,()=>o(0,1.486,-1.677,.029,.038,.079))
  tint(2,()=>{
    l([[0,1.071,-1.808,.357],[0,1.115,-2.316,.114]])
    for(let j=0;j<4;j++)l(seq(25,(_,i)=>[(.35-j*.042)*cos(i*PI/12),1.096+(.39-j*.041)*sin(i*PI/12),-1.814-j*.109,.039]),.006)
  })
  for(const s of S){
    l([[s*.284,.895,.272,.239],[s*.267,.829,1.227,.161],[-s*.118,.857+s*.137,2.048,.093],[-s*.163,1.083+s*.151,2.237,.102]])
    for(let j=0;j<4;j++)o(-s*.163+j*.046-.066,1.164+s*.151,2.211,.029,.064,.062)
    for(const t of S){
      l([[s*.476,.926,-.845,.164],[s*.932,.736,-.701+.342*t,.127],[s*(t===1?.751:1.032),.903,-.741+.936*t,.092]])
      const x=s*(t===1?.751:1.032),z=-.741+.936*t
      o(x,.95,z,.133,.144,.173)
      tint(2,()=>{
        o(x,.875,z-t*.194,.137,.127,.063)
        if(s*t<0)l(seq(21,(_,i)=>[x+.178*cos(i*PI/10),1.166,.178*sin(i*PI/10)+z,.033]))
        else l([[x,1.054,z,.047],[x,1.306,z,.132]])
      })
    }
    o(s*.143,1.383,-1.449,.112,.091,.09,.043)
    o(s*.121,1.425,-1.562,.103,.059,.056,.024)
    l([[s*.042,1.473,-1.545,.016],[s*.124,1.484,-1.527,.019],[s*.209,1.443,-1.564,.012]],.005)
    l([[s*.035,1.46,-1.639,.024],[s*.128,1.448,-1.674,.025],[s*.234,1.374,-1.622,.014]],.016)
    tint(2,()=>o(s*.315,1.189,-1.494,.072,.066,.103))
  }
  tint(3,()=>{for(let j=0;j<6;j++)l([[-.481,.87,.031+j*.083, .057],[-.251,1.128,.183+j*.067,.064],[.191,1.16,.12+j*.064,.063],[.501,.936,-.058+j*.082,.046]])})
  for(let j=-10;j<=10;j++)tint(j%3?2:3,()=>o(j*.045,1.258-.00223*j*j,-.582-.0049*j*j,.059,.065,.064))
  for(let j=-3;j<=3;j++){
    const x=j*.317,z=-2.634+.083*j*j,y=2.106-.058*j*j
    l([[x*.87,.385,z+.236,.149],[x,.984,z-.144,.111],[x,y-.288,z,.179],[x,y,z+.16,.164],[x,y-.067,z+.413,.089]])
    o(x,y-.215,z+.075,.224,.335,.127)
    for(let i=0;i<5;i++)o(x,y-.467+.078*i,z+.153,.117,.023,.059,.007)
    for(const s of S)tint(2,()=>o(x+.083*s,y+.032,z+.32,.033,.034,.035))
  }
})
save()
