// The counter with the real menu, styles, rules and places, but no 3D city: quick to draw, so
// every tab can be pressed and looked at on a desk and on a phone.
//   node scripts/economy-menu-check.mjs outDir
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {build} from 'esbuild'
process.env.GALLI_LIMIT??='120'
const {openBrowser}=await import('./headless.mjs'),out=process.argv[2]??'checks/economy-menu'
mkdirSync(out,{recursive:true})
const code=(await build({stdin:{contents:"export * as T from 'three';export {economy} from './src/economy/index.js'",resolveDir:resolve('.')},bundle:true,format:'iife',globalName:'shops',write:false,target:['es2022']})).outputFiles[0].text
const font=(file)=>'data:font/woff2;base64,'+readFileSync('node_modules/'+file).toString('base64')
const css=(readFileSync('src/style.css','utf8')+readFileSync('src/hud.css','utf8'))
  .replace('FONT_DISPLAY',font('@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2'))
  .replace('FONT_TEXT',font('@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2'))
  .replace('FONT_SIGN_LATIN',font('@fontsource/yatra-one/files/yatra-one-latin-400-normal.woff2'))
  .replace('FONT_SIGN_DEVA',font('@fontsource/yatra-one/files/yatra-one-devanagari-400-normal.woff2'))
const page=(city,touch)=>`<!DOCTYPE html><meta charset=utf-8><meta name=viewport content="width=device-width"><style>${css}</style><body>
<div id=stage class="${touch?'touch':''}" style="background:#6b7f86"><span id=money></span><div id=lower><div id=actions></div></div><div id=speed><b>42</b></div></div><dialog id=guide><div id=pauseTools></div></dialog>
<script>${code.replaceAll('</script','<\\/script')}</script><script>
const said=[],cars=[];let money=40000,ride=null,pos=[0,0]
const goods={owned:['scooter'],wear:{}}
const session={state:()=>({pos,heading:0,speed:0,y:0,ride,airborne:false,onRoof:false}),spot:(k,at,h)=>({at,heading:h}),mount(kind,at,h,y,body){ride={kind,type:'bike',v:0,fleet:body}}}
const {T}=shops,world={scene:new T.Scene(),gear:{T,people:new T.Group(),material:o=>new T.MeshStandardMaterial(o)},cars:()=>cars,take(c){cars.splice(cars.indexOf(c),1)},park(kind,x,z,t,y,f,body){cars.push({kind,x,z,...body})},recenter(){},setTime(){},project:()=>[600,200],courier:{tailored:0,wear(n){this.tailored=n}}}
const jobs={state:()=>null,offer:null,crash(){},list:()=>[{title:'Three jars of honey',medal:'gold'},{title:'Airport by noon',medal:'silver'},{title:'Not yet'}],
  wallet:{get money(){return money},pay(n){if(money+n<0)return false;money+=n;return true},saved:null,keep(){},goods,buy(k){if(k==='shell'){goods.owned.push(k);goods.wear.hat=goods.wear.hat?undefined:k}return true}}}
const game=shops.economy({session,world,jobs,notify:t=>said.push(t),way:{mark(){}},audio:{play(){}},release(){},fight:null,resume(){},online:()=>false,city:'${city}'})
const go=what=>{pos=game.nearest(what).at.slice(0,2);for(let i=0;i<20;i++)game.update(.1,session.state())}
</script>`
const b=await openBrowser(),wrong=[]
try{
  for(const [name,city,options] of [['desk','kathmandu',{viewport:{width:1280,height:720}}],['phone','pokhara',{viewport:{width:390,height:780},hasTouch:true,isMobile:true}],['low','kathmandu',{viewport:{width:844,height:390},hasTouch:true,isMobile:true}]]){
    const p=await b.newPage(options),file=resolve(out,name+'.html')
    p.setDefaultTimeout(30000);p.on('pageerror',e=>{wrong.push(name+': '+e.message)})
    writeFileSync(file,page(city,name!=='desk'));await p.goto(pathToFileURL(file).href);await p.evaluate(()=>document.fonts.ready)
    const press=key=>p.evaluate(key=>{const b=document.querySelector(`#bazaar [data-key="${key}"]`);if(!b)throw Error('No button '+key);b.click();return document.querySelector('#bazaar footer')?.textContent},key)
    const shot=async t=>{await p.screenshot({path:`${out}/${name}-${t}.jpg`,type:'jpeg',quality:85})
      if(await p.evaluate(()=>document.getElementById('bazaar').open)){const over=await p.evaluate(()=>{const d=document.getElementById('bazaar');return d.scrollWidth-d.clientWidth});assert.ok(over<=1,`${name} ${t}: ${over} px too wide`)}}
    const money=()=>p.evaluate('money')
    await p.evaluate("go('workshop')");assert.equal(await p.evaluate("document.getElementById('spend').hidden"),false)
    await shot('street');await p.click('#spend')
    assert.equal(await p.evaluate('game.open'),true);await shot('workshop')
    let had=await money();await press('buy-gorkha');await press('tune-engine');await press('paint2');assert.ok(await money()<had)
    await shot('bought');await press('call');assert.equal(await p.evaluate('game.open'),false);assert.ok(await p.evaluate('ride.fleet.mine.tune.power>1'))
    await p.evaluate("game.car;for(let i=0;i<20;i++)game.update(.1,session.state());game.car.fuel=.1;go('pump')");await shot('pump')
    had=await money();await p.evaluate('game.use()');assert.ok(await p.evaluate('game.car.fuel>.98'));assert.ok(await money()<had)
    had=await money()
    const cost=await p.evaluate(`const c=game.car;c.wear=.5;world.damage={serviced:id=>said.push(id)}
      const cost=game.ledger.repairCost(c);game.ledger.repair(c);cost`)
    assert.equal(await money(),had-cost)
    assert(await p.evaluate('said.at(-1)===game.car.id&&game.car.wear===0'))
    await p.evaluate('game.car.wear=.4;game.serviced(game.car.id)')
    assert.equal(await p.evaluate('game.car.wear'),0);assert.equal(await money(),had-cost)
    await p.evaluate("ride=null;go('tailor');game.show('tailor')")
    for(const key of ['daura','topi','kurta','hoodie','down','black'])await press('cloth-'+key)
    await press('wear-daura');await shot('tailor')
    await p.evaluate("document.getElementById('bazaar').close();for(let i=0;i<9;i++)game.update(.1,session.state())")
    assert.ok(await p.evaluate('world.courier.tailored>0'))
    await p.evaluate("go('door-room');game.show('home')");await shot('homes');await press('rent-room');await press('start');await shot('home')
    await press('sleep');assert.equal(await p.evaluate('game.open'),false)
    await p.evaluate("go('tea');game.show('trade')");await shot('business')
    if(name==='desk'){
      // Keys alone: arrows walk the buttons, a digit changes the tab, B closes.
      await p.keyboard.press('2');assert.equal(await p.evaluate("document.querySelector('[aria-selected=true]').dataset.tab"),'tailor')
      await p.keyboard.press('ArrowDown');assert.equal(await p.evaluate("document.activeElement.tagName"),'BUTTON')
      await p.keyboard.press('b');assert.equal(await p.evaluate('game.open'),false)
    }else{
      const small=await p.evaluate(()=>[...document.querySelectorAll('#bazaar button')].filter(b=>b.offsetHeight&&b.offsetHeight<36).map(b=>b.dataset.key??b.textContent))
      if(small.length)console.log(name,'small for a thumb:',small.join(', '))
    }
    console.log(name,city,'passed');await p.close();rmSync(file)
  }
  assert.deepEqual(wrong,[]);console.log('Economy menu check passed')
}catch(e){console.error(wrong,e);process.exitCode=1}finally{await b.close()}
