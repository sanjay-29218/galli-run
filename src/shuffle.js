// Tables and vertex data pack far better when equal bytes stand together. scripts/squeeze.mjs
// reorders them before gzip and this puts them back, byte for byte the same.
// Header: 'GSH1', length of the list, then [[mode, stride, bytes, numbers]...] as JSON.
export const MAGIC=0x31485347
const zag32=v=>v>>>1^-(v&1)
export const shuffled=b=>b.byteLength>8&&new DataView(b.buffer,b.byteOffset,4).getUint32(0,true)===MAGIC
// House outlines: the step from each corner to the next, two numbers a corner. A wall mostly
// stands square to the one before it, the fourth wall of a house runs back along the second and
// the last one meets the first, so only the difference from that guess is stored. Packing
// (scripts/squeeze.mjs) and unpacking walk the same way: `code(stream,i,guess)` must leave
// ring[i] right before it returns. `corners` holds how many numbers each outline has.
export function ringSizes(corners){
  let four=0,large=0,middle=0
  for(const c of corners)if(c===8)four++;else if(c>8){large++;middle+=c/2-4}
  const all=corners.length,more=all-four
  return [all,all,all,all,four,four,four,four,more,more,middle,middle,large,large]
}
export function rings(corners,ring,code){
  let p=0
  for(const c of corners){
    code(0,p,0);code(1,p+1,0);code(2,p+2,0);code(3,p+3,0)
    let x=ring[p+2],z=ring[p+3]
    for(let j=4;j<c;j+=2){
      const i=p+j,a=ring[i-2],b=ring[i-1]
      if(c===8&&j===6){code(6,i,-ring[p+2]);code(7,i+1,-ring[p+3])}
      else if(c>8&&j===c-2){
        const t=(x*b-z*a)/(a*a+b*b||1)
        code(12,i,Math.round(-t*b));code(13,i+1,Math.round(t*a))
      }else{
        const s=c===8?4:j===4?8:10
        if(Math.abs(a)>=Math.abs(b)){code(s,i+1,0);code(s+1,i,a?Math.round(-ring[i+1]*b/a):0)}
        else{code(s,i,0);code(s+1,i+1,Math.round(-ring[i]*a/b))}
      }
      x+=ring[i];z+=ring[i+1]
    }
    p+=c
  }
}
// With a `ready` map the columns of numbers go into it as they are, by where they would have
// stood, and their bytes stay empty: writing 5 million numbers only to read them again takes
// longer than everything else (src/valley.js looks there first).
export function unshuffle(b,ready){
  const len=new DataView(b.buffer,b.byteOffset,8).getUint32(4,true)
  const list=JSON.parse(new TextDecoder().decode(b.subarray(8,8+len)))
  const out=new Uint8Array(list.reduce((n,s)=>n+s[2],0))
  let p=8+len,at=0
  for(const [mode,stride,size,count] of list){
    if(mode===0){out.set(b.subarray(p,p+size),at);p+=size}
    else if(mode===4){
      // Numbers of variable length, `stride` of them to a record, four planes for each.
      let o=at
      const planes=[]
      for(let a=0;a<stride;a++){
        const n=Math.ceil((count-a)/stride)
        planes.push([p,p+n,p+n*2,p+n*3]);p+=n*4
      }
      const whole=ready&&new Int32Array(count)
      if(ready)ready.set(at,whole)
      if(whole)for(let a=0;a<stride;a++){
        let [p0,p1,p2,p3]=planes[a]
        for(let i=a;i<count;i+=stride){const v=b[p0++]|b[p1++]<<8|b[p2++]<<16|b[p3++]<<24;whole[i]=v>>>1^-(v&1)}
      }
      else for(let i=0,j=0,a=0;i<count;i++){
        const q=planes[a]
        let v=(b[q[0]+j]|b[q[1]+j]<<8|b[q[2]+j]<<16|b[q[3]+j]<<24)>>>0
        while(v>127){out[o++]=v&127|128;v>>>=7}
        out[o++]=v
        if(++a===stride){a=0;j++}
      }
    }else if(mode===5){
      // `stride` is where the corners stand in what is already unpacked. Twice their number, as
      // columns are stored, is just how many numbers the outline has.
      const corners=new Uint16Array(count/6|0),ring=new Int32Array(count),lo=[],hi=[]
      let c=0
      for(let n=0,o=stride;n<count;){let v=0,k=0,q;do{q=out[o++];v|=(q&127)<<k;k+=7}while(q>127);corners[c++]=v;n+=v}
      const each=corners.subarray(0,c)
      for(const n of ringSizes(each)){lo.push(p);hi.push(p+n);p+=n*2}
      rings(each,ring,(s,i,guess)=>{const v=b[lo[s]++]|b[hi[s]++]<<8;ring[i]=guess+(v>>>1^-(v&1))})
      if(ready)ready.set(at,ring)
      else for(let i=0,o=at;i<count;i++){
        let v=ring[i]<<1^ring[i]>>31
        while(v>127){out[o++]=v&127|128;v>>>=7}
        out[o++]=v
      }
    }else{
      const n=size/stride|0,end=at+n*stride
      if(mode===1)for(let k=0;k<stride;k++)for(let o=at+k,last=0;o<end;o+=stride)out[o]=last=last+b[p++]&255
      else if(mode===2)for(let k=0;k<stride;k+=4,p+=n*3)for(let o=at+k,last=0;o<end;o+=stride,p++){
        last=last+zag32(b[p]|b[p+n]<<8|b[p+n*2]<<16|b[p+n*3]<<24)|0
        out[o]=last;out[o+1]=last>>8;out[o+2]=last>>16;out[o+3]=last>>24
      }
      else for(let k=0;k<stride;k+=2,p+=n)for(let o=at+k,last=0;o<end;o+=stride,p++){
        const v=b[p]|b[p+n]<<8
        last=last+(v>>>1^-(v&1))&65535
        out[o]=last;out[o+1]=last>>8
      }
      out.set(b.subarray(p,p+size-n*stride),end);p+=size-n*stride
    }
    at+=size
  }
  return out
}
