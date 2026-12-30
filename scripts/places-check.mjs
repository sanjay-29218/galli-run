// Places build one step per picture, stay up until replaced, and are let go afterwards.
import assert from 'node:assert/strict'
import {Group} from 'three'
import {createPlaces} from '../src/places.js'
import {places} from '../src/places/index.js'
const near=new Group(),far=new Group(),go=createPlaces(near,far,{},{},true,{shapeOf(){}})
const patan=places.find(p=>p.name.startsWith('Patan')),at=d=>[patan.at[0]+patan.radius+d,patan.at[1]]
let worst=0;const step=f=>{const t=performance.now();go(f,false);worst=Math.max(worst,performance.now()-t)}
go(at(400),true);const n=far.children.length;assert(n>=1,'far shapes at once on arrival')
let gap=0
for(let d=400;d>-40;d-=.5){step(at(d));if(!near.children.length&&!far.children.length)gap++}
assert(!gap,'never blank on the way in');assert(near.children.length>=1,'near shape up close')
// Turning back halfway through must not block the others.
for(let i=0;i<200;i++)step(at(i%2?59:90))
for(const p of places)for(let i=0;i<8;i++)step([p.at[0]+p.radius+20,p.at[1]])
// The detailed places take up to about 50 pictures, still under a second.
// Approach the last streamed mesh, including sites with independent sections.
const end=places.at(-1).sections?.at(-1)??places.at(-1);for(let i=0;i<60;i++)step([end.at[0]+end.radius+20,end.at[1]])
assert(near.children.length>=1,end.name+' built after the round')
for(let i=0;i<9;i++)step([-3000,5500]);assert.equal(near.children.length+far.children.length,0,'all put away')
console.log('places OK, longest step',worst.toFixed(1),'ms')
