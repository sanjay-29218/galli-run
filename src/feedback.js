// A separate pack, opened by tellUs() in main.js. The receiver lives in server/feedback/.
const PICTURE=2e6
const css=`
#feedback{position:fixed;inset:var(--y,50%) auto auto var(--x,50%);transform:translate(-50%,-50%);margin:0;width:min(480px,calc(var(--vw,100vw) - 24px));max-height:calc(var(--vh,100dvh) - 24px);padding:12px clamp(12px,4vw,20px) 15px;border-radius:8px;box-shadow:0 16px 64px #0009;scroll-padding:10px}
#feedback::backdrop{background:#120c097d}
#feedback h2{font:400 26px/1.25 var(--sign);text-shadow:none;color:var(--lac);margin:6px 44px 10px 0;border:none;padding:0}
#feedback button{min-width:44px;min-height:44px;padding:4px 10px;font-size:15px;border-radius:5px}
#feedbackBack{position:absolute;right:6px;top:10px}
#feedback fieldset{display:flex;flex-wrap:wrap;gap:5px;border:0;margin:0 0 8px;padding:0;min-inline-size:0}
#feedback fieldset label{flex:auto;position:relative;display:grid;place-items:center;min-height:34px;min-width:44px;border:1px solid #17110e55;border-radius:22px;font-size:14px;font-weight:700;cursor:pointer}
#feedback fieldset label:has(:checked){background:var(--lac);color:var(--chuna)}
#feedback fieldset input{position:absolute;inset:0;width:100%;opacity:0;margin:0;cursor:pointer}
#feedback fieldset label:has(:focus-visible),#feedback :is(button,textarea,#feedbackWho):focus-visible{outline:3px solid var(--enamel);outline-offset:2px;box-shadow:none}
#feedback :is(textarea,#feedbackWho){display:block;width:100%;padding:10px;font:500 16px/1.4 DM,Yatra,sans-serif;color:var(--lac);background:#fffbf0;border:1px solid #806d50;border-radius:5px;user-select:text;-webkit-user-select:text;touch-action:auto}
#feedback textarea{height:clamp(54px,calc(var(--vh,100dvh) * .21),100px);resize:vertical}
#feedback .actions{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:10px 0 6px}
#feedbackMedia{position:relative;display:flex;align-items:center}
#feedbackMedia img{width:80px;height:50px;object-fit:contain;background:var(--lac);border-radius:5px}
#feedback #feedbackRemove{position:absolute;right:-6px;top:-2px;padding:0;align-items:start;justify-content:end}
#feedbackRemove svg{background:var(--lac);color:white;border:2px solid var(--chuna);border-radius:50%;width:26px;height:26px;padding:3px}
#feedback #feedbackMore{color:var(--enamel);text-decoration:underline;text-underline-offset:3px}
#feedback #feedbackSend{margin-left:auto;background:var(--sindoor-deep);color:white;padding-inline:22px;font-size:17px}
#feedbackSend[aria-disabled=true]{opacity:.7}
#feedback p,#feedbackLeft{font-size:13px;line-height:1.4;margin:0}
#feedback #feedbackSaid{font-weight:700;color:var(--sindoor-deep);font-size:15px;margin-top:6px}
#feedbackSaid:empty,#feedbackLeft:empty{display:none}
#feedbackExtra{border-top:1px solid var(--brass);margin-top:10px;padding-top:10px;font-size:14px}
#feedbackExtra input{margin:4px 0}
#feedbackExtra button{color:var(--enamel);text-decoration:underline}
#feedbackNotice{position:fixed;inset:auto 0 max(12vh,24px);margin:auto;padding:10px 16px;max-width:90vw;border:0;border-radius:6px;background:var(--lac);color:white;pointer-events:none;font:700 16px DM,sans-serif}
@media(pointer:coarse){#feedback fieldset label{min-height:44px}#feedbackKeys{display:none}}
@media(max-height:420px) and (min-width:512px){
 #feedback{padding-block:12px 8px}
 #feedback h2{font-size:22px;margin:6px 0 8px}
 #feedback fieldset{position:absolute;right:58px;top:9px;gap:3px}
 #feedback fieldset label{padding-inline:10px}
 #feedback textarea{margin-top:14px}
 #feedback .actions{margin:11px 0 3px}
}`
const markup=`
<button id="feedbackBack" type="button" aria-label="Close and keep draft"><svg aria-hidden="true"><use href="#close"/></svg></button>
<h2 id="feedbackTitle">Send feedback</h2>
<form novalidate>
 <fieldset aria-label="Feedback type">
  <label><input type="radio" name="kind" value="problem" checked>Problem</label>
  <label><input type="radio" name="kind" value="idea">Idea</label>
  <label><input type="radio" name="kind" value="praise">Praise</label>
 </fieldset>
 <textarea id="feedbackText" autofocus maxlength="1000" dir="auto" required enterkeyhint="send" aria-label="Your message" placeholder="What would you like us to know?" aria-describedby="feedbackKeys feedbackPrivacy feedbackSaid"></textarea>
 <span id="feedbackLeft"></span>
 <div class="actions">
  <div id="feedbackMedia" role="group" aria-label="Screenshot" aria-live="polite"></div>
  <button type="button" id="feedbackMore" aria-controls="feedbackExtra" aria-expanded="false">More</button>
  <button id="feedbackSend">Send</button>
 </div>
 <p id="feedbackPrivacy"></p>
 <p id="feedbackKeys">Enter to send · Shift + Enter for a new line · Esc to keep a draft</p>
 <p id="feedbackSaid" role="status"></p>
 <section id="feedbackExtra" hidden>
  <label for="feedbackWho">Name or contact for a reply (optional)</label>
  <input id="feedbackWho" maxlength="80" dir="auto" autocomplete="off" spellcheck="false">
  <input id="feedbackFile" type="file" accept="image/*" hidden>
  <button type="button" id="feedbackOwn">Your own screenshot</button>
  <button type="button" id="feedbackRestore">Picture of the game</button>
  <p id="feedbackHonest"></p>
 </section>
</form>`

const blobOf=(canvas,type,quality)=>new Promise(done=>canvas.toBlob(done,type,quality))
// Safari cannot write WebP and hands back a PNG instead.
async function pictureOf(canvas){
  for(const [type,quality] of [['image/webp',.86],['image/jpeg',.86],['image/jpeg',.6],['image/jpeg',.3]]){
    const blob=await blobOf(canvas,type,quality)
    if(blob?.type===type&&blob.size<=PICTURE)return blob
  }
  return null
}
export function feedback(game){
  const {server}=game,$=id=>document.getElementById(id)
  const style=document.createElement('style'),dialog=document.createElement('dialog')
  style.textContent=css;document.head.append(style)
  dialog.id='feedback';dialog.setAttribute('aria-labelledby','feedbackTitle');dialog.innerHTML=markup
  document.body.append(dialog)

  const form=dialog.querySelector('form'),text=$('feedbackText'),who=$('feedbackWho'),said=$('feedbackSaid'),send=$('feedbackSend'),file=$('feedbackFile')
  const more=$('feedbackMore'),extra=$('feedbackExtra'),media=$('feedbackMedia'),restore=$('feedbackRestore')
  const remove=document.createElement('button')
  remove.type='button';remove.id='feedbackRemove';remove.ariaLabel='Remove picture'
  remove.innerHTML='<svg aria-hidden="true"><use href="#close"/></svg>'
  let picture,chosen,url,reading,capture,turn=0,shows=0,facts,sending=false,failed=false,ticket,fresh,composing=false
  const say=words=>{said.textContent=words;if(words&&dialog.open)said.scrollIntoView({block:'nearest'})}
  function choose(next){
    chosen=next;ticket=null
    if(url)URL.revokeObjectURL(url)
    url=chosen&&URL.createObjectURL(chosen)
    media.hidden=!chosen
    media.replaceChildren()
    if(chosen)media.append(Object.assign(new Image,{src:url,alt:'Attached screenshot'}),remove)
    restore.hidden=!picture||picture===chosen
  }
  function pick(next){
    turn++;reading=null;choose(next);say('');text.focus()
  }
  remove.onclick=()=>pick(null)
  restore.onclick=()=>pick(picture)
  $('feedbackOwn').onclick=()=>file.click()
  more.onclick=()=>{
    extra.hidden=!extra.hidden
    more.setAttribute('aria-expanded',String(!extra.hidden))
    more.textContent=extra.hidden?'More':'Less'
    if(!extra.hidden)who.focus()
  }
  // A screenshot of the player's own is drawn anew: small enough to send, and without what a
  // phone writes into its photographs, such as the place.
  function own(given){
    if(!given||sending)return
    const mine=++turn
    say('Reading your file…')
    reading=read(given).then(({blob,problem})=>{
      if(mine!==turn)return
      reading=null;say(problem??'')
      if(blob)choose(blob)
    })
  }
  async function read(given){
    if(given.type&&!given.type.startsWith('image/'))return {problem:'Only pictures can be attached. Choose a screenshot.'}
    if(given.size>40e6)return {problem:'That picture is too big. Up to 40 MB can be read.'}
    let image
    try{
      image=await createImageBitmap(given)
      const k=Math.min(1,1600/Math.max(image.width,image.height)),c=document.createElement('canvas')
      c.width=Math.max(1,Math.round(image.width*k));c.height=Math.max(1,Math.round(image.height*k))
      c.getContext('2d',{alpha:false}).drawImage(image,0,0,c.width,c.height)
      const blob=await pictureOf(c)
      if(blob)return {blob}
    }catch{}finally{image?.close()}
    return {problem:'That file could not be read as a picture. Try a PNG or JPEG.'}
  }
  file.onchange=()=>{own(file.files[0]);file.value=''}
  dialog.addEventListener('paste',e=>{const f=e.clipboardData?.files[0];if(f){e.preventDefault();own(f)}})
  dialog.addEventListener('dragover',e=>e.preventDefault())
  dialog.addEventListener('drop',e=>{e.preventDefault();own(e.dataTransfer?.files[0])})
  function count(){const left=1000-text.value.length;$('feedbackLeft').textContent=left<=200?left+' left':''}
  // Keep the editor in the visible part of the page when a touch keyboard opens.
  const viewport=window.visualViewport
  function fit(){
    if(!dialog.open||!viewport)return
    const {width,height,offsetLeft,offsetTop}=viewport
    for(const [key,n] of Object.entries({vw:width,vh:height,x:offsetLeft+width/2,y:offsetTop+height/2}))
      dialog.style.setProperty('--'+key,n+'px')
    if(dialog.contains(document.activeElement))document.activeElement.scrollIntoView({block:'nearest'})
  }
  viewport?.addEventListener('resize',fit)
  viewport?.addEventListener('scroll',fit)
  function show(still,place){
    if(dialog.open)return
    // A failed or pending report keeps the exact picture, place and ticket for retry.
    if(!sending&&!failed){
      facts=place
      $('feedbackPrivacy').textContent='Sends type, text, '+(facts.x==null?'screen':'place')+', graphics, browser and any picture or contact.'
      $('feedbackHonest').textContent=`The developer reads your message and its category, any name or contact you give, the attached picture if shown, ${facts.x==null?'the fact you are on the title screen':'your place and coordinates in the game'}, graphics level and browser information. To limit spam the server keeps a scrambled version of your internet address for one day.`
      say('');count();reading=null;picture=null;choose(null)
      const show=++shows,mine=++turn
      // A file the player chooses while the capture encodes takes precedence.
      capture=still&&pictureOf(still).catch(()=>null).then(shot=>{
        if(show!==shows)return
        picture=shot
        if(mine===turn)choose(shot)
        else restore.hidden=!picture||picture===chosen
      })
    }
    fresh=composing=false
    dialog.showModal()
    dialog.scrollTop=0
    if(!sending)text.focus()
    fit()
  }
  // A top-layer notice stays visible over Pause, the lobby and other modal scenes.
  const notice=document.createElement('div')
  notice.popover='manual';notice.id='feedbackNotice';notice.setAttribute('role','status')
  let timer
  function report(words){
    clearTimeout(timer)
    const parent=document.activeElement.closest('dialog[open]')??document.body
    parent.append(notice);notice.showPopover();notice.textContent=words
    timer=setTimeout(()=>notice.remove(),3000)
  }
  const refused={you:'Limit reached (five per hour, twenty per day).',all:'The inbox is full for today. Please try tomorrow.'}
  function busy(on){
    sending=on;send.setAttribute('aria-disabled',String(on))
    send.textContent=on?'Sending…':failed?'Try again':'Send'
    text.readOnly=who.readOnly=on
    for(const el of [...form.querySelectorAll('input[type=radio],#feedbackExtra button'),remove])el.disabled=on
  }
  async function submit(e){
    e.preventDefault()
    if(sending||composing)return
    if(!text.value.trim()){text.focus();say('Please write a few words first.');return}
    busy(true)
    // Even a very fast Enter includes the picture. A later choice wins over a slow capture.
    if(reading){
      await reading
      if(said.textContent){busy(false);return}
    }
    await capture
    say('')
    const enc=new TextEncoder().encode(JSON.stringify({kind:form.elements.kind.value,text:text.value,who:who.value,...facts}))
    const size=new DataView(new ArrayBuffer(4));size.setUint32(0,enc.length,true)
    ticket??=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
    let problem=''
    try{
      // No type and no headers: the browser then needs no second request to ask first.
      const answer=await fetch(server+'/send?ticket='+ticket,{method:'POST',body:new Blob([size,enc,...chosen?[chosen]:[]]),
        credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout?.(120000)})
      if(!answer.ok)problem=answer.status===429?refused[await answer.text()]??refused.you:
        [413,415,507].includes(answer.status)?'The picture was not accepted. Remove it and try again.':'Could not send. Please try again.'
    }catch{problem='No connection to the inbox. Please try again.'}
    failed=!!problem;busy(false)
    if(problem){
      say(problem+(chosen?' Your text and picture are kept here.':' Your text is kept here.'))
      if(!dialog.open)report(said.textContent)
      return
    }
    form.reset();turn++;shows++;picture=null;choose(null);count()
    if(!extra.hidden)more.click()
    dialog.close()
    report('Sent, thank you')
  }
  form.onsubmit=submit
  form.addEventListener('input',e=>{if(e.target!==file)ticket=null;count()})
  $('feedbackBack').onclick=()=>dialog.close()
  dialog.addEventListener('close',()=>game.resume())
  dialog.addEventListener('compositionstart',()=>composing=true)
  dialog.addEventListener('compositionend',()=>composing=false)
  // Called before other window capture handlers, including story and free flight.
  function key(e){
    e.stopImmediatePropagation()
    if(e.isComposing||composing||e.keyCode===229)return
    if(!e.repeat)fresh=true
    else if(!fresh||e.key==='Enter'){e.preventDefault();return}
    if(e.target===text&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();form.requestSubmit()}
  }
  return {show,key,get open(){return dialog.open}}
}
