// Places for a scene: the player and up to five people in a half circle, with room for each.
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function places(session,index,at,n,heading,room=1.65){
  const free=(x,z)=>session.free(x,z)&&!index.inside(x,z,.42)
  let best=null,least=-Infinity
  for(let k=0;k<16;k++){
    const h=heading+(k%2?-1:1)*Math.ceil(k/2)*Math.PI/8,spots=[]
    for(let j=0;j<9&&spots.length<n;j++){
      const a=h+[0,.62,-.62,1.2,-1.2,1.75,-1.75,.3,-.3][j],r=j>6?room+.95:room
      const x=at[0]+Math.sin(a)*r,z=at[1]-Math.cos(a)*r
      if(free(x,z)&&!index.inside(at[0]+Math.sin(a)*r*.5,at[1]-Math.cos(a)*r*.5,.2)&&spots.every(s=>far(s,[x,z])>.8))spots.push([x,z])
    }
    let open=0
    for(let d=1;d<5;d++)if(!index.inside(at[0]-Math.sin(h)*d,at[1]+Math.cos(h)*d,.25))open++;else break
    const score=spots.length*10+open-k*.12
    if(score>least){least=score;best={heading:h,spots}}
  }
  return best
}
