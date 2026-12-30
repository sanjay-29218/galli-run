import {bank,driveAndFight} from './bank.js'
function send(clips){
  postMessage(clips,Object.values(clips).map(d=>d.buffer))
}
send(bank(false))
onmessage=()=>send(driveAndFight())
