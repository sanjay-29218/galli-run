// Hand-built models for famous places. Each module checks the seed and the
// position itself and returns true when it drew the building.
import {taleju} from './taleju.js'
import {akashBhairav} from './akash-bhairav.js'
import {majuDega} from './maju-dega.js'
import {gaddiBaithak} from './gaddi-baithak.js'
import {durbarShrines} from './durbar-shrines.js'
import {annapurna} from './annapurna.js'

const list=[taleju,akashBhairav,majuDega,gaddiBaithak,durbarShrines,annapurna]
// Footprint centres, used to keep full detail visible from further away.
export const sites=[[-102.7,121.7],[42.1,-.4],[-278.8,192.4],[-317.7,229],[-221.2,216.8],[-247.4,175.9],[-188.1,141.3],[318,-151.4],[402.42,308.23]]
// OpenStreetMap has the Annapurna temple only as a point. This square stands on
// that point so walking, props and the camera treat it as a wall. Same format as
// the mapped buildings; seed -1 marks it as added by the game.
export const extras=[[[3155,-1540,3205,-1540,3205,-1490,3155,-1490],[0,1,2,0,2,3],90,0,0,-1]]
export const landmark=(batch,b,detail)=>list.some(draw=>draw(batch,b,detail))
