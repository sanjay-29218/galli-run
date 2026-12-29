// Same bay division in the baker, the street mesh and the streamed sign layer.
export const bayCount=(length,boudha=false)=>boudha?Math.max(1,Math.round(length/3.55)):Math.max(Math.round(length/3.62),Math.ceil(length/4.5))
export function frontage(poly,i,info,boudha=false){
  const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length],L=Math.hypot(u-x,v-z)
  const nx=info.s*(v-z)/L,nz=info.s*(x-u)/L,count=bayCount(L,boudha),w=L/count
  return {L,count,bay(j,upper){
    const t=(j+.5)/count,d=boudha?.105:.265
    const height=Math.min(info.ground*(boudha?.263:.275),w*.245)
    const inset=boudha?0:info.old&&!info.floors?.31:.19
    const top=info.ground+(upper?(info.h-info.ground)/info.floors-.28:-inset)
    return {x:x+t*(u-x)+d*nx,z:z+t*(v-z)+d*nz,nx,nz,width:w-.21,y:top-height/2,height}
  }}
}
// Is the wall under this board cut away for a passage? Then the board would hang in the air.
export function overPassage(board,arch){
  if(!arch||arch.gate||board.y-board.height/2>=arch.low)return false
  // u: along the wall from the middle of the board, d: how far a point is from the wall's line.
  const at=([x,z])=>[(z-board.z)*board.nx-(x-board.x)*board.nz,Math.abs((x-board.x)*board.nx+(z-board.z)*board.nz)]
  return arch.mouths.some(([p,q])=>{
    const [u,d]=at(p),[v,e]=at(q)
    return d<.4&&e<.4&&Math.min(Math.max(u,v),board.width/2)-Math.max(Math.min(u,v),-board.width/2)>.15
  })
}
export function stupaInfo({ground,n}){
  const area=ground.reduce((a,[x,z],i)=>{const [u,v]=ground[(i+1)%ground.length];return a+x*v-u*z},0)
  return {s:Math.sign(area),ground:3.28,h:3.28+3.12*(n-1),floors:n-1}
}
// The custom stupa lane also participates in the static placement pass,
// before the generated database exists.
export const stupaShops=new Map()
const interiors=[0,20,20,15,11,19,17,15,17,10,13,14,10]
export function counter({k,start},name){
  if(k)return interiors[k]
  if(/craft|art|souvenir|thanka|thangka|metal|silver|jewel|curio|collection|market/i.test(name))return 16
  if(/fashion|textile|pashmina|silk|wool|cloth|tailor/i.test(name))return 13
  if(/spice|masala/i.test(name))return 9
  if(/flower|puja|mala/i.test(name))return 23
  if(/repair|motor|auto|cycle/i.test(name))return 18
  return [10,15,17,25][start%4]
}
