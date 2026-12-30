// Fences of our own that a mapped lane runs through stand open there: the lane is exact, the
// fence is ours. scripts/pokhara/gaps.mjs lists the lanes; drawing and collision both take
// what is left of each run.
import ways from '../../data/pokhara/gaps.js'
export function open(runs){
  globalThis.GAPS?.push(...runs)
  const out=[]
  for(const run of runs){
    let line=[run[0]],shut=true
    for(let i=1;i<run.length;i++){
      const [x,z]=run[i-1],u=run[i][0]-x,v=run[i][1]-z,l=Math.hypot(u,v),n=Math.ceil(l*4)
      const at=k=>[x+u*k/n,z+v*k/n]
      for(let k=0;k<=n;k++){
        const free=!ways.some(w=>near(w,at(k)))
        if(free&&!shut){shut=true;line=[at(k)]}
        if(!free&&shut){if(k)line.push(at(k-1));if(line.length>1&&reach(line)>.6)out.push(line);shut=false}
      }
      if(shut)line.push(run[i])
    }
    if(shut&&line.length>1&&reach(line)>.6)out.push(line)
  }
  return out
}
const reach=l=>l.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-l[i][0],p[1]-l[i][1]),0)
function near([a,c,b,d,r],[x,z]){
  if(x<Math.min(a,b)-r||x>Math.max(a,b)+r||z<Math.min(c,d)-r||z>Math.max(c,d)+r)return false
  const u=b-a,v=d-c,t=Math.min(1,Math.max(0,((x-a)*u+(z-c)*v)/(u*u+v*v||1)))
  return Math.hypot(a+u*t-x,c+v*t-z)<r
}
