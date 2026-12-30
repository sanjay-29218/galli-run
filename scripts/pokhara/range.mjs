// The Annapurnas and the hills round Pokhara for src/range/, from the two tiles of dem.sh:
//   scripts/pokhara/run scripts/pokhara/range.mjs DIR   (DIR: a scratch folder, 60 MB, delete it afterwards)
// writes the mosaic scripts/mountains.py expects, then runs both of its steps. Needs python3 with numpy.
import sharp from 'sharp'
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pokhara as city} from '../../src/city.js'
const dir=process.argv[2],w=7201,h=3601,all=new Uint16Array(w*h)
mkdirSync(dir,{recursive:true})
for(const [k,lon] of [83,84].entries()){
  const raw=await sharp(city.osm+'/0'+lon+'.tif').toColourspace('b-w').raw({depth:'float'}).toBuffer()
  const m=new Float32Array(raw.buffer,raw.byteOffset,3600*3600)
  // One seventh of a metre; the last row and column twice.
  for(let j=0;j<h;j++)for(let i=0;i<3600+k;i++)all[j*w+k*3600+i]=Math.round(7*Math.max(0,m[Math.min(3599,j)*3600+Math.min(3599,i)]))
}
let head=`{'descr': '<u2', 'fortran_order': False, 'shape': (${h}, ${w}), }`
head+=' '.repeat(63-(10+head.length)%64)+'\n'
const size=Buffer.alloc(2);size.writeUInt16LE(head.length)
writeFileSync(dir+'/mosaic.npy',Buffer.concat([Buffer.from([0x93]),Buffer.from('NUMPY\x01\x00','latin1'),size,Buffer.from(head,'latin1'),Buffer.from(all.buffer)]))
execFileSync('python3',['scripts/mountains.py','grids',dir,'pokhara'],{stdio:'inherit'})
execFileSync('node',['scripts/mountains.mjs',dir,'pokhara'],{stdio:'inherit',env:{...process.env,GALLI_CITY:''}})
