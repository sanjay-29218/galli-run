// Tiles screenshots into one image: node scripts/montage.mjs out.png columns tileWidth a.png b.png ...
import sharp from 'sharp'
const [out,cols,w,...files]=process.argv.slice(2),n=+cols,W=+w
const tiles=await Promise.all(files.map(f=>sharp(f).resize({width:W}).toBuffer({resolveWithObject:true})))
const H=Math.max(...tiles.map(t=>t.info.height)),rows=Math.ceil(tiles.length/n)
await sharp({create:{width:W*n,height:H*rows,channels:3,background:'#111'}}).composite(tiles.map((t,i)=>({input:t.data,left:i%n*W,top:Math.floor(i/n)*H}))).png().toFile(out)
