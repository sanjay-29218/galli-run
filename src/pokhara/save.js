// Keep the original Kathmandu save at the root. The two games share earnings,
// clothes and work experience. A garage, business or front door stays in town.
const vehicle=k=>k==='scooter'||k==='gorkha'||k==='taxi'
const purchases=w=>Array.isArray(w?.owned)?w.owned:[]
const clothes=({owned,wear,dye}={})=>({owned,wear,dye})
export function lakeSave(key){
  const read=()=>{
    let all
    try{all=JSON.parse(localStorage.getItem(key)??'{}')}catch{}
    return all&&typeof all==='object'&&!Array.isArray(all)?all:{}
  }
  return {
    get(){
      const {pokhara,money,wardrobe,economy,work}=read()
      // Mina's older shop kept the keys in the same list as the jackets.
      const owned=purchases(wardrobe).filter(k=>!vehicle(k)).concat(purchases(pokhara?.wardrobe).filter(vehicle))
      return {...pokhara,money,work,wardrobe:wardrobe||owned.length?{...wardrobe,owned}:undefined,
        economy:economy||pokhara?.economy?{...pokhara?.economy,...clothes(economy??{})}:undefined}
    },
    set({money,wardrobe,economy,work,pokhara,...own}){
      const all=read()
      if(wardrobe){
        const items=purchases(wardrobe),keys=items.filter(vehicle)
        if(keys.length)own.wardrobe={owned:keys}
        all.wardrobe={...wardrobe,owned:items.filter(k=>!vehicle(k)).concat(purchases(all.wardrobe).filter(vehicle))}
      }
      if(economy){
        const {owned,wear,dye,...local}=economy
        if(Object.keys(local).length)own.economy=local
        all.economy={...all.economy,owned,wear,dye}
      }
      localStorage.setItem(key,JSON.stringify({...all,money,work,pokhara:own}))
    }
  }
}
