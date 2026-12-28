// Plays with real key presses or touches and reports what happened:
//   node scripts/walk.mjs outDir [--touch] [--size 390x844]
process.env.GALLI_GPU??='metal'
const {openBrowser,gameURL}=await import('./headless.mjs')
const {mkdirSync}=await import('node:fs')
const args=process.argv.slice(2),touch=args.includes('--touch'),i=args.indexOf('--size')
const [width,height]=(i<0?(touch?'390x844':'1280x800'):args[i+1]).split('x').map(Number),dir=args[0]
mkdirSync(dir,{recursive:true})
const b=await openBrowser()
try{
  const p=await b.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,600))});p.on('pageerror',e=>console.error(e))
  await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe);await p.waitForTimeout(900)
  const pose=()=>p.evaluate(()=>window.__probe.pose())
  let n=0
  const shot=async name=>p.screenshot({path:`${dir}/${width}-${n++}-${name}.png`})
  const note=async(name,before)=>{const s=await pose();console.log(name,'moved',Math.hypot(s.pos[0]-before.pos[0],s.pos[1]-before.pos[1]).toFixed(1),'m at',s.pos.map(v=>v.toFixed(1)).join(),'speed',s.speed.toFixed(1),'yaw',s.yaw.toFixed(2),'auto',s.auto)}
  await shot('start')
  if(!touch){
    for(const [name,keys,ms] of [['forward',['w'],1500],['right',['d'],1500],['back',['s'],1500],['left',['a'],1500],['sprint',['Shift','w'],2500],['diagonal',['w','d'],2000]]){
      const s=await pose();for(const k of keys)await p.keyboard.down(k)
      await p.waitForTimeout(ms);await note(name,s);await shot(name);for(const k of keys)await p.keyboard.up(k)
      await p.waitForTimeout(250)
    }
    const s=await pose();await p.mouse.move(width/2,height*.5);await p.mouse.down();await p.mouse.move(width/2+250,height*.5,{steps:8});await p.mouse.up();await p.waitForTimeout(500);await note('look',s);await shot('look')
    const t=await pose();await p.mouse.click(width*.55,height*.72);await p.waitForTimeout(1500);await note('tap',t);await shot('tap')
  }else{
    const cdp=await p.context().newCDPSession(p),x=width*.2,y=height*.72
    const send=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts})
    for(const [name,dx,dy,ms] of [['walk',0,-20,1500],['run',10,-46,1800],['sprint',0,-90,1800],['side',50,0,1500]]){
      const s=await pose();await send('touchStart',[{x,y,id:1}]);await send('touchMove',[{x:x+dx,y:y+dy,id:1}])
      await p.waitForTimeout(ms);await note(name,s);await shot(name);await send('touchEnd',[]);await p.waitForTimeout(200)
    }
    // Move and look at the same time.
    const s=await pose(),rx=width*.75,ry=height*.5
    await send('touchStart',[{x,y,id:1}]);await send('touchMove',[{x,y:y-46,id:1}]);await send('touchStart',[{x,y:y-46,id:1},{x:rx,y:ry,id:2}])
    for(let k=1;k<=10;k++){await send('touchMove',[{x,y:y-46,id:1},{x:rx-k*12,y:ry,id:2}]);await p.waitForTimeout(100)}
    await note('both',s);await shot('both');await send('touchEnd',[])
  }
  await p.waitForTimeout(500);const s=await pose();console.log('stopped',!s.moving)
}finally{await b.close()}
