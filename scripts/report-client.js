// Added to the page by scripts/play-server.mjs. 9 sends a picture, 0 starts and stops a recording.
(()=>{
  const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e}
  const style=el('style',{textContent:`
    #rep{position:fixed;left:50%;top:10px;translate:-50% 0;z-index:9;display:flex;gap:6px;font:700 13px/1 system-ui}
    #rep button,#repNote button{border:0;border-radius:6px;padding:10px 12px;background:#120c09d9;color:#fff;font:inherit;cursor:pointer}
    #rep button.on{background:#d3261b}#rep.away{visibility:hidden}
    #repNote{border:0;border-radius:10px;padding:18px;width:min(460px,92vw);background:#fff;color:#111;font:15px/1.4 system-ui}
    #repNote textarea{box-sizing:border-box;width:100%;height:84px;margin:10px 0;font:inherit;padding:8px}
    #repNote :is(img,video){width:100%;max-height:44vh;object-fit:contain;background:#000;border-radius:6px}
    #repNote .row{display:flex;gap:8px;justify-content:flex-end;font-weight:700}#repNote .send{background:#17664f}
    #repSay{position:fixed;left:50%;bottom:90px;translate:-50% 0;z-index:9;background:#120c09e6;color:#fff;padding:12px 16px;border-radius:8px;font:600 15px system-ui}`})
  const shoot=el('button',{type:'button',textContent:'📷 Send picture (9)'}),film=el('button',{type:'button',textContent:'⏺ Record (0)'})
  const bar=el('div',{id:'rep'},shoot,film);document.head.append(style);document.body.append(bar)
  const say=(text,ms=3500)=>{document.getElementById('repSay')?.remove();const s=el('div',{id:'repSay',textContent:text});s.setAttribute('role','status');document.body.append(s);setTimeout(()=>s.remove(),ms)}
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),frame=()=>new Promise(r=>requestAnimationFrame(r))
  let share=null,refused=false,recorder=null,busy=false
  // The whole tab as it is seen, with menus and sound. The browser asks once per visit.
  async function tab(){
    if(share?.active)return share
    if(refused||!navigator.mediaDevices?.getDisplayMedia)return null
    try{
      share=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser',frameRate:30,width:{ideal:screen.width*devicePixelRatio},height:{ideal:screen.height*devicePixelRatio}},audio:true,preferCurrentTab:true,selfBrowserSurface:'include'})
      await wait(500);return share
    }catch{refused=true;return null}
  }
  // Without the browser's leave: the 3D picture alone.
  const city=()=>document.getElementById('world').captureStream(30)
  const about=note=>{let where=null;try{where=globalThis.galliWhere?.()}catch{}
    const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
    return {note,where,window:[innerWidth,innerHeight],dots:devicePixelRatio,settings:read('galli-settings'),graphics:read('galli-graphics'),chip:read('galli-quality'),browser:navigator.userAgent,whole:!!share?.active}}
  function ask(blob,facts){
    return new Promise(done=>{
      const url=URL.createObjectURL(blob),video=blob.type.startsWith('video')
      const text=el('textarea',{placeholder:'What is wrong, or what should be better?'}),send=el('button',{className:'send',textContent:'Send',type:'button'}),no=el('button',{textContent:'Throw away',type:'button'})
      const d=el('dialog',{id:'repNote'},video?el('video',{src:url,controls:true,muted:true}):el('img',{src:url,alt:'The picture to send'}),text,el('div',{className:'row'},no,send))
      for(const type of ['keydown','keyup','keypress'])d.addEventListener(type,e=>e.stopPropagation())
      const end=async yes=>{
        if(yes){
          send.disabled=true;send.textContent='Sending…'
          const bytes=new TextEncoder().encode(JSON.stringify({...facts,note:text.value.slice(0,2000)}))
          try{
            const r=await fetch('/report',{method:'POST',headers:{'content-type':blob.type,'x-report':btoa(String.fromCharCode(...bytes))},body:blob})
            if(!r.ok)throw Error(r.status)
            say('Sent. Claude has it now.')
          }catch{send.disabled=false;send.textContent='Try again';return}
        }
        d.close();d.remove();URL.revokeObjectURL(url);done()
      }
      send.onclick=()=>end(true);no.onclick=()=>end(false);d.oncancel=e=>{e.preventDefault();end(false)}
      text.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))end(true)})
      // The game holds the mouse to look around. The box opens first, so the game knows that it is
      // covered and neither pauses nor takes the mouse back; it returns when the box closes.
      const held=document.pointerLockElement,free=()=>{if(document.pointerLockElement)document.exitPointerLock()}
      dispatchEvent(new Event('blur'));document.body.append(d);d.showModal();text.focus()
      document.addEventListener('pointerlockchange',free);free()
      d.addEventListener('close',()=>{document.removeEventListener('pointerlockchange',free);held?.requestPointerLock?.()?.catch?.(()=>{})})
    })
  }
  async function picture(){
    if(busy||recorder)return;busy=true
    try{
      const facts=about(),stream=await tab()??city()
      bar.classList.add('away');await wait(250);await frame()
      const v=el('video',{muted:true,srcObject:stream});await v.play()
      await new Promise(r=>v.requestVideoFrameCallback?v.requestVideoFrameCallback(r):setTimeout(r,200))
      const c=el('canvas',{width:v.videoWidth,height:v.videoHeight});c.getContext('2d').drawImage(v,0,0);v.srcObject=null
      if(stream!==share)stream.getTracks().forEach(t=>t.stop())
      bar.classList.remove('away')
      await ask(await new Promise(r=>c.toBlob(r,'image/png')),facts)
    }catch(e){say('The picture did not work: '+e.message)}finally{bar.classList.remove('away');busy=false}
  }
  async function record(){
    if(recorder){recorder.stop();return}
    if(busy)return;busy=true
    try{
      const stream=await tab()??city(),facts=about(),parts=[]
      const type=['video/webm;codecs=vp9,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t))
      recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:14e6})
      const began=Date.now(),tick=setInterval(()=>{const s=Math.round((Date.now()-began)/1000);film.textContent=`■ Stop (0) · ${s} s`;if(s>=60)recorder?.stop()},250)
      recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
      recorder.onstop=async()=>{
        clearInterval(tick);recorder=null;film.classList.remove('on');film.textContent='⏺ Record (0)'
        if(stream!==share)stream.getTracks().forEach(t=>t.stop())
        await ask(new Blob(parts,{type:type.split(';')[0]}),{...facts,ended:about().where,seconds:(Date.now()-began)/1000});busy=false
      }
      recorder.start(1000);film.classList.add('on');say('Recording. Press 0 to stop (60 seconds at most).')
    }catch(e){recorder=null;busy=false;say('The recording did not work: '+e.message)}
  }
  shoot.onclick=()=>{shoot.blur();picture()};film.onclick=()=>{film.blur();record()}
  addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.('input,textarea,select'))return
    if(e.code==='Digit9'){e.preventDefault();e.stopImmediatePropagation();picture()}
    if(e.code==='Digit0'){e.preventDefault();e.stopImmediatePropagation();record()}
  },true)
})()
