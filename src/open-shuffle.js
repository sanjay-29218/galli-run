import {unshuffle} from './shuffle.js'

self.onmessage=({data})=>{
  const out=unshuffle(new Uint8Array(data))
  self.postMessage(out.buffer,[out.buffer])
}
