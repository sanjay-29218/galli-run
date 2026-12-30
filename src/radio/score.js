// From a page of notes to players: melody, harmony, bass, drums, form, swing and human timing.
import {Studio,dice} from './synth.js'
import {BANDS,HANDS} from './bands.js'
import {PIECES} from './pieces.js'

export const SCALES={
  major:[0,2,4,5,7,9,11],mixo:[0,2,4,5,7,9,10],dorian:[0,2,3,5,7,9,10],minor:[0,2,3,5,7,8,10],
  yaman:[0,2,4,6,7,9,11],bhairavi:[0,1,3,5,7,8,10]
}
export const tone=(piece,k)=>piece.root+12*Math.floor(k/7)+SCALES[piece.scale][(k%7+7)%7]
// 0 to 9 and A to E go up the scale, g down to a lie below the first note, - holds, . is silent.
const step=c=>c>='0'&&c<='9'?+c:c>='A'&&c<='E'?c.charCodeAt(0)-55:c>='a'&&c<='g'?c.charCodeAt(0)-104:null
export function melody(text,grid){
  const bars=text.trim().split(/\s+/),line=bars.join(''),notes=[]
  for(const b of bars)if(b.length!==grid)throw Error('Bar of '+b.length+', not '+grid+': '+b)
  for(let i=0;i<line.length;i++){
    const k=step(line[i])
    if(k===null){if(line[i]!=='-'&&line[i]!=='.')throw Error('Unknown note '+line[i]);continue}
    let n=1
    while(line[i+n]==='-')n++
    notes.push({at:i,len:n,k})
  }
  return {bars:bars.length,notes}
}
// The chord of each bar that holds most of the melody, led home at the end. `hint` leans it.
export function harmony(tune,grid,scale,hint){
  // No diminished chords: each scale has its own that carry a tune.
  const list={major:[0,3,4,5,1],mixo:[0,3,6,4,1],yaman:[0,4,5,1,2],bhairavi:[0,3,5,6,2,1]}[scale]??[0,3,4,5,6,2]
  const out=[]
  for(let bar=0;bar<tune.bars;bar++){
    let best=0,top=-9
    for(const root of list){
      let score=root===0?.15:root===3||root===4?.08:0,all=0,fit=0
      for(const {at,len,k} of tune.notes){
        const a=Math.max(at,bar*grid),b=Math.min(at+len,(bar+1)*grid)
        if(b<=a)continue
        const w=(b-a)*(a===bar*grid?1.7:1),d=((k-root)%7+7)%7
        all+=w;fit+=w*(d===0?1:d===2||d===4?.92:d===6?-.1:-.55)
      }
      if(all)score+=fit/all
      if(hint&&hint[bar%hint.length]===root)score+=.45
      if(bar===tune.bars-1&&root===0)score+=.6
      if(!bar&&root===0)score+=.2
      if(out[bar-1]===root)score-=.16
      if(score>top){top=score;best=root}
    }
    out.push(best)
  }
  return out
}

export class Song{
  // from: the bar to begin with, for somebody who tunes in half way through.
  constructor(piece,rate,{seed=1,from=0}={}){
    const band=this.band=BANDS[piece.band]
    // A piece in another metre brings its own patterns, or takes those of a sister piece.
    const own=typeof piece.parts==='string'?PIECES[piece.parts].parts:piece.parts
    this.parts={...band.parts,...own}
    this.piece=piece;this.rate=rate;this.grid=piece.grid??band.grid??8;this.random=dice(seed*7919+17)
    this.studio=new Studio(rate,{...band.studio,...piece.studio,seed,tracks:{...band.tracks,...piece.tracks}})
    this.studio.level=piece.level??1
    this.step=rate*60/piece.bpm/2 // bpm counts quarters, a step is an eighth
    this.tunes={}
    for(const [key,text] of Object.entries(piece.tunes)){
      const tune=this.tunes[key]=melody(text,this.grid)
      tune.chords=harmony(tune,this.grid,piece.scale,piece.hints?.[key])
    }
    this.plan=[]
    for(const [key,parts,force=.8] of piece.form??band.forms[piece.shape??0]){
      const tune=this.tunes[key]??this.tunes.A,roles=new Set(parts.split(' ')),bars=roles.has('half')?tune.bars/2:tune.bars
      const pass=this.plan.filter(p=>p.key===key&&!p.bar).length
      for(let bar=0;bar<bars;bar++)this.plan.push({key,tune,roles,force,bar,bars,pass,last:bar===bars-1})
    }
    this.bar=0;this.slow=1;this.at=Math.round(rate*.12)
    this.layers=null // for music that follows the game: how much is going on, 0 to 1
    this.loop=!!band.loop;this.rounds=0
    this.end=Infinity
    // Somebody tuning in lands at the head of a section.
    if(from>0){
      let b=Math.floor(from*this.plan.length)
      while(b&&this.plan[b].bar)b--
      this.bar=b
    }
  }
  get sections(){return this.plan.filter(p=>!p.bar).length}
  get done(){return this.studio.t>=this.end}
  human(ms){return (this.random()+this.random()+this.random()-1.5)*ms*this.rate/1000}
  time(step){
    // Off-beats come late: `swing` is the share of a pair that the first of two takes.
    const swing=this.piece.swing??this.band.swing??.5,unit=this.piece.swingOf??this.band.swingOf??1
    if(swing!==.5){
      const u=step/unit,pair=Math.floor(u/2)*2,part=u-pair
      step=unit*(pair+(part<=1?part*2*swing:2*swing+(part-1)*2*(1-swing)))
    }
    return this.at+step*this.step*this.slow
  }
  // One hand strikes all strings of a chord, so those share their little lateness.
  play(track,step,vel,more,late=this.human(this.band.loose??9)){
    const set=this.studio.tracks[track]
    if(!set||vel<=.02)return
    const behind=(this.band.late?.[track]??0)*this.rate/1000
    this.studio.play({track,t:Math.max(this.studio.t,this.time(step)+behind+late),vel:Math.min(1.1,vel*(.93+.14*this.random())),dur:0,...more})
  }
  write(){
    const now=this.plan[this.bar],{grid,piece,band}=this
    if(!now){
      if(this.end===Infinity)this.end=this.at+this.rate*(band.tail??2.6)
      return
    }
    const left=this.plan.length-this.bar
    // The last bars take their time.
    this.slow=this.loop?1:left===1?band.close??1.16:left===2?1.05:1
    const roles=this.layers===null?now.roles:new Set([...now.roles].filter(r=>(band.from?.[r]??0)<=this.layers))
    const force=now.force*(this.layers===null?1:.75+.35*this.layers)
    // A line grows towards its middle and rests at its end.
    const swell=.92+.12*Math.sin(Math.PI*(now.bar+.5)/now.bars)
    this.chord=now.tune.chords[now.bar]
    this.after=now.last?this.plan[this.bar+1]?.tune.chords[0]??0:now.tune.chords[now.bar+1]
    const closing=!this.loop&&left===1
    for(const role of roles){
      const lead=band.leads[role]
      if(lead){this.lead(now,role,lead,force*swell);continue}
      const part=this.parts[role]
      if(part)this.part(now,role,part,force,closing)
    }
    band.extra?.(this,now,force,closing)
    this.at+=grid*this.step*this.slow
    this.bar++
    if(this.loop&&this.bar===this.plan.length&&++this.rounds<(band.rounds??Infinity))this.bar=0
  }
  // Who carries the tune: [track, octave, level, harmony in steps of the scale, when: 'odd' answers]
  lead(now,role,[track,octave=0,level=.8,above=0,turn],force){
    const {grid,random}=this,half=Math.floor(now.bar/2)%2
    if(turn==='ask'&&half||turn==='answer'&&!half)return
    const from=now.bar*grid,notes=now.tune.notes,blown=!!this.studio.tracks[track]?.player
    for(let i=0;i<notes.length;i++){
      const n=notes[i]
      if(n.at<from||n.at>=from+grid)continue
      const next=notes[i+1],joined=next&&next.at===n.at+n.len,strong=(n.at-from)%(grid===6?3:4)===0
      const secs=n.len*this.step/this.rate,up=strong?1:.86
      let k=n.k+above,vel=level*force*up*(n.at===from?1.05:1)
      const midi=tone(this.piece,k)+12*octave,dur=n.len*this.step*this.slow*(joined?.985:.86)
      if(blown){
        const slide=secs>.3&&random()<(track==='bow'?.5:.24)
        // Ornaments: a touch of the note above, or a turn around a long one; more the second time.
        const bold=.16+.14*Math.min(2,now.pass)
        const touch=secs>.24&&random()<bold,turnIt=!touch&&secs>.75&&random()<bold*1.3
        this.play(track,n.at-from,vel,{midi:touch?tone(this.piece,k+1)+12*octave:midi,dur,slide:slide&&!touch})
        const t=this.time(n.at-from)+this.rate*(this.band.late?.[track]??0)/1000,rate=this.rate
        if(touch)this.studio.play({track,t:t+rate*.075,dur:dur-rate*.075,midi,vel})
        if(turnIt){
          const at=t+dur*.55,g=rate*.085
          for(const [j,d] of [[0,1],[1,0],[2,-1],[3,0]])this.studio.play({track,t:at+j*g,dur:j===3?dur*.45-3*g:g,midi:tone(this.piece,k+d)+12*octave,vel:vel*.94})
        }
      }else{
        this.play(track,n.at-from,vel,{midi,dur:Math.max(dur,this.rate*.14)})
        // A plucked string answers a long note with a quick repeat.
        if(this.band.tremolo?.includes(track)&&secs>.5)
          for(let s=1;s<n.len-.5;s+=1)this.play(track,n.at-from+s,vel*(.42+.12*random()),{midi,dur:this.step})
      }
    }
  }
  // Accompaniment out of pattern strings. Every string spreads over the bar, whatever its length.
  part(now,role,part,force,closing){
    const {grid,random}=this
    const fill=now.last&&!closing&&part.fill
    const list=fill?part.fill:part.play
    const text=closing&&part.close?part.close:list[(now.bar>>(part.hold??1))%list.length],level=part.level*force
    const track=part.track??role,chord=this.chord,scaleTone=k=>tone(this.piece,k)
    const hands=typeof part.strokes==='string'?HANDS[part.strokes]:part.strokes
    for(const [lane,line] of Object.entries(typeof text==='string'?{[track]:text}:text)){
      const unit=grid/line.length
      for(let i=0;i<line.length;i++){
        const c=line[i],at=i*unit
        if(c==='.'||c==='-')continue
        let n=1
        while(line[i+n]==='-')n++
        const dur=n*unit*this.step*this.slow
        if(part.type==='drum'){
          const hit=hands?.[c]
          if(hit){const late=this.human(this.band.loose??9);for(const [kind,vel] of hit)this.play(lane,at,vel*level,{kind},late)}
          else this.play(lane,at,level*(+c)/9,{kind:part.kinds?.[lane]??lane})
        }else if(part.type==='bass'){
          const near=this.after-chord,k=c==='0'?chord:c==='5'?chord+4:c==='8'?chord+7:c==='3'?chord+2:c==='1'?this.after+(near>0?-1:1):chord
          let m=scaleTone(k)-24
          while(m<(part.floor??33))m+=12
          while(m>=(part.floor??33)+(c==='8'?24:14))m-=12
          this.play(track,at,level*(i?.86:1),{midi:m,dur:dur*.94})
        }else if(part.type==='chords'){
          // d down, u up, x a dead stroke, s held chord
          const notes=this.voicing(part.shape??[0,2,4,7,9],part.from??52),late=this.human(this.band.loose??9)
          if(c==='x'){notes.slice(0,3).forEach((m,j)=>this.play(part.dead??track,at+j*.01,level*.34,{midi:m,dur:this.rate*.02},late));continue}
          const row=c==='u'?notes.slice(-3).reverse():notes,gap=(part.gap??.014)*this.rate/this.step
          row.forEach((m,j)=>this.play(track,at+j*gap,level*(c==='u'?.62:c==='d'?.86:1)*(1-.05*j),{midi:m,dur:dur*(part.ring??1.02)},late))
        }else if(part.type==='arp'){
          const notes=this.voicing(part.shape??[0,2,4,7,9,11],part.from??57),m=notes[Math.min(notes.length-1,+c)]
          this.play(track,at,level*(at%(grid===6?3:4)?.78:1),{midi:m,dur:dur*(part.ring??2.2)})
        }else if(part.type==='drone'){
          this.play(track,at,level*(c==='0'?1:.8),{midi:this.piece.root+({0:0,5:7,8:12,4:5}[c]??0)+(part.octave??-12),dur:dur*(part.ring??1.3)})
        }
      }
    }
  }
  // The chord in the region from `low` up, close together.
  voicing(shape,low){
    const out=[]
    for(const s of shape){
      let m=tone(this.piece,this.chord+s)
      while(m<low)m+=12
      while(m>=low+12+(s>=7?12:0))m-=12
      while(out.includes(m))m+=12
      out.push(m)
    }
    return out.sort((a,b)=>a-b)
  }
  render(L,R,n,at=0){
    const ahead=this.rate*.35
    while(this.at<this.studio.t+n+ahead&&this.end===Infinity)this.write()
    this.studio.render(L,R,n,at)
  }
}
