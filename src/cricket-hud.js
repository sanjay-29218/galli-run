import {atCrease} from './cricket-round.js'

export function batting(button){
  const label=button.querySelector('span')
  let best=0,game
  try{best=Number(localStorage.getItem('galli-cricket'))||0}catch{}
  button.onclick=()=>game?.hit()
  return (g,state,hidden)=>{
    game=g
    const visible=g&&!hidden&&atCrease(state)
    if(!visible){button.hidden=true;return}
    button.hidden=false
    const shot=g.result===null?g.t<1.7?'Hit on gold':'Swing':g.result===0?'Dot ball':g.result===1?'One run':g.result+' runs'
    const text=g.done?'Two overs · '+g.runs+' runs · Best '+Math.max(best,g.runs)+' · Replay':
      g.playing?g.runs+' runs · Ball '+(g.balls+1)+'/12 · '+shot:'Bat for two overs'+(best?' · Best '+best:'')
    if(text!==label.textContent)label.textContent=text
    button.classList.toggle('playing',g.playing)
    if(g.playing)button.style.setProperty('--ball',Math.min(100,Math.max(0,75+56*(g.t-g.contact)))+'%')
    if(g.done&&g.runs>best){
      best=g.runs
      try{localStorage.setItem('galli-cricket',String(best))}catch{}
    }
  }
}
