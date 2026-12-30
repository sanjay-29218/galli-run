// Which street lies at a point: sh scripts/pokhara/run scripts/pokhara/lanes.mjs x,z x,z ...
import '../pokhara/register.mjs'
const {valley}=await import('../load.mjs'),{cityIndex}=await import('../../src/spatial.js'),{places}=await import('../../src/places/index.js')
const {network,field}=await import('../../src/navigation.js'),{within}=await import('../../src/survey.js')
const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data)),reach=field(graph,data.stops[0]).cost
for(const a of process.argv.slice(2)){
  const p=a.split(',').map(Number),{lane:l,t}=index.closest(...p,l=>Number.isFinite(reach[l.from])),at=[l.a[0]+t*l.dx,l.a[1]+t*l.dz]
  console.log(a,'→',at.map(v=>+v.toFixed(1)).join(),'d',Math.hypot(at[0]-p[0],at[1]-p[1]).toFixed(1),'|',l.name,'kind',l.k,'w',l.w,'way',l.way,'len',Math.sqrt(l.d2).toFixed(0),'| from start',Math.round(reach[l.from]),'wet',index.wet(...p),'in',index.inside(...p,.4))
}
