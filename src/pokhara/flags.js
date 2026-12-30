import {ShaderMaterial} from 'three'
import {cityMaterial} from '../quality-shaders.js'
// The worn flags of Barahi Ghat on Medium, painted on one sheet (paving() in places/ghat.js): as
// hundreds of small stones they cost an extra shade at every joint. Only the ghat draws with this
// shader. In everybody's, these few lines slowed the whole city on an Intel chip by 3 %.
const start='vec3 col=(id==65.||id==113.)?tex:tex*vTint;',paint=`
    if(id==48.&&vTile>48.3){
      vec2 flag=(vP.xz+vec2(1299.94,-166.))/vec2(.49,1.02);
      float row=floor(flag.x);flag.y+=.31*hash(vec2(row,3.))+.5*mod(row,2.);
      vec2 rim=(.5-abs(fract(flag)-.5))*vec2(.49,1.02),soft=fwidth(vP.xz)*.7+.001;
      vec2 seam=(1.-smoothstep(vec2(.006),.006+soft,rim))*min(vec2(1.),.012/soft);
      col*=mix(.84+.27*hash(floor(flag)+7.),.86,max(seam.x,seam.y));
    }`
let made=null
export function flagged({vertexShader,fragmentShader,side,defines,uniforms}){
  if(!fragmentShader.includes(start))throw Error('The city shader finds its colour another way now')
  return made??=cityMaterial(new ShaderMaterial({vertexShader,fragmentShader:fragmentShader.replace(start,start+paint),side,uniforms,defines}))
}
