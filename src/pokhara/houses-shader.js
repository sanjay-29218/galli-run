// The sign sheet of Pokhara is four times as large; the wall paintings read its first quarter.
import * as base from '../houses-shader.js'
export const {facadeShader}=base
const from='vec4 ink=textureGrad(streetAtlas,at,ux*scale,uy*scale);'
if(!base.flankShader.includes(from))throw Error('houses-shader: wall paintings moved')
export const flankShader=base.flankShader.replace(from,'const vec2 half2=vec2(.5,.75);vec4 ink=textureGrad(streetAtlas,at*half2,ux*scale*half2,uy*scale*half2);')
