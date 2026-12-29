// Packs the measured relief (scripts/mountains.py) for the page:
//   node scripts/mountains.mjs DIR kathmandu|pokhara [outdir]
// writes <city>-early.bin.gz (before Play) and <city>-fine.bin.gz (after it), read by src/range/codec.js.
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {gz} from './squeeze.mjs'
import {analyse,decode,readPack} from '../src/range/codec.js'
import {errors,tiles} from '../src/range/mesh.js'
import {allowance} from '../src/range/plan.js'
const [dir,city,out='assets/range']=process.argv.slice(2)
// step: metres of the finest band, doubled care from there down; early: first level that waits for Play.
const PLAN={
  rim:{levels:6,early:3,step:[0,5,3.2,2.4,1.8,1.4,1.2],hidden:3},
  range:{levels:6,early:3,step:[0,11,8,7,6,5,4],hidden:3},
  far:{levels:4,early:2,step:[0,24,18,14,10],hidden:3}}
const grids=JSON.parse(readFileSync(`${dir}/${city}.json`))
const blend=city==='kathmandu'&&await (await import('./far-land.mjs')).valleyFloor()
// One byte for 16 x 16 cells, 0 where nobody can look. Without a mask everything counts.
const mask=g=>{const f=`${dir}/${city}-${g.name}.seen`;return existsSync(f)?readFileSync(f):Buffer.alloc((g.w>>4)*(g.h>>4),255)}
const early=[],fine=[],raw=[]
for(const g of grids){
  const W=g.w+1,H=g.h+1,plan=PLAN[g.name],bytes=readFileSync(`${dir}/${city}-${g.name}.i16`)
  const heights=Float32Array.from(new Int16Array(bytes.buffer,bytes.byteOffset,W*H),v=>v/4)
  if(g.name==='rim'&&blend)for(let j=0;j<H;j++)for(let i=0;i<W;i++)heights[j*W+i]=blend(g.x0+i*g.cell,g.z0+j*g.cell,heights[j*W+i])
  raw.push({...g,heights})
  const seen=mask(g),mw=g.w>>4,mh=g.h>>4
  // What no eye over the city can see keeps its rough shape only.
  const view=(x,y)=>seen[Math.min(mh-1,y>>4)*mw+Math.min(mw-1,x>>4)]/255
  let a=heights.slice(),w=W,h=H
  const bands=[]
  for(let level=1;level<=plan.levels;level++){
    analyse(a,w,h)
    const lw=w+1>>1,lh=h+1>>1,low=new Float32Array(lw*lh)
    for(let j=0;j<lh;j++)for(let i=0;i<lw;i++)low[j*lw+i]=a[2*j*w+2*i]
    for(const [kind,ox,oy] of [['hl',1,0],['lh',0,1],['hh',1,1]]){
      const bw=w-ox>>1,bh=h-oy>>1,n=(ox?bw:lw)*(oy?bh:lh),q=new Int32Array(n),step=plan.step[level]*(kind==='hh'?1.35:1)
      let k=0
      for(let j=oy;j<h;j+=2)for(let i=ox;i<w;i+=2,k++){
        const v=a[j*w+i],m=Math.abs(v),open=view(i<<level-1,j<<level-1)
        if(level<=plan.hidden&&(open===0||m<step*(1.6-.98*open)))continue
        q[k]=Math.sign(v)*Math.floor(m/step+.42)
      }
      bands.push({level,kind,step,q})
    }
    if(level===plan.levels){
      const step=1,q=new Int32Array(low.length);let last=0
      for(let i=0;i<q.length;i++){const v=Math.round(low[i]/step);q[i]=v-last;last=v}
      bands.push({level,kind:'ll',step,q})
    }
    a=low;w=lw;h=lh
  }
  for(const [list,part] of [[early,bands.filter(b=>b.level>plan.early)],[fine,bands.filter(b=>b.level<=plan.early)]])
    list.push({...g,levels:plan.levels,bands:part.reverse()})
}
function pack(list){
  const chunks=[];let at=0
  const head={grids:list.map(g=>({...g,bands:g.bands.map(b=>{
    const n=b.q.length,wide=b.q.some(v=>Math.abs(v)>127),data=Buffer.alloc(wide?2*n:n)
    for(let i=0;i<n;i++){const z=b.q[i]<0?-2*b.q[i]-1:2*b.q[i];data[i]=z&255;if(wide)data[n+i]=z>>8}
    chunks.push(data);const o={level:b.level,kind:b.kind,step:+b.step.toFixed(3),at,n,wide};at+=data.length
    return o
  })}))}
  let text=Buffer.from(JSON.stringify(head));text=Buffer.concat([text,Buffer.alloc(-text.length&3,32)])
  const size=Buffer.alloc(4);size.writeUInt32LE(text.length)
  return Buffer.concat([size,text,...chunks])
}
const a=pack(early),b=pack(fine)
for(const [name,data] of [['early',a],['fine',b]]){const packed=gz(data);writeFileSync(`${out}/${city}-${name}.bin.gz`,packed);console.log(city,name,data.length,'bytes, packed',packed.length)}
for(const g of raw)for(const packs of [[a],[a,b]]){
  const t=performance.now(),d=decode(packs.map(readPack),g.name),ms=performance.now()-t
  const seen=mask(g),mw=g.w>>4,mh=g.h>>4
  let sum=0,n=0,worst=0
  for(let j=0;j<=d.h;j++)for(let i=0;i<=d.w;i++){
    if(!seen[Math.min(mh-1,(j<<d.level)>>4)*mw+Math.min(mw-1,(i<<d.level)>>4)])continue
    const e=Math.abs(d.heights[j*(d.w+1)+i]-g.heights[(j<<d.level)*(g.w+1)+(i<<d.level)]);sum+=e*e;n++;worst=Math.max(worst,e)
  }
  const t2=performance.now(),tile=packs.length>1?128:Math.min(64,128)
  const list=tiles(d,errors(d,allowance(g.name,packs.length>1),tile),tile)
  console.log(g.name,'cell',d.cell,'decode',ms.toFixed(0),'ms, off by',Math.sqrt(sum/n).toFixed(1),'m, worst',worst.toFixed(0),'; triangles',list.reduce((n,t)=>n+t.index.length/3,0),'in',(performance.now()-t2).toFixed(0),'ms')
}
