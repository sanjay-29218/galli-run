// Every check of this folder, side by side, with a clear end.
//   node scripts/test-all.mjs [fast|all|page] [--jobs 3] [--only name,name] [--list]     (or npm test)
// fast: no browser, up to about 100 s each. page: opens the built page (GALLI_OUT, else dist/).
// all: both, and the few long ones without a browser. One log per check in checks/test/.
// Exit 0 only when nothing failed; what cannot run here is counted as skipped, never as passed.
import {spawn} from 'node:child_process'
import {availableParallelism,loadavg} from 'node:os'
import {closeSync,existsSync,mkdirSync,openSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'

const LOGS='checks/test',TIMES=LOGS+'/times.json'
// name, seconds on an idle machine, arguments. `limit` is the longest it may take, on an idle machine.
// `places`: a check with helpers of its own counts as that many, and is told how many it got.
const node=[
  ['characters-check',25],
  ['powertrain-check',25],['radio-check',60],['radio-desk-check',25],['radio-mix-check',25],
  ['work-check',25],
  ['wear-check',25],
  ['tundikhel-check',25],
  ['talk-play-check',25],
  ['talk-check',25],
  ['story-check',25],
  ['speed-check',25],
  ['places-walk-check',25],
  ['open-ground-check',25],
  ['low-walls-check',25],
  ['interiors-check',25],
  ['insides-check',25],
  ['games-views-check',25],
  ['games-race-check',25],
  ['games-kite-check',25],
  ['games-football-check',25],
  ['games-carrom-check',25],
  ['games-badminton-check',25],
  ['foot-ways-check',25],
  ['events-scene-check',25,'checks/festival.png','indra','-310,250','-320,5,255','-310,1,250'],
  ['events-play-check',25],
  ['events-people-check',25,'checks/troupe.png','+kumari,+tanker'],
  ['events-check',25],
  ['economy-check',25],
  ['dharahara-check',25],
  ['damage-check',25],
  ['cricket-check',25],
  ['clothes-check',25],
  ['crowd-car-check:car',60,'car'],['crowd-car-check:heli',60,'heli'],['crowd-car-check:kerb',50,'kerb'],['crowd-car-check:post',30,'post'],
  ['long-play-check:a',60,'1','2'],['long-play-check:b',60,'3','2'],['long-play-check:c',60,'5','2'],['long-play-check:rules',60,'--prove','5'],
  ['check',9],['airspace-check',40],['animals-check',8],['arrival-check',40],['buried-lanes-check',20],['bump-check',4],['death-check',6],
  ['dodge-check',30],['driver-check',4],['duty-check',10],['east-check',8],['elbow-check',20],['emotes-check',2],
  ['ends-check',60],['feel-check',4],['fight-check',5],['fight-play-check',15],['flight-check',10],['flight-stream-check',20],
  ['glide-check',30],['gpu-unit',3],['hair-check',6],['houses-check',20],['jobs-play-check:auto',60,'--who','auto','--out','checks/jobs-play-auto'],['landing-check',30],['kiln-check',20],
  ['lanes-check:a',30,'--part','1/3'],['lanes-check:b',30,'--part','2/3'],['lanes-check:c',30,'--part','3/3'],['missions-check',20],['monkey-check:a',60,'2912','80'],['monkey-check:b',60,'2992','80'],['monkey-check:c',60,'3072','80'],['mouse-race-check',2],['mouse-release-check',2],
  ['swim-check',10],
  ['openings-check',20],['overlap-check',90],['packs-check',4],['parked-check',30],['passages-check',30],['places-check',20],['plants-check',15],
  ['pointer-check',1],['quality-check',5],['range-check',20],['range-worker-check',5],['roofs-check',30],['saves-check',4],['shops-check',5],['skin-check',3],['solid-check',60],['stand-check',60],
  ['takeover-check',8],['terrain-check',10],['traffic-check:a',40,'600','Kalanki,Koteshwor,Tinkune'],['traffic-check:b',40,'600','NewRoad,Patan,Start,Araniko'],['traffic-check:c',40,'600','Sallaghari,Bhaktapur,OldTown'],['traffic-hours-check',90],['trapped-check',5],['underfoot-check',10],
  ['air',20],['drive',60]
].map(([name,time,...args])=>({name,file:name.split(':')[0],time,args,limit:300,places:name.startsWith('jobs-play')?3:1}))
// Without a browser too, but longer than the fast ones may take: only in "all".
const long=[['drive-sound-check',90],['jobs-play-check:people',160,'--who','careful,good,quick']]
  .map(([name,time,...args])=>({name,file:name.split(':')[0],time,args,limit:600,places:name.startsWith('jobs-play')?3:1,long:true}))
const pages=[
  ['characters-page-check',100],['destination-check',90],['radio-page-check',90],['work-page',90],
  ['games-page-check',90],['feedback-quick',90],
  ['economy-page-check',90],
  ['economy-menu-check',90],
  ['crash-check',90,'checks/crash'],['drawn-check',60,'checks/drawn'],['early-check',90,'checks/early'],
  ['emotes-check:page',40],['fallback-check',120,'checks/fallback'],['feel-check:page',60,'render'],['input-states',60],
  ['jobs-page-check',150,'checks/jobs-page','momo-0:auto'],['light-check',120,'review','960'],['monkey-check:page',120,'--page'],
  ['mouse-check',60],['newcomer-check:laptop',150,'laptop','checks/newcomer'],['newcomer-check:phone',150,'phone','checks/newcomer'],
  ['newcomer-check:retina',150,'retina','checks/newcomer'],['page-check',90,'checks/page'],['pause-check',60],
  ['people-check',90,'checks/people'],['play-air',60,'checks/play-air'],['play-bump',120],['play-death',120],['play-fight',120],
  ['play-fly',90,'checks/fly'],['play-jobs',150,'checks/jobs'],['play-takeover',90,'day'],['pointer-check:page',40,'--page'],
  ['quality-check:page',40],['quality-race-check',90],['report-check',40,'checks/report-check'],['run-over-check',90],['sound-check',90],
  ['stream-check',90],['menus-online',60],['traffic-view-check',60,'Kalanki','checks/traffic-view'],
  ['site-check',150,'faults']
].map(([name,time,...args])=>({name,file:name.split(':')[0],time,args,page:true,limit:900,places:1}))
const room='the room server\'s package is not installed (npm ci --prefix server)'
const chip='it measures speed and needs a real graphics chip (GALLI_GPU=metal or linux)'
const older='it compares with an older build (run it by hand with that file)'
const never=[
  ['net-check',room,()=>existsSync('server/node_modules/ws')],
  ['feedback-check',room,()=>existsSync('server/node_modules/wrangler')],
  ['feedback-page',room,()=>existsSync('server/node_modules/wrangler'),true,'checks/feedback'],
  ['play-friends',room,()=>existsSync('server/node_modules/ws'),true,'checks/friends'],
  ['cpu-check',chip,hasChip,true],['gpu-check',chip,()=>hasChip()&&process.env.GALLI_BASE,true],['long-check',chip,hasChip,true],['perf',chip,hasChip,true],
  ['hitch',chip,hasChip,true],['soak',chip,hasChip,true],['open-check',chip,hasChip,true],
  ['arrive-check',older,()=>false,true],['live-check','it opens the public address, not this build',()=>false,true],
  ['tiles-check','it prints a fingerprint to compare by hand and has no verdict',()=>false]
].map(([name,why,can,page,...args])=>({name,file:name,time:90,args,page:!!page,limit:900,places:1,why,can}))
// Shared helpers whose names look like checks.
const helpers=['webgl-check','scrape-check']

function hasChip(){
  const g=process.env.GALLI_GPU
  return g?g!=='software':process.platform==='darwin'
}
const argv=process.argv.slice(2),take=name=>{const i=argv.indexOf(name);return i<0?null:argv.splice(i,2)[1]}
const jobs=Math.max(1,Math.floor(Number(take('--jobs')??3))||1),only=take('--only')?.split(','),list=argv.includes('--list')
const said=argv.find(a=>!a.startsWith('--')),mode=said??(only?'all':'fast')
if(!['fast','page','all'].includes(mode)){console.error('Say fast, page or all, not "'+mode+'"');process.exit(2)}

const table=[...node,...long,...pages,...never]
const unknown=readdirSync('scripts').filter(f=>f.endsWith('-check.mjs')).map(f=>f.slice(0,-4))
  .filter(f=>!helpers.includes(f)&&!table.some(c=>c.file===f))
const missing=table.filter(c=>!existsSync('scripts/'+c.file+'.mjs'))
let plan=table.filter(c=>mode==='all'||!c.long&&(mode==='page')===!!c.page)
if(only)plan=plan.filter(c=>only.includes(c.name)||only.includes(c.file))
if(list){for(const c of plan)console.log((c.page?'page ':c.long?'long ':'fast ')+c.name+' '+c.args.join(' '));process.exit(0)}
if(!plan.length){console.error('No such check');process.exit(2)}

mkdirSync(LOGS,{recursive:true})
let times={}
const measured={}
try{times=JSON.parse(readFileSync(TIMES))}catch{}
const built=process.env.GALLI_OUT||'dist/Galli-Run.html',site=process.env.GALLI_SITE_DIR||'dist/site'
const skipped=[],failed=[],passed=[]
const say=(mark,c,rest)=>console.log(mark.padEnd(8)+c.name.padEnd(24)+rest)
function reason(c){
  if(c.can&&!c.can())return c.why
  if(['site-check','menus-online'].includes(c.file)&&!existsSync(site))return 'there is no online folder '+site+' (build with GALLI_SITE=1)'
}
const queue=[]
for(const c of plan){
  const why=reason(c)
  if(why){skipped.push(c);say('skipped',c,'because '+why)}
  else queue.push(c)
}
if(queue.some(c=>c.page)&&!existsSync(built)){
  console.error('There is no built page '+built+': run node scripts/build.mjs first, or name one in GALLI_OUT');process.exit(2)
}
queue.sort((a,b)=>(times[b.name]??b.time)-(times[a.name]??a.time))
const running=new Set()
// Other work on the machine makes every check slower without being its fault.
const busy=()=>Math.min(3,Math.max(1,1.5*(loadavg()[0]||0)/availableParallelism()))
function run(c,places){
  return new Promise(done=>{
    const limit=Math.round(c.limit*busy()),args=c.places>1?[...c.args,'--jobs',String(places)]:c.args
    const log=LOGS+'/'+c.name.replace(':','-')+'.log',out=openSync(log,'w'),from=performance.now()
    const env={...process.env,GALLI_LIMIT:String(limit)}
    // The page half of a check that also has a plain one runs only when a build is named.
    if(c.page){env.GALLI_OUT=built;env.GALLI_GPU??=process.platform==='darwin'?'metal':'software'}
    else{delete env.GALLI_OUT;delete env.GALLI_GPU;if(c.file==='check'&&existsSync(built))env.GALLI_OUT=built}
    // Its own process group: a browser it opened goes with it.
    const child=spawn(process.execPath,['scripts/'+c.file+'.mjs',...args],{env,stdio:['ignore',out,out],detached:true})
    let late=false
    const stop=signal=>{try{process.kill(-child.pid,signal)}catch{}}
    const timer=setTimeout(()=>{late=true;stop('SIGTERM');setTimeout(stop,3000,'SIGKILL')},limit*1000)
    running.add(stop)
    let ended=false
    const end=(code,signal)=>{
      if(ended)return
      ended=true;clearTimeout(timer);running.delete(stop);stop('SIGKILL');closeSync(out)
      const s=(performance.now()-from)/1000,took=s.toFixed(s<10?1:0)+' s'
      measured[c.name]=Math.round(s*10)/10
      if(code===0&&!late){passed.push(c);say('pass',c,took+(c.file==='check'&&!existsSync(built)?', without the built page: there is none':''))}
      else{
        failed.push(c);say('FAIL',c,took+', '+(late?'stopped after its limit of '+limit+' s':signal?'ended by '+signal:'exit '+code)+', '+log)
        const lines=readFileSync(log,'utf8').trimEnd().split('\n').slice(-12)
        console.log(lines.map(l=>'    | '+l.slice(0,220)).join('\n'))
      }
      done()
    }
    child.on('error',e=>{writeFileSync(log,String(e));end(-1)})
    child.on('exit',end)
  })
}
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{for(const stop of running)stop('SIGKILL');console.error('Stopped');process.exit(130)})
const from=performance.now()
let free=jobs
await new Promise(done=>{
  function next(){
    if(!queue.length&&free===jobs)return done()
    while(queue.length&&free>=Math.min(jobs,queue[0].places)){
      const c=queue.shift(),places=Math.min(jobs,c.places)
      free-=places
      run(c,places).then(()=>{free+=places;next()})
    }
  }
  next()
})
// Another run may have written its times meanwhile.
try{times=JSON.parse(readFileSync(TIMES))}catch{}
writeFileSync(TIMES,JSON.stringify({...times,...measured},null,1))
for(const f of unknown)console.log('FAIL    '+f+' is not in the table of scripts/test-all.mjs: say there how it runs')
for(const c of missing)console.log('FAIL    '+c.name+' is in the table, but scripts/'+c.file+'.mjs is gone')
const bad=failed.length+unknown.length+missing.length
console.log('\n'+(bad?'FAILED: '+[...failed.map(c=>c.name),...unknown,...missing.map(c=>c.name)].join(', ')+'\n':'')+
  (bad?'NOT PASSED':'PASSED')+' · '+passed.length+' passed, '+bad+' failed, '+skipped.length+' skipped · '+mode+' · '+Math.round((performance.now()-from)/1000)+' s')
process.exitCode=bad?1:0
