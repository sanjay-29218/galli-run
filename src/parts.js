// What stands in the street arrives in parts, one at a time in the order given, each as soon as
// its packs (src/packs.js) are here. A part whose pack fails or stalls waits aside while the
// others go on, and comes when the pack does. Without a pack store everything counts as here.
//   needs  packs it cannot do without; if this device leaves one out, the part is left out
//   extra  finer packs it takes if they are here; it goes on without one that fails
//   after  parts that must stand before it
//   fetch  its packs' place in the queue, when a slow line should bring them sooner than its turn
//   first  goes before the others; later: after everything that shapes the street
export function inParts(nextFrame,kit=globalThis.galliPacks){
  const list=[]
  const here=name=>!kit||kit.has(name)&&kit.ready(name)
  const part=(name,how,work)=>{
    const p={name,needs:[],extra:[],after:[],...how,work}
    // Whatever a hurried part stands on has to hurry too.
    const hurry=q=>{q.first=true;for(const o of list)if(q.after.includes(o.name))hurry(o)}
    list.push(p)
    if(p.first)hurry(p)
  }
  function state(p){
    if(!kit)return p.after.some(n=>list.some(q=>q.name===n))?'soon':'go'
    if(p.needs.some(n=>!kit.has(n)&&!kit.ready(n)))return 'never'
    const before=list.filter(q=>p.after.includes(q.name)).map(state)
    if(before.includes('stuck')||p.needs.some(n=>!kit.ready(n)&&kit.trouble(n)))return 'stuck'
    if(before.length)return 'soon'
    return p.needs.every(n=>kit.ready(n))&&p.extra.every(n=>!kit.has(n)||kit.ready(n)||kit.trouble(n))?'go':'soon'
  }
  function run(){
    list.sort((a,b)=>!!b.first-!!a.first||!!a.later-!!b.later)
    kit?.prune()
    list.forEach((p,i)=>{const at=p.fetch??4+i*.1;kit?.ahead(p.needs,at);kit?.ahead(p.extra,p.fetch?at+.05:(p.later?4:4.05)+i*.1)})
    kit?.open()
    let main,mainFailed,whole,failed,fault
    run.main=new Promise((r,j)=>{main=r;mainFailed=j})
    const all=new Promise((r,j)=>{whole=r;failed=j})
    run.main.catch(()=>{})
    ;(async()=>{
      for(;;){
        const news=kit?.change(),now=new Map(list.map(p=>[p,state(p)]))
        const next=list.find(p=>now.get(p)==='go')
        if(next){
          // One this level does without is not given up on: a finer level may want it (finer walls, src/world.js).
          for(const n of next.extra)if(kit?.has(n)&&!kit.ready(n))kit.drop(n)
          await nextFrame()
          try{await next.work()}catch(error){fault??=error;console.error('Left out: '+next.name,error)}
          performance.mark('part:'+next.name)
        }
        for(const p of [...list])if(p===next||now.get(p)==='never')list.splice(list.indexOf(p),1)
        if(!list.some(p=>!p.later&&['go','soon'].includes(state(p))))fault?mainFailed(fault):main()
        if(!list.some(p=>['go','soon'].includes(state(p))))fault?failed(fault):whole()
        if(!list.length)break
        if(!next)await news
      }
      kit?.tidy()
    })()
    return all
  }
  const names=pattern=>kit?.names(pattern)??[]
  return {part,here,names,run}
}
