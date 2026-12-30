// Someone stops in the middle of a busy road: traffic must get round them,
// without touching them, each other or a wall. node scripts/dodge-check.mjs [seconds]
import {lake} from './ground.mjs';import {broad} from './pokhara/sites.mjs';import {valley} from './load.mjs';import {cityIndex} from '../src/spatial.js';import {places} from '../src/places/index.js'
import {network} from '../src/navigation.js';import {within} from '../src/survey.js';import {createTraffic,intersects} from '../src/traffic.js';import {CARS} from '../src/car.js'
const d=valley(),ix=cityIndex(d,places),g=network(d.nodes,d.roads,within(d)),fps=15,seconds=+(process.argv[2]||150)
const sites=lake?broad:{Sallaghari:[9853,3693],NewRoad:[312,604],Kalanki:[-2707,1423],Tinkune:[3995,2296],Patan:[1570,3645],Araniko:[9745,3766],Bhaktapur:[11345,3717]}
let worst=0
for(const [site,at] of Object.entries(sites))for(const kind of ['taxi','moto','walk']){
  let l,near=Infinity
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(const o of ix.lanesIn(Math.floor(at[0]/64)+i,Math.floor(at[1]/64)+j)){
    const far=Math.hypot((o.a[0]+o.b[0])/2-at[0],(o.a[1]+o.b[1])/2-at[1])
    if(o.k>=2&&o.w>=6&&o.d2>12**2&&far<near){near=far;l=o}
  }
  const n=Math.hypot(l.dx,l.dz),dir=l.way||1
  const fx=l.dx/n*dir,fz=l.dz/n*dir,off=l.way?0:l.w*.22,heading=Math.atan2(fx,-fz)
  const x=(l.a[0]+l.b[0])/2+fz*off,z=(l.a[1]+l.b[1])/2-fx*off,p=[x,z]
  const t=createTraffic(null,{data:d},null,ix,g,d.nodes,false),passed=new Set(),side=new Map()
  const me={x,z,fx,fz,l:kind==='taxi'?CARS.taxi.length/2:kind==='moto'?1:.35,w:kind==='taxi'?CARS.taxi.width/2:kind==='moto'?.4:.35}
  let jam=0,overlap=0,touch=0,walls=0,held=0
  for(let i=0;i<seconds*fps;i++){
    t.update(p,heading,1/fps,{kind,pos:p,heading,speed:0});t.events()
    const cars=t.inspect().filter(c=>!c.parked)
    let still=0
    for(const c of cars){
      const u=(c.x-x)*fx+(c.z-z)*fz,d=Math.hypot(c.x-x,c.z-z)
      if(d<18&&c.wait>3)still++
      if(d<7){const s=Math.sign(u);if(side.has(c.id)&&side.get(c.id)!==s)passed.add(c.id);side.set(c.id,s)}
      if(i>fps*2&&intersects(c,me))touch++
      for(const o of cars)if(o.id<c.id&&intersects(c,o))overlap++
      if(d<25&&ix.inside(c.x,c.z,c.w))walls++
    }
    if(i>fps*30&&still>=2){jam++;held=Math.max(held,still)}
  }
  const share=jam/(seconds-30)/fps;worst=Math.max(worst,share)
  console.log(site.padEnd(11),kind.padEnd(5),'got past',String(passed.size).padStart(3),' queue share',share.toFixed(2),'longest',held,{overlap,touch,walls})
  if(overlap||touch||walls||share>.5)process.exitCode=1
}
console.log('worst queue share',worst.toFixed(2))
