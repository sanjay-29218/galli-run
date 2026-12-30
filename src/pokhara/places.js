// The Pokhara build redirects places/index.js and landmarks/index.js here.
// Keep the same order for the browser, opening worker, offline bakes and atlas.
import {oldHouse} from './oldtown.js'
import * as catalogue from './places/index.js'
import {firm} from './solids.js'
import {hillPlaces} from './hills/index.js' // HILLS
firm(catalogue)
export const places=Object.keys(catalogue).sort().map(key=>catalogue[key]).concat(hillPlaces)
export const sites=places.map(p=>p.at),extras=[]
// OLD TOWN: the houses of the old bazaar draw themselves (src/pokhara/oldtown.js). `detail` is
// null in the distant tiles. src/lanes-goods.js scouts with a batch that only stops; it must
// not take these houses for monuments, because their shops want goods.
export const landmark=(batch,b,detail,mask)=>Object.hasOwn(batch,'vert')?false:oldHouse(batch,b,detail===null?0:detail?2:1,mask)
export async function loadCourts(){}
