// The haircuts. Guides are in millimetres, about the midpoint of the eyes in the bind pose.
// The build packs this file on its own and it arrives with the player's model (src/assets.js).
import {heads} from './heads.js'
export function tailorHair(T){
const {sin, cos, PI, abs, pow, sqrt} = Math,
  tau = PI * 2
const V = (...p) => new T.Vector3(...p),
  mix = T.MathUtils.lerp
const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b)
const cuts=new Map()
function geometry(female,style,level) {
  const key=style+level*5+(female?15:0)
  if(cuts.has(key))return cuts.get(key)
  const focus=female?[0,1.612077,.033371]:[0,1.686,.098],
    pos = [],
    uv = [],
    attr = [],
    quads = [],
    weights = [],
    joints = [],
    flow = []
  let seed = 143 + style
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    noise = () => random() * 2 - 1
  let serial=0
  const S = female ? [1, 1, 1] : [1.065, 1.065, 1.13]
  let measured=false
  function vertex(pt, x, y, bundle) {
    if(measured){
      pos.push(...focus.map((o,i)=>o+pt.getComponent(i)*.001))
      uv.push(x,y);attr.push(...bundle)
      const drape=1-smooth(pt.y,-155,-74)
      weights.push(1-drape,drape,0,0);joints.push(0,1,0,0)
      return
    }
    if (!female) {
      // Roll the sides in towards the fade and round off the transition
      // where the shorter roots and the top overlap above each temple.
      const side = smooth(abs(pt.x), 44, 78)
      pt.x *= 1 - side * (style === 1 ? 0.091 : 0.052) * smooth(pt.y, 2, 32)
      pt.y -= side * smooth(pt.y, 29, 89) * 6
    }
    if(female&&pt.z>-30&&pt.y>39){
      const edge=(1-smooth(pt.y,64,92))*smooth(pt.y,39,57)*smooth(pt.z,-30,8)
      pt.z-=edge*2.3
      pt.y+=edge*(3.3*sin(pt.x*.076+.65)-2.5*cos(pt.x*.046)+.9*sin(pt.x*.44))
    }
    if(!female){
      // The live skull is wider and deeper than the original guide set.
      const side=smooth(abs(pt.x),45,76)*smooth(-pt.z,12,59)
      pt.x*=1+.15*side
      pt.x*=1-.13*smooth(abs(pt.x),84,103)*(1-smooth(pt.y,13,57))
      pt.z-=10*smooth(-pt.z,112,178)
      if(style===0){
        // Round the crest and vary the length along the sweep.
        const crest=smooth(pt.y,82,120)
        pt.y-=crest*(6+6*sin(pt.x*.074)+3*sin(pt.z*.093))
      }
      const deep=Math.max(0,-98-1.13*pt.z)
      pt.z+=deep/1.13*.29*smooth(pt.y,-68,-2)
      const edge=smooth(pt.z,-17,10)*(1-smooth(pt.y,66,111))
      pt.z-=edge*9
      pt.y+=edge*(3*sin(pt.x*.073)-1.8*cos(pt.x*.26))
    }
    if(style===4&&pt.y< -28)pt.y=-28+(pt.y+28)*.14
    pos.push(...focus.map((o, i) => o + pt.getComponent(i) * S[i] * 0.001))
    uv.push(x, y)
    attr.push(...bundle)
    const drape = 1 - smooth(pt.y, -155, -74)
    weights.push(1 - drape, drape, 0, 0)
    joints.push(0, 1, 0, 0)
  }
  // Parallel transport the width vector along the guide. A rounded cross
  // section catches the light without putting a flat plane at the silhouette.
  function lock(points, width, across, opts = {}) {
    // Keep the silhouette and larger locks in the reduced cuts.
    if(level&&!opts.keep&&(++serial%(level===1?3:2)===0||width<6))return
    const curve = new T.CatmullRomCurve3(points.map((p) => p.isVector3?p:V(...p)))
    const face = opts.normals && new T.CatmullRomCurve3(opts.normals)
    const {
      segments:rows = 14,
      columns:cols = 3,
      taper = 0.66,
      density = 1.22,
      shade = 1,
      twist = 0,
      bow = 0.17,
      root = 0.65
    } = opts
    const segments=level?Math.max(6,Math.round(rows*(level===1?.62:.42))):rows
    const columns=level?1:cols
    if(level)width*=level===1?1.15:1.31
    const bundle = [random(), shade * (0.76 + 0.48 * random()), density]
    const base = pos.length / 3
    let side = V(...across).normalize()
    for (let j = 0; j <= segments; j++) {
      const t = j / segments,
        center = curve.getPoint(t),
        axis = curve.getTangent(t)
      if(face)side.crossVectors(face.getPoint(t),axis).normalize()
      else side.addScaledVector(axis, -axis.dot(side)).normalize()
      const along = side.clone().applyAxisAngle(axis, t * twist)
      const normal = axis.clone().cross(along).normalize()
      const w = width * mix(root, 1, smooth(t, 0, 0.22)) * (1 - taper * pow(t, 2.6))
      for (let k = 0; k <= columns; k++) {
        const u = k / columns,
          idx = pos.length / 3
        vertex(
          center
            .clone()
            .addScaledVector(along, w * (u - 0.5))
            .addScaledVector(normal, bow * w * sin(PI * u)),
          u,
          mix(opts.from??0,opts.to??1,t),
          bundle
        )
        if (k && j) quads.push([idx - columns - 2, idx - columns - 1, idx, idx - 1])
      }
    }
    // Interpolate the direction of each bent strip through the joints.
    // Derivatives per triangle would step the specular highlight at each row.
    const lo = V(),
      hi = V(),
      stride = columns + 1
    for (let k = base; k < pos.length / 3; k++) {
      lo.fromArray(pos, 3 * (k - stride < base ? k : k - stride))
      hi.fromArray(pos, 3 * (k + stride >= pos.length / 3 ? k : k + stride))
      flow.push(...hi.sub(lo).normalize().toArray())
    }
  }
  function fan(points, width, across, count, opts = {}) {
    for (let i = 0; i < count; i++) {
      const a = noise(),
        b = noise(),
        c = noise()
      const spread = opts.spread ?? 6
      const path = points.map(([x, y, z], j) => {
        const t = j / (points.length - 1),
          s = spread * (0.18 + 0.82 * smooth(t, 0, 0.35))
        return [x + s * (a + 0.3 * noise()), y + s * (b + 0.3 * noise()), z + s * (c + 0.3 * noise())]
      })
      lock(path, width * (0.65 + 0.49 * random()), across, {...opts, twist: (opts.twist ?? 0) + noise() * 0.6})
    }
  }
  // Everything below grows from the measured scalp. A strand follows a flow
  // over the skull at a set height, then falls freely round neck and shoulders.
  const scalpMap=female?heads.her:heads.him,middle=V(0,30,-75)
  function skull(n){
    const a=((Math.atan2(n.x,n.z)/tau+1)%1)*32,e=T.MathUtils.clamp((Math.asin(T.MathUtils.clamp(n.y,-1,1))*180/PI+40)/10,0,12.999)
    const i=Math.floor(a),j=Math.floor(e),at=(i,j)=>scalpMap[j*32+(i&31)]
    return mix(mix(at(i,j),at(i+1,j),a-i),mix(at(i,j+1),at(i+1,j+1),a-i),e-j)
  }
  function body(p){
    const a=((Math.atan2(p.x,p.z+75)/tau+1)%1)*32,j=T.MathUtils.clamp((-40-p.y)/18,0,20.999)
    const i=Math.floor(a),k=Math.floor(j),at=(i,j)=>heads.shoulders[j*32+(i&31)]
    return mix(mix(at(i,k),at(i+1,k),a-i),mix(at(i,k+1),at(i+1,k+1),a-i),j-k)
  }
  const onScalp=(n,h=0)=>n.clone().multiplyScalar(skull(n)+h).add(middle)
  // The brow line, temple, sideburn and ear of the pigment painted in scalp().
  const line=a=>female
    ?63-14*smooth(a,.1,.62)-33*smooth(a,.5,1.05)-26*smooth(a,.95,1.35)+27*smooth(a,1.36,1.55)-58*smooth(a,1.63,2.44)
    :62-9*smooth(a,.36,.74)-31*smooth(a,.66,.97)-29*smooth(a,.93,1.13)+22*smooth(a,1.3,1.55)-66*smooth(a,1.63,2.5)+13*smooth(a,.7,.84)*(1-smooth(a,1.13,1.3))
  // A direction on the hairline at an angle from the nose, lifted by some mm.
  function hairline(a,up=0){
    const n=V()
    let lo=-.6,hi=1.5
    for(let k=0;k<16;k++){
      const e=(lo+hi)/2;n.set(sin(a)*cos(e),sin(e),cos(a)*cos(e))
      const p=onScalp(n)
      if(p.y<line(abs(Math.atan2(p.x,p.z+71)))+up)lo=e;else hi=e
    }
    return n
  }
  function grow(n,{length,flow,height,step=7,stiff=.45,end=-1e3,loose=false,wave}){
    const points=[],normals=[],p=onScalp(n,height(0)),dir=V(),want=V(),out=V(),spin=V()
    flow(want,p,n,0);dir.copy(want).addScaledVector(n,-n.dot(want)).normalize()
    const count=Math.ceil(length/step)
    for(let k=0;k<=count;k++){
      const t=k/count
      out.copy(p).sub(middle);const r=out.length();out.divideScalar(r)
      const free=loose&&p.y<6
      if(free)out.set(p.x,0,p.z+75).normalize()
      points.push(p.clone());normals.push(out.clone())
      if(wave){spin.crossVectors(out,dir).normalize();points[k].addScaledVector(spin,wave(t,p)).addScaledVector(out,abs(wave(t+.13,p))*.4)}
      if(p.y<end)break
      flow(want,p,out,t)
      if(!free)want.addScaledVector(out,-out.dot(want))
      dir.lerp(want.normalize(),stiff).normalize();p.addScaledVector(dir,step)
      if(free){
        const least=body(p)+5+height(t)*.5,far=Math.hypot(p.x,p.z+75)
        if(far<least){
          // On top of a shoulder, slide off to the front or the back.
          if(abs(p.x)>52&&least>98)p.z+=(p.z>-62?1:-1)*Math.min(9,least-far)
          else{const k=mix(1,least/far,.8);p.x*=k;p.z=(p.z+75)*k-75}
        }
      }else{
        out.copy(p).sub(middle);const r=out.length(),goal=skull(out.divideScalar(r))+height(t)
        p.copy(out.multiplyScalar(loose&&p.y<8?Math.max(goal,r):goal).add(middle))
      }
    }
    return {points,normals}
  }
  function strand(n,width,how,opts={}){
    const {points,normals}=grow(n,how)
    if(points.length<3)return
    lock(points,width,[1,0,0],{normals,columns:2,segments:Math.max(5,Math.round(points.length*.8)),bow:.12,root:.5,taper:.8,...opts})
  }
  const spread=(a,e)=>V(sin(a)*cos(e),sin(e),cos(a)*cos(e))
  // Long and shoulder-length cuts, divided along a slightly curved parting.
  function parted(bob){
    const part=bob?24:-11
    const partX=z=>part*(1-.8*smooth(-z,20,130))
    const sideOf=p=>p.x>partX(p.z)?1:-1
    const settle=(s,front,g,back=mix(-112,-152,random()))=>(v,p)=>{
      const down=Math.max(smooth(abs(p.x),18,74),smooth(-p.z,102,152))
      if(p.y>6){
        // Away from the face over the temple, straight down behind the ear.
        v.set(s*mix(front?.92:.8,.05,down),mix(.05,-1,down),mix(front?-.62:-.8,-.42*smooth(p.z,-75,0),down))
        return
      }
      const fall=smooth(-p.y,30,150),aim=front?mix(-14,24,fall):back
      v.set(front?-s*.1*(1-fall)+g*.04:g*.05-.25*s*smooth(abs(p.x),60,95),-1,T.MathUtils.clamp((aim-p.z)*.017,-.95,.42))
      if(bob){const turnIn=smooth(-p.y,88,140);v.x-=s*.55*turnIn;v.z+=(front?-.25:.35)*turnIn}
    }
    const make=(n,s,front,k,width,extra={})=>{
      const g=noise(),end=(bob?-137:-312)+noise()*(bob?7:24)-(front||bob?0:16)
      const phase=n.x*9+n.z*4+g*.5
      strand(n,width*(front?.92:1),{length:bob?300:500,step:9,end,loose:true,flow:settle(s,front,g),
        height:t=>k*(.5+.5*smooth(t,0,.06))+(2+1.2*g)*smooth(t,.05,.22)+5*smooth(t,.04,.2),
        wave:(t,p)=>(.4+(bob?2.5:9)*smooth(-p.y,0,200))*sin(-p.y*.024+phase)},
        {taper:bob?.4:.78,density:1.2,segments:bob?22:level?26:30,from:.085,to:bob?.93:1,...extra})
    }
    // Inner layers fill the back and sides, so no light passes the outer locks.
    for(let row=0;row<3;row++)for(let i=0;i<34;i++){
      const a=mix(1.12,tau-1.12,(i+.5*(row&1))/33.5),e=.02+.27*row+.03*noise()
      const s=sin(a)>0?1:-1
      make(spread(a,e),s,cos(a)>.12,1+row*1.4,23+random()*9,{shade:.68+.07*row,columns:1})
    }
    // The two banks leave the parting itself, from the fringe to the crown.
    for(let pass=0;pass<3;pass++)for(const s of [-1,1])for(let i=0;i<30;i++){
      const t=(i+random()*.8)/30,z=mix(20,-138,t),x=partX(z)+s*(1.5+pass*1.5)
      const y=skullTop(x,z);if(y===null)continue
      const n=V(x,y,z).sub(middle).normalize()
      make(n,s,t<.17+.1*random(),2.5+pass*1.8,12+random()*9,{root:.35,density:pass===2?.95:1.2,shade:1+.08*pass,from:level&&t<.14?0:.085})
    }
    // The front line. Fine roots turn back into the banks, never down the brow.
    for(let pass=0;pass<2;pass++)for(let i=0;i<64;i++){
      const a=mix(-1.2,1.2,(i+random())/64),n=hairline(a,pass*4+noise()*2.6),p=onScalp(n),s=sideOf(p)
      make(n,s,true,.4+pass*1.2,4+random()*(4+pass*4),{root:.12,density:.55+.3*pass,columns:1,shade:.96,from:.035+.04*pass})
    }
    // A few loose hairs frame the face without a sharp outline.
    for(let i=0;i<22;i++){
      const s=i%2?1:-1,n=hairline(s*(.72+.4*random()),2+4*random())
      make(n,s,true,7+3*random(),2.4+random()*2.2,{root:.3,density:.55,columns:1,taper:.97,shade:1.15})
    }
  }
  function skullTop(x,z){
    const n=V();let y=100
    for(let k=0;k<7;k++){
      n.set(x,y,z).sub(middle);const flat=x*x+(z+75)**2,r=skull(n.normalize())
      if(r*r<flat)return null
      y=30+sqrt(r*r-flat)
    }
    return y
  }
  // Brushed back to one tie: every strand takes the short way over the skull.
  function gather(at){
    const tie=V(...at),toward=V()
    const pull=(v,p)=>{v.copy(tie).sub(p);const k=1-smooth(v.length(),18,75);toward.set(0,.34*(1-k),-.25*(1-k));v.normalize().add(toward)}
    const make=(n,h,width,opts)=>{
      const p=onScalp(n),length=p.distanceTo(tie)*1.28
      strand(n,width,{length,step:7,stiff:.5,flow:pull,height:t=>h*smooth(t,0,.3)+2.5*sin(PI*t)+1.5},{taper:.55,segments:16,density:1.1,...opts})
    }
    for(let row=0;row<4;row++)for(let i=0;i<30;i++){
      const a=tau*(i+.5*(row&1))/30,line=hairline(a),low=Math.asin(line.y)
      make(spread(a,low+.03+row*(1.35-low)/4.6),1+row*.5,19+random()*7,{shade:.8+.05*row,columns:2})
    }
    for(let pass=0;pass<3;pass++)for(let i=0;i<92;i++){
      const a=tau*(i+random())/92
      make(hairline(a,-1.5+pass*2.6+noise()*1.8),1.6+pass,3.5+random()*(3+pass*2.4),{root:.12,density:.62+.14*pass,columns:1,shade:1+.04*pass})
    }
  }
  // His short sides follow the skull, longest where they meet the top.
  function sides(top=62){
    const comb=(v,p)=>v.set(0,-1,-.62*smooth(p.z,-110,-20)-.1)
    for(let row=0;row<7;row++)for(let i=0;i<58;i++){
      const a=mix(.8,tau-.8,(i+random())/58),low=hairline(a,3),start=Math.asin(low.y),high=Math.asin(T.MathUtils.clamp((top-30)/skull(low),-1,1))
      const e=mix(start,Math.max(start+.1,high),(row+random()*.8)/6.6),n=spread(a,e),up=(row+.5)/7
      const slim=1-.62*smooth(1.5-abs(a>PI?tau-a:a),0,.35)*(1-smooth(row,1,3))
      strand(n,(7+random()*5)*slim,{length:mix(13,31,up),step:5,flow:comb,height:t=>mix(1.1,8.5,up*up)*(1-.5*t)+.8},
        {segments:4,columns:1,root:.4,taper:.9,density:mix(.62,1.05,up),shade:.94})
    }
    // Sideburns and nape break up in single hairs.
    for(let i=0;i<170;i++){
      const s=i%2?1:-1,a=i<120?s*mix(.8,1.3,random()):PI+s*random()*1.05
      strand(hairline(a,random()*7),1.4+random()*2,{length:9+random()*8,step:4,flow:comb,height:()=>1.2},{segments:3,columns:1,root:.2,taper:.95,density:.5})
    }
  }
  // A close layer first: no light may pass between the raised locks.
  const under=(flow)=>{
    for(let j=0;j<9;j++)for(let i=0;i<13;i++){
      const z=mix(-172,8,j/8)+4*noise(),x=mix(-74,74,(i+.5*(j&1))/12.5),y=skullTop(x,z)
      if(y===null||y<34||y<line(abs(Math.atan2(x,z+71)))+4||z>-14)continue
      strand(V(x,y,z).sub(middle).normalize(),21,{length:38,step:7,flow,height:t=>2+2.5*sin(PI*t)},{segments:5,columns:1,taper:.4,from:.13,to:.93,density:1.6,shade:.74})
    }
  }
  const round=p=>(1-.72*smooth(abs(p.x),34,74))*(1-.7*smooth(-p.z,85,150))
  const crownRoots=(rows,cols,make)=>{
    // Back to front, so each lock lies over the roots of the one behind it.
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const z=mix(-165,16,(j+.7*random())/(rows-1)),x=mix(-77,77,(i+random())/cols),y=skullTop(x,Math.min(z,20))
      if(y===null||y<40)continue
      const p=V(x,y,z);if(p.y<line(abs(Math.atan2(p.x,p.z+71)))+1)continue
      make(p.sub(middle).normalize(),V(x,y,z),j/(rows-1))
    }
  }
  // Fine locks on the temples and forehead are planted separately. Their
  // roots follow the irregular scalp edge; the outer layer bends into the cut.
  function edges() {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 53; i++) {
        const t = i / 52,
          g = noise(),
          h = noise(),
          x = 42 + 26 * t,
          y = 58 - 49 * pow(t, 2) + g * 2,
          z = 10 - 38 * pow(t, 2.6)
        const soft = !female ? smooth(t, 0.47, 1) : 0
        const path = [
          [s * (x - 1), y + soft * (3 + 4 * h), z - 6],
          [s * (x + 3), y + 6 + soft * (4 + 3 * g), z + 2],
          [s * (x + 9 + g), y + 14 + h * 3, z - 2],
          [s * (x + 9), y + 19 + g * 4, z - 19],
          [s * (x + 7), y + 16 + g * 6, z - 35],
          [s * (x + 3), y + 10, z - 64]
        ]
        lock(path, 2 + random() * 4, [s * (1 - t), -t, 0], {
          segments: 14,
          columns: 2,
          root: 0.16,
          bow: 0.09,
          density: 0.63 - 0.25 * soft,
          taper: 0.99
        })
      }
      if (!female) {
        for (let i = 0; i < 42; i++) {
          const t = i / 41,
            dy = 9 * noise(),
            x = 61 + 13 * t
          lock(
            [
              [s * (x - 3), 60 - 9 * t, -19 - 39 * t],
              [s * (x + 3), 46 + dy, -16 - 41 * t],
              [s * (x + 3), 27 + dy, -13 - 41 * t],
              [s * (x - 1), 22 + dy, -12 - 41 * t],
              [s * (x - 6), 12 + dy, -14 - 41 * t]
            ],
            3 + random() * 6,
            [0, 0, 1],
            {root: 0.24, bow: 0.11, density: 0.66, segments: 11, columns: 2, taper: 0.98}
          )
        }
      }
    }
  }
  function tendril(s,long){
    for(let i=0;i<9;i++){
      const g=noise(),n=hairline(s*(.98+.16*random()),1+3*random())
      strand(n,1.6+random()*2,{length:long?120+24*g:92+20*g,step:6,loose:true,
        flow:(v,p,_,t)=>v.set(s*(.12+.3*sin(t*5+g)),-1,mix(-.25,.12,t)+.22*g),height:t=>1.5+5*sin(PI*t*.7)},{root:.25,taper:.97,density:.5,columns:1,segments:16})
    }
  }
  // Hold a tie just off the skull and carry the loose length along with it.
  function tied(x,y,z,off){
    const at=onScalp(V(x,y,z).normalize(),off)
    measured=true;gather(at.toArray());measured=false
    return (origin,points)=>points.map(p=>V(p[0]-origin[0],p[1]-origin[1],p[2]-origin[2]).add(at))
  }
  function tail() {
    const hang=tied(0,.36,-.93,9),from=[0,83,-165]
    measured=true
    fan(hang(from,[
        [0, 74, -152],[0,84,-166],[1,92,-186],
        [3, 79, -205],
        [8, 35, -216],
        [6, -29, -214],
        [-5, -86, -207],
        [-11, -161, -197],
        [6, -236, -206]
      ]).map(p=>p.toArray()),30,[1,0,0],30,{keep:true,spread:12,segments:33,from:.06})
    // A few turns of hair cover the elastic.
    const centre=hang(from,[[0,87,-174]])[0]
    for(let i=0;i<9;i++){
      const path=[],r=13+2*random(),shift=(i-4)*1.6
      for(let k=0;k<=10;k++){const a=k/10*tau*1.05+i;path.push([centre.x+r*cos(a),centre.y+r*sin(a)*.8+shift*.6,centre.z-shift+r*sin(a)*.35])}
      lock(path,6,[0,.4,-1],{segments:14,columns:1,root:.9,taper:.2,from:.13,to:.7,density:1.4,shade:.85})
    }
    tendril(-1, 0)
    tendril(1, 1)
    measured=false
  }
  function braid() {
    const tie=onScalp(V(-.33,-.5,-.8).normalize(),7)
    measured=true
    gather(tie.toArray())
    fan(
      [
        [tie.x+6,tie.y+5,tie.z+7],
        [tie.x-16,tie.y-16,tie.z-4],
        [-74, -88, -92],
        [-86, -112, -32],
        [-95, -135, 23],
        [-93, -156, 48],
        [-93, -189, 54]
      ],
      41,
      [1, 0, 0],
      18,
      {spread: 15}
    )
    for (let i = 0; i < 3; i++) {
      const path = []
      for (let j = 0; j <= 36; j++) {
        const t = j / 36,
          a = t * PI * 6 + (tau * i) / 3
        path.push([-94 + 10 * sin(a) * (1 - 0.48 * t) + t * 29, -141 - t * 178, 36 + t * 68 + 8 * sin(a * 2)])
      }
      fan(path, 20, [1, 0, 0], 6, {spread: 3, segments: 69, taper: 0.4, shade: 1.25, bow: 0.28})
    }
    fan(
      [
        [-65, -300, 96],
        [-66, -322, 101],
        [-61, -350, 105],
        [-67, -376, 108]
      ],
      20,
      [1, 0, 0],
      9,
      {spread: 7}
    )
    // A side-swept fringe that lies on the brow and joins the plait.
    for(let pass=0;pass<2;pass++)for(let i=0;i<34;i++){
      const n=hairline(mix(.42,-.62,(i+random())/34),2+pass*3+3*random()),g=noise()
      strand(n,5+random()*7,{length:148+14*g,step:7,flow:(v,p)=>{const k=smooth(-p.x,38,80);v.set(mix(-1,-.1,k),mix(-.12,-.75,k),mix(.02,-1,k))},
        height:t=>1.5+(6+pass*2.5+2*g)*sin(PI*Math.min(1,t*.85))},{root:.2,taper:.8,from:.05,columns:2,segments:15,density:.85})
    }
    tendril(1, 1)
  }
  function fade() {
    // Lay overlapping fine strands along the skull. Let the scalp pigment
    // show through increasingly towards the nape, leaving the ears clear.
    for (let i = 0; i < 152; i++) {
      const a = 1.07 + ((tau - 2.14) * i) / 151,
        x = sin(a),
        z = cos(a),
        f = abs(x),
        j = noise() * 2
      const end = 4 - 51 * smooth(1 - f, 0.025, 0.51) + noise() * 8
      const path = [
        [x * 42, 88, -75 + z * 60],
        [x * 66, 75, -76 + z * 84],
        [x * 77, 53, -76 + z * 94],
        [x * (78 + j), 28, -76 + z * (98 + j)],
        [x * (74 + j), 12 + noise() * 8, -76 + z * 99],
        [x * 70, end, -77 + z * 90]
      ]
      lock(path, 8 + random() * 7, [z, 0, -x], {segments: 15, columns: 2, density: 0.81, taper: 0.86, bow: -0.068})
    }
    for (let i = 0; i < 56; i++) {
      const a = PI * (i / 55 - 0.5),
        x = sin(a),
        z = cos(a),
        f = noise() * 2
      lock(
        [
          [x * 21, 103, -72 - z * 20],
          [x * 46, 111 + f, -76 - z * 46],
          [x * 65, 84 + f, -79 - z * 75],
          [x * 81, 46 + f, -78 - z * 98],
          [x * 75, 19 + noise() * 8, -73 - z * 99],
          [x * 64, -18, -73 - z * 93]
        ],
        15 + random() * 9,
        [z, 0, x],
        {segments: 16, twist: noise() * 0.41, bow: 0.1, taper: 0.89}
      )
    }
  }
  function crop() {
    fade()
    // The short top lifts off the forehead, arcs across the part, then
    // turns towards the crown. Independently offset tips break the silhouette.
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 51; i++) {
        const t = i / 25 - 1,
          f = t * t,
          z = 15 - j * 19,
          u = Math.sin(t * 8 + j) * 4,
          g = noise() * 4
        const y = 63 - 27 * f + 44 * sin(j * 0.52),
          h = 4 * noise(),
          s = 1 - f
        const path = [
          [65 * t, y + g, z - 38 * f - 7],
          [66 * t + 2, y + 11, z - 36 * f + 1],
          [68 * t + 8 * s, 87 - 43 * f + u + 5 * j, z - 30 * f + 6],
          [68 * t + 14 * s, 103 - 44 * f + u + h + 3 * j, z - 21 * f - 3],
          [68 * t + 18 * s + g, 115 - 44 * f + u + h + 2 * j, z - 17 * f - 22],
          [67 * t + 24 * s + g, 120 - 48 * f + u + h, z - 46],
          [61 * t + 24 * s + g, 109 - 52 * f + h, z - 64],
          [56 * t + 18 * s, 91 - 48 * f, z - 78]
        ]
        lock(path, 5 + random() * 10, [1, -t * 0.72, -t * 0.47], {
          segments: 19,
          columns: 2,
          density: 1,
          taper: 0.98,
          twist: noise() * 0.5,
          bow: 0.11,
          root: 0.22
        })
      }
    for (let i = 0; i < 93; i++) {
      const t = i / 46 - 1,
        u = sin(t * 8),
        f = t * t,
        g = 5 * noise(),
        h = 5 * noise(),
        s = 1 - f
      lock(
        [
          [65 * t, 60 - 22 * f + g, 16 - 33 * f],
          [66 * t + 3 * s, 72 - 31 * f, 24 - 38 * f],
          [67 * t + 9 * s + g, 88 - 37 * f + u * 5 + h, 25 - 39 * f],
          [67 * t + 19 * s + g, 100 - 38 * f + h, 13 - 32 * f],
          [66 * t + 32 * s, 107 - 41 * f + h, -8],
          [63 * t + 37 * s, 103 - 43 * f, -29],
          [61 * t + 27 * s, 86 - 41 * f, -38]
        ],
        3 + random() * 8,
        [1, -t * 0.7, -t * 0.5],
        {segments: 18, columns: 2, density: 0.73, twist: noise() * 0.7, taper: 0.99, root: 0.19}
      )
    }
    for (let i = 0; i < 33; i++) {
      const x = 19 * noise(),
        h = noise() * 6
      lock(
        [
          [x, 65, 13],
          [x + 4, 78, 27],
          [x + 18, 92 + h, 28],
          [x + 31, 99 + h, 21],
          [Math.min(59, x + 39), 90 + h, 8],
          [Math.min(60, x + 42), 74 + h, -5]
        ],
        6,
        [0, 1, 0],
        {segments: 17, columns: 2, density: 0.54, twist: 1.4, taper: 0.98}
      )
    }
  }
  // Short side parting: low on his left, combed across with a little lift.
  function parting(){
    sides(66)
    under((v,p)=>v.set(p.x>40?.8:-1,-.3*smooth(abs(p.x),40,70),-.35))
    const px=z=>43-10*smooth(-z,40,140)
    const over=(v,p)=>{const f=smooth(p.z,-55,14),s=p.x>px(p.z)?1:-1
      if(s>0)v.set(.7,-.6,-.5)
      else v.set(-1,.08*f-.4*smooth(-p.x,40,72),mix(-.62,-.16,f)-.5*smooth(-p.x,34,66))}
    crownRoots(11,17,(n,p,f)=>{
      const front=smooth(p.z,-40,14),near=p.x>px(p.z)?0:smooth(px(p.z)-p.x,0,34),g=noise()
      strand(n,11+random()*7,{length:near||p.x<px(p.z)?mix(46,68,front)+6*g:26,step:6,flow:over,
        height:t=>3+(6+11*front)*round(p)*sin(PI*Math.min(1,.18+t*.82))*(.45+.55*near)+2*g*t},{root:.42,taper:.8,segments:9,density:1.12,shade:.92+.1*f})
    })
    // The front rises out of the hairline before it turns across.
    for(let pass=0;pass<3;pass++)for(let i=0;i<46;i++){
      const a=mix(-.74,.6,(i+random())/46),n=hairline(a,pass*4+noise()*2),p=onScalp(n),g=noise()
      if(p.x>px(p.z)-2&&pass)continue
      strand(n,4+random()*(4+pass),{length:56+pass*7+7*g,step:6,flow:(v,q,_,t)=>{v.set(-.85,.55*(1-smooth(t,.05,.35)),mix(.1,-.75,smooth(t,.05,.6)))},
        height:t=>1+(11+pass*3+2*g)*sin(PI*Math.min(1,t*.8))},{root:.16,taper:.9,segments:10,columns:1,density:.7+.13*pass,shade:1.02})
    }
  }
  // A longer top pushed forward and to the side in uneven, pointed pieces.
  function textured(){
    sides(64)
    under((v,p)=>v.set(-.4+p.x*.012,-.2,p.z<-105?-.8:.7))
    crownRoots(12,16,(n,p,f)=>{
      const g=noise(),piece=sin(p.x*.13+p.z*.045)*.6+.5*g,front=smooth(p.z,-60,10)
      strand(n,9+random()*7,{length:mix(38,55,front)+9*g,step:5,stiff:.5,
        flow:(v,q,_,t)=>v.set(-.42+piece*.8,.15-.5*t*front,mix(.25,.95,front)+(p.z<-105?-1.1:0)),
        height:t=>3+(8+7*random0(p)+4*front)*round(p)*sin(PI*Math.min(1,.12+t*.86))},{root:.48,taper:.95,segments:9,density:1.08,shade:.9+.16*random()})
    })
    // The fringe ends at different heights on the upper forehead.
    for(let i=0;i<64;i++){
      const a=mix(-.72,.72,(i+random())/64),n=hairline(a,7+random()*9),g=noise()
      const lean=-.35+.75*sin(a*7+.6)+.3*g
      strand(n,4+random()*6,{length:27+9*random(),step:4,flow:(v,q,_,t)=>v.set(lean,mix(.35,-.9,smooth(t,.1,.7)),mix(.8,.12,t)),
        height:t=>5+6*sin(PI*Math.min(1,.2+t*.9))},{root:.4,taper:.98,segments:7,columns:1,density:.92,shade:1.05})
    }
  }
  const random0=p=>.5+.5*sin(p.x*.21+1.7*sin(p.z*.09))
  // Loose curls: narrow locks wind round their own line in shared clumps.
  function curls(){
    sides(62)
    under((v,p)=>v.set(p.x*.02,-.2,p.z<-90?-.8:.6))
    const place=(n,p,front,small=0)=>{
      const clump=sin(p.x*.17+sin(p.z*.11)*2)*PI,hand=clump>0?1:-1,g=noise(),r=(4.6+1.8*random())*(1-.25*small),turns=1.15+.5*random()
      const {points,normals}=grow(n,{length:36+9*g+6*front,step:3.6,stiff:.5,
        flow:(v,q)=>v.set(.75*sin(clump)+p.x*.011,.25,.55*cos(clump)+.42*front-.35*(1-front)),
        height:t=>3+(8+5*random0(p)+4*front)*round(p)*sin(PI*Math.min(1,.15+.8*t))})
      const axis=V(),side=V()
      const wound=points.map((q,k)=>{
        const t=k/(points.length-1),a=clump+hand*t*tau*turns,rr=r*smooth(t,0,.3)*(1+.25*t)
        axis.copy(points[Math.min(k+1,points.length-1)]).sub(points[Math.max(0,k-1)]).normalize();side.crossVectors(normals[k],axis)
        return q.clone().addScaledVector(side,rr*cos(a)).addScaledVector(normals[k],rr*(1+sin(a))*.8)
      })
      lock(wound,6.5+random()*4.5,[1,0,0],{normals,columns:1,segments:13,root:.55,taper:.75,bow:.2,density:1.12,shade:.82+.34*random()})
    }
    crownRoots(15,22,(n,p,f)=>place(n,p,smooth(p.z,-50,10)))
    for(let i=0;i<54;i++){
      const n=hairline(mix(-.8,.8,(i+random())/54),2+random()*8);place(n,onScalp(n),1,1)
    }
  }
  function knot() {
    tied(0,.36,-.93,6)
    const shift=onScalp(V(0,.36,-.93).normalize(),18).sub(V(0,90,-166))
    measured=true
    for (let i = 0; i < 45; i++) {
      const path = [],
        angle = (i * tau) / 45,
        r = 31 + noise() * 7
      for (let j = 0; j <= 12; j++) {
        const t = j / 12,
          a = t * tau,
          swirl = angle + t * 1.1
        path.push([
          r * cos(a) * cos(swirl) + 11 * sin(swirl),
          106 + shift.y + 34 * sin(a) + 5 * cos(swirl),
          -157 + shift.z + r * cos(a) * sin(swirl)
        ])
      }
      lock(path, 21, [1, 0, 0], {segments: 24, twist: 2, taper: 0.62})
    }
  }
  if(style===4)knot()
  else if(female){
    if(style===1)braid()
    else if(style===2)tail()
    else{measured=true;parted(style===3)}
  }else if(style===0){edges();crop()}
  else{measured=true;[parting,curls,textured][style-1]()}
  if (!female && style === 0) {
    for (let i = 0; i < 54; i++) {
      const x = noise() * 51,
        t = x / 51,
        f = 1 - t * t,
        j = noise() * 6
      lock(
        [
          [x, 54 + 9 * f, 3 + 13 * f],
          [x + 3 * f, 68 + 4 * f + j, 7 + 15 * f],
          [x + 13 * f, 77 + 16 * f + j, 8 + 20 * f],
          [x + 28 * f, 86 + 23 * f + j, 1 + 22 * f],
          [x + 37 * f, 91 + 26 * f + j, -13],
          [x + 39 * f, 79 + 32 * f + j, -37]
        ],
        2 + random() * 5,
        [0.7, -0.45, 0.3],
        {columns: 2, segments: 19, density: 0.57, shade: 1.23, twist: 0.9, taper: 0.99}
      )
    }
  }
  if(!female&&style===0){
    // Short temple strands break up the painted sideburn and the angular
    // silhouette of the old scalp. Avoid the ear and the lens arms.
    for(const sign of [-1,1])for(let i=0;i<85;i++){
      const t=random(),z=-26-118*t,w=sin(t*PI),j=3*noise(),x=sign*(77+7*w+j)*(1-.2*smooth(t,.5,1))
      lock([[x*.72,80+j,z+6],[x*.91,60+j,z+4],[x,33+j,z],[x*.99,14+j,z-4],[x*.94,3+noise()*11,z-9]],
        4+random()*4,[0,0,1],{segments:12,columns:2,density:.68,taper:.99,twist:noise()*.57})
    }
  }
  // A broken line of tapered baby hairs around his fringe and temples.
  if(!female&&style===0)for(let i=0;i<92;i++){
    const x=noise()*57,s=x<0?-1:1
    const y=57-6*(x/55)**2+noise()*3,z=17-12*(x/57)**2
    lock([[x,y,z-7],[x+s*3,y+4,z+2],[x+s*8,y+10,z+5],[x+s*15,y+18,z-2]],
      1.1+random()*1.7,[1,0,-s*.22],{columns:1,segments:9,density:.36,root:.12,taper:.96})
  }
  const geo = new T.BufferGeometry()
  for (const [k, a, n] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['bundle', attr, 3],
    ['flow', flow, 3],
    ['skinWeight', weights, 4]
  ])
    geo.setAttribute(k, new T.Float32BufferAttribute(a, n))
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  const indices = quads.flatMap(([a, b, c, d]) => [a, b, c, a, c, d])
  geo.setIndex(indices)
  geo.computeVertexNormals()
  cuts.set(key,geo)
  return geo
}
return geometry
}
