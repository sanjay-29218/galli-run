// Carrom, without a picture. The board's own centimetres: 0,0 in the middle, you sit at +y.
// Nine white men for you, nine black for the other, one red queen. Pieces slide on powder,
// knock and rebound. A man counts one, the queen three once she is covered; the short board of
// the tea shops goes to seven.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot
export const HALF=37,MAN=1.6,STRIKER=2.07,POCKET=2.55,WIN=7,LINE=25.6,SIDE=19
const SLIDE=62,BOUNCE=.72,KNOCK=.93
export const levels=[
  {id:'easy',name:'Hajurba',ne:'सजिलो',shake:.055,think:1.3,tries:5},
  {id:'fair',name:'Tea-shop Krishna',ne:'ठिक्क',shake:.022,think:1.1,tries:10},
  {id:'hard',name:'Board champion Laxmi',ne:'गाह्रो',shake:.007,think:.9,tries:18}
]
export const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[a*(HALF-1.75),b*(HALF-1.75)])
export function random(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
export function newBoard({level=1,seed=1}={}){
  const men=[{kind:'red',x:0,y:0}],gap=MAN*2+.06
  // The flower: six round the queen, twelve round them, colours in turn.
  for(let i=0;i<6;i++){const a=i*Math.PI/3+.2;men.push({kind:i%2?'black':'white',x:Math.sin(a)*gap,y:Math.cos(a)*gap})}
  for(let i=0;i<12;i++){const a=i*Math.PI/6+.2,r=i%2?gap*1.74:gap*2.01;men.push({kind:i%4===0||i%4===3?'white':'black',x:Math.sin(a)*r,y:Math.cos(a)*r})}
  for(const m of men)Object.assign(m,{r:MAN,vx:0,vy:0,in:false})
  return {men,striker:{kind:'striker',x:0,y:LINE,r:STRIKER,vx:0,vy:0,in:false,out:true},turn:0,state:'aim',level:levels[level],roll:random(seed),events:[],
    owes:null,queen:null,won:null,think:0,plan:null,shots:0,fouls:[0,0],down:[],rest:0}
}
const own=['white','black']
export const left=(b,side)=>b.men.filter(m=>m.kind===own[side]&&!m.in).length
export const points=(b,side)=>9-left(b,side)+(b.queen===side?3:0)
// One slice of sliding, knocking and falling in. Returns whether anything still moves.
export function slide(list,dt,news){
  let moving=false
  for(const p of list){
    if(p.in||p.out)continue
    const v=hyp(p.vx,p.vy)
    if(v>0){
      const k=Math.max(0,1-SLIDE*dt/v);p.vx*=k;p.vy*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;if(k>0)moving=true
      const edge=HALF-p.r
      for(const c of corners)if((p.x-c[0])**2+(p.y-c[1])**2<POCKET*POCKET&&v<330){p.in=true;p.vx=p.vy=0;p.x=c[0];p.y=c[1];news?.push(['pocket',p]);break}
      if(p.in)continue
      if(Math.abs(p.x)>edge){p.x=Math.sign(p.x)*edge;p.vx*=-BOUNCE;news?.push(['edge',Math.abs(p.vx)])}
      if(Math.abs(p.y)>edge){p.y=Math.sign(p.y)*edge;p.vy*=-BOUNCE;news?.push(['edge',Math.abs(p.vy)])}
    }
  }
  for(let i=1;i<list.length;i++){
    const p=list[i];if(p.in||p.out)continue
    for(let j=0;j<i;j++){
      const q=list[j];if(q.in||q.out)continue
      const dx=p.x-q.x,dy=p.y-q.y,need=p.r+q.r,d2=dx*dx+dy*dy
      if(d2>=need*need||d2<1e-9)continue
      const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,a=p.kind==='striker'?2.8:1,c=q.kind==='striker'?2.8:1,back=(need-d)/(a+c)
      p.x+=nx*back*c;p.y+=ny*back*c;q.x-=nx*back*a;q.y-=ny*back*a
      const into=(p.vx-q.vx)*nx+(p.vy-q.vy)*ny
      if(into>=0)continue
      const push=-(1+KNOCK)*into/(1/a+1/c);p.vx+=push/a*nx;p.vy+=push/a*ny;q.vx-=push/c*nx;q.vy-=push/c*ny
      if(into<-8)news?.push(['knock',-into])
      moving=true
    }
  }
  return moving
}
const lineY=side=>side?-LINE:LINE
export function legal(b,x,side=b.turn){
  const y=lineY(side)
  return Math.abs(x)<=SIDE&&!b.men.some(m=>!m.in&&hyp(m.x-x,m.y-y)<m.r+STRIKER+.02)
}
// The nearest free place for the striker on the line.
export function put(b,x,side=b.turn){
  x=clamp(x,-SIDE,SIDE)
  for(let d=0;d<=SIDE*2;d+=.3)for(const s of [1,-1])if(legal(b,x+d*s,side)){Object.assign(b.striker,{x:x+d*s,y:lineY(side),vx:0,vy:0,in:false,out:false});return b.striker.x}
  return x
}
export const speed=power=>60+250*clamp(power,0,1)
// `angle` 0 shoots straight over the board, positive to the right as you look; `power` 0 to 1.
export function shoot(b,angle,power){
  const s=b.turn?1:-1,v=speed(power)
  b.striker.vx=Math.sin(angle)*v*(b.turn?-1:1);b.striker.vy=Math.cos(angle)*v*s;b.state='slide';b.down=[];b.shots++;b.rest=0;b.events.push(['shot',b.turn,power])
}
function back(b,kind){
  const m=b.men.find(m=>m.kind===kind&&m.in);if(!m)return false
  m.in=false;m.vx=m.vy=0
  for(let d=0;d<30;d+=.8)for(let a=0;a<6.28;a+=.6){const x=Math.sin(a)*d,y=Math.cos(a)*d;if(!b.men.some(q=>q!==m&&!q.in&&hyp(q.x-x,q.y-y)<MAN*2+.03)){m.x=x;m.y=y;b.events.push(['back',kind]);return true}}
}
// What the shot was worth, once everything lies still.
function settle(b){
  const side=b.turn,mine=own[side],kinds=b.down.map(m=>m.kind),foul=b.striker.in;let again=kinds.includes(mine)
  if(kinds.includes('red')){b.owes=side;again=true}
  // The queen counts only with a man of your own in the same shot or the next.
  if(b.owes===side&&kinds.includes(mine)){b.owes=null;b.queen=side;b.events.push(['queen',side])}
  else if(b.owes===side&&!kinds.includes('red')){b.owes=null;back(b,'red');again=false}
  if(foul){
    b.fouls[side]++;b.events.push(['foul',side]);again=false;back(b,mine)
    if(b.owes===side){b.owes=null;back(b,'red')}
  }
  const over=points(b,side)>=WIN||!left(b,side)?side:points(b,1-side)>=WIN||!left(b,1-side)?1-side:null
  if(over!=null){b.won=over;b.state='over';b.events.push(['over',over]);return}
  if(!again)b.turn=1-side
  b.state='aim';b.plan=null;b.think=b.level.think;b.striker.out=true;b.events.push(['turn',b.turn,again]);if(!b.turn)put(b,b.x??0)
}
export function step(b,dt){
  if(b.state==='slide'){
    const list=[b.striker,...b.men],n=Math.ceil(dt*300);let moving=false
    for(let i=0;i<n;i++)moving=slide(list,dt/n,b.events)||moving
    for(const e of b.events)if(e[0]==='pocket'&&e[1].kind!=='striker'&&!b.down.includes(e[1]))b.down.push(e[1])
    if(!moving&&(b.rest+=dt)>.35)settle(b)
    return
  }
  if(b.state!=='aim'||!b.turn)return
  // The other one looks at a few shots, one for each picture, and takes the best.
  b.plan??={list:shots(b,1).slice(0,b.level.tries),best:null}
  const next=b.plan.list.shift()
  if(next){const s=worth(b,next);if(!b.plan.best||s>b.plan.best.s)b.plan.best={...next,s}}
  b.think-=dt
  const {best}=b.plan
  if(best)put(b,b.striker.out?best.x:b.striker.x+clamp(best.x-b.striker.x,-60*dt,60*dt))
  if(b.think<0&&!next&&best){const e=()=>(b.roll()+b.roll()-1)*b.level.shake*2;put(b,best.x);shoot(b,best.angle+e(),clamp(best.power*(1+e()*3),.1,1))}
}
// Every man of one's own with every pocket behind it, from a few places on the line.
export function shots(b,side){
  const list=[],y=lineY(side),way=side?-1:1,want=b.men.filter(m=>!m.in&&(m.kind===own[side]||m.kind==='red'&&left(b,side)<9))
  for(const m of want)for(const [cx,cy] of corners){
    const d=hyp(cx-m.x,cy-m.y),ux=(cx-m.x)/d,uy=(cy-m.y)/d,gx=m.x-ux*(MAN+STRIKER),gy=m.y-uy*(MAN+STRIKER)
    for(const x of [-16,-8,0,8,16]){
      if(!legal(b,x,side))continue
      const e=hyp(gx-x,gy-y),vx=(gx-x)/e,vy=(gy-y)/e,cut=vx*ux+vy*uy
      if(cut<.35||vy*(side?1:-1)<.12)continue
      const blocked=b.men.some(q=>{if(q===m||q.in)return false
        const t=(q.x-x)*vx+(q.y-y)*vy,o=(q.x-m.x)*ux+(q.y-m.y)*uy
        return t>0&&t<e&&Math.abs((q.x-x)*vy-(q.y-y)*vx)<MAN+STRIKER-.1||o>0&&o<d&&Math.abs((q.x-m.x)*uy-(q.y-m.y)*ux)<MAN*2-.2})
      const need=Math.sqrt(2*SLIDE*d*1.5)/(cut*1.42),v=Math.sqrt(need*need+2*SLIDE*e)
      list.push({x,angle:Math.atan2(vx*way,Math.abs(vy)),power:clamp((v-60)/250,.12,1),g:cut*2-d*.02-(blocked?3:0)+(m.kind==='red'?.3:0)})
    }
  }
  list.sort((a,b)=>b.g-a.g)
  // Nothing in sight: break into the thick of it.
  list.push({x:legal(b,0,side)?0:8,angle:0,power:.85,g:-5})
  return list
}
function worth(b,shot){
  const side=1,list=[{kind:'striker',x:shot.x,y:lineY(side),r:STRIKER,vx:-Math.sin(shot.angle)*speed(shot.power),vy:Math.cos(shot.angle)*speed(shot.power),in:false},...b.men.map(m=>({...m}))]
  const before=list.map(p=>p.in)
  for(let i=0;i<900;i++)if(!slide(list,1/150))break
  let s=shot.g*.05
  list.forEach((p,i)=>{if(p.in&&!before[i])s+=p.kind==='striker'?-4:p.kind==='black'?3:p.kind==='red'?2:-2})
  return s
}
export const result=b=>({us:points(b,0),them:points(b,1),won:b.won===0,shots:b.shots})
export const better=(old,now)=>!old||now.won&&!old.won||now.won===old.won&&now.us-now.them>old.us-old.them
