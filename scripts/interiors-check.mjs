// The rooms behind the doors: node scripts/interiors-check.mjs [--doors]
// Rules only, no page: where the doors are, that every room can be walked and nothing overlaps.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {KINDS,kindOf,isOpen,mix} from '../src/interiors/doors.js'
import {plan,present,settle,free,box,SIZE} from '../src/interiors/plans.js'
import {goods,spend,lines} from '../src/interiors/talk.js'
import {irradiance,lights} from '../src/interiors/light.js'

assert.equal(kindOf('Tibetan Momo Hut'),'momo');assert.equal(kindOf('चिया चौतारी'),'chiya')
assert.equal(kindOf('Hotel Everest'),null);assert.equal(kindOf('Steak House'),null)
assert(!isOpen('craft',22)&&isOpen('lodge',3))
for(const kind of Object.keys(KINDS))for(let n=0;n<40;n++){
  const seed=mix(n*77+5),p=plan({kind,seed}),q=plan({kind,seed}),name=kind+' '+n
  assert.deepEqual(p.items,q.items)
  for(const b of p.boxes){
    assert(b.x-b.hx>-.03&&b.x+b.hx<p.W+.03&&b.z-b.hz>-.03&&b.z+b.hz<p.D+.03,name+': '+b.type+' in the wall')
    assert(b.y1<=p.H,name+': '+b.type+' through the ceiling')
  }
  const solid=p.boxes.filter(b=>b.solid)
  for(let i=0;i<solid.length;i++)for(let j=0;j<i;j++){
    const a=solid[i],b=solid[j],ox=a.hx+b.hx-Math.abs(a.x-b.x),oz=a.hz+b.hz-Math.abs(a.z-b.z)
    assert(!(ox>.03&&oz>.03),`${name}: ${a.type} stands in ${b.type}`)
  }
  // Flood fill in 10 cm steps from the door: everything one can do has to be in reach.
  const bodies=p.people.map(o=>o.at),G=.1,key=(i,j)=>i*1000+j,seen=new Set(),open=[]
  const s=settle(p,p.start,bodies);assert(Math.hypot(s[0]-p.start[0],s[1]-p.start[1])<.3,name+': the doorway is blocked')
  const push=(i,j)=>{if(!seen.has(key(i,j))&&free(p,[i*G,j*G],bodies)){seen.add(key(i,j));open.push([i,j])}}
  for(let i=-3;i<4;i++)for(let j=-3;j<4;j++)push(Math.round(s[0]/G)+i,Math.round(s[1]/G)+j)
  while(open.length){const [i,j]=open.pop();push(i+1,j);push(i-1,j);push(i,j+1);push(i,j-1)}
  const reach=([x,z],r)=>[...seen].some(k=>Math.hypot(Math.floor(k/1000)*G-x,k%1000*G-z)<r)
  if(p.owner)assert(reach(p.owner,.6),name+': no way to the owner')
  for(const t of p.seats)assert(reach(t.at,.85),name+': no way to a seat')
  if(p.bed)assert(reach(p.bed,.6),name+': no way to the bed')
  if(p.bowl)assert(reach(p.bowl,.6),name+': no way to the bowls')
  if(p.window)assert(reach([p.window.at,p.D-.4],.8),name+': no way to the window')
  assert(seen.size>60,name+': no floor')
  // No picture hangs half behind a cupboard, and none over another.
  const flat=p.cards.map(([n,x,y,z,r,w,h])=>({n,r,a:r&1?z:x,y,w,h,off:r===0?z:r===1?x:r===3?p.W-x:p.D-z,x,z}))
  for(const [i,q] of flat.entries()){
    if(q.off>.05)continue
    for(const b of p.boxes){
      const away=q.r===0?b.z-b.hz:q.r===1?b.x-b.hx:q.r===3?p.W-b.x-b.hx:p.D-b.z-b.hz,half=q.r&1?b.hz:b.hx,mid=q.r&1?b.z:b.x
      if(away<.3)assert(Math.abs(mid-q.a)>half+q.w/2-.03||b.y1<q.y-q.h/2+.03||b.y0>q.y+q.h/2,`${name}: ${q.n} behind ${b.type}`)
    }
    for(const o of flat.slice(i+1))if(o.r===q.r&&o.off<.05)assert(Math.abs(o.a-q.a)>(o.w+q.w)/2||Math.abs(o.y-q.y)>(o.h+q.h)/2,`${name}: ${q.n} over ${o.n}`)
  }
  for(let h=0;h<24;h++){const n=present(p,h).length;assert(n<=4&&(kind==='lodge'||n>0))}
  // Bright enough to see by day and by night, never blinding.
  for(const day of [[.02,.02,.03],[.5,.52,.55]]){
    const l=irradiance(lights(p,day),[p.W/2,1.2,p.D/2]),v=l.total
    assert(v>.12&&v<3,`${name}: light ${v.toFixed(2)}`)
  }
}
for(const kind in KINDS){
  assert(lines[kind].length>=3)
  for(const g of goods[kind]??[])assert(Number.isInteger(g.price)&&g.price>=0&&g.price<=500&&g.name)
}
// Money: what is too dear is not sold, the first tea of a player with nothing is a gift.
let purse=30;const pay=n=>purse>=n&&(purse-=n,true)
assert.equal(spend({price:25},pay,{}),'paid');assert.equal(purse,5)
const past={};assert.equal(spend({price:25,gift:true},pay,past),'gift');assert.equal(spend({price:25,gift:true},pay,past),'short')

// Shader texts carry comment lines that only the build takes out (scripts/build.mjs); do the same here.
registerHooks({load(url,context,next){
  const r=next(url,context)
  return /\/src\/.*\.js$/.test(url)&&r.source?{...r,source:String(Buffer.from(r.source)).replace(/^[ \t]*\/\/(?!!).*$/gm,'')}:r
}})
// Every thing in a plan has a drawing, every number is one, and a room stays light to draw.
{
  const {Batch}=await import('../src/batch.js'),{draw,shrine,dish,counts}=await import('../src/interiors/draw.js')
  const whole=b=>{const a=b.data.buffer??b.data;for(let i=0;i<b.data.length;i++)if(!Number.isFinite(a[i]))return false;return true}
  for(const kind in KINDS){
    const p=plan({kind,seed:12345}),b=new Batch();draw(b,p,[-8000,-8000]);shrine(b,p,[-8000,-8000])
    assert(whole(b)&&b.data.length>9000,kind+': drawing')
    for(const [type] of p.items)assert(counts.types.includes(type),kind+': no drawing of '+type)
  }
  for(const g of Object.values(goods).flat())if(g.dish){const b=new Batch();dish(b,g.dish,[1,1,.7],[0,0]);assert(whole(b)&&b.data.length,g.dish)}
}
// The room's light goes into the city's shader at a place that must keep its name.
{
  const {fragment}=await import('../src/surfaces.js'),{health}=await import('../src/health.js')
  assert(fragment.includes('vec3 cityIrradiance(vec3 p,vec3 n,float sh,float ao,float night){'))
  const life=health();life.hurt(40);life.heal(12);assert.equal(life.hp,72);life.heal(100);assert.equal(life.hp,100);life.hurt(200);life.heal(50);assert.equal(life.hp,0)
}

if(process.argv.includes('--doors')){
  const {valley}=await import('./load.mjs'),{cityIndex}=await import('../src/spatial.js'),{places}=await import('../src/places/index.js')
  const {finder}=await import('../src/interiors/find.js'),{chooseDoors,standing}=await import('../src/interiors/doors.js')
  const data=valley(),index=cityIndex(data,places),t=performance.now()
  const list=()=>{const g=chooseDoors(finder(data,index,places));for(;;){const r=g.next();if(r.done)return r.value}}
  const doors=list();console.log(Math.round(performance.now()-t),'ms')
  const count={};for(const d of doors){
    count[d.kind]=(count[d.kind]??0)+1
    assert(!index.inside(...d.at,.4)&&!index.wet(...d.at),d.name)
    assert(Math.hypot(d.at[0]-d.x,d.at[1]-d.z)<1.4)
  }
  assert.deepEqual(list().map(d=>d.number),doors.map(d=>d.number))
  // Buying takes the money once and saves it; what one cannot pay changes nothing.
  const {createMissions}=await import('../src/missions.js'),kept={},game=createMissions({data,index,save:{get:()=>({money:100}),set:v=>Object.assign(kept,v)}})
  assert(game.spend(25)&&game.money===75&&kept.money===75);assert(!game.spend(500)&&game.money===75)
  assert(doors.length>=50&&doors.length<=70,'doors: '+doors.length)
  for(const k in KINDS)assert(count[k]>=3,k+' '+count[k])
  console.log(count);for(const d of doors)console.log(d.kind,d.name||'-',d.at.map(v=>v.toFixed(1)).join(','))
}
console.log('Rooms: walkable, lit, nothing overlaps.')
