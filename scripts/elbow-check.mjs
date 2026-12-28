// Nobody walks through the player or through anybody else.
//   node scripts/elbow-check.mjs
import {impact} from '../src/bump.js'
import {elbow,TOUCH} from '../src/elbow.js'
let bad=0
const say=(name,ok,text)=>{console.log((ok?'ok   ':'FAIL ')+name.padEnd(34)+text);if(!ok)bad++}
const always=()=>true
// `me(t)` is the player's way; people walk along straight lines or stand.
function run(name,people,me,{seconds=12,open=always,auto=false,limit=.5,pair=.33}={}){
  let near=9,both=9,jump=0,wall=0;const list=people.map((q,i)=>({id:i,kind:"M02",yaw:Math.PI,live:true,job:null,pos:[0,0],...q})),fps=60
  let p=me(0),last=p
  const prev=list.map(()=>null)
  for(let i=0;i<fps*seconds;i++){
    const t=i/fps;last=p;let q=me(t,p)
    const vx=(q[0]-p[0])*fps,vz=(q[1]-p[1])*fps,speed=Math.hypot(vx,vz),manual=!auto&&speed>0
    // By hand the player is stopped by people; on auto-run they are not.
    if(!auto)for(const w of list)if(w.at){const d=Math.hypot(q[0]-w.at[0],q[1]-w.at[1]);if(d<.6){const ds=Math.hypot(q[0]-p[0],q[1]-p[1]),k=Math.min(.6-d,ds*1.3)/d;q=[q[0]+(q[0]-w.at[0])*k,q[1]+(q[1]-w.at[1])*k]}}
    p=q
    for(const w of list){if(!w.reaction&&!(w.held>0)){w.x+=(w.vx??0)/fps;w.z+=(w.vz??0)/fps}w.pos[0]=w.x;w.pos[1]=w.z;w.at=[...w.pos]}
    // `at` of the others is last frame's place, as in the game.
    list.forEach((w,j)=>{w.now=prev[j]??w.at})
    for(const w of list){
      const x=w.x+(w.shove?.[0]||0)-p[0],z=w.z+(w.shove?.[1]||0)-p[1],d=Math.hypot(x,z)
      if(manual&&!w.contact&&d<=TOUCH){
        w.reaction=impact(w,{speed,heading:Math.atan2(vx,-vz)},x/d,z/d,t)
        if(w.reaction)w.contact=true
      }
      if(w.reaction&&(w.reaction.t+=1/fps)>=w.reaction.end)w.reaction=null
      const others=list.map(o=>o===w?w:({...o,at:o.now}))
      elbow(w,others,p,[(p[0]-last[0])*fps,(p[1]-last[1])*fps],1/fps,open,manual)
      w.now=w.at
      if(!open(...w.at))wall++
    }
    list.forEach((w,j)=>{
      const d=Math.hypot(w.at[0]-p[0],w.at[1]-p[1]);if(i>5)near=Math.min(near,d)
      if(prev[j])jump=Math.max(jump,Math.hypot(w.at[0]-prev[j][0],w.at[1]-prev[j][1])*fps)
      prev[j]=w.at.slice()
      if(i>30)for(let k=0;k<j;k++)both=Math.min(both,Math.hypot(w.at[0]-list[k].at[0],w.at[1]-list[k].at[1]))
    })
  }
  const passed=!me.north||p[1]<-1
  say(name,passed&&!wall&&near>=limit&&both>=pair&&jump<9,`wall ${wall}, got past ${passed}, closest to player ${near.toFixed(2)} m, to each other ${both.toFixed(2)} m, fastest ${jump.toFixed(1)} m/s, off the line at the end ${Math.max(...list.map(w=>Math.hypot(...w.shove))).toFixed(2)} m`)
}
const still=()=>[0,0],north=v=>Object.assign((t,p)=>[0+.0001,(p?p[1]-v/60:6)],{north:true})
run('stands in a walker\'s way',[{x:.02,z:-6,vz:1.4}],still)
run('three walk into the player',[{x:0,z:-6,vz:1.4},{x:.3,z:-7.4,vz:1.4},{x:-5,z:0,vx:1.3}],still)
// A companion has closed the gap just as a walker tries to pass the player.
// Rejecting both sidesteps used to cancel the separation already applied.
{
  const w={id:1,live:true,base:[0,.61],at:[.03,.64]},o={id:2,live:true,at:[.126,.915]}
  elbow(w,[o,w],[0,0],[0,0],1/60,always)
  const gap=Math.hypot(w.at[0]-o.at[0],w.at[1]-o.at[1])
  say('crowded shoulder at a stop',gap>=.33&&Math.hypot(...w.at)>=.5&&Math.hypot(w.at[0],w.at[1]-.61)*60<9,`${gap.toFixed(2)} m apart`)
}
run('player walks into someone',[{x:0,z:0}],north(1.5))
run('player jogs into someone',[{x:.1,z:0}],north(4.2))
run('player sprints into a walker',[{x:0,z:-9,vz:1.4}],north(7),{seconds:4})
run('auto-run through a crowd',[{x:0,z:0},{x:.5,z:-1},{x:-.4,z:-2.4},{x:.1,z:-9,vz:1.3}],north(4.2),{auto:true,seconds:5})
run('two walkers head on',[{x:0,z:-6,vz:1.3},{x:0,z:6,vz:-1.3}],()=>[30,0])
run('one catches up another',[{x:0,z:-6,vz:1.7},{x:0,z:-3,vz:1}],()=>[30,0])
run('past a seated seller',[{x:.1,z:0,job:{seat:.4}},{x:0,z:-5,vz:1.3}],()=>[30,0])
run('wall on the right',[{x:0,z:0}],north(1.5),{open:x=>x<.35})
run('wall on both sides',[{x:0,z:0}],north(1.5),{open:x=>Math.abs(x)<.6})
run('walker in a narrow passage',[{x:.02,z:-6,vz:1.4}],still,{open:x=>Math.abs(x)<.35})
run('two meet in a narrow passage',[{x:.1,z:-6,vz:1.3},{x:-.1,z:6,vz:-1.3}],()=>[30,0],{open:x=>Math.abs(x)<.16,pair:.3})
// Someone standing in a gap that opens again after five seconds.
run('waits, then walks on',[{x:0,z:-4,vz:1.4}],t=>t<5?[0,0]:[0,(t-5)*2],{open:x=>Math.abs(x)<.3})
// Two on the very same spot between walls, walking the same way: one lets the other go first.
{
  const list=[0,1].map(id=>({id,live:true,job:null,x:0,z:id*.05,pos:[0,0]}))
  for(let i=0;i<180;i++){
    for(const w of list){if(!w.reaction&&!(w.held>0))w.z+=1.3/60;w.pos=[w.x,w.z];w.at=[...w.pos]}
    for(const w of list)elbow(w,list,[30,0],[0,0],1/60,x=>Math.abs(x)<.05)
  }
  const d=Math.hypot(list[0].at[0]-list[1].at[0],list[0].at[1]-list[1].at[1])
  say('two on one line between walls',d>.3&&list.every(w=>w.z>1.5),`${d.toFixed(2)} m apart after 3 s`)
}
if(bad)process.exitCode=1
