import {inflateSync} from 'fflate'
import {grounds} from './land-grounds.js'
// No extra GPU sampler. The offline mask includes public lawns, monuments,
// airfield, schools and hospital grounds even beyond the moving density map.
let mask=grounds?inflateSync(Uint8Array.fromBase64?Uint8Array.fromBase64(grounds):Uint8Array.from(atob(grounds),c=>c.charCodeAt(0))):null
export function reserved(x,z,X,Z){
  mask??=globalThis.galliPack?.landGrounds
/*city*/  if(globalThis.POKHARA){
    for(let j=Math.max(0,Math.floor(z/8)+1024);j<=Math.min(2175,Math.floor(Z/8)+1024);j++)
      for(let i=Math.max(0,Math.floor(x/8)+752);i<=Math.min(1791,Math.floor(X/8)+752);i++)if(mask[j*1792+i])return true
    return false
  }
/*end*/  const lo=Math.max(0,Math.floor(x/8)+544),hi=Math.min(2239,Math.floor(X/8)+544)
  for(let j=Math.max(0,Math.floor(z/8)+688);j<=Math.min(1535,Math.floor(Z/8)+688);j++)
    for(let i=lo;i<=hi;i++)if(mask[j*2240+i])return true
  return false
}
