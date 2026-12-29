import {perimeter} from './survey.js'
// The valley as a flat map. A 320px print spans 4 km at level zero and 32 m at level seven.
// No triangulation, scene objects or reads from the 3D renderer. The same
// cooperative queue works on file: URLs and browsers without OffscreenCanvas.
const size=320,bleed=3,span=l=>4096/2**l
// Streets by importance: the busier, the lighter and the wider. Houses are only just there.
export const night={id:'n',ground:'#251d18',town:'#66503b',house:'#32281f',notable:'#46372a',water:'#2c6076',green:'#3a5230',wood:'#30462b',field:'#343d27',pitch:'#48663a',
  path:'#5a4a3c',lane:'#93806a',street:'#b5a186',main:'#dec9a0',ring:'#f4e3bb',shut:'#4b3e32',runway:'#57493b',apron:'#33291f',beyond:'#17110e'}
export const day={id:'d',ground:'#e9dcc0',town:'#c4ab7f',house:'#d9c9a8',notable:'#c9b288',water:'#86b9cb',green:'#afc587',wood:'#9db777',field:'#cdd3a0',pitch:'#95b46c',
  path:'#f1e7d0',lane:'#f8f1e0',street:'#fffaf0',main:'#ffffff',ring:'#ffffff',edge:'#957a52',shut:'#d2c19e',runway:'#bfb196',apron:'#ddcfb0',beyond:'#d6c6a3'}
// Least width in print pixels of a road of this rank, by level.
const wide=(v,l)=>[.8,l<4?.8:1.3,l<2?.9:l<4?1.5:2.2,l<2?1.5:2.6,l<2?2.2:3.4][v]
function sheet(w){
  const el=document.createElement('canvas')
  el.width=el.height=w
  return el
}
export function prints(data,invalidate,ink=night){
  const {nodes,roads,shapes,bounds:[west,north,east,south],xy,start,kind}=data
  // Bucket whole paths rather than chopping at tile edges: dashes, bends
  // and the two press passes on the Ring Road meet on the adjoining prints.
  const grid=new Map(),key=(i,j)=>i*256+j,cell=x=>Math.floor(x/256)
  function insert(a,b,c,d,type,value){
    for(let i=cell(a);i<=cell(c);i++)for(let j=cell(b);j<=cell(d);j++){
      const k=key(i,j)
      if(!grid.has(k))grid.set(k,{roads:[],land:[],houses:[],named:[],major:[]})
      grid.get(k)[type].push(value)
    }
  }
  // From far away the houses are one soft tone, stronger where they stand closer.
  const wash=sheet(1024),tone=wash.getContext('2d'),spanX=Math.max(12288,east-west)
  const frame=new Path2D()
  for(const p of perimeter(data))frame.lineTo(...p)
  frame.closePath()
  const boxes=new Int16Array(data.count*4)
  tone.scale(1024/spanX,1/12);tone.translate(-west,-north)
  tone.fillStyle='#ffffff24'
  const towns=new Map()
  function town(ink){
    let el=towns.get(ink)
    if(!el){
      el=sheet(192);const g=el.getContext('2d')
      g.imageSmoothingQuality='high';g.drawImage(wash,0,0,192,192)
      g.globalCompositeOperation='source-in';g.fillStyle=ink.town;g.fillRect(0,0,192,192);towns.set(ink,el)
    }
    return el
  }
  function* prepare(){
    for(let n=0;n<roads.length;n++){
      const [w,name,k,ids,open]=roads[n],path=new Path2D()
      let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity
      for(const id of ids){
        const [x,z]=nodes[id]
        a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)
        path.lineTo(x,z)
      }
      const road={w,name,k,ids,open,path,ring:name==='Ring Road',extent:Math.hypot(c-a,d-b)}
      insert(a,b,c,d,'roads',road)
      if(k>=2||road.ring)insert(a,b,c,d,'major',road)
      else if(name&&open)insert(a,b,c,d,'named',road)
      if(!(n%32))yield
    }
    for(const [k,r] of shapes){
      let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity
      const path=new Path2D()
      for(let i=0;i<r.length;i+=2){
        const x=r[i]/10,z=r[i+1]/10
        path.lineTo(x,z);a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)
      }
      path.closePath();insert(a,b,c,d,'land',{path,k,area:(c-a)*(d-b)})
      yield
    }
    // Valley.range indexes a house just once. Include every cell touched
    // by the actual polygon so long roofs survive high-zoom tile boundaries.
    for(let n=0;n<data.count;n++){
      let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity
      for(let i=start[n]*2;i<start[n+1]*2;i+=2){
        const x=xy[i]/10,z=xy[i+1]/10
        a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)
      }
      insert(a,b,c,d,'houses',n)
      boxes[n*4]=Math.floor(a);boxes[n*4+1]=Math.floor(b)
      boxes[n*4+2]=Math.ceil(c);boxes[n*4+3]=Math.ceil(d)
      const w=Math.max(c-a,24),h=Math.max(d-b,24)
      tone.fillRect((a+c-w)/2,(b+d-h)/2,w,h)
      if(!(n%128))yield
    }
  }
  function nearby(type,x,z,X,Z){
    const out=new Set()
    for(let i=cell(x);i<=cell(X);i++)for(let j=cell(z);j<=cell(Z);j++){
      const list=grid.get(key(i,j))?.[type]
      if(list)for(const v of list)out.add(v)
    }
    return out
  }
  function* print({l,x,z,w,ink}){
    const el=sheet(size+2*bleed),ctx=el.getContext('2d',{alpha:false}),k=size/w
    ctx.fillStyle=ink.ground;ctx.fillRect(0,0,el.width,el.height)
    ctx.translate(bleed,bleed)
    ctx.scale(k,k);ctx.translate(-x,-z)
    ctx.lineJoin=ctx.lineCap='round'
    function line(path,col,width){
      ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke(path)
    }
    const pad=28+bleed/k,left=x-pad,top=z-pad,right=x+w+pad,bottom=z+w+pad
    if(l<3){ctx.globalAlpha=l<2?1:.6;ctx.drawImage(town(ink),west,north,spanX,12288);ctx.globalAlpha=1}
    let n=0
    for(const {path,k:type,area} of nearby('land',left,top,right,bottom)){
      if(area*k*k<5&&type!==1)continue
      ctx.fillStyle=[ink.green,ink.water,ink.wood,ink.field,ink.pitch][type]??ink.green;ctx.fill(path)
      if(type===1)line(path,ink.water,1.2/k)
      if(!(++n%32))yield
    }
    if(l>=3){
      const house=(r,a,b,notable)=>{
        ctx.beginPath()
        for(let i=a;i<b;i+=2)ctx.lineTo(r[i]/10,r[i+1]/10)
        ctx.closePath();ctx.fillStyle=notable?ink.notable:ink.house;ctx.fill()
        // A hair of ground between neighbours, once there is room for one.
        if(l>=5){ctx.strokeStyle=ink.ground;ctx.lineWidth=.9/k;ctx.stroke()}
      }
      for(const id of nearby('houses',x-5,z-5,x+w+5,z+w+5)){
        const b=id*4
        if(boxes[b]>right||boxes[b+2]<left||boxes[b+1]>bottom||boxes[b+3]<top)continue
        house(xy,start[id]*2,start[id+1]*2,(kind[id]&12)&&!(kind[id]&3))
        if(!(++n%48))yield
      }
      for(const [ring] of data.extras())house(ring,0,ring.length,false)
    }
    if(left<5570&&right>4220&&top<2760&&bottom>-420){
      const runway=new Path2D()
      runway.moveTo(5519.31,-366.99);runway.lineTo(4273.51,2706.85)
      ctx.lineCap='butt'
      line(runway,ink.apron,156);line(runway,ink.runway,Math.max(46,4/k));ctx.lineCap='round'
    }
    const rank=r=>r.ring?4:r.k,layers=[[],[],[],[],[]],closed=[]
    for(const r of nearby(l<2?'major':'roads',left,top,right,bottom)){
      const v=rank(r)
      if(l<2&&v<2||l===2&&v===0)continue
      if(r.open)layers[v].push(r)
      else if(l>=4)closed.push(r)
    }
    for(const r of closed)line(r.path,ink.shut,1.1/k)
    // On light paper a road needs a thin edge, drawn under every road.
    if(ink.edge)for(const [v,group] of layers.entries())if(v>(l<4?2:l<5?1:0)){
      for(const r of group)line(r.path,ink.edge,Math.max(r.w*.94,wide(v,l)/k)+(v>2?2.2:1.4)/k)
      yield
    }
    // Small streets first, so that a main road is never cut by its side lanes.
    for(const [v,group] of layers.entries()){
      const colour=v===1&&l<4?ink.path:[ink.path,ink.lane,ink.street,ink.main,ink.ring][v]
      for(const r of group){
        line(r.path,colour,Math.max(r.w*.94,wide(v,l)/k))
        if(!(++n%48))yield
      }
    }
    return el
  }

  const cache=new Map(),bases=new Map(),queue=new Map()
  const inked=new Set([ink]);let building=prepare(),job,scheduled=false,requested=new Set(),peak=0
  const base=id=>id[1]==='0'&&id[2]===':'
  function tiles(l,x,z,X,Z,fn){
    const w=span(l)
    for(let i=Math.floor(Math.max(west,x)/w);i*w<Math.min(east,X);i++)
      for(let j=Math.floor(Math.max(north,z)/w);j*w<Math.min(south,Z);j++)
        if(!data.wing||i*w<data.wing[0]||j*w<data.wing[2]&&(j+1)*w>data.wing[1])fn({l,x:i*w,z:j*w,w,ink,id:ink.id+l+':'+i+':'+j})
  }
  tiles(0,west,north,east,south,t=>bases.set(t.id,t))
  function work(){
    scheduled=false
    const t0=performance.now()
    let changed=false
    do{
      if(building){if(building.next().done)building=null;continue}
      if(!job){
        const t=queue.values().next().value??bases.values().next().value
        if(!t)break
        job={t,gen:print(t)}
      }
      const result=job.gen.next()
      if(!result.done)continue
      const {id}=job.t
      cache.set(id,result.value);job=null
      queue.delete(id);bases.delete(id)
      if(requested.has(id)||base(id))changed=true
      while(cache.size>(inked.size>1?128:104)){
        const old=cache.size
        for(const k of cache.keys())if(!base(k)&&!requested.has(k)){
          cache.get(k).width=0;cache.delete(k);break
        }
        if(cache.size===old)break
      }
    }while(performance.now()-t0<1.25)
    peak=Math.max(peak,performance.now()-t0)
    if(changed)invalidate()
    if(building||queue.size||bases.size||job)schedule()
  }
  function schedule(){if(!scheduled){scheduled=true;setTimeout(work,0)}}
  schedule()
  let view='',list=[]
  // Day and night share the geometry and the cache, so changing over is instant once printed.
  function setInk(next){
    if(next===ink)return
    ink=next;view='';queue.clear()
    if(!inked.has(ink)){inked.add(ink);tiles(0,west,north,east,south,t=>bases.set(t.id,t));schedule()}
  }
  function paint(ctx,cx,cy,at,k,radiusX,radiusY,ratio,mini=false){
    const l=Math.min(7,Math.max(0,Math.ceil(Math.log2(k*ratio*4096/size))))
    const x=at[0]-radiusX/k,z=at[1]-radiusY/k,X=at[0]+radiusX/k,Z=at[1]+radiusY/k
    const w=span(l),v=[l,Math.floor(x/w),Math.floor(z/w),Math.floor(X/w),Math.floor(Z/w)].join()
    if(view!==v){
      view=v;list=[];requested=new Set();queue.clear()
      tiles(l,x,z,X,Z,t=>{list.push(t);requested.add(t.id)})
      const dist=t=>(t.x+w/2-at[0])**2+(t.z+w/2-at[1])**2
      list.sort((a,b)=>dist(a)-dist(b))
      for(const t of list){
        const hit=cache.get(t.id)
        if(!hit)queue.set(t.id,t)
        else{cache.delete(t.id);cache.set(t.id,hit)}
      }
      if(queue.size)schedule()
    }
    ctx.save();ctx.translate(cx,cy);ctx.scale(k,k);ctx.translate(-at[0],-at[1])
    ctx.clip(frame)
    // Draw an interim vector street skeleton while the ink layers print.
    // Never enlarge the overview bitmap into a blurry street-level view.
    if(queue.size&&!mini){
      ctx.lineJoin=ctx.lineCap='round'
      const ways=nearby(l<4?'major':'roads',x,z,X,Z)
      for(const r of ways){
        if(!r.open)continue
        const v=r.ring?4:r.k
        ctx.strokeStyle=[ink.path,ink.lane,ink.street,ink.main,ink.ring][v]
        ctx.lineWidth=Math.max(r.w*.94,wide(v,l)/k);ctx.stroke(r.path)
      }
    }
    for(const t of list){
      const src=cache.get(t.id),extra=.55/k
      if(src)ctx.drawImage(src,bleed,bleed,size+extra*size/w,size+extra*size/w,t.x,t.z,w+extra,w+extra)
    }
    // The survey ends softly, not with a cut.
    if(!mini&&k<.2){
      ctx.strokeStyle=ink.beyond;ctx.lineJoin='miter'
      for(let n=16;n;n--){ctx.globalAlpha=.05+.2/n;ctx.lineWidth=n*6.5/k*Math.min(1,k*14);ctx.stroke(frame)}
    }
    ctx.restore()
  }
  return {paint,nearby,get ink(){return ink},set ink(v){setInk(v)},stats:()=>({pending:queue.size,tiles:cache.size,peak,ready:!building&&!bases.size})}
}
