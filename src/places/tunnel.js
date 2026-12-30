// A covered way through a building of a hand-built place: the ground storey is left in two
// parts beside it, and the same two outlines are the solids and the drawn walls.
const len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const meet=(p,u,q,v)=>{
  const d=u[0]*v[1]-u[1]*v[0],t=((q[0]-p[0])*v[1]-(q[1]-p[1])*v[0])/d
  return [p[0]+u[0]*t,p[1]+u[1]*t]
}
const on=(p,a,b)=>{
  const l=len(a,b),x=(b[0]-a[0])/l,z=(b[1]-a[1])/l,s=(p[0]-a[0])*x+(p[1]-a[1])*z
  return Math.abs((p[1]-a[1])*x-(p[0]-a[0])*z)<1e-6&&s>-1e-6&&s<l+1e-6?s:null
}
// `ring`: the four corners of the building in its own frame, in the order of `rect`. `line`: the
// middle of the way, from a point before one face to a point behind another.
export function tunnel(ring,line,half){
  const dirs=line.slice(1).map((q,i)=>{const p=line[i],l=len(p,q);return [(q[0]-p[0])/l,(q[1]-p[1])/l]})
  const side=(i,k)=>[line[i][0]+k*half*dirs[i][1],line[i][1]-k*half*dirs[i][0]]
  const edge=k=>dirs.map((d,i)=>i?meet(side(i-1,k),dirs[i-1],side(i,k),d):side(0,k)).slice(1)
  const face=(i,p)=>{ // the wall that the first or the last piece goes through
    let best=null
    for(let k=0;k<4;k++){
      const a=ring[k],b=ring[(k+1)%4],d=dirs[i],u=[b[0]-a[0],b[1]-a[1]]
      if(Math.abs(d[0]*u[1]-d[1]*u[0])<1e-9)continue
      const q=meet(p,d,a,u)
      if(on(q,a,b)!==null&&(!best||len(p,q)<len(p,best.q)))best={k,q,u}
    }
    return best
  }
  const last=dirs.length-1,enter=face(0,line[0]),leave=face(last,line.at(-1))
  // A bend can lie on the far side of the face for one edge: cut the edge where it meets the wall.
  const cut=(pts,{k,u})=>{
    const a=ring[k],out=p=>(p[0]-a[0])*u[1]-(p[1]-a[1])*u[0]>=-1e-6
    let gone=0
    while(pts.length>2&&out(pts[1])){pts.shift();gone++}
    const q=pts[1],p=meet(pts[0],[q[0]-pts[0][0],q[1]-pts[0][1]],a,u)
    // As many points as before, so that the two edges stay in pairs for the vault.
    return [p,...Array.from({length:gone},(_,i)=>[0,1].map(j=>p[j]+(q[j]-p[j])*(i+1)/(gone+1))),...pts.slice(1)]
  }
  const run=k=>{
    const end=line.at(-1),d=dirs[last],pts=[side(0,k),...edge(k),[end[0]+k*half*d[1],end[1]-k*half*d[0]]]
    return cut(cut(pts,enter).reverse(),leave).reverse()
  }
  const left=run(1),right=run(-1),corners=(from,to)=>{
    const list=[]
    for(let k=from;k!==to;k=(k+1)%4)list.push(ring[(k+1)%4])
    return list
  }
  return {ring,left,right,
    parts:[[...corners(enter.k,leave.k),...left.slice().reverse()],[...corners(leave.k,enter.k),...right]],
    way:[...left,...right.slice().reverse()]}
}
export const within=(poly,x,z)=>{
  let odd=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[j],b=poly[i]
    if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])odd=!odd
  }
  return odd
}
// The spans of a wall from p to q that the mouths of the way leave, with a margin for the surround.
export function beside(t,p,q,margin){
  const l=len(p,q),cuts=[]
  for(const i of [0,t.left.length-1]){
    const a=on(t.left[i],p,q),b=on(t.right[i],p,q)
    if(a!==null&&b!==null)cuts.push([Math.min(a,b)-margin,Math.max(a,b)+margin])
  }
  const spans=[];let from=0
  for(const [a,b] of cuts.sort((a,b)=>a[0]-b[0])){if(a>from)spans.push([from,a]);from=b}
  if(from<l)spans.push([from,l])
  return spans
}
// Ground storey with the way through it, up to `top`; `full` is the height of the whole wall, so
// that the plaster runs on into the storeys above.
export function drawTunnel(b,point,t,{spring,rise,top,full,wall,trim,dado,floor},detail){
  const m=3,n=detail?12:4,put=(p,q,y,h,c,id,u,v,x=0,s=0)=>b.quad([[point(...p),y],[point(...q),y],[point(...q),h],[point(...p),h]],c,id,u,v,x,s)
  for(const part of t.parts)part.forEach((p,i)=>{
    const q=part[(i+1)%part.length]
    let from=0
    t.ring.forEach((a,k)=>{
      const z=t.ring[(k+1)%4],s=on(p,a,z)
      if(s!==null&&on(q,a,z)!==null)from=s
    })
    put(p,q,0,top,wall,50,len(p,q)/m,top/m,from/m,(full-top)/m)
  })
  const across=(i,j)=>{
    const f=(1-Math.cos(Math.PI*j/n))/2,a=t.left[i],c=t.right[i]
    return [[a[0]+(c[0]-a[0])*f,a[1]+(c[1]-a[1])*f],spring+rise*Math.sin(Math.PI*j/n)]
  }
  let along=0
  for(let i=1;i<t.left.length;i++){
    const l=(len(t.left[i-1],t.left[i])+len(t.right[i-1],t.right[i]))/2
    for(let j=0;j<n;j++)b.quad([across(i-1,j),across(i,j),across(i,j+1),across(i-1,j+1)].map(([p,y])=>[point(...p),y]),wall,50,l/m,.18,along/m,j*.18)
    along+=l
  }
  b.flat(t.way.map(p=>point(...p)),floor,0xd9d4c9,54,fan(t),2)
  const ends=[[0,1],[t.left.length-1,-1]]
  for(const [i,k] of ends){
    const a=t.left[i],c=t.right[i],w=len(a,c),u=[(c[0]-a[0])/w,(c[1]-a[1])/w],o=[-k*u[1],k*u[0]]
    const at=(s,out)=>[a[0]+u[0]*s+o[0]*out,a[1]+u[1]*s+o[1]*out]
    for(let j=0;j<n;j++){
      const [p,y]=across(i,j),[q,h]=across(i,j+1)
      b.quad([[point(...p),y],[point(...q),h],[point(...q),top],[point(...p),top]],wall,50,len(p,q)/m,(top-y)/m)
    }
    // Stone surround, standing clear of the wall.
    const g=.14,r=.34,ring=(j,grow)=>[w/2-(w/2+grow)*Math.cos(Math.PI*j/n),spring+(rise+grow)*Math.sin(Math.PI*j/n)]
    for(const [s,z] of [[-r,0],[w,w+r]]){
      put(at(s,g),at(z,g),0,spring,trim,52,r/2,spring/2)
      for(const e of [s,z])put(at(e,0),at(e,g),0,spring,trim,52,g/2,spring/2)
    }
    for(let j=0;j<n;j++){
      const [s,y]=ring(j,0),[z,h]=ring(j+1,0),[S,Y]=ring(j,r),[Z,H]=ring(j+1,r)
      b.quad([[point(...at(s,g)),y],[point(...at(z,g)),h],[point(...at(Z,g)),H],[point(...at(S,g)),Y]],trim,52,.3,.17)
      if(!detail)continue
      b.quad([[point(...at(s,g)),y],[point(...at(z,g)),h],[point(...at(z,0)),h],[point(...at(s,0)),y]],trim,52,.3,.07)
      b.quad([[point(...at(S,g)),Y],[point(...at(Z,g)),H],[point(...at(Z,0)),H],[point(...at(S,0)),Y]],trim,52,.3,.07)
    }
    if(detail){
      const s=w/2,y=spring+rise
      put(at(s-.17,.22),at(s+.17,.22),y-.06,y+r+.12,trim,52,.17,.3)
      for(const e of [-.17,.17])put(at(s+e,g-.01),at(s+e,.22),y-.06,y+r+.12,trim,52,.05,.3)
    }
  }
  if(!detail)return
  // A painted dado and lamps under the vault.
  for(const [run,k] of [[t.left,1],[t.right,-1]])for(let i=1;i<run.length;i++){
    const p=run[i-1],q=run[i],l=len(p,q),x=(q[1]-p[1])/l*.02*-k,z=-(q[0]-p[0])/l*.02*-k
    put([p[0]+x,p[1]+z],[q[0]+x,q[1]+z],0,1.1,dado,50,l/m,1.1/m)
    put([p[0]+x*1.8,p[1]+z*1.8],[q[0]+x*1.8,q[1]+z*1.8],1.1,1.18,trim,52,l/2,.04)
  }
  for(let i=1;i<t.left.length-1;i+=3){
    const p=point((t.left[i][0]+t.right[i][0])/2,(t.left[i][1]+t.right[i][1])/2),y=spring+rise
    b.drum(...p,y-.3,.012,.3,0x494b43,56,.012,5)
    b.drum(...p,y-.52,.13,.22,0xfff3ce,89,.1,8)
    b.drum(...p,y-.3,.15,.05,0x61574b,56,.04,8)
  }
}
// The strip between the two edges as triangles into `way`.
function fan({left}){
  const n=left.length,list=[]
  for(let i=1;i<n;i++)list.push(i-1,i,2*n-1-i,i-1,2*n-1-i,2*n-i)
  return list
}
