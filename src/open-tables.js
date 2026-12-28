import {TILE} from './valley.js'
export const REACH=10
// The worker transfers the tables before the hand-built places hide footprints.
// Filter those when a cell is first opened, so the tables need no landmark code.
export function tileTables(data){
  const {nodes,roads,xy,start,count,bounds:[x0,z0]}=data,tile=a=>Math.floor(a/TILE)
  // Which things touch each tile, as one flat list per kind.
  const ti0=tile(x0)-3,tj0=tile(z0)-3,ta=tile(data.bounds[2])+4-ti0,tb=tile(data.bounds[3])+4-tj0
  function bucket(total,box){
    const first=new Uint32Array(ta*tb+1),b=[0,0,0,0]
    const each=fn=>{for(let n=0;n<total;n++){
      if(!box(n,b))continue
      const i0=Math.max(0,tile(b[0])-ti0),i1=Math.min(ta-1,tile(b[2])-ti0),j0=Math.max(0,tile(b[1])-tj0),j1=Math.min(tb-1,tile(b[3])-tj0)
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)fn(j*ta+i,n)
    }}
    each(t=>first[t+1]++)
    for(let t=0;t<ta*tb;t++)first[t+1]+=first[t]
    const list=new Uint32Array(first[ta*tb]),at=first.slice()
    each((t,n)=>{list[at[t]++]=n})
    return {first,list}
  }
  const houses=bucket(count,(n,b)=>{
    b[0]=b[1]=1e9;b[2]=b[3]=-1e9
    for(let j=start[n]*2;j<start[n+1]*2;j+=2){const x=xy[j]*.1,z=xy[j+1]*.1;if(x<b[0])b[0]=x;if(x>b[2])b[2]=x;if(z<b[1])b[1]=z;if(z>b[3])b[3]=z}
    b[0]-=1.7;b[1]-=1.7;b[2]+=1.7;b[3]+=1.7;return true
  })
  // Every usable stretch of road between two nodes.
  let total=0
  for(const r of roads)if(r[4])total+=r[3].length-1
  const segRoad=new Uint32Array(total),segAt=new Uint16Array(total)
  total=0
  roads.forEach(([,,,ids,open],r)=>{
    if(open)for(let j=1;j<ids.length;j++){
      const a=nodes[ids[j-1]],b=nodes[ids[j]]
      if((b[0]-a[0])**2+(b[1]-a[1])**2>=.002){segRoad[total]=r;segAt[total++]=j}
    }
  })
  const ends=n=>{const ids=roads[segRoad[n]][3];return [nodes[ids[segAt[n]-1]],nodes[ids[segAt[n]]]]}
  const ways=bucket(total,(n,b)=>{
    const [p,q]=ends(n),r=REACH+roads[segRoad[n]][0]/2
    b[0]=Math.min(p[0],q[0])-r;b[1]=Math.min(p[1],q[1])-r;b[2]=Math.max(p[0],q[0])+r;b[3]=Math.max(p[1],q[1])+r;return true
  })
  const homes=bucket(total,(n,b)=>{const [p,q]=ends(n);b[0]=b[2]=(p[0]+q[0])*.5;b[1]=b[3]=(p[1]+q[1])*.5;return true})
  return {ti0,tj0,ta,tb,total,segRoad,segAt,houses,ways,homes}
}
