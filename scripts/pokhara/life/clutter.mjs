// What stands about in the streets, told by the game's own builders: trees, posts, benches, bins,
// parked bicycles, market goods. solid(x, z) lists [x, z, radius] near a point.
import {Group} from 'three'
import {data,index} from './world.mjs'
const {greenery}=await import('../../../src/greenery.js'),{props}=await import('../../../src/props.js'),{localWires,streetObstacles,roadway}=await import('../../../src/streets.js')
const {streetModels}=await import('../../tyre-probes.mjs'),{Batch}=await import('../../../src/batch.js'),{oldTown}=await import('../../../src/houses.js'),{wayside}=await import('../../../src/pokhara/wayside.js')
const green=greenery(data,index),goods=props(new Group(),await streetModels(),null,data,index,false),drawn=new Set()
export function solid(x,z){
  for(let i=Math.floor((x-6)/64);i<=Math.floor((x+6)/64);i++)for(let j=Math.floor((z-6)/64);j<=Math.floor((z+6)/64);j++){
    const k=i+','+j;if(drawn.has(k))continue
    drawn.add(k);const b=new Batch(true);roadway(b,i,j,index,data,oldTown,{uniforms:{streetAtlas:true}});localWires(b,index.lanesIn(i,j),index,data,1,false)
    for(const _ of wayside(new Batch(true),i,j,index,data,true));
  }
  return green.near(x,z,streetObstacles(x,z,[])).concat(goods.near(x,z,false,true))
}
