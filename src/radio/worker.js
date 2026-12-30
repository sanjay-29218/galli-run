// The studio's own thread. It makes half a second of finished sound at a time, only when asked,
// so nothing is worked out while the game is paused or the radio is off.
//   in   {id, station, rate, seed, scene, announce}, or {id, theme, rate, seed, layers}  music for the moment
//        {more:n}                    n more blocks; {layers}  how exciting it is now, 0 to 1; {scene}
//        {street:rate}               the small sounds of the town (street-clips.js)
//   out  {id, block:[L,R], news, over}   news: [{song} or {say}] for the screen
import {Song} from './score.js'
import {PIECES} from './pieces.js'
import {LEVELS} from './levels.js'
import {host} from './talk.js'
import {streetClips} from './street-clips.js'

const all=Object.entries(PIECES).map(([key,p])=>({...p,key,level:LEVELS[key]}))
export function programme({station=0,theme,rate,seed=1,scene={},layers=0}){
  const list=all.filter(p=>station?p.station===station:p.theme===theme),say=station?host(station,seed):null
  let song,next=seed%list.length,first=true,silent=0,count=0
  const news=[]
  function start(){
    const piece=list[next%list.length]
    next+=1;count++
    // Whoever tunes in lands somewhere in the song that is on.
    song=new Song(piece,rate,{seed:seed+count*31,from:first&&station?(seed*37%60)/100:0})
    if(!station)song.layers=piece.theme==='done'?null:layers
    if(station)news.push({song:piece.title,np:piece.np,station})
    first=false
  }
  start()
  return {
    news,
    set layers(v){layers=v;if(song.layers!==null)song.layers=v},
    set scene(v){scene=v},
    get over(){return theme==='done'&&song.done},
    announce(){if(!silent)news.push({song:song.piece.title,np:song.piece.np,station})},
    block(L,R){
      const n=L.length
      if(silent>0){silent-=n;if(silent<=0)start();return}
      song.render(L,R,n)
      if(song.done&&station){silent=rate*1.6;news.push({say:say(scene),station})}
      else if(song.done&&theme==='flight')silent=rate*24 // and for a while only the wind
    }
  }
}
if(typeof postMessage==='function'&&typeof WorkerGlobalScope!=='undefined'){
  // A station that was left goes on where it was: after a fight, or a look at the map.
  const shows=new Map()
  let on,id=0,rate=0,held=[0,0]
  onmessage=({data})=>{
    if(data.street){
      const clips=streetClips(data.street)
      postMessage({clips},Object.values(clips).map(d=>d.buffer))
    }
    if(data.stop)on=null
    if(data.id){id=data.id;rate=data.rate;held=[0,0]
      on=shows.get(data.station)
      if(!on){on=programme(data);if(data.station)shows.set(data.station,on)}
      else{on.news.length=0;if(data.announce)on.announce()}
    }
    if(data.layers!==undefined&&on)on.layers=data.layers
    if(data.scene&&on)on.scene=data.scene
    if(data.more&&on)for(let i=0;i<data.more;i++){
      // The last sample is the first of the next block: a browser that plays at another rate
      // needs it to pass from one block to the next without a click.
      const n=rate/2,L=new Float32Array(n+1),R=new Float32Array(n+1)
      L[0]=held[0];R[0]=held[1]
      on.block(L.subarray(1),R.subarray(1))
      held=[L[n],R[n]]
      postMessage({id,block:[L,R],news:on.news.splice(0),over:on.over},[L.buffer,R.buffer])
    }
  }
}
