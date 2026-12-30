// Nothing of the life of the lake stands in a bench, a post, a tree or a market stall.
//   sh scripts/pokhara/run scripts/pokhara/life/clutter-check.mjs
import {solid} from './clutter.mjs'
import {spots} from '../../../data/pokhara/life-spots.js'
import {folk} from '../../../data/pokhara/life-folk.js'
const size={fires:2.3,yoga:2.4,corn:1,bicycles:1.9,stalls:1.6,beads:1.2};let bad=0,n=0
const test=(name,x,z,r)=>{n++;const m=[0,1,2,3].flatMap(i=>solid(x+(i&1?r:-r),z+(i&2?r:-r)));for(const [a,b,s] of m)if(Math.hypot(a-x,b-z)<r+s-.05){bad++;console.log(name,x,z,'meets something at',a.toFixed(1),b.toFixed(1),'r',s.toFixed(2));return}}
for(const [k,l] of Object.entries(spots))for(const [x,z] of l)test(k,x,z,size[k])
for(const [x,z,,what] of folk)test('person '+what,x,z,.22)
console.log(n,'places,',bad,'in the way of something');process.exitCode=bad?1:0
