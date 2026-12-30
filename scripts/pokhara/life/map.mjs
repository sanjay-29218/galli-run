// Where things are, for choosing places by hand: the lake as letters, and the ways between points.
//   sh scripts/pokhara/run scripts/pokhara/life/map.mjs
import {index,places,rise,water} from './world.mjs'
const w={water}
const [x0,z0,x1,z1,step]=(process.argv[2]??'-3400,-1900,200,1300,40').split(',').map(Number)
for(let z=z0;z<=z1;z+=step){let s=String(z).padStart(6)+' ';for(let x=x0;x<=x1;x+=step*.5)s+=w.water(x,z)?'~':index.inside(x,z,.1)?'#':index.nearest(x,z)?.d<step*.25?'+':'.';console.log(s)}
for(const p of places)if(Math.hypot(p.at[0]+1300,p.at[1])<6000)console.log(p.name,p.at.map(Math.round).join(),p.radius,'h',rise(...p.at).toFixed(1))
