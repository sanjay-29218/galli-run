// Infer the fastest sustained rAF cadence, including ProMotion. Missed
// deadlines arrive in multiples of the display period. Ignore single stalls
// (tile uploads, GC), back down after two bad windows and recover slowly.
export function frameBudget(){
  let period=1000/60,level=0,over=0,under=0,hold=0
  function reset(){period=1000/60;level=over=under=hold=0}
  function sample(sorted,maxRatio){
    const n=sorted.length
    const fast=sorted[Math.floor(n*.12)]
    if(fast>5)period=Math.min(period,fast)
    const slow=sorted[Math.floor(n*.8)]>period*1.42
    const stable=sorted[Math.ceil(n*.95)-1]<period*1.18
    over=slow?over+1:0;under=stable?under+1:0
    if(hold>0)hold--
    const cap=2+Math.max(0,Math.ceil((maxRatio-.68)/.09))
    if(over>=2&&level<cap){
      level++;over=under=0;hold=15
    }else if(!hold&&under>=10&&level){
      level--;over=under=0;hold=9
    }else return null
    return {level,ratio:Math.min(maxRatio,Math.max(.68,maxRatio-.09*Math.max(0,level-2)))}
  }
  return {sample,reset}
}
