// The story in the pause menu: chapters to go on with or tell again, the people met so far, the
// room in Dallu, and Sabin's number.
import {people} from './chapters.js'
const css=`
#storyOpen{display:block;width:100%;min-height:50px;margin:0 0 10px;padding:9px 16px;box-sizing:border-box;border:2px solid var(--haldi);border-radius:4px;background:var(--sindoor);color:#fff;font:400 20px/1.2 var(--sign);text-align:left}
#storyOpen small{display:block;color:inherit;letter-spacing:normal;padding:0;font:600 13px/1.3 DM,sans-serif;opacity:.9}
#storyBook{width:min(720px,calc(100vw - 20px));max-height:calc(100dvh - 24px);box-sizing:border-box;padding:0 22px 22px;border:2px solid var(--brass);border-radius:4px;background:#17110e;color:var(--chuna);font:500 15px/1.45 DM,sans-serif}
#storyBook::backdrop{background:#0009}
#storyBook header{position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 0 10px;background:#17110e;z-index:1}
#storyBook h2{margin:0;font:400 28px/1.15 var(--sign);color:var(--haldi)}#storyBook h2 span{color:var(--soft);font-size:.7em;margin-left:8px}
#storyBook h3{margin:24px 0 8px;font:400 20px/1.2 var(--sign);color:var(--haldi)}
#storyBook button{min-height:44px;padding:8px 15px;border:2px solid var(--brass);border-radius:4px;background:var(--plate-2);color:var(--chuna);font:600 15px/1.2 DM,sans-serif}
#storyBook button:is(:hover,:focus-visible){border-color:var(--haldi)}#storyBook .main{background:var(--sindoor);border-color:var(--haldi);color:#fff}
#storyBook ol{list-style:none;margin:0;padding:0}
#storyBook li{display:grid;grid-template-columns:34px 1fr auto;gap:4px 12px;align-items:center;padding:11px 0;border-top:1px solid #ffffff1c}
#storyBook li>i{font:800 24px/1 var(--cond);font-style:normal;color:var(--soft)}#storyBook li.now>i,#storyBook li.done>i{color:var(--haldi)}
#storyBook li b{font-size:17px}#storyBook li p{margin:1px 0 0;color:var(--soft)}#storyBook li.shut{opacity:.5}
#storyBook .who{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px 20px}#storyBook .who p{margin:0;color:var(--soft)}#storyBook .who b{display:block;color:var(--chuna)}
#storyBook .do{display:flex;flex-wrap:wrap;gap:10px}#storyBook footer{min-height:22px;margin-top:12px;color:var(--haldi);font-weight:600}
@media(max-width:480px){#storyBook{padding:0 14px 16px}#storyBook li{grid-template-columns:26px 1fr}#storyBook li button{grid-column:2;justify-self:start}}`
export function storyBook({story,saved,chapters,home,begin,again,session,world,notify,leave,release,give,pause}){
  const guide=document.getElementById('guide'),open=document.createElement('button'),dialog=document.createElement('dialog'),style=document.createElement('style')
  open.id='storyOpen';dialog.id='storyBook';dialog.setAttribute('aria-label','Story');style.textContent=css
  document.head.append(style);document.body.append(dialog);document.getElementById('pauseTools').before(open)
  const label=()=>{
    const c=story.active??story.upcoming(),n=chapters.indexOf(c)+1
    open.innerHTML=c?`Story · ${c.title}<small>${story.active?'Under way':story.run?.id===c.id?'Go on':'Chapter '+n+' of '+chapters.length} · ${c.place}</small>`:`Story<small>All ${chapters.length} chapters told</small>`
  }
  label();new MutationObserver(()=>{if(guide.open)label()}).observe(guide,{attributes:true,attributeFilter:['open']})
  const shut=()=>{dialog.close();guide.close();release()}
  const met=()=>{
    const seen=new Set()
    for(const c of chapters)if(story.isDone(c.id)||story.active===c)for(const b of c.beats)for(const who of b.cast??[])if(people[who].role)seen.add(who)
    return [...seen]
  }
  function show(){
    const c=story.active??story.upcoming(),friends=saved.friends??[]
    dialog.innerHTML=`<header><h2>Everybody’s lamps<span lang="ne">सबैको दीपावली</span></h2><button>Back</button></header>
      <ol>${chapters.map((k,i)=>{
        const done=story.isDone(k.id),now=k===c,shutUp=!story.open(k)
        return `<li class="${done?'done':now?'now':shutUp?'shut':''}"><i>${i+1}</i><div><b>${shutUp?'…':k.title}</b><p>${shutUp?'Later':done||now?`${k.place} · ${k.blurb}`:k.place}</p></div>${
          story.active?(k===story.active?'<button data-stop>Pause it</button>':''):now?`<button class="main" data-go="${k.id}">${story.run?.id===k.id?'Go on':'Travel & start'}</button>`:done?`<button data-go="${k.id}">Tell it again</button>`:''}</li>`}).join('')}</ol>
      ${friends.includes('Sabin')||saved.room?`<h3>Yours</h3><div class="do">${friends.includes('Sabin')&&story.isDone('exam')?'<button data-ring>Ring Sabin · he brings the scooter</button>':''}${saved.room?'<button data-home>Go home to Dallu and rest</button>':''}</div>`:''}
      ${met().length?`<h3>People</h3><div class="who">${met().map(w=>`<p><b>${people[w].name}</b>${people[w].role}</p>`).join('')}</div>`:''}
      ${story.isDone('bag')?'<h3>From the beginning</h3><button data-again>Tell the whole story anew</button>':''}<footer role="status"></footer>`
    const foot=dialog.querySelector('footer')
    dialog.querySelector('header button').onclick=()=>dialog.close()
    for(const b of dialog.querySelectorAll('[data-go]'))b.onclick=()=>{
      if(!session.leavable()||session.state().airborne){foot.textContent='Stop or land first.';return}
      shut();if(!begin(b.dataset.go,true))notify('Finish or drop your job first.')
    }
    const on=(key,fn)=>{const b=dialog.querySelector('[data-'+key+']');if(b)b.onclick=()=>fn(b)}
    const free=()=>{const s=session.state();if(!story.active&&!s.ride&&!s.airborne&&!s.water&&!s.interior&&!s.onRoof)return true;foot.textContent='Stand on foot, with nothing else to do.';return false}
    on('stop',()=>{shut();pause()})
    on('ring',()=>{if(!free())return;shut();give('chari',null,null,true);notify('Sabin · Ppalli, ppalli! Here is your scooter.',3600)})
    on('home',()=>{
      if(!free())return
      shut();leave();session.visit(home.room,2.6);world?.recenter(2.6)
      const mode=world?.clock().mode
      if(world&&mode!=='now')world.setTime(6.8,mode,true)
      notify('A night in your own room. Swayambhu is still there.',4200)
    })
    on('again',b=>{if(b.dataset.sure){again();show()}else{b.dataset.sure=1;b.textContent='Really? Chapters and choices are forgotten. What you own stays.'}})
  }
  open.onclick=()=>{show();dialog.showModal();dialog.scrollTop=0;dialog.querySelector('.now')?.scrollIntoView({block:'center'})}
  return {show}
}
