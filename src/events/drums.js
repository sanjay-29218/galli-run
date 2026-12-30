// Two loops for the sound bank (src/bank.js), synthesised like the rest of it: the dhimay drums of
// the Newar towns with their bhusya cymbals, and a wedding band of trumpets, tuba and drums.
export function festivalSounds({empty,add,dust}){
  const sin=x=>Math.sin(2*Math.PI*x),hz=m=>440*2**((m-69)/12)
  const skin=(d,s,f,a,decay,bend=.9)=>add(d,s,.42,t=>a*Math.exp(-decay*t)*(sin(f*t+bend*(1-Math.exp(-34*t)))+.42*sin(f*1.59*t)+.2*sin(f*2.14*t)),.002)
  // Bronze: many partials that do not fit together.
  const bronze=(d,s,a,l=.5)=>{for(const [f,k] of [[1130,.4],[1716,.35],[2391,.3],[3307,.24],[4480,.17]])add(d,s,l,t=>a*k*Math.exp(-(5.5+f*.0012)*t)*sin(f*t),.003);dust(d,s,.16,3100,.8,a*.5,24)}
  // Dhimay: the deep side with a crooked cane, the high side with the open hand. Sixteen steps, twice.
  const dhime=empty('dhime',5.12),step=.16
  const deep='x..x..x.x..x.x..x..x..x.x.x.x.xx',high='..x..x.x..x..x.x..x..x.x.x.x.x..'
  for(let i=0;i<32;i++){
    const s=i*step+(i%2?.007:0)
    if(deep[i]==='x'){skin(dhime,s,i%8?88:78,i%8?.34:.46,8);dust(dhime,s,.06,900,.8,.1,50)}
    if(high[i]==='x'){skin(dhime,s,247,.17,19,.4);dust(dhime,s,.05,2300,.7,.12,60)}
    if(i%4===0)bronze(dhime,s,.13);else if(i%8===6)bronze(dhime,s,.07,.22)
  }
  // Janti: a tune of our own on the five notes of the hills, two trumpets a third apart and a little out of tune.
  const janti=empty('janti',8.32),b=.13,tune=[74,,76,79,,81,79,,76,,74,,76,,,,79,,81,84,,81,79,,81,,79,76,79,,,,81,,81,79,,76,74,,76,,79,,76,74,,,72,,74,76,,79,76,,74,,72,69,74,,,,]
  const horn=(s,l,m,a)=>{const f=hz(m);add(janti,s,l,t=>{
    const p=f*t+.05*sin(5.4*t)*Math.min(1,t*4)-.35*Math.exp(-30*t),lip=Math.min(1,t*13)*(.8+.2*Math.exp(-5*t));let v=0
    for(let h=1;h<8;h++)v+=sin(h*p)*lip**(h*.45)/(h**.72)
    return a*v*Math.min(1,(l-t)*22)
  },.018)}
  for(let i=0;i<64;i++){
    const s=i*b
    if(tune[i]){let j=i+1;while(j<64&&!tune[j]&&j-i<4)j++;const l=(j-i)*b*.94;horn(s,l,tune[i],.115);horn(s+.012,l,tune[i]-(tune[i]%12===2?5:3)+.09,.062)}
    if(i%8===0||i%8===4){const f=hz([38,45,43,38][i>>4]+(i%8?7:0)-12);add(janti,s,.36,t=>.3*Math.min(1,(.36-t)*14)*(sin(f*t)+.5*sin(2*f*t)+.26*sin(3*f*t)+.13*sin(4*f*t)),.02)}
    if(i%8===0||i%16===10)skin(janti,s,66,.42,9)
    if(i%4===2||i%2&&i%16>10)dust(janti,s,.11,2500,.75,i%4===2?.3:.15,30)
    if(i%8===4)bronze(janti,s,.13)
  }
}
