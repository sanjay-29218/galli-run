// The pack `insides`: loaded after Play, see load.js. Add new places to the list.
import {kasthamandap} from './kasthamandap.js'
import {majuDega} from './maju-dega.js'
import {goldenCorridor,mulChok,sundariChok,kumbheshwarWalk,maniMandap,southMandap} from './courts-patan.js'
import {boudhaGumba,boudhaTerraces} from './boudha.js'
import {kumariCourt} from './kathmandu.js'
import {swayambhuGumba} from './swayambhu.js'
import {riverSattal,pashupatiGate,pashupatiPrayer} from './pashupati.js'
import {nasalChok} from './nasal.js'
import {nyatapolaWalk,pujariCourt} from './bhaktapur.js'
export {doings} from './doings.js'
export const insides=kit=>[kasthamandap,majuDega,goldenCorridor,mulChok,sundariChok,kumbheshwarWalk,maniMandap,southMandap,
  boudhaGumba,boudhaTerraces,kumariCourt,nasalChok,nyatapolaWalk,pujariCourt,
  swayambhuGumba,riverSattal,pashupatiGate,pashupatiPrayer].map(make=>make(kit))
