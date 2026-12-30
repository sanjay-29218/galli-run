/*city*/import './pokhara/land-tone.js'
/*end*/// What grows in the open land and in which colours, for this city.
//
// These are the winter fields of Kathmandu. Another city on the same engine puts
// its own values in `globalThis.galliLand` before this file runs; whatever it
// leaves out stays as here. Shares and densities are numbers, colours are sRGB.
const winter={
  // Upper ends of the crop codes 0..255: cabbage, leafy greens, mustard, tilled
  // earth, rice stubble, wheat; the rest is tilled again. src/crops.js plants by
  // the same bands as the ground is coloured, near and far.
  bands:[34,84,104,138,188,232],
  cabbage:[.31,.39,.26],greens:[.33,.40,.22],saag:[.27,.35,.18],mustard:[.47,.46,.20],
  tilled:[.44,.355,.27],stubble:[.51,.455,.325],wheat:[.29,.39,.19],fallow:[.43,.40,.28],
  // Dry season: how far everything leans towards straw, and lawns with it.
  dry:.42,straw:[1.10,1.02,.80],lawn:[.40,.41,.255],lawnDry:[.54,.485,.335],
  // Beyond the streamed tiles (src/far-land.js), linear light.
  farGreen:[.088,.112,.043],farGold:[.185,.156,.082],farEarth:[.158,.108,.062],
  farGrove:[.024,.040,.020],farGroveLight:[.052,.072,.030],
  grove:.5,   // share of the far plain under trees, 0..1
  // Trees in open country: groves, rows along the plots, lone ones (src/land-garden.js).
  groves:.31,rows:.5,lone:.035
}
export const LAND={...winter,...globalThis.galliLand}
export const vec=c=>'vec3('+c.map(v=>v.toFixed(4)).join()+')'
export const num=n=>Number(n).toFixed(4)
const [a,b,c,d,e,f]=LAND.bands.map(v=>num(v/255-.002))
// Bands as the shader's seed sees them.
export const BAND={cabbage:a,greens:b,mustard:c,tilled:d,stubble:e,wheat:f}
export const plotTone=`(seed<${a}?${vec(LAND.cabbage)}:seed<${num((LAND.bands[0]+LAND.bands[1])/510)}?${vec(LAND.greens)}:
          seed<${b}?${vec(LAND.saag)}:seed<${c}?${vec(LAND.mustard)}:seed<${d}?${vec(LAND.tilled)}:
          seed<${e}?${vec(LAND.stubble)}:seed<${f}?${vec(LAND.wheat)}:${vec(LAND.fallow)})`
