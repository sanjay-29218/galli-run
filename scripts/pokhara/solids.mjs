// sh scripts/pokhara/run scripts/pokhara/solids.mjs [--write|--check] [--list] [place,place]
// What the hand-built places draw at the height of a body but never named as solid: railings,
// tree guards, posts, planters, glass. One narrow box each → data/pokhara/solids.js.
// Kept open: mapped lanes, doors people stand behind, and everything that could be reached before.
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
// Off before anything loads the places: the bake must not see its own boxes.
globalThis.SOLIDS=false
await import('../ground.mjs')
const {valley}=await import('../load.mjs')
const {Batch}=await import('../../src/batch.js'),{places}=await import('../../src/places/index.js'),{cityIndex}=await import('../../src/spatial.js')
const {greenery}=await import('../../src/greenery.js'),{streetObstacles}=await import('../../src/streets.js'),catalogue=await import('../../src/pokhara/places/index.js')
const args=process.argv.slice(2),only=args.find(a=>!a.startsWith('--'))?.split(','),listing=args.includes('--list')
const data=valley(),index=cityIndex(data,places),green=greenery(data,index)
const G=.25,key=(i,j)=>(i+80000)*200000+j+100000,un=k=>[Math.floor(k/200000)-80000,k%200000-100000]
const out={},cut=[]
let boxes=0
for(const [name,p] of Object.entries(catalogue)){
  if(only&&!only.includes(name))continue
  const floor=new Map(),cells=new Map()
  // Lowest and highest ground around a point: a railing stands on the upper one.
  const under=(i,j)=>{
    const k=key(i,j);let f=floor.get(k)
    if(!f){
      const h=[[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]].map(([u,v])=>index.raised(i*G+u,j*G+v,0)??0),hi=Math.max(...h)
      floor.set(k,f=hi-Math.min(...h)>.42?hi:h[0])
    }
    return f
  }
  for(const part of p.sections??[p]){
    const b=new Batch();part.draw(b,true)
    const a=b.data.buffer
    for(let i=0;i<b.data.length;i+=30){
      const lo=Math.min(a[i+1],a[i+11],a[i+21]),hi=Math.max(a[i+1],a[i+11],a[i+21])
      if(hi<-1||lo>60)continue
      for(let h=Math.ceil(lo*5)/5;h<hi;h+=.2){
        let x,z
        for(let j=i;j<i+30;j+=10){
          const k=j===i+20?i:j+10
          if((a[j+1]>h)===(a[k+1]>h))continue
          const t=(h-a[j+1])/(a[k+1]-a[j+1]),u=a[j]+(a[k]-a[j])*t,v=a[j+2]+(a[k+2]-a[j+2])*t
          if(x===undefined){x=u;z=v;continue}
          const n=Math.ceil(Math.hypot(x-u,z-v)*8)||1
          for(let m=0;m<=n;m++){
            const X=x+(u-x)*m/n,Z=z+(v-z)*m/n,I=Math.round(X/G),J=Math.round(Z/G),y=h-under(I,J)
            if(y<.42||y>1.62)continue
            const id=key(I,J),c=cells.get(id)??[0,1e9,-1e9,1e9,-1e9]
            c[0]|=1<<Math.floor((y-.42)/.2);c[1]=Math.min(c[1],X);c[2]=Math.max(c[2],X);c[3]=Math.min(c[3],Z);c[4]=Math.max(c[4],Z)
            cells.set(id,c)
          }
        }
      }
    }
  }
  const people=[...p.visitors??[],...(p.sections??[]).flatMap(s=>s.visitors??[])].map(v=>[v.x,v.z]),stops=p.stops??[]
  const miss=new Map()
  for(const [id,c] of cells){
    // Something to run into: at least 40 cm of it, starting below the chest.
    const m=c[0];let n=0;for(let k=0;k<6;k++)n+=m>>k&1
    if(n<2||!(m&7))continue
    const x=(c[1]+c[2])/2,z=(c[3]+c[4])/2
    if(index.inside(x,z,.12))continue
    // The way down into a cave stays as open as it was dug.
    if(index.deep.some(d=>d.floor?.(x,z,0)<-.4))continue
    if(p.cave&&[[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]].some(([u,v])=>index.raised(x+u,z+v,0)<-.1))continue
    if(index.wet(x,z)&&index.raised(x,z,0)===null)continue
    const lane=index.nearest(x,z)
    if(lane&&lane.d<Math.min(lane.lane.w/2,lane.lane.k?1.2:1)+.42)continue
    if(people.some(q=>Math.hypot(q[0]-x,q[1]-z)<.5)||stops.some(q=>Math.hypot(q[0]-x,q[1]-z)<1))continue
    if([...green.near(x,z),...streetObstacles(x,z)].some(([u,v,r])=>Math.hypot(u-x,v-z)<r+.2))continue
    miss.set(id,c)
  }
  const rects=[]
  // The tightest of 24 turned boxes; a corner or a curve becomes several.
  function wrap(list){
    const pts=list.flatMap(c=>[[c[1],c[3]],[c[2],c[3]],[c[1],c[4]],[c[2],c[4]]])
    let best=null
    for(let k=0;k<24;k++){
      const s=Math.sin(k*Math.PI/48),c=Math.cos(k*Math.PI/48);let l=1e9,r=-1e9,t=1e9,b=-1e9
      for(const [x,z] of pts){const u=x*c+z*s,v=z*c-x*s;l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v)}
      const w=Math.max(.1,r-l),d=Math.max(.1,b-t),area=(w+.12)*(d+.12)
      if(!best||area<best.area)best={area,w,d,c,s,u:(l+r)/2,v:(t+b)/2}
    }
    const {w,d,c,s,u,v}=best
    if(list.length>3&&Math.min(w,d)>.45&&list.length*G*G<w*d*.62){
      const long=w>d,at=q=>{const x=(q[1]+q[2])/2,z=(q[3]+q[4])/2;return long?x*c+z*s-u:z*c-x*s-v}
      const one=list.filter(q=>at(q)<0),two=list.filter(q=>at(q)>=0)
      if(one.length&&two.length){wrap(one);wrap(two);return}
    }
    rects.push([u*c-v*s,v*c+u*s,w,d,Math.atan2(s,c),list.length])
  }
  const todo=new Map(miss)
  for(const id of miss.keys()){
    if(!todo.delete(id))continue
    const q=[id]
    for(const k of q){const [i,j]=un(k);for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){const o=key(i+u,j+v);if(todo.delete(o))q.push(o)}}
    wrap(q.map(k=>miss.get(k)))
  }
  if(!rects.length){out[name]=[];console.log(name,'nothing');continue}
  const poly=([x,z,w,d,a])=>{const s=Math.sin(a),c=Math.cos(a);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*w/2*c-v*d/2*s,z+u*w/2*s+v*d/2*c])}
  const polys=rects.map(poly)
  // Walk from the streets with and without the new boxes over a grid of 25 cm.
  const R=.28,near=new Map()
  polys.forEach((q,n)=>{
    const xs=q.map(a=>a[0]),zs=q.map(a=>a[1])
    for(let i=Math.floor((Math.min(...xs)-.4)/4);i<=Math.floor((Math.max(...xs)+.4)/4);i++)for(let j=Math.floor((Math.min(...zs)-.4)/4);j<=Math.floor((Math.max(...zs)+.4)/4);j++){const k=key(i,j);near.set(k,[...near.get(k)??[],n])}
  })
  const hits=(x,z)=>(near.get(key(Math.floor(x/4),Math.floor(z/4)))??[]).filter(n=>{
    const [X,Z,w,d,a]=rects[n],s=Math.sin(a),c=Math.cos(a),u=Math.abs((x-X)*c+(z-Z)*s)-w/2,v=Math.abs((z-Z)*c-(x-X)*s)-d/2
    return Math.hypot(Math.max(0,u),Math.max(0,v))<R
  })
  // Boxes within thirty metres of one another are looked at together; a gorge is long.
  const removed=new Set(),mid=rects.map(r=>[r[0],r[1],Math.max(r[2],r[3])/2]),left=new Set(rects.keys())
  for(const first of left){
  const group=[first];left.delete(first)
  for(const a of group)for(const b of left)if(Math.hypot(mid[a][0]-mid[b][0],mid[a][1]-mid[b][1])-mid[a][2]-mid[b][2]<30){left.delete(b);group.push(b)}
  const ring=group.flatMap(n=>polys[n]),xs=ring.map(q=>q[0]),zs=ring.map(q=>q[1]),I0=Math.floor((Math.min(...xs)-6)/G),I1=Math.ceil((Math.max(...xs)+6)/G),J0=Math.floor((Math.min(...zs)-6)/G),J1=Math.ceil((Math.max(...zs)+6)/G),W=I1-I0+1,H=J1-J0+1
  const open=new Uint8Array(W*H),high=new Float32Array(W*H),block=new Map()
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const x=(I0+i)*G,z=(J0+j)*G,n=j*W+i,r=index.raised(x,z,0)
    if(index.inside(x,z,R)||index.wet(x,z)&&r===null)continue
    open[n]=1;high[n]=r??0
    const h=hits(x,z);if(h.length)block.set(n,h)
  }
  const shut=n=>block.get(n)?.some(r=>!removed.has(r))
  function flood(after){
    const seen=new Uint8Array(W*H),q=[]
    for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(!i||!j||i===W-1||j===H-1||index.nearest((I0+i)*G,(J0+j)*G)?.d<.3){const n=j*W+i;if(open[n]&&!(after&&shut(n))){seen[n]=1;q.push(n)}}
    for(let k=0;k<q.length;k++){
      const n=q[k],i=n%W
      for(const m of [i&&n-1,i<W-1&&n+1,n-W,n+W])if(m>0&&m<W*H&&open[m]&&!seen[m]&&Math.abs(high[m]-high[n])<.43&&!(after&&shut(m))){seen[m]=1;q.push(m)}
    }
    return seen
  }
  // Does this part reach open country now? Only the cells just freed need walking.
  function joins(part,now){
    const seen=new Set(part),q=[...part]
    for(let k=0;k<q.length;k++){
      const n=q[k],i=n%W
      if(now[n])return true
      for(const m of [i&&n-1,i<W-1&&n+1,n-W,n+W])if(m>0&&m<W*H&&open[m]&&!seen.has(m)&&Math.abs(high[m]-high[n])<.43&&!shut(m)){seen.add(m);q.push(m)}
    }
    return false
  }
  // Rooms and yards that would be cut off are given back their thinnest ways in.
  const was=flood(false)
  for(let pass=0;pass<40;pass++){
    const now=flood(true),lost=new Uint8Array(W*H)
    for(let n=0;n<W*H;n++)if(was[n]&&!now[n]&&!shut(n))lost[n]=1
    let worst=null
    for(let n=0;n<W*H;n++)if(lost[n]===1){
      const q=[n];lost[n]=2
      for(const k of q){const i=k%W;for(const m of [i&&k-1,i<W-1&&k+1,k-W,k+W])if(m>0&&m<W*H&&lost[m]===1){lost[m]=2;q.push(m)}}
      const at=q.map(n=>[(I0+n%W)*G,(J0+Math.floor(n/W))*G])
      // A pocket behind a railing stays shut, unless somebody or something waits in it.
      if(q.length*G*G<(at.some(([x,z])=>[...people,...stops].some(v=>Math.hypot(v[0]-x,v[1]-z)<1.2)||index.nearest(x,z)?.d<.6)?1:25))continue
      if((!worst||q.length>worst.length)&&!cut.some(c=>c.n===name&&c.k===n))worst=q
    }
    if(!worst)break
    // The first box that opens it again, smallest first.
    const c=worst.map(n=>[(I0+n%W)*G,(J0+Math.floor(n/W))*G]),rim=new Map()
    for(const n of worst)for(let u=-3;u<=3;u++)for(let v=-3;v<=3;v++)for(const r of block.get(n+u+v*W)??[])if(!removed.has(r))rim.set(r,(rim.get(r)??0)+1)
    const mx=c.reduce((s,q)=>s+q[0],0)/c.length,mz=c.reduce((s,q)=>s+q[1],0)/c.length
    let freed=null
    for(const r of [...rim.keys()].sort((a,b)=>rects[a][5]-rects[b][5])){
      removed.add(r)
      if(joins(worst,now)){freed=r;break}
      removed.delete(r)
    }
    cut.push({n:name,k:worst[0],line:`${name} cut off ${(worst.length*G*G).toFixed(1)} m² around ${mx.toFixed(1)},${mz.toFixed(1)} high ${high[worst[0]].toFixed(1)} ${freed===null?'NOT opened':'opened by leaving out '+rects[freed].slice(0,4).map(v=>v.toFixed(1))}`})
  }
  }
  const kept=rects.filter((_,n)=>!removed.has(n)).map(r=>r.slice(0,5).map(v=>Math.round(v*100)/100))
  if(listing)for(const r of kept)console.log('  ',name,r.join(' '))
  console.log(name,cells.size,'cells drawn',miss.size,'open',kept.length,'boxes')
  boxes+=kept.length;out[name]=kept.flat()
}
for(const c of cut)console.log(c.line)
console.log({boxes})
// Places named on the command line replace their own rows only, so the bake can run in parts.
const file='data/pokhara/solids.js',had=existsSync(file)?JSON.parse(readFileSync(file,'utf8').split('export default ')[1]):{}
const all=only?{...had,...out}:out
if(args.includes('--check')){for(const k in out)if(JSON.stringify(out[k])!==JSON.stringify(had[k])){console.log(k,'out of date');process.exitCode=1}}
else if(args.includes('--write'))writeFileSync(file,'// Boxes around what the places draw but never named solid: x z width depth turn. scripts/pokhara/solids.mjs\nexport default '+JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a],[b])=>a<b?-1:1)))+'\n')
