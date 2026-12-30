import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {tuCricket as p,centre,bays,chair,depth,seat,ground} from '../src/places/tu-cricket.js'
import {round,release,trajectory,recovery,pickup} from '../src/cricket-round.js'
import {Batch} from '../src/batch.js'
import {newSession,PACE} from '../src/session.js'
import {network} from '../src/navigation.js'
import {within} from '../src/survey.js'
const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data))
const session=newSession(data,index,graph)
assert.ok(places.includes(p))
for(const [x,z] of p.trees)assert(!index.inside(x,z,.55))
for(const [,x,z] of p.parked)assert(!index.inside(x,z,1.35))
for(const [x,z] of p.stops)assert(!index.inside(x,z,.45))
for(let i=0;i<60;i++){
  const a=i*Math.PI/30
  for(let r=0;r<65;r+=1.5)assert(!index.inside(...ground(r*Math.cos(a),r*Math.sin(a)),.42))
}
let seats=0
for(const bay of bays){
  for(let j=0;j<24;j++){
    const {n}=seat(bay,j,0)
    for(let k=0;k<n;k++){
      const s=seat(bay,j,k)
      assert.deepEqual(chair(...s.at).at,s.at)
      assert.equal(index.level(...s.at),s.y);seats++
    }
    assert(!chair(...bay.p(.91,depth(j)+.4)))
  }
  // Climb the open side of each stair through both terraces.
  const a=bay.a+Math.PI*.91/36
  session.visit(bay.p(.91,72),a)
  for(let i=0;i<460;i++)session.step(1/60,[Math.sin(a),-Math.cos(a),PACE])
  assert(session.state().y>6.4,'stair at '+bay.a+' reached '+session.state().y)
}
for(const near of [false,true]){
  const b=new Batch();p.draw(b,near)
  const mesh=b.finish({})
  for(const n of mesh.geometry.attributes.position.data.array)assert(Number.isFinite(n))
  assert(mesh.geometry.index.count/3<=(near?45000:5000))
  console.log(near?'near':'far',mesh.geometry.index.count/3,'triangles')
}
const demo=round()
demo.step(release);assert.equal(trajectory(demo)[2],-9.45)
demo.step(demo.contact-release);assert.equal(demo.result,4)
demo.step(2.1);assert(demo.cheer)
for(const [offset,expected] of [[0,6],[-.14,4],[-.24,2],[-.33,1],[.5,0]]){
  const game=round();game.hit()
  for(let i=0;i<12;i++){
    const contact=game.contact
    game.step(contact+offset-game.t);game.hit();game.hit()
    game.step(contact+1-game.t);assert.equal(game.result,expected)
    if(expected===1||expected===2){
      const [,x,z]=pickup(game)
      game.step((expected===1?1.52:2.46)-1-.001)
      const [a,,b]=trajectory(game)
      assert(Math.hypot(x-a,z-b)<.03)
    }
    game.step(contact+recovery(expected)+.05-game.t)
  }
  assert(game.done);assert.equal(game.runs,12*expected)
  game.hit();assert(game.playing);assert.equal(game.runs,0)
}
console.log('TU ground OK',centre,seats,'chairs,',bays.length,'stairs, two overs and replay')
