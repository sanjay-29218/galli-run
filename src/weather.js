// The live clock is local and works even in the downloaded, offline game.
export const presets={
  sun:{cloud:.13,rain:0,fog:0},haze:{cloud:.24,rain:0,fog:.36},
  overcast:{cloud:1,rain:0,fog:.09},drizzle:{cloud:.77,rain:.26,fog:.18},
  rain:{cloud:1,rain:1,fog:.25},fog:{cloud:.45,rain:0,fog:1}
}
export function kathmandu(now=Date.now()){
  const local=now+20700000
  return {hour:local%86400000/3600000,day:1+Math.floor((local-Date.UTC(new Date(local).getUTCFullYear(),0,1))/86400000)}
}
export function timeLabel(h){
  const m=Math.floor(h*60+1e-7)%1440
  return [Math.floor(m/60),m%60].map(n=>String(n).padStart(2,'0')).join(':')
}
