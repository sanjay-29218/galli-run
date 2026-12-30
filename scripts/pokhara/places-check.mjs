import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {pokhara} from '../../src/city.js'
// The gorge and the caves hang on the relief.
globalThis.TERRAIN=gzipSync(readFileSync(pokhara.packs+'/terrain.bin')).toString('base64')
const {Batch}=await import('../../src/batch.js'),places=await import('../../src/pokhara/places/index.js'),{inside}=await import('../../src/pokhara/places/site.js')
assert.ok(Object.keys(places).length>=40)
;(await import('../../src/pokhara/solids.js')).firm(places)
const ids=new Set()
let bad=0
for(const [key,p] of Object.entries(places)){
  const check=(ok,msg)=>{if(!ok){bad++;console.error(key,msg)}}
  for(const id of p.ids){check(!ids.has(id),'duplicate ID');ids.add(id)}
  for(const [x,z] of p.stops)for(const other of Object.values(places))check(!other.solids.some(poly=>inside(poly,x,z)),'stop inside '+other.name)
  const counts=[0,0]
  for(const part of p.sections??[p])for(const near of [true,false]){
    const b=new Batch()
    part.draw(b,near)
    const data=b.data.buffer.subarray(0,b.data.length)
    check(data.length%30===0&&data.every(Number.isFinite),'invalid vertex')
    let r=0
    // Inside its own circle, or that of the whole place it belongs to.
    for(let i=0;i<data.length;i+=10){const x=data[i],z=data[i+2];r=Math.max(r,Math.min(Math.hypot(x-part.at[0],z-part.at[1])-part.radius,Math.hypot(x-p.at[0],z-p.at[1])-p.radius))}
    check(r<=.01,(part.part??part.name)+' reaches '+r+' too far')
    const n=data.length/30
    counts[near?0:1]+=n
    // A single building, or a place of many parts such as the falls and the round stair.
    check(n<=(near?p.budget??(p.sections?45000:20000):5000),part.name+' budget '+n)
  }
  console.log(key,...counts)
}
assert.equal(bad,0)

// Sample actual walk lines at 5 cm. A disconnected landing or a solid across
// a staircase must fail even if every individual tread is short enough.
function walk(key,points){
  const place=places[key]
  let prev=place.floor(...points[0])??0
  for(let i=1;i<points.length;i++){
    const p=points[i-1],q=points[i],n=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])*20)
    for(let j=1;j<=n;j++){
      const [x,z]=p.map((v,k)=>v+(q[k]-v)*j/n)
      const y=place.floor(x,z)??0
      assert.ok(Math.abs(y-prev)<=.301,key+' step at '+[x,z]+' from '+prev+' to '+y)
      assert.ok(!place.solids.some(poly=>inside(poly,x,z)),key+' blocked at '+[x,z])
      prev=y
    }
  }
}
// Hilltops (pk-ridge): up every stair, round every terrace.
const on=(p,a)=>(u,v)=>[p.at[0]+u*Math.cos(a)-v*Math.sin(a),p.at[1]+u*Math.sin(a)+v*Math.cos(a)]
const loop=(P,r,a,b)=>Array.from({length:80},(_,i)=>{const t=a+(b-a)*i/79;return P(r*Math.sin(t),r*Math.cos(t))})
{const P=on(places.peace,-1.2009)
  walk('peace',[P(0,32),P(0,9.6)]);walk('peace',[P(0,18.2),P(4.1,17.4),P(4.1,14.6)])
  walk('peace',loop(P,9.9,.02,6.26));walk('peace',loop(P,14.2,.29,5.99))}
{const P=on(places.shiva,.57)
  walk('shiva',[P(-1,43.2),P(4.6,36),P(5.2,27),P(9,24.5),P(4.7,15.6),P(0,14.6),P(-4.7,15.6),P(-8.9,24)])
  walk('shiva',loop(P,12.15,.5,5.78))}
{const P=on(places.tower,.58)
  walk('tower',[P(0,24.4),P(0,3),P(3,2.5),P(3,-3.4)]);walk('tower',[P(0,24.4),P(6.4,21.6),P(6,-7.6),P(0,-7.6),P(0,-14.6),P(9,-14.6)])
  walk('tower',[P(0,24.4),P(0,31)])}
{const [x,z]=places.meadow.stops[1];walk('meadow',[[x,z],[x+.889*9,z+.459*9]])}
// Bindhyabasini stands on real slopes: scripts/pokhara/old-check.mjs walks it on the terrain.
for(const key of ['tower','zip','hemja']){
  const p=places[key],start=p.stops[0].slice(0,2)
  walk(key,[start,start.map((v,i)=>p.at[i]+(v-p.at[i])*.18)])
}
// Below the ground: steps, bars and rock as the session meets them, down and out again.
const deep=Object.values(places).filter(p=>p.deep).map(p=>p.deep)
function ground(x,z,y){
  let top=null
  for(const f of deep.map(d=>d.floor).concat(Object.values(places).filter(p=>p.floor&&Math.abs(x-p.at[0])<=p.radius&&Math.abs(z-p.at[1])<=p.radius).map(p=>p.floor))){
    const h=f?.(x,z,y)
    if(h!=null&&(top===null||h>top))top=h
  }
  return top??0
}
function descend(key,points,y=0){
  let [x,z]=points[0]
  for(const [u,v] of points.slice(1))for(let n=0;Math.hypot(u-x,v-z)>.08&&n<2000;n++){
    const d=Math.hypot(u-x,v-z),X=x+(u-x)/d*.06,Z=z+(v-z)/d*.06,h=ground(X,Z,y)
    assert.ok(Math.abs(h-y)<=.42,key+' step at '+[X,Z]+' from '+y+' to '+h)
    assert.ok(!deep.some(d=>d.barred?.(X,Z,y)),key+' barred at '+[X,Z])
    assert.ok(y<-2.2||!Object.values(places).some(p=>p.solids.some(s=>inside(s,X,Z))),key+' blocked at '+[X,Z])
    x=X;z=Z;y=h
  }
  return y
}
const hall=(p,to)=>p.cave.st.filter((_,i)=>i%5===3&&i<p.cave.st.length*to).map(s=>[s.x,s.z])
const g=places.gupt,round=[g.stops[0].slice(0,2),...[7.6,5.3].map(r=>[g.at[0]+r*Math.cos(210*Math.PI/180),g.at[1]+r*Math.sin(210*Math.PI/180)])]
for(let a=205;a>-36;a-=5)round.push([g.at[0]+5.3*Math.cos(a*Math.PI/180),g.at[1]+5.3*Math.sin(a*Math.PI/180)])
const ways={gupt:[...round,...hall(g,.2)],mahendra:null,bat:null}
for(const key of ['mahendra','bat']){const p=places[key];ways[key]=[p.F(-2.4,.5),p.F(1,.6),p.F(p.D,.5),...hall(p,.85)]}
for(const [key,way] of Object.entries(ways)){
  const low=descend(key,way)
  assert.ok(low<-3.5,key+' never goes underground')
  assert.ok(Math.abs(descend(key,[...way].reverse(),low))<.3,key+' has no way out')
}
// Whoever falls lands in the river, below every bridge, and is carried off.
for(const [x,z] of [[2286,-1488],[2340,-1012],[-908.5,2171]]){const y=ground(x,z,-1);assert.ok(y<-9&&deep.some(d=>d.torrent?.(x,z)),'no river at '+[x,z,y])}
assert.equal(ground(2290,-1510.5,0),0,'the bridge carries')
for(const [x,z] of [[-1301,184],[-1432,235]])assert.ok(Object.values(places).some(p=>p.floor?.(x,z)>.3))
