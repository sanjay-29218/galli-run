import {bank} from './bank.js'
const clips=bank()
postMessage(clips,Object.values(clips).map(d=>d.buffer))
