import {pokhara} from '../city.js'
export const oldShare=(x,z)=>pokhara.towns.find(([a,b,r])=>Math.hypot(a-x,b-z)<r)?.[3]??0
export const oldTown=(x,z)=>oldShare(x,z)>0
export const quiet=oldTown
export function settle(){}
