// The shared list of forecourts knows Kathmandu's lanes by number. Here scooters to rent stand in
// rows where the pavement of Lakeside leaves room; the rest of the street life is wayside.js.
import * as base from '../streets-market.js'
import {clear} from '../streets-edge.js'
import {district} from './districts.js'
export const {visitors}=base
export function forecourts(f,index,visit){
  if(f.l.k<2||f.d<9||district(...f.at(f.d/2))!=='lake')return
  for(let s=4;s<f.d-4;s+=5.2)for(const k of [-1,1]){
    if((Math.floor(s)*7+f.l.id*3+k)%5>1)continue
    const at=(a=0,t=0)=>f.at(s+a,k*(f.r+2.95+t))
    if([-1.2,0,1.2].every(a=>clear(index,at(a),1.2)&&!index.wet(...at(a))))visit(1,at,k,s)
  }
}
export function market(){}
