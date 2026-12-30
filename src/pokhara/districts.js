// Which Pokhara a spot belongs to. The valley floor falls from the gorge in the north to the
// airports in the south, so what stands well above that slope is a hill village.
import {rise} from '../terrain.js'
import {oldTown} from './towns.js'
const FLOOR=[[-9000,235],[-7750,215],[-5250,165],[-3000,120],[-1000,72],[0,45],[1000,27],[2500,0],[4000,-25],[9500,-170]]
function floorAt(z){
  let k=1
  while(k<FLOOR.length-1&&FLOOR[k][0]<z)k++
  const [a,h]=FLOOR[k-1],[b,g]=FLOOR[k],t=Math.max(0,Math.min(1,(z-a)/(b-a)))
  return h+(g-h)*t
}
const along=(x,z,[a,b],[c,d])=>{
  const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)))
  return Math.hypot(x-a-u*t,z-b-v*t)
}
// lake: hotels, cafés and gear shops of Baidam · market: Chipledhunga, Mahendra Pul, New Road,
// Prithvi Chowk · village: stone houses on the slopes · field: Hemja, Pame, the south · town: the rest.
export function district(x,z){
  if(rise(x,z)-floorAt(z)>42)return 'village'
  if(oldTown(x,z))return 'old'
  if(x>-1420&&x<-520&&z>-1500&&z<1150||along(x,z,[-620,300],[-330,840])<230)return 'lake'
  if(along(x,z,[1790,-1700],[1700,40])<230||along(x,z,[1850,-1500],[2230,-1510])<210||along(x,z,[1700,0],[1250,150])<120)return 'market'
  if(x<-1420||z>3300||x>3700||z<-4700&&x<200||x<-200&&z<-1500)return 'field'
  return 'town'
}
// Slope of the ground, metres per metre, and the way down.
export function slope(x,z){
  const u=(rise(x+9,z)-rise(x-9,z))/18,v=(rise(x,z+9)-rise(x,z-9))/18,s=Math.hypot(u,v)
  return [s,s?-u/s:0,s?-v/s:0]
}
// Steep woods: closed forest with clearings round Raniban, belts and patches elsewhere.
const grain=(a,b)=>{let n=Math.imul(a,374761393)^Math.imul(b,668265263);n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
export function forest(x,z){
  if(district(x,z)!=='village')return false
  // Raniban and its ridge are one wood; on the other hills trees keep to the steep places.
  const south=x<-350&&z>250&&x>-6500&&z<4200,steep=slope(x,z)[0]
  if(steep<(south?.2:.3))return false
  const u=x/95,v=z/95,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  return (grain(i,j)*(1-a)+grain(i+1,j)*a)*(1-b)+(grain(i,j+1)*(1-a)+grain(i+1,j+1)*a)*b>(south?.3:.62-.9*Math.min(.4,steep-.3))
}
