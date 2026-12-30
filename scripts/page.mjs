// A page small enough to run the real src/main.js in Node: elements, events, storage and a clock
// that only moves when told to. Nothing is drawn and nothing takes time, so a session with the
// same keys at the same moments runs exactly alike.
import {readFileSync} from 'node:fs'
const noop=()=>{}
const VOID=/^(meta|link|input|img|br|hr|use|path|circle|rect|line)$/i
const camel=s=>s.replace(/-(\w)/g,(_,c)=>c.toUpperCase()),dash=s=>s.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())
class Emitter{
  #on=new Map()
  addEventListener(type,fn,o){if(fn){if(!this.#on.has(type))this.#on.set(type,[]);this.#on.get(type).push({fn,once:!!o?.once,capture:o===true||!!o?.capture})}}
  removeEventListener(type,fn){const l=this.#on.get(type);if(l){const i=l.findIndex(e=>e.fn===fn);if(i>=0)l.splice(i,1)}}
  hear(e,capture){
    const list=this.#on.get(e.type)
    for(const h of list?[...list]:[]){
      if(capture!=null&&h.capture!==capture||e.halted)continue
      if(h.once)this.removeEventListener(e.type,h.fn)
      typeof h.fn==='function'?h.fn.call(this,e):h.fn.handleEvent(e)
    }
    if(!capture&&!e.halted)this['on'+e.type]?.(e)
  }
  dispatchEvent(e){
    Object.defineProperty(e,'target',{value:e.target??this,configurable:true})
    this.hear(e);return !e.defaultPrevented
  }
}
class Happening{
  constructor(type,more={}){this.type=type;this.bubbles=!!more.bubbles;Object.assign(this,more);this.defaultPrevented=false}
  preventDefault(){this.defaultPrevented=true}
  stopPropagation(){this.stopped=true}
  stopImmediatePropagation(){this.stopped=this.halted=true}
}
// A pen that accepts everything.
const pens=()=>{
  const own={}
  return new Proxy(own,{get:(t,k)=>k in t?t[k]:k==='canvas'?null:k==='getExtension'||k==='getParameter'?()=>null:(...a)=>
    k==='measureText'?{width:9}:k==='createLinearGradient'||k==='createRadialGradient'?{addColorStop:noop}:k==='getImageData'?{data:new Uint8ClampedArray(4*(a[2]||1)*(a[3]||1)),width:a[2],height:a[3]}:undefined,
    set:(t,k,v)=>(t[k]=v,true)})
}
export function page({width=1280,height=720}={}){
  const g=globalThis,root={now:0}
  let timers=[],frames=[],id=0,active=null
  class El extends Emitter{
    constructor(tag){
      super();this.tagName=tag.toUpperCase();this.nodeName=this.tagName;this.attrs=new Map();this.children=[];this.parentNode=null;this.own=''
      this.classes=new Set();this.scrollTop=0;this.open=false
      const el=this
      this.style=new Proxy({setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}},{get:(t,k)=>t[k]??''})
      this.classList={add:(...c)=>c.forEach(x=>el.classes.add(x)),remove:(...c)=>c.forEach(x=>el.classes.delete(x)),contains:c=>el.classes.has(c),
        toggle(c,on=!el.classes.has(c)){on?el.classes.add(c):el.classes.delete(c);return on}}
      this.dataset=new Proxy({},{get:(_,k)=>el.attrs.get('data-'+dash(String(k))),set:(_,k,v)=>(el.attrs.set('data-'+dash(k),String(v)),true),has:(_,k)=>el.attrs.has('data-'+dash(String(k)))})
    }
    get id(){return this.attrs.get('id')??''} set id(v){this.attrs.set('id',v)}
    get className(){return [...this.classes].join(' ')} set className(v){this.classes=new Set(v.split(/\s+/).filter(Boolean))}
    get hidden(){return this.attrs.has('hidden')} set hidden(v){v?this.attrs.set('hidden',''):this.attrs.delete('hidden')}
    get disabled(){return this.attrs.has('disabled')} set disabled(v){v?this.attrs.set('disabled',''):this.attrs.delete('disabled')}
    getAttribute(k){return k==='class'?this.className:this.attrs.get(k)??null}
    setAttribute(k,v){if(k==='class')this.className=v;else this.attrs.set(k,String(v))}
    removeAttribute(k){this.attrs.delete(k)} hasAttribute(k){return this.attrs.has(k)} toggleAttribute(k,on){on?this.attrs.set(k,''):this.attrs.delete(k)}
    get type(){return this.attrs.get('type')??''} set type(v){this.attrs.set('type',v)}
    get value(){return this.val??(this.tagName==='SELECT'?this.options.find(o=>o.hasAttribute('selected'))?.value??this.options[0]?.value??'':this.attrs.get('value')??(this.tagName==='OPTION'?this.textContent:''))}
    set value(v){this.val=String(v)}
    get checked(){return this.on??this.attrs.has('checked')} set checked(v){this.on=!!v}
    get options(){return this.all().filter(e=>e.tagName==='OPTION')}
    get textContent(){return this.own+this.children.map(c=>c.textContent).join('')} set textContent(v){this.empty();this.own=String(v)}
    get innerText(){return this.textContent} set innerText(v){this.textContent=v}
    set innerHTML(v){this.empty();build(this,v)} get innerHTML(){return this.textContent}
    insertAdjacentHTML(_,v){build(this,v)}
    empty(){for(const c of this.children)c.parentNode=null;this.children=[];this.own=''}
    get parentElement(){return this.parentNode} get firstElementChild(){return this.children[0]??null} get lastElementChild(){return this.children.at(-1)??null}
    get firstChild(){return this.children[0]??null} get childNodes(){return this.children}
    get nextElementSibling(){const l=this.parentNode?.children;return l?.[l.indexOf(this)+1]??null} get previousElementSibling(){const l=this.parentNode?.children;return l?.[l.indexOf(this)-1]??null}
    get isConnected(){let e=this;while(e.parentNode)e=e.parentNode;return e===html}
    put(list,at){for(const c of list){if(c==null)continue;if(!(c instanceof El)){this.own+=c;continue}c.remove();c.parentNode=this;this.children.splice(at==null?this.children.length:at++,0,c)}}
    append(...l){this.put(l)} appendChild(c){this.put([c]);return c} prepend(...l){this.put(l,0)}
    before(...l){const p=this.parentNode;p?.put(l,p.children.indexOf(this))} after(...l){const p=this.parentNode;p?.put(l,p.children.indexOf(this)+1)}
    insertBefore(c,b){b?b.before(c):this.append(c);return c}
    replaceChildren(...l){this.empty();this.append(...l)} replaceWith(...l){this.before(...l);this.remove()}
    remove(){const l=this.parentNode?.children;if(l){l.splice(l.indexOf(this),1);this.parentNode=null}}
    removeChild(c){c.remove();return c} contains(e){while(e){if(e===this)return true;e=e.parentNode}return false}
    all(out=[]){for(const c of this.children){out.push(c);c.all(out)}return out}
    matches(s){return s.split(',').some(one=>fits(this,one.trim()))}
    closest(s){let e=this;while(e&&e!==html){if(e.matches(s))return e;e=e.parentNode}return null}
    querySelectorAll(s){return this.all().filter(e=>e.matches(s))} querySelector(s){return this.all().find(e=>e.matches(s))??null}
    getBoundingClientRect(){return {x:0,y:0,left:0,top:0,right:0,bottom:0,width:0,height:0}}
    get clientWidth(){return this.id==='mini'?208:width} get clientHeight(){return this.id==='mini'?208:height}
    get offsetWidth(){return 80} get offsetHeight(){return 40}
    getContext(kind){return this.pen??=pens()}
    focus(){active=this} blur(){if(active===this)active=null}
    select(){} setPointerCapture(){} releasePointerCapture(){} hasPointerCapture(){return false} scrollIntoView(){} animate(){return {cancel:noop,finished:Promise.resolve()}} toBlob(f){f(null)} getAnimations(){return []}
    show(){this.open=true} showModal(){this.open=true}
    close(){if(this.open){this.open=false;send(this,'close')}}
    showPopover(){this.popped=true} hidePopover(){this.popped=false} togglePopover(){this.popped=!this.popped}
    requestPointerLock(){doc.pointerLockElement=this;setTimeout(()=>doc.dispatchEvent(new Happening('pointerlockchange')),0);return Promise.resolve()}
    // As a finger or the mouse would: nothing happens on a hidden or disabled button.
    click(){if(this.disabled)return;if(this.type==='checkbox'){this.checked=!this.checked;send(this,'click');send(this,'input');send(this,'change')}else send(this,'click')}
  }
  function fits(el,selector){
    if(!/[\s>]/.test(selector))return simple(el,selector)
    const parts=selector.split(/\s*>\s*|\s+/),last=parts.pop()
    if(!simple(el,last))return false
    let p=el.parentNode
    while(parts.length){const want=parts.pop();while(p&&!simple(p,want))p=p.parentNode;if(!p)return false;p=p.parentNode}
    return true
  }
  const known=new Map(),dialogs=[]
  function simple(el,s){
    let m=known.get(s);if(!m)known.set(s,m=s.match(/[#.]?[\w-]+|\[[^\]]+\]|:[\w-]+(\([^)]*\))?|\*/g)??[])
    return m.every(p=>{
      if(p==='*')return true
      if(p[0]==='#')return el.id===p.slice(1)
      if(p[0]==='.')return el.classes.has(p.slice(1))
      if(p[0]==='['){const [,k,,v]=p.match(/\[([\w-]+)(=["']?([^"'\]]*)["']?)?\]/);return k==='open'&&v==null?el.open:v==null?el.attrs.has(k):el.attrs.get(k)===v}
      if(p===':popover-open')return !!el.popped
      if(p===':focus'||p===':focus-visible')return active===el
      if(p===':first-child')return el.parentNode?.children[0]===el
      if(p[0]===':')return false
      return el.tagName===p.toUpperCase()
    })
  }
  function build(into,text){
    text=text.replace(/<!--[\s\S]*?-->/g,'').replace(/<(style|script)[^>]*>[\s\S]*?<\/\1>/g,'')
    let at=into;const re=/<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g
    for(const [,end,tag,attrs,self,words] of text.matchAll(re)){
      if(words!=null){const t=words.replace(/\s+/g,' ');if(t.trim())at.own+=t;continue}
      if(end){let e=at;while(e!==into&&e.tagName!==tag.toUpperCase())e=e.parentNode;if(e!==into)at=e.parentNode;continue}
      const el=make(tag)
      for(const [,k,,a,b,c] of attrs.matchAll(/([^\s=\/]+)(\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))el.setAttribute(k,a??b??c??'')
      at.append(el);if(!self&&!VOID.test(tag))at=el
    }
  }
  const make=tag=>{
    const C=tag.toLowerCase()==='button'?Button:tag.toLowerCase()==='input'?Input:tag.toLowerCase()==='canvas'?Canvas:El,e=new C(tag)
    if(e.tagName==='DIALOG')dialogs.push(e)
    return e
  }
  class Button extends El{} class Input extends El{} class Canvas extends El{}
  const html=new El('html'),head=new El('head'),body=new El('body');html.append(head,body)
  build(body,source??=readFileSync(new URL('../src/index.html',import.meta.url),'utf8').replace(/^[\s\S]*<body>/,'').replace(/<\/body>[\s\S]*$/,''))
  const names=new Map()
  const find=name=>{
    const known=names.get(name)
    if(known?.id===name&&known.isConnected)return known
    const e=html.all().find(e=>e.id===name)??null
    names.set(name,e);return e
  }
  class Doc extends Emitter{
    documentElement=html;head=head;body=body;hidden=false;visibilityState='visible';pointerLockElement=null;fonts={ready:Promise.resolve(),load:()=>Promise.resolve([]),check:()=>true}
    getElementById=find
    createElement=make
    createElementNS=(_,t)=>make(t)
    createTextNode=t=>{const e=make('span');e.textContent=t;return e}
    createRange=()=>({selectNodeContents:noop,collapse:noop,getClientRects:()=>[],getBoundingClientRect:()=>({width:9,height:9}),setStart:noop,setEnd:noop})
    createDocumentFragment=()=>make('div')
    // Asked for in every picture.
    querySelector=s=>s==='dialog[open]'?dialogs.find(d=>d.open&&d.isConnected)??null:s==='#skyControls:popover-open'?(find('skyControls').popped?find('skyControls'):null):html.querySelector(s)
    querySelectorAll=s=>html.querySelectorAll(s)
    exitPointerLock=()=>{if(this.pointerLockElement){this.pointerLockElement=null;setTimeout(()=>this.dispatchEvent(new Happening('pointerlockchange')),0)}}
    hasFocus=()=>!this.hidden
    get activeElement(){return active??body}
  }
  const doc=new Doc(),win=new Emitter()
  // Down through the page to the element, then up again.
  function send(el,type,more={}){
    const e=new Happening(type,{bubbles:true,...more}),path=[]
    Object.defineProperty(e,'target',{value:el,configurable:true})
    for(let p=el;p;p=p.parentNode)path.push(p)
    path.push(doc,win)
    for(const p of [...path].reverse())if(!e.stopped)p.hear(e,true)
    for(const p of path)if(!e.stopped){e.currentTarget=p;p.hear(e,false)}
    return e
  }
  const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>{m.set(k,String(v))},removeItem:k=>{m.delete(k)},clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size},all:m}}
  const later=(fn,ms=0,...a)=>{timers.push({id:++id,at:root.now+Math.max(0,+ms||0),fn,a});return id}
  const stop=i=>{timers=timers.filter(t=>t.id!==i)}
  const START=Date.UTC(2026,3,6,3,24)
  const set=(k,v)=>Object.defineProperty(g,k,{value:v,configurable:true,writable:true})
  set('performance',{now:()=>root.now,mark:noop,measure:noop,getEntriesByName:()=>[],getEntriesByType:()=>[],timeOrigin:START,clearMarks:noop})
  set('Date',class extends Then{constructor(...a){a.length?super(...a):super(START+root.now)}static now(){return START+root.now}})
  set('setTimeout',later);set('clearTimeout',stop)
  set('setInterval',(fn,ms)=>{const again=()=>{fn();t.id=later(again,ms)},t={id:later(again,ms)};return t});set('clearInterval',t=>stop(t?.id))
  set('requestAnimationFrame',fn=>{frames.push({id:++id,fn});return id});set('cancelAnimationFrame',i=>{frames=frames.filter(f=>f.id!==i)})
  set('requestIdleCallback',fn=>later(fn,1,{timeRemaining:()=>9,didTimeout:false}))
  set('window',g);set('self',g);set('document',doc)
  for(const k of ['addEventListener','removeEventListener','dispatchEvent'])set(k,win[k].bind(win))
  set('localStorage',root.local=store());set('sessionStorage',root.session=store())
  set('location',{hash:'',search:'',href:'http://galli/',origin:'http://galli',pathname:'/',reload(){root.reloaded=true}})
  set('history',{replaceState:noop,pushState:noop});set('screen',{width,height,orientation:{addEventListener:noop}})
  set('navigator',{userAgent:'node',maxTouchPoints:0,hardwareConcurrency:4,language:'en',getGamepads:()=>[],vibrate:noop,clipboard:{writeText:async()=>{}}})
  set('innerWidth',width);set('innerHeight',height);set('devicePixelRatio',1)
  set('matchMedia',()=>({matches:false,addEventListener:noop,removeEventListener:noop,addListener:noop}))
  set('getComputedStyle',()=>({getPropertyValue:()=>''}));set('getSelection',()=>({removeAllRanges:noop}))
  set('ResizeObserver',class{observe(){}disconnect(){}unobserve(){}});set('IntersectionObserver',g.ResizeObserver);set('MutationObserver',g.ResizeObserver)
  set('HTMLElement',El);set('Element',El);set('HTMLButtonElement',Button);set('HTMLInputElement',Input);set('HTMLCanvasElement',Canvas)
  set('Image',class extends El{constructor(){super('img')}decode(){return Promise.resolve()}});set('Option',class extends El{constructor(t,v){super('option');this.textContent=t;this.value=v}})
  set('Path2D',class{constructor(){}moveTo(){}lineTo(){}closePath(){}addPath(){}arc(){}rect(){}});set('OffscreenCanvas',class extends Canvas{constructor(){super('canvas')}})
  set('Event',Happening);set('KeyboardEvent',Happening);set('CustomEvent',Happening);set('PointerEvent',Happening)
  Object.defineProperty(root,'timers',{get:()=>timers.length})
  Object.assign(root,{doc,win,find,send,real,html,
    // Time passes: what was due in between happens at its own moment, then one picture.
    async pass(ms,picture=true){
      const end=root.now+ms
      for(;;){
        const due=timers.filter(t=>t.at<=end+1e-9).sort((a,b)=>a.at-b.at||a.id-b.id)[0]
        if(!due)break
        timers.splice(timers.indexOf(due),1);root.now=Math.max(root.now,due.at)
        due.fn(...due.a);await null
      }
      root.now=end
      if(!picture)return
      const now=frames;frames=[]
      for(const f of now)f.fn(end)
      await null
    }})
  return root
}
let source
const Then=Date,real=performance
export {Happening}
