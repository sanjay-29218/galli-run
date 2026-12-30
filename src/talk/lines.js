// Every line anybody says. A heading names what is said and to whom, where or when it fits:
//   # act tag tag/other   all tags have to hold, `a/b` means either; `any` always holds
// Under it one line each: Nepali | English. {place} and the like are filled in later (fill).
import people from './lines-people.js'
import places from './lines-places.js'
import life from './lines-life.js'
import more from './lines-more.js'

export function parse(...texts){
  const out=[]
  let act,tags
  for(const row of texts.join('\n').split('\n')){
    if(!row)continue
    if(row[0]==='#'){
      const [first,...rest]=row.slice(2).split(' ')
      act=first;tags=rest.filter(t=>t!=='any').map(t=>t.split('/'))
      continue
    }
    const [ne,en]=row.split(' | ')
    out.push({id:out.length,act,tags,ne,en})
  }
  return out
}
export const LINES=parse(people,places,life,more)
const byAct=Map.groupBy?Map.groupBy(LINES,l=>l.act):LINES.reduce((m,l)=>m.set(l.act,[...m.get(l.act)??[],l]),new Map())
export const holds=(line,tags)=>line.tags.every(any=>any.some(t=>tags.has(t)))
// One line that fits. What was heard lately waits; what fits more closely is likelier.
export function pick(act,tags,heard=[],random=Math.random){
  const fits=(byAct.get(act)??[]).filter(l=>holds(l,tags))
  const fresh=fits.filter(l=>!heard.includes(l.id)),pool=fresh.length?fresh:fits
  let total=0
  const weight=l=>1+l.tags.length*2
  for(const l of pool)total+=weight(l)
  let at=random()*total
  for(const l of pool)if((at-=weight(l))<0)return l
  return pool.at(-1)??null
}
export const fill=(line,words={})=>{
  const put=(text,k)=>text.replace(/\{(\w+)\}/g,(_,name)=>{const v=words[name];return Array.isArray(v)?v[k]:v??''})
  return {id:line.id,ne:put(line.ne,0),en:put(line.en,1)}
}
