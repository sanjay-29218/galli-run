// The owner's page. No script at all, and everything a player wrote goes through safe().
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`)
const when=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kathmandu',dateStyle:'medium',timeStyle:'short'})
const css=`:root{color-scheme:light}*{box-sizing:border-box}
body{margin:0;background:#17110e;color:#17110e;font:16px/1.5 system-ui,sans-serif}
main{max-width:820px;margin:auto;padding:20px 14px 60px}
h1{color:#f7b71d;font-size:30px;margin:0}
header{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;color:#f4ead2;margin-bottom:18px}
header h1{flex:1}header a,.more{color:#f7b71d}header p{margin:0;width:100%;font-size:14px}
article,.login{background:#e9dcbc;border-top:7px solid #c9301c;border-radius:3px;padding:14px 18px;margin:0 0 16px}
article.done{opacity:.7}
.text{white-space:pre-wrap;overflow-wrap:anywhere;font-size:18px;margin:8px 0 12px}
.about{font-size:14px;margin:4px 0;overflow-wrap:anywhere}
.kind{font-weight:800;color:#8f1f14;text-transform:uppercase;letter-spacing:.08em}
img,video{display:block;max-width:100%;max-height:70vh;background:#000;border-radius:3px}
.acts{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start;margin-top:12px}form{margin:0}
button,summary{font:700 15px system-ui,sans-serif;min-height:44px;padding:10px 14px;border:0;border-radius:4px;background:#17110e;color:#f4ead2;cursor:pointer}
summary{background:#0000;color:#8f1f14}details button{background:#8f1f14}header button{background:#8f1f14}
input{display:block;width:100%;font:18px system-ui,sans-serif;padding:10px;margin:6px 0 14px;border:1px solid #17110e;border-radius:4px;background:#fff}
.login{max-width:420px;margin:12vh auto 0}.login h1{color:#8f1f14}.wrong{color:#8f1f14;font-weight:700}
:focus-visible{outline:3px solid #10467a;outline-offset:2px}`
const page=(nonce,title,body)=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><style nonce="${nonce}">${css}</style></head><body><main>${body}</main></body></html>`

export const loginPage=(nonce,problem='')=>page(nonce,'Galli Run feedback',`<form class="login" method="post" action="/inbox/login">
<h1>Galli Run feedback</h1>${problem&&`<p class="wrong" role="alert">${safe(problem)}</p>`}
<label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
<button>Open the inbox</button></form>`)

function message(m,show){
  const act=(name,text)=>`<form method="post" action="/inbox/${m.id}/${name}${show}"><button>${text}</button></form>`
  const url='/inbox/media/'+m.id
  const media=!m.type?'':!m.size?'<p class="about">The picture or clip was removed to make room.</p>':
    m.type.startsWith('video/')?`<video src="${url}" controls preload="metadata"></video>`:`<a href="${url}"><img src="${url}" alt="Picture sent with this message" loading="lazy"></a>`
  // Metres of the game's map back to degrees (see ENGINE.md).
  const [lat,lon]=[27.706-m.z/110814.7,85.309+m.x/98627.5].map(v=>v.toFixed(5))
  const spot=m.x===null||m.z===null?'':` · <a href="https://www.openstreetmap.org/?mlat=${lat}&amp;mlon=${lon}#map=18/${lat}/${lon}" target="_blank" rel="noopener noreferrer">${m.x}, ${m.z}</a>`
  return `<article${m.done?' class="done"':''}><p class="about"><span class="kind">${safe(m.kind)}</span> · <time datetime="${new Date(m.at).toISOString()}">${when.format(m.at)}</time> in Kathmandu</p>
<p class="text" dir="auto">${safe(m.text)}</p>${media}
<p class="about"><b>${safe(m.place)||'No place'}</b>${spot}</p>${m.who?`<p class="about">From: <bdi>${safe(m.who)}</bdi></p>`:''}
<p class="about">Picture level: ${safe(m.level)||'unknown'} · ${safe(m.browser)}</p>
<div class="acts">${m.done?act('open','Not done yet'):act('done','Done')}<details><summary>Delete…</summary>${act('delete','Delete for good')}</details></div></article>`
}
export function inboxPage(nonce,{list,more,all,used,most}){
  const show=all?'?show=all':''
  return page(nonce,'Galli Run feedback',`<header><h1>Galli Run feedback</h1>
<a href="/inbox${all?'':'?show=all'}">${all?'Hide what is done':'Show what is done too'}</a><a href="/inbox/export.json">Export as JSON</a>
<form method="post" action="/inbox/logout"><button>Log out</button></form>
<p>Pictures and clips: ${(used/1e6).toFixed(1)} of ${(most/1e6).toFixed(0)} MB. When that is full, the oldest go first and their words stay.</p></header>
${list.map(m=>message(m,show)).join('')||'<article><p class="text">Nothing here yet.</p></article>'}
${more?`<a class="more" href="/inbox?before=${list.at(-1).id}${all?'&amp;show=all':''}">Older messages</a>`:''}`)
}
