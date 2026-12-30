// The studio of the radio: instruments as small physical models, a room and a mixing desk.
// Pure sums over Float32Arrays, so the worker and Node run the same code. Times in samples.
import {strokes} from './drums.js'
const TAU=2*Math.PI,BLOCK=128
const SIZE=4096,table=Float32Array.from({length:SIZE+1},(_,i)=>Math.sin(TAU*i/SIZE))
// x in turns, never negative.
const sine=x=>{const p=(x-Math.floor(x))*SIZE,i=p|0;return table[i]+(table[i+1]-table[i])*(p-i)}
export const hz=m=>440*2**((m-69)/12)
export function dice(seed){
  let a=seed>>>0
  return ()=>{
    a=a+0x6D2B79F5|0
    let t=Math.imul(a^a>>>15,1|a)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return ((t^t>>>14)>>>0)/4294967296
  }
}
// Cheap noise for the inner loops.
let grain=22222
const hiss=()=>((grain=Math.imul(grain,1664525)+1013904223|0)/2147483648)
// Takes the corner off a sawtooth so that it does not alias.
function corner(p,d){
  if(p<d){p/=d;return p+p-p*p-1}
  if(p>1-d){p=(p-1)/d;return p*p+p+p+1}
  return 0
}

// Two-pole filter, all kinds.
export class Biquad{
  constructor(){this.x1=this.x2=this.y1=this.y2=0;this.b0=1;this.b1=this.b2=this.a1=this.a2=0}
  set(kind,f,q,db,rate){
    const w=TAU*Math.min(f,rate*.45)/rate,c=Math.cos(w),s=Math.sin(w)/(2*q),A=10**(db/40)
    let b0,b1,b2,a0=1+s,a1=-2*c,a2=1-s
    if(kind==='low'){b1=1-c;b0=b2=b1/2}
    else if(kind==='high'){b1=-1-c;b0=b2=(1+c)/2}
    else if(kind==='band'){b0=s;b1=0;b2=-s}
    else if(kind==='peak'){b0=1+s*A;b1=a1;b2=1-s*A;a0=1+s/A;a2=1-s/A}
    else{ // shelf of the highs
      const r=2*Math.sqrt(A)*s
      b0=A*(A+1+(A-1)*c+r);b1=-2*A*(A-1+(A+1)*c);b2=A*(A+1+(A-1)*c-r)
      a0=A+1-(A-1)*c+r;a1=2*(A-1-(A+1)*c);a2=A+1-(A-1)*c-r
    }
    this.b0=b0/a0;this.b1=b1/a0;this.b2=b2/a0;this.a1=a1/a0;this.a2=a2/a0
    return this
  }
  tick(x){
    const y=this.b0*x+this.b1*this.x1+this.b2*this.x2-this.a1*this.y1-this.a2*this.y2
    this.x2=this.x1;this.x1=x;this.y2=this.y1;this.y1=y
    return y
  }
  run(d,n){
    let {x1,x2,y1,y2}=this
    const {b0,b1,b2,a1,a2}=this
    for(let i=0;i<n;i++){
      const x=d[i],y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2+1e-20
      x2=x1;x1=x;y2=y1;y1=y;d[i]=y
    }
    this.x1=x1;this.x2=x2;this.y1=y1;this.y2=y2
  }
}

// A string that is plucked and left alone (Karplus and Strong): a loop as long as one swing, a
// soft filter for what the bridge takes away, and an all-pass for the part of a sample.
// kind: [brightness, where it is plucked, seconds of ringing at 220 Hz, hardness of the pick]
const STRINGS={
  tungna:[.7,.12,1.5,.85],guitar:[.62,.17,3.4,.7],nylon:[.42,.24,2.4,.35],electric:[.66,.11,5,.8],
  bass:[.24,.2,3.6,.3],tanpura:[.8,.31,7,.6],mute:[.3,.1,.32,.6]
}
class Pluck{
  constructor(rate,{hz:f,dur,vel,kind},random){
    const [bright,at,ring,pick]=STRINGS[kind]??STRINGS.guitar,w=TAU*f/rate
    // Hard strokes sound brighter, high strings lose their highs less from swing to swing.
    const d=Math.min(.6,(1-bright)*(1.12-.45*vel)*Math.min(1,520/f+.25))
    const lag=Math.atan2(d*Math.sin(w),1-d*Math.cos(w))/w
    const total=rate/f-lag,n=Math.max(2,Math.floor(total-.35)),part=total-n
    this.a=Math.sin((w-w*part)/2)/Math.sin((w+w*part)/2)
    const loss=(1-d)/Math.sqrt(1-2*d*Math.cos(w)+d*d),seconds=ring*Math.sqrt(220/f)
    this.g=Math.min(.99996,10**(-3/(f*seconds))/loss)
    this.stop=Math.min(.985,10**(-3/(f*.12))/loss) // the finger that damps it
    this.d=d;this.n=n;this.at=0;this.lp=0;this.ax=0;this.ay=0
    const line=this.line=new Float32Array(n),soft=1-pick*(.4+.6*vel)
    let y=0,mean=0
    for(let i=0;i<n;i++){y+=(1-soft)*(random()*2-1-y);line[i]=y}
    const shift=Math.max(1,Math.round(at*n)),raw=line.slice()
    for(let i=0;i<n;i++)mean+=line[i]=raw[i]-raw[(i+n-shift)%n]
    let sum=0
    for(let i=0;i<n;i++){line[i]-=mean/n;sum+=line[i]*line[i]}
    const level=.34*vel/Math.sqrt(sum/n+1e-9)
    for(let i=0;i<n;i++)line[i]*=level
    this.hold=dur;this.left=Math.round(Math.min(dur+rate*.25,rate*seconds*1.4))
    this.warm=0
  }
  run(out,from,to){
    const {line,n,a,d}=this
    let {at,lp,ax,ay,warm}=this
    const g=this.hold>0?this.g:this.stop
    for(let i=from;i<to;i++){
      const x=line[at]
      lp+=(1-d)*(x-lp)
      const s=lp*g,y=a*(s-ay)+ax
      ax=s;ay=y;line[at]=y
      if(++at===n)at=0
      if(warm<1)warm+=.02
      out[i]+=x*warm
    }
    this.at=at;this.lp=lp;this.ax=ax;this.ay=ay;this.warm=warm
    this.hold-=to-from;this.left-=to-from
    if(this.left<256&&to>from){this.hold=0} // rings out damped, not cut
    return this.left>0
  }
}

// Reeds, keys and synthesisers: oscillators under an envelope.
const WAVES=['harmonium','pad','keys','saw','sub','bellkey']
class Tone{
  constructor(rate,{hz:f,dur,vel,kind},random){
    this.rate=rate;this.kind=kind;this.w=f/rate;this.vel=vel;this.p=random();this.q=random()
    const [a,d,s,r]={harmonium:[.045,.3,.92,.09],keys:[.003,1.5,.12,.22],pad:[.7,1,.8,1.1],saw:[.004,.16,.32,.07],
      sub:[.005,.2,.75,.05],bellkey:[.002,.9,0,.3]}[kind]
    this.a=1/(a*rate);this.d=1-Math.exp(-1/(d*rate*.5));this.s=s;this.r=1-Math.exp(-4.6/(r*rate))
    this.hold=dur;this.left=Math.round(dur+r*rate);this.env=0;this.up=true;this.age=0
    this.lp=0;this.bp=0;this.ring=1;this.osc=random()
  }
  run(out,from,to){
    const {w,kind,vel,rate,s:rest,d:fall,r:off,a:rise}=this,fade=1/(rate*.045),wave=WAVES.indexOf(kind)
    let {p,q,osc:r,env,age,ring,hold,up,lp,bp}=this
    for(let i=from;i<to;i++){
      if(hold--<=0)env-=env*off
      else if(up){env+=rise;if(env>=1){env=1;up=false}}
      else env+=(rest-env)*fall
      let x
      age++
      if(wave===0){
        // Harmonium: two sets of reeds, one an octave down, and a little breathing of the bellows.
        p+=w*1.0011;q+=w*.4996;if(p>=1)p-=1;if(q>=1)q-=1
        x=.2*(2*p-1-corner(p,w)+.55*(2*q-1-corner(q,w*.5)))*(1+.05*sine(age*4.1/rate))
      }else if(wave===1){
        // Pad: three saws that never quite agree.
        p+=w*1.0032;q+=w*.9965;r+=w*.5005;if(p>=1)p-=1;if(q>=1)q-=1;if(r>=1)r-=1
        x=.16*(2*p-1-corner(p,w)+2*q-1-corner(q,w)+.7*(2*r-1-corner(r,w*.5)))
      }else if(wave===2){
        // Keys: a hammered tine beside a tone bar.
        p+=w;if(p>=1)p-=1
        q+=w*14.02;if(q>=1)q-=1
        ring-=ring*fade
        x=.42*sine(p+1+(.09+.16*vel)*env*sine(p))+.05*vel*ring*sine(q)
      }else if(wave===3){
        // The same saws through a filter that closes after the stroke.
        p+=w*1.004;q+=w*.996;r+=w;if(p>=1)p-=1;if(q>=1)q-=1;if(r>=1)r-=1
        const s=.17*(2*p-1-corner(p,w)+2*q-1-corner(q,w)+2*r-1-corner(r,w)),f=Math.min(.9,w*6+(.05+.42*vel)*env*env)
        lp+=f*bp;bp+=f*(s-lp-.9*bp);x=lp
      }else if(wave===4){
        p+=w;if(p>=1)p-=1
        const s=sine(p);x=.5*(s+.18*sine(2*p)+.1*s*s*s)
      }else{
        // A small bell: one tone shakes the other.
        p+=w;if(p>=1)p-=1
        q+=w*3.01;if(q>=1)q-=1
        x=.36*sine(p+1+.17*env*sine(q))
      }
      out[i]+=x*env*vel
    }
    this.p=p;this.q=q;this.osc=r;this.env=env;this.age=age;this.ring=ring;this.hold=hold;this.up=up;this.lp=lp;this.bp=bp
    this.left-=to-from
    return this.left>0
  }
}

// One stroke of a drum, a cymbal or a bell, made once and then only played.
class Shot{
  constructor(rate,{vel,kind,tune=1},random,kit){
    const takes=kit(kind)
    this.d=takes[random()*takes.length|0];this.at=0;this.step=tune*(.994+.012*random());this.vel=vel*nature(kind)
    // A light stroke is also a dull one.
    this.soft=.35+.65*Math.min(1,vel*1.15);this.lp=0;this.on=1;this.dim=0
  }
  run(out,from,to){
    const {d,step,vel,soft,dim}=this,end=d.length-1
    let {at,lp,on}=this
    for(let i=from;i<to&&at<end;i++){
      const k=at|0
      lp+=soft*(d[k]+(d[k+1]-d[k])*(at-k)-lp)
      out[i]+=lp*vel*on;at+=step
      if(dim&&(on-=dim)<0)on=0
    }
    this.at=at;this.lp=lp;this.on=on
    return at<end&&on>0
  }
}

// One player with one breath or one bow: the pitch slides from note to note, the vibrato grows
// on a long one. Notes are {t, dur, midi, vel, slide}.
const BODY={
  sarangi:[[430,2.2,5],[980,2.6,7],[2150,3,8],[3300,3,3]],
  bansuri:[[900,.8,2]],
  muhali:[[720,2.4,3],[1350,2.8,10],[2900,2.6,9]]
}
class Player{
  constructor(rate,kind,random){
    this.rate=rate;this.kind=kind;this.random=random;this.notes=[]
    this.p=0;this.amp=0;this.goal=0;this.pitch=60;this.to=60;this.glide=.01;this.shake=0;this.age=0;this.end=0
    this.vib=0;this.n1=0;this.n2=0;this.chiff=0;this.rateOf=5.2
    this.body=BODY[kind].map(([f,q,db])=>new Biquad().set('peak',f,q,db,rate))
    this.top=new Biquad().set('low',{sarangi:4300,bansuri:5200,muhali:5600}[kind],.6,0,rate)
    this.floor=new Biquad().set('high',{sarangi:210,bansuri:260,muhali:320}[kind],.7,0,rate)
  }
  push(note){
    // Bars are written ahead, so a late grace note may have to go in front of the last one.
    let i=this.notes.length
    while(i&&this.notes[i-1].t>note.t)i--
    this.notes.splice(i,0,note)
  }
  get busy(){return this.notes.length>0||this.amp>1e-4||this.goal>0}
  run(out,from,to,t0){
    const {rate,kind,random,notes}=this,bow=kind==='sarangi',reed=kind==='muhali'
    let {p,amp,n1,n2}=this
    const rise=1-Math.exp(-1/(rate*(bow?.034:reed?.012:.022))),fall=1-Math.exp(-1/(rate*(bow?.055:.04)))
    let i=from
    while(i<to){
      const t=t0+i
      if(notes.length&&notes[0].t<=t){
        const n=notes.shift(),joined=t<this.end+rate*.05&&amp>.05
        this.to=n.midi
        if(joined)this.glide=1-Math.exp(-1/(rate*(n.slide?.055:bow?.019:.009)))
        else{this.pitch=n.midi-(n.slide?1.6:bow?.35:.12);this.glide=1-Math.exp(-1/(rate*(n.slide?.05:.022)))}
        this.goal=n.vel;this.end=n.t+n.dur;this.age=0
        this.chiff=joined?.25*n.vel:n.vel;this.rateOf=(bow?5.4:4.9)+.7*random()
      }
      const until=Math.min(to,notes.length?Math.max(i+1,notes[0].t-t0):to)
      const w0=this.rateOf/rate
      let f=0
      for(let k=0;i<until;i++,k++){
        if(t0+i>=this.end)this.goal=0
        amp+=(this.goal-amp)*(this.goal>amp?rise:fall)
        this.pitch+=(this.to-this.pitch)*this.glide
        if(!(k&15)){
          const s=this.age/rate
          this.vib+=w0*16;if(this.vib>=1)this.vib-=1
          this.shake=Math.max(0,Math.min(1,(s-.22)*2.6))*(bow?.24:reed?.13:.17)*sine(this.vib)
          f=hz(this.pitch+this.shake)/rate
          this.age+=16
        }
        p+=f;if(p>=1)p-=1
        let x
        const h=hiss()
        if(bow){
          // The string sticks to the bow and slips back once a swing: a sawtooth, rough with rosin.
          const saw=2*p-1-corner(p,f)
          n1+=.42*(h-n1)
          x=.42*saw*amp+n1*amp*(.05+.05*(p<.16)+.12*this.chiff)
        }else if(reed){
          const y=p<.3?1:-.43
          x=.5*(y+corner(p,f)-corner(p<.3?p+.7:p-.3,f))*amp+h*.02*amp
        }else{
          // Breath over the edge: nearly a pure tone, more overtones when blown harder, and air.
          const s=sine(p),air=amp*(1+.09*this.shake*4)
          n1+=f*6*n2;n2+=f*6*(h-n1-.35*n2)
          x=air*(.5*s+(.05+.12*amp)*sine(2*p+.13)+.055*amp*sine(3*p+.3))+n2*amp*(.045+.3*this.chiff)+h*.007*amp
        }
        this.chiff*=.9994
        out[i]+=x
      }
    }
    this.p=p;this.amp=amp;this.n1=n1;this.n2=n2
  }
  colour(d,n){for(const b of this.body)b.run(d,n);this.top.run(d,n);this.floor.run(d,n)}
}

// Eight delays that feed each other: a room of any size out of a few additions.
class Room{
  constructor(rate,seconds,dark){
    const ms=[29.7,37.1,41.1,43.7,53.3,59.9,67.7,73.1]
    this.lines=ms.map(m=>new Float32Array(Math.round(m*rate/1000)|1))
    this.at=new Int32Array(8);this.low=new Float64Array(8)
    this.gain=this.lines.map(d=>10**(-3*d.length/(rate*seconds)));this.dark=dark
    this.pre=new Float32Array(Math.round(.017*rate));this.k=0
  }
  run(send,L,R,n){
    const {at,low,gain,dark,pre}=this,[a,b,c,d,e,f,g,h]=this.lines
    let [ia,ib,ic,id,ie,f1,ig,ih]=at,[la,lb,lc,ld,le,lf,lg,lh]=low,k=this.k
    const [ga,gb,gc,gd,ge,gf,gg,gh]=gain,size=pre.length
    // Written out, because this runs for every sample there is.
    for(let i=0;i<n;i++){
      const x=pre[k]+1e-18;pre[k]=send[i];if(++k===size)k=0
      la+=dark*(a[ia]-la);lb+=dark*(b[ib]-lb);lc+=dark*(c[ic]-lc);ld+=dark*(d[id]-ld)
      le+=dark*(e[ie]-le);lf+=dark*(f[f1]-lf);lg+=dark*(g[ig]-lg);lh+=dark*(h[ih]-lh)
      const va=la*ga,vb=lb*gb,vc=lc*gc,vd=ld*gd,ve=le*ge,vf=lf*gf,vg=lg*gg,vh=lh*gh
      const sum=.25*(va+vb+vc+vd+ve+vf+vg+vh),p=x-sum,q=-x-sum
      a[ia]=p+va;b[ib]=q+vb;c[ic]=p+vc;d[id]=q+vd;e[ie]=p+ve;f[f1]=q+vf;g[ig]=p+vg;h[ih]=q+vh
      if(++ia===a.length)ia=0;if(++ib===b.length)ib=0;if(++ic===c.length)ic=0;if(++id===d.length)id=0
      if(++ie===e.length)ie=0;if(++f1===f.length)f1=0;if(++ig===g.length)ig=0;if(++ih===h.length)ih=0
      L[i]+=.5*(va+vc-ve+vg);R[i]+=.5*(vb-vd+vf+vh)
    }
    this.k=k;at.set([ia,ib,ic,id,ie,f1,ig,ih]);low.set([la,lb,lc,ld,le,lf,lg,lh])
  }
}

const PLUCKED=new Set(Object.keys(STRINGS)),BLOWN=new Set(Object.keys(BODY))
const TONES=new Set(WAVES)
// What a channel does to the sound: [filter, Hz, Q, dB]…
const COLOURS={
  guitar:[['peak',105,1.6,4],['peak',215,2,3]],tungna:[['peak',480,1.6,6],['peak',1900,1.4,4]],
  nylon:[['peak',230,1.4,3],['low',3800,.6,0]],tanpura:[['peak',2400,.8,6]],bass:[['low',900,.6,0]],sub:[['low',900,.7,0]],
  harmonium:[['peak',620,1.1,5],['low',2700,.7,0]],pad:[['low',1250,.6,0],['high',150,.7,0]],keys:[['low',3600,.6,0]],
  electric:[['high',110,.7,0],['peak',900,.8,4],['low',4200,.8,0]],mute:[['low',3000,.7,0]]
}
const kits=new Map()
// How loud an instrument is by nature, in dB, so that a fader at 1 fits it into a band.
const NATURE={sarangi:-6,bansuri:-5,muhali:-4,tungna:9,guitar:7,nylon:5,electric:3,mute:8,bass:3,tanpura:5,harmonium:4,keys:2,bellkey:2,pad:2,saw:12,sub:-3,softkick:4,
  manjira:9,temple:7,small:9,bhusya:7,jhyali:8,choke:6,clap:7,hat:18,open:13,snare:6,brush:11,stick:5,rim:6,tom:3,te:3,ta:3,khat:3,dhin:2,tin:3,na:3,tun:1}
const nature=kind=>10**((NATURE[kind]??0)/20)

export class Studio{
  // room: [seconds, darkness]; tracks: {name: {kind, gain, pan, send, drive}}; tape: old cassette.
  constructor(rate,{room=[1.6,.5],tracks,tape=0,pump=0,seed=1}){
    this.rate=rate;this.t=0;this.random=dice(seed);this.events=[];this.next=0;this.pump=pump;this.tape=tape
    if(!kits.has(rate))kits.set(rate,strokes(rate))
    const kit=kits.get(rate)
    this.tracks={}
    for(const [name,set] of Object.entries(tracks)){
      const kind=set.kind??name,angle=(1+(set.pan??0))*Math.PI/4
      this.tracks[name]={name,kind,kit,gain:(set.gain??1)*nature(PLUCKED.has(kind)||BLOWN.has(kind)||TONES.has(kind)?kind:''),send:set.send??.2,l:Math.cos(angle),r:Math.sin(angle),drive:set.drive??0,voices:[],
        most:set.most??8,duck:set.duck??0,
        player:BLOWN.has(kind)?new Player(rate,kind,this.random):null,
        filters:(COLOURS[kind]??[]).map(([k,f,q,db])=>new Biquad().set(k,f,q,db,rate)),tail:0}
    }
    this.list=Object.values(this.tracks)
    this.room=new Room(rate,...room)
    this.buf=new Float32Array(BLOCK);this.bus=new Float32Array(BLOCK);this.l=new Float32Array(BLOCK);this.r=new Float32Array(BLOCK)
    this.squeeze=1;this.press=0;this.duck=1
    this.dc=[new Biquad().set('high',34,.7,0,rate),new Biquad().set('high',34,.7,0,rate)]
    if(tape){
      this.dull=[new Biquad().set('low',4700,.7,0,rate),new Biquad().set('low',4700,.7,0,rate)]
      this.reel=[new Float32Array(2048),new Float32Array(2048)];this.spin=0
    }
    this.level=1;this.done=false
  }
  // {t, track, midi, dur, vel, kind, tune, slide}: t and dur in samples from the beginning.
  play(event){
    const track=this.tracks[event.track]
    if(!track)return
    if(track.player){track.player.push(event);return}
    const list=this.events
    let i=list.length
    while(i&&list[i-1].t>event.t)i--
    list.splice(i,0,event)
  }
  start(e,offset){
    const track=this.tracks[e.track],kind=e.kind??track.kind,note={hz:e.midi?hz(e.midi):0,dur:e.dur,vel:e.vel,kind,tune:e.tune}
    const voice=PLUCKED.has(kind)?new Pluck(this.rate,note,this.random):TONES.has(kind)?new Tone(this.rate,note,this.random):
      new Shot(this.rate,note,this.random,track.kit)
    voice.wait=offset
    if(kind==='kick')this.duckNow=true
    // The oldest gives way, damped where it can be.
    if(track.voices.length>=track.most){
      const old=track.voices.find(v=>!v.fading)
      if(old){old.fading=true;if(old.hold!==undefined){old.hold=0;old.left=Math.min(old.left,this.rate*.08|0)}else old.dim=1/(.02*this.rate)}
    }
    track.voices.push(voice)
  }
  // Fills n samples of both ears from `at` on.
  render(L,R,n,at=0){
    const {buf,bus,l,r,rate}=this
    for(let done=0;done<n;){
      const m=Math.min(BLOCK,n-done),end=this.t+m
      let count=0
      while(count<this.events.length&&this.events[count].t<end){this.start(this.events[count],Math.max(0,Math.round(this.events[count].t-this.t)));count++}
      if(count)this.events.splice(0,count)
      l.fill(0);r.fill(0);bus.fill(0)
      let duck=this.duck,duckTo=this.duck
      if(this.pump){if(this.duckNow)duckTo=1-this.pump;else duckTo=1-(1-duck)*Math.exp(-m/(rate*.11))}
      this.duckNow=false
      for(const track of this.list){
        const {voices,player}=track
        const live=voices.length||player?.busy
        if(live)track.tail=rate*.1
        else if((track.tail-=m)<=0)continue
        buf.fill(0)
        if(player){player.run(buf,0,m,this.t);player.colour(buf,m)}
        let keep=0
        for(let i=0;i<voices.length;i++){
          const v=voices[i],from=v.wait
          v.wait=0
          if(v.run(buf,from,m))voices[keep++]=v
        }
        voices.length=keep
        const {drive}=track
        if(drive)for(let i=0;i<m;i++){const x=buf[i]*drive;buf[i]=x/(1+Math.abs(x)*.9+.08*x)*1.1}
        for(const f of track.filters)f.run(buf,m)
        const a=track.gain,gl=track.l*a,gr=track.r*a,s=track.send*a
        for(let i=0;i<m;i++){
          const x=track.duck?buf[i]*(1-track.duck*(1-duck-(duckTo-duck)*i/m)):buf[i]
          l[i]+=x*gl;r[i]+=x*gr;bus[i]+=x*s
        }
      }
      this.duck=duckTo
      this.room.run(bus,l,r,m)
      if(this.tape)this.wear(l,r,m)
      this.dc[0].run(l,m);this.dc[1].run(r,m)
      // A gentle hand on the fader, then a ceiling nothing goes through.
      let top=0
      for(let i=0;i<m;i++){const x=Math.max(Math.abs(l[i]),Math.abs(r[i]));if(x>top)top=x}
      top*=this.level
      this.press+=(top-this.press)*(top>this.press?.45:.012)
      const want=this.press>.5?(.5/this.press)**.6:1,was=this.squeeze
      this.squeeze=was+(want-was)*(want<was?.6:.05)
      for(let i=0;i<m;i++){
        const g=this.level*(was+(this.squeeze-was)*i/m)
        L[at+done+i]=ceiling(l[i]*g);R[at+done+i]=ceiling(r[i]*g)
      }
      this.t+=m;done+=m
    }
  }
  // Wow and flutter, worn highs, dust in the groove.
  wear(l,r,n){
    const {rate,reel,dull,tape}=this,t=this.t/rate
    const bend=tape*rate*(.0011*Math.sin(TAU*.55*t)+.00012*Math.sin(TAU*6.3*t))+rate*.003
    this.bend??=bend
    const pop=this.random()<n/rate*5?this.random()*n|0:-1,loud=.012+.03*this.random()**3
    for(let c=0;c<2;c++){
      const d=c?r:l,line=reel[c]
      let spin=this.spin
      for(let i=0;i<n;i++){
        line[spin&2047]=d[i]
        const back=spin-(this.bend+(bend-this.bend)*i/n),k=Math.floor(back),x=line[k&2047]
        d[i]=x+(line[k+1&2047]-x)*(back-k)
        spin++
      }
      dull[c].run(d,n)
      for(let i=0;i<n;i++)d[i]+=hiss()*.0012
      if(pop>=0){d[pop]+=loud;if(pop+1<n)d[pop+1]-=loud*.7}
    }
    this.bend=bend;this.spin+=n
  }
}
const ceiling=x=>x>.6?.6+.32*Math.tanh((x-.6)/.32):x<-.6?-.6+.32*Math.tanh((x+.6)/.32):x
