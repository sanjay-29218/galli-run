// Railings, posts, planters and glass the places draw but did not name as solid, as narrow boxes.
// data/pokhara/solids.js is baked from the drawings by scripts/pokhara/solids.mjs.
import table from '../../data/pokhara/solids.js'
export function firm(catalogue){
  if(globalThis.SOLIDS===false)return
  for(const [key,rows] of Object.entries(table)){
    const place=catalogue[key]
    if(!place||place.firm)continue
    place.firm=true
    place.solids=[...place.solids??[]]
    for(let i=0;i<rows.length;i+=5){
      const [x,z,w,d,a]=rows.slice(i,i+5),s=Math.sin(a)/2,c=Math.cos(a)/2
      place.solids.push([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*w*c-v*d*s,z+u*w*s+v*d*c]))
    }
  }
}
