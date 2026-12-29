// The picture's own dials, turned in Settings and read by the shaders as they draw.
// 1 is the picture as designed; `sharpness` is a strength.
export const NORMAL={brightness:1,contrast:1,colour:1,sharpness:.6,haze:1}
export const look=globalThis.galliLook??=Object.fromEntries(Object.entries(NORMAL).map(([k,value])=>[k,{value}]))
