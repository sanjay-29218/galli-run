// Small sounds of the town that no recording of the game covers, made once in the worker.
import {Biquad,dice} from './synth.js'
const TAU=2*Math.PI
export function streetClips(rate=16000){
  const random=dice(90210),r=(a,b)=>a+random()*(b-a),clips={}
  const empty=(name,seconds)=>clips[name]=new Float32Array(Math.round(seconds*rate))
  // Loops are written in a ring, so what rings at the end goes on at the beginning.
  const add=(d,at,seconds,f)=>{const from=Math.round(at*rate),n=Math.round(seconds*rate);for(let i=0;i<n;i++)d[(from+i)%d.length]+=f(i/rate)*Math.min(1,i/40,(n-i)/60)}
  const level=(d,rms)=>{let s=0;for(const x of d)s+=x*x;const g=rms/Math.sqrt(s/d.length+1e-12);for(let i=0;i<d.length;i++)d[i]=.9*Math.tanh(d[i]*g/.9)}
  // Drops on corrugated iron: each one a small knock of the sheet, some heavy ones from the eaves.
  const tin=empty('tinroof',5.3)
  for(let i=0;i<2300;i++){
    const f=r(700,3400),a=.05+.4*random()**5,k=r(90,240)
    add(tin,r(0,5.3),.045,t=>a*Math.sin(TAU*f*t)*Math.exp(-k*t))
  }
  for(let i=0;i<34;i++){const f=r(230,420);add(tin,r(0,5.3),.16,t=>.5*Math.exp(-34*t)*(Math.sin(TAU*f*t)+.6*Math.sin(TAU*f*2.76*t)))}
  level(tin,.13)
  // Frogs in a wet field: each has its own note and its own idea of when it is its turn.
  const frogs=empty('paddyfrogs',9.6)
  for(let who=0;who<13;who++){
    const pitch=r(480,1500),near=.12+.88*random()**2,gap=r(.5,1.5),rattle=r(26,52),long=r(.12,.34)
    for(let at=r(0,1);at<9.6;at+=gap*r(.75,1.35)){
      if(random()<.2)at+=r(.5,1.6) // a pause for thought
      add(frogs,at,long,t=>near*.3*Math.sin(Math.PI*t/long)*(.5+.5*Math.sin(TAU*rattle*t))**2*
        (Math.sin(TAU*pitch*t*(1+.08*t/long))+.5*Math.sin(TAU*pitch*2.02*t)))
    }
  }
  level(frogs,.1)
  // A television behind a wall: two voices without words, and the thunder of a serial.
  const tv=empty('television',12)
  let at=.2,woman=false
  while(at<9){
    const f=woman?r(195,240):r(105,135),words=2+random()*5|0
    for(let i=0;i<words;i++){
      const n=r(.09,.21),F=r(320,780),G=r(900,2100),g=f*r(.86,1.22)
      for(let h=1;h<13;h++){
        const a=.03/h+.2*Math.exp(-(((h*g-F)/150)**2))+.09*Math.exp(-(((h*g-G)/240)**2))
        if(a>.012)add(tv,at,n,t=>a*Math.sin(Math.PI*t/n)*Math.sin(TAU*h*(g*t-g*.12*t*t/n)))
      }
      at+=n*r(.9,1.2)
    }
    at+=r(.18,.9);if(random()<.6)woman=!woman
  }
  for(const [k,s] of [[0,9.4],[.6,9.95],[1.2,10.5]])for(const f of [147,174.6,220])add(tv,s,k===1.2?1.4:.42,t=>.13*Math.exp(-1.8*t)*(((f*t)%1)*2-1))
  new Biquad().set('low',1250,.8,0,rate).run(tv,tv.length)
  level(tv,.12)
  // Steel plates put one into the other.
  const plates=empty('steelplates',.9)
  for(const s of [0,.13,.21,.47])for(const f of [1720,2310,3480,4720])add(plates,s,.4,t=>.12*Math.exp(-(9+f/420)*t)*Math.sin(TAU*f*(1+s*.05)*t))
  return clips
}
