// Which shared files read differently in Kathmandu's build than at an earlier commit?
//   node scripts/pokhara/same-check.mjs <commit> [--diff]
// Compares the sources as scripts/build.mjs reads them for Kathmandu: marked spans taken out.
import {execFileSync} from 'node:child_process'
import {readFileSync,existsSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const [base='HEAD',show]=process.argv.slice(2),git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:1e9})
const strip=s=>s.replace(/\/\*city\*\/[^]*?\/\*end\*\//g,'').replace(/\/\*two\*\/[^]*?\/\*one\*\//g,'')
let bad=0
const dir=mkdtempSync(join(tmpdir(),'same-'))
for(const f of git('diff','--name-only',base,'--','src','index.html').split('\n').filter(f=>f&&!f.startsWith('src/pokhara/'))){
  let old='';try{old=strip(git('show',base+':'+f))}catch{}
  const now=existsSync(f)?strip(readFileSync(f,'utf8')):''
  if(old===now)continue
  bad++;console.log(f)
  if(show){
    writeFileSync(join(dir,'a'),old);writeFileSync(join(dir,'b'),now)
    try{execFileSync('diff',['-U0',join(dir,'a'),join(dir,'b')],{encoding:'utf8'})}catch(e){console.log(e.stdout.split('\n').slice(2).map(l=>'  '+l.slice(0,260)).join('\n'))}
  }
}
rmSync(dir,{recursive:true})
console.log(bad?bad+' files differ for Kathmandu':'Kathmandu reads the same sources as '+base)
