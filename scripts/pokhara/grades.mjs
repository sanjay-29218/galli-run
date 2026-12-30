// A terrain triangle has constant grade. Project its gradient onto every
// street tangent crossing it, solving shared corners together. A road
// can rise more slowly than the ground traversed by its switchbacks.
export function gradeRoads(data,city,h,water){
  const [W,D,X,Z]=city.terrain,S=32,limits=[],seen=new Set()
  function add(n,m,k,a,b,c,cap){
    const key=n*16384+(m===n+1?8192:0)+Math.round((Math.atan2(c,-a)+Math.PI)*1000)
    if(seen.has(key))return
    seen.add(key)
    const u=a*(1-water[n]),v=b*(1-water[m]),w=c*(1-water[k]),norm=a*u+b*v+c*w
    if(norm<1e-6)return
    limits.push({n,m,k,a,b,c,u:u/norm,v:v/norm,w:w/norm,cap:cap*S})
  }
  for(const [width,,kind,ids,open] of data.roads)if(open&&kind)for(let i=1;i<ids.length;i++){
    const [x,z]=data.nodes[ids[i-1]],[p,q]=data.nodes[ids[i]]
    const d=Math.hypot(p-x,q-z)
    if(d<.05)continue
    const a=(p-x)/d,b=(q-z)/d,cap=kind>1?.145:.16
    // Include the tyre tracks on either side of the centre.
    for(const lateral of [0,-width*.34,width*.34]){
      const u=x-X-b*lateral,v=z-Z+a*lateral
      const stops=[0,d]
      for(const [s,t] of [[u,a],[v,b],[u-v,a-b]]){
        if(Math.abs(t)<1e-9)continue
        for(let k=(Math.floor(Math.min(s,s+t*d)/S)+1)*S;k<Math.max(s,s+t*d);k+=S)stops.push((k-s)/t)
      }
      stops.sort((a,b)=>a-b)
      for(let j=1;j<stops.length;j++){
        const f=.5*(stops[j-1]+stops[j]),r=(u+a*f)/S,s=(v+b*f)/S,I=Math.floor(r),J=Math.floor(s)
        if(I<0||I>=W-1||J<0||J>=D-1)continue
        const n=I+J*W
        if(r-I>s-J)add(n,n+1,n+W+1,-a,a-b,b,cap)
        else add(n,n+W,n+W+1,-b,b-a,a,cap)
      }
    }
  }
  const before=h.slice()
  let active=limits
  for(let pass=0;pass<3600;pass++){
    const refresh=pass%60===0||pass===3599
    if(refresh)active=limits
    const next=[]
    let worst=0,bad=0
    for(const l of active){
      const {n,m,k,a,b,c,u,v,w,cap}=l
      const g=a*h[n]+b*h[m]+c*h[k],excess=Math.abs(g)-(pass>=2100?.186*S:cap)
      if(refresh&&excess>-.06)next.push(l)
      if(excess<=0)continue
      const push=excess*Math.sign(g)*1.34
      h[n]-=push*u;h[m]-=push*v;h[k]-=push*w
      worst=Math.max(worst,Math.abs(g)/S)
      if(Math.abs(g)>.201*S)bad++
    }
    if(refresh)active=next
    if(pass>=2100&&refresh&&!bad&&worst<.19)break
  }
  let peak=0,over=0
  for(const {n,m,k,a,b,c} of limits){
    const grade=Math.abs(a*Math.round(h[n]*32)+b*Math.round(h[m]*32)+c*Math.round(h[k]*32))/(32*S)
    peak=Math.max(peak,grade)
    if(grade>.20)over++
  }
  console.log('Grade constraints',limits.length,'over .20',over,'peak',peak)
  // Carry the cut/fill into the unpaved shoulder without shifting the road.
  const locked=new Uint8Array(h.length)
  for(const {n,m,k} of limits)locked[n]=locked[m]=locked[k]=1
  for(let pass=0;pass<6;pass++){
    const old=h.slice()
    for(let n=W;n<h.length-W;n++)if(!locked[n]&&n%W&&n%W<W-1){
      let delta=0
      for(const m of [n-1,n+1,n-W,n+W])delta+=old[m]-before[m]
      h[n]=before[n]+.20*delta*(1-water[n])
    }
  }
}
