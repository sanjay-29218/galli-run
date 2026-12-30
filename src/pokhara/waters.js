// Which water fills which mapped shape of Pokhara: round ones are ponds, the open reaches of the
// Seti and the Mardi run grey with the lime of the glaciers, everything else is a clear stream.
import {pokhara} from '../city.js'
import {body} from '../water-body.js'
const stream=body('river',{colour:0x5d6450}),seti=body('glacier',{colour:0x9fb0ab})
const south=new Set([92,1447,1581]) // below the gorge
let beds=null
const middle=r=>{let x=0,z=0;for(let i=0;i<r.length;i+=2){x+=r[i];z+=r[i+1]}return [x*2/r.length,z*2/r.length]}
function inside(r,x,z){
  let w=false
  for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if((r[i+1]>z)!==(r[j+1]>z)&&x<r[i]+(z-r[i+1])*(r[j]-r[i])/(r[j+1]-r[i+1]))w=!w
  return w
}
function shapeOf(r){
  let area=0,round=0
  for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){area+=(r[j]*r[i+1]-r[i]*r[j+1])*.005;round+=Math.hypot(r[i]-r[j],r[i+1]-r[j+1])*.1}
  area=Math.abs(area)
  return {area,compact:4*Math.PI*area/round**2}
}
const glacial=(r,s)=>{const [x,z]=middle(r);return south.has(s)||z<-42000&&x>-40000&&shapeOf(r).area>12000}
export function waterOf(data,s){
  if(s===pokhara.lakeShape)return body('lake',{level:.03})
  const r=data.shapes[s][1]
  beds??=data.shapes.map(([kind,q],i)=>kind===1&&q.length>16?[i,q]:null).filter(b=>b&&glacial(b[1],b[0]))
  if(r.length>8){
    if(beds.some(b=>b[0]===s))return seti
    const {area,compact}=shapeOf(r)
    return compact>.3?body(area<80?'tank':'pond',{depth:Math.min(6,.5+Math.sqrt(area)*.03)}):stream
  }
  // The mapped middle line of a river lies in its own bed.
  const [x,z]=middle(r)
  return beds.some(b=>inside(b[1],x,z))?seti:stream
}
