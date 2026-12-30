// sh scripts/pokhara/run scripts/pokhara/gaps.mjs [--check]
// Mapped lanes through the fences that ask open() (src/pokhara/gaps.js) → data/pokhara/gaps.js.
import {writeFileSync,readFileSync} from 'node:fs'
globalThis.GAPS=[]
const {places}=await import('../../src/places/index.js'),runs=globalThis.GAPS.slice()
globalThis.GAPS=undefined
const {valley}=await import('../load.mjs'),{cityIndex}=await import('../../src/spatial.js')
const index=cityIndex(valley(),places),out=[],c=v=>Math.round(v*100)/100
const cross=(a,b,p,q)=>{const s=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);return s(a,b,p)*s(a,b,q)<=0&&s(p,q,a)*s(p,q,b)<=0}
const away=([x,z],a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));return Math.hypot(a[0]+u*t-x,a[1]+v*t-z)}
for(let id=0;id<index.laneCount;id++){
  const l=index.lane(id);if(!l.d2)continue
  const {a,b,w,k}=l
  let half=0
  for(const run of runs)for(let i=1;i<run.length;i++){
    const p=run[i-1],q=run[i],m=Math.max(6,w/2+.35)
    if(Math.max(a[0],b[0])+m<Math.min(p[0],q[0])||Math.min(a[0],b[0])-m>Math.max(p[0],q[0])||Math.max(a[1],b[1])+m<Math.min(p[1],q[1])||Math.min(a[1],b[1])-m>Math.max(p[1],q[1]))continue
    const over=cross(a,b,p,q),d=over?0:Math.min(away(a,p,q),away(b,p,q),away(p,a,b),away(q,a,b))
    const turn=Math.abs((q[0]-p[0])*l.dz-(q[1]-p[1])*l.dx)/Math.hypot(q[0]-p[0],q[1]-p[1])/Math.sqrt(l.d2)
    // Keep the full carriageway clear even where the fence runs alongside it.
    if(over&&turn>.35||k&&d<w/2+.35)half=Math.max(half,Math.max(w/2,.8)+.35)
    else if(d<(k?1.4:.85))half=Math.max(half,k?1.4:.85)
  }
  if(half)out.push([...a.map(c),...b.map(c),c(half)])
}
const text='// Lanes through our own fences: x z x z half width. scripts/pokhara/gaps.mjs\nexport default '+JSON.stringify(out)+'\n',file='data/pokhara/gaps.js'
console.log(runs.length,'runs',out.length,'lanes')
if(!process.argv.includes('--check'))writeFileSync(file,text)
else if(readFileSync(file,'utf8')!==text){console.log('out of date');process.exitCode=1}
