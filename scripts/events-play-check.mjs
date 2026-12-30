// Plays every festival and every small event of src/events on the real map without a picture:
// real scenes, things and rules, only the drawn people are left out. Checks that nobody and
// nothing stands in a wall, walks into the player, gets lost or stays behind.
// node scripts/events-play-check.mjs [festivals|street]
import {build} from 'esbuild'
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import * as T from 'three'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {extras} from '../src/landmarks/index.js'
import {network} from '../src/navigation.js'
import {festivalOf} from '../src/events/calendar.js'
const out=await build({entryPoints:['src/events/index.js'],write:false,bundle:true,logLevel:'error',format:'esm',target:['es2022'],plugins:[{name:'no-people',setup(b){
  b.onLoad({filter:/events\/people\.js$/,namespace:'file'},()=>({contents:"import {POSES as P} from 'real-people';export const POSES=P;export const troupes=()=>{const casts=new Map(),all=new Set();return {casts,all,add(a){for(const p of a.role.poses)if(!P[p])throw Error('No pose '+p);all.add(a)},remove(a){all.delete(a)},async rehearse(){},update(){for(const a of all)if(!a.gone&&!P[a.pose])throw Error('No pose '+a.pose);else if(!a.gone&&!a.role.poses.includes(a.pose))throw Error(a.pose+' not baked for '+JSON.stringify(a.role.with??a.role.kind))},dispose(){}}}"}))
  b.onResolve({filter:/^real-people$/},()=>({path:process.cwd()+'/src/events/people.js',namespace:'real'}))
  b.onLoad({filter:/.*/,namespace:'real'},async()=>({contents:(await import('node:fs')).readFileSync('src/events/people.js','utf8'),resolveDir:process.cwd()+'/src/events'}))
}}]})
const folder=mkdtempSync(tmpdir()+'/events-'),file=folder+'/events.mjs';writeFileSync(file,out.outputFiles[0].contents)
const {events}=await import(pathToFileURL(file));rmSync(folder,{recursive:true})
const only=process.argv[2],data=valley();data.add(extras)
const index=cityIndex(data,places),graph=network(data.nodes,data.roads,null,true),scene=new T.Scene(),people=new T.Scene()
let bad=0;const wrong=(...a)=>{bad++;if(bad<30)console.log('WRONG',...a)},cars=[],weather={rain:0,cloud:.1,fog:0}
const v=x=>({value:x}),uniforms={evening:v(new T.Vector4(0,0,1,12)),night:v(0),wet:v(0)}
console.error=(...a)=>{wrong(...a.map(e=>e?.message??e),a.at(-1)?.stack?.split('\n')[3]?.trim())}
const parked=(kind,x,z,heading)=>{const c={kind,x,z,heading,turn:Math.PI-heading,fx:Math.sin(heading),fz:-Math.cos(heading),l:2.4,w:.95,speed:0,parked:true,owned:true};cars.push(c);return c}
const guests=[],animals={guest(kind,x,z,id){const a={kind,x,z,id,scale:1,move:0,phase:0};guests.push(a);return a},leave(a){guests.splice(guests.indexOf(a),1)}}
const kit={T,scene,people,index,nodes:data.nodes,edges:graph.edges,small:false,uniforms,notify(){},traffic:()=>({park:parked,inspect:()=>cars}),animals:()=>animals,blocked:()=>false,
  sky:{now:()=>({...weather}),set:w=>Object.assign(weather,w)},receiveCityShadows:m=>m,lit:{},models:{},terrainUniforms:{terrainMap:v(null)},terrainVertex:''}
const world=events(kit);await world.warm(async()=>{})
const c={pos:[0,0],look:[0,-1],ride:null,hour:12,month:7,job:null,air:false}
function play(name,seconds,pos,hour){
  c.pos=pos;c.hour=hour;let walls=0,most=0,close=9,who='',large=0,when=''
  for(let t=0;t<seconds;t+=.05){
    const at=performance.now();world.update(.05,c);const took=performance.now()-at;if(t>1&&took>large){large=took;when=t.toFixed(1)+' s '+world.live.map(q=>q.event?.kind??q.festival)}
    if(Math.round(t*20)%10)continue
    let n=0
    for(const q of world.live)for(const a of q.actors)if(!a.gone){
      n++;if(!Number.isFinite(a.x+a.z+a.y+a.yaw)){wrong(name,'lost',a.role.with);a.gone=true;continue}
      if(index.inside(a.x,a.z,.02)){walls++;who=(a.role.with??a.role.kind)+' '+a.pose+' '+a.x.toFixed(1)+','+a.z.toFixed(1)}
      if(t>4&&!a.fixed)close=Math.min(close,Math.hypot(a.x-pos[0],a.z-pos[1]))
    }
    for(const q of world.live)for(const o of q.things)for(const s of o.spec.solid)if(!Number.isFinite(o.x+o.z))wrong(name,'thing lost',o.name)
      else{const h=Math.PI-o.yaw,x=o.x+s[0]*Math.cos(h)+s[1]*Math.sin(h),z=o.z-s[0]*Math.sin(h)+s[1]*Math.cos(h);if(index.inside(x,z,s[2]*.8)){wrong(name,o.name,'in a wall at',x.toFixed(1),z.toFixed(1));break}}
    most=Math.max(most,n)
  }
  console.log(name.padEnd(12),'people',most,'nearest',close.toFixed(2),'slowest step',large.toFixed(1)+' ms at',when,'in walls',walls,who)
  if(walls>most*seconds*2*.01)wrong(name,'people in walls',walls,who)
}
const nothing=name=>{const left=world.live.length+guests.length+cars.length;if(left)wrong(name,'left behind',world.live.length,guests.length,cars.length);if(weather.rain)wrong(name,'left the rain on')}
if(only!=='street')for(const f of world.festivals){
  world.choose(f.id);const at=f.id==='dashain'?[640,425]:[...festivalOf(f.id).at];play(f.id,45,at,f.hour)
  if(!world.live.some(t=>t.festival))wrong(f.id,'did not open')
  c.pos=[at[0]+900,at[1]];world.update(.05,c);world.choose(null);world.update(.05,c);if(world.live.some(t=>t.festival))wrong(f.id,'stayed')
  world.plan.clear();for(let i=0;i<20;i++)world.update(.1,c)
}
if(only!=='festivals'){
  const hours={wedding:12,band:9,cricket:16,powercut:20,tanker:8,pushbus:12,dogs:23,puja:6.5,school:16,shower:14,bricks:9}
  for(const kind of world.kinds){
    let e=null,pos
    for(const p of [[-330,262],[318,-151],[211,400],[1573,3634],[2300,900],[-734,-3144]]){pos=[...p];c.pos=pos;c.hour=hours[kind];world.update(.05,c);e=world.now(kind);if(e)break}
    if(!e){wrong(kind,'found no place');continue}
    play(kind,60,pos,hours[kind])
    world.plan.clear();c.air=true;c.pos=[pos[0]+500,pos[1]];for(let i=0;i<30;i++)world.update(.1,c);world.plan.clear();for(let i=0;i<30;i++)world.update(.1,c)
    nothing(kind);c.air=false
  }
}
world.choose(null);world.dispose()
if(people.children.length||scene.children.length)wrong('meshes left',people.children.length,scene.children.length)
console.log(bad?bad+' WRONG':'Events play check passed.');process.exit(bad?1:0)
