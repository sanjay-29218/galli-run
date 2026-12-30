import {anchor,bands,engines,sample} from './powertrain.js'

// Low-passed exhaust is mono at 8 kHz. Every loop contains a whole number
// of firings. Excite damped pipe modes with pressure and turbulent gas,
// then wrap their tails into the beginning. No DSP runs in an audio callback.
export const pipeRate=8000
export function buildPipes(clips,random){
  for(const [key,m] of Object.entries(engines)){
    for(let band=0;band<=bands;band++)for(let on=0;on<=1;on++){
      const hz=anchor(m,band)*m.cyl/120,period=pipeRate/hz
      const count=Math.round((.78+random(0,.17))*hz)
      const d=clips[sample(key,band,on)]=new Float32Array(Math.round(period*count))
      const long=m.cyl===1,rough=m.diesel||long
      const duration=Math.min(.103,2.7/hz),n=Math.round(pipeRate*duration)
      // Each cylinder differs a little in compression and valve clearance.
      const compression=Array.from({length:m.cyl},()=>random(.82,1.13))
      for(let j=0;j<count;j++){
        const at=Math.round(period*(j+.08+random(-.045,.045)))
        const force=compression[j%m.cyl]*random(.74,1.21)
        const tone=random(.952,1.048),time=random(.84,1.2)
        function mode(f,decay,level,gas){
          const r=Math.exp(-decay*time/pipeRate)
          const a=2*r*Math.cos(2*Math.PI*f*tone/pipeRate)
          let x=0,y=0,env=1
          for(let i=0;i<n;i++){
            // Differencing removes DC and the slow pressure bias.
            const push=(i<5?1-i*.2:0)+gas*env*random(-1,1)
            const u=a*x-r*r*y+push
            const k=at+i
            d[k>=d.length?k-d.length:k]+=force*level*(u-y)*Math.min(1,i/5,(n-i)/24)
            y=x;x=u;env*=r
          }
        }
        mode(m.pipe,rough?65:92,(m.diesel?.65:1)*(on?1:.7),on?.36:.59)
        mode(m.box,133,m.diesel?.76:on?.55:.37,.53)
        mode(m.diesel?880:630,245,m.diesel?.61:on?.3:.21,.89)
        mode(1480,395,m.diesel?.23:.12,.83)
      }
      let sq=0
      for(const x of d)sq+=x*x
      const scale=.177*Math.sqrt(d.length/sq)
      for(let i=0;i<d.length;i++)d[i]=.87*Math.tanh(d[i]*scale)
    }
  }
}
