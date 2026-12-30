// The same isolated viewer can exercise the local pose meshes in representative states.
import {tandem,boardBoat,zipline} from '../../src/pokhara/activities.js'
import {rider,trolley,hull,oars,canopy} from '../../src/pokhara/activity-models.js'
const terrain={ground:()=>0}
function scene(radius,draw){
  return {radius,draw,at:[0,0],stops:[[radius*.45,radius]]}
}
export const flying=scene(9,(b,near)=>{
  const r={...tandem(terrain),phase:'flying',wing:1,roll:.35,brake:.28}
  canopy(b,near)
  rider(b,r)
  rider(b,r,false)
})
export const rowing=scene(3.6,(b,near)=>{
  const r={...boardBoat(),stroke:2.3}
  hull(b,near)
  oars(b,r)
  rider(b,r)
})
export const sliding=scene(4,b=>{
  const r=zipline(terrain)
  trolley(b)
  rider(b,r)
  b.beam([0,-4],[0,4],3.5,3.3,.035,0x24303b)
})
