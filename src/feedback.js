// "Send feedback": a message and an optional screenshot.
// A pack of its own (scripts/build.mjs), opened by tellUs() in main.js. The other side is
// server/feedback/.
const PICTURE=2e6
const css=`
#feedback h2{font:400 clamp(25px,6.2vw,38px)/1.25 var(--sign);text-shadow:none;outline:none}
#feedback button{min-height:44px;padding:6px 14px;border-radius:4px;background:var(--lac);color:var(--chuna);font-size:15px}
#feedback #feedbackBack{float:right;position:sticky;top:0;z-index:1;width:44px;padding:0;margin:-13px -9px 0 0}
#feedback fieldset{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;border:0;margin:0 0 14px;padding:0}
#feedback legend{font-weight:700;margin-bottom:6px;padding:0}
#feedback fieldset label{position:relative;display:grid;place-items:center;min-height:48px;margin:0;border:1.5px solid var(--lac);border-radius:4px;background:#fff6;font:400 18px/1.2 var(--sign);cursor:pointer}
#feedback fieldset label:has(:checked){background:var(--haldi);box-shadow:0 0 0 2px var(--sindoor)}
#feedback fieldset input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer}
#feedback fieldset label:has(:focus-visible){outline:3px solid var(--enamel);outline-offset:3px}
#feedback .row{display:flex;justify-content:space-between;gap:10px;font-weight:700}
#feedback :is(textarea,#feedbackWho){display:block;box-sizing:border-box;width:100%;margin:6px 0 14px;padding:10px;font:500 16px/1.45 DM,sans-serif;color:var(--lac);background:var(--chuna);border:1px solid var(--brass);border-radius:4px;user-select:text;-webkit-user-select:text;touch-action:auto}
#feedback textarea{min-height:110px;resize:vertical}
#feedbackMedia{margin:0 0 14px;padding:10px;background:#17110e;color:var(--chuna);border-radius:4px;font-size:14px}
#feedbackMedia img{display:block;width:100%;max-height:min(230px,32vh);object-fit:contain;background:#000}
#feedbackMedia .acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
#feedbackMedia .acts:empty{display:none}
#feedbackMedia button{background:#3a2a21;flex:1 1 150px}
#feedbackMedia p{margin:0}
#feedback #feedbackSend{width:100%;min-height:52px;background:var(--sindoor);font:400 22px var(--sign)}
#feedback #feedbackSend[aria-disabled=true]{opacity:.6}
#feedbackSaid{font-weight:700;color:var(--sindoor-deep)}
#feedbackSaid:empty{display:none}
#feedback .honest{font-size:13px;line-height:1.5}`
const markup=`
<button id="feedbackBack" type="button" aria-label="Close"><svg aria-hidden="true"><use href="#close"/></svg></button>
<small>GALLI RUN &nbsp;·&nbsp; <span lang="ne">तपाईंको कुरा</span></small>
<h2 id="feedbackTitle" tabindex="-1">Send feedback</h2>
<form novalidate>
 <fieldset><legend>What is it?</legend>
  <label><input type="radio" name="kind" value="problem" checked>Problem</label>
  <label><input type="radio" name="kind" value="idea">Idea</label>
  <label><input type="radio" name="kind" value="praise">Praise</label>
 </fieldset>
 <div class="row"><label for="feedbackText">Your message</label><span id="feedbackLeft"></span></div>
 <textarea id="feedbackText" maxlength="1000" dir="auto" required aria-describedby="feedbackSaid"></textarea>
 <section id="feedbackMedia" aria-label="Optional screenshot"></section>
 <input id="feedbackFile" type="file" accept="image/*" hidden>
 <label for="feedbackWho">Name or contact, if you want an answer</label>
 <input id="feedbackWho" maxlength="80" dir="auto" autocomplete="off" spellcheck="false">
 <p class="honest" id="feedbackHonest"></p>
 <p id="feedbackSaid" role="status"></p>
 <button id="feedbackSend">Send</button>
</form>
<section id="feedbackThanks" hidden><p>It has arrived. The developer reads every message.</p><button type="button">Back</button></section>`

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
  const {server,notify}=game,$=id=>document.getElementById(id)
  const style=document.createElement('style'),dialog=document.createElement('dialog')
  style.textContent=css;document.head.append(style)
  dialog.id='feedback';dialog.setAttribute('aria-labelledby','feedbackTitle');dialog.innerHTML=markup
  document.body.append(dialog)
  const form=dialog.querySelector('form'),title=$('feedbackTitle'),text=$('feedbackText'),who=$('feedbackWho'),said=$('feedbackSaid'),send=$('feedbackSend'),thanks=$('feedbackThanks'),file=$('feedbackFile')
  let picture=null,chosen=null,taking=false,reading=null,turn=0,shows=0,facts={},sending=false,failed=false,ticket=null,fresh=false,url=null
  const say=words=>{said.textContent=words}
  const button=(words,act,id)=>{const b=document.createElement('button');b.type='button';b.textContent=words;b.onclick=act;if(id)b.id=id;return b}
  // `turn` counts what the player picked: a picture that took longer to read than the next
  // choice comes too late. `shows` does the same for each opening of the dialog.
  function choose(next){
    chosen=next;ticket=null
    const box=$('feedbackMedia'),acts=document.createElement('div')
    acts.className='acts'
    if(url)URL.revokeObjectURL(url)
    url=chosen&&URL.createObjectURL(chosen)
    let view
    if(!chosen){view=document.createElement('p');view.textContent=taking?'Taking a picture of this moment…':'No picture yet. Choose a screenshot, or paste one here.'}
    else view=Object.assign(new Image,{src:url,alt:'The picture of the game to send'})
    if(chosen)acts.append(button('Remove picture',()=>{turn++;choose(null);acted()}))
    if(picture&&chosen!==picture)acts.append(button('Picture of the game',()=>{turn++;choose(picture);acted()}))
    acts.append(button('Your own screenshot',()=>file.click(),'feedbackOwn'))
    box.replaceChildren(view,acts)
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
  // The button that was pressed is gone, so the focus moves to the first of the new ones.
  const acted=()=>dialog.querySelector('#feedbackMedia button')?.focus()
  function count(){const left=1000-text.value.length;$('feedbackLeft').textContent=left<=200?left+' left':''}
  function open(atText){
    game.pause()
    fresh=false
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
    ;(atText?text:title).focus()
  }
  async function show(still){
    if(dialog.open)return
    // A message still on its way, or one that did not arrive, stays as it is.
    const waits=sending||failed
    if(!waits){
      facts=game.facts()
      form.hidden=false;thanks.hidden=true;title.textContent='Send feedback';say('')
      $('feedbackHonest').textContent=`Sent to the developer, who reads it: your text, your name or contact if you give one, any picture shown above, ${facts.x===undefined?'':'your place in the city, '}the graphics level and your browser's name. Nothing else about you. Against floods, the server keeps a scrambled form of your internet address for one day.`
      shows++;turn++;reading=null;picture=null;taking=!!still;choose(null);count()
    }
    open(!matchMedia('(pointer:coarse)').matches)
    if(!still||waits)return
    const show=shows,mine=turn,shot=await pictureOf(still)
    // Sent, or opened again, in the meantime.
    if(show!==shows||form.hidden)return
    picture=shot;taking=false
    // Whatever the player picked meanwhile stays; the game's picture is one press away.
    if(mine===turn&&!chosen)choose(picture)
    else if(!sending)choose(chosen)
  }
  const refused={you:'That is enough for the moment: five messages an hour, twenty a day. Your text is kept here.',
    all:'The inbox is full for today. Your text is kept here, please try again tomorrow.'}
  async function submit(e){
    e.preventDefault()
    if(sending)return
    if(!text.value.trim()){say('Please write a few words first.');text.focus();return}
    sending=true;send.setAttribute('aria-disabled','true');send.textContent='Sending…';if(!reading)say('')
    for(const el of form.querySelectorAll('input,textarea,#feedbackMedia button'))el.disabled=true
    // A file still being read belongs to this message.
    if(reading){
      await reading
      if(said.textContent){
        sending=false;send.removeAttribute('aria-disabled');send.textContent='Send'
        for(const el of form.querySelectorAll('input,textarea,#feedbackMedia button'))el.disabled=false
        return
      }
      for(const b of form.querySelectorAll('#feedbackMedia button'))b.disabled=true
    }
    const enc=new TextEncoder().encode(JSON.stringify({kind:form.elements.kind.value,text:text.value,who:who.value,...facts}))
    const size=new DataView(new ArrayBuffer(4));size.setUint32(0,enc.length,true)
    ticket??=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
    let problem=''
    try{
      // No type and no headers: the browser then needs no second request to ask first.
      const answer=await fetch(server+'/send?ticket='+ticket,{method:'POST',body:new Blob([size,enc,...chosen?[chosen]:[]]),
        credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout?.(120000)})
      if(!answer.ok)problem=answer.status===429?refused[await answer.text()]??refused.you:
        [413,415,507].includes(answer.status)?'The picture was not accepted. Remove it and try again.':'It could not be sent. Your text is kept here, please try again.'
    }catch{problem='No connection to the inbox. Your text is kept here, please try again.'}
    sending=false;failed=!!problem;send.removeAttribute('aria-disabled')
    for(const el of form.querySelectorAll('input,textarea,#feedbackMedia button'))el.disabled=false
    send.textContent=problem?'Try again':'Send'
    if(problem){
      say(problem)
      if(!dialog.open)notify('Your feedback was not sent. The text is kept: open Send feedback again.',5000)
      return
    }
    text.value='';turn++;shows++;picture=null;taking=false;choose(null);count()
    form.hidden=true;thanks.hidden=false;title.textContent='Thank you!'
    if(dialog.open)thanks.querySelector('button').focus()
    else notify('Your feedback has arrived. Thank you!',3500)
  }
  form.onsubmit=submit
  form.addEventListener('input',()=>{ticket=null;count()})
  $('feedbackBack').onclick=thanks.querySelector('button').onclick=()=>dialog.close()
  dialog.addEventListener('close',()=>game.resume())
  // Keys typed here are not for the game, and a key still held from playing writes nothing.
  for(const name of ['keydown','keyup','keypress'])dialog.addEventListener(name,e=>{
    e.stopPropagation()
    if(name==='keydown'){if(!e.repeat)fresh=true;else if(!fresh)e.preventDefault()}
  })
  return {show,get open(){return dialog.open}}
}
