import {table,base} from './foot-ways-map.js'
// Doorways on foot into courtyards that are closed in by houses all round: the low
// passage under a house that every bahal and chok has in life.
// OpenStreetMap draws the houses but seldom the passage, so `node scripts/foot-ways.mjs`
// finds the courts nobody can reach and the shortest way out of each. A row is: building
// number, start from its first corner, way to the other end (decimetres), further houses.
// The clear width is that of a door: people pass, a motorbike does not.
export const HALF=.8
export function unpackWays(text=table){
  const bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0)),rows=[]
  let p=0,n=0
  const next=()=>{let b=bytes[p++],v=b&127;for(let k=7;b>127;k+=7){b=bytes[p++];v|=(b&127)<<k}return v>>>1^-(v&1)}
  while(p<bytes.length){
    const row=[n+=next(),next(),next(),next(),next()]
    for(let more=next();more>0;more--)row.push(n+next())
    rows.push(row)
  }
  return rows
}
export function packWays(rows){
  const out=[];let n=0
  const put=v=>{v=v<0?-v*2-1:v*2;while(v>127){out.push(v%128+128);v=Math.floor(v/128)}out.push(v)}
  for(const [id,x,z,u,v,...more] of rows){put(id-n);n=id;put(x);put(z);put(u);put(v);put(more.length);for(const m of more)put(m-n)}
  return btoa(out.map(c=>String.fromCharCode(c)).join(''))
}
// Building number -> lanes for `passage()`, each with a clear half width `r`.
export function footWays({start,xy,count},rows=unpackWays()){
  const map=new Map()
  // The numbers belong to one city's map.
  if(count!==base)return map
  for(const [n,x,z,u,v,...more] of rows){
    const k=start[n]*2,a=[(xy[k]+x)*.1,(xy[k+1]+z)*.1],b=[a[0]+u*.1,a[1]+v*.1],dx=b[0]-a[0],dz=b[1]-a[1]
    const way={a,b,dx,dz,d2:dx*dx+dz*dz,w:HALF*2,k:0,r:HALF}
    for(const id of [n,...more])map.has(id)?map.get(id).push(way):map.set(id,[way])
  }
  return map
}
