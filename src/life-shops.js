// Remember only detailed shopfronts in recently drawn blocks. Rebuilding a
// tile or a shadow pass must not create a second keeper at the same door.
const blocks=new Map(),key=(x,z)=>Math.floor(x/64)*8192+Math.floor(z/64)
export function shopDoor([x,z],u,v,seed,either=false){
  const id=key(x,z)
  if(!blocks.has(id)){
    if(blocks.size>=256)blocks.delete(blocks.keys().next().value)
    blocks.set(id,new Map())
  }
  blocks.get(id).set(x+','+z,{x,z,u,v,seed,either})
}
export function shopkeepers(x,z,visit){
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const block=blocks.get(key(x+i*64,z+j*64))
    if(block)for(const s of block.values())visit(s)
  }
}
