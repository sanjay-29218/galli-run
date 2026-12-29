// The map stores contiguous runs of footprints in each 64 m tile. Assign
// washes in map order, even if the first request is for the last plot.
// Work only on the requested run, without opening neighbouring meshes.
export function rowColours(first,start,xy,seed){
  const picks=new Uint8Array(seed.length),nearest=new Float64Array(12)
  return n=>{
    if(!picks[n]){
      let lo=0,hi=first.length-1
      while(hi-lo>1){
        const mid=(hi+lo)>>1
        if(first[mid]<=n)lo=mid
        else hi=mid
      }
      for(let i=first[lo];i<first[lo+1];i++){
        const a=2*start[i],x=xy[a],z=xy[a+1]
        nearest.fill(360*360)
        for(let j=first[lo];j<i;j++){
          const b=2*start[j],k=picks[j]-1
          nearest[k]=Math.min(nearest[k],(xy[b]-x)**2+(xy[b+1]-z)**2)
        }
        // Prefer an unused colour, then the most distant repeat.
        let best=(seed[i]>>>5)%12
        for(let k=0;k<12;k++)if(nearest[k]>nearest[best])best=k
        picks[i]=best+1
      }
    }
    return picks[n]-1
  }
}
