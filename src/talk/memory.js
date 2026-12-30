// Who has met the player before. Kept on its own, away from the saved game.
const KEY='galli-talk',MOST=60
export function memory(store=globalThis.localStorage){
  let list=[]
  try{const l=JSON.parse(store.getItem(KEY)??'[]');if(Array.isArray(l))list=l.filter(m=>Number.isFinite(m?.seed)&&Number.isFinite(m.x)&&Number.isFinite(m.z))}catch{}
  const save=()=>{try{store.setItem(KEY,JSON.stringify(list))}catch{}}
  return {of:seed=>list.find(m=>m.seed===seed)??null,all:()=>list,
    // What stays is the last thing that happened: met, helped, fed, guided or wronged.
    keep(seed,kind,[x,z],what='met'){
      let m=list.find(m=>m.seed===seed)
      if(m)list.splice(list.indexOf(m),1)
      else m={seed,kind,n:0,did:'met'}
      if(what==='met')m.n++
      else m.did=what
      m.x=Math.round(x);m.z=Math.round(z)
      list.push(m)
      if(list.length>MOST)list.shift()
      save();return m
    }}
}
