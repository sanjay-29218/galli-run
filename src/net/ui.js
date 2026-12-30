import {here,page,roomCity,available,unavailable} from '../cities.js'
import {createNet} from './client.js'
import {PUBLIC_PAGE} from './config.js'
import {ALPHABET,validName,validRoom} from './wire.js'
import {players} from './players.js'

const $=id=>document.getElementById(id)
const phrases=[
  ['नमस्ते!','Hello!'],['कता छौ?','Where are you?'],['यता आऊ','Come here'],
  ['पर्ख है','Wait for me'],['आउँदै छु','On my way'],['मलाई पछ्याऊ','Follow me'],
  ['जाऔँ!','Let’s go!'],['दौडौँ?','Want to race?'],['उडौँ?','Shall we fly?'],
  ['वाह!','Wow!'],['धन्यवाद','Thank you'],['फेरि भेटौँला','See you!']
]
const messages={joining:'Connecting…',on:'In the room',retrying:'Connection lost. Reconnecting…',
  full:'This room is full. Up to 8 people can play together.',failed:'Couldn’t reach the room. Check your connection and try again.'}
export function newRoom(){
  return (globalThis.POKHARA?'pkr':'')+Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>ALPHABET[n%ALPHABET.length]).join('')
}
function invite(){
  const id=new URLSearchParams(location.hash.slice(1)).get('room')
  return validRoom(id)?id:null
}
// What a friend sent, however it was typed or pasted: the whole link, or the code in either case,
// with or without its dash.
export function roomFrom(words){
  const link=/[#&]room=([^&\s]+)/i.exec(words)?.[1]
  const id=(link??words).toLowerCase().replace(/[^a-z0-9]/g,'')
  return validRoom(id)?id:null
}
export const spoken=id=>(id.length===13?'PKR-':'')+(id.slice(-10,-5)+'-'+id.slice(-5)).toUpperCase()

export function friendsMenu({server,world,map,notify,weather,selectWeather,pause,resume}){
  const dialog=document.createElement('dialog')
  dialog.id='friends';dialog.setAttribute('aria-labelledby','friendsTitle')
  dialog.innerHTML=`
    <button id="friendsBack" aria-label="Close"><svg><use href="#close"/></svg></button>
    <small>GALLI RUN &nbsp;·&nbsp; <span lang="ne">साथीहरू</span></small>
    <h2 id="friendsTitle"></h2>
    <section id="lobby">
      <form id="joinRoom">
        <label for="friendName">Your name</label>
        <input id="friendName" dir="auto" autocomplete="off" spellcheck="false" placeholder="1–16 characters" required>
        <button id="connectRoom"></button>
      </form>
      <form id="joinCode">
        <h3 id="codeTitle"></h3>
        <label for="friendCode">Room code or link</label>
        <input id="friendCode" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="ABCDE-FGHJK">
        <button id="connectCode">Join with the code</button>
      </form>
      <p id="netStatus" role="status"></p>
      <section id="otherRoom" hidden>
        <p>That link leads to another room.</p>
        <button id="goRoom">Go to that room</button>
        <button id="stayRoom">Stay in this one</button>
      </section>
      <section id="roster" hidden>
        <p>Friends join with this code, or with the link.</p>
        <output id="roomCode" aria-label="Room code"></output>
        <button id="copyRoom">Copy link for a friend</button>
        <input id="roomLink" aria-label="Private room link" readonly hidden>
        <h3>Who’s here <span id="headcount"></span></h3>
        <ul id="friendsHere"></ul>
        <button id="enterRoom">Play</button>
      </section>
      <button id="leaveRoom" hidden>Leave room</button>
      <p>Only people with the code or link can join. People and traffic are your own. Jobs are separate too.</p>
    </section>
    <section id="quickChat" hidden>
      <button id="wave"><span lang="ne">हात हल्लाऊ</span> Wave</button>
      <div></div>
    </section>`
  document.body.append(dialog)
  const name=$('friendName'),status=$('netStatus'),chatBtn=$('chatBtn')
  // `after` is the code that waits for a good name; `other` a room one is invited to while in one.
  let client,view,room,after=null,other=null,typed=false,connected=false,offs=[],lastSky=-Infinity
  const online=()=>client?.status==='on'
  function open(chat){
    pause()
    $('lobby').hidden=chat;$('quickChat').hidden=!chat
    $('friendsTitle').textContent=chat?'Quick chat':'Play with friends'
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
    if(!chat&&!client)name.focus()
  }
  dialog.addEventListener('close',()=>{stay();resume()})
  $('friendsBack').onclick=()=>dialog.close()
  function show(){
    if(!client){
      room=invite()
      after=null;typed=false;label()
      $('codeTitle').textContent=room?'Or join another room':'Join a friend’s room'
      $('joinRoom').hidden=$('joinCode').hidden=false
      $('leaveRoom').hidden=!room;$('leaveRoom').textContent='Make my own room instead'
      status.textContent=room?'You’ve been invited to a private room.':''
    }
    open(false)
  }
  const label=()=>{$('connectRoom').textContent=room||after?'Join room':'Create a new room'}
  $('friendCode').oninput=()=>{if(after){after=null;label()}}
  // A link opened in the page that is already running.
  function invited(){
    const id=invite()
    if(!id||client&&id===room)return
    if(client&&['full','failed'].includes(client.status))disconnect()
    if(client){other=id;$('otherRoom').hidden=false}
    show()
  }
  // The address goes back to the room one is really in.
  function stay(){
    if(!other)return
    other=null;$('otherRoom').hidden=true
    if(room)history.replaceState(null,'','#room='+room)
  }
  $('stayRoom').onclick=stay
  $('goRoom').onclick=()=>{
    const id=other
    other=null;$('otherRoom').hidden=true
    disconnect();connect(id,false)
  }
  function chat(){
    if(!online())return
    open(true)
  }
  chatBtn.onclick=chat
  function roster(){
    const people=[name.value+' (you)',...Array.from(client.players.values(),p=>p.name)]
    $('headcount').textContent=people.length+' / 8'
    $('friendsHere').replaceChildren(...people.map(n=>{
      const li=document.createElement('li');li.dir='auto';li.textContent=n;return li
    }))
    // A wrong letter leads to an empty room, not to an error.
    if(online())status.textContent=typed&&people.length===1?'You are the only one here. If your friend is already in, check the code.':messages.on
  }
  function update(state){
    const on=state==='on',failed=state==='full'||state==='failed'
    const message=state==='retrying'&&!connected?'Can’t reach the room. Trying again…':messages[state]
    connected||=on
    status.textContent=message
    if(!dialog.open)notify(message)
    else if(!on&&$('lobby').hidden)open(false)
    $('joinRoom').hidden=!failed;$('joinCode').hidden=true
    $('roomCode').textContent=spoken(room)
    $('roster').hidden=chatBtn.hidden=!on
    $('leaveRoom').hidden=false
    $('leaveRoom').textContent=on?'Leave room':failed?'Start over':'Cancel'
    $('connectRoom').textContent='Try again'
    if(on){
      roster()
      if(location.hash!=='#qa'&&!other)history.replaceState(null,'','#room='+room)
    }
  }
  function disconnect(){
    for(const off of offs)off()
    offs=[]
    client?.dispose();client=null
    view?.dispose();view=null;connected=false
    other=null;$('otherRoom').hidden=true
    $('friendsHere').replaceChildren();$('roomLink').value=''
    $('roomLink').hidden=chatBtn.hidden=$('roster').hidden=$('leaveRoom').hidden=true
    $('joinRoom').hidden=$('joinCode').hidden=false
    for(const b of $('portraits').children)b.disabled=false
  }
  $('leaveRoom').onclick=()=>{
    disconnect()
    room=null;$('friendCode').value=''
    if(invite())history.replaceState(null,'',location.pathname+location.search)
    show()
  }
  $('joinRoom').onsubmit=e=>{e.preventDefault();connect(after)}
  $('joinCode').onsubmit=e=>{
    e.preventDefault()
    const id=roomFrom($('friendCode').value)
    if(!id){status.textContent='That’s not a room code. Try ABCDE-FGHJK or PKR-ABCDE-FGHJK.';$('friendCode').focus();return}
    connect(id)
  }
  function connect(code,byHand=true){
    if(code&&roomCity(code)!==here()){
      available(roomCity(code)).then(ok=>{
        if(ok)location.assign(page(roomCity(code))+location.search+'#room='+code)
        else status.textContent=unavailable()
      })
      return
    }
    name.value=name.value.trim().normalize()
    if(!validName(name.value)){
      status.textContent='Use 1–16 letters, digits, spaces, dots, underscores or hyphens.'
      // The next Enter is pressed in the name, and still means this code.
      after=code??null;label()
      name.focus();return
    }
    if(client)disconnect()
    if(code){room=code;typed=byHand}
    after=null
    room??=newRoom()
    client=createNet({server,name:name.value,look:world?.character??'hero'})
    for(const b of $('portraits').children)b.disabled=true
    view=players(client,world,map)
    offs=[client.on('status',update),client.on('in',roster),client.on('out',roster),
      client.on('say',({id,n})=>view.say(id,phrases[n])),
      client.on('sky',({hour,weather})=>{world?.setTime(hour,'paused',true);selectWeather(weather)})]
    client.join(room)
  }
  $('enterRoom').onclick=()=>{
    dialog.close()
    if($('welcome').open)$('play').click()
    if($('guide').open)$('guide').close()
    $('overlay').focus()
  }
  $('copyRoom').onclick=async()=>{
    // A page opened from disk has no address a friend could open.
    const url=new URL(location.protocol==='file:'?PUBLIC_PAGE:location.href)
    url.hash='room='+room;url.search=''
    try{
      await navigator.clipboard.writeText(url.href)
      status.textContent='Link copied. Send it to your friend.'
    }catch{
      const link=$('roomLink')
      link.value=url.href;link.hidden=false;link.select()
      status.textContent='Select and copy this link.'
    }
  }
  phrases.forEach(([ne,en],n)=>{
    const b=document.createElement('button')
    b.innerHTML='<span lang="ne"></span><span></span>'
    b.firstChild.textContent=ne;b.lastChild.textContent=en
    b.onclick=()=>{if(client?.say(n))view.say(null,phrases[n]);dialog.close()}
    $('quickChat').lastElementChild.append(b)
  })
  $('wave').onclick=()=>{
    if($('stage').classList.contains('riding'))notify('Get out or step off to wave.')
    else view?.wave()
    dialog.close()
  }
  function sky(){
    if(!online()||!world||performance.now()-lastSky<150)return
    lastSky=performance.now()
    client.sky({hour:world.clock().hour,weather:weather()})
  }
  for(const b of document.querySelectorAll('[data-weather],[data-preset],[data-clock]'))b.addEventListener('click',sky)
  $('skyDial').addEventListener('change',sky)
  return {show,chat,invited,get open(){return dialog.open},get online(){return online()},get active(){return !!view},
    get view(){return view},tick:(s,paused)=>view?.tick(s,paused)}
}
