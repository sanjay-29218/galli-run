// The seventh card of the title screen: home, once somebody chose to start there (index.js, startHere).
// Before Play, so it reads the saved game by itself and stays small.
export function homePlace(city=globalThis.POKHARA?'pokhara':'kathmandu'){
  try{
    const save=JSON.parse(localStorage.getItem('galli-run-1'))
    const s=(city==='pokhara'?save?.pokhara:save)?.economy?.start
    if(s?.city!==city||!Array.isArray(s.at)||![...s.at,s.heading].every(Number.isFinite))return []
    const [x,z]=s.at,a=Math.sin(s.heading),b=-Math.cos(s.heading)
    return [{id:'home',ne:'घर',en:'Home',note:String(s.en??'your own door').slice(0,40),picture:city==='pokhara'?'bazaar':'thamel',stop:[x,z],face:[x+a*10,z+b*10],
      view:[[x-a*7,3.4,z-b*7],[x+a*6,2.2,z+b*6]],sway:.3}]
  }catch{return []}
}
