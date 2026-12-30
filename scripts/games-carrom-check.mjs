// Carrom without a page: a break scatters the flower, nothing overlaps or leaves the board,
// a straight shot goes in, and boards end with the better side ahead.
import assert from 'node:assert/strict'
import {newBoard,put,shoot,step,shots,left,HALF,MAN,LINE} from '../src/games/carrom-rules.js'
const run=b=>{let n=0;while(b.state==='slide'&&n++<60*20)step(b,1/60);assert(n<1200,'never comes to rest');for(const m of b.men)assert(Number.isFinite(m.x+m.y)&&Math.abs(m.x)<=HALF&&Math.abs(m.y)<=HALF)}
{
  const b=newBoard();for(const m of b.men)for(const q of b.men)if(m!==q)assert(Math.hypot(m.x-q.x,m.y-q.y)>=MAN*2-1e-6)
  assert.equal(left(b,0),9);assert.equal(left(b,1),9)
  put(b,0);shoot(b,0,1);run(b);assert(b.men.filter(m=>Math.hypot(m.x,m.y)>8).length>=6,'the break moves too little')
  const s=newBoard();for(const m of s.men)if(m.kind!=='white'||s.men.indexOf(m)>2)m.in=m.kind!=='black';let k=0
  for(const m of s.men)if(!m.in){m.x=-20+k*5;m.y=-30+(k%3)*4;k++}
  const w=s.men.find(m=>m.kind==='white');w.in=false;w.x=26;w.y=-22;s.queen=0
  const other=s.men.find(m=>m!==w&&m.kind==='white');other.in=false;other.x=-30;other.y=20
  const [first]=shots(s,0);put(s,first.x);shoot(s,first.angle,first.power);run(s);assert(w.in||other.in,'an open man was missed')
}
const won=[]
for(const level of [0,2]){
  let n=0,turns=0;const games=5
  for(let g=0;g<games;g++){
    const b=newBoard({level,seed:g*9+level+1});let i=0;put(b,0)
    while(b.state!=='over'&&i++<30*1500){
      // You: a fair hand that picks the plainest shot.
      if(b.state==='aim'&&!b.turn){const [s]=shots(b,0);put(b,s.x);shoot(b,s.angle+(b.roll()+b.roll()-1)*.03,s.power);turns++}
      for(const e of b.events.splice(0));step(b,1/30)
    }
    assert.equal(b.state,'over','a board without an end: '+left(b,0)+':'+left(b,1));n+=b.won===0
  }
  won.push(n);console.log('level',level,'won',n,'of',games,'your shots a board',(turns/games).toFixed(0))
}
assert(won[0]>=won[1],'levels '+won)
console.log('Carrom holds.')
