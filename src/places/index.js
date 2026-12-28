// Famous places beyond the old centre. Each module exports one place; see CONTRACT.md.
// Jobs refer to the first ten by position: add new places at the end.
import {swayambhunath} from './swayambhunath.js'
import {boudhanath} from './boudhanath.js'
import {pashupatinath} from './pashupatinath.js'
import {dharahara} from './dharahara.js'
import {raniPokhari} from './rani-pokhari.js'
import {patanDurbar} from './patan-durbar.js'
import {narayanhiti} from './narayanhiti.js'
import {singhaDurbar} from './singha-durbar.js'
import {airport} from './airport.js'
import {stadium} from './stadium.js'
import {gardenOfDreams} from './garden-of-dreams.js'
import {maitighar} from './maitighar.js'
import {conventionCentre} from './convention-centre.js'
import {goldenTemple} from './golden-temple.js'
import {kumbheshwar} from './kumbheshwar.js'

import {charumati} from './charumati.js'
import {ghantaghar} from './ghantaghar.js'
import {bhadrakali} from './bhadrakali.js'
import {ratoMachhindranath} from './rato-machhindranath.js'
import {baghBhairab} from './bagh-bhairab.js'
import {umaMaheshwor} from './uma-maheshwor.js'
import {chilancho} from './chilancho.js'
import {balaju} from './balaju.js'
import {kopan} from './kopan.js'

import {nyatapolaTemple,bhairavnath} from './bhaktapur-taumadhi.js'
import {palace} from './bhaktapur-palace.js'
import {stoneTemples,yaksha} from './bhaktapur-shrines.js'
import {dattatreya,pujariMath} from './bhaktapur-dattatreya.js'
import {pottery,pokhari} from './bhaktapur-pottery.js'
export const places=[swayambhunath,boudhanath,pashupatinath,dharahara,raniPokhari,patanDurbar,narayanhiti,singhaDurbar,airport,stadium,
  gardenOfDreams,maitighar,conventionCentre,goldenTemple,kumbheshwar,charumati,ghantaghar,bhadrakali,
  ratoMachhindranath,baghBhairab,umaMaheshwor,chilancho,balaju,kopan,nyatapolaTemple,bhairavnath,palace,stoneTemples,yaksha,dattatreya,pujariMath,pottery,pokhari].filter(Boolean)
