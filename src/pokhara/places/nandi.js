// A lying bull of painted cement, modelled part by part: hump, dewlap, folded legs, horns with
// brass tips, a red cloth with a gold hem, bells and a garland. `f` looks along +v; `y` is the
// top of the plinth and `k` the scale (1: 2.7 m from rump to muzzle, 1.65 m to the horns).
import {form,curve,signs} from './ridge.js'
export function bull(b,f,y,k=1,near=true,{coat=0xe9e4d8,cloth=0xa8282a,gold=0xd9a441,horn=0xd9a441,hoof=0x3a322d,id=40,flowers=true}={}){
  const n=near?14:7
  const s=(path,c,o={})=>form(b,f,path.map(([u,h,v,r,q=r])=>[u*k,y+h*k,v*k,r*k,q*k]),c,{n,id,metres:2,...o})
  const ball=(u,h,v,w,t,d,c,j=near?9:5)=>b.blob(...f(u*k,v*k),y+h*k,w*k,t*k,d*k,c,id,j,f.a)
  // Painted shading: warm grey under the belly and in the folds, clean on the back.
  const g=c=>(p,o)=>{const t=.80+.20*Math.max(0,.45+.7*o[1]),q=(v,w)=>Math.min(255,Math.round((c>>v&255)*(t+(1-t)*w)));return q(16,.16)<<16|q(8,.06)<<8|q(0,0)}
  const steps=near?10:5
  s(curve([[0,.42,-1.28,.16,.2],[0,.50,-1.12,.42,.44],[0,.54,-.75,.53,.54],[0,.55,-.2,.54,.53],[0,.60,.3,.49,.57],[0,.66,.62,.40,.52],[0,.80,.82,.28,.38]],steps),coat,{shade:g(coat)})
  // Hump, neck and dewlap.
  s(curve([[0,.86,.02,.14,.12],[0,1.10,.2,.25,.22],[0,1.12,.42,.24,.22],[0,1.0,.62,.17,.16]],near?6:3),coat,{shade:g(coat)})
  s(curve([[0,.74,.62,.34,.44],[0,.98,.86,.25,.33],[0,1.20,1.02,.20,.24]],near?5:3),coat,{shade:g(coat)})
  s(curve([[0,.92,1.12,.05,.14],[0,.62,1.02,.065,.22],[0,.32,.86,.06,.14]],near?5:3),coat,{shade:g(coat)})
  // Head: broad brow, narrow nose, dark muzzle.
  s(curve([[0,1.36,.92,.15,.13],[0,1.35,1.06,.205,.19],[0,1.27,1.26,.165,.165],[0,1.16,1.46,.12,.125],[0,1.11,1.55,.125,.115]],near?7:4),coat,{shade:g(coat)})
  ball(0,1.09,1.58,.125,.10,.075,0x54474a)
  if(!near){for(const e of signs){ball(e*.42,.36,-.74,.30,.38,.6,coat,4);ball(e*.36,.24,.75,.18,.25,.5,coat,4)}}
  else for(const e of signs){
    // Hind leg: a full thigh and the shank folded forward; fore leg tucked under the chest.
    ball(e*.42,.42,-.74,.27,.40,.46,coat,near?12:6)
    s(curve([[e*.60,.17,-1.0,.10,.12],[e*.66,.13,-.62,.115,.12],[e*.62,.11,-.22,.085,.085],[e*.58,.08,.04,.07,.07]],near?6:3),coat,{shade:g(coat)})
    s([[e*.58,.08,.03,.078,.078],[e*.57,.07,.17,.068,.06]],hoof)
    ball(e*.33,.40,.60,.20,.34,.24,coat)
    if(e>0)s(curve([[.36,.30,.62,.14,.14],[.40,.16,.95,.115,.12],[.40,.11,1.22,.075,.08],[.40,.08,1.42,.065,.065]],near?6:3),coat,{shade:g(coat)}),s([[.40,.08,1.41,.074,.074],[.40,.07,1.56,.062,.055]],hoof)
    else{s(curve([[-.36,.30,.62,.14,.14],[-.42,.22,.92,.125,.13],[-.42,.17,1.06,.12,.12]],near?5:3),coat,{shade:g(coat)});s(curve([[-.42,.12,1.06,.095,.095],[-.30,.08,.86,.07,.07],[-.22,.07,.70,.06,.06]],near?4:2),coat,{shade:g(coat)});s([[-.23,.07,.72,.068,.068],[-.16,.07,.60,.055,.055]],hoof)}
    // Horns, ears, eyes.
    s(curve([[e*.13,1.50,1.0,.052],[e*.25,1.60,.99,.05],[e*.29,1.76,1.0,.036],[e*.22,1.90,1.04,.01]],near?6:3),horn,{n:near?8:5,id:56})
    s(curve([[e*.18,1.42,.98,.035,.03],[e*.34,1.42,.94,.085,.035],[e*.50,1.33,.92,.01,.01]],near?5:3),coat,{n:near?8:5})
    if(!near)continue
    ball(e*.165,1.34,1.18,.034,.036,.045,0x1b1513,7);ball(e*.158,1.375,1.17,.04,.02,.055,0x6e5a50,6);ball(e*.065,1.13,1.645,.022,.026,.016,0x1b1513,5)
  }
  // Tail laid round the left thigh.
  if(near){s(curve([[0,.78,-1.22,.05],[-.34,.52,-1.32,.042],[-.66,.24,-1.06,.036],[-.76,.14,-.78,.03]],8),coat,{n:7});ball(-.77,.12,-.68,.06,.06,.13,0x3a322d,6)}
  // The cloth over the back, a shell a finger thicker than the body.
  const at=near?14:4,top=(t,v)=>{const a=t*Math.PI*1.16-Math.PI*.58,u=Math.sin(a),h=Math.cos(a);return [f(u*.575*k,v*k),y+(.55+.575*h)*k]}
  for(let i=0;i<at;i++)for(const [v0,v1,c,o] of [[-.62,.02,cloth,0],[-.68,-.62,gold,1],[.02,.08,gold,1]]){const A=top(i/at,v0),B=top((i+1)/at,v0),C=top((i+1)/at,v1),D=top(i/at,v1);b.quad([D,C,B,A],i===0||i===at-1?gold:c,o?56:45,(v1-v0)*2,.4)}
  if(!near)return
  for(const v of [-.65,.05])for(const t of [0,1]){const [p,h]=top(t,v);b.blob(...p,h-.05*k,.035*k,.06*k,.035*k,gold,56,6)}
  // Rope of bells and a marigold garland round the neck.
  for(let i=0;i<17;i++){const a=(i/16*1.5-.25)*Math.PI,u=.36*Math.cos(a),h=.88-.40*Math.sin(a),v=.86-.10*Math.sin(a);b.blob(...f(u*k,(v+.10)*k),y+h*k,(i===8?.07:.04)*k,(i===8?.08:.045)*k,(i===8?.07:.04)*k,gold,56,i===8?9:6)}
  if(flowers)for(let i=0;i<30;i++){const a=(i/29*1.62-.31)*Math.PI,u=.41*Math.cos(a),h=.90-.52*Math.sin(a),v=.80-.12*Math.sin(a);b.blob(...f(u*k,(v+.12)*k),y+h*k,.055*k,.05*k,.055*k,[0xf08a1c,0xf6b92c,0xf08a1c,0xd8402a][i&3],50,5,i*.6)}
}
