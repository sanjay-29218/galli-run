// A scene before a chapter, and a question inside one: two dark bars, a name, a line, a quiet camera.
// Space, Enter or a tap goes on, X leaves the scene, 1 and 2 answer. Nothing here is a dialog: the
// street goes on living behind it, and the menu and the map open as always.
const css=`
#sagaScene{position:absolute;inset:0;z-index:15;pointer-events:none;color:var(--chuna);font:600 19px/1.45 DM,sans-serif}
#sagaScene[hidden],.atlas #sagaScene{display:none}
#sagaScene::before,#sagaScene::after{content:'';position:absolute;left:0;right:0;height:11%;background:#0d0a08;animation:sagaBar .5s ease-out}
#sagaScene::before{top:0}#sagaScene::after{bottom:0;height:max(27%,196px);background:linear-gradient(#0d0a0800,#0d0a08e8 34%)}
@keyframes sagaBar{from{opacity:0}}
#sagaScene>div{position:absolute;z-index:1;left:50%;bottom:max(30px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(760px,calc(100% - 36px));text-align:center;pointer-events:auto}
#sagaScene b{display:block;font:400 25px/1.25 var(--sign);color:var(--haldi)}
#sagaScene b small{margin-left:10px;font:italic 500 14px/1 DM,sans-serif;color:var(--chuna);opacity:.72}
#sagaScene p{margin:3px 0 13px;min-height:2.9em;text-wrap:balance;text-shadow:0 1px 5px #000}
#sagaScene button{pointer-events:auto;min-height:44px;margin:0 5px 6px;padding:7px 18px;border-radius:4px;font:700 15px/1.2 DM,sans-serif;color:var(--chuna);background:#2a201aee;border:1px solid #c49a4a99}
#sagaScene button.onward{background:var(--sindoor);border-color:var(--haldi)}
#sagaScene button:focus-visible{outline:3px solid #fff;outline-offset:2px}
#sagaScene button span{display:block;font-weight:500;font-size:13px;opacity:.82}
#sagaScene kbd{margin-right:8px;font:inherit;opacity:.7}.touch #sagaScene kbd{display:none}
#stage.sagaTalk :is(#taskHUD,#mission,#actions,#jobOffer,#speech,#toast,#hint,#airCue,#excursions,#hillsport,#jumpBtn,#bankBtn,#ride,#fightButtons,#handBtns,#gestureBtn,#minigroup,#where){visibility:hidden}
@media(max-width:640px){#sagaScene{font-size:17px}#sagaScene p{margin-bottom:9px}}
@media(max-height:430px){#sagaScene{font-size:16px}#sagaScene::before{height:5%}#sagaScene p{min-height:0}#sagaScene>div{bottom:8px}}
@media(prefers-reduced-motion:reduce){#sagaScene::before,#sagaScene::after{animation:none}}`
export function sceneView({world,index,session,release}){
  const stage=document.getElementById('stage'),box=document.createElement('div'),style=document.createElement('style')
  style.textContent=css;document.head.append(style)
  box.id='sagaScene';box.hidden=true;box.setAttribute('role','group');box.setAttribute('aria-label','Scene')
  box.innerHTML='<div><b></b><p aria-live="polite"></p><nav></nav></div>'
  stage.append(box)
  const name=box.querySelector('b'),text=box.querySelector('p'),nav=box.querySelector('nav')
  let lines=null,at=0,over=null,options=null,shot=null,since=0,seen=0
  const paused=()=>!!document.querySelector('dialog[open]')||stage.classList.contains('atlas')
  function button(label,run,cls='',key=''){
    const b=document.createElement('button')
    b.type='button';b.className=cls
    if(key){const k=document.createElement('kbd');k.textContent=key;b.append(k)}
    b.append(label);b.onclick=e=>{e.stopPropagation();run()}
    nav.append(b);return b
  }
  function open(){box.hidden=false;stage.classList.add('sagaTalk');release();since=0;seen=performance.now()}
  function head(who,how){
    name.textContent=who
    if(how){const s=document.createElement('small');s.textContent=how;name.append(s)}
  }
  function show(){
    const [who,line,how]=lines[at]
    head(who,how);text.textContent=line;nav.replaceChildren()
    button(at===lines.length-1?'Let’s go':'Next',next,'onward','Space')
    if(at<lines.length-1)button('Skip',close,'','X')
  }
  // The key that began the job must not also turn the first page.
  function next(){if(performance.now()-seen<260)return;seen=performance.now();if(++at>=lines.length)close();else show()}
  function close(){
    const then=over
    lines=options=over=null;box.hidden=true;stage.classList.remove('sagaTalk')
    if(shot){world.fly(null);shot=null}
    release();then?.()
  }
  function play(list,then){lines=list;at=0;over=then;open();show()}
  function ask(q,then){
    open();options=q.options;head(q.who);text.textContent=q.text;nav.replaceChildren()
    options.forEach(([value,label,why],i)=>{
      const b=button(label,()=>pick(i),i?'':'onward',String(i+1)),s=document.createElement('span')
      s.textContent=why;b.append(s)
    })
    over=null
    function pick(i){if(performance.now()-seen<260||!options)return;const v=options[i][0];close();then(v)}
    ask.pick=pick
  }
  const keep=e=>{e.preventDefault();e.stopImmediatePropagation()}
  addEventListener('keydown',e=>{
    if(!lines&&!options||paused()||e.ctrlKey||e.metaKey||e.altKey)return
    if(['Escape','KeyM','KeyN','KeyP','Tab'].includes(e.code))return
    // A focused button answers for itself.
    if((e.code==='Enter'||e.code==='Space')&&options&&nav.contains(e.target)){e.stopImmediatePropagation();return}
    keep(e)
    if(e.repeat)return
    if(options){const i=['Digit1','Digit2'].indexOf(e.code.replace('Numpad','Digit'));if(i>=0)ask.pick(i)}
    else if(e.code==='KeyX')close()
    else if(['Space','Enter','KeyE','KeyF'].includes(e.code))next()
  },true)
  // With the mouse caught by the view, a click has no button under it: it turns the page.
  for(const type of ['pointerdown','mousedown'])addEventListener(type,e=>{
    if(!lines&&!options||paused()||nav.contains(e.target))return
    if(!stage.contains(e.target))return
    keep(e)
    if(type==='pointerdown'&&lines)next()
  },true)
  // An eye a few steps away, with nothing in between, that comes slowly nearer.
  function frame(){
    const kit=world?.courier,ride=session.state().ride
    if(!kit?.rack||ride?.type==='car'||session.state().excursion)return null
    const v=kit.rack.getWorldPosition(new world.gear.Vector()),[x,z]=session.state().pos,h=session.state().heading
    if(!Number.isFinite(v.y)||Math.hypot(v.x-x,v.z-z)>3)return null
    let best=null,most=-1
    for(let i=0;i<16;i++){
      // First from in front and a little to the side, where the faces are.
      const a=h+(i%2?-1:1)*(.55+Math.floor(i/2)*.36),u=Math.sin(a),w=-Math.cos(a)
      let r=0
      while(r<5.6&&!index.inside(x+u*(r+.4),z+w*(r+.4),.35))r+=.4
      if(r>most+.7){most=r;best=[u,w,r]}
    }
    return most<2.2?null:{x,z,y:v.y,u:best[0],w:best[1],r:Math.min(best[2],5.2)}
  }
  function update(dt){
    if(!lines||paused())return
    since+=dt
    if(!shot&&since>.12){shot=frame()??false}
    if(!shot)return
    const {x,z,y,u,w,r}=shot,k=r-Math.min(.9,since*.06),a=Math.min(.22,since*.012)
    const p=u*Math.cos(a)-w*Math.sin(a),q=u*Math.sin(a)+w*Math.cos(a)
    world.fly([x+p*k,y+2.3,z+q*k],[x-p*.4,y+1.42,z-q*.4])
  }
  return {play,ask,update,stop(){if(lines||options){over=null;close()}},get on(){return !!(lines||options)}}
}
