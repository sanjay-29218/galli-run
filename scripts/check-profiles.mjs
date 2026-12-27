import {readFileSync} from 'node:fs'
import { length,lerp } from '../src/navigation.js'
const data=JSON.parse(readFileSync('data/kathmandu.json'))
const inside=(p,ring)=>{
 let on=false
 for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
   const x=ring[i]*.1,y=ring[i+1]*.1,u=ring[j]*.1,v=ring[j+1]*.1
   if(y>p[1]!==v>p[1]&&p[0]<(u-x)*(p[1]-y)/(v-y)+x)on=!on
 }
 return on
}
const conflicts=new Map()
let dist=0,n=0
for(let i=1;i<data.route.length;i++){
 const a=data.nodes[data.route[i-1]], b=data.nodes[data.route[i]],d=length(a,b)
 const check=data.buildings.filter(([ring])=>ring.some((x,i)=>i%2===0&&Math.abs(x*.1-(a[0]+b[0])/2)<d/2+50&&Math.abs(ring[i+1]*.1-(a[1]+b[1])/2)<d/2+50))
 for(let m=0;m<d;m+=.25){
   const p=lerp(a,b,m/d)
   for(const [ring,,,type,,seed] of check)if(inside(p,ring)){
     if(!conflicts.has(seed))conflicts.set(seed,[Math.round((dist+m)*100)/100,0,type])
     conflicts.get(seed)[1]+=.25
   }
   n++
 }
 dist+=d
}
console.log('Route samples',n,'Footprint conflicts [start, metres inside, landmark type]',Array.from(conflicts))
