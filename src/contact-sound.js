// Short, dry close-mic effects. Build once with the other mono worker samples.
// The noise modes have independent attacks, so they don't all hit on sample zero.
export function contacts(empty,rate,random){
  function texture(d,start,len,hz,width,rise,decay,level){
    const at=Math.round(start*rate),n=Math.min(d.length-at,Math.round(len*rate))
    const r=Math.exp(-Math.PI*width/rate),a=2*r*Math.cos(2*Math.PI*hz/rate)
    let x=0,y=0,power=0
    const band=new Float32Array(n)
    for(let i=0;i<n;i++){
      const u=a*x-r*r*y+random(-1,1)
      y=x;x=u;band[i]=x-y;power+=band[i]**2
    }
    const scale=level*Math.sqrt(n/power)
    for(let i=0;i<n;i++){
      const t=i/rate
      d[at+i]+=scale*band[i]*Math.min(1,t/rise,(n-i)/160)*Math.exp(-t/decay)
    }
  }
  for(let j=0;j<5;j++){
    const air=empty('swing'+j,.17)
    texture(air,0,.16,random(340,510),510,.067,.075,.21)
    texture(air,.029,.14,random(950,1370),900,.045,.042,.115)
    texture(air,.008,.08,2350,1450,.017,.024,.042)
    for(const name of ['fist','boot','guard','stoneFall','earthFall']){
      const block=name==='guard',kick=name==='boot',fall=name.endsWith('Fall'),soft=name==='earthFall'
      const d=empty(name+j,fall?.53:.27),weight=random(.91,1.09)
      const bass=(fall?72:block?225:kick?84:117)*weight
      // Compressed tissue, a second broader mode, then fabric sliding over it.
      texture(d,0,.23,bass,bass*.69,.004,fall?.071:block?.021:kick?.049:.035,.39)
      texture(d,.001,.14,bass*2.2,170,.003,.023,.23)
      texture(d,.003,.1,block?910:460,490,.004,.016,block?.29:.145)
      texture(d,.006,.17,random(1200,1610),1100,.009,.032,block?.087:.053)
      if(fall){
        const lag=random(.055,.102)
        texture(d,lag,.32,130,115,.009,.056,.24)
        texture(d,lag,.38,soft?470:1150,850,.013,.091,soft?.07:.1)
        for(let i=0;i<10;i++)texture(d,random(.08,.28),.08,random(680,2550),620,.003,.015,soft?.037:.064)
      }
      // A little consistency between takes without flattening the attack.
      let energy=0
      for(const x of d)energy+=x*x
      const scale=Math.sqrt((fall?106:kick?76:block?34:51)/energy)
      for(let i=0;i<d.length;i++)d[i]=.91*Math.tanh(d[i]*scale)
    }
  }
}
