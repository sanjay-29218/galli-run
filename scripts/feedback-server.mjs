// The Worker of server/feedback/ on this computer, in a home of its own. For the checks.
// Install the isolated test tools with npm ci --prefix server.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'

export const password='only for the check 123'
export async function feedbackServer(vars={}){
  const listener=createServer().listen(0,'127.0.0.1')
  await once(listener,'listening')
  const {port}=listener.address()
  await new Promise(resolve=>listener.close(resolve))
  const home=mkdtempSync(join(tmpdir(),'galli-feedback-')),cwd=fileURLToPath(new URL('../server/feedback/',import.meta.url))
  const values=Object.entries({INBOX_PASSWORD:password,...vars}).flatMap(([k,v])=>['--var',k+':'+v])
  const dev=spawn(process.execPath,['../node_modules/wrangler/bin/wrangler.js','dev','--local','--ip','127.0.0.1',
    '--port',String(port),'--inspector-port','0','--persist-to',home,'--log-level','error',...values],{
    cwd,detached:true,stdio:['ignore','pipe','pipe'],
    env:{PATH:process.env.PATH,HOME:home,XDG_CONFIG_HOME:home,XDG_CACHE_HOME:home,TMPDIR:home,CI:'true',
      WRANGLER_SEND_METRICS:'false',WRANGLER_HIDE_BANNER:'true',WRANGLER_SEND_ERROR_REPORTS:'false',
      CLOUDFLARE_CF_FETCH_ENABLED:'false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV:'false',WRANGLER_NO_SKILLS_UPDATE_PROMPTS:'true'}
  })
  let log='',stopped=false
  for(const pipe of [dev.stdout,dev.stderr])pipe.on('data',chunk=>log=(log+chunk).slice(-2500))
  function stop(){
    if(stopped)return
    stopped=true
    try{process.kill(-dev.pid,'SIGKILL')}catch(e){if(e.code!=='ESRCH')throw e}
    rmSync(home,{recursive:true,force:true,maxRetries:5,retryDelay:100})
  }
  process.on('exit',stop)
  for(const sig of ['SIGTERM','SIGINT'])process.once(sig,()=>process.exit(1))
  const url='http://127.0.0.1:'+port,end=performance.now()+25000
  for(;;){
    try{if((await fetch(url+'/health')).ok)break}catch{}
    if(dev.exitCode!==null||performance.now()>end)throw Error('The local Worker did not start\n'+log)
    await wait(50)
  }
  return {url,stop,get log(){return log}}
}
