// The way by foot along the mapped streets, and how one would tell it.
import {length} from '../navigation.js'
const turnOf=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
// The shortest way between two points on lanes, {lane,t} as from index.closest, or null.
export function path(graph,from,to,limit=2600){
  const {nodes,edges}=graph,point=({lane:l,t})=>[l.a[0]+t*l.dx,l.a[1]+t*l.dz]
  const S=point(from),G=point(to),d1=Math.sqrt(from.lane.d2),d2=Math.sqrt(to.lane.d2)
  if(from.lane.id===to.lane.id)return {points:[S,G],nodes:[],metres:length(S,G)}
  const cost=new Map(),back=new Map(),heap=[],guess=n=>length(nodes[n],G)
  const put=v=>{let i=heap.push(v)-1;while(i){const up=(i-1)>>1;if(heap[up][0]<=v[0])break;heap[i]=heap[up];i=up}heap[i]=v}
  const take=()=>{
    const top=heap[0],v=heap.pop()
    if(heap.length){let i=0;for(;;){let k=i*2+1;if(k>=heap.length)break;if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++;if(heap[k][0]>=v[0])break;heap[i]=heap[k];i=k}heap[i]=v}
    return top
  }
  const offer=(n,c,prev)=>{if(c<(cost.get(n)??Infinity)){cost.set(n,c);back.set(n,prev);put([c+guess(n),n,c])}}
  offer(from.lane.from,from.t*d1,-1);offer(from.lane.to,(1-from.t)*d1,-1)
  let best=Infinity,last=-1
  while(heap.length){
    const [f,n,c]=take()
    if(f>=best||f>limit)break
    if(c>cost.get(n))continue
    const end=n===to.lane.from?to.t*d2:n===to.lane.to?(1-to.t)*d2:null
    if(end!==null&&c+end<best){best=c+end;last=n}
    for(const [m,e] of edges[n])offer(m,c+e.metres,n)
  }
  if(last<0)return null
  const ids=[];for(let n=last;n>=0;n=back.get(n))ids.push(n)
  ids.reverse()
  // `came` is the end of the lane left behind. Someone standing on a corner has already passed it.
  const points=[S,...ids.map(n=>nodes[n]),G]
  let came=ids[0]===from.lane.from?from.lane.to:from.lane.from
  while(ids.length&&length(points[0],points[1])<.05){came=ids.shift();points.shift()}
  while(ids.length&&length(points.at(-1),points.at(-2))<.05){ids.pop();points.pop()}
  return {points,nodes:ids,came,metres:best}
}
const heading=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1])
// Where one could go on at node `n`, coming along `course`: the angle of each way, not the way back.
export function choices(graph,n,course,came){
  const out=[]
  for(const m of graph.edges[n].keys())if(m!==came)out.push({to:m,angle:turnOf(course,heading(graph.nodes[n],graph.nodes[m]))})
  return out
}
// {metres} walked, then `turn` (left/right, null at the end), `size` (bear, turn, sharp), and which of
// several such ways it is, counted from the one furthest back (`nth` of `of`).
const size=a=>Math.abs(a)<.62?'bear':Math.abs(a)>2.25?'sharp':'turn'
export const same=(ways,a)=>ways.filter(c=>Math.sign(c.angle)===Math.sign(a)&&size(c.angle)===size(a)).sort((x,y)=>Math.abs(y.angle)-Math.abs(x.angle))
export function steps(graph,way){
  const {points,nodes:ids}=way,out=[]
  let metres=0
  for(let i=1;i<points.length;i++){
    const d=length(points[i-1],points[i])
    metres+=d
    if(i===points.length-1)break
    const n=ids[i-1],to=points[i+1],came=ids[i-2]??way.came
    if(length(points[i],to)<.05)continue
    // The very start or end lies in the middle of a lane: use the way it runs.
    let from=points[i-1]
    for(let k=i-1;k>0&&length(from,points[i])<.05;k--)from=points[k-1]
    if(length(from,points[i])<.05)continue
    const course=heading(from,points[i]),angle=turnOf(course,heading(points[i],to))
    const open=choices(graph,n,course,came)
    const straight=open.reduce((a,b)=>!a||Math.abs(b.angle)<Math.abs(a.angle)?b:a,null)
    const plain=!straight||Math.abs(angle)<=Math.abs(straight.angle)+1e-6
    if(open.length<2&&Math.abs(angle)<1.05||plain&&Math.abs(angle)<.62)continue
    const like=same(open,angle),k=like.findIndex(c=>Math.abs(c.angle-angle)<1e-6)
    out.push({metres,turn:angle>0?'right':'left',size:size(angle),nth:k<0?0:k,of:like.length,at:points[i],node:n})
    metres=0
  }
  out.push({metres,turn:null,at:points.at(-1)})
  return out
}
export const digits=n=>String(n).replace(/\d/g,d=>'०१२३४५६७८९'[d])
export const round=m=>m<15?10:m<95?Math.round(m/10)*10:m<400?Math.round(m/50)*50:Math.round(m/100)*100
const side={left:['देब्रे','left'],right:['दायाँ','right']}
const nth=[['पहिलो','first'],['दोस्रो','second'],['तेस्रो','third'],['चौथो','fourth']]
// The spoken way. `facing` is where the player looks; `mark(at)` names what stands at a corner;
// `goal` is the place itself, to say on which side it will be.
export function tell(list,points,{facing=0,mark=()=>null,goal,most=3}={}){
  const ne=[],en=[]
  let first=points[1]
  for(const p of points)if(length(points[0],p)>4){first=p;break}
  const off=turnOf(facing,heading(points[0],first)),m=round(list[0].metres)
  const start=Math.abs(off)<.8?['सिधै','Straight ahead']:Math.abs(off)>2.3?['पछाडि फर्केर','Turn round and go']:off>0?['दायाँतिर','To your right']:['देब्रेतिर','To your left']
  ne.push(start[0]+' '+digits(m)+' मिटर जानुस्');en.push(start[1]+' for '+m+' metres')
  let i=0,named=null
  for(let said=0;i<list.length-1&&(said<most||i===list.length-2);said++){
    const at=mark(list[i].at),where=at&&at[1]!==named?at:null,left=[],right=[]
    named=at?.[1]??named
    // Corners a few steps apart are told in one breath.
    for(let k=0;;k++){
      const s=list[i++],[a,b]=side[s.turn],which=s.of>1?nth[s.nth]??nth[3]:null
      left.push((k?'लगत्तै ':'')+(which?which[0]+' ':'')+(s.size==='bear'?'अलि ':'')+a)
      right.push((k?'at once ':s.size==='bear'?'bear ':'turn ')+(k&&s.size==='bear'?'slightly ':s.size==='sharp'?'sharp ':'')+b+(which?', the '+which[1]+' way on that side':''))
      if(list[i].metres>=15||i>=list.length-1||k===2)break
    }
    const n=round(list[i].metres),soon=list[i].metres<8
    ne.push((where?where[0]+'मा ':'')+left.join(' अनि ')+' लाग्नुस्'+(soon?'':', '+digits(n)+' मिटर जानुस्'))
    en.push((where?'at '+where[1]+' ':'')+right.join(' and ')+(soon?'':', then '+n+' metres'))
  }
  if(i<list.length-1){
    const all=round(list.reduce((n,s)=>n+s.metres,0))
    ne.push('जम्मा '+digits(all)+' मिटर जति हो, बाँकी नक्साले देखाउँछ');en.push('about '+all+' metres in all, your map shows the rest')
  }else if(goal){
    const a=points.at(-1);let b=points.at(-2)
    for(let k=points.length-2;k>=0;k--){b=points[k];if(length(a,b)>2)break}
    const off=turnOf(heading(b,a),heading(a,goal))
    if(length(a,goal)>3&&Math.abs(off)>.5&&Math.abs(off)<2.6){const [x,y]=side[off>0?'right':'left'];ne.push(x+'पट्टि देखिन्छ');en.push('it is on your '+y)}
    else{ne.push('त्यहीँ छ');en.push('there it is')}
  }
  return {ne:ne.join('। ')+'।',en:en.map(t=>t[0].toUpperCase()+t.slice(1)).join('. ')+'.'}
}
