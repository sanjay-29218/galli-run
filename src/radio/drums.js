// Drums, cymbals and bells, struck once each in a few versions and kept.
// A skin is a sum of its own swings; the pitch falls (or is pressed up) after the stroke.
import {dice} from './synth.js'
const TAU=2*Math.PI
// Where a round skin swings, relative to the lowest, and an Indian one with its black paste.
const SKIN=[1,1.594,2.136,2.296,2.653,2.918],PASTE=[1,2.01,3.02,4.03,5.05]
const KIT={
  // madal, right and left head: [seconds, Hz, bend, modes, decay, noise, noise Hz, click]
  dhin:[.7,[skin(96,.2,SKIN,6,1),skin(262,.02,PASTE,11,.42)],.1,900],
  tin:[.5,[skin(294,.015,PASTE,9,.8)],.07,2600],
  ta:[.16,[skin(330,.03,SKIN,42,.7)],.22,2300],
  khat:[.12,[skin(210,.05,SKIN,60,.6)],.4,1500],
  // The wrist presses the big head after the stroke and the tone climbs.
  ghe:[.62,[skin(82,-.33,SKIN,6.5,1.1)],.06,500],
  // tabla
  na:[.6,[skin(349,.004,PASTE,8.5,.7,[.35,1,.8,.35,.1])],.1,3000],
  tun:[.8,[skin(349,.01,PASTE,5.5,.8,[1,.2,.08,.03,0])],.03,1200],
  te:[.1,[skin(410,.05,SKIN,70,.5)],.34,2000],
  bayan:[.75,[skin(78,-.42,SKIN,5.2,1.15)],.05,420],
  // dhime: a big wooden drum, a stick on one side and the hand on the other
  dhime:[.9,[skin(68,.34,SKIN,5.4,1.25),skin(101,.2,SKIN,8,.4)],.16,360],
  stick:[.28,[skin(178,.1,SKIN,19,.85)],.42,1300],
  rim:[.09,[skin(560,.02,SKIN,70,.6)],.25,2400],
  // the drum kit
  kick:[.42,[skin(48,2.3,[1],9,1.35)],.05,1800],
  snare:[.3,[skin(186,.16,[1,1.59],17,.55)],.62,2600,13],
  clap:[.24,[],.8,1500,16],
  hat:[.07,[],.32,8200,62],
  open:[.32,[],.26,7600,11],
  softkick:[.36,[skin(53,1.2,[1],10,1.2)],.02,400],
  brush:[.24,[skin(172,.1,[1,1.59],22,.35)],.4,1900,15],
  tom:[.5,[skin(104,.5,SKIN,8,1)],.1,900]
}
function skin(f,bend,modes,decay,level,each){return {f,bend,modes,decay,level,each}}
const METAL={
  // [seconds, Hz of the partials, decays, level, splash of noise]
  manjira:[1.7,[2790,2807,5230,7480,9100],[2.6,2.4,4,7,10],.2,.03],
  temple:[5.5,[262,263.1,524,633,787,1050,1420,2090],[.55,.6,.9,.8,1.3,1.8,3,5],.2,.01],
  small:[2.4,[1180,1186,2410,3170,4730],[1.7,1.8,2.7,4,6],.2,.01]
}

export function strokes(rate){
  const made=new Map(),random=dice(4711)
  function band(d,level,f,decay,start=0){
    // Noise with a hump at f.
    let lp=0,bp=0
    const w=2*Math.sin(Math.PI*Math.min(f,rate*.16)/rate)
    for(let i=start;i<d.length;i++){
      lp+=w*bp;bp+=w*(random()*2-1-lp-.8*bp)
      const t=(i-start)/rate
      d[i]+=level*(f>5000?bp*.5+(random()-.5)*.7:bp)*Math.min(1,t*2500)*Math.exp(-decay*t)
    }
  }
  function drum([seconds,skins,noise,at,decay=48]){
    const d=new Float32Array(Math.round(seconds*rate)),off=1+.012*(random()*2-1)
    for(const s of skins)s.modes.forEach((m,j)=>{
      const a=s.level*.5*(s.each?.[j]??1/(1+j*1.35))*(.85+.3*random()),k=s.decay*(1+.55*j)
      let p=0
      for(let i=0;i<d.length;i++){
        const t=i/rate,bend=s.bend>=0?1+s.bend*Math.exp(-t*(s.f<60?26:34)):1-s.bend*(1-Math.exp(-t*13))*Math.exp(-t*2)
        p+=s.f*off*m*bend/rate
        d[i]+=a*Math.sin(TAU*p)*Math.exp(-k*t)*Math.min(1,t*1800)
      }
    })
    band(d,noise,at,decay)
    if(decay===16)for(const s of [.011,.023])band(d,noise*.8,at,60,Math.round(s*rate)) // several hands
    return end(d)
  }
  // A swing that dies away by itself, out of two multiplications.
  function ring(d,f,k,a){
    const w=TAU*f/rate,r=Math.exp(-k/rate),c=2*r*Math.cos(w),q=-r*r
    let y=0,z=a*Math.sin(w)*r
    for(let i=0;i<d.length;i++){const x=c*z+q*y;d[i]+=z*Math.min(1,i/rate*1200);y=z;z=x}
  }
  function metal([seconds,partials,decays,level,noise]){
    const d=new Float32Array(Math.round(seconds*rate))
    partials.forEach((f,j)=>{
      if(f>rate*.45)return
      ring(d,f,decays[j],level/(1+j*.5))
    })
    band(d,noise,4200,50)
    return end(d)
  }
  // Two brass plates (bhusya, jhyali): a crowd of partials that do not fit together.
  function plates(seconds,low,count,decay,level){
    const d=new Float32Array(Math.round(seconds*rate))
    for(let j=0;j<count;j++){
      const f=low*(1+j*.61+.33*random()*j**.5),k=decay*(.6+random()+j*.05),a=level*(.5+random())/Math.sqrt(count)
      if(f<rate*.45)ring(d,f,k,a)
    }
    band(d,level*.55,6200,decay*1.6)
    return end(d)
  }
  function end(d){
    const n=Math.min(d.length,Math.round(.012*rate))
    for(let i=0;i<n;i++)d[d.length-1-i]*=i/n
    return d
  }
  return kind=>{
    let takes=made.get(kind)
    if(!takes){
      takes=Array.from({length:METAL[kind]||kind==='bhusya'?2:3},()=>
        kind==='bhusya'?plates(1.5,610,17,3.4,.5):kind==='jhyali'?plates(.7,1150,14,7,.42):kind==='choke'?plates(.16,610,14,26,.5):
        METAL[kind]?metal(METAL[kind]):drum(KIT[kind]))
      made.set(kind,takes)
    }
    return takes
  }
}
