// The action clock is shared by AI, damage and the skeletal overlay, in seconds.
export const strikes={
  left:{contact:.16,end:.39,reach:1.23,damage:17},
  right:{contact:.21,end:.46,reach:1.29,damage:21},
  kick:{contact:.32,end:.71,reach:1.53,damage:30}
}
export const vulnerable=w=>!!w&&!w.role&&!w.dead&&!w.elder&&!w.child&&!w.monk&&!w.animal&&!w.worshipper&&!w.job&&!w.sleep&&!w.hidden&&/^[MF]\d\d$/.test(w.kind)&&w.kind!=='M14'&&w.kind!=='M05'&&
  !['wheel','offer','touch','pray','worship'].includes(w.task)
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const bearing=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1])
export function nearestTarget(people,p,heading,reach,clear){
  let best=null
  for(const w of people){
    if(!w.live||!w.at||!vulnerable(w)||w.fight?.hp===0||w.fight?.action==='down')continue
    const d=distance(w.at,p)
    if(d<=reach&&Math.cos(bearing(p,w.at)-heading)>.46&&clear(p,w.at)){best=w;reach=d}
  }
  return best
}
export function fighter(enemy=false){
  return {enemy,action:null,t:0,clock:0,combo:0,window:0,guard:false,queue:[],side:1,phase:0,step:0,weight:0}
}
export function react(f,action,end,side=1){
  f.action=action;f.t=0;f.end=end;f.side=side;f.window=f.combo=0;f.queue.length=0
}
export function attack(f,key){
  if(f.action){
    if(strikes[f.action]&&f.queue.length<2)f.queue.push(key)
    return
  }
  f.t=0
  if(key==='dodge'){react(f,'dodge',.43);return}
  f.finisher=f.combo===2
  f.action=key==='kick'||f.finisher?'kick':f.combo?'right':'left'
  const move=strikes[f.action]
  f.contact=move.contact+(f.enemy?.32:0)
  f.end=move.end+(f.enemy?.48:0)
  f.combo=f.action==='kick'?0:f.combo+1
  f.window=f.end+.44
}
export function advance(f,dt,contact){
  f.weight=Math.min(1,f.weight+dt*10)
  if((f.window-=dt)<=0)f.combo=0
  const prev=f.t
  f.t+=dt
  if(!f.action)return
  if(strikes[f.action]&&prev<f.contact&&f.t>=f.contact){
    f.t=f.contact
    contact(f.action,strikes[f.action])
  }
  if(f.t>=f.end){
    f.action=null;f.t=0
    if(f.queue.length)attack(f,f.queue.shift())
  }
}
export function defend(f,kind,front=true){
  if(f.action==='down'||f.action==='tumble'||f.action==='dodge'&&f.t<.34)return 'miss'
  if(front&&f.guard&&!f.action)return 'block'
  const heavy=kind==='kick'
  react(f,heavy?'stagger':'hit',heavy?.51:.31,kind==='left'?1:-1)
  return 'hit'
}
export function hitAdult(w,kind){
  if(!vulnerable(w)||!w.fight?.hp)return 'miss'
  const f=w.fight,result=defend(f,kind)
  if(result==='hit'){
    f.hp=Math.max(0,f.hp-strikes[kind].damage)
    if(!f.hp)react(f,'dead',Infinity)
    else if(kind==='kick'&&f.hp<22)react(f,'down',1.92)
  }
  return result
}
