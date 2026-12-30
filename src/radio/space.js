// How a place sounds: the way to the walls on eight sides, and whether there is a floor overhead.
const REACH=[2.2,4,6.5,10,16,26],SIDES=Array.from({length:8},(_,i)=>[Math.sin(i*Math.PI/4),Math.cos(i*Math.PI/4)])
export function hollows(index){
  let x0=Infinity,z0=0
  const out={width:52,walls:0,roofed:false,wall:null}
  // Looked at again only after a step or two.
  return (x,z)=>{
    if((x-x0)**2+(z-z0)**2<2.4)return out
    x0=x;z0=z
    const far=[]
    let walls=0,near=Infinity
    out.wall=null
    for(const [dx,dz] of SIDES){
      let d=36
      for(const r of REACH)if(index.inside(x+dx*r,z+dz*r)){d=r;break}
      far.push(d)
      if(d<36)walls++
      if(d<near){near=d;out.wall=[x+dx*d,z+dz*d]}
    }
    // The narrowest way across is the width of the street.
    let width=72
    for(let i=0;i<4;i++)width=Math.min(width,far[i]+far[i+4])
    out.width=width;out.walls=walls/8;out.roofed=index.ceiling?.(x,z)!=null
    return out
  }
}
// What a street of that width does to a sound: [seconds to the first echo, its strength, how much
// of it comes back again, reverberation close by, reverberation far off].
export function acoustics({width,walls,roofed},indoors=0,out=[0,0,0,0,0]){
  if(roofed){out[0]=.0095;out[1]=.42;out[2]=.55;out[3]=.5;out[4]=.1;return out}
  const tight=Math.max(0,Math.min(1,(16-width)/12))*Math.min(1,walls*1.8),court=Math.max(0,1-Math.abs(width-30)/22)*Math.min(1,walls*1.3)
  out[0]=Math.max(.009,Math.min(.085,width/343))
  out[1]=(.3*tight+.16*court)*(1-.6*indoors);out[2]=.3*tight+.08*court
  out[3]=.05+.3*tight;out[4]=.07+.24*court+.08*tight
  return out
}
