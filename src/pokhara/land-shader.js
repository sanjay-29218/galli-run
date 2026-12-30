// Fields on the slopes are terraces: a bank of grass and stone every 1.3 m of height, water or
// young green on the steps. The shared shader has a faint form of it for the edge of Kathmandu.
import * as base from '../land-shader.js'
const swap=(s,a,b)=>{if(!s.includes(a))throw Error('land-shader changed: '+a.slice(0,40));return s.replace(a,b)}
let s=base.landShader
s=swap(s,'float terrace=smoothstep(.030,.085,steep)*(1.-smoothstep(.18,.5,stepAA));','float terrace=smoothstep(.035,.075,steep)*(1.-smoothstep(.30,.75,stepAA));')
s=swap(s,'crop=mix(crop,grass*vec3(.66,.72,.52)*(.8+.4*grain),terrace*smoothstep(.70,.80,riser)*.85);',`
        // Each step is its own field: tone changes from one to the next.
        float level=floor(bench+.5),own=hash(vec2(level*3.1,floor(dot(g,vec2(.021,.013))+.35*noise(g*.03))));
        vec3 young=grass*(own<.45?vec3(1.02,1.22,.62):own<.72?vec3(1.32,1.2,.66):vec3(1.12,.98,.70));
        crop=mix(crop,young*(.86+.3*clumps),terrace*.62);
        vec3 wallCol=mix(earth*vec3(.72,.62,.5),grass*vec3(.58,.70,.42),smoothstep(.30,.62,grain*.6+clumps*.5));
        crop=mix(crop,wallCol*(.72+.36*fine),terrace*smoothstep(.66,.78,riser));
        crop*=1.-.24*terrace*smoothstep(.80,.97,riser);`)
// Green winter: less straw and bare earth than in the dry bowl of Kathmandu.
s=swap(s,'crop*=mix(.09+.91*leaf,.28+.72*crumb,crumbly);','crop=mix(crop,vec3(.33,.45,.18),.34*(1.-crumbly*.6));crop*=mix(.09+.91*leaf,.28+.72*crumb,crumbly);')
export const landShader=s
// The lawns are the shared ones; their greener colours come from src/pokhara/land-tone.js.
export const lawnShader=base.lawnShader
