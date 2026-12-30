// Life by the lake as somebody walking there meets it: real keys, traffic and people on, at several
// hours. Says who is about, how loud it is and which long sounds run, and takes a picture before and after.
//   GALLI_OUT=… node scripts/pokhara/life-live.mjs outDir [morning] [noon] [evening] [night]
process.env.GALLI_GPU??='metal';process.env.GALLI_LIMIT??='400'
const {openBrowser,gameURL}=await import('../headless.mjs')
const {mkdirSync}=await import('node:fs'),{default:sharp}=await import('sharp')
const [out='checks/play/life',...want]=process.argv.slice(2),on=k=>!want.length||want.includes(k)
mkdirSync(out,{recursive:true})
const browser=await openBrowser(),p=await browser.newPage({viewport:{width:960,height:540}});let bad=0
p.on('pageerror',e=>{bad++;console.log('ERROR',e.stack?.slice(0,500))})
const check=(ok,text)=>{if(!ok)bad++;console.log(ok?'ok   ':'FAULT',text)}
await p.addInitScript(()=>{
  localStorage.getItem('galli-settings')??localStorage.setItem('galli-settings','{"quality":"medium"}')
  // Everything that reaches the loudspeaker also reaches a meter; loops tell which gain they go through.
  const to=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start,loops=window.__loops=new Set()
  AudioNode.prototype.connect=function(node,...rest){
    if(node===this.context.destination){const m=window.__meter??=Object.assign(this.context.createAnalyser(),{fftSize:8192});to.call(this,m)}
    ;(this.__out??=[]).push(node)
    return to.call(this,node,...rest)
  }
  AudioBufferSourceNode.prototype.start=function(...a){if(this.loop){loops.add(this);this.addEventListener('ended',()=>loops.delete(this))}return start.apply(this,a)}
  window.__hear=()=>{
    const m=window.__meter;if(!m)return null
    const wave=new Float32Array(m.fftSize);m.getFloatTimeDomainData(wave)
    const level=(n,gain=1,deep=0)=>{if(!n||deep>8)return gain;if(n instanceof GainNode)gain*=n.gain.value;return n.__out?.[0]?level(n.__out[0],gain,deep+1):gain}
    return {state:m.context.state,db:+(20*Math.log10(Math.sqrt(wave.reduce((a,b)=>a+b*b,0)/wave.length)+1e-6)).toFixed(1),
      loops:[...loops].map(s=>[+(s.buffer?.duration??0).toFixed(1),+level(s).toFixed(3)]).filter(l=>l[1]>.002).sort((a,b)=>b[1]-a[1]).slice(0,7)}
  }
})
await p.goto(gameURL.replace(/\.html$/,'-pokhara.html')+'#qa')
await p.waitForFunction(()=>window.__probe?.jobs.list().some(m=>m.chapter),null,{timeout:90000})
const shot=async name=>sharp(await p.screenshot()).jpeg({quality:78}).toFile(out+'/'+name+'.jpg')
const walks={
  jetty:[[-1230,196],-1.6],street:[[-1075,-440],3],shore:[[-1216,-1288],-.05],fields:[[-1964,-1352],.9],north:[[-1213,-1290],2.6]
}
const hours={morning:[6.6,['jetty','street','shore','fields']],noon:[12.5,['street']],evening:[18.6,['jetty','street','north']],night:[21.8,['jetty','street']]}
for(const [when,[hour,names]] of Object.entries(hours)){
  if(!on(when))continue
  console.log('\n-- '+when)
  for(const name of names){
    const [at,h]=walks[name]
    await p.evaluate(([at,h,hour])=>{__probe.setTime(hour,'cycle',true);__probe.goto(at,h)},[at,h,hour])
    await p.waitForTimeout(3500);await shot(when+'-'+name+'-1')
    const db=[],crowd=[]
    await p.keyboard.down('w')
    for(let i=0;i<7;i++){await p.waitForTimeout(1000);const s=await p.evaluate(()=>({h:__hear(),n:__probe.walkers().filter(w=>Math.hypot(w.pos[0]-__probe.pose().pos[0],w.pos[1]-__probe.pose().pos[1])<45).length}));if(s.h)db.push(s.h.db);crowd.push(s.n)}
    const s=await p.evaluate(()=>({hear:__hear(),pos:__probe.pose().pos.map(Math.round),clock:+__probe.clock().hour.toFixed(1),cars:__probe.cars().filter(c=>Math.hypot(c.x-__probe.pose().pos[0],c.z-__probe.pose().pos[1])<70).length}))
    await p.keyboard.up('w');await shot(when+'-'+name+'-2')
    const mean=db.reduce((a,b)=>a+b,0)/db.length
    check(s.hear?.state==='running'&&mean>-60,`${when} ${name}: people within 45 m ${crowd.join(' ')} · cars ${s.cars} · ${mean.toFixed(0)} dB (${db.join(' ')}) · at ${s.pos} ${s.clock} h · loops [seconds, gain] ${JSON.stringify(s.hear?.loops)}`)
  }
}
await browser.close();console.log(bad?bad+' faults':'no faults');process.exit(bad?1:0)
