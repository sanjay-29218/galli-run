// Same adapters for Node and the live city. Absolute altitude for the three
// simulations, local y for the on-foot session.
import {rise} from '../terrain.js'
import {pokhara} from '../city.js'
export function tripWorld(data,index){
  // Bucket Phewa shore segments by row. Ten hull samples per substep must
  // not walk every vertex of a several-kilometre shoreline.
  const lake=data.shapes[pokhara.lakeShape]?.[1]
  const rows=new Map()
  for(let i=0,j=lake.length-2;i<lake.length;j=i,i+=2){
    const a=lake[i]*.1,b=lake[i+1]*.1,c=lake[j]*.1,d=lake[j+1]*.1
    if(b===d)continue
    for(let k=Math.floor(Math.min(b,d)/8);k<=Math.floor(Math.max(b,d)/8);k++){
      if(!rows.has(k))rows.set(k,[])
      rows.get(k).push([a,b,(c-a)/(d-b),d])
    }
  }
  function water(x,z){
    let wet=false
    for(const [a,b,s,d] of rows.get(Math.floor(z/8))??[])if((b>z)!==(d>z)&&x<a+(z-b)*s)wet=!wet
    return wet&&(index.raised(x,z)??0)<.3
  }
  return {ground:rise,approach:[[-2060,-830],[-1835,-800]],water,blocked:(x,z)=>index.inside(x,z,.08)||!!globalThis.pokharaLife?.afloat(x,z),
    roof(x,z){
      const h=index.roof(x,z)
      return h>.5?rise(x,z)+h:null
    },
    current:(x,z)=>[.036*Math.sin(z*.026),.024*Math.sin(x*.021)]
  }
}
