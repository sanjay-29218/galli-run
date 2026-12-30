// Kerbs along Pokhara's roads are black and white, not yellow: worn paint, so the dark stones
// stay a grey that never reads as a hole.
import * as base from '../streets-shader.js'
const from='mix(vec3(.145,.14,.13),vec3(.94,.69,.18),step(.5,fract(vUV.x*.5)))'
if(!base.streetShader.includes(from))throw Error('streets-shader: kerb paint moved')
export const {brickFloor}=base
const drain='float drain=1.-smoothstep(.131-aa,.131+aa,abs(vUV.x));'
if(!base.streetShader.includes(drain))throw Error('streets-shader: drain moved')
// The covered drain down the middle belongs to the lanes of Kathmandu, not to park paths and hill stairs.
let shader=base.streetShader.replace(drain,'float drain=0.;')
const swap=(a,b)=>{if(shader.split(a).length!==2)throw Error('streets-shader: moved: '+a);shader=shader.replace(a,()=>b)}
// Black and yellow for the 160 m north of Hallan Chowk, as painted there; white and dark elsewhere.
swap(from,`mix(vec3(.27,.265,.255),vP.z>-632.&&vP.z<-462.&&abs(vP.x+1040.)<64.?vec3(.80,.56,.13):vec3(.86,.85,.80),step(.5,fract(vUV.x*.5)))`)
// Lakeside's street (100 more in the lane byte, streets-mesh.js): two lanes, one broken line, no edge
// lines; grey, driven asphalt under dust, with crumbled edges and earth from the shoulders.
swap('code=floor(vTint.g*255.+.5);','code=floor(vTint.g*255.+.5);bool cafes=code>=100.;if(cafes)code-=100.;')
swap('float line=1.-smoothstep(.056-aa,.056+aa,abs(edge-.25));','float line=cafes?0.:1.-smoothstep(.056-aa,.056+aa,abs(edge-.25));')
swap('float solid=mod(code,20.)<10.&&abs(vUV.x)<.3?1.:dash;','float solid=!cafes&&mod(code,20.)<10.&&abs(vUV.x)<.3?1.:dash;')
swap('base=mix(base,paint,line*(trunk?.73:.66)*','base=mix(base,paint,line*(trunk?.73:cafes?.5:.66)*')
swap('    if(id==90.&&mod(mask,2.)>.5){',`    if(cafes){
      float broad=noise(g*.047+11.),mid=noise(g*.31+5.),small=noise(g*2.3);
      float lum=dot(base,vec3(.3,.5,.2));
      // Old asphalt is paler and browner than new; the wheels keep two tracks a little cleaner.
      base=mix(base,vec3(.262,.248,.226)*(.62+.85*lum/.3),.66);
      base*=.80+.30*broad+.16*mid;
      float shoulder=1.-smoothstep(.0,.9+1.9*mid+1.2*broad,edge+.5*(small-.5));
      base=mix(base,vec3(.43,.375,.30)*(.82+.3*small),shoulder*(.40+.42*mid));
      base=mix(base,vec3(.40,.35,.285),.34*smoothstep(.56,.8,mid*.6+broad*.45));
      // Dark mends as wide as a lane, oil where the scooters stand.
      vec2 cell=vec2(vUV.x>0.?1.:0.,floor(vUV.y/17.));float h=hash(cell*vec2(3.,1.)+floor(g*.01));
      vec2 m=abs(vec2(abs(vUV.x)-width*.25,mod(vUV.y,17.)-8.5))-vec2(width*(.10+.09*h),1.+5.*fract(h*7.));
      base*=1.-.26*step(.62,h)*(1.-smoothstep(-.02,.06,max(m.x,m.y)+.12*(small-.5)));
      base*=1.-.22*smoothstep(.62,.8,noise(g*1.1+3.))*(1.-smoothstep(1.4,2.4,edge));
      rough=max(rough,.7);
    }
    if(id==90.&&mod(mask,2.)>.5){`)
export const streetShader=shader
