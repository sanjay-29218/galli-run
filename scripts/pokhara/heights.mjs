import sharp from 'sharp'
import {pokhara as city} from '../../src/city.js'
const tiles=[]
for(const lon of [83,84]){
  const raw=await sharp(city.osm+'/0'+lon+'.tif').toColourspace('b-w').raw({depth:'float'}).toBuffer()
  tiles.push(new Float32Array(raw.buffer,raw.byteOffset,3600*3600))
}
const [lon,lat]=city.origin,[sx,sz]=city.scale
function pixel(i,j){return tiles[i>=3600?1:0][3600*j+i%3600]}
export function sample(x,z){
  const u=Math.min(7198,Math.max(0,(lon-83+x/sx)*3600)),v=Math.min(3598,Math.max(0,(29-lat+z/sz)*3600))
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  return (1-b)*((1-a)*pixel(i,j)+a*pixel(i+1,j))+b*((1-a)*pixel(i,j+1)+a*pixel(i+1,j+1))-city.datum
}
