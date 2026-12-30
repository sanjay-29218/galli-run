// Hands Pokhara's planter the districts and the chautaris of the game's own copy of the terrain.
import * as base from '../greenery.js'
import {district,forest} from './districts.js'
import {chautari} from './wayside.js'
import {beside} from './seti.js'
Object.assign(base.shared,{district,forest:(x,z)=>forest(x,z)||beside(x,z),chautari})
export const {greenery,loadGreenery}=base
