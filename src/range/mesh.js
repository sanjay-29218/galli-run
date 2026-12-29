// Triangles where the relief needs them, few where it is plain: right-angled halving of a
// square lattice, one error table over the whole grid, so tiles share their edges to the point.
//   grid   {cell,x0,z0,w,h,heights}, w and h whole multiples of `tile` cells
//   allow(x,z)  metres of error that nobody sees there
//   skip(tx,tz,tile)  true where a finer grid lies
// Answers one [indices] per tile, in heights' own numbering, facing up.
export function errors({cell,x0,z0,w,h,heights:H},allow,tile){
  const W=w+1,E=new Float32Array(H.length)
  // How much may be wrong, on a coarse raster of its own: the same for both sides of any edge.
  const q=16,aw=(w>>4)+1,ah=(h>>4)+1,ease=new Float32Array(aw*ah)
  for(let j=0;j<ah;j++)for(let i=0;i<aw;i++)ease[j*aw+i]=1/allow(x0+i*q*cell,z0+j*q*cell)
  const at=(i,j)=>i<0||j<0||i>w||j>h?0:E[j*W+i]
  for(let s=1;s<tile;s*=2){
    // Middles of upright edges 2s long, then of the diagonals of squares 2s wide.
    for(let j=0;j<=h;j+=s){
      const odd=j/s&1
      for(let i=odd?0:s;i<=w;i+=2*s){
        const k=j*W+i,flat=odd?.5*(H[k-s*W]+H[k+s*W]):.5*(H[k-s]+H[k+s]),r=s>>1
        let e=Math.abs(H[k]-flat)*ease[(j>>4)*aw+(i>>4)]
        if(r)e=Math.max(e,at(i-r,j-r),at(i+r,j-r),at(i-r,j+r),at(i+r,j+r))
        E[k]=e
      }
    }
    for(let j=s;j<h;j+=2*s)for(let i=s;i<w;i+=2*s){
      const k=j*W+i,down=((i/s&3)===1)===((j/s&3)===1)
      const flat=down?.5*(H[k-s*W-s]+H[k+s*W+s]):.5*(H[k-s*W+s]+H[k+s*W-s])
      E[k]=Math.max(Math.abs(H[k]-flat)*ease[(j>>4)*aw+(i>>4)],E[k-s],E[k+s],E[k-s*W],E[k+s*W])
    }
  }
  return E
}
export function tiles(grid,E,tile,skip=()=>false){
  const {w,h}=grid,W=w+1,list=[]
  let out,n
  function cut(ax,ay,bx,by,cx,cy){
    // a-b is the long side, c the right angle.
    const mx=(ax+bx)>>1,my=(ay+by)>>1
    if(Math.abs(ax-cx)+Math.abs(ay-cy)>1&&E[my*W+mx]>1){cut(cx,cy,ax,ay,mx,my);cut(bx,by,cx,cy,mx,my);return}
    if(n+3>out.length){const more=new Uint32Array(out.length*2);more.set(out);out=more}
    out[n++]=by*W+bx;out[n++]=ay*W+ax;out[n++]=cy*W+cx
  }
  for(let y=0;y<h;y+=tile)for(let x=0;x<w;x+=tile){
    if(skip(x,y,tile))continue
    out=new Uint32Array(3072);n=0
    const X=x+tile,Y=y+tile
    // The diagonal starts from the middle of the square four times this size.
    if((x/tile&1)===(y/tile&1)){cut(X,Y,x,y,X,y);cut(x,y,X,Y,x,Y)}
    else{cut(X,y,x,Y,x,y);cut(x,Y,X,y,X,Y)}
    list.push({x,y,index:out.slice(0,n)})
  }
  return list
}
