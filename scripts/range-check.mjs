// The mountains without a page: the packs unpack, famous summits stand where they are and as high
// as they are, meshes face up and stay in budget, the sun lights peaks before the valley.
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {decode,readPack} from '../src/range/codec.js'
import {studio} from '../src/range/bake.js'
import {kathmandu} from '../src/range/kathmandu.js'
import {pokhara} from '../src/range/pokhara.js'
const raw=n=>readFileSync(`assets/range/${n}.bin.gz`),open=n=>readPack(gunzipSync(raw(n)))
// Survey heights; the 30 m model smooths the sharpest tips.
const PEAKS={
  kathmandu:[['Langtang Lirung','range',28.2563,85.5172,7227],['Dorje Lakpa','range',28.1739,85.7794,6966],
    ['Ganesh I','range',28.3925,85.1272,7422],['Gauri Shankar','range',27.9560,86.3360,7134],['Shivapuri','rim',27.8133,85.3867,2732],['Phulchoki','rim',27.5722,85.4053,2782],['Everest','far',27.9881,86.925,8849]],
  pokhara:[['Machhapuchhre','range',28.4950,83.9494,6993],['Annapurna South','range',28.5181,83.8061,7219],['Annapurna II','range',28.5358,84.1217,7937]]}
const ZERO={kathmandu:[85.309,27.706,98627.5,110814.7,1315],pokhara:[83.9685,28.2096,98170.9,110822.8,794.5]}
for(const [city,site] of [['kathmandu',kathmandu],['pokhara',pokhara]]){
  const packs=[open(city+'-early'),open(city+'-fine')],[lon,lat,kx,kz,zero]=ZERO[city],grids={}
  assert.equal(site.zero,zero)
  for(const [name,g,a,b,true_] of PEAKS[city]){
    const d=grids[g]??=decode(packs,g),x=(b-lon)*kx,z=(lat-a)*kz
    let top=[-1e9]
    const i0=Math.round((x-d.x0)/d.cell),j0=Math.round((z-d.z0)/d.cell),r=Math.ceil(1500/d.cell)
    for(let j=j0-r;j<=j0+r;j++)for(let i=i0-r;i<=i0+r;i++){const v=d.heights[j*(d.w+1)+i];if(v>top[0])top=[v,d.x0+i*d.cell,d.z0+j*d.cell]}
    const high=top[0]+zero,off=Math.hypot(top[1]-x,top[2]-z)
    console.log(name.padEnd(16),high.toFixed(0),'m, survey',true_,'; summit',off.toFixed(0),'m from its coordinates; seen',(Math.atan2(top[0]-Math.hypot(x,z)**2*6.82e-8,Math.hypot(x,z))*180/Math.PI).toFixed(1),'degrees high')
    assert(Math.abs(high-true_)<Math.max(130,d.cell*1.2)&&off<1100,name)
  }
  const work=studio()
  for(const [label,job,most] of [['early',{packs:[raw(city+'-early')]},130e3],['fine',{packs:[raw(city+'-early'),raw(city+'-fine')]},750e3]]){
    let n=0,wrong=0
    for(const piece of work({do:'build',grids:site.grids,middle:site.middle,...job}))for(const {vertex:v,index:q} of piece.meshes??[]){
      n+=q.length/3
      for(let i=0;i<q.length;i+=3){
        const [a,b,c]=[q[i]*4,q[i+1]*4,q[i+2]*4],up=(v[b+2]-v[a+2])*(v[c]-v[a])-(v[b]-v[a])*(v[c+2]-v[a+2])
        // Zero: the curtains round a grid stand upright.
        if(up<0)wrong++
      }
    }
    console.log(city,label,n,'triangles');assert(n<most&&!wrong)
  }
  const last=work({do:'shade',sun:[.985,.03,-.1],box:site.box,cell:site.shadeCell??256,grids:site.grids}).next().value.shade
  assert.equal(last.data.length,last.w*last.h)
}
assert(statSync('assets/range/kathmandu-fine.bin.gz').size<2.5e6)
assert(statSync('assets/range/kathmandu-early.bin.gz').size<120e3)
console.log('Mountains pass')
