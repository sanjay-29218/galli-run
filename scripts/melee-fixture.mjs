// Run in the page immediately before the finishing blow. A witness within
// eight metres can join the fight. Keep incidental walkers out of the
// one-on-one fixtures and explicitly stage a witness for the other case.
export function stageBystanders(watched=false){
  const crowd=__probe.walkers(),target=window.actor??crowd.find(w=>w.fight)
  if(!target?.at)throw Error('No opponent in the melee fixture')
  const [x,z]=target.at
  for(const w of crowd){
    if(w===target||w.fight||w.dead||w.job||w.role||!w.live||!w.at)continue
    if(Math.hypot(w.at[0]-x,w.at[1]-z)<9)w.live=false
  }
  if(!watched)return
  const friend=crowd.find(w=>/^M(02|03|07|08|17)$/.test(w.kind)&&!w.fight&&!w.job&&!w.role&&!w.elder&&!w.worshipper&&!w.dead&&!w.hidden&&!w.entry)
  if(!friend)throw Error('No witness in the crowd')
  const at=[-255.34,208]
  Object.assign(friend,{live:true,at,pos:at,task:null,cross:null,sleep:false,newPose:false,reaction:null})
  return friend.id
}
