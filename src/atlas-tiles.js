import {perimeter} from './survey.js'
// A 320px print spans 4 km at level zero and 32 m at level seven.
// No triangulation, scene objects or reads from the 3D renderer. The same
// cooperative queue works on file: URLs and browsers without OffscreenCanvas.
const size=320,bleed=3,span=l=>4096/2**l
const ink='#382218',paper='#e9dcbc',lane='#fff7df'
function sheet(w){
  const el=document.createElement('canvas')
  el.width=el.height=w
  return el
}
function texture(col,line,wave){
  const tile=sheet(10),g=tile.getContext('2d')
  g.fillStyle=col;g.fillRect(0,0,10,10);g.strokeStyle=line
  g.beginPath()
  if(wave){g.moveTo(0,5);g.quadraticCurveTo(2.5,2,5,5);g.quadraticCurveTo(7.5,8,10,5)}
  else{g.moveTo(0,10);g.lineTo(10,0)}
  g.stroke();return tile
}
export function prints(data,invalidate){
  const {nodes,roads,shapes,bounds:[west,north,east,south],xy,start,kind}=data
  const water=texture('#91b8b4','#266281',true),leaf=texture('#b6bd80','#647941')
  const grain=sheet(160),g=grain.getContext('2d')
  let seed=41
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<2850;i++){
    g.fillStyle=i%3?'#7a42131b':'#fff9e855'
    g.fillRect(rnd()*160,rnd()*160,.5+rnd()*2.4,.4+rnd()*.9)
  }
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
  // A translucent wash centred on each real roof replaces the regular
  // 64 m grid at overview scale. Composite this layer only once.
  const wash=sheet(1024),tone=wash.getContext('2d'),spanX=Math.max(12288,east-west)
  const frame=new Path2D()
  for(const p of perimeter(data))frame.lineTo(...p)
  frame.closePath()
  const boxes=new Int16Array(data.count*4)
  tone.scale(1024/spanX,1/12);tone.translate(-west,-north)
  tone.fillStyle='#ab583332'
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
  function* print({l,x,z,w}){
    const el=sheet(size+2*bleed),ctx=el.getContext('2d',{alpha:false}),k=size/w
    ctx.fillStyle=paper;ctx.fillRect(0,0,el.width,el.height)
    ctx.translate(bleed,bleed)
    const pattern=tile=>{
      const p=ctx.createPattern(tile,'repeat')
      p.setTransform(new DOMMatrix().scale(1/k));return p
    }
    ctx.scale(k,k);ctx.translate(-x,-z)
    ctx.lineJoin=ctx.lineCap='round'
    function line(path,col,width){
      ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke(path)
    }
    const pad=28+bleed/k,left=x-pad,top=z-pad,right=x+w+pad,bottom=z+w+pad
    if(l<2)ctx.drawImage(wash,west,north,spanX,12288)
    // Hill contours, centred on the great stupa.
    if(left<-1550&&right>-2110&&top<-750&&bottom>-1240){
      for(let i=9;i>0;i--){
        const p=new Path2D()
        p.ellipse(-1835,-990,45+22*i,35+16*i,.32,0,2*Math.PI)
        ctx.fillStyle=i===9?'#bbc187':'#73915518';ctx.fill(p);line(p,'#758352',.85/k)
      }
    }
    const green=pattern(leaf),blue=pattern(water)
    let n=0
    for(const {path,k:type,area} of nearby('land',left,top,right,bottom)){
      if(area*k*k<5&&type!==1)continue
      ctx.fillStyle=type===1?blue:green;ctx.fill(path)
      line(path,type===1?'#325a71':'#536831',(type===1?1.35:.7)/k)
      if(!(++n%32))yield
    }
    if(l>=2){
      const detailed=l>=4
      const house=(r,a,b,red)=>{
        ctx.beginPath()
        for(let i=a;i<b;i+=2)ctx.lineTo(r[i]/10,r[i+1]/10)
        ctx.closePath()
        if(detailed){ctx.translate(.72/k,.95/k);ctx.fillStyle=ink;ctx.fill();ctx.translate(-.72/k,-.95/k)}
        ctx.fillStyle=red?'#b4553a':detailed?'#cfae78':'#c69765';ctx.fill()
        if(detailed||l===3){ctx.strokeStyle=ink;ctx.lineWidth=(detailed?.85:.58)/k;ctx.stroke()}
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
      line(runway,'#aeae7c',156);line(runway,'#3c3533',Math.max(46,4/k))
      ctx.setLineDash([34,24]);line(runway,lane,Math.max(1.6,1/k));ctx.setLineDash([]);ctx.lineCap='round'
    }
    const ways=[],ring=[],closed=[]
    for(const r of nearby(l<2?'major':'roads',left,top,right,bottom)){
      if(r.ring)ring.push(r)
      else if(l<2&&r.k<2||l===2&&r.k===0)continue
      else if(r.open)ways.push(r)
      else if(l>=3)closed.push(r)
    }
    for(const group of [ways,ring]){
      for(const outline of [true,false])for(const r of group){
        const width=Math.max(r.w*.94,(r.ring?4:r.k===3?2.8:r.k===2?1.55:1.2)/k)
        line(r.path,outline?ink:r.ring?'#f9cd70':lane,width+(outline?(r.ring?3:l<3?1:1.7)/k:0))
        if(!(++n%48))yield
      }
    }
    for(const r of ring)line(r.path,'#8e361c',1.2/k)
    ctx.setLineDash([2.5,3.5])
    for(const r of closed)line(r.path,'#963526',1.1/k)
    ctx.setLineDash([])
    ctx.fillStyle=pattern(grain);ctx.fillRect(left,top,w+2*pad,w+2*pad)
    return el
  }

  const cache=new Map(),bases=new Map(),queue=new Map()
  let building=prepare(),job,scheduled=false,requested=new Set(),peak=0
  function tiles(l,x,z,X,Z,fn){
    const w=span(l)
    for(let i=Math.floor(Math.max(west,x)/w);i*w<Math.min(east,X);i++)
      for(let j=Math.floor(Math.max(north,z)/w);j*w<Math.min(south,Z);j++)
        if(!data.wing||i*w<data.wing[0]||j*w<data.wing[2]&&(j+1)*w>data.wing[1])fn({l,x:i*w,z:j*w,w,id:l+':'+i+':'+j})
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
      if(requested.has(id)||id.startsWith('0:'))changed=true
      while(cache.size>104){
        const old=cache.size
        for(const k of cache.keys())if(!k.startsWith('0:')&&!requested.has(k)){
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
      for(const outline of [true,false])for(const r of ways){
        if(!r.open)continue
        ctx.strokeStyle=outline?ink:r.ring?'#f9cd70':lane
        ctx.lineWidth=Math.max(r.w*.94,(r.ring?4:1.5)/k)+(outline?(r.ring?3:1)/k:0)
        ctx.stroke(r.path)
      }
    }
    for(const t of list){
      const src=cache.get(t.id),extra=.55/k
      if(src)ctx.drawImage(src,bleed,bleed,size+extra*size/w,size+extra*size/w,t.x,t.z,w+extra,w+extra)
    }
    ctx.restore()
  }
  return {paint,nearby,stats:()=>({pending:queue.size,tiles:cache.size,peak,ready:!building&&!bases.size})}
}
